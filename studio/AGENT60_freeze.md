# AGENT60 — Captain episode freeze checklist (reproducible + pushed)

Date of checks: 2026-12-13 (evening, +0700). Method: read-only — `git log/status/show/diff`,
file reads, CSV/JSON recomputation, MD5/size probes, OpenCV property probes, local
`py_compile` / `node --check` / CI-snippet equivalents, GitHub Actions API (read-only).
No pipeline script was executed against media; no file other than this one was written by AGENT60.

## Verdict

**NOT YET DECLARABLE.** The pushed HEAD is green and internally consistent, but the
working tree contains uncommitted fixes for three of the four named breaks
(`traced/detect_cuts.py` untracked, `traced/densify4.py` + `studio/build_data.py` modified,
plus untracked AGENT51/52/53/55/56 docs). A freeze declaration requires those to be
committed, pushed, and CI-green on the new SHA (§6). Everything below is split
**HEAD (pushed)** vs **working tree (WT)** so the gap is exact.

## 1. Repo state

| Item | State | Status |
|---|---|---|
| Remote | `origin https://github.com/bnbcast/lumberlog-beta.git` (fetch/push) | DONE |
| Branch | `main`, tracking `origin/main`; only branch (local + remote-tracking) | DONE |
| Log (whole history = 2 commits) | `494c40c` "Traced studio engine v9…" (2026-12-13 19:27 +0700) → `e14d953` "evidence: delivery transcode gate 8.2892 rejected, keep v9 master (7.6729)" (2026-12-13 20:20 +0700). HEAD at check start = `e14d953fa51df4ec14aa5426339c99fb0715f769`; HEAD tree = 280 tracked files | DONE |
| HEAD vs origin | `main...origin/main` in sync at `e14d953` before WT edits landed | DONE |
| Working tree clean? | **No.** Last snapshot: ` M studio/build_data.py`, ` M traced/densify4.py`, `?? studio/AGENT51_framesgen.md`, `?? studio/AGENT52_sweep.md`, `?? studio/AGENT53_densify4.md`, `?? studio/AGENT55_repro2.md`, `?? studio/AGENT56_delivery.md`, `?? traced/detect_cuts.py` (+ this AGENT60 file). Scratch dirs `studio/_cuttest51/52a/52b/` were created by AGENT51/52 tests and removed. These WT edits appeared *during* this check (concurrent agents) — re-snapshot before committing | **OPEN** |
| Media tracked in git? | None. `git ls-files` contains zero `*.mp4`, zero `frames_all/`, zero plate `a*.json`/`r*.jpg` (see §3 for what that obliges a fresh clone to supply) | DONE (by design, documented) |

## 2. CI green runs

Workflow: `.github/workflows/ci.yml` — `node --check` ×3 JS, `py_compile` of selected
Python, gate-CSV + studio-data integrity asserts (5,390 rows, mean≈7.6729, max 12.32,
over12=5, anchors=3802, shots=111), server smoke (health + Range 416/206).

