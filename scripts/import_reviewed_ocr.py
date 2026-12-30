"""Incorporate visually reviewed OCR locally without authorizing publication.

Dry-run is default. The reviewed manifest supplies exact byte lengths, SHA-256
and a decision for each image. --apply creates a private rollback journal.
No corpus text, filenames or private paths are printed by this command.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from apply_ocr_review import PENDING_STATUSES, chunks, read_json, sha256

DECISIONS = {"ocr-verified", "ocr-needs-correction"}
NOTES = re.compile(r"^NOTAS DE REVISÃO(?: \(não pertencem ao texto original\))?:?\s*$", re.M | re.I)
SHA = re.compile(r"[0-9a-f]{64}")
IMAGE = re.compile(r"[0-9]{3}\.png")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def private(path: Path) -> Path:
    path = path.resolve(strict=True)
    require(not any((parent / ".git").exists() for parent in (path, *path.parents)),
            "Private paths must remain outside Git worktrees")
    return path


def inside(root: Path, name: str) -> Path:
    location = (root / name).resolve(strict=True)
    require(location.is_relative_to(root), "Path escapes private directory")
    return location


def write_json(path: Path, value: object) -> None:
    # Exclusive temporary in the destination directory: never follow a predicted
    # .tmp symlink. Atomic replacement ensures the previous file stays readable.
    descriptor, name = tempfile.mkstemp(prefix=".ocr-", dir=path.parent)
    temp = Path(name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            stream.write(json.dumps(value, ensure_ascii=False, indent=2) + "\n")
            stream.flush()
            os.fsync(stream.fileno())
        if path.exists():
            temp.chmod(path.stat().st_mode & 0o777)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def restore(source: Path, destination: Path) -> None:
    descriptor, name = tempfile.mkstemp(prefix=".ocr-restore-", dir=destination.parent)
    os.close(descriptor)
    temp = Path(name)
    try:
        shutil.copy2(source, temp)
        temp.replace(destination)
    finally:
        temp.unlink(missing_ok=True)


def parse_draft(path: Path, row: dict, approved: dict) -> tuple[str, str]:
    data = path.read_bytes()
    require(len(data) == approved["bytes"] and hashlib.sha256(data).hexdigest() == approved["sha256"],
            "Reviewed draft digest/size mismatch")
    text = data.decode("utf-8")
    require("\ufffd" not in text and "\x00" not in text, "Invalid draft characters")
    head, sep, rest = text.partition("\n\n")
    require(sep and Path(row["documento"]).name in head and row["imagem"] in head
            and re.search(r"página(?: de origem)?\s*:?\s*" + re.escape(row["pagina"]) + r"\b", head, re.I),
            "Draft header mismatch")
    boundaries = list(NOTES.finditer(rest))
    require(len(boundaries) == 1, "Draft must have exactly one separate review-notes section")
    marker = boundaries[0]
    body, note = rest[:marker.start()].strip(), rest[marker.end():].strip()
    require(body and note, "Empty text or review notes")
    return body, note


def plan(acervo: Path, sources: Path, manifest: Path, lists: list[Path],
         input_digests: dict | None = None) -> tuple[dict, dict]:
    acervo = private(acervo)
    sources = sources.resolve(strict=True)
    extracted = inside(acervo, "extracted")
    review = inside(acervo, "review")
    idx_path = inside(extracted, "index.json")
    queue_path = inside(extracted, "ocr-queue.json")
    ledger_path = inside(review, "ocr-review.json")
    index, queue, ledger = map(read_json, (idx_path, queue_path, ledger_path))
    require(queue.get("version") == ledger.get("version") == 1, "Unsupported private schema")
    require(queue.get("pages") == len(queue["queue"]), "Queue count mismatch")
    manifest = private(manifest)
    require(read_json(manifest).get("version") == 1, "Unsupported reviewed manifest")
    if input_digests is not None:
        input_digests[manifest] = sha256(manifest)
    approvals = read_json(manifest)["pages"]
    approved = {}
    for item in approvals:
        image = item["image"]
        require(image not in approved and IMAGE.fullmatch(image) and SHA.fullmatch(item["sha256"])
                and type(item["bytes"]) is int and item["bytes"] > 0
                and item["status"] in DECISIONS and SHA.fullmatch(item["sourceSha256"])
                and SHA.fullmatch(item["imageSha256"]) and isinstance(item["source"], str)
                and type(item["page"]) is int and item["page"] > 0
                and (item["status"] != "ocr-needs-correction" or bool(item.get("followUpNote", "").strip())),
                "Invalid or duplicate reviewed-manifest item")
        approved[image] = item
    rows, keys, ledger_keys, images = [], set(), set(), set()
    for file in lists:
        file = private(file)
        if input_digests is not None:
            input_digests[file] = sha256(file)
        with file.open(encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream, delimiter="\t"):
                image, digest, number = row["imagem"], row["sha256"], int(row["pagina"])
                key = (row["documento"], digest, number)
                require(IMAGE.fullmatch(image) and SHA.fullmatch(digest) and number > 0
                        and image not in images and key not in keys and (digest, number) not in ledger_keys,
                        "Invalid or duplicate fixed-list row")
                images.add(image)
                keys.add(key)
                ledger_keys.add((digest, number))
                rows.append(row)
    require(images == set(approved) and rows, "Reviewed manifest does not cover fixed lists exactly")

    documents, paths, pending = {}, {}, {}
    for source, record in index["documents"].items():
        require(record.get("status") == "extracted", "Extraction incomplete")
        path = inside(extracted, record["file"])
        require(path not in paths.values(), "Duplicate document file")
        doc = read_json(path)
        require(doc["source"] == source and doc["sha256"] == record["sha256"], "Index/document mismatch")
        require(len({p["page"] for p in doc["pages"]}) == len(doc["pages"]), "Duplicate page in document")
        require(record["chunks"] == len(doc["chunks"]), "Initial chunk count mismatch")
        todo = [p for p in doc["pages"] if p["review"] in PENDING_STATUSES]
        require(record["pages_needing_visual_review"] == len(todo), "Initial page count mismatch")
        for page in todo:
            pending[(source, doc["sha256"], page["page"])] = page["review"]
        documents[source], paths[source] = doc, path
    seen_queue = {}
    for entry in queue["queue"]:
        key = (entry["source"], entry["sha256"], entry["page"])
        require(key not in seen_queue and entry["source"] in index["documents"]
                and entry["subject"] == index["documents"][entry["source"]]["subject"]
                and set(entry) == {"source", "sha256", "page", "subject", "extractedCharacters", "status"},
                "Duplicate or inconsistent index queue identity")
        seen_queue[key] = entry["status"]
    require(seen_queue == pending, "Queue/index pending identities differ")

    checked_pdfs, changed, decisions = set(), set(), Counter()
    changes = {}
    now = datetime.now(timezone.utc).isoformat()
    for row in rows:
        image, source, digest, number = row["imagem"], row["documento"], row["sha256"], int(row["pagina"])
        item = approved[image]
        require(item["source"] == source and item["sourceSha256"] == digest and item["page"] == number,
                "Reviewed source identity mismatch")
        require(source in documents, "Fixed source missing from index")
        doc = documents[source]
        require(doc["sha256"] == digest and doc.get("publication") == "private-unreviewed",
                "Source identity or publication state mismatch")
        if source not in checked_pdfs:
            pdf = private(inside(sources, source))
            require(sha256(pdf) == digest, "PDF checksum mismatch")
            if input_digests is not None:
                input_digests[pdf] = digest
            checked_pdfs.add(source)
        page = next((page for page in doc["pages"] if page["page"] == number), None)
        require(page is not None, "Fixed page missing from source")
        draft = private(inside(review, f"bixo-{image[:-4]}.txt"))
        png = private(inside(review, f"visual/{image}"))
        body, note = parse_draft(draft, row, item)
        require(sha256(png) == item["imageSha256"], "Reviewed image checksum mismatch")
        if input_digests is not None:
            input_digests[draft] = item["sha256"]
            input_digests[png] = item["imageSha256"]
        status = item["status"]
        decisions[status] += 1
        parts = [part for part in doc["chunks"] if part["page"] == number]
        require(all(part.get("authorized") is False for part in parts), "Authorized chunks cannot be replaced")
        newparts = [{"id": f"{digest[:20]}-{number}-{i}", "page": number, "body": part,
                     "review": status, "authorized": False} for i, part in enumerate(chunks(body))]
        newparts.sort(key=lambda part: part["id"])
        key = f"{digest}:{number}"
        previous = ledger["pages"].get(key, {})
        info = {"status": status, "sha256": digest, "note": note, "characters": len(body),
                "publicationAuthorized": False, "transcriptionSha256": item["sha256"],
                "imageSha256": item["imageSha256"], "image": image,
                "followUpNote": item.get("followUpNote", "")}
        if (page["review"] == status and page["text"] == body and parts == newparts
                and all(previous.get(k) == v for k, v in info.items())):
            continue
        require(page["review"] in PENDING_STATUSES and
                (source, digest, number) in pending and previous.get("status") == page["review"]
                and previous.get("sha256") == digest
                and previous.get("publicationAuthorized", False) is False,
                "Unexpected page/ledger state; refusing to overwrite a reviewed page")
        page["text"], page["review"] = body, status
        doc["chunks"] = sorted([part for part in doc["chunks"] if part["page"] != number] + newparts,
                               key=lambda part: (part["page"], part["id"]))
        ledger["pages"][key] = {**info, "reviewedAt": now}
        changed.add(source)
        changes[paths[source]] = doc

    if changed:
        for source in changed:
            doc, rec = documents[source], index["documents"][source]
            require(len({part["id"] for part in doc["chunks"]}) == len(doc["chunks"]), "Duplicate resulting chunk ID")
            rec["chunks"] = len(doc["chunks"])
            rec["pages_needing_visual_review"] = sum(p["review"] in PENDING_STATUSES for p in doc["pages"])
        index["updated_at"] = now
        next_queue = []
        for entry in queue["queue"]:
            doc = documents[entry["source"]]
            page = next(p for p in doc["pages"] if p["page"] == entry["page"])
            if page["review"] in PENDING_STATUSES:
                next_queue.append({"source": entry["source"], "sha256": entry["sha256"], "page": entry["page"],
                                   "subject": index["documents"][entry["source"]]["subject"], "status": page["review"],
                                   "extractedCharacters": len(page["text"].encode("utf-16-le")) // 2})
        queue["queue"], queue["pages"] = next_queue, len(next_queue)
        queue["bySubject"] = dict(Counter({rec["subject"]: 0 for rec in index["documents"].values()}))
        for entry in next_queue:
            queue["bySubject"][entry["subject"]] += 1
        changes.update({idx_path: index, queue_path: queue, ledger_path: ledger})
    summary = {"selected": len(rows), "documents": len(checked_pdfs), "changedDocuments": len(changed),
               "decisions": dict(decisions), "pending": queue["pages"], "changedFiles": len(changes)}
    return changes, summary


def apply(acervo: Path, changes: dict, expected: dict) -> str | None:
    if not changes:
        return None
    lock = acervo / ".ocr-import.lock"
    lock.mkdir()
    backup = None
    written = []
    release_lock = True
    try:
        require(all(sha256(path) == digest for path, digest in expected.items()),
                "Private files changed after validation; plan again")
        backup = Path(tempfile.mkdtemp(prefix="ocr-rollback-", dir=acervo))
        backup.chmod(0o700)
        records = []
        for path in changes:
            relative = path.relative_to(acervo)
            destination = backup / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, destination)
            require(sha256(destination) == expected[path], "Rollback backup checksum mismatch")
            records.append({"path": str(relative), "sha256": expected[path]})
        write_json(backup / "journal.json", {"status": "prepared", "files": records})
        for path, value in changes.items():
            written.append(path)
            write_json(path, value)
        write_json(backup / "journal.json", {"status": "applied", "files": records})
        return backup.name
    except BaseException:
        if backup and written:
            release_lock = False  # Preserve the lock if recovery fails.
            for path in reversed(written):
                original = backup / path.relative_to(acervo)
                require(original.is_file() and sha256(original) == expected[path], "Rollback backup checksum mismatch")
                restore(original, path)
            require(all(sha256(path) == expected[path] for path in written), "Rollback verification failed")
            write_json(backup / "journal.json", {"status": "rolled-back", "files": records})
            release_lock = True
        raise
    finally:
        if release_lock:
            lock.rmdir()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--acervo", type=Path, required=True)
    parser.add_argument("--sources", type=Path, required=True)
    parser.add_argument("--reviewed-manifest", type=Path, required=True)
    parser.add_argument("--list", type=Path, action="append", required=True)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    acervo = private(args.acervo)
    # Snapshot hashes before planning to detect concurrent modifications on apply.
    extracted, review = inside(acervo, "extracted"), inside(acervo, "review")
    inputs = [private(inside(extracted, entry.name)) for entry in extracted.glob("*.json")]
    inputs.append(private(inside(review, "ocr-review.json")))
    expected = {path.resolve(): sha256(path) for path in inputs}
    changes, summary = plan(acervo, args.sources, args.reviewed_manifest, args.list, expected)
    require(set(changes).issubset(expected), "Unexpected output path")
    if args.apply:
        summary["backup"] = apply(acervo, changes, expected)
    print(json.dumps({"mode": "apply" if args.apply else "dry-run", **summary}, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as exc:
        # Do not emit raw corpus paths or data from malformed inputs.
        print(f"Import blocked ({type(exc).__name__}). No text has been published.", file=sys.stderr)
        sys.exit(1)
