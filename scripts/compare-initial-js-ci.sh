#!/usr/bin/env bash
# Compare PR base and candidate in fresh contexts of the same already-installed Chromium.
# Intended for the synthetic GitHub Actions runner only; no live site or credentials.
set -euo pipefail
base_sha=${1:?Informe o SHA base do PR}
[[ "$base_sha" =~ ^[0-9a-f]{40}$ ]]
candidate=$(git rev-parse HEAD)
root=$(mktemp -d "${RUNNER_TEMP:-/tmp}/pem-performance.XXXXXX")
baseline="$root/baseline"
pids=()
cleanup(){
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  for pid in "${pids[@]}"; do wait "$pid" 2>/dev/null || true; done
  if [[ -d "$baseline" ]]; then git worktree remove --force "$baseline"; fi
  rm -rf -- "$root"
}
trap cleanup EXIT
git fetch --no-tags --depth=1 origin "$base_sha"
git worktree add --detach "$baseline" "$base_sha"
# Both builds use the same Node runner and their exact lockfiles.
(cd "$baseline" && npm ci && npm run build)
(cd "$baseline" && exec node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4280) > "$root/baseline.log" 2>&1 &
pids+=("$!")
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4281 > "$root/candidate.log" 2>&1 &
pids+=("$!")
for port in 4280 4281; do
  for i in {1..60}; do
    if curl -fsS --max-time 2 "http://127.0.0.1:$port/demonstracao" > /dev/null; then break; fi
    sleep 1
  done
  curl -fsS --max-time 5 "http://127.0.0.1:$port/demonstracao" > /dev/null || { cat "$root/"*.log; exit 1; }
done
echo "PEM-051 baseline=$base_sha candidate=$candidate node=$(node --version)"
sha256sum "$baseline/package-lock.json" package-lock.json
mkdir -p test-results
node scripts/measure-initial-js.mjs http://127.0.0.1:4280 http://127.0.0.1:4281 | tee test-results/pem-051-comparison.json
