# AGENT16 — Read-Only Disk Audit

- **Date:** 2026-12-13 17:51:37 +07:00
- **Workspace:** `C:\Users\User\Documents\OpenCode\RobloxShorts`
- **Method:** PowerShell `Get-ChildItem -Recurse -File -Force | Measure-Object Length -Sum` only.
- **Safety:** READ-ONLY. Nothing was deleted, moved, or modified (other than this report). A past cleanup deleted `frames_all` mid-pipeline — do not repeat that while the pipeline is running.

## Totals

| Metric | Value |
|---|---|
| Total workspace size | 9,265,776,826 bytes = 8,836.5 MB = **8.629 GB (GiB)** |
| Total file count | **24,324 files** |
| Free space on C: | **25.37 GB free** |
| Used on C: | 126.94 GB |
| Total C: | 152.31 GB |

C: is at ~83% used (25.37 / 152.31 GB free). The workspace alone is 8.63 GB, ~34% of currently free space on C:.

## Size per top-level directory

| Directory | Files | Size MB | Size GB | Share of workspace |
|---|---:|---:|---:|---:|
| `traced/` | 23,825 | 8,433.5 | 8.236 | ~95.4% |
| `studio/` | 252 | 302.8 | 0.296 | ~3.4% |
| `originals/` | 1 | 29.1 | 0.028 | ~0.3% |
| `blockrig/` | 244 | 2.2 | 0.002 | ~0.02% |
| `engine2/` | — | — | — | **ABSENT** (not present in workspace) |
| Root files | 2 | 68.9 | 0.067 | `videoplayback.mp4` (68.9 MB), `opencode.jsonc` (~0 MB) |

### `traced/` subdirectories

| Subdirectory | Files | Size MB |
|---|---:|---:|
| `traced\anchors\` | 7,615 | 1,234.2 |
| `traced\out_frames_v7\` | 5,390 | 1,181.3 |
| `traced\out_frames_v6\` | 5,390 | 1,180.5 |
| `traced\frames_all\` | 5,390 | 482.4 |
| `traced\eval\` | 8 | ~0.0 |
| `traced\__pycache__\` | 1 | ~0.0 |

(Remaining `traced\` size is loose files at its root — see Top 10.)

### `studio/` subdirectories (for context)

| Subdirectory | Files | Size MB |
|---|---:|---:|
| `studio\data\` | 4 | 275.8 |
| `studio\worst\` | 72 | 17.0 |
| `studio\_k128_backup_v6\` | 38 | 8.0 |
| `studio\thumbs\` | 111 | 1.1 |
| `studio\_k128_test2\` | 2 | 0.6 |

## Top 10 largest files

| # | Size | Bytes | Path (relative to workspace) |
|---:|---:|---:|---|
| 1 | 3,097.0 MB | 3,247,393,277 | `traced\captain_lossless_raster.mp4` |
| 2 | 424.3 MB | 444,944,964 | `traced\captain_traced_v7.mp4` |
| 3 | 423.7 MB | 444,316,662 | `traced\captain_traced.mp4` |
| 4 | 409.4 MB | 429,293,845 | `traced\captain_traced_v5_backup.mp4` |
| 5 | 275.0 MB | 288,376,185 | `studio\data\diff.mp4` |
| 6 | 68.9 MB | 72,270,330 | `videoplayback.mp4` |
| 7 | 29.1 MB | 30,507,585 | `originals\captain_instant_original.mp4` |
| 8 | 1.04 MB | 1,091,729 | `traced\anchors\a083__t130873.json` |
| 9 | 1.03 MB | 1,081,379 | `traced\anchors\a083__t132067.json` |
| 10 | 1.02 MB | 1,070,155 | `traced\anchors\a074__t113898.json` |

The top 5 files alone account for ~4,629.5 MB (~52% of the workspace). There is a sharp cliff after #7 (29.1 MB) — everything else is ≤ ~1 MB per file, so the bulk is concentrated in a handful of videos plus thousands of frame/anchor files.

## Regenerable heavy artifacts — KEEP-WHILE-PIPELINE-RUNS

> **Do NOT delete these while the pipeline is running** (a past cleanup deleted `frames_all` mid-pipeline). They are regenerable in principle, but only safe to remove when no render/trace job is active and downstream stages no longer reference them.

| Artifact | Measured size | Files | Status |
|---|---:|---:|---|
| `traced\frames_all\` | 482.4 MB (~482 MB expected) | 5,390 | **KEEP-WHILE-PIPELINE-RUNS** |
| `traced\out_frames_v6\` | 1,180.5 MB (~1.2 GB each expected) | 5,390 | **KEEP-WHILE-PIPELINE-RUNS** |
| `traced\out_frames_v7\` | 1,181.3 MB (~1.2 GB each expected) | 5,390 | **KEEP-WHILE-PIPELINE-RUNS** |
| `traced\anchors\` | 1,234.2 MB | 7,615 | **KEEP-WHILE-PIPELINE-RUNS** |
| `traced\captain_lossless_raster.mp4` (“raster”, ~3.2 GB) | 3,097.0 MB (3.247 GB decimal / 3.02 GiB) | 1 file | **KEEP-WHILE-PIPELINE-RUNS** |
| `studio\data\diff.mp4` | 275.0 MB | 1 file | **KEEP-WHILE-PIPELINE-RUNS** |

Subtotal of the above regenerable heavy artifacts: ~7,100.5 MB (~6.94 GB), i.e. ~80% of the entire workspace. If they were ever cleared (only when safe), `traced\` would drop from 8.24 GB to roughly the traced mp4s (~1.26 GB) plus small scripts/logs.

Notes:
- No directory literally named `raster\` exists; the raster artifact is the single file `traced\captain_lossless_raster.mp4` (3,097.0 MB).
- No `engine2\` directory exists at the workspace top level (checked — ABSENT).
- `anchors\` is larger than a single `out_frames*` dir (1,234.2 MB across 7,615 JSON files, the largest ~1.04 MB each).
- Duplicate-ish traced outputs worth a human decision (not deleted here): `captain_traced.mp4` (423.7 MB), `captain_traced_v7.mp4` (424.3 MB), and `captain_traced_v5_backup.mp4` (409.4 MB) coexist.
