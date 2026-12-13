# AGENT17 — Post-Pipeline Cleanup Candidates (READ-ONLY audit)

- **Date / snapshot:** 2026-12-13 17:52:44 local. Sizes below were re-measured on disk at snapshot time (`Get-ChildItem`, MD5 samples where noted), not copied from prior reports.
- **Scope:** This file only (`studio/AGENT17_cleanup.md`). **Nothing was deleted, moved, or modified.** No process was touched.
- **Sources read:** `studio/CLEANUP_AUDIT.md`, `studio/CLEANUP_studio.md`, `studio/CLEANUP_traced.md`, `studio/CLEANUP_blockrig.md`, `studio/CLEANUP_engine2.md` (all present). Also encountered and used for cross-check: `studio/AGENT16_disk.md`.
- **When to act:** Only **AFTER the current pipeline finishes**. At snapshot, `studio/verify_vs_ref.py traced/captain_lossless_raster.mp4` was still running (PID 4192), the newest log was `traced/verify_raster_ref_log.txt` (17:49), and `studio/server.py` was running (PID 3340). Precondition for any deletion below: no render / verify / build Python job active (idle `server.py` alone is not a blocker for Tier 1, but do not delete while a build is mid-run — see Tier 1 note on `build_data.py:335`).

## Explicitly protected — verified present, NOT candidates

| Protected path | Verified snapshot |
|---|---|
| `traced/frames_all/` | 5,390 files, 505,856,063 B |
| `traced/out_frames*` (`out_frames_v6/`, `out_frames_v7/`) | 5,390 files each; 1,237,813,465 B / 1,238,656,548 B |
| `traced/anchors/` | 7,615 files, 1,294,102,255 B |
| All `*.mp4` (root `videoplayback.mp4`, `originals/`, `traced/*.mp4` incl. `captain_lossless_raster.mp4` 3,247,393,277 B, `studio/data/diff.mp4` 288,376,185 B) | present; none listed as candidates |
| All core `*.py` / `*.txt` (pipeline scripts, `traced/cuts.txt`, `cuts_frames.txt`, `studio/build_data.py`, `build_diff.py`, `server.py`, `traced/eval/*.py`, …) | present; exceptions are only the Tier 2 named one-offs below, which need owner confirmation precisely because they conflict with a blanket `.py`/`.txt` rule |
| `studio/data/` | 4 files, 289,234,376 B (`diff.mp4`, `anchors.json`, `episode.json`, `frames.json`) |

**Protection-conflict note:** the task both says "protect all `.py`/`.txt`" and names `_k128_plan*.py`, `build_*_log.txt`, `verify_baseline*`, `_lossless_probe.py` as candidate examples. Resolution used here: Tier 1 contains only items that comply with the blanket protection; the named `.py`/`.txt` items are quarantined in Tier 2 as **REVIEW — owner must confirm** before deletion, and are reported as a separate subtotal.

## Tier 1 — Safe candidates after pipeline finishes (protection-compliant)

| # | Path | Files | Bytes | Regenerable how | Risk |
|---|---|---:|---:|---|---|
| 1 | `traced/__pycache__/hq_trace.cpython-311.pyc` | 1 | 14,002 | Python recompiles it on next import/run of `hq_trace.py`. Only `__pycache__` found workspace-wide in the scanned trees. | **LOW** — delete only when no traced Python job is running (file may be locked/recreated otherwise). |
| 2 | `studio/worst/ref_*.jpg` | 24 | 8,461,037 | Next full `studio/build_data.py` run rewrites them (`build_data.py:173`). Verified: `studio/data/episode.json` `worst[]` references only `worst/worst_00.jpg`…`worst_23.jpg` (24 unique, 0 `ref_`/`traced_` refs). Same class deleted and accepted in `CLEANUP_studio.md`; regenerated since by the v6/v7 builds. | **LOW** between builds. Do not delete mid-build: `build_data.py:335` falls back to reading `worst/ref_*.jpg` when its in-memory cache misses during a run. |
| 3 | `studio/worst/traced_*.jpg` | 24 | 7,352,285 | Same `build_data.py` run rewrites them (`build_data.py:352`); composites `worst_*.jpg` are self-contained (also stated in `studio/README.md:214`). | **LOW** between builds, same mid-build caveat. Will regrow on the next `build_data.py` run — only worth deleting if no further build is imminent. |