| Check | Evidence | Status |
|---|---|---|
| Run for `494c40c` | Actions run `49110272987`, completed/**success**, 2026-12-13T12:35:51Z (`api.github.com/.../actions/runs?head_sha=494c40c…` → `total_count:1`) | DONE |
| Run for HEAD `e14d953` | Actions run `49114678933`, completed/**success**, 2026-12-13T13:20:30Z (same API query; `gh` CLI not installed locally, API used instead) | DONE |
| Local equivalent (this machine) | `py_compile` exit 0 for all CI-listed files **plus** `traced/densify4.py` + `traced/detect_cuts.py`; `node --check` exit 0 ×3; CI gate+data assert snippet re-run locally → `gate+data OK mean=7.6729 max=12.32` | DONE |
| Server smoke locally | Not re-run locally; covered by both GitHub runs above | DONE (via CI) |
| CI on the *fixed* WT code | `densify4.py`/`detect_cuts.py`/`build_data.py` fixes are uncommitted, so **no CI run covers them** (and `ci.yml`'s py_compile list does not name `densify4.py`/`detect_cuts.py`/`parse_cuts.py`/`eval/*` — local cover only) | **OPEN** — commit+push, then require a new success run on the new SHA before declaring freeze |

Note: CI green proves tracked CSV/JSON integrity only — it never touches the
gitignored media (§3), so it cannot by itself prove a fresh clone reproduces the episode.

## 3. Media placement for a fresh clone (all gitignored — operator must supply)

`.gitignore`: `*.mp4`, `traced/frames_all/`, `traced/out_frames*/`,
`traced/anchors/*.json`, `traced/anchors/r*.jpg`, `blockrig/`.
On this disk every item below is present and verified; on a fresh clone **each is OPEN**
until placed (steps 1–5), then regenerable/validatable by the given check.

| # | Path (exact) | Required content / provenance | Verified on this disk | Fresh-clone status |
|---|---|---|---|---|
| 1 | `originals/captain_instant_original.mp4` | **The 720×1280 gate master** — sole source for `frames_all/` and every gate number. 30,507,585 B, MD5 `A141536FA24D8B95EB09B9B81BCAD5F3`, OpenCV: 5,390 f @30 fps, 720×1280. Never substitute `videoplayback.mp4` (different encode; silently shifts MAE) | DONE | **OPEN** — place file, verify size/MD5 |
| 2 | `traced/frames_all/` (derived) | Regenerate: `python traced/extract_frames.py` (defaults to item 1, `extract_frames.py:11–12`). Must yield 5,390 JPGs `00001.jpg…05390.jpg` (file *n* = frame *n−1*). Gate consumers read it blindly — count-check before any verify run | DONE — 5,390 files present | **OPEN** — run + count |
| 3 | `videoplayback.mp4` (repo root) | 1080×1920 studio Reference (`build_data.py:28` REF; UI "Reference"). 72,270,330 B, MD5 `BD917786CCFF1583CD4F12C5887C082C`, 5,390 f @30, 1080×1920. **Not** the gate master | DONE | **OPEN** — place file |
| 4 | `traced/captain_traced.mp4` | v9 deliverable/final (`build_data.py:29` FIN; `render_video.py` default out). 445,506,294 B, MD5 `94FC7CC750AC9434BC07A539AB8AFE23`, 5,390 f @30, 1080×1920, video-only | DONE | **OPEN** — place file (or re-render: §3.8/`render_video.py` defaults, ~15 min) |
| 5 | `traced/anchors/a*.json` + `r*.jpg` | **3,802 plate pairs** (3,633 original + 165 `densify_gate` + 4 v9 exact f159/1258/1662/3450). ~1.2 GB, gitignored, **not in git and not producible by one command** — restore from the artifact backup this workspace was built from; the full chain (batch→densify rounds→HQ→gate densify→render) is the only from-scratch path and is multi-hour. Verify: 3,802 + 3,802 files, 0 zero-byte | DONE — 3,802 + 3,802 present | **OPEN** — restore + count |
| 6 | `studio/data/diff.mp4` (derived, optional for data but needed by UI Diff mode) | 288,508,870 B on this disk; product of `studio/build_diff.py` (tracked script, gitignored product) | DONE | **OPEN** — regenerate if Diff mode wanted |
| 7 | `traced/captain_lossless_raster.mp4` | 3,247,393,277 B QC master only (qp0 yuv444p, High444 — not browser-safe). **Not required** for reproduction or studio | DONE (present, optional) | N/A — optional |
| 8 | `traced/captain_traced_v5…v8` backups (4 files, 429–445 MB) | Labelled history only; not required. `captain_delivery.mp4` must **stay absent** (§5) | DONE (present; delivery absent as designed) | N/A |
| 9 | Python deps | No `requirements.txt`/`pyproject` in repo. Needed: `opencv-python` (`cv2`), `numpy`; `imageio-ffmpeg` optional (ffmpeg fallback for `detect_cuts.py`/`render_video.py`) | DONE on this disk (imports used in checks above) | **OPEN** — fresh clone must install; consider adding a requirements file at freeze |

Tracked-in-git inputs a fresh clone *does* get: all scripts + gate CSVs
(`verify_all_v5…v9.csv`, `verify_delivery_gate.csv`), `traced/cuts.txt` (110 cuts, 921 B),
`traced/cuts_frames.txt` (112 values, 648 B), `studio/data/*.json`, `studio/thumbs/` (111),
`studio/worst/worst_*.jpg` (24), logs. Item 5 is the one irreplaceable-by-git input.

## 4. Remaining known breaks — rechecked current states

Original set from AGENT07 (items 1a/1b/9b + build_data literals, cf. AGENT38/AGENT55).
"HEAD" = pushed `e14d953`; "WT" = current working tree.
Note: the WT is actively changing under concurrent agents — minutes after the snapshot
above, further WT edits landed (`traced/densify_gate.py`, `traced/eval/analyze_verify.py`,
`traced/eval/size_densify4.py`, `traced/parse_cuts.py` modified; `studio/AGENT57_githygiene.md`
+ `AGENT59_newep.md` appeared). §4 statuses are as-of the snapshot; re-verify each file's
diff at commit time (§6 step 1). None of those edits are in pushed HEAD regardless.

### 4.1 scdet

| | |
|---|---|
| HEAD state | `traced/scdet.log` missing (still missing in WT — verified `Test-Path` = False); legacy `traced/parse_cuts.py:2` opens it UTF-16 cwd-relative and **cannot re-run**. No literal ffmpeg `scdet` command documented anywhere; `traced/README_PIPELINE.md:356` still references only the stale log |
| WT fix | `traced/detect_cuts.py` (untracked, 4,766 B) — "replaces the lost scdet step": ffmpeg `select='gt(scene,T)'` + `lavfi.scene_score` (default T=0.4), `--compare` diff vs reference within ±1 frame, frames-only mode. **But no threshold is proven to reproduce Captain's 110 cuts**: AGENT52 sweep vs `originals/captain_instant_original.mp4` — T=0.3 → 135 detected (all 110 matched, 24 extra +1 duplicate-in-tolerance), T=0.5 → 68 detected (42 missed, 0 extra); T=0.4 was designed-in but **not run** in that sweep |
| Status | **OPEN** (bypass exists in WT, equivalence unproven, tool undocumented in README_PIPELINE, `parse_cuts.py` legacy path still dead). Captain chain unaffected: committed `cuts.txt` is present and verified (110 values, first 1.433, last 177.733) |

### 4.2 densify4

| | |
|---|---|
| HEAD state | Broken as-is (AGENT07 #2): hardcoded `anchors/verify_all.csv` (line 31-equiv.) which does not exist on disk → `FileNotFoundError`; literals `179.67`/`5390`/`30` |
| WT fix | `traced/densify4.py` modified (uncommitted): `GATE_CSV` env, default `verify_all_v9.csv` (exists, 110,920 B), `EP_FPS`/`EP_DURATION` env; `build_jobs()` plan run read-only by AGENT53 → **0 jobs** (correct: v9 has 0 frames >18 and every shot already has first/last depicted) |
| Residual | Docstring still says "MAE > 15" while code thresholds at >18 (line 38); ancillary `traced/eval/size_densify4.py:7` and `traced/eval/analyze_verify.py:5` still hardcode the missing unversioned `verify_all.csv` and fail as-is; `verify_all.py:8` default *output* is still unversioned `verify_all.csv` (naming drift, mainline unaffected) |
| Status | Mainline **DONE in WT / OPEN at HEAD** (needs commit+push); eval helpers **OPEN** (fix or explicitly waive as legacy) |

### 4.3 cuts_frames generator

| | |
|---|---|
| HEAD state | File present and valid (112 values `0…5390`, monotonic, sums to 5,390; `[0]+round(cut*30)+[5390]` from `cuts.txt` recomputes with 0 mismatches) but **no generator on disk** (AGENT07 #3) |
| WT fix | `traced/detect_cuts.py` frames-only mode (`--cuts traced/cuts.txt`) is now the sole writer (`write_outputs`, lines 47–57). AGENT51 verified: generated file line-identical to tracked `traced/cuts_frames.txt` (112/112 values; sole byte diff = trailing CRLF, 650 B vs 648 B), tracked files untouched |
| Status | **DONE in WT / OPEN at HEAD** (commit `detect_cuts.py`; accept or strip the trailing-newline diff) |

### 4.4 build_data.py literals

| | |
|---|---|
| HEAD state | `GATE_CSV` default already switched to `verify_all_v9.csv` (`build_data.py:50`, env-overridable) — the AGENT38-era v5 default is gone. Remaining literals at HEAD: `FPS=30.0`, `W,H=1080,1920`, `179.67` (×2: cuts tail + meta duration), `round(tnom*30)` (line 86, bypasses the FPS const), `round(f/30)` in worst_meta |
| WT fix | Modified (uncommitted): `EP_FPS`/`EP_DURATION`/`EP_W`/`EP_H` env (Captain values as defaults), `round(tnom*FPS)`, `f/FPS`, meta duration = `EP_DURATION` |
| Still literal in both | `REF=videoplayback.mp4` (line 28), `FIN=traced/captain_traced.mp4` (line 29), meta `title/creator/source/final` strings, `'generated': '2026-12-13'`, docstring "3,633 traced plates" (line 7 — stale, actual 3,802), `WORST_N=24`, seed `1234`. AGENT38's non-literal risks also stand (FIN opened without `isOpened()` assert → silent empty worst grid; gate CSV ↔ FIN version unbound) |
| Status | Captain freeze: literals are now env-defaulted constants, documented — **DONE-in-WT** for fps/duration/size. Generic new-episode portability: **OPEN** (by design for a Captain freeze; needs REF/FIN/meta parameterization + AGENT38 fixes) |

Ancillary carried break (AGENT07 #4 / AGENT55 #4): `traced/anchors/hq_backup/` still
missing and `hq_trace.py` has no restore-if-worse logic — HQ retrace is unconditional
overwrite. **OPEN** (waive explicitly or accept manual-backup discipline; not exercised
by CI or by the v9 gate record).

## 5. Delivery-transcode decision record

| Item | Evidence | Status |
|---|---|---|
| Decision | **REJECT delivery transcode — keep v9 master `traced/captain_traced.mp4` as deliverable.** Recorded in commit `e14d953` message and `studio/AGENT56_delivery.md` (untracked in WT — commit it with the fix batch) | DONE (decision) / OPEN (AGENT56 doc commit) |
| Evidence artifacts (tracked at HEAD) | `traced/anchors/verify_delivery_gate.csv` (5,390 rows — note: under `anchors/`, not `traced/` as some briefs cited) + `traced/verify_delivery_log.txt` (UTF-16LE), added by `e14d953` (5,391 insertions) | DONE |
| Numbers (recomputed from CSVs this check) | Delivery: mean **8.2892**, median 8.17, p90 11.33, p99 12.48, max 13.39 (f1361), **over12 = 218**, over15/20 = 0. v9 master: mean **7.6729**, median 7.57, p90 10.80, p99 11.85, max 12.32 (f187), **over12 = 5**, over15/20 = 0. Paired: delivery worse on 5,365/5,390 frames (AGENT56) — systematic, not noise | DONE |
| Deliverable file state | `traced/captain_delivery.mp4` **absent** (deleted after rejection) — no size/codec benefit is auditable; direct delivery-vs-v9 decoded MAE is therefore unrecoverable and was correctly not fabricated (AGENT56 §3) | DONE |
| Revisit condition | Any future delivery encode must beat the master gate on a full 5,390-frame `verify_all.py` run (mean ≤ 7.6729 **and** over12 ≤ 5) with the MP4 retained until the verdict is recorded | OPEN (standing rule) |

## 6. Freeze sign-off — ordered steps to flip every OPEN to DONE

1. **OPEN** — Re-snapshot `git status`; commit the WT batch: `traced/detect_cuts.py`,
   `traced/densify4.py`, `studio/build_data.py`, `studio/AGENT51_framesgen.md`,
   `AGENT52_sweep.md`, `AGENT53_densify4.md`, `AGENT55_repro2.md`, `AGENT56_delivery.md`,
   this `AGENT60_freeze.md`. Working tree must be clean afterwards (scratch dirs already removed).
2. **OPEN** — Push; record the new CI run (success) on the new SHA via Actions API.
   Optionally extend `ci.yml` py_compile list to cover `densify4.py`/`detect_cuts.py`
   in the same commit so CI guards the fixes.
3. **OPEN** — Waive-or-fix the ancillary breaks in the commit/PR text: eval helpers
   (`size_densify4.py`, `analyze_verify.py`), legacy `parse_cuts.py`/`scdet.log`,
   `densify_gate.py:37` v5 default, `verify_all.py:8` unversioned default,
   `hq_backup/` absence. Silent carriage is the only unacceptable option.
4. **OPEN** — Fresh-clone smoke (the actual reproducibility proof CI cannot give):
   place §3 items 1+3+4+5, run `extract_frames.py` (count = 5,390), re-run gate snippet
   (mean 7.6729 / max 12.32 / over12 5), optionally `GATE_CSV=verify_all_v9.csv python studio/build_data.py`
   and confirm `episode.json` gate block unchanged.
5. **OPEN** — Document `detect_cuts.py` in `traced/README_PIPELINE.md` (replace the stale
   `scdet.log` reference) and state the scdet-equivalence caveat (no threshold proven ==
   110 cuts; frames-only mode is the proven path given `cuts.txt`).

Until 1–2 are done the honest declaration is: **Captain v9 is pushed and CI-green at
`e14d953` (gate 7.6729, delivery transcode rejected), and reproducible from this disk;
the WT hardening batch is verified locally but not yet part of the pushed record.**
