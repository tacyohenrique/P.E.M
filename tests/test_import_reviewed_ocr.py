"""Synthetic tests for reviewed OCR import; no private inputs."""
import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import import_reviewed_ocr as ingest


class ReviewedImportTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.acervo = self.root / "private"
        self.extracted = self.acervo / "extracted"
        self.review = self.acervo / "review"
        self.extracted.mkdir(parents=True)
        (self.review / "visual").mkdir(parents=True)
        self.source = "synthetic.pdf"
        self.pdf = self.root / self.source
        self.pdf.write_bytes(b"synthetic source identity")
        self.digest = ingest.sha256(self.pdf)
        self.doc_path = self.extracted / "doc.json"
        self.body = "Example formula p × p = p² and diagram [left → right]."
        self.note = "PRIVATE NOTE MUST NOT ENTER CHUNKS"
        self.draft = self.review / "bixo-001.txt"
        self.draft.write_text(f"FONTE: synthetic.pdf — página 1 | imagem 001.png\n\n{self.body}\n\nNOTAS DE REVISÃO:\n{self.note}\n", encoding="utf-8")
        (self.review / "visual/001.png").write_bytes(b"synthetic PNG identity")
        self.list_path = self.review / "group.tsv"
        self.list_path.write_text(f"lote\timagem\tdocumento\tpagina\tsha256\n1\t001.png\t{self.source}\t1\t{self.digest}\n")
        self.manifest = self.review / "manifest.json"
        self.approvals = {"version": 1, "pages": [{"image": "001.png", "bytes": self.draft.stat().st_size,
                          "source": self.source, "sourceSha256": self.digest, "page": 1,
                          "imageSha256": ingest.sha256(self.review / "visual/001.png"),
                          "sha256": ingest.sha256(self.draft), "status": "ocr-verified"}]}
        self.save(self.manifest, self.approvals)
        self.doc = {"source": self.source, "sha256": self.digest, "publication": "private-unreviewed", "pages": [
            {"page": 1, "text": "old OCR", "review": "ocr-pending-review", "links": ["https://example.invalid"]},
            {"page": 2, "text": "historical", "review": "ocr-verified", "links": []}], "chunks": [
                {"id": f"{self.digest[:20]}-1-0", "page": 1, "body": "old OCR", "review": "pending", "authorized": False},
                {"id": f"{self.digest[:20]}-2-0", "page": 2, "body": "historical", "review": "ocr-verified", "authorized": False}]}
        self.save(self.doc_path, self.doc)
        self.index = self.extracted / "index.json"
        self.save(self.index, {"documents": {self.source: {"file": self.doc_path.name, "sha256": self.digest,
                  "status": "extracted", "subject": "Synthetic", "chunks": 2, "pages_needing_visual_review": 1}}})
        self.queue = self.extracted / "ocr-queue.json"
        self.save(self.queue, {"version": 1, "pages": 1, "status": "review-queue-only", "bySubject": {"Synthetic": 1},
                   "queue": [{"source": self.source, "sha256": self.digest, "page": 1,
                              "subject": "Synthetic", "status": "ocr-pending-review", "extractedCharacters": 7}]})
        self.ledger = self.review / "ocr-review.json"
        self.save(self.ledger, {"version": 1, "pages": {f"{self.digest}:1": {"status": "ocr-pending-review", "sha256": self.digest},
                  f"{self.digest}:2": {"status": "ocr-verified", "publicationAuthorized": False, "note": "historical"}}})

    @staticmethod
    def save(path, data):
        path.write_text(json.dumps(data), encoding="utf-8")

    def snapshot(self):
        return {p: ingest.sha256(p) for p in (self.doc_path, self.queue, self.index, self.ledger)}

    def plan(self):
        return ingest.plan(self.acervo, self.root, self.manifest, [self.list_path])

    def test_dry_run_and_apply_idempotent_preserve_notes_and_history(self):
        prior = self.snapshot()
        changes, summary = self.plan()
        self.assertEqual(self.snapshot(), prior)
        self.assertEqual(summary["selected"], 1)
        self.assertEqual(summary["pending"], 0)
        after = changes[self.doc_path]
        self.assertEqual(after["pages"][0]["text"], self.body)
        self.assertEqual(after["pages"][0]["links"], self.doc["pages"][0]["links"])
        self.assertEqual(after["pages"][1], self.doc["pages"][1])
        self.assertEqual(after["chunks"][1], self.doc["chunks"][1])
        self.assertFalse(after["chunks"][0]["authorized"])
        self.assertNotIn(self.note, after["chunks"][0]["body"])
        self.assertEqual(changes[self.ledger]["pages"][f"{self.digest}:1"]["note"], self.note)
        backup = ingest.apply(self.acervo, changes, prior)
        for p, digest in prior.items():
            self.assertEqual(ingest.sha256(self.acervo / backup / p.relative_to(self.acervo)), digest)
        self.assertEqual(self.plan()[0], {})
        self.assertEqual(ingest.read_json(self.queue)["pages"], 0)

    def test_pending_decision_stays_in_queue_and_is_idempotent(self):
        self.approvals["pages"][0].update(status="ocr-needs-correction", followUpNote="Synthetic unresolved symbol")
        self.save(self.manifest, self.approvals)
        prior = self.snapshot()
        changes, summary = self.plan()
        self.assertEqual(summary["pending"], 1)
        self.assertEqual(changes[self.queue]["queue"][0]["status"], "ocr-needs-correction")
        ingest.apply(self.acervo, changes, prior)
        self.assertEqual(self.plan()[0], {})

    def test_draft_hash_mismatch_never_writes(self):
        prior = self.snapshot()
        self.draft.write_text("changed")
        with self.assertRaisesRegex(ValueError, "digest/size"):
            self.plan()
        self.assertEqual(self.snapshot(), prior)

    def test_duplicate_rows_rejected(self):
        self.list_path.write_text(self.list_path.read_text() + self.list_path.read_text().splitlines()[1] + "\n")
        with self.assertRaisesRegex(ValueError, "duplicate fixed"):
            self.plan()

    def test_changed_visual_evidence_rejected(self):
        (self.review / "visual/001.png").write_bytes(b"replacement")
        with self.assertRaisesRegex(ValueError, "image checksum"):
            self.plan()

    def test_reviewed_identity_mismatch_rejected(self):
        self.approvals["pages"][0]["page"] = 2
        self.save(self.manifest, self.approvals)
        with self.assertRaisesRegex(ValueError, "source identity"):
            self.plan()

    def test_predictable_tmp_symlink_is_not_followed(self):
        external = self.root / "outside.txt"
        external.write_text("unchanged")
        self.doc_path.with_suffix(".json.tmp").symlink_to(external)
        prior = self.snapshot()
        changes, _ = self.plan()
        ingest.apply(self.acervo, changes, prior)
        self.assertEqual(external.read_text(), "unchanged")

    def test_wrong_pdf_rejected(self):
        self.pdf.write_bytes(b"different")
        with self.assertRaisesRegex(ValueError, "PDF checksum"):
            self.plan()

    def test_authorized_chunk_not_overwritten(self):
        self.doc["chunks"][0]["authorized"] = True
        self.save(self.doc_path, self.doc)
        with self.assertRaisesRegex(ValueError, "Authorized chunks"):
            self.plan()

    def test_queue_mismatch_rejected(self):
        data = ingest.read_json(self.queue)
        data["queue"][0]["page"] = 2
        self.save(self.queue, data)
        with self.assertRaisesRegex(ValueError, "Queue/index"):
            self.plan()

    def test_rollback_restores_all_on_partial_failure(self):
        prior = self.snapshot()
        changes, _ = self.plan()
        real = ingest.write_json
        def fail(path, value):
            if path == self.index:
                raise OSError("injected failure")
            real(path, value)
        with patch.object(ingest, "write_json", side_effect=fail):
            with self.assertRaises(OSError):
                ingest.apply(self.acervo, changes, prior)
        self.assertEqual(self.snapshot(), prior)
        self.assertFalse((self.acervo / ".ocr-import.lock").exists())

    def test_failed_restore_retains_lock_and_journal(self):
        prior = self.snapshot()
        changes, _ = self.plan()
        real = ingest.write_json
        def fail(path, value):
            if path == self.index:
                raise OSError("injected failure")
            real(path, value)
        with patch.object(ingest, "write_json", side_effect=fail), patch.object(ingest, "restore", side_effect=OSError("disk failure")):
            with self.assertRaises(OSError):
                ingest.apply(self.acervo, changes, prior)
        self.assertTrue((self.acervo / ".ocr-import.lock").exists())
        backup = next(self.acervo.glob("ocr-rollback-*"))
        self.assertEqual(ingest.read_json(backup / "journal.json")["status"], "prepared")
        for file, digest in prior.items():
            self.assertEqual(ingest.sha256(backup / file.relative_to(self.acervo)), digest)

    def test_ledger_status_mismatch_rejected(self):
        ledger = ingest.read_json(self.ledger)
        ledger["pages"][f"{self.digest}:1"]["status"] = "needs-visual-review"
        self.save(self.ledger, ledger)
        with self.assertRaisesRegex(ValueError, "Unexpected page/ledger"):
            self.plan()

    def test_stale_snapshot_blocks_apply(self):
        prior = self.snapshot()
        changes, _ = self.plan()
        self.save(self.ledger, {"unrelated": "new state"})
        with self.assertRaisesRegex(ValueError, "changed after validation"):
            ingest.apply(self.acervo, changes, prior)
        self.assertEqual(ingest.read_json(self.ledger), {"unrelated": "new state"})

    def test_ambiguous_notes_rejected_even_with_matching_hash(self):
        with self.draft.open("a", encoding="utf-8") as stream:
            stream.write("\nNOTAS DE REVISÃO:\nextra")
        self.approvals["pages"][0].update(bytes=self.draft.stat().st_size, sha256=ingest.sha256(self.draft))
        self.save(self.manifest, self.approvals)
        with self.assertRaisesRegex(ValueError, "exactly one"):
            self.plan()


if __name__ == "__main__":
    unittest.main()
