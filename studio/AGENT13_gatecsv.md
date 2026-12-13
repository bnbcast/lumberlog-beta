# AGENT13 gate CSV integrity audit

Read-only audit (Python `csv` pass only). Files audited in `traced/anchors/`:
`verify_all_v5.csv`, `verify_all_v6.csv`, `verify_all_v7.csv` (all present).

Columns in all three: `frame,t,shot,mae_half` (the prompt's "mae" = `mae_half`).
Percentiles recomputed with linear interpolation (NumPy-style); for v6/v7 the
nearest-rank method gives identical 2-dp results. Threshold counts use strict `>`.

## Per-file verdict

| File | Verdict | Data rows | Frame ids | `mae_half` range / validity | Recomputed mean/median/p90/p99/max/>12/>15/>20 | Stored claim | Match |
|---|---|---:|---|---|---|---|---|
| v5 | **PASS** (integrity; no claim supplied) | 5390 | 0..5389, exact index order, no gaps/dups/non-monotonic | min 2.05, max 15.53; 0 NaN/inf/out of [0,255] | 7.86 / 7.74 / 11.13 / 13.46 (nearest-rank 13.50) / 15.53 / 168 / 2 / 0 | — | n/a |
| v6 | **PASS** | 5390 | 0..5389, exact index order, no gaps/dups/non-monotonic | min 2.10, max 14.86; 0 NaN/inf/out of [0,255] | 7.68 / 7.58 / 10.82 / 11.91 / 14.86 / 19 / 0 / 0 | 7.68/7.58/10.82/11.91/14.86/19/0/0 | Exact, all 8 fields |
| v7 | **PASS** | 5390 | 0..5389, exact index order, no gaps/dups/non-monotonic | min 2.10, max 14.83; 0 NaN/inf/out of [0,255] | 7.68 / 7.57 / 10.81 / 11.87 / 14.83 / 10 / 0 / 0 | 7.68/7.57/10.81/11.87/14.83/10/0/0 | Exact, all 8 fields |

Unrounded means: v5 7.856035, v6 7.682944, v7 7.676614.
Note on `>12` vs `>=12`: v6 has four frames exactly 12.00 and v7 also four, so
`>=12` would be 23 (v6) / 14 (v7); the claims match the strict `>` counts.

## v6 -> v7 per-frame delta (5390 common frames, none exclusive to either)

- Improved (v7 < v6): **153**
- Worsened (v7 > v6): **96**
- Unchanged (exact at CSV precision): **5141**
- Changed: 249 / 5390 (4.6%); sum delta −34.12, mean delta −0.006330
  (mean rounds to 7.68 in both), median −0.01, p90 −0.01, p99 −0.04, max −0.03,
  `>12` 19 -> 10, `>15`/`>20` stay 0.
- Threshold crossings around 12: 10 frames crossed down
  (161, 504, 555, 737, 1245, 1485, 1614, 1766, 3083, 4520);
  1 crossed up (188: 11.97 -> 12.01). Net −9 matches the `>12` change.
- Largest improvements: frame 737 −2.67 (14.29 -> 11.62),
  2331 −2.58 (14.86 -> 12.28, the old v6 max), 2330 −2.53 (14.81 -> 12.28),
  554 −2.48, 1244 −2.31.
- Largest worsenings: only three are substantial — frame 187 +2.51
  (12.32 -> 14.83, now the v7 max), 656 +1.92 (12.26 -> 14.18),
  655 +1.73 (12.26 -> 13.99); every other worsened frame moved by ≤ +0.04.

Conclusion: v6 and v7 CSVs are internally intact and their stored gate claims
reproduce exactly; v7's small aggregate gains come from 153 improved frames
(incl. 10 down-crossings of the 12 threshold) outweighing 96 worsened frames,
93 of which changed by at most 0.04.
