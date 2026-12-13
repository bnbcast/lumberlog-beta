import os, shutil
paths = [l.strip() for l in open(r'traced/anchors/hq_list.txt') if l.strip()]
os.makedirs(r'traced/anchors/hq_backup', exist_ok=True)
for p in paths:
    shutil.copy2(p, os.path.join(r'traced/anchors/hq_backup', os.path.basename(p)))
    rp = os.path.join(os.path.dirname(p), 'r' + os.path.basename(p)[1:-5] + '.jpg')
    shutil.copy2(rp, os.path.join(r'traced/anchors/hq_backup', os.path.basename(rp)))
print('backed up', len(paths), 'pairs')
