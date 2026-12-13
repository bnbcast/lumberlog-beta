# AGENT57 — Git Hygiene Audit (read-only)

Date: 2026-12-13 · Scope: `.gitignore`, `.gitattributes`, tracked blobs, workspace-vs-ignore coverage, branch/remote/log.
Method: light read-only git only (`git ls-files`, `--eol`, `--others --ignored/--exclude-standard`, `check-ignore`, `status`, `log`, `branch`, `remote`, `rev-list`) + filesystem sizes. No files modified except this report; `.gitignore`/`.gitattributes` edits are recommendations only.
Caveat: sibling agents were actively writing during the audit — `git status` changed between snapshots (see §5). Numbers below are the final snapshot unless noted.

## Verdict

**Healthy.** The tracked repo is tiny (280 files, 6.94 MB) against an 8.5 GB workspace because `.gitignore` is doing its job: 18,733 ignored files, **zero** heavy files leaking into untracked-not-ignored, no tracked file >1 MB. Remaining issues are small hardening gaps (one implicit-only dir, narrow media/frame patterns, incomplete `.gitattributes` coverage, NUL-laden logs), none urgent.

## 1. Tracked blobs (`git ls-files` + filesystem size)

- 280 tracked files, **6.94 MB total** (7,279,549 B). By top dir: `studio/` 213 files / 4.51 MB, `traced/` 63 / 2.43 MB, root + `.github` 4 files / ~0.004 MB.
- **Anything >5 MB: none. >1 MB: none.** Largest tracked blob is 0.74 MB — two orders of magnitude under GitHub's 100 MB hard limit.
- Largest tracked files:

| Size | File |
|---|---|
| 776,727 B (0.741 MB) | `studio/data/anchors.json` |
| 409,066 B (0.390 MB) | `traced/render_v8_log.txt` |
| 355,272 B (0.339 MB) | `traced/render_v7_log.txt` |
| 339,024 B (0.323 MB) | `traced/render_v6_log.txt` |
| 334,504 B (0.319 MB) | `traced/render_v9_log.txt` |
| 115,344 B (0.110 MB) | `studio/worst/worst_00.jpg` |
| 111,359 B (0.106 MB) | `traced/anchors/verify_delivery_gate.csv` |
| ~0.105 MB ×5 | `traced/anchors/verify_all_v5–v9.csv`, `verify_baseline_check.csv` |

