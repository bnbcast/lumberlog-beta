"""Round-3 densify: per-frame anchors for depicted frames missing in windows
around sim2 samples >20 (+-0.6s, clamped inside shot). Reads anchors/sim2.csv."""
import os, csv, glob, re
import numpy as np
from multiprocessing import Pool
from densify import trace_job

ROOT = os.path.dirname(os.path.abspath(__file__))
ANCH = os.path.join(ROOT, 'anchors')
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))

def depicted_frames(shot, a, b):
    out = set()
    for p in glob.glob(os.path.join(ANCH, f'a{shot:03d}_*.json')):
        m = re.search(r'_(\w+)\.json$', p)
        if not m: continue
        suf = m.group(1).lstrip('_')
        tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b - a) * int(suf) / 100
        out.add(round(tnom * FPS))
    return out

def main():
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    rows = list(csv.DictReader(open(os.path.join(ANCH, 'sim2.csv'))))
    bad = [(float(r['t']), int(r['shot']), float(r['mae_half'])) for r in rows if float(r['mae_half']) > 20]
    wins = {}
    for t, s, m in bad:
        a, bb = max(cuts[s] + 0.02, t - 0.6), min(cuts[s+1] - 0.02, t + 0.6)
        if s in wins and wins[s] and a <= wins[s][-1][1] + 0.05:
            wins[s][-1][1] = max(wins[s][-1][1], bb)
        else:
            wins.setdefault(s, []).append([a, bb])
    jobs = []
    for s, ws in sorted(wins.items()):
        have = depicted_frames(s, cuts[s], cuts[s+1])
        for a, bb in ws:
            for f in range(int(np.ceil(a * FPS)), int(np.floor(bb * FPS)) + 1):
                if f not in have:
                    jobs.append((s, round(f / FPS, 4)))
    jobs = sorted(set(jobs))
    print(f'bad samples={len(bad)} shots={len(wins)} missing-frame jobs={len(jobs)}', flush=True)
    rows3 = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(trace_job, jobs), 1):
            rows3.append(r)
            if n % 50 == 0: print(n, flush=True)
    rows3.sort()
    with open(os.path.join(ANCH, 'densify3_mae.csv'), 'w', newline='') as fh:
        w = csv.writer(fh); w.writerow(['shot', 't', 'mae_half', 'status']); w.writerows(rows3)
    ok = [r[2] for r in rows3 if r[2] >= 0]
    print(f'DONE traced={len(ok)} meanMAE={np.mean(ok) if ok else 0:.2f}')

if __name__ == '__main__':
    main()
