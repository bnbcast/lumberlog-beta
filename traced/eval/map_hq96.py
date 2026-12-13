import csv, os, glob, re
ROOT = r'traced'
cuts = [0.0] + [float(x) for x in open(os.path.join(ROOT, 'cuts.txt')).read().split()] + [179.67]
cutf = [int(x) for x in open(os.path.join(ROOT, 'cuts_frames.txt')).read().split()]

def anchors_of(shot):
    a, b = cuts[shot], cuts[shot+1]; out = []
    for p in glob.glob(os.path.join(ROOT, 'anchors', f'a{shot:03d}_*.json')):
        m = re.search(r'_(\w+)\.json$', p)
        if not m: continue
        suf = m.group(1).lstrip('_')
        tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + (b-a) * int(suf) / 100
        out.append((round(tnom * 30) / 30, p))
    return sorted(out)

rows = list(csv.DictReader(open(os.path.join(ROOT, 'anchors', 'verify_all_v4.csv'))))
bad = [r for r in rows if float(r['mae_half']) > 12]
print('v4 frames>12:', len(bad))
cache = {}; jobs = set()
for r in bad:
    f = int(r['frame']); t = f / 30
    shot = next(i for i in range(len(cutf)-1) if cutf[i] <= f < cutf[i+1])
    if shot not in cache: cache[shot] = anchors_of(shot)
    jobs.add(min(cache[shot], key=lambda c: abs(c[0] - t))[1])
print('unique anchors:', len(jobs))
with open(os.path.join(ROOT, 'anchors', 'hq96_list.txt'), 'w') as fh:
    fh.write('\n'.join(sorted(jobs)))
