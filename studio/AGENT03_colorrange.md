# AGENT03 — Colour-range / metadata probe (`ffmpeg -i` only)

**Method:** `ffmpeg -hide_banner -i <file>` (header parse only, no transcode) using the
`imageio_ffmpeg`-bundled FFmpeg 9.0.2
(`C:\Users\User\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe` —
there is no `ffmpeg` on PATH; this is the same fallback `traced/render_video.py:86` uses).
Plus one light `cv2.VideoCapture` read (frames 0 and 1000) to test the gate claim empirically —
no full decode, no files modified except this report, no processes touched.

## ⚠ Missing file: `traced/captain_traced_v6_backup.mp4` does not exist

Checked by directory listing of `traced/` and a project-wide glob `**/*v6*backup*`: no match.
Present instead: `captain_traced.mp4`, `captain_traced_v5_backup.mp4`, `captain_traced_v7.mp4`.
`studio/README.md` calls `captain_traced.mp4` "v6" (444,316,662 B), so I probed that file as the
de-facto v6 and report it in the table below, clearly labelled. It has **identical** colour tags
to `captain_traced_v5_backup.mp4`. If a real `*_v6_backup.mp4` lands later, re-probe it — do not
assume this report covers it. (AGENT01 independently found the same absence.)

## Findings — raw stream lines

| File | Codec / profile | pix_fmt | Range / matrix (primaries/transfer) | Size / bitrate |
|---|---|---|---|---|
| `videoplayback.mp4` (original) | h264 **High** | `yuv420p` | **tv (limited)**, `bt709`, progressive | 72.3 MB; ~4.1 Mb/s stream (3.2 Mb/s container-effective) |
| `traced/captain_traced.mp4` (= v6, substitute for the missing `*_v6_backup.mp4`) | h264 **High**, libx264 | `yuvj420p` | **pc (full)**, `bt470bg/unknown/unknown`, progressive | 444.3 MB; 19.8 Mb/s |
| `traced/captain_traced_v5_backup.mp4` (for cross-check) | h264 **High**, libx264 | `yuvj420p` | **pc (full)**, `bt470bg/unknown/unknown`, progressive | 429.3 MB; 19.1 Mb/s |
| `traced/captain_lossless_raster.mp4` | h264 **High 4:4:4 Predictive**, libx264 | `yuvj444p` | **pc (full)**, `bt470bg/unknown/unknown`, progressive | 3,247.4 MB; 144.6 Mb/s |

All files: **1080×1920, SAR 1:1, DAR 9:16**, 30 fps, 00:02:59.67, video-only.
**SAR/DAR are not a risk anywhere** — square pixels and the correct 9:16 display aspect in every
file. Whatever goes wrong with these files on some players, it is colour/profile, never geometry.

Raw lines (abridged):

```
videoplayback:            h264 (High),             yuv420p(tv, bt709, progressive),               1080x1920 [SAR 1:1 DAR 9:16]
captain_traced (v6):      h264 (High),             yuvj420p(pc, bt470bg/unknown/unknown, ...),    1080x1920 [SAR 1:1 DAR 9:16]
captain_traced_v5_backup: h264 (High),             yuvj420p(pc, bt470bg/unknown/unknown, ...),    1080x1920 [SAR 1:1 DAR 9:16]
captain_lossless_raster:  h264 (High 4:4:4 Pred.), yuvj444p(pc, bt470bg/unknown/unknown, ...),    1080x1920 [SAR 1:1 DAR 9:16]
```

Note: `traced/render_video.py:107` requests `-pix_fmt yuv420p`, yet the outputs report
`yuvj420p(pc, …)`. The JPEG frame dump fed to ffmpeg is full-range, and the range survived into
the encode. Lesson: asking for `yuv420p` alone did **not** produce a limited-range file — a
delivery copy needs an explicit range/matrix conversion (see Recommendation), not just a pix_fmt.

## Plain-terms explainer

### Limited (`tv`) vs full (`pc`) range — the "j" in `yuvj…`

Video usually doesn't use the whole 0–255 code range for brightness. Limited-range (`tv`) video
keeps its black at **16** and white at **235**, leaving headroom above and below for broadcast
processing. Full-range (`pc`, the old JPEG naming gives `yuvj420p`/`yuvj444p`) uses **0 = black,
255 = white** — the same convention as PNG/JPEG photos. Neither is "wrong"; the file must say
which one it uses (`pc`/`tv` tags, equivalent to the H.264 VUI `full_range_flag`), and the player
must honour it.

If a player ignores the flag and assumes the wrong range, the picture still *plays* — it just
looks wrong, in one of two directions:

- **Full-range file played as limited** (player stretches 16–235 to 0–255): everything below 16
  clips to pure black and above 235 clips to pure white → crushed shadows, blown highlights,
  overall darker/harsher than intended.
- **Limited-range file played as full** (inverse mistake): black 16 shows as dark grey, white 235
  as light grey → washed-out, low-contrast, "grey veil" picture.

Which mistake you get depends on the device/app — the same file can look dark in one player and
washed-out in another. That inconsistency is the risk, not a single predictable bug.

### The matrix tag: `bt470bg` vs `bt709`

