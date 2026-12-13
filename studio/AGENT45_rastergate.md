# AGENT45 — Raster Gate Independent Spot-Check

Read-only spot-check of `traced/verify_raster_gate_log.txt`:
`frames=5390 mean=0.53 median=0.48 p90=0.89 p99=1.40 max=1.65 over20=0 over15=0 over12=0`
Worst listed: frame 1633 (t=54.433, shot 32) MAE 1.65.

## Method (independent recomputation)

- Input: `traced/captain_lossless_raster.mp4` — 5390 frames, 1080x1920, 30 fps (OpenCV `VideoCapture`).
- For each sampled 0-based video frame `f`: seek (`CAP_PROP_POS_FRAMES=f`), decode one frame, `cv2.resize` both decoded frame and source JPG to 360x640, MAE = mean absolute difference over all pixels/channels (`np.abs(a-b).mean()`, float32) — same definition as `traced/verify_all.py:19-21`.
- Indexing (critical): `frames_all/` is 1-based (`00001.jpg` … `05390.jpg`; no `00000.jpg`). `verify_all.py:17` pairs video frame `f` with `frames_all/{f+1:05d}.jpg`. Samples below use that pairing; literal `%05d` of `f` is shown only to document the off-by-one effect.

## Results

| video frame f | source file (f+1) | MAE half-res (360x640) | rounded |
|---|---|---:|---:|
| 0 | `00001.jpg` | 0.4459 | 0.45 |
| 1633 | `01634.jpg` | 1.6470 | 1.65 |
| 4000 | `04001.jpg` | 0.7888 | 0.79 |

Decode sanity: seek+read succeeded for all three; post-read position = f+1; decoded shape 1920x1080x3; source shape 1280x720x3.

Literal off-by-one comparison (frame f vs `frames_all/{f:05d}.jpg`, for documentation only):

- f=0: `00000.jpg` missing.
- f=1633 vs `01633.jpg`: MAE 14.9703 — one-frame temporal misalignment, not a gate failure.
- f=4000 vs `04000.jpg`: MAE 11.1410 — same off-by-one effect.

## Verdict

Consistent with the log.

- Frame 1633 independently reproduces the log's worst/max value: 1.6470 → 1.65, exactly the reported `max=1.65` and worst entry `(1633, 54.433, 32, 1.65)`.
- Frames 0 (0.45) and 4000 (0.79) lie near the reported mean 0.53 and well below max 1.65, as expected for arbitrary samples.
- No sample contradicts mean 0.53 / max 1.65. (Only 3 frames sampled; full mean not recomputed — light spot-check as requested.)
