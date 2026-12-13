import csv, os, numpy as np
from collections import Counter
FPS = float(os.environ.get('EP_FPS', '30'))
cuts = [0.0] + [float(x) for x in open(r'traced/cuts.txt').read().split()] + [float(os.environ.get('EP_DURATION', '179.67'))]
cutf = [round(c * FPS) for c in cuts]
rows = list(csv.DictReader(open(os.path.join(r'traced/anchors', os.environ.get('GATE_CSV', 'verify_all_v9.csv')))))
for r in rows:
    r['frame'] = int(r['frame']); r['mae'] = float(r['mae_half']); r['shot'] = int(r['shot'])
bad = [r for r in rows if r['mae'] > 20]
def distf(f): return min(abs(f - c) for c in cutf)
near = [r for r in bad if distf(r['frame']) <= 2]
mid = [r for r in bad if distf(r['frame']) > 2]
print('bad>20:', len(bad), ' within2fr of cut:', len(near), ' mid-shot:', len(mid))
print('mid-shot bad by shot:', Counter(r['shot'] for r in mid).most_common(15))
print('worst mid:', [(r['frame'], r['t'], r['shot'], r['mae']) for r in sorted(mid, key=lambda r: -r['mae'])[:15]])
print('worst near:', [(r['frame'], r['t'], r['shot'], r['mae']) for r in sorted(near, key=lambda r: -r['mae'])[:10]])
for s in [7, 45, 52, 50, 85, 103, 54, 5]:
    a, b = cuts[s], cuts[s+1]
    sub = [r for r in rows if r['shot'] == s]
    print(f"shot {s} {a:.2f}-{b:.2f} dur {b-a:.2f} mean {np.mean([r['mae'] for r in sub]):.1f} over20 {sum(1 for r in sub if r['mae']>20)}/{len(sub)}")
# shot 7 detail: mae profile every frame
sub = [r for r in rows if r['shot'] == 7]
print('shot7 frames mae:', [(r['frame'], r['mae']) for r in sub])