**Tier 1 total: 15,827,324 B (15.09 MiB).**

## Tier 2 — Named one-off scripts / logs (REVIEW: conflicts with blanket `.py`/`.txt` protection; owner-confirm, after pipeline)

All verified present at snapshot. No hits for these names in app code (`studio/*.py|js|html`, `traced/*.py`) except where noted; references in `.md` reports are noted per row.

| # | Path | Bytes | Regenerable how | Risk |
|---|---|---:|---|---|
| 4 | `studio/_k128_plan.py` | 1,601 | One-off print-only analysis (reads `traced/cuts*.txt` + `traced/anchors/verify_all_v5.csv`, prints retrace plan; `_k128_plan.py:6,19`). Recreate from its 36 lines if ever needed again; inputs are protected. | **LOW** — loss is convenience/provenance of the v5 plan only. |
| 5 | `studio/_k128_plan6.py` | 1,240 | Same pattern for v6 (`verify_all_v6.csv`, `_k128_plan6.py:16`); inputs protected. | **LOW**. |
| 6 | `studio/_lossless_probe.py` | 1,855 | Probe script (interpolation + YUV420 round-trip MAE vs `videoplayback.mp4`/`traced/frames_all`, `_lossless_probe.py:1-33`); recreate in ~33 lines from protected inputs. | **LOW–MED** — it documents the rationale for the lossless-raster experiment; keep if that decision provenance matters. |
| 7 | `studio/build_data_v6_log.txt` | 2,036 | Rerunning `studio/build_data.py` rewrites it (console capture). | **LOW–MED** — cited as provenance in `studio/QA_REPORT.md:36,70,80` (saturation −0.15, `anchors parsed=3798`). Deleting loses the cited evidence unless QA_REPORT is updated. |
| 8 | `studio/build_diff_log.txt` | 362 | Rerunning `studio/build_diff.py` (builds protected `studio/data/diff.mp4`). | **LOW** — no code/report citation found beyond `CLEANUP_AUDIT.md` history. |
| 9 | `studio/build_diff_v6_log.txt` | 362 | Rerunning `studio/build_diff.py`. | **LOW–MED** — cited in `studio/QA_REPORT.md:70`; same provenance caveat as #7. |
| 10 | `traced/render_v6_log.txt` | 339,024 | Console log of `traced/render_video.py` v6 run; only regenerated by a full re-render (expensive — do not rerun just for the log). No code refs. | **LOW** after render finished (at 16:02 snapshot in `CLEANUP_AUDIT.md` it was still active; mtime now 16:04). |
| 11 | `traced/render_v7_log.txt` | 355,272 | Same, v7 render. No code refs. | **LOW** after v7 render finished. |
| 12 | `traced/verify_baseline_log.txt` | 1,656 | Rerun `traced/verify_all.py`. No `verify_baseline.py` exists — log only. | **LOW** (`*.txt` blanket rule → Tier 2). |
| 13 | `traced/verify_v6_log.txt` | 1,644 | Rerun `verify_all.py`. | **LOW**. |
| 14 | `traced/verify_v7_log.txt` | 1,642 | Rerun `verify_all.py`. | **LOW**. |
| 15 | `traced/verify_raster_gate_log.txt` | 1,590 | Rerun the raster gate verify. | **LOW** once raster verification is confirmed done. |
| 16 | `traced/verify_raster_ref_log.txt` | 38 | Rerun the raster ref verify. Newest log at snapshot (17:49). | **LOW** only after the running raster verify (PID 4192 at snapshot) ends. |
| 17 | `traced/densify_gate_log.txt` | 362 | Rerun `traced/densify_gate.py`. | **LOW**. |
| 18 | `traced/extract_frames_log.txt` | 234 | Rerun `traced/extract_frames.py`. | **LOW**. |

**Tier 2 total: 708,918 B (0.68 MiB).** Headline reclaimable if Tier 1 is taken and the owner confirms Tier 2: **15,827,324 + 708,918 = 16,536,242 B (15.77 MiB).**

## Tier 3 — HOLD / REVIEW ONLY (excluded from reclaimable totals)

These look like temp/test dirs by name, but evidence says do not treat them as safe free space yet.

