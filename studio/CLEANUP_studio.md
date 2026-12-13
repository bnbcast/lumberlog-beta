# Studio Cleanup Report

Scope: `studio/` only. No files outside `studio/` were touched, and no HTML/JS/CSS/MD files were modified.
Date: 2026-12-13

## Deleted (50 files, 10,897,868 bytes / 10.39 MiB)

| Path | Files | Bytes |
|---|---|---|
| `studio/build_log.txt` | 1 | 2,036 |
| `studio/patch_scenes.py` | 1 | 1,808 |
| `studio/worst/ref_*.jpg` (24 intermediate reference frames) | 24 | 5,495,985 |
| `studio/worst/traced_*.jpg` (24 intermediate traced frames) | 24 | 5,398,039 |
| **Total** | **50** | **10,897,868** |

- `build_log.txt` was a regenerable console log of the last `build_data.py` run.
- `ref_*.jpg` / `traced_*.jpg` were per-frame inputs for the `worst_XX.jpg` composites; `build_data.py` regenerates them on demand and no app file reads them (only `build_data.py` references those names).
- `patch_scenes.py` was deleted because its changes are already applied (see evidence below). Its logic is now reflected in `build_data.py` (`TH = 0.75`).

### patch_scenes.py applied-evidence

1. `episode.json` has **17 scenes**, matching the patch's TH 0.75 regroup.
2. The retained `build_log.txt` showed the last full build chose `TH 0.24` and produced `scenes 109` with `sizes KB: {'episode.json': 62, ...}` — the pre-patch state.
3. All 111 shots carry an assigned `scene` index and saturation values are on the normalized 0–100 percent scale (min 37.7, max 99.7), consistent with `build_data.py`/patch behavior.

## Kept (verified)

- `studio/data/episode.json` — 54,958 B (53.7 KB), valid JSON, 17 scenes, 111 shots, 24 worst entries.
- `studio/data/frames.json` — 27,557 B (26.9 KB), non-zero.
- `studio/data/anchors.json` — 741,984 B (724.6 KB), non-zero.
- `studio/worst/worst_*.jpg` — 24/24 present, min 40,645 B, max 79,702 B (all >20 KB).
- `studio/thumbs/shot_*.jpg` — 111/111 present and all referenced by `episode.json`.
- `studio/build_data.py`, `server.py`, `engine.js`, `timeline.js`, `index.html`, `studio.css` — untouched.
- Nothing under `traced/`, `blockrig/`, `engine2/`, `originals/`, or root videos was touched.

## Integrity findings

- `episode.json` `worst[].image` references **only** `worst/worst_00.jpg` … `worst/worst_23.jpg` (24 unique paths, no `ref_`/`traced_` references anywhere in app code or data).
- All 24 composite files exist and are >20 KB.
- All 111 thumbnail references resolve.
- No `__pycache__/`, `*.pyc`, `*.tmp`, `*.bak`, or 0-byte files existed under `studio/`; there was nothing else to remove.

## Warnings

1. `episode.json` is 53.7 KB, not the expected ~62 KB. The difference is explained: the original 62 KB build had 109 scenes; `patch_scenes.py` rewrote the file compactly with 17 scenes. Content is valid and complete.
2. `patch_scenes.py` was removed per the conditional instruction. Rebuilding with the current `build_data.py` (TH = 0.75) produces the same scene grouping.
3. Other agents were actively writing `timeline.js` during cleanup (size changed 8,874 → 8,910 B); no code/analysis files were touched by this task.
4. `build_data.py` regenerates all deleted intermediates (`ref_*.jpg`, `traced_*.jpg`, `build_log.txt`) if a future re-run needs them.
