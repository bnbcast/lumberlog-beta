# AGENT35 — K128 anchor plate audit (current vs v6 backup)

Read-only audit. `studio/_run_k128.py` is deleted, so the 19-anchor list was taken
from the definitive on-disk set: the 19 `r*.jpg` plates (each with an `a*.json`
companion) in `studio/_k128_backup_v6/`, cross-checked against
`traced/anchors/densify_gate_mae.csv` (15/19 shot/t combos present verbatim; the
other four — shot 3 t6.233, shot 13 t21.833/t21.867, shot 63 t102.800 — are the
frames named in AGENT13, e.g. worst frame 187 and 655/656) and AGENT09's worst
frames. Current plate = same stem in `traced/anchors/r*.jpg`. All 19 current
plates, 19 backup plates, and 19 reference frames exist; all plates and sources
are 720x1280.

## Method

- Depicted frame `f = round(t_ms/1000 * 30)` from the filename (t in ms), as in
  `traced/hq_trace.py` `depicted_frame_of`; source =
  `traced/frames_all/{f+1:05d}.jpg` (1-based names).
- Half-res MAE: `cv2.resize(img,(360,640))` on both plate and source, float32
  mean absolute difference over all pixels/channels — the same definition as
  `traced/hq_trace.py:98-99` and `traced/verify_all.py:19-21`.
- `delta = current - backup` (negative = improved). Improved: delta < -0.05;
  worsened: delta > +0.05; flat: |delta| <= 0.05. Deltas computed unrounded,
  displayed at 2dp (so rounded-column subtraction can differ by 0.01, e.g.
  `r003__t5267`: 9.89-9.64=0.25 vs true +0.244 -> +0.24).
- This audits plate-vs-source at each plate's own depicted frame only — not
  video-frame MAE (`verify_all_v7.csv`), where neighbouring frames use the
  nearest plate and encoding/scale losses apply (see AGENT13).

## Results (19 plates)

| Plate | Shot | t (s) | Frame | Current MAE | Backup MAE | Delta | Verdict |
|---|---:|---:|---:|---:|---:|---:|---|
| `r003__t5267.jpg` | 3 | 5.267 | 158 | 9.89 | 9.64 | +0.24 | worsened |
| `r003__t5367.jpg` | 3 | 5.367 | 161 | 9.93 | 10.23 | -0.30 | improved |
| `r003__t6233.jpg` | 3 | 6.233 | 187 | 13.17 | 10.66 | +2.51 | worsened |
| `r009__t16833.jpg` | 9 | 16.833 | 505 | 5.74 | 6.83 | -1.09 | improved |
| `r009__t18467.jpg` | 9 | 18.467 | 554 | 4.92 | 7.19 | -2.27 | improved |
| `r013__t21833.jpg` | 13 | 21.833 | 655 | 12.64 | 10.87 | +1.77 | worsened |
| `r013__t21867.jpg` | 13 | 21.867 | 656 | 12.94 | 10.90 | +2.04 | worsened |
| `r015__t24567.jpg` | 15 | 24.567 | 737 | 10.18 | 12.26 | -2.07 | improved |
| `r023__t41467.jpg` | 23 | 41.467 | 1244 | 7.26 | 9.54 | -2.28 | improved |
| `r024__t41867.jpg` | 24 | 41.867 | 1256 | 4.79 | 6.67 | -1.87 | improved |
| `r029__t49467.jpg` | 29 | 49.467 | 1484 | 6.03 | 8.08 | -2.05 | improved |
| `r032__t53767.jpg` | 32 | 53.767 | 1613 | 9.29 | 10.62 | -1.34 | improved |
| `r032__t55367.jpg` | 32 | 55.367 | 1661 | 9.79 | 10.05 | -0.26 | improved |
| `r034__t58833.jpg` | 34 | 58.833 | 1765 | 4.32 | 5.49 | -1.16 | improved |
| `r045__t77667.jpg` | 45 | 77.667 | 2330 | 10.97 | 12.82 | -1.85 | improved |
| `r045__t77700.jpg` | 45 | 77.700 | 2331 | 10.95 | 12.93 | -1.98 | improved |
| `r063__t102800.jpg` | 63 | 102.800 | 3084 | 8.64 | 9.89 | -1.25 | improved |
| `r074__t114967.jpg` | 74 | 114.967 | 3449 | 6.30 | 7.69 | -1.39 | improved |
| `r091__t150633.jpg` | 91 | 150.633 | 4519 | 3.36 | 4.75 | -1.39 | improved |

## Summary

- **Improved 15 / worsened 4 / flat 0** (robust: smallest |delta| is 0.24, so
  any flat threshold up to ±0.10 — indeed up to 0.24 — gives the same counts).
- Mean MAE: backup 9.32 -> current 8.48 (mean delta -0.84); median delta -1.34.
  Improved plates average -1.50; worsened average +1.64 (n=4).
- **Worst regression: `r003__t6233.jpg`** (shot 3, t6.233, frame 187):
  10.66 -> 13.17, **+2.51**. Next: `r013__t21867` +2.04 (10.90 -> 12.94) and
  `r013__t21833` +1.77 (10.87 -> 12.64); the fourth worsened plate,
  `r003__t5267`, is marginal at +0.24.
- Best improvement: `r023__t41467` -2.28 (9.54 -> 7.26), then
  `r009__t18467` -2.27.
- Regressions are concentrated in shots 3 and 13 only: both shot-13 plates
  worsened by >1.7, and shot 3 worsened on 2 of its 3 plates (including the
  worst) while its middle plate improved slightly (-0.30). All other 14 plates
  across 11 shots improved.
