"""Round-4 densify (exhaustive-driven): per-frame anchors for depicted frames
missing in ranges where verify_all MAE > 15 (dilated +-3 frames, same shot by
frame boundaries), plus first/last depicted frame of every shot.
Shot assignment uses frame boundaries cutf[i]=round(cut[i]*fps).
Env: GATE_CSV (default verify_all_v9.csv), EP_FPS (30), EP_DURATION (179.67)."""
import os, csv, glob, re
import numpy as np
from multiprocessing import Pool
from densify import trace_job

ROOT = os.path.dirname(os.path.abspath(__file__))
ANCH = os.path.join(ROOT, 'anchors')
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))
GATE_CSV = os.environ.get('GATE_CSV', 'verify_all_v9.csv')

def load_cutf():
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    cutf = [round(c * FPS) for c in cuts]
    cutf[0] = 0; cutf[-1] = round(DURATION * FPS)
    return cuts, cutf

def depicted_frames(shot, a, b):
    out = set()
    for p in glob.glob(os.path.join(ANCH, f'a{shot:03d}_*.json')):
        m = re.search(r'_(\w+)\.json$', p)
        if not m: continue
        suf = m.group(1).lstrip('_')
        tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b - a) * int(suf) / 100
        out.add(round(tnom * FPS))
    return out

def build_jobs():
    cuts, cutf = load_cutf()
    rows = list(csv.DictReader(open(os.path.join(ANCH, GATE_CSV))))
    badf = set()
    for r in rows:
        if float(r['mae_half']) > 18:
            f = int(r['frame'])
            for d in range(-3, 4): badf.add(f + d)
    jobs = set()
    for s in range(len(cutf) - 1):
        have = depicted_frames(s, cuts[s], cuts[s+1])
        want = [f for f in range(cutf[s], cutf[s+1]) if f in badf]
        for f in (cutf[s], cutf[s+1] - 1):  # first/last frame of shot
            if cutf[s] <= f < cutf[s+1]: want.append(f)
        for f in sorted(set(want)):
            if f not in have:
                jobs.add((s, round(f / FPS, 4)))
    return sorted(jobs)

def main():
    jobs = build_jobs()
    print(f'missing-frame jobs={len(jobs)}', flush=True)
    rows4 = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(trace_job, jobs), 1):
            rows4.append(r)
            if n % 50 == 0: print(n, flush=True)
    rows4.sort()
    with open(os.path.join(ANCH, 'densify4_mae.csv'), 'w', newline='') as fh:
        w = csv.writer(fh); w.writerow(['shot', 't', 'mae_half', 'status']); w.writerows(rows4)
    ok = [r[2] for r in rows4 if r[2] >= 0]
    print(f'DONE traced={len(ok)} meanMAE={np.mean(ok) if ok else 0:.2f}')

if __name__ == '__main__':
    main()
