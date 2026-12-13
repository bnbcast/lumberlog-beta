# AGENT58 — CI robustness review (`.github/workflows/ci.yml`, static)

Scope: static review only; workflow not edited, not run. Line refs are to
`.github/workflows/ci.yml` (70 lines) unless stated. Verified locally (static
cross-checks): repo has exactly 3 tracked `.js` and 27 tracked `.py`;
gate CSV recomputes to mean 7.672929499072356, max 12.32; `git check-attr`
shows `ci.yml` is `text eol=lf`; index entries are LF. Local node is v22
while CI pins node 20 (see M5). No High-severity defect found; the current
file works on a fresh hosted runner — findings are flake/brittleness/coverage risks.

## Medium

### M1. Server is only killed on the success path (L60–70)
`kill $SRV` (L70) is the last line, but GitHub's default Linux shell is
`bash -e`, so any failure before it — `curl -sf` (L63), either `test`
(L66/L69) — exits the step first and the kill never runs.
- Hosted `ubuntu-latest` (L9) is ephemeral, so the orphan dies with the VM: impact today is lost diagnostics, not contamination.
- On a self-hosted/reused runner the stale server keeps port 8321: the next run fails to bind *or worse*, curls hit the old-code server and can false-pass. Also no `wait`, and server stdout/stderr is not captured to a log, so a bind/import crash shows only a bare curl failure after `sleep 2`.
Fix: register cleanup immediately, capture a log, dump it on failure:
```bash
python studio/server.py 8321 >server.log 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null; wait $SRV 2>/dev/null' EXIT
```

### M2. Fixed `sleep 2` + single-shot curls, no timeouts (L62–68)
- L62 waits a flat 2 s. On a loaded/cold runner the server may not be listening yet (`server.py` imports stdlib only, so usually ~100 ms — ample margin, but a fixed sleep is flake-prone in both directions).
- L63 `curl -sf` has no `--retry`/`--retry-connrefused`/`--connect-timeout`/`--max-time` and `-sf` hides the error. A refused connection fails the step; L64/L67 then report a cryptic `000 (expect 416)`.
- No `timeout-minutes` anywhere (job L8–9) and no `--max-time`: a hung server/curl burns the 360-minute default job timeout. (Omitting `-f` on L64/L67 is correct — `-f` would fail on the expected 416 — and plain `--retry` does not retry HTTP codes, so adding it is safe there.)
Fix: poll health with a bounded loop including a dead-process check, and bound every curl:
```bash
for i in $(seq 1 50); do
  kill -0 $SRV 2>/dev/null || { cat server.log; exit 1; }
  curl -sfS --connect-timeout 2 --max-time 5 http://127.0.0.1:8321/api/health >/dev/null && break
  sleep 0.2
done
```
plus `--retry 3 --retry-connrefused --connect-timeout 2 --max-time 5` on L64/L67, and `timeout-minutes: 10` on the job.

