# AGENT01 — Codec probe (`ffmpeg -i`, metadata only)

**Method:** `ffmpeg -i <file>` via `imageio_ffmpeg` (`ffmpeg-win-x86_64-v9.0.2.exe`, FFmpeg 9.0.2-essentials), parsing stderr only. No decode, no output file. Read-only: nothing modified/deleted, no processes touched. Sizes from `os.path.getsize` at probe time (2026-12-13). Sizes below are decimal MB (10⁶ B); MiB in parentheses.

All probed files are **video-only** (no audio stream in `-i` output), 30 fps, duration **00:02:59.67** (179.67 s) unless noted.

## Per file

### 1. `videoplayback.mp4` (original)
| Field | Value |
|---|---|
| Codec / profile | `h264 (High)` (`avc1`) |
| pix_fmt | `yuv420p` |
| Range / color | **tv (limited)**, `bt709`, progressive |
| Resolution | 1080×1920, SAR 1:1, DAR 9:16 |
| Bitrate | video stream 4088 kb/s; container 3217 kb/s ⚠ (see note) |
| Size | 72.270 MB (68.922 MiB) |
| Duration | 00:02:59.67 |

Raw stream line: `Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 4088 kb/s, 30 fps`
⚠ Inconsistency: 4088 kb/s × 179.67 s implies ~91.8 MB, but the file is 72.27 MB (container-effective 3217 kb/s). Trust the container number for size economics; the stream-header bitrate does not reconcile.
Container metadata: `major_brand: dash`, `compatible_brands: iso6avc1mp41`, Google handler.

### 2. `traced/captain_traced_v5_backup.mp4`
| Field | Value |
|---|---|
| Codec / profile | `h264 (High)` (`avc1`), encoder `Lavc63.1.102 libx264` |
| pix_fmt | `yuvj420p` |
| Range / color | **pc (full)**, `bt470bg/unknown/unknown`, progressive |
| Resolution | 1080×1920, SAR 1:1, DAR 9:16 |
| Bitrate | video 19112 kb/s; container 19115 kb/s |
| Size | 429.294 MB (409.407 MiB) |
| Duration | 00:02:59.67 |

Raw: `Video: h264 (High) (avc1), yuvj420p(pc, bt470bg/unknown/unknown, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 19112 kb/s, 30 fps`

### 3. `traced/captain_traced_v6_backup.mp4` — **ABSENT**
Not present at probe time; rechecked immediately before writing (second existence check + directory listing of `traced/`): still absent. (Other traced files exist, e.g. `captain_traced.mp4`, `captain_traced_v7.mp4`, `out_frames_v6/` — out of scope, not probed. If a v6 encode is in flight, this file simply does not exist yet.)

### 4. `traced/captain_lossless_raster.mp4`
| Field | Value |
|---|---|
| Codec / profile | `h264 (High 4:4:4 Predictive)` (`avc1`), encoder `Lavc63.1.102 libx264` |
| pix_fmt | `yuvj444p` |
| Range / color | **pc (full)**, `bt470bg/unknown/unknown`, progressive |
| Resolution | 1080×1920, SAR 1:1, DAR 9:16 |
| Bitrate | video 144594 kb/s; container 144596 kb/s |
| Size | 3247.393 MB (3096.956 MiB; ≈3.25 GB / 3.02 GiB) |
| Duration | 00:02:59.67 |

Raw: `Video: h264 (High 4:4:4 Predictive) (avc1), yuvj444p(pc, bt470bg/unknown/unknown, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 144594 kb/s, 30 fps`
Note: `-i` proves profile/pix_fmt/bitrate only — it cannot prove the encode is truly lossless (QP 0); the 144.6 Mb/s rate and 4:4:4 Predictive profile are consistent with a lossless/near-lossless x264 master, but that claim needs encoder settings / a decode-diff check, not header metadata.

### 5. `studio/data/diff.mp4`
| Field | Value |
|---|---|
| Codec / profile | `h264 (High)` (`avc1`), encoder `Lavc63.1.102 libx264` |
| pix_fmt | `yuv420p` |
| Range / color | **unspecified** — stream line carries no tv/pc tag (`yuv420p(progressive)` only); color matrix not stated |
| Resolution | **540×960** (half linear, ¼ pixels of 1080×1920) |
| Bitrate | video 12837 kb/s; container 12840 kb/s |
| Size | 288.376 MB (275.017 MiB) |
| Duration | 00:02:59.67 |

