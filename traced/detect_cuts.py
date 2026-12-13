"""Cut detection + cuts_frames generation (replaces the lost scdet step).

Modes:
  Detect (default): run ffmpeg scene detection on a video, write interior
    cut timestamps to <out-dir>/cuts.txt and frame boundaries to
    <out-dir>/cuts_frames.txt.
      python traced/detect_cuts.py --video originals/captain_instant_original.mp4 --threshold 0.4
  Frames-only: regenerate cuts_frames.txt from an existing cuts.txt.
      python traced/detect_cuts.py --cuts traced/cuts.txt

Env overrides: EP_FPS (default 30), EP_DURATION (default: probed from video).
Measured on the Captain 720p master vs the known 110 cuts: threshold 0.3 ->
135 detected (110/110 matched + 24 extra), 0.4 -> 99 (99/110, 0 extra),
0.5 -> 68 (68/110). Use 0.3 for candidate generation + review, 0.4 for a
conservative clean list.
Output cuts.txt format matches parse_cuts.py: interior timestamps, %.3f,
one per line. cuts_frames.txt: 0, round(cut*fps)..., round(duration*fps).
"""
import argparse, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def ffmpeg_exe(arg=None):
    if arg:
        return arg
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which('ffmpeg')


def probe_duration(ff, video):
    r = subprocess.run([ff, '-hide_banner', '-i', video], capture_output=True, text=True)
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r.stderr or '')
    if not m:
        raise SystemExit('could not probe duration of ' + str(video))
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def detect(ff, video, threshold):
    cmd = [ff, '-hide_banner', '-i', video, '-filter:v',
           f"select='gt(scene,{threshold})',metadata=print:key=lavfi.scene_score",
           '-f', 'null', '-']
    r = subprocess.run(cmd, capture_output=True, text=True)
    times = [float(x) for x in re.findall(r'pts_time:([\d.]+)', r.stdout + r.stderr)]
    return sorted(set(times))


def write_outputs(out_dir, interior, duration, fps):
    os.makedirs(out_dir, exist_ok=True)
    cuts_path = os.path.join(out_dir, 'cuts.txt')
    with open(cuts_path, 'w') as f:
        f.write('\n'.join(f'{t:.3f}' for t in interior))
    frames = [0] + [round(t * fps) for t in interior] + [round(duration * fps)]
    frames_path = os.path.join(out_dir, 'cuts_frames.txt')
    with open(frames_path, 'w') as f:
        f.write('\n'.join(str(x) for x in frames))
    return cuts_path, frames_path


def compare(detected, reference, fps):
    det_f = {round(t * fps) for t in detected}
    ref_f = {round(t * fps) for t in reference}
    def near(s, tol=1):
        return sum(1 for x in s if any(abs(x - y) <= tol for y in ref_f if y in s)) if False else None
    matched = sum(1 for x in ref_f if any(abs(x - y) <= 1 for y in det_f))
    missed = sorted(ref_f - {y for y in det_f})
    extra = sorted(det_f - ref_f)
    extra = [x for x in extra if all(abs(x - y) > 1 for y in ref_f)]
    missed = [x for x in missed if all(abs(x - y) > 1 for y in det_f)]
    return matched, missed, extra


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--video', default=os.path.join(ROOT, '..', 'originals', 'captain_instant_original.mp4'))
    ap.add_argument('--cuts', default=None, help='frames-only mode: existing cuts.txt')
    ap.add_argument('--threshold', type=float, default=0.4)
    ap.add_argument('--fps', type=float, default=float(os.environ.get('EP_FPS', '30')))
    ap.add_argument('--duration', type=float, default=None)
    ap.add_argument('--out-dir', default=ROOT)
    ap.add_argument('--ffmpeg', default=None)
    ap.add_argument('--compare', default=None, help='reference cuts.txt to diff against')
    a = ap.parse_args()
    ff = ffmpeg_exe(a.ffmpeg)
    if not ff:
        raise SystemExit('ffmpeg not found (install imageio-ffmpeg or pass --ffmpeg)')
    if a.cuts:
        interior = [float(x) for x in open(a.cuts).read().split()]
        duration = a.duration or float(os.environ.get('EP_DURATION', '0')) or None
        if duration is None:
            duration = probe_duration(ff, a.video)
        cp, fp = write_outputs(a.out_dir, interior, duration, a.fps)
        print(f'frames-only: {len(interior)} interior cuts -> {cp} + {fp}')
        return
    duration = a.duration or float(os.environ.get('EP_DURATION', '0')) or probe_duration(ff, a.video)
    times = [t for t in detect(ff, a.video, a.threshold) if 0.05 < t < duration - 0.05]
    cp, fp = write_outputs(a.out_dir, times, duration, a.fps)
    print(f'detected {len(times)} interior cuts (threshold {a.threshold}) -> {cp} + {fp}')
    if a.compare:
        ref = [float(x) for x in open(a.compare).read().split()]
        matched, missed, extra = compare(times, ref, a.fps)
        print(f'vs {a.compare}: reference={len(ref)} matched(within 1f)={matched} '
              f'missed_frames={missed} extra_frames={extra}')


if __name__ == '__main__':
    main()
