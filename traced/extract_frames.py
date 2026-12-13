"""Extract every reference frame to traced/frames_all (1-based JPG names).

Source defaults to the 720x1280 source master used by the official gate, not
the 1080x1920 delivery encode. Usage: python traced/extract_frames.py [video]
"""
import os, sys
import cv2

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'frames_all')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(ROOT), 'originals', 'captain_instant_original.mp4')


def main():
    os.makedirs(OUT, exist_ok=True)
    cap = cv2.VideoCapture(SRC)
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print('source', SRC, 'frames', n, flush=True)
    i = 0
    while i < n:
        ok, img = cap.read()
        if not ok:
            break
        cv2.imwrite(os.path.join(OUT, f'{i + 1:05d}.jpg'), img, [cv2.IMWRITE_JPEG_QUALITY, 95])
        i += 1
        if i % 500 == 0:
            print(i, flush=True)
    cap.release()
    print('DONE', i, flush=True)


if __name__ == '__main__':
    main()
