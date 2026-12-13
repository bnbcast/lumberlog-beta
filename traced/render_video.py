"""Render full video from traced anchors: nearest anchor per output frame (same shot),
polygons rendered directly at target resolution. Parallel JPG writes -> ffmpeg encode + narration mux.

Parameterized (README_PIPELINE.md s4.4/s7): --cuts/--cutframes, --anchors-dir, --out-frames,
--out, --narration, --fps, --nframes, --width/--height, --workers, --ffmpeg.
Shot assignment is by FRAME index using cutf boundaries (round(cut*fps)); anchor selection
uses depicted frame time round(tnom*fps)/fps. Defaults reproduce the Captain Instant render.
Plate coordinates live in source space (vec w/h); rendering scales per-anchor to target size,
so e.g. 9:16 plates can be output at 3:4 (non-uniform scale) and new-episode keyframe plates
authored at any resolution render at any target resolution."""
import os, json, subprocess, sys, glob, re, shutil, argparse
import cv2, numpy as np
from multiprocessing import Pool

ROOT = os.path.dirname(os.path.abspath(__file__))
OW, OH, OUTF = 1080, 1920, os.path.join(ROOT, 'out_frames')

def parse_args():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cuts', default=os.path.join(ROOT, 'cuts.txt'))
    ap.add_argument('--cutframes', default=os.path.join(ROOT, 'cuts_frames.txt'))
    ap.add_argument('--anchors-dir', default=os.path.join(ROOT, 'anchors'))
    ap.add_argument('--out-frames', default=os.path.join(ROOT, 'out_frames'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'captain_traced.mp4'))
    ap.add_argument('--narration', default='', help="optional audio track; empty = video-only")
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--nframes', type=int, default=5390)
    ap.add_argument('--width', type=int, default=1080)
    ap.add_argument('--height', type=int, default=1920)
    ap.add_argument('--workers', type=int, default=7)
    ap.add_argument('--ffmpeg', default='')
    return ap.parse_args()

def load_cuts(path, fps, nframes):
    cuts = [0.0] + [float(x) for x in open(path).read().split()] + [nframes / fps]
    return cuts

def load_cutf(path, cuts, fps, nframes):
    if os.path.exists(path):
        cutf = [int(x) for x in open(path).read().split()]
    else:
        cutf = [round(c * fps) for c in cuts]
    cutf[0] = 0; cutf[-1] = nframes
    return cutf

def anchor_times(cuts, anch_dir, fps):
    out = {}
    for i in range(len(cuts) - 1):
        a, b = cuts[i], cuts[i+1]; d = b - a
        lst = []
        for p in glob.glob(os.path.join(anch_dir, f'a{i:03d}_*.json')):
            m = re.search(r'_(\w+)\.json$', p)
            if not m: continue
            suf = m.group(1).lstrip('_')
            tnom = int(suf[1:]) / 1000 if suf.startswith('t') else a + d * int(suf) / 100
            t = round(tnom * fps) / fps  # depicted frame time
            lst.append((t, p))
        out[i] = lst
    return out

def init_worker(ow, oh, outf):
    global OW, OH, OUTF
    OW, OH, OUTF = ow, oh, outf

_CACHE = {}
def render_frame(job):
    idx, path = job
    canvas = _CACHE.pop(path, None)
    if canvas is None:
        vec = json.load(open(path))
        sx = OW / vec['w']; sy = OH / vec['h']
        canvas = np.full((OH, OW, 3), 0, np.uint8)
        for L in vec['layers']:
            col = tuple(int(L['c'][k:k+2], 16) for k in (5, 3, 1))
            polys = []
            for pts in L['p']:
                polys.append(np.array([[int(x * sx), int(y * sy)] for x, y in pts], np.int32))
            if polys: cv2.fillPoly(canvas, polys, col)
    _CACHE[path] = canvas
    while len(_CACHE) > 4: _CACHE.pop(next(iter(_CACHE)))
    cv2.imwrite(os.path.join(OUTF, f'{idx:05d}.jpg'), canvas, [cv2.IMWRITE_JPEG_QUALITY, 90])
    return idx

def main():
    a = parse_args()
    ff = a.ffmpeg or shutil.which('ffmpeg') or r'C:\Users\User\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe'
    cuts = load_cuts(a.cuts, a.fps, a.nframes)
    cutf = load_cutf(a.cutframes, cuts, a.fps, a.nframes)
    anchors = anchor_times(cuts, a.anchors_dir, a.fps)
    os.makedirs(a.out_frames, exist_ok=True)
    jobs = []
    for n in range(a.nframes):
        t = n / a.fps
        shot = next(i for i in range(len(cutf)-1) if cutf[i] <= n < cutf[i+1])
        cands = anchors.get(shot) or []
        if not cands:  # fallback: nearest anchor overall
            allc = [(tt, p) for lst in anchors.values() for tt, p in lst]
            cands = [min(allc, key=lambda c: abs(c[0] - t))]
        path = min(cands, key=lambda c: abs(c[0] - t))[1]
        jobs.append((n + 1, path))
    print(f'rendering {len(jobs)} frames {a.width}x{a.height} fps={a.fps} shots={len(cutf)-1}...', flush=True)
    with Pool(a.workers, initializer=init_worker, initargs=(a.width, a.height, a.out_frames)) as pool:
        for n, _ in enumerate(pool.imap_unordered(render_frame, jobs, chunksize=16), 1):
            if n % 500 == 0: print(n, flush=True)
    tmp_mp4 = a.out + '.video.mp4'
    subprocess.run([ff, '-y', '-framerate', str(a.fps), '-i', os.path.join(a.out_frames, '%05d.jpg'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', tmp_mp4], check=True)
    if a.narration and os.path.exists(a.narration):
        subprocess.run([ff, '-y', '-i', tmp_mp4, '-i', a.narration, '-c:v', 'copy', '-c:a', 'aac', '-shortest', a.out], check=True)
        os.remove(tmp_mp4)
    else:
        os.replace(tmp_mp4, a.out)
    print('DONE', a.out)

if __name__ == '__main__':
    main()
