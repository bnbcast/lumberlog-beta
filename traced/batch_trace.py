"""Batch-trace per-shot anchors (12/50/88%) from frames_all, PohonCerita scheme.
Params fixed fast: K=32, workscale 0.5, cell 48, no faces. Parallel Pool.
Outputs: anchors/a{shot:03d}_{pct}.json + anchors/r{shot:03d}_{pct}.jpg renders + mae.csv rows appended."""
import os, json, csv, sys
import cv2, numpy as np
from multiprocessing import Pool

WS = 0.5; K = 32; EPS = 1.2; MINAREA = 14; CELL = 48
ROOT = os.path.dirname(os.path.abspath(__file__))
FRAMES = os.path.join(ROOT, 'frames_all')
ANCH = os.path.join(ROOT, 'anchors')
os.makedirs(ANCH, exist_ok=True)
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))
NFRAMES = round(DURATION * FPS)

def quantize_layers(small, Kk, eps, min_area, offset=(0, 0), scale=1.0):
    data = small.reshape((-1, 3)).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.8)
    _, labels, centers = cv2.kmeans(data, Kk, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    labels = labels.reshape(small.shape[:2]); centers = centers.astype(int)
    layers = []
    for ci in range(Kk):
        mask = (labels == ci).astype(np.uint8) * 255
        contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
        paths = []; total = 0
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < min_area: continue
            approx = cv2.approxPolyDP(cnt, eps, True)
            if len(approx) < 3: continue
            paths.append([[int((p[0][0] + offset[0]) * scale), int((p[0][1] + offset[1]) * scale)] for p in approx]); total += area
        if paths:
            c = centers[ci]
            layers.append({'c': f'#{c[2]:02x}{c[1]:02x}{c[0]:02x}', 'p': paths, '_a': float(total)})
    return layers

def base_grid(img, cell):
    h, w = img.shape[:2]; layers = []
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            patch = img[y:y+cell, x:x+cell].reshape(-1, 3)
            med = np.median(patch, axis=0).astype(int)
            layers.append({'c': f'#{med[2]:02x}{med[1]:02x}{med[0]:02x}',
                           'p': [[[x, y], [min(x+cell, w), y], [min(x+cell, w), min(y+cell, h)], [x, min(y+cell, h)]]], '_a': 0})
    return layers

def trace_one(job):
    shot, pct, t, frame_idx = job
    src = os.path.join(FRAMES, f'{frame_idx:05d}.jpg')
    img = cv2.imread(src)
    if img is None: return (shot, pct, t, -1, 'noframe')
    H, W = img.shape[:2]
    work = cv2.resize(img, (round(W * WS), round(H * WS)))
    cs = 1.0 / WS
    small = cv2.bilateralFilter(work, 5, 40, 5)
    grid = base_grid(small, max(8, round(CELL * WS)))
    for L in grid:
        for p in L['p']:
            for pt in p: pt[0] = int(pt[0] * cs); pt[1] = int(pt[1] * cs)
    layers = quantize_layers(small, K, EPS * WS, MINAREA * WS * WS, scale=cs)
    layers.sort(key=lambda L: -L['_a'])
    vec = {'w': W, 'h': H, 'layers': grid + layers}
    for L in vec['layers']: L.pop('_a', None)
    with open(os.path.join(ANCH, f'a{shot:03d}_{pct}.json'), 'w') as f:
        json.dump(vec, f, separators=(',', ':'))
    canvas = np.full((H, W, 3), 0, np.uint8)
    for L in vec['layers']:
        col = tuple(int(L['c'][i:i+2], 16) for i in (5, 3, 1))
        for pts in L['p']:
            cv2.fillPoly(canvas, [np.array(pts, np.int32)], col)
    cv2.imwrite(os.path.join(ANCH, f'r{shot:03d}_{pct}.jpg'), canvas, [cv2.IMWRITE_JPEG_QUALITY, 88])
    ra = cv2.resize(canvas, (360, 640)).astype(np.float32); rb = cv2.resize(img, (360, 640)).astype(np.float32)
    mae = float(np.abs(ra - rb).mean())
    return (shot, pct, round(t, 3), round(mae, 2), 'ok')

def main():
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    jobs = []
    for i in range(len(cuts) - 1):
        a, b = cuts[i], cuts[i+1]; d = b - a
        for pct, off in [(12, 0.12), (50, 0.5), (88, 0.88)]:
            t = a + d * off
            jobs.append((i, pct, t, max(1, min(NFRAMES, round(t * FPS) + 1))))
    print(f'anchors: {len(jobs)}', flush=True)
    rows = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(trace_one, jobs), 1):
            rows.append(r)
            if n % 25 == 0 or n == len(jobs):
                done = [x[3] for x in rows if x[3] >= 0]
                print(f'{n}/{len(jobs)} meanMAE={np.mean(done):.2f} max={max(done):.2f}', flush=True)
    rows.sort()
    with open(os.path.join(ANCH, 'mae.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['shot', 'pct', 't', 'mae_half', 'status']); w.writerows(rows)
    ok = [r[3] for r in rows if r[3] >= 0]
    print(f'DONE anchors={len(ok)} meanMAE={np.mean(ok):.2f} max={max(ok):.2f} over20={sum(1 for x in ok if x > 20)}')

if __name__ == '__main__':
    main()
