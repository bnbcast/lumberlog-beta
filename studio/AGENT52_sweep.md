# AGENT52 — detect_cuts.py threshold sweep (0.3 / 0.5)

Input: `originals/captain_instant_original.mp4`
Reference: `traced/cuts.txt` (110 interior cuts, unchanged)
Script: `traced/detect_cuts.py` (`--compare traced/cuts.txt`, default 30 fps;
matched = reference frame with a detected frame within ±1 frame)

Commands run (2 ffmpeg decode passes total; 0.4 intentionally not run here):

```
python traced/detect_cuts.py --video originals/captain_instant_original.mp4 --threshold 0.3 --out-dir studio/_cuttest52a --compare traced/cuts.txt
python traced/detect_cuts.py --video originals/captain_instant_original.mp4 --threshold 0.5 --out-dir studio/_cuttest52b --compare traced/cuts.txt
```

## Results

| Threshold | Detected | Matched (vs 110 ref) | Missed | Extra (>1f from any ref) |
|---:|---:|---:|---:|---:|
| 0.3 | 135 | 110 | 0 | 24 |
| 0.5 | 68 | 68 | 42 | 0 |

## Detail

### Threshold 0.3 — `studio/_cuttest52a`
- All 110 reference cuts matched; none missed.
- 24 extra frames (frame numbers @30 fps, >1f from any reference):
  373, 537, 587, 620, 857, 1072, 1411, 1799, 1831, 2675, 3441, 3510, 3535,
  3547, 3595, 3899, 4056, 4109, 4305, 4453, 4480, 4540, 4654, 5123
- Arithmetic note: 135 detected − 24 extra = 111 detections fall within ±1f
  of a reference, but only 110 references exist — reference frame 3261
  (108.700s) has two detections within tolerance (frames 3261 and 3262), so
  the second is not counted in `extra_frames` by the script's ±1f rule.

### Threshold 0.5 — `studio/_cuttest52b`
- 68 of 110 reference cuts matched; 42 missed; no extra detections.
- Missed frames (@30 fps):
  43, 110, 151, 310, 340, 365, 476, 651, 653, 660, 1143, 1273, 1482, 1671,
  1698, 1861, 2041, 2152, 2401, 2447, 2780, 2828, 2892, 3085, 3118, 3412,
  3644, 3673, 3717, 3749, 3858, 4139, 4175, 4226, 4343, 4386, 4761, 4795,
  4829, 4952, 4996, 5097

## Notes
- Counts independently re-verified from the scratch `cuts.txt` files before
  cleanup (unique detected frames = detected counts above).
- `traced/cuts.txt` was never written to (still 110 lines after the runs).
- Scratch dirs `studio/_cuttest52a` and `studio/_cuttest52b` were deleted
  after results were captured.
