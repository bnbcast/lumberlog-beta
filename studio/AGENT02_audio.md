# AGENT02 — Audio-stream audit: "final deliverables video-only"

Probe date: 2026-12-13
Method (probe only, no decoding/transcoding, nothing modified):
`ffmpeg -hide_banner -i <file>` with the `imageio_ffmpeg` binary
(`C:\Users\User\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe`).
Stream counts/codecs parsed from the `Stream #…` header lines. Files probed:
every `.mp4` directly under `traced/` and `studio/data/`, plus
`videoplayback.mp4` and `originals/captain_instant_original.mp4` (7 files).

## Verdict table

| File | Size (bytes) | Video streams | Audio streams | Video codec | Audio codec | Verdict |
|---|---:|---:|---:|---|---|---|
| `traced/captain_traced.mp4` | 444,316,662 | 1 | 0 | h264 (High) | — none — | **PASS** |
| `traced/captain_traced_v7.mp4` | 444,944,964 | 1 | 0 | h264 (High) | — none — | **PASS** |
| `traced/captain_traced_v5_backup.mp4` | 429,293,845 | 1 | 0 | h264 (High) | — none — | **PASS** |
| `traced/captain_lossless_raster.mp4` | 3,247,393,277 | 1 | 0 | h264 (High 4:4:4 Predictive) | — none — | **PASS** |
| `studio/data/diff.mp4` | 288,376,185 | 1 | 0 | h264 (High) | — none — | **PASS** |
| `videoplayback.mp4` (reference, not a listed deliverable) | 72,270,330 | 1 | 0 | h264 (High) | — none — | **PASS** video-only (scope: N/A — reference) |
| `originals/captain_instant_original.mp4` (source original, not a listed deliverable) | 30,507,585 | 1 | 1 | h264 (High) | aac (HE-AACv2) | **FAIL** as video-only (scope: N/A — source original; audio expected) |

## Conclusion

- All 5 final deliverables (`captain_traced*.mp4` current + v7 + v5 backup,
  `captain_lossless_raster.mp4`, `studio/data/diff.mp4`) are video-only:
  1 video stream, 0 audio streams — **PASS** on every one.
- No subtitle/data streams were present in any probed file.
- The only file with audio is the source original
  `originals/captain_instant_original.mp4` (AAC HE-AACv2, 44.1 kHz stereo,
  64 kb/s), which is not a final deliverable.
- `videoplayback.mp4` is also already video-only (no audio stream).

## Raw `Stream #` lines (evidence)

- `traced/captain_lossless_raster.mp4` — Duration 00:02:59.67
  `Stream #0:0: Video: h264 (High 4:4:4 Predictive), yuvj444p, 1080x1920, 30 fps`
- `traced/captain_traced.mp4` — Duration 00:02:59.67
  `Stream #0:0: Video: h264 (High), yuvj420p, 1080x1920, 30 fps`
- `traced/captain_traced_v5_backup.mp4` — Duration 00:02:59.67
  `Stream #0:0: Video: h264 (High), yuvj420p, 1080x1920, 30 fps`
- `traced/captain_traced_v7.mp4` — Duration 00:02:59.67
  `Stream #0:0: Video: h264 (High), yuvj420p, 1080x1920, 30 fps`
- `studio/data/diff.mp4` — Duration 00:02:59.67
  `Stream #0:0: Video: h264 (High), yuv420p, 540x960, 30 fps`
- `videoplayback.mp4` — Duration 00:02:59.67
  `Stream #0:0: Video: h264 (High), yuv420p, 1080x1920, 30 fps`
- `originals/captain_instant_original.mp4` — Duration 00:02:59.67
  `Stream #0:0: Audio: aac (HE-AACv2), 44100 Hz, stereo, 64 kb/s`
  `Stream #0:1: Video: h264 (High), yuv420p, 720x1280, 30 fps`
