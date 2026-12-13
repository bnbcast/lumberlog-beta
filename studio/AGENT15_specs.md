# AGENT15 — Spec sheets (probe only, read-only)

**Method:** Per file — `os.stat` (size + mtime) before and after each probe; cv2 metadata only (`CAP_PROP_FRAME_COUNT` / `CAP_PROP_FPS` / `CAP_PROP_FRAME_WIDTH` / `CAP_PROP_FRAME_HEIGHT` via `VideoCapture` properties, no frame-decoding loop); `ffmpeg -hide_banner -i <file>` stream line(s) from stderr (header parse only, no transcode/decode). No `ffmpeg` is on `PATH`; the `imageio_ffmpeg`-bundled FFmpeg 9.0.2 binary was used (`…\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe`, the same fallback as `traced/render_video.py:86`). Paths are relative to repo root unless stated.

## Change-during-probe check

- **`traced/captain_traced.mp4` (CAUTION file): NO CHANGE during probe.** Size + mtime were identical before/after the cv2 probe, before/after the ffmpeg probe, and at a final re-check after both probes: **444,316,662 B, mtime 2026-12-13T16:04:52.438655** in every reading. It was not replaced with v7 while probing (v7 exists separately as `traced/captain_traced_v7.mp4`, 444,944,964 B, 2026-12-13T17:17:36).
- **No other present file changed during its probe** (before = after for every row below).
- **`captain_traced_v6_backup.mp4`: MISSING at every check** — absent at `traced/captain_traced_v6_backup.mp4` and at repo-root `captain_traced_v6_backup.mp4`, both at task start, in both probe passes, and at the final re-check (recursive `**/captain_traced*v6*.mp4` glob: no hits). It did not appear mid-task; its row below is therefore empty.

## Spec table

| File | Size (B) | mtime (local) | cv2 frames / fps / W×H | ffmpeg `-i` stream line(s) |
|---|---|---|---|---|
| `videoplayback.mp4` | 72,270,330 | 2026-12-10T22:11:48.822180 | 5390 / 30.0 / 1080×1920 | `Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 4088 kb/s, 30 fps, 30 tbr, 15360 tbn (default)` |
| `originals/captain_instant_original.mp4` | 30,507,585 | 2026-12-12T08:42:26.177434 | 5390 / 30.0 / 720×1280 | `Stream #0:0[0x1](und): Audio: aac (HE-AACv2) (mp4a / 0x6134706D), 44100 Hz, stereo, fltp, 64 kb/s (default)`<br>`Stream #0:1[0x2](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709/unknown/unknown, progressive), 720x1280 [SAR 1:1 DAR 9:16], 1287 kb/s, 30 fps, 30 tbr, 15360 tbn (default)` |
| `traced/captain_traced_v5_backup.mp4` | 429,293,845 | 2026-12-13T14:55:41.477511 | 5390 / 30.0 / 1080×1920 | `Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuvj420p(pc, bt470bg/unknown/unknown, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 19112 kb/s, 30 fps, 30 tbr, 15360 tbn (default)` |
| `captain_traced_v6_backup.mp4` | — (missing) | — (missing) | — | — (file absent at `traced/captain_traced_v6_backup.mp4` and at repo root; see change check above) |
| `traced/captain_traced.mp4` | 444,316,662 | 2026-12-13T16:04:52.438655 | 5390 / 30.0 / 1080×1920 | `Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuvj420p(pc, bt470bg/unknown/unknown, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 19781 kb/s, 30 fps, 30 tbr, 15360 tbn (default)` |
| `traced/captain_lossless_raster.mp4` | 3,247,393,277 | 2026-12-13T17:36:01.860856 | 5390 / 30.0 / 1080×1920 | `Stream #0:0[0x1](und): Video: h264 (High 4:4:4 Predictive) (avc1 / 0x31637661), yuvj444p(pc, bt470bg/unknown/unknown, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 144594 kb/s, 30 fps, 30 tbr, 15360 tbn (default)` |
| `studio/data/diff.mp4` | 288,376,185 | 2026-12-13T16:19:20.220344 | 5390 / 30.0 / 540×960 | `Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 540x960, 12837 kb/s, 30 fps, 30 tbr, 15360 tbn (default)` |

## Notes

- Every present file reports cv2 **5390 frames @ 30.0 fps**, and ffmpeg `Duration: 00:02:59.67` on the same `-i` header.
- Only `originals/captain_instant_original.mp4` has an audio stream (AAC HE-AACv2, listed first, `#0:0`); all other present files are single-video-stream (video-only) per their stream lines above.
- `diff.mp4`'s stream line carries no `[SAR … DAR …]` tag and no colour tags (`yuv420p(progressive)` only), unlike the other files.
