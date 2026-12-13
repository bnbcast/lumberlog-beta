"""Render studio/data/diff.mp4: amplified |reference - final| at 540x960/30fps.
This makes Diff mode a normal synchronized <video> instead of two live videos
drifting apart during playback."""
import os, sys, subprocess, shutil
import cv2, numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(BASE, 'videoplayback.mp4')
FIN = os.path.join(BASE, 'traced', 'captain_traced.mp4')
OUT = os.path.join(BASE, 'studio', 'data', 'diff.mp4')
W, H, FPS = 540, 960, 30


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which('ffmpeg')


def main():
    ff = ffmpeg_exe()
    if not ff:
        print('ffmpeg not found')
        return 1
    cap_r = cv2.VideoCapture(REF)
    cap_f = cv2.VideoCapture(FIN)
    n = int(min(cap_r.get(cv2.CAP_PROP_FRAME_COUNT), cap_f.get(cv2.CAP_PROP_FRAME_COUNT)))
    print(f'frames={n} -> {OUT}', flush=True)
    cmd = [ff, '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    i = 0
    try:
        while i < n:
            okr, fr = cap_r.read()
            okf, ff_ = cap_f.read()
            if not okr or not okf:
                break
            a = cv2.resize(fr, (W, H), interpolation=cv2.INTER_AREA).astype(np.int16)
            b = cv2.resize(ff_, (W, H), interpolation=cv2.INTER_AREA).astype(np.int16)
            d = np.clip(np.abs(a - b) * 3, 0, 255).astype(np.uint8)
            proc.stdin.write(d.tobytes())
            i += 1
            if i % 500 == 0:
                print(i, flush=True)
    finally:
        cap_r.release(); cap_f.release()
        try:
            proc.stdin.close()
        except Exception:
            pass
        rc = proc.wait()
    print('wrote frames', i, 'rc', rc, 'size MB', round(os.path.getsize(OUT) / 1e6, 1), flush=True)
    return rc


if __name__ == '__main__':
    sys.exit(main())
