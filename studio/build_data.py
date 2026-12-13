"""Build all data + thumbnails for the RobloxShorts Traced Studio.

Reads:
  traced/cuts.txt, traced/cuts_frames.txt
  traced/anchors/<gate>.csv (official exhaustive gate, 5390 frames;
    override with GATE_CSV, default verify_all_v9.csv)
  traced/anchors/a*.json / r*.jpg (3,633 traced plates)
  videoplayback.mp4 (1080x1920 reference)
  traced/captain_traced.mp4 (video-only final)

Writes:
  studio/data/episode.json  shots/scenes/analysis/worst-frame index
  studio/data/frames.json   per-frame official MAE
  studio/data/anchors.json  per-anchor time/frame/MAE/paths
  studio/thumbs/shot_XXX.jpg
  studio/worst/worst_XX.jpg (ref | traced | amplified diff)
  studio/worst/ref_XXX.jpg, traced_XXX.jpg
"""
import os, re, csv, json, math, bisect, shutil
from collections import defaultdict
import cv2
import numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TR = os.path.join(BASE, 'traced')
AN = os.path.join(TR, 'anchors')
ST = os.path.join(BASE, 'studio')
REF = os.path.join(BASE, 'videoplayback.mp4')
FIN = os.path.join(TR, 'captain_traced.mp4')
FPS = float(os.environ.get('EP_FPS', '30'))
EP_DURATION = float(os.environ.get('EP_DURATION', '179.67'))
W = int(os.environ.get('EP_W', '1080'))
H = int(os.environ.get('EP_H', '1920'))
WORST_N = 24
cv2.setRNGSeed(1234)

os.makedirs(os.path.join(ST, 'data'), exist_ok=True)
os.makedirs(os.path.join(ST, 'thumbs'), exist_ok=True)
os.makedirs(os.path.join(ST, 'worst'), exist_ok=True)

cuts = [0.0] + [float(x) for x in open(os.path.join(TR, 'cuts.txt')).read().split()] + [EP_DURATION]
cutf = [int(x) for x in open(os.path.join(TR, 'cuts_frames.txt')).read().split()]
nshots = len(cuts) - 1
assert len(cutf) == nshots + 1, (len(cutf), nshots)


def shot_of_frame(f):
    i = bisect.bisect_right(cutf, f) - 1
    return max(0, min(nshots - 1, i))


GATE_CSV = os.environ.get('GATE_CSV', 'verify_all_v9.csv')
GATE_VER = (re.search(r'(v\d+)', GATE_CSV) or [None, 'v9'])[1]
verify = []
with open(os.path.join(AN, GATE_CSV), newline='') as fh:
    for r in csv.DictReader(fh):
        verify.append({'frame': int(r['frame']), 't': float(r['t']), 'shot': int(r['shot']),
                       'mae': float(r['mae_half'])})
verify.sort(key=lambda r: r['frame'])
mae_by_frame = {r['frame']: r['mae'] for r in verify}
NFRAMES = max(mae_by_frame) + 1
print(f'verify rows={len(verify)} frames={NFRAMES} shots={nshots}', flush=True)

# ---------- anchors ----------
anchors = []
for name in sorted(os.listdir(AN)):
    if not (name.startswith('a') and name.endswith('.json')):
        continue
    m = re.match(r'^a(\d{3})_(.+)\.json$', name)
    if not m:
        continue
    shot = int(m.group(1))
    if shot >= nshots:
        continue
    suf = m.group(2).lstrip('_')
    a, b = cuts[shot], cuts[shot + 1]
    if suf.startswith('t') and suf[1:].isdigit():
        tnom = int(suf[1:]) / 1000.0
        kind = 'frame'
        pct = None
    elif suf.isdigit():
        pct = int(suf)
        tnom = a + (b - a) * pct / 100.0
        kind = 'batch'
    else:
        print('skip unparsed anchor', name)
        continue
    frame = int(round(tnom * FPS))
    frame = max(0, min(NFRAMES - 1, frame))
    stem = name[:-5]
    jp = os.path.join(AN, 'r' + stem[1:] + '.jpg')
    anchors.append({
        'id': stem, 'shot': shot, 't': round(tnom, 3), 'frame': frame, 'kind': kind,
        'pct': pct, 'mae': None, 'jsonKB': round(os.path.getsize(os.path.join(AN, name)) / 1024, 1),
        'r': '/traced/anchors/' + os.path.basename(jp),
        'json': '/traced/anchors/' + name,
        '_rpath': jp,
    })
