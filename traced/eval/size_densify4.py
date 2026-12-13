import sys, csv
sys.path.insert(0, r'traced')
from densify4 import load_cutf, depicted_frames
import os
ROOT = r'traced'
cuts, cutf = load_cutf()
rows = list(csv.DictReader(open(os.path.join(ROOT, 'anchors', os.environ.get('GATE_CSV', 'verify_all_v9.csv')))))
have = {s: depicted_frames(s, cuts[s], cuts[s+1]) for s in range(len(cutf)-1)}
def shot_of(f):
    for s in range(len(cutf)-1):
        if cutf[s] <= f < cutf[s+1]: return s
    return None
for thr in [15, 17, 18, 20]:
    for dil in [2, 3]:
        badf = set()
        for r in rows:
            if float(r['mae_half']) > thr:
                f = int(r['frame'])
                for d in range(-dil, dil+1): badf.add(f + d)
        jobs = set()
        for f in badf:
            s = shot_of(f)
            if s is not None and f not in have[s]: jobs.add((s, f))
        # boundary first/last
        bnd = 0
        for s in range(len(cutf)-1):
            for f in (cutf[s], cutf[s+1]-1):
                if f not in have[s]: bnd += 1
        print(f'thr>{thr} dil+-{dil}: range jobs={len(jobs)} boundary extra~{bnd} total~{len(jobs)+bnd}')