- 21 files >100 KB; the rest are small. By extension: `.jpg` 135 files / 3.05 MB (44% of tracked bytes — `studio/thumbs/` 111 files, `studio/worst/worst_*.jpg` 24), `.txt` 25 / 1.41 MB, `.csv` 20 / 0.94 MB, `.json` 3 / 0.82 MB, `.md` 60 / 0.49 MB, `.py` 27 / 0.07 MB.
- Note: 4 of the 5 largest tracked files are `render_v*_log.txt` (≈1.37 MB combined) — and per §4 they don't diff as text. If they'd ever be dropped, gate CSVs already carry the fidelity evidence (the `.gitignore`'s own stated philosophy). Optional, owner's call.
- Note: `studio/data/anchors.json` (776,727 B) contains **zero LF bytes** — a single-line minified blob, so any change is a whole-file diff. Same for `episode.json`/`frames.json` (`git ls-files --eol` → `i/none`). Diff-hostility only, not a size problem.

## 2. Workspace vs `.gitignore` completeness

Workspace totals (filesystem): `.` 8,509 MB — `traced/` 8,105 MB (18,460 files), `studio/` 304 MB, `videoplayback.mp4` 68.9 MB, `originals/` 29.1 MB, `blockrig/` 2.18 MB, `.git/` 19.8 MB.

Heavy ignored content is correctly ignored (`git ls-files --others --ignored --exclude-standard` = 18,733 files), spot-verified with `check-ignore -v`:

| Heavy item | Size | Covered by |
|---|---|---|
| `traced/captain_lossless_raster.mp4` | 3,097 MB | `*.mp4` |
| `traced/captain_traced{,_v5_backup,_v6_backup,_v7_backup,_v8}.mp4` | ~410–425 MB each | `*.mp4` |
| `traced/anchors/` `*.json` (3,802 files) | 812 MB | `traced/anchors/*.json` |
| `traced/out_frames_v9/` (5,390 files) | 1,181 MB | `traced/out_frames_v*/` |
| `traced/frames_all/` (5,390 files) | 482 MB | `traced/frames_all/` |
| `traced/anchors/r*.jpg` (3,802 files, all `r`-prefixed) | 423 MB | `traced/anchors/r*.jpg` |
| `studio/data/diff.mp4` | 275 MB | `*.mp4` |
| `videoplayback.mp4`, `originals/captain_instant_original.mp4` | 68.9 MB, 29.1 MB | `*.mp4` |
| `studio/worst/ref_*.jpg` + `traced_*.jpg` (48 files; dir total 18.0 MB, only `worst_*.jpg` tracked) | ~16 MB | lines 30–31 |
| `studio/_k128_backup_v6/` (38 files) | 8.0 MB | line 20 |
| `blockrig/` (plain copy, no nested `.git`, no submodule) | 2.18 MB | `blockrig/` |
| `__pycache__/` in `studio/`+`traced/` | negligible | `__pycache__/` |

**Untracked-not-ignored at final snapshot: only small text files** — `traced/detect_cuts.py` (~4.5 KB) and peer-agent reports `studio/AGENT51_framesgen.md`, `AGENT52_sweep.md`, `AGENT53_densify4.md`, `AGENT55_repro2.md`, `AGENT56_delivery.md`. No heavy leak.

Transient observation: mid-audit, `studio/_cuttest51/`, `_cuttest52a/`, `_cuttest52b/` (2 tiny `.txt` each) appeared as untracked-not-ignored, then vanished before the final snapshot (peer cleanup). The `_cuttest*/` scratch pattern is not in `.gitignore`.

### Gaps & recommended `.gitignore` additions (not applied)

1. **`originals/` has no explicit rule** — it is clean today only because its sole file matches `*.mp4`. Any `.txt`/`.png`/`.json` dropped there would surface as untracked. Add `originals/` (consistent with the file's "media deliverables are local" comment) or `originals/*`.
2. **Media extensions incomplete** — only `*.mp4`, `*.mov`, `*.wav`. One `git add .` after a sibling produces `.webm`/`.mkv`/`.mp3`/`.m4a` would commit hundreds of MB. Add (gitignore has no brace expansion — one per line): `*.webm *.mkv *.avi *.m4v *.mp3 *.m4a *.aac *.flac *.ogg *.opus`. None present today.
3. **Frame-store patterns are narrow** — `traced/frames_all/`, `traced/out_frames/`, `traced/out_frames_v*/`. A future `frames_v2/` or `out_frames_test/` would leak. Generalize to `traced/frames_*/` and `traced/out_frames*/`.
4. **`traced/anchors/r*.jpg` is exact-fit** — works (all 3,802 jpgs are `r*`), but a new prefix would leak. No `.jpg` in `traced/anchors/` is tracked (only `.csv`/`.txt`), so `traced/anchors/*.jpg` is safe.
5. **Dead patterns (harmless)** — `traced/out_frames/` (dir absent; only `out_frames_v9/` exists) and `studio/_k128_test2/` (absent). Keep as forward-protection or prune; no action needed.
6. **Watch-out — do NOT add blanket `*.log` or `*.png`/`*.jpg`:** `*_log.txt` evidence files and `studio/thumbs/`+`worst_*.jpg` are intentionally tracked.
7. Defensive standard entries, none present today: `.env` / `.env.*` (secret-leak guard), `node_modules/` (root only — currently covered only inside ignored `blockrig/`), `.vscode/`, `.idea/`, `Thumbs.db`, `desktop.ini`, `*.part`, `*.crdownload`, `*~`, `*.bak`.
8. Optional: `studio/_cuttest*/` if those dirs are scratch rather than evidence (they were cleaned up by their owner mid-audit, suggesting scratch).

## 3. `.gitattributes` sanity

Current file (9 lines): whitelist `text eol=lf` for `*.yml *.py *.js *.html *.css *.md *.json *.csv *.txt`. Index state (`git ls-files --eol`, 280 files): 94 `i/lf w/lf`, 25 `i/lf w/crlf`, 20 `i/-text`, 135 `i/-text w/-text attr/` (the jpgs), 3 `i/none w/none` (data JSONs).

- **Works as intended for covered text files**: everything in the index is LF. This matters here because the machine's `core.autocrlf=true` (confirmed via `git config --get core.autocrlf`).
- **25 files `i/lf w/crlf`** (benign, not churn): the 20 gate CSVs + `traced/anchors/hq*_list.txt` (3) + `traced/cuts{,_frames}.txt` (2), all under `traced/anchors/`. Worktree copies are pure CRLF (e.g. `verify_all_v9.csv`: 0 NUL, 5,391 CRLF — Python `csv` writer on Windows), index is LF, and `git status` correctly shows them clean thanks to the `text` attr normalizing on comparison. No action; just don't be surprised by CRLF when reading them locally.
- **135 tracked `.jpg` (3.05 MB) have no attribute at all** (`attr/` unspecified; `git check-attr` confirms). Git auto-detects them as binary, so nothing is corrupted today, but nothing explicitly prevents text conversion either. Add `*.jpg binary` (plus defensive `*.png *.gif *.mp4 *.mov *.wav binary`).
- **Missing extensions among tracked files**: `*.jsonc` (`opencode.jsonc` — attr unspecified, LF today by luck), `.gitignore`/`.gitattributes` themselves (unspecified), and `*.yaml` (only `*.yml` listed). No `* text=auto` fallback, so any new extension (`.sh`, `.toml`, `.yaml`, `.ts`…) inherits `core.autocrlf` — LF discipline then depends on each clone's config. Recommend adding `*.yaml *.jsonc *.sh *.toml`, or a baseline `* text=auto eol=lf` with binary overrides for images/media — the latter needs a `git add --renormalize` dry-run + diff review first (it would re-check the 25 CRLF-worktree files and the 20 logs below).
- **20 tracked `*_log.txt` files are classified `-text` (binary) despite `*.txt text`**: all `build_*_log.txt`, `render_v*_log.txt`, `verify_*_log.txt`. Sample check: `traced/verify_delivery_log.txt` contains 830 NUL bytes (captured progress/binary fragments). Consequence: `git log --stat` shows `Bin 0 -> 1662 bytes` for it in HEAD, and GitHub shows no diff — the 1.37 MB of render logs are unreviewable as diffs. Options: strip NULs at capture time, mark `*_log.txt binary` deliberately to make it explicit, or stop tracking logs (gate CSVs remain). Low severity; owner's decision.

## 4. Branch / remote / log state

- Single local branch `main`, tracking `origin/main`; `rev-list --left-right --count HEAD...origin/main` = `0 0` (in sync, nothing ahead/behind). No other local or remote branches, no tags, not a shallow repository, no `.gitmodules` (no submodules).
- Remote: `origin https://github.com/bnbcast/lumberlog-beta.git` (fetch = push), remote HEAD branch `main`, "up to date". (Repo name vs local dir `RobloxShorts` mismatch is cosmetic only.)
- Log: exactly **2 commits**, both 2026-12-13:
  - `494c40c` "Traced studio engine v9: vector pipeline, studio UI, lossless raster proof" (initial, 278 files)
  - `e14d953` (HEAD) "evidence: delivery transcode gate 8.2892 rejected, keep v9 master (7.6729)" (`verify_delivery_gate.csv` + `verify_delivery_log.txt`)
- `.git/` object store is 19.81 MB vs 6.94 MB tracked worktree (~2.9×) — normal for a 2-commit snapshot history, no bloat concern.
- Working tree at final snapshot (peer churn, nothing staged observed): ` M studio/build_data.py`, ` M traced/densify4.py`, untracked `studio/AGENT51/52/53/55/56_*.md` + `traced/detect_cuts.py` (+ this file). Earlier snapshots showed only `?? traced/detect_cuts.py`, then transient `_cuttest*/` dirs — i.e. the tree is actively changing under audit; re-run `git status` before committing anything.

## 5. Prioritized recommendations (for the repo owner; none applied here)

- **P1 (one-line each, zero risk):** add `originals/`; add missing media extensions (`*.webm *.mkv *.avi *.m4v *.mp3 *.m4a *.aac *.flac *.ogg *.opus`); generalize `traced/frames_*/`, `traced/out_frames*/`, `traced/anchors/*.jpg`; add `.env.*` guard.
- **P2:** `.gitattributes` — add `*.jpg binary` (+ png/gif/mp4/mov/wav), `*.yaml`, `*.jsonc`, `*.sh`, `*.toml`; consider `* text=auto eol=lf` baseline after a renormalize dry-run.
- **P3 (decisions, not defects):** NUL-containing `*_log.txt` — strip at capture, mark binary, or drop from tracking. Single-line `studio/data/*.json` — pretty-print at build if diffs matter.
- **No action:** dead ignore patterns (`traced/out_frames/`, `studio/_k128_test2/`) are harmless forward-protection.

## Repro

```
git ls-files | <size via filesystem>   # 280 files, 6.94 MB, max 0.74 MB, none >5 MB/1 MB
git ls-files --others --ignored --exclude-standard | wc -l   # 18,733
git ls-files --others --exclude-standard                     # only small .py/.md (peers)
git check-ignore -v videoplayback.mp4 traced/out_frames_v9 traced/anchors/x.json
git ls-files --eol                                           # 94 lf/lf, 25 i/lf w/crlf, 20 -text logs, 135 jpg attr/, 3 none
git status -sb; git branch -vv; git remote -v; git log --oneline; git rev-list --count HEAD  # 2
```
