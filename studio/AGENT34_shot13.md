# AGENT34 — Shot 13 (frames 650–660): v6 vs v7, K128 `a013` pair regression check

**Verdict: REVERT the `a013` pair only.** Restore `a013__t21833` + `a013__t21867`
(.json + .jpg) from `studio/_k128_backup_v6/` into `traced/anchors/`. Keep the rest of
K128 (globally it improved: `mae_half >12` frames 19 → 10). No anchors were edited in
this pass — read-only quantification only.

## 1. Worsened frames, 650–660 (`traced/anchors/verify_all_v6.csv` vs `_v7.csv`, `mae_half`)

Exactly **2 of 11** frames worsened; the other 9 are bit-identical v6→v7:

| frame | t | csv shot | v6 | v7 | Δ |
|---|---|---|---|---|---|
| 650 | 21.667 | 11 | 8.77 | 8.77 | 0.00 |
| 651 | 21.700 | 12 | 10.16 | 10.16 | 0.00 |
| 652 | 21.733 | 12 | 10.05 | 10.05 | 0.00 |
| 653 | 21.767 | 12 | 8.96 | 8.96 | 0.00 |
| 654 | 21.800 | 13 | 10.63 | 10.63 | 0.00 |
| **655** | **21.833** | **13** | **12.26** | **13.99** | **+1.73 (+14.1%)** |
| **656** | **21.867** | **13** | **12.26** | **14.18** | **+1.92 (+15.7%)** |
| 657 | 21.900 | 13 | 9.89 | 9.89 | 0.00 |
| 658 | 21.933 | 13 | 11.97 | 11.97 | 0.00 |
| 659 | 21.967 | 13 | 11.64 | 11.64 | 0.00 |
| 660 | 22.000 | 14 | 10.92 | 10.92 | 0.00 |

- Window mean 650–660: 10.683 → 11.015 (+0.332). CSV shot-13 mean (654–659): 11.442 → 12.050 (+0.608).
- Both frames were already >12 in v6, so reverting won't clear the >12 gate for shot 13 —
  it removes only the K128-added regression. Shot 13 is intrinsically hard: source frames
  655↔656 differ by MAE 40.2 full-res (extreme motion), and the *unchanged* neighbouring
  anchors already sit at plate MAE 7.56 (f653) / 10.60 (f658) half-res.
- Global context: 96 frames worsened >0.005, 153 improved, 5,141 unchanged; overall mean
  7.683 → 7.677. F655/656 are the only material regressions in 600–700. Neighbours being
  identical confirms the damage is confined to the two retraced anchor frames themselves
  (655 = `t21833`, 656 = `t21867`); the other `a013` anchors are not in the backup dir,
  i.e. were not part of the K128 pair.

## 2. Plate MAE — current vs `_k128_backup_v6` copies

Plate MAE = stored anchor render `r013__t*.jpg` vs source `traced/frames_all/{f+1:05d}.jpg`
(the `traced/eval/error_budget.py` definition), plus an independent cv2 `fillPoly` re-render
of each `.json` as a cross-check:

| frame / anchor | current (v7) stored-r full / half | backup (v6) stored-r full / half | Δ half |
|---|---|---|---|
| 655 `t21833` | 13.837 / 12.638 | 12.092 / 10.866 | **+1.772** |
| 656 `t21867` | 14.096 / 12.941 | 12.097 / 10.901 | **+2.040** |

Re-render cross-check (my render vs same source, full / half): f655 cur 13.612/12.509 vs
bak 11.925/10.770 (Δ +1.687/+1.739); f656 cur 13.901/12.833 vs bak 11.956/10.824
(Δ +1.945/+2.009). Same conclusion. My-render vs stored-r discrepancy is ~2.3 full / ~1.4
half for *both* versions (renderer AA differences), so the relative comparison is valid,
and the backup pair is internally consistent — safe to restore as-is.

Independent replication: direct cv2 seek of `captain_traced_v6_backup.mp4` vs current
`captain_traced.mp4` against `videoplayback.mp4` (half-res) gives Δ +1.71 (f655) /
+1.93 (f656), ~0 elsewhere. Absolute values differ from the CSVs because the CSV gate
references `frames_all/*.jpg`, not the mp4 decode; the deltas agree.

## 3. Why the retrace is worse

- Current: 533 / 532 layers, 529 / 526 unique colours, 48px base grid (404,516 B / 462,746 B).
- Backup v6: 1,016 / 1,016 layers, 994 / 999 unique colours, 32px base grid (616,248 B / 698,575 B).

K128 (128 quantised layers) sits on a *coarser* 48px base grid than the v6 pair's 32px
grid, leaving fewer total layers/colours. On this high-motion shot that trade loses
~+1.7–2.0 MAE. The only benefit of keeping current is smaller files — not worth it on
the worst shot (v7 worst-shots list: shot 13 max 14.18, rank 2).

## Recommendation

**Revert just these four files** (expected: f655 13.99 → ~12.26, f656 14.18 → ~12.26,
all other frames in 650–660 unchanged; shot 13 remains >12 and needs denser anchors,
not K128, if it is ever revisited):

```
studio/_k128_backup_v6/a013__t21833.json → traced/anchors/a013__t21833.json
studio/_k128_backup_v6/a013__t21867.json → traced/anchors/a013__t21867.json
studio/_k128_backup_v6/r013__t21833.jpg  → traced/anchors/r013__t21833.jpg
studio/_k128_backup_v6/r013__t21867.jpg  → traced/anchors/r013__t21867.jpg
```

Then re-render + re-verify (`traced/verify_all.py`) to confirm. Not executed here.
