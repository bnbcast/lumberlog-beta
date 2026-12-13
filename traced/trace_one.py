"""Trace one reference frame into posterized vector layers (PohonCerita recipe F, adapted).
Usage: python traced/trace_one.py FRAME.jpg OUT.jpg [--K 48] [--eps 1.2] [--minarea 14]
       [--faceK 16] [--cell 48] [--noface]
MAE is measured at half resolution (360x640) vs the source frame."""
import argparse, json
import cv2, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('frame'); ap.add_argument('out')
ap.add_argument('--K', type=int, default=48)
ap.add_argument('--eps', type=float, default=1.2)
ap.add_argument('--minarea', type=float, default=14)
ap.add_argument('--faceK', type=int, default=16)
ap.add_argument('--cell', type=int, default=48)
ap.add_argument('--noface', action='store_true')
ap.add_argument('--workscale', type=float, default=1.0)
a = ap.parse_args()

YUNET = r'C:\Users\User\Documents\OpenCode\PohonCerita\analysis\face_detection_yunet_2023mar.onnx'
det = None if a.noface else cv2.FaceDetectorYN_create(YUNET, '', (720, 1280), 0.6, 0.3, 20)

def quantize_layers(small, K, eps, min_area, offset=(0, 0), scale=1.0):
    data = small.reshape((-1, 3)).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.8)
    _, labels, centers = cv2.kmeans(data, K, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    labels = labels.reshape(small.shape[:2]); centers = centers.astype(int)
    layers = []
    for ci in range(K):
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
    h, w = img.shape[:2]
    layers = []
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            patch = img[y:y+cell, x:x+cell].reshape(-1, 3)
            med = np.median(patch, axis=0).astype(int)
            layers.append({'c': f'#{med[2]:02x}{med[1]:02x}{med[0]:02x}',
                           'p': [[[x, y], [min(x+cell, w), y], [min(x+cell, w), min(y+cell, h)], [x, min(y+cell, h)]]], '_a': 0})
    return layers

img = cv2.imread(a.frame)
H, W = img.shape[:2]
ws = a.workscale
work = cv2.resize(img, (round(W * ws), round(H * ws))) if ws < 1.0 else img
cs = 1.0 / ws
small = cv2.bilateralFilter(work, 5, 40, 5)
grid = base_grid(small, max(8, round(a.cell * ws)))
for L in grid:
    for p in L['p']:
        for pt in p: pt[0] = int(pt[0] * cs); pt[1] = int(pt[1] * cs)
layers = quantize_layers(small, a.K, a.eps * ws, a.minarea * ws * ws, scale=cs)
layers.sort(key=lambda L: -L['_a'])

face_layers = []; nf = 0
if det is not None:
    det.setInputSize((W, H))
    res = det.detect(img)
    faces = res[1] if res[1] is not None else []
    nf = len(faces)
    for f in faces:
        x, y, w, h = [float(v) * ws for v in f[:4]]
        pad = int(min(w, h) * 0.14) + 6
        x0 = max(0, int(x - pad)); y0 = max(0, int(y - pad))
        x1 = min(small.shape[1], int(x + w + pad)); y1 = min(small.shape[0], int(y + h + pad))
        if x1 - x0 < 24 or y1 - y0 < 24: continue
        crop = cv2.bilateralFilter(small[y0:y1, x0:x1], 5, 35, 4)
        fl = quantize_layers(crop, a.faceK, a.eps * ws, 8 * ws * ws, offset=(x0, y0), scale=cs)
        fl.sort(key=lambda L: -L['_a'])
        face_layers += fl

vec = {'w': W, 'h': H, 'layers': grid + layers + face_layers}
for L in vec['layers']: L.pop('_a', None)

canvas = np.full((H, W, 3), 0, np.uint8)
for L in vec['layers']:
    col = tuple(int(L['c'][i:i+2], 16) for i in (5, 3, 1))
    for pts in L['p']:
        cv2.fillPoly(canvas, [np.array(pts, np.int32)], col)

cv2.imwrite(a.out, canvas, [cv2.IMWRITE_JPEG_QUALITY, 92])
def mae_at(w2, h2):
    ra = cv2.resize(canvas, (w2, h2)).astype(np.float32); rb = cv2.resize(img, (w2, h2)).astype(np.float32)
    return float(np.abs(ra - rb).mean())
npoly = sum(len(L['p']) for L in layers)
print(f"frame={a.frame} K={a.K} eps={a.eps} minarea={a.minarea} faces={nf} layers={len(vec['layers'])} polys={npoly} MAE_half={mae_at(360,640):.2f} MAE_full={mae_at(W,H):.2f}")
