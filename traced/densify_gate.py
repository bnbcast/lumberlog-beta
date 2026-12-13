"""Exact-frame densify driven by the exhaustive v5 gate.

For every output frame with MAE > threshold and no anchor depicting that exact
frame, add a{shot}__t{ms}.json + r{shot}__t{ms}.jpg from the reference frame.
Source frames are extracted on demand into frames_all (1-based names).

Usage: python traced/densify_gate.py [threshold]   (default 12)
"""
import csv, os, sys
import cv2
from multiprocessing import Pool
from densify import trace_job

ROOT = os.path.dirname(os.path.abspath(__file__))
ANCH = os.path.join(ROOT, 'anchors')
FRAMES = os.path.join(ROOT, 'frames_all')
REF = os.path.join(os.path.dirname(ROOT), 'originals', 'captain_instant_original.mp4')
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))


def load_cutf():
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    cutf = [int(x) for x in open(os.path.join(ROOT, 'cuts_frames.txt')).read().split()]
    cutf[0] = 0
    return cuts, cutf


def anchor_frame(path, a, b):
    import re
    suf = re.search(r'_(\w+)\.json$', path).group(1).lstrip('_')
    tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b - a) * int(suf) / 100
    return round(tnom * FPS)


def plan(threshold):
    cuts, cutf = load_cutf()
    bad = []
    gate_csv = os.environ.get('GATE_CSV', 'verify_all_v9.csv')
    with open(os.path.join(ANCH, gate_csv), newline='') as f:
        for r in csv.DictReader(f):
            m = float(r['mae_half'])
            if m > threshold:
                bad.append((int(r['frame']), m))
    jobs, exact = [], []
    for f, m in bad:
        shot = next(i for i in range(len(cutf) - 1) if cutf[i] <= f < cutf[i + 1])
        a, b = cuts[shot], cuts[shot + 1]
        have = {anchor_frame(p, a, b) for p in __import__('glob').glob(
            os.path.join(ANCH, f'a{shot:03d}_*.json'))}
        t = round(f / FPS, 4)
        if f in have:
            exact.append((f, m, shot))
        else:
            jobs.append((shot, t))
    return bad, jobs, exact


def extract(frames):
    os.makedirs(FRAMES, exist_ok=True)
    frames = sorted(set(frames))
    todo = [f for f in frames if not os.path.exists(os.path.join(FRAMES, f'{f + 1:05d}.jpg'))]
    if not todo:
        print('source frames already present', flush=True)
        return
    cap = cv2.VideoCapture(REF)
    need = set(todo)
    i = 0
    while need:
        ok, img = cap.read()
        if not ok:
            break
        if i in need:
            cv2.imwrite(os.path.join(FRAMES, f'{i + 1:05d}.jpg'), img,
                        [cv2.IMWRITE_JPEG_QUALITY, 95])
            need.discard(i)
        i += 1
    cap.release()
    print(f'extracted {len(todo) - len(need)} source frames; missing {len(need)}', flush=True)


def main():
    th = float(sys.argv[1]) if len(sys.argv) > 1 else 12.0
    bad, jobs, exact = plan(th)
    print(f'gate >{th}: {len(bad)} frames; exact anchors {len(exact)}; new jobs {len(jobs)}', flush=True)
    if not jobs:
        print('nothing to trace')
        return
    extract([round(t * FPS) for _, t in jobs])
    rows = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(trace_job, jobs), 1):
            rows.append(r)
            if n % 20 == 0:
                print(n, flush=True)
    rows.sort()
    with open(os.path.join(ANCH, 'densify_gate_mae.csv'), 'w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['shot', 't', 'mae_half', 'status'])
        w.writerows(rows)
    ok = [r[2] for r in rows if r[2] >= 0]
    print('DONE traced', len(ok), 'mean', round(sum(ok) / max(1, len(ok)), 2),
          'max', max(ok) if ok else 0, 'statuses',
          {s: sum(1 for r in rows if r[3] == s) for s in set(r[3] for r in rows)}, flush=True)


if __name__ == '__main__':
    main()
