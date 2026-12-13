"""HQ-retrace anchors in place: K48 full-res posterize + base grid + face-crop requantize
(PohonCerita recipe F). Job=(anchor_json_path,) — depicted frame derived from filename,
source = frames_all/{f+1:05d}.jpg, overwrites the anchor JSON + its r*.jpg render.
Usage: python traced/hq_trace.py ANCHOR_JSON [ANCHOR_JSON ...]  (or import hq_job for Pool)"""
import os, re, json
import cv2, numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
FRAMES = os.path.join(ROOT, 'frames_all'); ANCH = os.path.join(ROOT, 'anchors')
YUNET = r'C:\Users\User\Documents\OpenCode\PohonCerita\analysis\face_detection_yunet_2023mar.onnx'
K = int(os.environ.get('HQK', 48)); EPS = float(os.environ.get('HQEPS', 1.2))
MINAREA = float(os.environ.get('HQMINAREA', 14)); FACEK = int(os.environ.get('HQFACEK', 16)); CELL = int(os.environ.get('HQCELL', 48))
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))
_det = None

def get_det(W, H):
    global _det
    if _det is None:
        _det = cv2.FaceDetectorYN_create(YUNET, '', (W, H), 0.6, 0.3, 20)
    return _det

def quantize_layers(small, Kk, eps, min_area, offset=(0, 0)):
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
            paths.append([[int(p[0][0] + offset[0]), int(p[0][1] + offset[1])] for p in approx]); total += area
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
            layers.append({'c': f'#{med[2]:02x}{med[1]:02x}{med[0]:02x}', 'p': [[[x, y], [min(x+cell, w), y], [min(x+cell, w), min(y+cell, h)], [x, min(y+cell, h)]]], '_a': 0})
    return layers

def depicted_frame_of(json_path):
    """frame index (0-based) this anchor depicts, from filename."""
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    m = re.search(r'a(\d+)_(.+)\.json$', os.path.basename(json_path))
    shot = int(m.group(1)); suf = m.group(2).lstrip('_')
    a, b = cuts[shot], cuts[shot+1]
    tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b - a) * int(suf) / 100
    return shot, round(tnom * FPS)

def hq_job(json_path):
    shot, f = depicted_frame_of(json_path)
    src = os.path.join(FRAMES, f'{f+1:05d}.jpg')
    img = cv2.imread(src)
    if img is None: return (json_path, f, -1, 'noframe')
    H, W = img.shape[:2]
    small = cv2.bilateralFilter(img, 5, 40, 5)
    grid = base_grid(small, CELL)
    layers = quantize_layers(small, K, EPS, MINAREA)
    layers.sort(key=lambda L: -L['_a'])
    face_layers = []
    try:
        det = get_det(W, H); det.setInputSize((W, H))
        res = det.detect(img)
        faces = res[1] if res[1] is not None else []
    except Exception:
        faces = []
    for fc in faces:
        x, y, w, h = [float(v) for v in fc[:4]]
        pad = int(min(w, h) * 0.14) + 6
        x0 = max(0, int(x - pad)); y0 = max(0, int(y - pad))
        x1 = min(W, int(x + w + pad)); y1 = min(H, int(y + h + pad))
        if x1 - x0 < 24 or y1 - y0 < 24: continue
        crop = cv2.bilateralFilter(small[y0:y1, x0:x1], 5, 35, 4)
        fl = quantize_layers(crop, FACEK, EPS, 8, offset=(x0, y0))
        fl.sort(key=lambda L: -L['_a'])
        face_layers += fl
    vec = {'w': W, 'h': H, 'layers': grid + layers + face_layers}
    for L in vec['layers']: L.pop('_a', None)
    tmp = json_path + '.tmp'
    json.dump(vec, open(tmp, 'w'), separators=(',', ':'))
    os.replace(tmp, json_path)
    canvas = np.full((H, W, 3), 0, np.uint8)
    for L in vec['layers']:
        col = tuple(int(L['c'][k:k+2], 16) for k in (5, 3, 1))
        for pts in L['p']: cv2.fillPoly(canvas, [np.array(pts, np.int32)], col)
    rpath = os.path.join(os.path.dirname(json_path), 'r' + os.path.basename(json_path)[1:-5] + '.jpg')
    cv2.imwrite(rpath, canvas, [cv2.IMWRITE_JPEG_QUALITY, 88])
    ra = cv2.resize(canvas, (360, 640)).astype(np.float32); rb = cv2.resize(img, (360, 640)).astype(np.float32)
    return (os.path.basename(json_path), f, round(float(np.abs(ra-rb).mean()), 2), 'ok')

def main(jobs):
    from multiprocessing import Pool
    rows = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(hq_job, jobs), 1):
            rows.append(r)
            if n % 10 == 0: print(n, flush=True)
    rows.sort()
    ok = [r[2] for r in rows if r[2] >= 0]
    print(f'DONE hq={len(ok)} meanMAE={np.mean(ok) if ok else 0:.2f} max={max(ok) if ok else 0:.2f}')
    return rows

if __name__ == '__main__':
    import sys
    main(sys.argv[1:])
