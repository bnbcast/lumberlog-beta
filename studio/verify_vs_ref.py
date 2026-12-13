"""Exhaustive frame-aligned MAE of an MP4 vs videoplayback.mp4 (1080x1920 ref).
Reports full-res and half-res (360x640) stats. Usage: python studio/verify_vs_ref.py MP4"""
import os, sys
import cv2, numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(BASE, 'videoplayback.mp4')
mp4 = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'traced', 'captain_traced.mp4')
a = cv2.VideoCapture(mp4); b = cv2.VideoCapture(REF)
full, half = [], []
i = 0
while True:
    oka, fa = a.read(); okb, fb = b.read()
    if not (oka and okb):
        break
    full.append(float(np.abs(fa.astype(np.float32) - fb.astype(np.float32)).mean()))
    half.append(float(np.abs(cv2.resize(fa, (360, 640)).astype(np.float32) - cv2.resize(fb, (360, 640)).astype(np.float32)).mean()))
    i += 1
    if i % 1000 == 0:
        print(i, flush=True)
a.release(); b.release()
for name, arr in (('fullres1080', full), ('half360', half)):
    m = np.array(arr)
    print(name, 'n', len(m), 'mean', round(float(m.mean()), 3), 'median', round(float(np.median(m)), 3),
          'p90', round(float(np.percentile(m, 90)), 3), 'p99', round(float(np.percentile(m, 99)), 3),
          'max', round(float(m.max()), 3), 'over12', int((m > 12).sum()), 'over20', int((m > 20).sum()))
print('worst fullres frames:', sorted(enumerate(full), key=lambda x: -x[1])[:8])
