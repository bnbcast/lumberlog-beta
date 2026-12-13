"""Densify anchors on shots whose sim MAE > 20 (4fps grid; 8fps where worst > 40).
Reads anchors/sim.csv. Traces missing anchors as a{shot}__t{ms}.json + renders."""
import os, json, csv
import cv2, numpy as np
from multiprocessing import Pool
from batch_trace import quantize_layers, base_grid, WS, K, EPS, MINAREA, CELL

ROOT = os.path.dirname(os.path.abspath(__file__))
FRAMES = os.path.join(ROOT, 'frames_all'); ANCH = os.path.join(ROOT, 'anchors')
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))
NFRAMES = round(DURATION * FPS)

def trace_job(job):
    shot, t = job
    ms = int(round(t * 1000))
    jf = os.path.join(ANCH, f'a{shot:03d}__t{ms}.json')
    rf = os.path.join(ANCH, f'r{shot:03d}__t{ms}.jpg')
    if os.path.exists(jf): return (shot, t, -2, 'skip')
    src = os.path.join(FRAMES, f'{max(1, min(NFRAMES, round(t*FPS)+1)):05d}.jpg')
    img = cv2.imread(src)
    if img is None: return (shot, t, -1, 'noframe')
    H, W = img.shape[:2]
    work = cv2.resize(img, (round(W * WS), round(H * WS))); cs = 1.0 / WS
    small = cv2.bilateralFilter(work, 5, 40, 5)
    grid = base_grid(small, max(8, round(CELL * WS)))
    for L in grid:
        for p in L['p']:
            for pt in p: pt[0] = int(pt[0] * cs); pt[1] = int(pt[1] * cs)
    layers = quantize_layers(small, K, EPS * WS, MINAREA * WS * WS, scale=cs)
    layers.sort(key=lambda L: -L['_a'])
    vec = {'w': W, 'h': H, 'layers': grid + layers}
    for L in vec['layers']: L.pop('_a', None)
    json.dump(vec, open(jf, 'w'), separators=(',', ':'))
    canvas = np.full((H, W, 3), 0, np.uint8)
    for L in vec['layers']:
        col = tuple(int(L['c'][k:k+2], 16) for k in (5, 3, 1))
        for pts in L['p']: cv2.fillPoly(canvas, [np.array(pts, np.int32)], col)
    cv2.imwrite(rf, canvas, [cv2.IMWRITE_JPEG_QUALITY, 88])
    ra = cv2.resize(canvas, (360, 640)).astype(np.float32); rb = cv2.resize(img, (360, 640)).astype(np.float32)
    return (shot, round(t, 3), round(float(np.abs(ra-rb).mean()), 2), 'ok')

def main():
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    worst = {}
    with open(os.path.join(ANCH, 'sim.csv')) as f:
        for r in csv.DictReader(f):
            s = int(r['shot']); m = float(r['mae_half'])
            worst[s] = max(worst.get(s, 0), m)
    jobs = []
    for s, m in sorted(worst.items()):
        if m <= 20: continue
        a, b = cuts[s], cuts[s+1]
        # finer on re-runs: severity tiers (existing anchors are skipped in trace_job)
        step = (1/15) if m > 60 else (0.125 if m > 40 else 0.25)
        t = a + 0.04
        while t < b - 0.03:
            jobs.append((s, round(t, 3))); t += step
    print(f'bad shots={sum(1 for m in worst.values() if m>20)} densify jobs={len(jobs)}', flush=True)
    rows = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(trace_job, jobs), 1):
            rows.append(r)
            if n % 50 == 0: print(n, flush=True)
    rows.sort()
    with open(os.path.join(ANCH, 'densify_mae.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['shot', 't', 'mae_half', 'status']); w.writerows(rows)
    ok = [r[2] for r in rows if r[2] >= 0]
    print(f'DONE traced={len(ok)} meanMAE={np.mean(ok) if ok else 0:.2f}')

if __name__ == '__main__':
    main()
