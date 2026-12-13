# DEPRECATED: reads traced/scdet.log (lost in cleanup). Use traced/detect_cuts.py
# instead (ffmpeg scene detection + cuts_frames generation in one step).
import re, json, statistics
log = open(r'traced\scdet.log', encoding='utf-16', errors='replace').read()
times = [float(x) for x in re.findall(r'pts_time:([\d.]+)', log)]
times = [0.0] + sorted(set(t for t in times if t > 0.05)) + [179.67]
cuts = times
with open(r'traced\cuts.txt', 'w') as f:
    f.write('\n'.join(f'{t:.3f}' for t in cuts[1:-1]))
durs = [cuts[i+1]-cuts[i] for i in range(len(cuts)-1)]
print(f"shots={len(durs)} total={sum(durs):.2f}s")
print(f"dur: min={min(durs):.2f} median={statistics.median(durs):.2f} mean={statistics.mean(durs):.2f} max={max(durs):.2f}")
print(f"shots <1s: {sum(1 for d in durs if d < 1)} | 1-3s: {sum(1 for d in durs if 1 <= d < 3)} | >3s: {sum(1 for d in durs if d >= 3)}")
print("first cuts:", [round(t,2) for t in cuts[:12]])
