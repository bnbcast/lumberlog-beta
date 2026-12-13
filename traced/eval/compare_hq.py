import os, csv, shutil
import cv2, numpy as np
ROOT = r'traced'
ANCH = os.path.join(ROOT, 'anchors'); BACK = os.path.join(ANCH, 'hq_backup'); FR = os.path.join(ROOT, 'frames_all')
import sys
_mae_csv = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ANCH, 'hq_mae.csv')
BACK = sys.argv[2] if len(sys.argv) > 2 else BACK
hq = {r['anchor']: float(r['mae_half']) for r in csv.DictReader(open(_mae_csv))}
restored = []
for name, mae_new in sorted(hq.items()):
    # depicted frame from hq_mae.csv frame col via reverse lookup not stored; derive from filename
    import re
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [179.67]
    m = re.search(r'a(\d+)_(.+)\.json$', name)
    shot = int(m.group(1)); suf = m.group(2).lstrip('_')
    a, b = cuts[shot], cuts[shot+1]
    tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b - a) * int(suf) / 100
    f = round(tnom * 30)
    src = cv2.imread(os.path.join(FR, f'{f+1:05d}.jpg'))
    old_r = cv2.imread(os.path.join(BACK, 'r' + name[1:-5] + '.jpg'))
    ra = cv2.resize(old_r, (360, 640)).astype(np.float32); rb = cv2.resize(src, (360, 640)).astype(np.float32)
    mae_old = float(np.abs(ra - rb).mean())
    if mae_new >= mae_old:
        shutil.copy2(os.path.join(BACK, name), os.path.join(ANCH, name))
        shutil.copy2(os.path.join(BACK, 'r' + name[1:-5] + '.jpg'), os.path.join(ANCH, 'r' + name[1:-5] + '.jpg'))
        restored.append((name, round(mae_old, 2), mae_new))
print(f'compared {len(hq)} restored {len(restored)}')
for r in restored: print(' restored', r)
