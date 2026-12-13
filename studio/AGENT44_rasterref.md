# AGENT44 — Independent spot-check: lossless raster vs reference

Read-only verification of `traced/verify_raster_ref_log.txt` (UTF-16LE) against
an independent `cv2` seek-decode of 3 frames. No files modified except this note.

## Exhaustive log summary (as stated)

```
fullres1080 n 5390 mean 5.02 median 4.759 p90 7.23 p99 10.623 max 11.605 over12 0 over20 0
half360     n 5390 mean 5.05 median 4.783 p90 7.276 p99 10.868 max 11.798 over12 0 over20 0
worst fullres frames: [(1632, 11.605), (1649, 11.579), (1647, 11.578),
                       (1651, 11.518), (1638, 11.517), (1634, 11.513),
                       (1636, 11.476), (1645, 11.470)]
```

Producer: `studio/verify_vs_ref.py` — sequential `read()`, full-res MAE =
`mean(|fa.astype(float32) - fb.astype(float32)|)` over all pixels/channels,
ref = root `videoplayback.mp4`.

## Independent reproduction (this check)

- Files: `traced/captain_lossless_raster.mp4` vs root `videoplayback.mp4`
  (both: 5390 frames, 30 fps, 1080×1920 — matches log `n 5390`).
- Method: separate `cv2.VideoCapture` per file, `set(CAP_PROP_POS_FRAMES, idx)`
  then `read()`; verified `get(POS_FRAMES)` before/after read (e.g. 2139→2140)
  to rule out off-by-one/seek misses. Same float32 mean-abs-diff formula.
- Frames decoded: 0, 2139, 4000 (all shape `(1920, 1080, 3)` in both videos).

| frame | full-res MAE | per-channel BGR MAE | vs log distribution |
|-------|-------------:|---------------------|---------------------|
| 0     | 4.462422 | 3.192 / 3.904 / 6.291 | below median 4.759 |
| 2139  | 3.799181 | 2.783 / 3.373 / 5.242 | below median |
| 4000  | 7.322190 | 6.410 / 7.008 / 8.549 | just above p90 7.23 |

Sample mean of the 3 = **5.195**, vs exhaustive mean 5.02 (Δ ≈ 0.17, well
within 3-sample variation). All three lie inside [0, max 11.605]; none near
the worst-frame cluster (~1632–1651), which was not sampled.

## Verdict

**Consistent.** The exhaustive stats (mean 5.02, median 4.759, p90 7.23,
p99 10.623, max 11.605) are plausible against these independent samples:
all three MAEs fall in the expected central-to-upper range and the sample
mean closely tracks the exhaustive mean. A 3-frame check cannot by itself
confirm the mean/max over all 5390 frames, but nothing contradicts the log.