| Path | Files | Bytes | Regenerable how | Risk |
|---|---:|---:|---|---|
| `studio/_k128_backup_v6/` (`a*__t*.json` + `r*__t*.jpg`, 19 anchors) | 38 | 8,409,872 | Only by re-tracing those 19 anchors at the old pre-k128 settings; exact old bytes are **not** guaranteed reproducible. **Not duplicates:** every basename also exists in protected `traced/anchors/`, but sizes differ and MD5 samples (`a003__t5267.json`, `r003__t5267.jpg`, `a045__t77667.json`) all differ from the current anchors — this dir holds the sole copy of the pre-retrace versions (rollback/comparison value). No code refs found. | **HIGH** — hold until owner confirms current v6/v7 anchors are accepted and no rollback to these versions is wanted. |
| `studio/_k128_test2/` (`a045__t77700.json`, `r045__t77700.jpg`) | 2 | 644,418 | Single-anchor test trace; regenerable by re-running that one trace. Close to but **not identical** to `traced/anchors/` versions (both MD5s differ). No code refs found. | **LOW–MED** — presumably a superseded test output; confirm the adopted `a045__t77700` anchor is the intended keeper first. |

**Tier 3 total (excluded): 9,054,290 B (8.63 MiB).** If a future owner decision clears Tier 3 as well, the grand total would be 16,536,242 + 9,054,290 = **25,590,532 B (24.41 MiB)** — do not quote that as safe reclaimable today.

## Reviewed and explicitly NOT candidates

| Path | Bytes | Why kept |
|---|---:|---|
| `studio/verify_vs_ref.py` | 1,375 | Protected `.py`, reusable verifier (docstring usage, `verify_vs_ref.py:1-2`), and **actively running at snapshot** (PID 4192 on `captain_lossless_raster.mp4`). Not a one-off despite the recent mtime. |
| `studio/worst/worst_*.jpg` (24) | 1,995,968 | The composites actually referenced by `episode.json` `worst[].image`. |
| `traced/eval/*.py` (8 files) | 11,467 | Protected `.py` historical helpers (`CLEANUP_traced.md` notes some reference already-deleted older gate CSVs; still keep per `.py` rule). |
| `studio/thumbs/`, `studio/data/`, `blockrig/` source, `engine2/` | — | Data/thumbs protected or kept per `CLEANUP_studio.md`/`CLEANUP_blockrig.md`; `engine2/` remains absent per `CLEANUP_engine2.md`. No new candidate proposed from `blockrig/` in this pass. |
| Temp patterns | 0 | No `*.tmp`, `*.bak`, `*.part`, `*.log` (extension), `Thumbs.db`, or `.DS_Store` found in the scanned non-protected trees; the sole cache item is Tier 1 #1. |

## Warnings

1. **Timing is the whole ballgame.** This list is valid only after the pipeline finishes. The prior `frames_all` mid-pipeline deletion (documented in `CLEANUP_AUDIT.md` §STOP) is the failure mode to avoid repeating; Tier 1 #2/#3 additionally must not be deleted during a `build_data.py` run.
2. **Worst intermediates regrow.** `ref_*.jpg`/`traced_*.jpg` were already deleted once (`CLEANUP_studio.md`, 10,897,868 B then) and are back at 15,813,322 B combined because `build_data.py` reran for v6/v7. Deleting them again buys space only until the next build.
3. **Tier 2 savings are trivial (0.68 MiB)** — dominated by the two render logs. Their value is tidiness/provenance loss, not disk pressure; the two QA-cited build logs (#7, #9) are the ones to think about.
4. **Real disk pressure is elsewhere and protected.** Per `AGENT16_disk.md` (8.63 GiB workspace) and the protected sizes above, ~80% of the workspace is `traced/frames_all`, `out_frames_v6/v7`, `anchors`, and the raster MP4 — all explicitly protected here and untouched by this audit.

---

**Totals (snapshot 2026-12-13 17:52:44): Tier 1 safe-after-pipeline 15,827,324 B (15.09 MiB); Tier 2 owner-confirmed 708,918 B (0.68 MiB); Tier 1+2 = 16,536,242 B (15.77 MiB). Tier 3 hold excluded: 9,054,290 B. Deletions made by this agent: 0.**
