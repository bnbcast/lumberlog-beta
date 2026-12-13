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

rows = list(csv.DictReader(open(os.path.join(ROOT, 'anchors', 'verify_all_v2.csv'))))
bymae = {int(r['frame']): float(r['mae_half']) for r in rows}
print('CU f3165 mae:', bymae.get(3165), ' podium f3135:', bymae.get(3135))
bad = [r for r in rows if float(r['mae_half']) > 15]
print('frames>15:', len(bad))
cache = {}
chosen = {}
for r in bad:
    f = int(r['frame']); t = f / 30
    shot = next(i for i in range(len(cutf)-1) if cutf[i] <= f < cutf[i+1])
    if shot not in cache: cache[shot] = anchors_of(shot)
    path = min(cache[shot], key=lambda c: abs(c[0] - t))[1]
    chosen.setdefault(path, []).append(f)
print('unique anchors to HQ:', len(chosen))
# also force-include the CU anchor depicting f3165 and podium f3135 anchors
for f in (3165, 3135):
    t = f / 30
    shot = next(i for i in range(len(cutf)-1) if cutf[i] <= f < cutf[i+1])
    if shot not in cache: cache[shot] = anchors_of(shot)
    path = min(cache[shot], key=lambda c: abs(c[0] - t))[1]
    chosen.setdefault(path, []).append(f)
    print(f'forced f{f} shot{shot} -> {os.path.basename(path)} mae={bymae.get(f)}')
paths = sorted(chosen.keys())
with open(os.path.join(ROOT, 'anchors', 'hq_list.txt'), 'w') as fh:
    fh.write('\n'.join(paths))
print('wrote hq_list.txt with', len(paths), 'anchors')
for p in paths[:10]: print(' ', os.path.basename(p), 'frames', chosen[p][:5])
