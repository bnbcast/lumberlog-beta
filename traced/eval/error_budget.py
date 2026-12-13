"""Error budget: for sampled frames, decompose final-MP4 MAE into
trace error (anchor plate render @720 vs source @720, full-res) and
encode/scale error (MP4 frame downscaled to 720 vs plate @720)."""
import os, glob, re, csv
import cv2, numpy as np
ROOT = r'traced'
cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [179.67]
cutf = [int(x) for x in open(os.path.join(ROOT, 'cuts_frames.txt')).read().split()]

def anchors_of(shot):
    a, b = cuts[shot], cuts[shot+1]; out = []
    for p in glob.glob(os.path.join(ROOT, 'anchors', f'a{shot:03d}_*.json')):
        m = re.search(r'_(\w+)\.json$', p)
        if not m: continue
        suf = m.group(1).lstrip('_')
        tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b-a) * int(suf) / 100
        out.append((round(tnom * 30) / 30, p))
    return sorted(out)

rows = list(csv.DictReader(open(os.path.join(ROOT, 'anchors', 'verify_all_v4.csv'))))
bymae = {int(r['frame']): float(r['mae_half']) for r in rows}
worst = sorted(rows, key=lambda r: -float(r['mae_half']))[:12]
sample = [int(r['frame']) for r in worst] + [3165, 3135, 1000, 2500, 4000]
cap = cv2.VideoCapture(os.path.join(ROOT, 'captain_traced.mp4'))
cache = {}
print('frame  finalMAE_half  traceMAE_full720  encodeMAE_720  anchor')
acc = []
for f in sample:
    t = f / 30
    shot = next(i for i in range(len(cutf)-1) if cutf[i] <= f < cutf[i+1])
    if shot not in cache: cache[shot] = anchors_of(shot)
    apath = min(cache[shot], key=lambda c: abs(c[0] - t))[1]
    rpath = os.path.join(os.path.dirname(apath), 'r' + os.path.basename(apath)[1:-5] + '.jpg')
    plate = cv2.imread(rpath)
    src = cv2.imread(os.path.join(ROOT, 'frames_all', f'{f+1:05d}.jpg'))
    cap.set(cv2.CAP_PROP_POS_FRAMES, f); ok, ren = cap.read()
    ren720 = cv2.resize(ren, (720, 1280))
    trace_mae = float(np.abs(plate.astype(np.float32) - src.astype(np.float32)).mean())
    enc_mae = float(np.abs(ren720.astype(np.float32) - plate.astype(np.float32)).mean())
    acc.append((trace_mae, enc_mae))
    print(f'{f}  {bymae[f]:8.2f}  {trace_mae:10.2f}  {enc_mae:10.2f}  {os.path.basename(apath)}')
cap.release()
a = np.array(acc)
print(f'MEAN trace={a[:,0].mean():.2f} encode+scale={a[:,1].mean():.2f}')