### M3. Hardcoded compile lists silently rot (L23–25 JS, L29–30 Python)
- JS: the 3 paths are exactly the 3 tracked `.js` today and match the HTML (`studio/index.html:194-195`, `analysis.html:1017`, all classic scripts, so `node --check`'s CommonJS goal matches). But a new/renamed `.js` is silently untested (rename fails cryptically as MODULE_NOT_FOUND).
- Python: L29–30 lists 10 of 27 tracked `.py`. Uncovered: 9 under `traced/` (`densify2/3/4.py`, `extract_frames.py`, `measure_sim{,2}.py`, `parse_cuts.py`, `run_hq.py`, `trace_one.py`) and all 8 under `traced/eval/`. A syntax error in any of them merges green. (All 10 listed files exist — no current breakage.)
Fix: derive from git, fail-closed, no per-file upkeep:
```bash
node --check $(git ls-files --cached '*.js')   # or: for f in studio/*.js; do node --check "$f"; done
python -m py_compile $(git ls-files --cached '*.py')
```

### M4. Gate asserts: exact-float max, precision-rounding cliffs (L41–45)
- L42 `assert max(m) == 12.32` passes only because `float('12.32')` and the literal `12.32` round to the same double. Verified: `float('12.320')`/`'12.3200'` still pass, but a regenerated CSV at higher precision (`12.3200000001`, `12.3249`) fails although gate semantics (≤15) are unchanged. Tolerate formatting/precision with `abs(max(m) - 12.32) < 0.005` (half the 2-dp quantum).
- L43–45 counts (`>12 == 5`, `>15/>20 == 0`) are the real gate semantics and are rightly exact — but note the cliff: 4 rows sit at exactly `12.0`, so a precision bump that turns `12.0` into `12.004` flips the `>12` count to 9 and reds CI. Acceptable if the gate definition is intended to be precision-sensitive; worth a comment stating so.
- L41 mean tolerance is *not* brittle: actual mean 7.672929… is 2.95e-05 from 7.6729 vs the 0.01 allowance. Keep.
- Minor (L36): `open()` without `newline=''`/`encoding=`; add `encoding='utf-8-sig', newline=''` (canonical CSV recipe; guards a Windows-rewritten BOM breaking the `frame` key). L38's bare list-compare assert dumps both 5390-element lists on failure — assert on first mismatch instead. L46–54 cross-check lengths of `episode/frames/anchors.json` but never that `frames['mae']` values equal the CSV's — a same-length wrong-values file passes.

### M5. Node 20 is EOL; versions float by patch (L15, L19)
- L19 `"20"` resolves the latest 20.x at run time. Node 20 reached EOL in April 2026 (current date Dec 2026): setup-node will eventually drop it, and it is unmaintained now. Bump to `22` (LTS to Apr 2027) or `24`. Note local check here ran node v22.20.0 — parser behavior for these classic scripts is not version-sensitive, but CI/local drift is real.
- L15 `"3.11"` likewise floats to the newest 3.11.x: fine and arguably desirable for security patches, but a future patch release can red CI with no repo change. There is no `.python-version`/`pyproject`/lockfile, so the exact interpreter is unrecordable/reproducible locally. Either pin an exact patch (accepting staleness) or keep minor-pin + log `python --version`/`node --version` in the job. Code floor is low (`ThreadingHTTPServer`, server.py:8 → ≥3.7; no 3.10+ syntax in compiled files), so a 3.11/3.12 matrix is cheap insurance if compat beyond 3.11 is ever claimed.
- Neither step installs deps — correct for `py_compile`/`node --check` (no imports executed; `build_data.py:21-22` imports cv2/numpy freely). Just don't let a future step assume imports work without a requirements file.

## Low

### L1. Actions/runner pinning (L9, L11, L13, L17)
`actions/checkout@v4`, `setup-python@v5`, `setup-node@v4` are mutable major tags (supply-chain + surprise-major risk), and `ubuntu-latest` floats the runner image (bash/curl behaviour can shift under the smoke test). Pin actions to full SHAs (Dependabot can maintain them) and consider `ubuntu-24.04`. Also add top-level `permissions: contents: read` — the token currently gets repo-default permissions for a read-only verification job.

### L2. Line endings: correct today, latent gaps (`.gitattributes:1-9`)
Verified good: `*.yml/*.py/*.js/*.html/*.css/*.md/*.json/*.csv/*.txt` are `text eol=lf`; `git check-attr` confirms `ci.yml` → `eol=lf`, index is LF, and a fresh Ubuntu checkout is LF regardless of the committer's OS. This is load-bearing: if `ci.yml` ever arrived CRLF, the heredoc terminator `PY` (L34/L56) would never match (`PY\r`), `kill $SRV\r` (L70) would fail, and paths would gain `\r`.
Latent gaps in the committed version: no `*.yaml` (renaming the workflow to `.yaml` silently loses LF protection), no `*.sh`, no `*.jsonc` (`opencode.jsonc` is tracked, currently LF by luck), and `.gitattributes`/`.gitignore` themselves are `unspecified`. No catch-all (`* text=auto eol=lf`) and no explicit binary rules (`*.jpg` ×135 tracked, `*.png`, `*.mp4`) — git's NUL-sniffing covers these in practice, but explicit is safer. (Note: during this review the working-tree `.gitattributes` gained `*.yaml text eol=lf`, `.gitignore text eol=lf`, and `*_log.txt binary` — uncommitted; `*.sh`/`*.jsonc`/jpg-png-mp4 binary rules are still absent.) Locally, many `traced/anchors/*.csv` are `w/crlf` despite the rule (regenerated by Windows tools after checkout); harmless in CI (fresh LF checkout + universal-newline CSV parsing) and masked in `git status` by normalization — don't mistake it for a CI risk or a clean bill for uncovered types.
Fix: add `*.yaml`, `*.sh`, `*.jsonc` lines, `*.jpg/*.png/*.mp4 binary`, optionally `.gitattributes text eol=lf`, then `git add --renormalize .` and re-check `git ls-files --eol`.

### L3. Gate logic lives only inside YAML (L34–56)
The `<<'PY'` quoting (L34) is correct (no shell expansion). But the gate can't be run locally on Windows/PowerShell without extracting it, and YAML indentation edits risk breaking it. Moving it to a tracked `.py` file (already `eol=lf`) makes it runnable/testable anywhere and shrinks the heredoc-CRLF surface in L2. Similarly the smoke test is bash-only by design (fine on `ubuntu-latest`).

### L4. Smoke test asserts status only (L63–69)
Health body (`{"ok":true}`) is printed but not asserted; the 206 probe doesn't check `Content-Range`/`Content-Length` or the 100 returned bytes — a server returning 206 with wrong bytes passes. Low: the custom Range handler (`server.py:39-68`) is exactly the kind of code worth byte-asserting. Also fixed port 8321 (L60) is fine on ephemeral runners but collides on shared/self-hosted ones (see M1).

## Nit
- L36/L46/L51/L53 `open()` without `with` — harmless in a one-shot step.
- Asserts vanish under `python -O`/`PYTHONOPTIMIZE`; not set in CI, but a gate that matters could use explicit `raise SystemExit(...)`.
- No `concurrency:` group (L3–5): superseded PR runs aren't cancelled — cost, not correctness.

## What's already right
Quoted heredoc; mean tolerance ≫ actual margin; integer gate counts cross-checked against `episode.json` (L41–49); JS list exactly matches tracked files + HTML script tags; Python list all exists and dep-free by design; `curl` without `-f` correctly captures 416; `127.0.0.1` binding + fixed port safe on hosted runners; `eol=lf` on `ci.yml`/`.py`/`.js`/`.csv`/`.json`; `bash -e` default means failures do fail the step (no silent green) except the stale-server edge in M1.

## Suggested patch sketch (not applied)
1. Job: `timeout-minutes: 10`, `permissions: contents: read`, pin `ubuntu-24.04` and action SHAs; node `20`→`22`.
2. JS/Python steps: `node --check` / `py_compile` over `$(git ls-files --cached '*.js'/'*.py')`.
3. Gate: move to `studio/verify_ci.py` with `newline=''`, `encoding='utf-8-sig'`, `abs(max(m)-12.32) < 0.005`, first-mismatch frame assert, and a `frames['mae']` vs CSV value check.
4. Smoke: `trap … EXIT` after `SRV=$!`, log to file, poll-health loop with `kill -0` + `--connect-timeout/--max-time/--retry-connrefused`, `wait` in trap; assert health body and `Content-Range` on the 206.
5. `.gitattributes`: add `*.sh`, `*.jsonc` (LF) and binary rules for jpg/png/mp4 (`*.yaml`/`.gitignore`/`*_log.txt binary` already added in working tree, uncommitted); renormalize.
