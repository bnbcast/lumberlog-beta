import csv, os, glob, re
ROOT = r'traced'
cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [179.67]
cutf = [int(x) for x in open(os.path.join(ROOT, 'cuts_frames.txt')).read().split()]

def depicted_map(shot):
    a, b = cuts[shot], cuts[shot+1]; out = {}
    for p in glob.glob(os.path.join(ROOT, 'anchors', f'a{shot:03d}_*.json')):
        m = re.search(r'_(\w+)\.json$', p)
        if not m: continue
        suf = m.group(1).lstrip('_')
        tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b-a) * int(suf) / 100
        out[round(tnom * 30)] = p
    return out

rows = list(csv.DictReader(open(os.path.join(ROOT, 'anchors', 'verify_all_v3.csv'))))
bad = [(int(r['frame']), float(r['mae_half'])) for r in rows if float(r['mae_half']) > 15]
print('v3 frames>15:', len(bad))
jobs = {}  # json_path -> is_new
for f, mae in bad:
    shot = next(i for i in range(len(cutf)-1) if cutf[i] <= f < cutf[i+1])
    dm = depicted_map(shot)
    if f in dm:
        jobs[dm[f]] = False
    else:
        ms = int(round(f / 30 * 1000))
        jobs[os.path.join(ROOT, 'anchors', f'a{shot:03d}__t{ms}.json')] = True
print('unique jobs:', len(jobs), 'new:', sum(1 for v in jobs.values() if v))
with open(os.path.join(ROOT, 'anchors', 'hq_list2.txt'), 'w') as fh:
    fh.write('\n'.join(sorted(jobs.keys())))
with open(os.path.join(ROOT, 'anchors', 'hq_list2_existing.txt'), 'w') as fh:
    fh.write('\n'.join(sorted(p for p, v in jobs.items() if not v)))
print('wrote hq_list2.txt')
