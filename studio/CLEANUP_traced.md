# Cleanup report — traced/

Date: 2026-12-13
Scope: `traced/` only. Nothing under `studio/`, `blockrig/`, or `engine2/` was modified.

## Summary

- **26 files deleted** (plus the `traced/__pycache__/` directory).
- **5,084,824 bytes freed (4.85 MB).**
- All `.py`, `.mp4`, `cuts*.txt`, `README_PIPELINE.md`, anchor `.json`/`.jpg`, and non-zero provenance CSVs were kept.

## Deleted files

### Render / trace logs — 9 files, 1,853,732 bytes
| Path | Bytes |
|---|---:|
| traced/render_log.txt | 395,402 |
| traced/render2_log.txt | 394,088 |
| traced/render3_log.txt | 383,874 |
| traced/render4_log.txt | 337,436 |
| traced/render5_log.txt | 334,130 |
| traced/hq96_log.txt | 2,990 |
| traced/hq_log.txt | 2,714 |
| traced/hq2_log.txt | 2,676 |
| traced/densify4_log.txt | 422 |

### Stale eval spot-check images — 11 files, 2,770,613 bytes
| Path | Bytes |
|---|---:|
| traced/eval/v4_worst_f195.jpg | 436,975 |
| traced/eval/t20_75_shot11_final.jpg | 370,906 |
| traced/eval/v4_podium_f3135.jpg | 265,850 |
| traced/eval/t104_5_podium_final.jpg | 251,864 |
| traced/eval/t127_75_shot81_final.jpg | 241,594 |
| traced/eval/t90_25_boundary_final.jpg | 231,860 |
| traced/eval/t75_mid_final.jpg | 218,884 |
| traced/eval/v5_worst_f2139.jpg | 197,283 |
| traced/eval/v4_cu_f3165.jpg | 191,359 |
| traced/eval/v5_cu.jpg | 191,359 |
| traced/eval/t105_5_cu_final.jpg | 172,679 |

`.py` helpers in `traced/eval/` were kept.

### Superseded gate CSVs — 4 files, 446,477 bytes
| Path | Bytes |
|---|---:|
| traced/anchors/verify_all.csv | 112,390 |
| traced/anchors/verify_all_v2.csv | 111,438 |
| traced/anchors/verify_all_v3.csv | 111,404 |
| traced/anchors/verify_all_v4.csv | 111,245 |

`traced/anchors/verify_all_v5.csv` was **kept**.

### Caches / zero-byte — 2 files, 14,002 bytes
| Path | Bytes |
|---|---:|
| traced/__pycache__/hq_trace.cpython-311.pyc | 14,002 |
| traced/anchors/hq_list2_existing.txt | 0 |

The `__pycache__` directory was removed recursively. No other `.pyc` or `*.tmp` files existed under `traced/`.

## Kept-critical evidence

### Official gate `verify_all_v5.csv`
- Exists: `traced/anchors/verify_all_v5.csv`
- Size: **111,071 bytes** (> 100 KB precondition met before deleting older CSVs)
- Lines: **5,391** = 1 header (`frame,t,shot,mae_half`) + **5,390 frame rows**
- Sample: `0,0.0,0,6.18` / `1,0.033,0,9.58`

### Official consumer
`studio/build_data.py` reads only v5:
- Line 5 comment: `traced/anchors/verify_all_v5.csv (official exhaustive gate, 5390 frames)`
- Line 50: `with open(os.path.join(AN, 'verify_all_v5.csv'), newline='') as fh:`

No other `verify_all*.csv` reference exists in `studio/`.

### Anchors
- `traced/anchors/*.json`: **3,633**
- `traced/anchors/*.jpg`: **3,633**
- Zero-byte anchor `.json`/`.jpg`: **none**

### Provenance CSVs retained (non-zero)
| Path | Bytes |
|---|---:|
| traced/anchors/densify_mae.csv | 16,459 |
| traced/anchors/densify2_mae.csv | 12,187 |
| traced/anchors/densify3_mae.csv | 4,749 |
| traced/anchors/densify4_mae.csv | 27,257 |
| traced/anchors/hq_mae.csv | 3,780 |
| traced/anchors/hq_mae2.csv | 3,310 |
| traced/anchors/hq96_mae.csv | 11,825 |

## Integrity findings / warnings

1. **One zero-byte file found and deleted:** `traced/anchors/hq_list2_existing.txt` (0 bytes). It was not an anchor `.json`/`.jpg`.
2. **No malformed (0-byte) anchor JSON/JPG.** All 3,633 pairs are non-zero.
3. **Legacy CSV consumers remain** and reference deleted historical gates:
   - `traced/densify4.py` → `anchors/verify_all.csv`
   - `traced/eval/analyze_verify.py` → `traced/anchors/verify_all.csv`
   - `traced/eval/size_densify4.py` → `anchors/verify_all.csv`
   - `traced/eval/map_hq.py` → `anchors/verify_all_v2.csv`
   - `traced/eval/map_hq2.py` → `anchors/verify_all_v3.csv`
   - `traced/eval/map_hq96.py` → `anchors/verify_all_v4.csv`
   - `traced/eval/error_budget.py` → `anchors/verify_all_v4.csv`

   These are historical analysis helpers. The official studio pipeline (`studio/build_data.py`) does not use them. Re-running them requires regenerating the corresponding CSV with `traced/verify_all.py`.
4. `traced/README_PIPELINE.md` line 436 documents the v4 historical gate; this is descriptive text only, no code dependency.
5. No `.tmp` files and no residual `.pyc` / `__pycache__` / 0-byte files remain under `traced/` after cleanup.