Raw: `Video: h264 (High) (avc1), yuv420p(progressive), 540x960, 12837 kb/s, 30 fps`

## Size / fidelity tradeoff

Relative to `videoplayback.mp4` (72.27 MB). "bpp" = video bitrate ÷ (pixels × 30 fps), an efficiency indicator only — `-i` cannot measure actual visual fidelity.

| File | Size | × orig size | Video bitrate | bpp | Chroma | Range/color tags | Header-implied fidelity notes |
|---|---|---|---|---|---|---|---|
| `videoplayback.mp4` | 72.3 MB | 1.0× | 4088 kb/s ⚠ (3217 eff.) | 0.066 (0.052 eff.) | 4:2:0 | tv / bt709 | Reference; standard limited-range BT.709 |
| `captain_traced_v5_backup.mp4` | 429.3 MB | 5.9× | 19112 kb/s | 0.307 | 4:2:0 | pc (full) / bt470bg, unknown primaries | Same chroma subsampling as original, ~4.7× stream bitrate; full-range flagging differs from original's tv/bt709 |
| `captain_traced_v6_backup.mp4` | — | — | — | — | — | — | **Absent at probe time** |
| `captain_lossless_raster.mp4` | 3247.4 MB | 44.9× | 144594 kb/s | 2.324 | **4:4:4 (none)** | pc (full) / bt470bg, unknown primaries | No chroma subsampling ⇒ sharpest color edges of the set; 7.6× the size of v5 for the same 1080×1920×30 raster. "Lossless" unverified by `-i` alone |
| `diff.mp4` | 288.4 MB | 4.0× | 12837 kb/s | 0.825 | 4:2:0 | unspecified | Quarter the pixels (540×960) yet 4× original size — very high bits/pixel, presumably near-transparent quality at that raster; range ambiguity is the risk, not bitrate |

Key tradeoffs: v5 buys bitrate headroom (4:2:0, 19.1 Mb/s) at 5.9× size with no chroma-resolution gain over the original. The raster master buys full 4:4:4 chroma at 44.9× size (35× the stream bitrate). `diff.mp4` is expensive for its resolution — size is driven by quality setting, not dimensions.

## Browser-playability implications (High 4:4:4 vs High)

- **`High` + `yuv420p` (original, v5, diff):** the universally hardware-decoded web combination. Any browser's `<video>` element (Chrome/Firefox/Safari/Edge, desktop and mobile) can decode H.264 High 4:2:0 in principle, subject to level/bitrate limits of the device. Caveat: v5 at 19.1 Mb/s and diff at 12.8 Mb/s are playable-codec but impractical web-delivery bitrates (buffering, mobile data). The original's 3.2 Mb/s effective rate is the only genuinely web-friendly figure here.
- **`High 4:4:4 Predictive` + `yuvj444p` (lossless raster):** **not a browser delivery codec.** HTML5 `<video>` has no reliable support for H.264 4:4:4: Safari/iOS hardware decoders accept 4:2:0 only, and other browsers at best fall back to (often failing or dropped-frame) software decoding. At 144.6 Mb/s, 3.25 GB for 3 minutes, 1080×1920@30, software decode would also be CPU-prohibitive. Its role is archival/intermediate master for ffmpeg pipelines — a browser copy must be transcoded to High 4:2:0 (`yuv420p`) first.
- **Range/color metadata matters as much as profile:** the original is `tv`/bt709; v5 and the raster are `pc` (full-range) with `bt470bg`/unknown color tags, and `diff.mp4` states no range at all. Browsers overwhelmingly assume limited-range BT.709 for `<video>`. Serving the `pc`-flagged files without conversion risks washed-out/clipped blacks and whites (or the inverse) versus the original, and `diff.mp4`'s untagged range is interpreted inconsistently across players. A delivery transcode should normalize to a stated `tv`/bt709 (with real range conversion, not just re-tagging).
