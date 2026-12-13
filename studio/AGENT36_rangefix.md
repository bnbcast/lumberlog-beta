# AGENT36 — Verify AGENT03 delivery-transcode syntax (probe only, NOT executed)

**Method:** `ffmpeg -hide_banner -h filter=scale` (plus `-version`, `-h encoder=libx264`,
`-h full` grep for the output colour options) via the `imageio_ffmpeg` binary
FFmpeg 9.0.2 (`ffmpeg version 9.0.2-essentials_build-www.gyan.dev`):
`C:\Users\User\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe`.
Help/parse only — **no transcode run** (encodes are running elsewhere), no input file touched.

## Verdict: AGENT03's filter syntax is valid verbatim on 9.0.2 ✔

All four `scale` parameters exist, with the exact values AGENT03 used:

| Param (AGENT03) | Exists in `scale` help? | Accepted values (help) |
|---|---|---|
| `in_range=pc` | ✔ `<int>` default `auto` | `pc` / `full` / `jpeg` = 2, `tv`/`limited`/`mpeg` = 1, `auto`/`unknown` = 0 |
| `out_range=tv` | ✔ `<int>` default `auto` | same table as above |
| `in_color_matrix=bt470bg` | ✔ `<int>` default `auto` | `bt470bg` = 5 (alias of `bt601`/`bt470`/`smpte170m` = 5) |
| `out_color_matrix=bt709` | ✔ `<int>` default `2` (unspecified) — so specifying `bt709` (= 1) is required, not redundant | `bt709` = 1 |

Also verified:
- Output options `-color_primaries`, `-color_trc`, `-colorspace`, `-color_range` all exist on 9.0.2 (`ED.V` in `-h full`), so the tagging half of AGENT03's command is syntactically sound. These are metadata/VUI only — the actual pixel conversion is done by the `scale` filter above.
- `libx264` supported pixel formats include `yuv420p` (and `yuvj420p`/`yuv444p`…), so `format=yuv420p` → libx264 negotiates cleanly.

## Corrections needed (shell/environment only — filter unchanged)

1. **Bare `ffmpeg` will fail on this machine** — there is no `ffmpeg` on PATH (AGENT03 §Method). Use the full `imageio_ffmpeg` binary path with PowerShell's call operator `&`.
2. **`\` line continuations are not PowerShell/cmd syntax.** Use backtick continuations (below) or a single line.

No change to the filter chain, `-crf 18`, colour tags, or `-movflags +faststart` — all verified valid for this binary. (`in_primaries`/`out_primaries` also exist in the filter but are deliberately not added: the source primaries are tagged `unknown` and are effectively the BT.709/sRGB gamut of the JPEG-origin frames, so tagging `bt709` without a primaries pixel conversion is the correct assumption, matching AGENT03.)

## Final recommended delivery-transcode command (PowerShell, run when encodes finish)

```powershell
& "C:\Users\User\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe" -hide_banner -i traced/captain_lossless_raster.mp4 `
  -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt470bg:out_color_matrix=bt709,format=yuv420p" `
  -c:v libx264 -crf 18 `
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv `
  -movflags +faststart captain_delivery.mp4
```

Same filter chain applies to a `traced/captain_traced.mp4` (v6-substitute) source if preferred; the raster master is the better source (pre-subsampling).

## Expected tag output on `captain_delivery.mp4`

`ffmpeg -hide_banner -i captain_delivery.mp4` (header parse only) should show the web-standard combination — cf. AGENT03's `videoplayback.mp4` row:

```
Stream #0:0: Video: h264 (High), yuv420p(tv, bt709, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 30 fps, …
```

i.e. **High profile (not High 4:4:4 Predictive), `yuv420p` with no `j` (limited/tv range), `bt709` primaries/transfer/matrix** (ffmpeg prints the triple collapsed to a single `bt709` when all three agree), 1080×1920 SAR 1:1. Anything else (`yuvj420p`, `pc`, `bt470bg`, `unknown`) means the conversion did not take and the file must not be delivered.
