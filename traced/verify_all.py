"""Exhaustive verification: EVERY frame of an MP4 vs source frames_all (half-res MAE).
Usage: python traced/verify_all.py [mp4] [out_csv]"""
import os, sys, csv
import cv2, numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))
mp4 = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'captain_traced.mp4')
out_csv = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'anchors', 'verify_all.csv')
cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]

cap = cv2.VideoCapture(mp4)
rows = []
f = 0
while True:
    ok, ren = cap.read()
    if not ok: break
    src = cv2.imread(os.path.join(ROOT, 'frames_all', f'{f+1:05d}.jpg'))
    if src is not None:
        a = cv2.resize(ren, (360, 640)).astype(np.float32)
        b = cv2.resize(src, (360, 640)).astype(np.float32)
        mae = float(np.abs(a - b).mean())
        t = f / FPS
        shot = next(i for i in range(len(cuts)-1) if cuts[i] <= t < cuts[i+1])
        rows.append((f, round(t, 3), shot, round(mae, 2)))
    f += 1
    if f % 1000 == 0: print(f, flush=True)
cap.release()
maes = np.array([r[3] for r in rows])
print(f'frames={len(maes)} mean={maes.mean():.2f} median={np.median(maes):.2f} p90={np.percentile(maes,90):.2f} p99={np.percentile(maes,99):.2f} max={maes.max():.2f} over20={int((maes>20).sum())} over15={int((maes>15).sum())} over12={int((maes>12).sum())}')
with open(out_csv, 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['frame', 't', 'shot', 'mae_half']); w.writerows(rows)
print('worst:', sorted(rows, key=lambda r: -r[3])[:15])
# per-shot worst
from collections import defaultdict
ps = defaultdict(list)
for r in rows: ps[r[2]].append(r[3])
shotworst = sorted(((max(v), s, float(np.mean(v))) for s, v in ps.items()), reverse=True)[:15]
print('worst shots (max, shot, mean):', [(round(a,1), s, round(b,2)) for a, s, b in shotworst])
