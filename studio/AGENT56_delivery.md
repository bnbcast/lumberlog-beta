# AGENT56 — Delivery Transcode Verdict

## Verdict: REJECT delivery transcode — keep master

Keep `traced/captain_traced.mp4` (v9 master) as the deliverable. The delivery-autopsy numbers below show the transcode was systematically worse than the master on essentially every frame, with no verifiable compensating benefit left on disk (`captain_delivery.mp4` was deleted after rejection — confirmed absent, see §3).

## 1. Evidence used (on disk only)

| Artifact | Actual path on disk | Notes |
|---|---|---|
| Delivery gate CSV | `traced/anchors/verify_delivery_gate.csv` (111,359 B) | Brief cited `traced/verify_delivery_gate.csv`; that path does not exist — the file lives under `traced/anchors/`. 5,390 rows + header `frame,t,shot,mae_half`. |
| Delivery gate log | `traced/verify_delivery_log.txt` (1,662 B, UTF-16LE) | Decoded as UTF-16 for reading. |
| v9 master | `traced/captain_traced.mp4` (445,506,294 B) | 5,390 frames, 30 fps, 1080x1920 (OpenCV). Gate 7.6729 (see §2). |
| v9 gate CSV/log (cross-check) | `traced/anchors/verify_all_v9.csv`, `traced/verify_v9_log.txt` (UTF-16LE) | Used to recompute the v9 mean/max/over12 independently. |
| Delivery MP4 | `traced/captain_delivery.mp4` — **ABSENT** | Searched whole workspace: the only `*delivery*` files on disk are the CSV and log above. Expected deleted state confirmed (see §3). |

Gate definition (`traced/verify_all.py:19-21`): each decoded MP4 frame and the matching source JPG in `traced/frames_all/{f+1:05d}.jpg` are both resized to 360x640 (half-res), MAE = `np.abs(a-b).mean()` (float32). So `mae_half` is error **vs. source**, not delivery-vs-v9 pixel distance.

## 2. Recomputed gate numbers (CSV, all 5,390 frames)

| Metric | Delivery transcode | v9 master (`captain_traced.mp4`) | Delta (delivery − v9) |
|---|---:|---:|---:|
| n frames | 5,390 | 5,390 | — |
| mean `mae_half` | **8.289171** (≈8.29) | **7.672929** (≈7.6729) | **+0.616241 (+8.03%)** |
| median | 8.17 | 7.57 | +0.60 |
| p90 | 11.33 | 10.80 | +0.53 |
| p99 | 12.48 | 11.85 | +0.63 |
| max | **13.39** (frame 1361, t=45.367, shot 26) | **12.32** (frame 187, t=6.233, shot 3) | +1.07 |
| over12 (`mae_half > 12`) | **218** (4.045% of frames) | **5** (0.093%) | **+213 frames (43.6×)** |
| over15 / over20 | 0 / 0 | 0 / 0 | — |

Delivery log line matches the recomputation exactly: `frames=5390 mean=8.29 median=8.17 p90=11.33 p99=12.48 max=13.39 over20=0 over15=0 over12=218`.
v9 log line likewise: `frames=5390 mean=7.67 median=7.57 p90=10.80 p99=11.85 max=12.32 over20=0 over15=0 over12=5`, and the CSV recomputation gives the brief's 7.672929 → 7.6729.

Paired per-frame comparison (both CSVs aligned by frame index, verified identical frame sequences):
delivery worse on **5,365 / 5,390 frames (99.54%)**, v9 worse on only 22, equal on 3. Per-frame gate delta range: −1.33 … +2.20, mean +0.616241. This is a systematic shift, not a few outliers.

## 3. Sample frames 0 / 187 / 4000 — cv2 recomputation attempt

Direct delivery-vs-v9 decoded MAE **cannot be recomputed**: `traced/captain_delivery.mp4` does not exist.

- `os.path.exists('traced/captain_delivery.mp4')` → `False`; workspace-wide `*delivery*` search returns only the gate CSV + log in §1.
- `cv2.VideoCapture('traced/captain_delivery.mp4').isOpened()` → `False` (OpenCV 5.1.0).
- Therefore delivery-vs-v9 decoded MAE at frames 0/187/4000 = **N/A (not fabricated from chat history — no values are claimed)**.

What was recomputed instead (3 light seeks, `CAP_PROP_POS_FRAMES=f` on the v9 master, same half-res definition as the gate):

| Frame f | t / shot | Delivery gate `mae_half` (CSV vs source) | v9 gate `mae_half` (CSV vs source) | Gate delta (delivery − v9) | My cv2 v9-vs-source recompute | Direct delivery-vs-v9 decoded MAE |
|---:|---|---:|---:|---:|---:|---|
| 0 | 0.0 / 0 | 6.83 | 6.20 | +0.63 | 6.1993 → 6.20 ✓ matches CSV | N/A — delivery absent |
| 187 | 6.233 / 3 | 12.67 | 12.32 | +0.35 | 12.3189 → 12.32 ✓ matches CSV (v9 max frame) | N/A — delivery absent |
| 4000 | 133.333 / 84 | 9.86 | 9.10 | +0.76 | 9.0985 → 9.10 ✓ matches CSV | N/A — delivery absent |

v9 seek sanity for all three: read OK, decoded shape 1920x1080x3, post-read position = f+1, source `frames_all/{f+1:05d}.jpg` present (1280x720x3). The three cv2 values reproduce the v9 CSV to its 2-decimal rounding, validating the column alignment/indexing used above.

Caveat on interpretation: the "+0.63 / +0.35 / +0.76" column is a **difference of two vs.-source gate MAEs**, not the direct pixel MAE between the delivery and v9 renders. The direct value is unrecoverable from the remaining artifacts. The gate differences still establish direction consistently (all three samples, and 99.54% of all frames, worse for delivery).

## 4. Keep-master rationale

1. **Worse on average:** delivery mean 8.289171 vs. master 7.672929 — +0.616 (+8.03%) error vs. source, with median/p90/p99 all shifted up by ~0.5–0.6.
2. **Worse tail:** max 13.39 vs. 12.32, and frames over the 12.0 gate line explode from 5 (master) to 218 (delivery), a 43.6× increase — the transcode pushed ~4% of all frames over a threshold the master essentially never crosses.
3. **Not noise:** delivery is worse on 5,365 of 5,390 paired frames (99.54%); all three independently spot-checked frames (0/187/4000) are worse for delivery (+0.63/+0.35/+0.76 gate delta).
4. **No compensating benefit is verifiable:** the delivery file itself was deleted after rejection, so any size/codec advantage it may have had cannot be audited from disk, and the surviving gate evidence (CSV + log) is uniformly negative.

**Conclusion:** reject the delivery transcode, keep `traced/captain_traced.mp4` (v9, gate mean 7.6729, max 12.32, over12 = 5) as the master/deliverable. Any future delivery encode should be required to beat the master gate (mean ≤ 7.6729 and over12 ≤ 5) on a full 5,390-frame `verify_all.py` run — and its MP4 retained until that verdict is recorded — before it can displace the master.
