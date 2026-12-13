"""Round-2 densify: windows +-0.6s around mid-shot sim samples >20.
Every 2nd frame (15fps) in window; every frame where any sample in window >40.
Reuses densify.trace_job (skips existing anchors)."""
import os, csv
import numpy as np
from multiprocessing import Pool
from densify import trace_job

ROOT = os.path.dirname(os.path.abspath(__file__))
FPS = float(os.environ.get('EP_FPS', '30'))
DURATION = float(os.environ.get('EP_DURATION', '179.67'))

def main():
    cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [DURATION]
    rows = list(csv.DictReader(open(os.path.join(ROOT, 'anchors', 'sim.csv'))))

    def dist_cut(t): return min(abs(t - c) for c in cuts)

    bad = [(float(r['t']), int(r['shot']), float(r['mae_half'])) for r in rows
           if float(r['mae_half']) > 20 and dist_cut(float(r['t'])) >= 0.15]
    wins = {}
    for t, s, m in bad:
        a, b = max(cuts[s] + 0.02, t - 0.6), min(cuts[s+1] - 0.02, t + 0.6)
        per = m > 40
        if s in wins and wins[s] and a <= wins[s][-1][1] + 0.05:
            wins[s][-1][1] = max(wins[s][-1][1], b); wins[s][-1][2] = wins[s][-1][2] or per
        else:
            wins.setdefault(s, []).append([a, b, per])

    jobs = []
    for s, ws in sorted(wins.items()):
        for a, b, per in ws:
            f0, f1 = int(np.ceil(a * FPS)), int(np.floor(b * FPS))
            step = 1 if per else 2
            for f in range(f0, f1 + 1, step):
                jobs.append((s, round(f / FPS, 4)))
    jobs = sorted(set(jobs))
    print(f'windows={sum(len(v) for v in wins.values())} shots={len(wins)} jobs={len(jobs)}', flush=True)

    rows2 = []
    with Pool(7) as pool:
        for n, r in enumerate(pool.imap_unordered(trace_job, jobs), 1):
            rows2.append(r)
            if n % 50 == 0: print(n, flush=True)
    rows2.sort()
    with open(os.path.join(ROOT, 'anchors', 'densify2_mae.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['shot', 't', 'mae_half', 'status']); w.writerows(rows2)
    ok = [r[2] for r in rows2 if r[2] >= 0]
    print(f'DONE traced={len(ok)} meanMAE={np.mean(ok) if ok else 0:.2f}')

if __name__ == '__main__':
    main()