print(f'anchors parsed={len(anchors)}', flush=True)
anchors_by_frame = defaultdict(list)
for a in anchors:
    anchors_by_frame[a['frame']].append(a)
anchors_by_shot = defaultdict(list)
for a in anchors:
    anchors_by_shot[a['shot']].append(a)
for s in anchors_by_shot:
    anchors_by_shot[s].sort(key=lambda a: a['frame'])

# ---------- worst frames (official gate) ----------
worst = sorted(verify, key=lambda r: -r['mae'])[:WORST_N]
worst_frames = {r['frame'] for r in worst}

# ---------- one pass over reference ----------
cap = cv2.VideoCapture(REF)
assert cap.isOpened(), 'cannot open reference'
shot_stats = [dict(n=0, luma=0.0, luma2=0.0, sat=0.0, cf=0.0, edge=0.0, motion=0.0, motion_n=0)
              for _ in range(nshots)]
shot_mid = {}
shot_colors = {}
prev_gray = None
ref_cache = {}
midpoints = {s: (cutf[s] + cutf[s + 1] - 1) // 2 for s in range(nshots)}
mid_set = set(midpoints.values())

f = 0
while True:
    ok, frame = cap.read()
    if not ok:
        break
    if f >= NFRAMES:
        break
    s = shot_of_frame(f)
    st = shot_stats[s]
    small = cv2.resize(frame, (90, 160), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    lum = float(gray.mean())
    st['n'] += 1
    st['luma'] += lum
    st['luma2'] += lum * lum
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
    st['sat'] += float(hsv[:, :, 1].mean())
    b, g, r = [small[:, :, i].astype(np.float32) / 255.0 for i in range(3)]
    rg = r - g
    yb = 0.5 * (r + g) - b
    cf = math.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * math.sqrt(rg.mean() ** 2 + yb.mean() ** 2)
    st['cf'] += cf * 100.0
    edges = cv2.Canny(gray, 50, 150)
    st['edge'] += 100.0 * float((edges > 0).mean())
    if prev_gray is not None and f != cutf[s]:
        st['motion'] += float(np.abs(gray.astype(np.int16) - prev_gray.astype(np.int16)).mean())
        st['motion_n'] += 1
    prev_gray = gray

    if f in mid_set:
        for ss, mf in midpoints.items():
            if mf == f:
                shot_mid[ss] = frame
                thumb = cv2.resize(frame, (150, 267), interpolation=cv2.INTER_AREA)
                cv2.imwrite(os.path.join(ST, 'thumbs', f'shot_{ss:03d}.jpg'), thumb,
                            [cv2.IMWRITE_JPEG_QUALITY, 84])
                sm = cv2.resize(frame, (90, 160), interpolation=cv2.INTER_AREA)
                Z = sm.reshape(-1, 3).astype(np.float32)
                crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 12, 1.0)
                _, lab, cen = cv2.kmeans(Z, 4, None, crit, 3, cv2.KMEANS_PP_CENTERS)
                counts = np.bincount(lab.ravel(), minlength=4)
                order = np.argsort(-counts)
                cols = []
                for k in order:
                    bb, gg, rr = [int(round(v)) for v in cen[k]]
                    cols.append('#%02x%02x%02x' % (rr, gg, bb))
                shot_colors[ss] = cols

    if f in worst_frames:
        ref_cache[f] = frame.copy()
        cv2.imwrite(os.path.join(ST, 'worst', f'ref_{f:05d}.jpg'), frame,
                    [cv2.IMWRITE_JPEG_QUALITY, 90])

    # live per-anchor MAE at its depicted frame
    if f in anchors_by_frame:
        cur360 = cv2.resize(frame, (360, 640), interpolation=cv2.INTER_AREA).astype(np.float32)
        for a in anchors_by_frame[f]:
            rimg = cv2.imread(a['_rpath'])
            if rimg is None:
                continue
            r360 = cv2.resize(rimg, (360, 640), interpolation=cv2.INTER_AREA).astype(np.float32)
            a['mae'] = round(float(np.abs(r360 - cur360).mean()), 2)

    f += 1
    if f % 500 == 0:
        print('ref frames', f, flush=True)
cap.release()
print('reference pass done', f, flush=True)

# ---------- shot stats ----------
shots = []
for s in range(nshots):
    st = shot_stats[s]
    n = max(1, st['n'])
    luma = st['luma'] / n
    var = max(0.0, st['luma2'] / n - luma * luma)
    vals = [mae_by_frame[x] for x in range(cutf[s], min(cutf[s + 1], NFRAMES))]
    sv = np.array(vals) if vals else np.array([0.0])
    ashot = anchors_by_shot.get(s, [])
    frames_sorted = sorted(set(a['frame'] for a in ashot))
    gaps = [b - a for a, b in zip(frames_sorted, frames_sorted[1:])]
    lead = frames_sorted[0] - cutf[s] if frames_sorted else (cutf[s + 1] - cutf[s])
    tail = (cutf[s + 1] - 1) - frames_sorted[-1] if frames_sorted else (cutf[s + 1] - cutf[s])
    max_gap = max(gaps + [lead, tail]) if frames_sorted else (cutf[s + 1] - cutf[s])
    am = [a['mae'] for a in ashot if a['mae'] is not None]
    dur = cuts[s + 1] - cuts[s]
    shots.append({
        'i': s, 'start': round(cuts[s], 3), 'end': round(cuts[s + 1], 3),
        'startFrame': cutf[s], 'endFrame': cutf[s + 1], 'frames': cutf[s + 1] - cutf[s],
        'duration': round(dur, 3),
        'mae': {'mean': round(float(sv.mean()), 2), 'median': round(float(np.median(sv)), 2),
                'p90': round(float(np.percentile(sv, 90)), 2), 'max': round(float(sv.max()), 2),
                'min': round(float(sv.min()), 2)},
        'anchorCount': len(ashot),
        'anchorMAE': round(float(np.mean(am)), 2) if am else None,
        'anchorMax': round(float(np.max(am)), 2) if am else None,
        'maxGap': int(max_gap), 'anchorsPerSec': round(len(frames_sorted) / max(0.001, dur), 2),
        'vis': {'brightness': round(luma, 1), 'contrast': round(math.sqrt(var), 1),
                'saturation': round(st['sat'] / n / 255 * 100, 1), 'colorfulness': round(st['cf'] / n, 1),
                'edge': round(st['edge'] / n, 2),
                'motion': round(st['motion'] / max(1, st['motion_n']), 2)},
        'colors': shot_colors.get(s, ['#000000']),
        'thumb': f'thumbs/shot_{s:03d}.jpg',
    })
print('shot stats done', flush=True)

# ---------- scene grouping from thumbs ----------
hists = []
for s in range(nshots):
    im = cv2.imread(os.path.join(ST, 'thumbs', f'shot_{s:03d}.jpg'))
    im = cv2.resize(im, (60, 107), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    h = cv2.calcHist([hsv], [0, 1], None, [30, 8], [0, 180, 0, 256])
    cv2.normalize(h, h, 1.0, 0, cv2.NORM_L1)
    hists.append(h)
dists = [float(cv2.compareHist(hists[i], hists[i + 1], cv2.HISTCMP_BHATTACHARYYA)) for i in range(nshots - 1)]
arr = np.array(dists)
print('scene dist percentiles', {p: round(float(np.percentile(arr, p)), 3) for p in (10, 25, 50, 75, 90)},
      flush=True)
for th in (0.15, 0.2, 0.25, 0.3, 0.35, 0.4):
    print(f'  th={th}: scenes={1 + sum(d > th for d in dists)}', flush=True)
TH = 0.75
scene_of = [0] * nshots
cur = 0
for i, d in enumerate(dists):
    if d > TH:
        cur += 1
    scene_of[i + 1] = cur
print('chosen TH', TH, 'scenes', cur + 1, flush=True)

# ---------- per-shot anchors / gaps ----------
for s, sh in enumerate(shots):
    ashot = anchors_by_shot.get(s, [])
    frames_sorted = sorted(set(a['frame'] for a in ashot))
    gaps = [b - a for a, b in zip(frames_sorted, frames_sorted[1:])]
    # gap around each anchor for inspector (distance to nearest neighbour)
    for a in ashot:
        ds = [abs(a['frame'] - x) for x in frames_sorted if x != a['frame']]
        a['nearestGap'] = min(ds) if ds else 0

# ---------- analytics ----------
maes = np.array([mae_by_frame[f] for f in range(NFRAMES)], dtype=np.float32)
bins = [(0, 6), (6, 7), (7, 8), (8, 10), (10, 12), (12, 15), (15, 20), (20, 999)]
mae_hist = [{'label': f'{a}-{b}' if b < 999 else f'{a}+', 'count': int(((maes >= a) & (maes < b)).sum())}
            for a, b in bins]
dur = np.array([s['duration'] for s in shots])
dur_bins = [(0, 0.5), (0.5, 1), (1, 2), (2, 3), (3, 5), (5, 999)]
dur_hist = [{'label': f'{a}-{b}s' if b < 999 else f'{a}s+', 'count': int(((dur >= a) & (dur < b)).sum())}
            for a, b in dur_bins]

def pearson(x, y):
    x = np.asarray(x, dtype=float); y = np.asarray(y, dtype=float)
    if x.std() < 1e-9 or y.std() < 1e-9:
        return 0.0
    return float(np.corrcoef(x, y)[0, 1])

corr_defs = [
    ('edge density', [s['vis']['edge'] for s in shots]),
    ('motion', [s['vis']['motion'] for s in shots]),
    ('brightness', [s['vis']['brightness'] for s in shots]),
    ('contrast', [s['vis']['contrast'] for s in shots]),
    ('saturation', [s['vis']['saturation'] for s in shots]),
    ('colorfulness', [s['vis']['colorfulness'] for s in shots]),
    ('shot duration', [s['duration'] for s in shots]),
    ('anchors / sec', [s['anchorsPerSec'] for s in shots]),
    ('max anchor gap', [s['maxGap'] for s in shots]),
]
correlations = sorted(({'label': lab, 'r': round(pearson([s['mae']['mean'] for s in shots], vals), 2)}
                       for lab, vals in corr_defs), key=lambda d: -abs(d['r']))
print('correlations:', correlations, flush=True)

# overall palette from thumbs
Z = []
for s in range(0, nshots, 2):
    im = cv2.imread(os.path.join(ST, 'thumbs', f'shot_{s:03d}.jpg'))
    im = cv2.resize(im, (30, 53), interpolation=cv2.INTER_AREA)
    Z.append(im.reshape(-1, 3))
Z = np.concatenate(Z, 0).astype(np.float32)
crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
_, lab, cen = cv2.kmeans(Z, 8, None, crit, 4, cv2.KMEANS_PP_CENTERS)
counts = np.bincount(lab.ravel(), minlength=8)
palette = []
for k in np.argsort(-counts):
    bb, gg, rr = [int(round(v)) for v in cen[k]]
    palette.append({'hex': '#%02x%02x%02x' % (rr, gg, bb), 'share': round(float(counts[k] / counts.sum()) * 100, 1)})

# scenes summary
scenes = []
for si in range(cur + 1):
    ids = [s['i'] for s in shots if scene_of[s['i']] == si]
    if not ids:
        continue
    a, b = ids[0], ids[-1]
    scenes.append({
        'i': si, 'shotStart': a, 'shotEnd': b, 'start': shots[a]['start'], 'end': shots[b]['end'],
        'shots': len(ids), 'meanMae': round(float(np.mean([shots[i]['mae']['mean'] for i in ids])), 2),
    })
    for i in ids:
        shots[i]['scene'] = si

# ---------- worst-frame compare plates ----------
worst_meta = []
capf = cv2.VideoCapture(FIN)
for rank, r in enumerate(worst):
    f = r['frame']
    capf.set(cv2.CAP_PROP_POS_FRAMES, f)
    ok, fin = capf.read()
    if not ok:
        print('failed final frame', f)
        continue
    ref = ref_cache.get(f)
    if ref is None:
        ref = cv2.imread(os.path.join(ST, 'worst', f'ref_{f:05d}.jpg'))
    if ref is None:
        continue
    final_small = cv2.resize(fin, (216, 384), interpolation=cv2.INTER_AREA)
    ref_small = cv2.resize(ref, (216, 384), interpolation=cv2.INTER_AREA)
    diff = cv2.absdiff(final_small.astype(np.int16), ref_small.astype(np.int16))
    diff = np.clip(diff * 3, 0, 255).astype(np.uint8)
    gap = 8
    canvas = np.full((384 + 40, 216 * 3 + gap * 2 + 16, 3), 18, np.uint8)
    canvas[32:32 + 384, 8:8 + 216] = ref_small
    canvas[32:32 + 384, 8 + 216 + gap:8 + 216 * 2 + gap] = final_small
    canvas[32:32 + 384, 8 + 216 * 2 + gap * 2:8 + 216 * 3 + gap * 2] = diff
    for x, lab in [(8, 'REFERENCE'), (8 + 216 + gap, 'TRACED FINAL'),
                   (8 + 216 * 2 + gap * 2, f'DIFF x3  MAE {r["mae"]:.2f}')]:
        cv2.putText(canvas, lab, (x, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (225, 225, 230), 1, cv2.LINE_AA)
    name = f'worst/worst_{rank:02d}.jpg'
    cv2.imwrite(os.path.join(ST, name), canvas, [cv2.IMWRITE_JPEG_QUALITY, 86])
    cv2.imwrite(os.path.join(ST, 'worst', f'traced_{f:05d}.jpg'), fin,
                [cv2.IMWRITE_JPEG_QUALITY, 90])
    worst_meta.append({'rank': rank + 1, 'frame': f, 't': round(f / FPS, 3), 'shot': r['shot'],
                       'mae': r['mae'], 'image': name})
capf.release()
print('worst plates done', len(worst_meta), flush=True)

# ---------- write data ----------
frames_json = {'fps': FPS, 'frames': NFRAMES, 'mae': [round(mae_by_frame[f], 2) for f in range(NFRAMES)]}
with open(os.path.join(ST, 'data', 'frames.json'), 'w') as fh:
    json.dump(frames_json, fh, separators=(',', ':'))

anchors_out = []
for a in anchors:
    anchors_out.append({k: a[k] for k in ('id', 'shot', 't', 'frame', 'kind', 'pct', 'mae', 'jsonKB',
                                          'r', 'json', 'nearestGap')})
with open(os.path.join(ST, 'data', 'anchors.json'), 'w') as fh:
    json.dump(anchors_out, fh, separators=(',', ':'))

episode = {
    'meta': {
        'title': 'Captain Instant', 'creator': 'rinslystories', 'episode': 'Roblox Shorts #1',
        'source': '/videoplayback.mp4', 'final': '/traced/captain_traced.mp4',
        'width': W, 'height': H, 'fps': FPS, 'duration': EP_DURATION, 'frames': NFRAMES,
        'shots': nshots, 'audio': False, 'aspect': '9:16',
        'gate': {'version': GATE_VER, 'mean': round(float(maes.mean()), 2),
                 'median': round(float(np.median(maes)), 2),
                 'p90': round(float(np.percentile(maes, 90)), 2),
                 'p99': round(float(np.percentile(maes, 99)), 2),
                 'max': round(float(maes.max()), 2),
                 'over20': int((maes > 20).sum()), 'over15': int((maes > 15).sum()),
                 'over12': int((maes > 12).sum())},
        'anchors': len(anchors), 'generated': '2026-12-13',
    },
    'shots': shots, 'scenes': scenes, 'worst': worst_meta,
    'palette': palette,
    'analysis': {'maeHistogram': mae_hist, 'durationHistogram': dur_hist,
                 'correlations': correlations,
                 'duration': {'mean': round(float(dur.mean()), 2), 'median': round(float(np.median(dur)), 2),
                              'min': round(float(dur.min()), 2), 'max': round(float(dur.max()), 2),
                              'total': round(float(dur.sum()), 2)}},
}
with open(os.path.join(ST, 'data', 'episode.json'), 'w') as fh:
    json.dump(episode, fh, separators=(',', ':'))

print('WROTE studio/data episode.json frames.json anchors.json', flush=True)
print('sizes KB:', {n: round(os.path.getsize(os.path.join(ST, 'data', n)) / 1024) for n in
                    ('episode.json', 'frames.json', 'anchors.json')}, flush=True)