YUV stores luma + colour differences, not RGB. Converting back to RGB needs a matrix.
`videoplayback.mp4` says `bt709` — the HD standard, correct for 1080p. The traced/raster files say
`bt470bg` (the old SD PAL/BT.601-family weights) with primaries/transfer "unknown". The traced
pixels genuinely were encoded from full-range JPEGs with that SD matrix, so the tag matches the
pixels — but a player that ignores tags and assumes BT.709 for anything HD will decode them with
the wrong weights: mainly a saturation/hue shift (reds/skin tones move most), on top of any
range error. A player that honours the tag (ffmpeg/VLC) gets the intended colours.

### `yuvj444p` + High 4:4:4 Predictive — a different, harder failure

Separate from range: the lossless raster is **4:4:4** (no chroma subsampling) in the
**High 4:4:4 Predictive** profile. Almost no phone/TV/browser hardware decodes that profile —
it needs software decoding. Where decode fails outright you don't get wrong colours, you get
**nothing: black screen / error / thumbnail-only**. Even where software decode exists (desktop
VLC, ffmpeg), 144.6 Mb/s at 1080×1920@30 is heavy CPU work and will drop frames on a modest PC.
By contrast `yuvj420p` (High profile, 4:2:0) *is* the universally hardware-decoded web/phone
combination — its risk is colour interpretation, never basic decode failure.

## cv2-based gate verification is range-safe ✔

`traced/verify_all.py` (the gate) does `cv2.VideoCapture(mp4)` + `cv2.imread(frames_all/*.jpg)`,
resizes both to 360×640 and computes MAE in BGR. This is range-safe because:

1. **Backend:** OpenCV here uses its FFmpeg backend (`cap.getBackendName()` → `FFMPEG`, verified
   locally). FFmpeg/libavcodec reads each stream's `pc`/`tv` range and colour-matrix tags and
   `swscale` converts YUV→BGR per-stream, so both a `tv/bt709` file and a `pc/bt470bg` file land
   in the same 0–255 BGR space as the full-range JPEG reference frames. Apples to apples.
2. **Empirical check (this probe):** channel means (B,G,R) of the same decoded frames agree
   across ranges/profiles to within a couple of units — frame 0:
   original `[72.5, 79.7, 112.2]`, v5-traced `[73.1, 81.0, 111.6]`, raster `[73.2, 81.4, 111.0]`;
   frame 1000: original `[38.9, 87.5, 144.9]`, traced `[40.5, 86.5, 140.5]`, raster
   `[41.0, 88.3, 141.7]`. If cv2 ignored the full-range flag, the `pc` files would show a
   systematic ~12% contrast stretch (`(x−16)·255/219`) and crushed blacks — they don't. Remaining
   differences are content (traced vs original art), not range handling.
3. **Caveat (the only one):** cv2 trusts the tags. That's fine here because the tags match how the
   pixels were actually encoded (JPEG RGB → full-range YUV). A *mistagged* file would decode wrong
   in cv2 too — but that is not the case for any file probed.

So the gate MAE numbers remain trustworthy, and they measure the traced art — **not** what a
browser/phone will show. Do not use a clean gate result to promise clean phone playback.

## Recommendation — which file plays where

| Player | `videoplayback.mp4` (High, `yuv420p` tv/bt709) | Traced v6/v5 (High, `yuvj420p` pc/bt470bg) | `captain_lossless_raster.mp4` (High444, `yuvj444p` pc/bt470bg) |
|---|---|---|---|
| **Studio browser** (`<video>`, `studio/index.html` refVid/finVid) | ✅ Reference — standard tags every browser expects | ⚠ Loads fine in desktop Chromium (it is the current finVid and QA passes), but `pc`+`bt470bg` vs the reference's `tv`+`bt709` may render with shifted brightness/colour next to it. Trust it locally; don't judge colour fidelity from the split view | ❌ **Never serve to `<video>`** — High444 is unsupported/black in Safari, unreliable software decode elsewhere, and 3.25 GB over HTTP Range is impractical |
| **VLC (desktop)** | ✅ | ✅ FFmpeg backend honours `pc` range + matrix | ✅ Best QC/archival viewing — correct full-chroma colours via software decode; expect high CPU at 145 Mb/s |
| **Phone gallery** (default Photos/MediaCodec hardware) | ✅ **The only safe file to copy/share** | ⚠ Will very likely *play* (High 4:2:0 is hardware-decoded) but colour may come out crushed or washed depending on device/app; also 19 Mb/s is heavy | ❌ Expect failure/black on iOS and many Android devices (no hardware High444 decode); 3.25 GB is impractical regardless |
| **ffmpeg / cv2 pipelines** | ✅ | ✅ | ✅ Correct master for re-encodes |

**Bottom line:** `videoplayback.mp4` plays correctly everywhere. The traced 4:2:0 files play
everywhere but may *look* wrong on players that assume limited-range BT.709. The lossless raster
is a desktop/VLC/ffmpeg master only — treat it as "plays nowhere safe" for browser/phone.

**Fix for a shareable/deliverable copy (not executed in this read-only probe):** re-encode the
master once to the web standard — real range+matrix conversion, not just re-tagging — e.g.:

```
ffmpeg -i traced/captain_lossless_raster.mp4 \
  -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt470bg:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -crf 18 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -movflags +faststart captain_delivery.mp4
```

(For the 4:2:0 traced files, same filter chain — it also repairs the `bt470bg` matrix to BT.709.)
That single delivery file would then play correctly in the studio browser, VLC, and phone
galleries alike. Until it exists, keep the traced 420 and raster 444 masters off browsers and phones.
