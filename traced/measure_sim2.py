"""Frame-exact simulation: sample output frames f (t=f/30), src = frames_all/f+1.jpg,
nearest anchor (by nominal time, same shot) render vs src. Every 15th frame."""
import os, csv, glob, re
import cv2, numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
ANCH = os.path.join(ROOT, 'anchors'); FRAMES = os.path.join(ROOT, 'frames_all')
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))
NFRAMES = round(DURATION * FPS)
cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
anchors = {}
for i in range(len(cuts) - 1):
    a, b = cuts[i], cuts[i+1]; d = b - a; lst = []
    for p in glob.glob(os.path.join(ANCH, f'r{i:03d}_*.jpg')):
        m = re.search(r'_(\w+)\.jpg$', p)
        if not m: continue
        suf = m.group(1).lstrip('_')
        tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + d * int(suf) / 100
        t = round(tnom * FPS) / FPS  # depicted frame time (anchors traced from round(t*FPS)+1)
        lst.append((t, p))
    anchors[i] = sorted(lst)

rows = []
for f in range(7, NFRAMES, 15):
    t = f / FPS
    shot = next(i for i in range(len(cuts)-1) if cuts[i] <= t < cuts[i+1])
    cands = anchors.get(shot) or []
    if not cands: continue
    path = min(cands, key=lambda c: abs(c[0] - t))[1]
    ren = cv2.imread(path)
    src = cv2.imread(os.path.join(FRAMES, f'{f+1:05d}.jpg'))
    if ren is None or src is None: continue
    ra = cv2.resize(ren, (360, 640)).astype(np.float32); rb = cv2.resize(src, (360, 640)).astype(np.float32)
    rows.append((round(t, 3), shot, round(float(np.abs(ra-rb).mean()), 2)))

maes = [r[2] for r in rows]
print(f'samples={len(maes)} mean={np.mean(maes):.2f} median={np.median(maes):.2f} p90={np.percentile(maes,90):.2f} max={max(maes):.2f} over20={sum(1 for m in maes if m>20)}')
with open(os.path.join(ANCH, 'sim2.csv'), 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['t', 'shot', 'mae_half']); w.writerows(rows)
print('worst:', sorted(rows, key=lambda r: -r[2])[:12])
