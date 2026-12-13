# Traced Studio

A local, frame-accurate review studio for the **Captain Instant** traced-vector recreation. It puts the reference video, the delivered MP4, the underlying traced plates and an amplified difference on one 5,390-frame timeline, with the official v9 gate MAE attached to every frame.

| Property | Value |
|---|---|
| Episode | Roblox Shorts #1 — Captain Instant (rinslystories) |
| Timeline | 111 shots, 5,390 frames, 30 fps, 179.67 s |
| Final video | `traced/captain_traced.mp4` (v9) — 1080×1920, H.264, video-only, 445,506,294 bytes (~445 MB); labelled backups/history: `traced/captain_traced_v5_backup.mp4` (429,293,845 B), `traced/captain_traced_v6_backup.mp4` (444,316,662 B), `traced/captain_traced_v7_backup.mp4` (444,944,964 B); `traced/captain_traced_v8.mp4` also on disk (445,010,014 B) |
| Source shown in UI | `videoplayback.mp4` — 1080×1920, 30 fps, 5,390 frames |
| Traced plates | 3,802 plate pairs at 720×1280 (`a*.json` + `r*.jpg`), upscaled to 1080×1920 by the renderer: 3,633 original + 165 exact-frame `densify_gate` plates + 4 v9 exact frames (f159/1258/1662/3450) (see below) |
| Official gate | v9: mean 7.67 (7.6729 unrounded), median 7.57, p90 10.80, p99 11.85, max 12.32 (frame 187) |
| Gate failures | 0 / 5,390 frames > 20, 0 > 15, 5 > 12 (99.9% ≤ 12) |
| Runtime | Static HTML/CSS/JS plus a Python standard-library file server |

The studio is an inspector, not an editor and not a second renderer. It never changes the deliverable; it loads precomputed data and media, seeks precisely, and helps you find and inspect the frames that matter.

---

## Quick start

### Prerequisites

| Task | Requirements |
|---|---|
| Viewing | Python 3.x (server is stdlib-only), a modern browser with HTML video and HTTP Range support, and the workspace on local disk |
| Re-running the gate | `traced/frames_all/` (exists: 5,390 1-indexed JPGs extracted from `originals/captain_instant_original.mp4`, the 720×1280 source master), plus OpenCV and NumPy |
| Rebuilding data | Python 3 with OpenCV (`cv2`) and NumPy |
| Rebuilding the diff stream | `imageio-ffmpeg` (or an `ffmpeg` on `PATH`); `cv2` and NumPy |

### Run it

From the repository root (`C:\Users\User\Documents\OpenCode\RobloxShorts`):

```powershell
python studio/server.py 8321
```

Open:

```text
http://127.0.0.1:8321/studio/index.html
```

`/` also works: it redirects (302) to `/studio/index.html`. The server binds **127.0.0.1 only**, serves the workspace root, and advertises and implements **HTTP Range** requests. Range support is mandatory: without it, `<video>` elements cannot seek frame-accurately, and the studio will appear to hang or show black frames.

Stop the server with `Ctrl+C`. If port 8321 is busy, pass another port:

```powershell
python studio/server.py 8322
```

The data, thumbnails and worst-frame composites are normally prebuilt and shipped with the workspace. If the UI shows **“Studio data missing”**, rebuild them (see [Rebuild workflow](#rebuild-workflow)). Do not open `index.html` directly from disk (`file://`): the JSON fetches and the video Range requests will fail.

### First checks

1. The top bar should read `9:16 · 30 fps · no audio`.
2. The shot list should show **111** shots; the inspector should show gate **v9** and `7.67 / 12.32`.
3. The timeline should show the MAE heat strip, with a white playhead and cut ticks.
4. Click a shot, press `Space`, then `5` for Diff. If the Diff pane is black, see [Troubleshooting](#troubleshooting).

---

## Modes

| # | Mode | What it shows | Notes |
|---|---|---|---|
| 1 | Reference | The source video only | Muted; for comparing the original action and framing |
| 2 | Final MP4 | The delivered `captain_traced.mp4` | Default mode; muted; the file has no audio track |
| 3 | Traced Plate | The nearest traced plate render (`r*.jpg`) | Optional in-browser vector render from the plate JSON |
| 4 | Split | Reference (left) and final (right) side by side | Both videos seek together; export is 2160×1920 |
| 5 | Diff | Amplified ×3 half-resolution difference | Current build plays a precomputed diff stream; the tag shows the official MAE |

### Reference and Final

Each is a normal muted `<video>` element. Seeking sets `currentTime` to `frame / 30`; stepping moves one frame at a time. Playback is driven by the visible video's clock, so the frame readout tracks the decoded video rather than a separate timer.

The delivered MP4 is **video-only**. Audio was removed by an ffmpeg stream-copy remux (the video bitstream was copied unchanged and the audio track dropped), so the `Audio` field in the inspector reads `removed`. New renders are video-only by default too: `traced/render_video.py --narration` defaults to empty. Both video elements are explicitly muted.

### Traced Plate

The plate pane shows the plate whose **depicted frame** is nearest to the current frame, within the current shot. The pane tag reports the plate id, its depicted frame and the signed delta (`Δ`) in frames. The inspector also shows:

- whether the plate is a `batch` anchor (12/50/88% of the shot) or a per-frame anchor;
- the plate's nominal time and JSON size;
- the plate's half-res MAE at its depicted frame (plate render vs reference frame);
- the current-frame offset to the chosen plate (`Δ`, in frames).

Playback in Plate mode is a 30 fps `requestAnimationFrame` slideshow through nearest plates, not video decoding. It is useful for seeing anchor density and posterization, not for judging final motion.

**Render vector** loads the nearest plate's JSON and repaints its polygons into a canvas at the plate's native 720×1280. The badge reports the polygon count. This is the same layer order as the renderer: base grid, posterized layers, then face layers. It is a convenience preview; the shipped video is still the reference for delivery quality.

### Split

Reference and final are shown side by side at 50% stage width each. During playback the final video is the clock; the reference is gently rate-corrected (0.93–1.07×) to stay aligned, with a hard re-seek if drift exceeds 0.45 s. While paused, both seek to the same `frame / 30`. Export combines both panes into one 2160×1920 PNG with `REFERENCE` and `TRACED FINAL` labels.

### Diff

Diff shows `|reference − final| × 3` at half resolution (540×960), which makes small posterization and edge differences visible without zooming. The pane tag reads `DIFF x3 · MAE <value>`; that value is the **official gate MAE** for the current frame from `frames.json`, updated as you scrub.

Current engine implementation: the diff is a **precomputed 540×960 / 30 fps H.264 stream** at `studio/data/diff.mp4`, generated by `studio/build_diff.py`. Playing a single synchronized video avoids the drift and CPU cost of compositing two live videos during playback. The stream is built from the same `videoplayback.mp4` and `captain_traced.mp4` pair; it is a visual aid, not a measurement source. If either input changes, rebuild the diff stream.

The official MAE is the number to cite. The amplified image is for locating and understanding error, not for scoring it.

---

## Keyboard shortcuts

| Action | Key | Notes |
|---|---|---|
| Play / pause | `Space` | At the last frame, play restarts from frame 0 |
| Step one frame | `←` / `→` | Pauses playback first |
| Previous / next shot | `Shift + ←` / `Shift + →` | Jumps to the shot's start frame |
| Modes | `1` `2` `3` `4` `5` | Reference, Final, Plate, Split, Diff |
| Jump ±1 second | `J` / `L` | ±30 frames, clamped to the episode |
| Export PNG | `E` | Exports the current mode/frame |
| Help | `H` or `?` | Opens the shortcut overlay |
| Close help | `Esc` | Also closes by clicking the backdrop |

Shortcuts are ignored while focus is in the filter input and whenever `Ctrl`, `Alt` or `Meta` is held.

### Export PNG

| Mode | Output size | Contents |
|---|---|---|
| Reference | 1080×1920 | Reference frame, cover-fitted |
| Final MP4 | 1080×1920 | Final frame, cover-fitted |
| Traced Plate | 1080×1920 | Nearest `r*.jpg`, or the vector canvas if active |
| Split | 2160×1920 | Reference and final side by side, labelled |
| Diff | 1080×1920 | The 540×960 diff stream upscaled 2× |

Files are named `captain_<mode>_f<frame>.png`, with the frame zero-padded to five digits (for example `captain_diff_f02139.png`).

---

## Deep links

The studio reads its initial state from the query string. This is useful for bug reports, review notes and reproducible screenshots.

| Parameter | Meaning | Example |
|---|---|---|
| `mode` | `ref`, `final`, `plate`, `split` or `diff` | `?mode=diff` |
| `t` | Time in seconds; converted with `round(t × 30)` | `?t=45` → frame 1350 |
| `frame` | Zero-based frame index, `0`–`5389` | `?frame=2139` |
| `shot` | One-based shot number, `1`–`111`; jumps to its start frame | `?shot=40` |
| `still` | `still=1` hides all chrome (top bar, panels, viewer bar, timeline) | `&still=1` |

Precedence is **`frame` > `t` > `shot`**; with none present, frame 0 is used. An invalid mode falls back to `final`. `t` and `frame` are clamped to the episode.

Examples:

```text
http://127.0.0.1:8321/studio/index.html?t=45&mode=diff
http://127.0.0.1:8321/studio/index.html?frame=187&mode=diff
http://127.0.0.1:8321/studio/index.html?shot=40
http://127.0.0.1:8321/studio/index.html?t=71.3&mode=diff&still=1
```

`?shot=40` is **one-based**, so it opens shot 40 (zero-based index 39, start frame 2041), not shot index 40. The UI labels the same shot `SHOT 040`; gate rows use zero-based `shot`, so the worst v9 frame 187 belongs to zero-based shot 3, which the UI labels shot 004.

After a seek, the address bar is updated with `t` and `mode` (220 ms debounce, `history.replaceState`, no extra history entries). In `still=1` mode URL updates are suppressed so the permalink stays stable. The inspector's **Copy still URL** button produces a chrome-free URL for the current frame and mode, suitable for docs or issue reports.

---

## Architecture and file map

### Data flow

```text
videoplayback.mp4 ───────────────┐
traced/captain_traced.mp4 ───────┤
traced/cuts.txt, cuts_frames.txt ├─> studio/build_data.py ─> data/episode.json
traced/anchors/a*.json, r*.jpg ──┤                            data/frames.json
traced/anchors/verify_all_v9.csv ┘                            data/anchors.json
                                                              thumbs/shot_XXX.jpg
                                                              worst/worst_XX.jpg

videoplayback.mp4 ───────────────┐
traced/captain_traced.mp4 ───────┴─> studio/build_diff.py ──> data/diff.mp4

studio/server.py ──serves──> workspace root (JSON, JPG, MP4) with HTTP Range
browser ──> index.html + studio.css + engine.js + timeline.js
```

### Runtime behaviour

- `engine.js` fetches the three data JSON files in parallel, indexes anchors by shot, binary-searches the current shot from the frame number, and keeps `cur` (zero-based frame), `shot`, `anchor` and `mode` in one state object.
- Only the videos required by the active mode are seeked. Plate mode seeks no video; Diff mode seeks only the diff stream.
- `timeline.js` builds the 111-row shot list in blocks of 12, applies the filter, and paints the MAE heat strip and scrubber. It redraws the playhead on every frame change and recomputes the heat base cache only on resize.
- `index.html` owns the DOM, panes, inspector, timeline bar and help overlay. Mode changes are body classes (`mode-ref`, `mode-final`, …); still mode is `body.still`.
- `server.py` must serve the page: it provides Range responses for the two large MP4s (and the diff stream), no-cache headers so rebuilt JSON is picked up, `/api/health`, and the `/` → studio redirect.

### File map

| Path | Role |
|---|---|
| `studio/index.html` | Single-page layout: top bar, shot list, stage panes, inspector, timeline, help |
| `studio/engine.js` | Data loading, state, frame/shot selection, video sync, plate/vector rendering, diff playback, export, URL and keyboard handling |
| `studio/timeline.js` | Shot list, filter, MAE heat strip, hover tooltip, scrubber |
| `studio/studio.css` | Theme, three-pane layout, mode visibility, still mode, responsive rules |
| `studio/server.py` | Stdlib threaded file server: Range, no-cache, `/` redirect, `/api/health`; binds 127.0.0.1 |
| `studio/build_data.py` | Main data build: shots, scenes, per-frame MAE index, anchors, thumbnails, worst composites, analytics |
| `studio/build_diff.py` | Renders the 540×960 amplified diff stream used by Diff mode |
| `studio/data/episode.json` | Episode metadata, 111 shots, 17 statistical scene runs, 24 worst frames, palette, analytics |
| `studio/data/frames.json` | `fps`, `frames` and the 5,390-element official MAE array |
| `studio/data/anchors.json` | 3,802 anchor records in the v9 build (time, depicted frame, kind, MAE, paths) |
| `studio/data/diff.mp4` | Precomputed 540×960 / 30 fps amplified difference, video-only; currently 288,268,557 bytes (~288 MB) |
| `studio/thumbs/shot_XXX.jpg` | Mid-shot reference thumbnails, 150×267, one per shot |
| `studio/worst/worst_XX.jpg` | Top-24 worst-frame composites: reference \| final \| diff ×3, 680×424 |
| `studio/analysis.html`, `studio/analysis.js` | Companion deep-analysis page, linked from the top bar; a separate component |
| `studio/QA_REPORT.md`, `studio/DATA_AUDIT.md`, `studio/ANALYSIS_DEEP.md` | Companion audit/report documents (exist; not read by the player) |
| `studio/CLEANUP_*.md` | Optional cleanup/provenance reports; not part of the runtime |

`studio/patch_scenes.py` and `studio/build_log.txt` are intentionally not part of the current tree. The scene-threshold patch was a one-off, is already reflected in `build_data.py` (`TH = 0.75`), and was removed during cleanup; `build_log.txt` was a regenerable UTF-16 console log. The `worst/ref_*.jpg` and `worst/traced_*.jpg` files are build intermediates and may also be cleaned; the composites are self-contained.

### Frame and time model

The studio uses **zero-based frame indices** everywhere in the UI and data:

- UI frame `f` → time `f / 30` seconds; frame `0` is t=0, frame `5389` is t=179.633 s.
- `traced/cuts.txt` contains 110 interior cut timestamps. The pipeline prepends `0.0` and appends `179.67`, giving 111 shots.
- `traced/cuts_frames.txt` contains 112 integer boundaries, first `0`, last `5390`. Shot `i` is `[cutf[i], cutf[i+1])`; shot lengths sum to 5,390.
- Anchor filenames use a **nominal** time: `a{shot:03d}_{12|50|88}.json` for percentage anchors, or `a{shot:03d}__t{ms}.json` for per-frame anchors (milliseconds, double underscore). The **depicted frame** is `round(t_nominal × 30)`, clamped to 0–5389.
- The renderer writes one-based frame files (`%05d.jpg`, so frame `f` is file `f+1`). `verify_all.py` compares decoded frame `f` of the MP4 with `frames_all/{f+1:05d}.jpg`.
- Deep links are the exception to the zero-based rule: `?frame=` is zero-based, but `?shot=` is one-based to match the UI labels.

This distinction matters at cuts: anchor selection and the gates use the depicted frame, not the nominal time.

---

## Data schema

The three JSON data files are static, written by `build_data.py`, and served with `Cache-Control: no-cache`. The player treats them as read-only.

### `data/episode.json`

Top-level keys: `meta`, `shots`, `scenes`, `worst`, `palette`, `analysis`.

**`meta`**

| Field | Current value / meaning |
|---|---|
| `title`, `creator`, `episode` | `Captain Instant`, `rinslystories`, `Roblox Shorts #1` |
| `source`, `final` | `/videoplayback.mp4`, `/traced/captain_traced.mp4` |
| `width`, `height` | 1080, 1920 (output) |
| `fps`, `duration`, `frames` | 30.0, 179.67, 5390 |
| `shots` | 111 |
| `audio` | `false` |
| `aspect` | `9:16` |
| `gate` | `{version, mean, median, p90, p99, max, over20, over15, over12}` — v9 values above |
| `anchors` | 3802 |
| `generated` | Build date marker (`2026-12-13`) |

**`shots[]`** — one object per shot, in timeline order:

| Field | Meaning |
|---|---|
| `i` | Zero-based shot index, 0–110 |
| `start`, `end` | Cut-to-cut times in seconds |
| `startFrame`, `endFrame` | Half-open frame range `[startFrame, endFrame)` |
| `frames`, `duration` | Frame count and seconds |
| `mae` | `{mean, median, p90, max, min}` over the shot's official per-frame MAE |
| `anchorCount`, `anchorMAE`, `anchorMax` | Plates in the shot and their plate-vs-reference MAE stats |
| `maxGap` | Largest frame gap without a plate, including shot lead/tail |
| `anchorsPerSec` | Distinct plate frames divided by shot duration |
| `vis` | `{brightness, contrast, saturation, colorfulness, edge, motion}` |
| `colors` | Four hex colours from a k-means palette of the mid-shot frame |
| `thumb` | Relative thumbnail path (`thumbs/shot_XXX.jpg`) |
| `scene` | Index into `scenes` |

`vis` notes: brightness is mean luma (0–255); contrast is luma standard deviation; **saturation is a percentage (0–100), not the raw HSV mean** (the build normalizes it); colorfulness follows the Hasler–Süsstrunk-style RG/YB statistic; edge is the percentage of Canny edge pixels; motion is mean absolute luma difference from the previous frame within the shot.

**`scenes[]`** — 17 entries:

| Field | Meaning |
|---|---|
| `i` | Run index, 0–16 |
| `shotStart`, `shotEnd` | Inclusive zero-based shot range |
| `start`, `end` | Time span |
| `shots` | Number of shots in the run |
| `meanMae` | Mean of the member shots' mean MAE |

These are **statistical colour-similarity runs**, not editorial scenes: adjacent mid-shot thumbnails are compared with a Bhattacharyya histogram distance, and a new run starts when the distance exceeds **0.75**. The build now uses 0.75 directly; an earlier one-off patch changed the threshold from 0.24 to 0.75 and was removed. The scene runs are drawn as blue ticks on the timeline; the “BLOCK NN” label in the inspector is only a 12-shot UI grouping, not a scene name.

**`worst[]`** — 24 entries, highest official MAE first:

| Field | Meaning |
|---|---|
| `rank` | 1–24 |
| `frame`, `t`, `shot` | Zero-based frame, seconds, zero-based shot |
| `mae` | Official half-res MAE |
| `image` | Relative path `worst/worst_XX.jpg` |

The top five are frames `187` (12.32), `2330` (12.28), `2331` (12.28), `655` (12.26) and `656` (12.26) — the only five frames > 12 in v9. Frame 187 is the single worst frame; open it with `?frame=187&mode=diff`.

**`palette[]`** — eight `{hex, share}` entries, the overall thumbnail palette. **`analysis`** contains:

- `maeHistogram`: bins `0-6`, `6-7`, `7-8`, `8-10`, `10-12`, `12-15`, `15-20`, `20+`;
- `durationHistogram`: shot-duration bins;
- `correlations`: Pearson `r` of shot mean MAE against edge density, motion, brightness, contrast, saturation, colorfulness, duration, anchors/sec and max gap (sorted by absolute `r`);
- `duration`: mean, median, min, max and total shot length.

### `data/frames.json`

```json
{"fps": 30.0, "frames": 5390, "mae": [6.18, 9.58, ...]}
```

`mae[f]` is the official half-res MAE for zero-based frame `f`, rounded to two decimals. The array has exactly 5,390 values. This is the number shown in the big inspector readout, the shot chart and the timeline tooltip.

### `data/anchors.json`

An array of 3,802 records:

| Field | Meaning |
|---|---|
| `id` | Anchor stem, e.g. `a110__t179633` or `a000_50` |
| `shot` | Zero-based shot index |
| `t` | Nominal time in seconds, rounded to 3 decimals |
| `frame` | Depicted frame `round(t × 30)`, clamped |
| `kind` | `batch` (12/50/88%) or `frame` (per-frame) |
| `pct` | `12`, `50`, `88` for batch; `null` for frame anchors |
| `mae` | Plate render vs reference at `frame`, half-res, two decimals; `null` only if the render is missing |
| `jsonKB` | Plate JSON size in KB |
| `r`, `json` | Browser paths under `/traced/anchors/` |
| `nearestGap` | Frame distance to the nearest other distinct plate frame in the shot |

Composition in the v9 studio data: 333 batch plates (111 shots × 12/50/88) and 3,469 per-frame plates, covering 3,604 distinct depicted frames; the remaining 1,786 frames are served by nearest-anchor selection in the final render and in the inspector. Of the per-frame plates, 165 are the exact-frame additions from `traced/densify_gate.py` for the (historical, labelled) v5 frames with MAE > 12 (3 of those 168 already had an exact anchor; traced plate MAE mean 6.58), and 4 are the v9 exact-frame plates for f159/1258/1662/3450 — 3,633 original pairs + 165 densify pairs + 4 v9 exact pairs = 3,802, now reflected in `anchors.json`/`episode.json`. (19 anchors were K128-retraced as replacements — not additions — with 3 K128 regressions reverted: `a003__t6233` and the `a013` pair.)

### Plate JSON

Each `traced/anchors/a*.json` is a flat vector plate:

```json
{
  "w": 720,
  "h": 1280,
  "layers": [
    {"c": "#rrggbb", "p": [[[x, y], [x, y], ...], ...]}
  ]
}
```

Layer order is z-order: base grid first, then posterized layers largest-area first, then optional face layers. Coordinates are in the plate's source space (currently 720×1280). `render_video.py` scales each plate by `OW / w` and `OH / h` at draw time, so the 720×1280 plates become 1080×1920 with a uniform 1.5× factor. The browser vector preview paints the same layers in the same order at native plate size.

---

## Rebuild workflow

### Inputs

| Input | Used for |
|---|---|
| `traced/cuts.txt`, `traced/cuts_frames.txt` | Shot timelines; the build asserts 112 frame boundaries for 111 shots |
| `traced/anchors/verify_all_v9.csv` | Official v9 per-frame MAE (5,390 rows); `verify_all_v5.csv`–`verify_all_v8.csv` retained as labelled history |
| `traced/anchors/a*.json`, `r*.jpg` | Plate index, sizes and plate MAE |
| `videoplayback.mp4` | Shot statistics, thumbnails, palettes, plate MAE reference |
| `traced/captain_traced.mp4` | Worst-frame comparison composites |

### Rebuild the data

```powershell
$env:GATE_CSV='verify_all_v9.csv'; python studio/build_data.py ; python studio/build_diff.py
```

(The `GATE_CSV` env form works regardless of the code default, which is being switched from the historical `verify_all_v5.csv` to v9 at freeze.)

Typical cost is **3–5 minutes** (a full 5,390-frame reference pass, 24 final-frame reads and one read per on-disk plate — 3,802 plates in the v9 build). It prints progress for the reference pass, shot stats, scene percentile sweep, worst composites and output sizes.

What it does, in order:

1. Loads cuts and asserts `len(cuts_frames) == nshots + 1`.
2. Indexes every `a{shot}_{suffix}.json` by filename, resolves batch/per-frame nominal times, computes depicted frames, and records JSON size and render path. (It does not parse plate contents; see the zero-byte note below.)
3. Reads the gate CSV (the code default is being switched from the historical `verify_all_v5.csv` filename to v9 at freeze — set `GATE_CSV=verify_all_v9.csv` to rebuild the official v9 data regardless) and builds the 5,390-entry per-frame MAE lookup.
4. Makes **one pass over the reference video**: per-shot luma/contrast/saturation/colorfulness/edge/motion, mid-shot thumbnails, four-colour shot palettes, references for the 24 worst frames, and a live plate-vs-reference MAE for every plate at its depicted frame.
5. Groups adjacent thumbnails into colour-similarity runs at **TH = 0.75** (currently 17 runs) and normalizes saturation to percent.
6. Computes MAE and duration histograms, shot-duration statistics and correlations; builds the eight-colour overall palette.
7. Reads the 24 worst frames from the final MP4, composites `reference | final | diff ×3` at 680×424, and writes `worst/worst_XX.jpg`.
8. Writes the three JSON files compactly and prints their sizes.

It does **not** re-encode video, retrace plates or build the diff stream. If only the final MP4 changed, the gate CSV must be regenerated first; if anchors changed, this build picks up the new set automatically, but the official MAE array remains whatever the CSV says until a new exhaustive verification is run.

Quick validation:

```powershell
python -c "import json; ep=json.load(open('studio/data/episode.json')); print(ep['meta']['shots'], ep['meta']['anchors'], len(ep['scenes']), len(ep['worst']), ep['meta']['gate'])"
```

Expected: `111 3802 17 24 {'version': 'v9', 'mean': 7.67, 'median': 7.57, 'p90': 10.8, 'p99': 11.85, 'max': 12.32, 'over20': 0, 'over15': 0, 'over12': 5}`.

### Rebuild the diff stream (current Diff mode)

```powershell
python studio/build_diff.py
```

This decodes 5,390 frames from `videoplayback.mp4` and `captain_traced.mp4`, resizes each pair to 540×960, computes `|a − b| × 3`, and pipes raw BGR frames to ffmpeg (libx264, CRF 20, yuv420p, faststart, no audio). The finished stream is ~288 MB. It writes `studio/data/diff.mp4` directly, so an interrupted run leaves an unplayable partial file; simply rerun it. It is not part of `build_data.py` and is not required for Reference, Final, Plate or Split modes.

### Rebuild notes

- `build_data.py` is **Captain-specific**: 30 fps, 5,390 frames, 179.67 s, 1080×1920 output and fixed paths. The official gate record is `traced/anchors/verify_all_v9.csv` (v5–v8 retained as labelled history/backup); the code default is being switched from `verify_all_v5.csv` to v9 at freeze, so set `GATE_CSV=verify_all_v9.csv` for a v9 rebuild regardless (the gate version label is derived from the filename). For another episode, follow the parameterization checklist in `traced/README_PIPELINE.md` first.
- Plates for the weak frames come from `traced/densify_gate.py` (which now also honours the `GATE_CSV` env), which traced exact-frame anchors for the labelled-history v5 frames above MAE 12 (165 new plates, plate MAE mean 6.58; 3,633 original + 165 densify + 4 v9 exact = 3,802 in the v9 JSON). Run it before a data rebuild when promoting a new gate.
- `cv2.setRNGSeed(1234)` makes the palette k-means reproducible, but OpenCV version changes and video decoding are not bit-identical across machines.
- Do not run the build while a render or retrace is writing anchors; the anchor set and CSV could be captured mid-update.
- A killed trace can leave a zero-byte or truncated plate JSON. `build_data.py` indexes anchor JSON by filename and does not validate its contents, so the bad plate still appears in the studio but fails vector preview and would fail a render. After any killed run, validate plates with `json.load` and check for `w`, `h` and `layers`; delete corrupt plates before rebuilding.
- If you redirect Python output with Windows PowerShell 5.1 `>`, the file is UTF-16LE with a BOM. Prefer `Tee-Object` or `Out-File -Encoding utf8`; read old logs with `encoding='utf-16'`.
- The scene threshold is now a build-time constant, so no separate patching step is needed. `patch_scenes.py` has been removed.

---

## Verification workflow

### The official gate

`traced/anchors/verify_all_v9.csv` is the source of truth (official v9; v5–v8 retained as labelled history/backup). It has 5,390 data rows and the columns `frame,t,shot,mae_half`:

| Metric | v9 value |
|---|---|
| Frames | 5,390 |
| Mean | **7.67** (7.6729 unrounded) |
| Median | **7.57** |
| p90 | **10.80** |
| p99 | **11.85** |
| Max | **12.32** (frame 187, t=6.233, shot 3 zero-based; UI shot 004) |
| Frames > 20 | **0** |
| Frames > 15 | **0** |
| Frames > 12 | **5** (99.9% ≤ 12) |

Traced progression (half-res 360×640 gate vs `frames_all`): v5 mean 7.8560 / max 15.53 / 168 > 12 → v6 7.6829 / 14.86 / 19 → v7 7.6766 / 14.83 / 10 (K128 ×19) → v8 7.6755 / 13.66 / 9 (reverted 3 K128 regressions: `a003__t6233`, `a013` pair) → v9 mean 7.6729, median 7.57, p90 10.80, p99 11.85, max 12.32 (frame 187), 5 > 12, 0 > 15/20. The remaining 5 are the exact-frame quantization floor.

Reproduce the summary directly from the CSV:

```powershell
python -c "import csv,numpy as np; a=np.array([float(r['mae_half']) for r in csv.DictReader(open('traced/anchors/verify_all_v9.csv'))]); print(len(a), round(a.mean(),2), round(float(np.median(a)),2), round(float(np.percentile(a,90)),2), round(float(np.percentile(a,99)),2), round(float(a.max()),2), int((a>20).sum()), int((a>15).sum()), int((a>12).sum()))"
```

Expected: `5390 7.67 7.57 10.8 11.85 12.32 0 0 5`.

### Re-running the exhaustive gate

```powershell
python traced/verify_all.py traced/captain_traced.mp4 traced/anchors/verify_all_v9.csv
```

`verify_all.py` decodes every frame of the MP4, resizes both decoded frame and source frame to 360×640, computes mean absolute error over all channels, and writes `frame,t,shot,mae_half`. It reads the source frame dump at `traced/frames_all/{f+1:05d}.jpg` and derives shots from `cuts.txt`.

Important caveat: **`traced/frames_all/` exists and is the gate's source frame dump** — 5,390 JPGs (`00001.jpg`…`05390.jpg`, file *n* depicts frame *n−1*) extracted by `traced/extract_frames.py` from `originals/captain_instant_original.mp4`, the 720×1280 source master. It is **not** `videoplayback.mp4` (the 1080×1920 file the UI shows as Reference). Verify the count before running `verify_all.py`; a partial dump silently skips rows (`verify_all.py` only writes rows whose source frame exists). Do not substitute `videoplayback.mp4` without re-baselining the numbers; it is a different encode and the half-res MAE will shift slightly. The v9 numbers above are verified against this dump (recomputed from `verify_all_v9.csv`); for labelled history, the official v5 CSV against the same dump gives mean 7.8560, max 15.53, 168 frames > 12, so the v5→v9 gain is like-for-like.

### Reviewing in the studio

1. Start with the heat strip (green → amber → red, with the 8 and 12 thresholds in the legend). The tooltip gives time, frame and official MAE; red chart dots mark frames at or above 12, and shot badges use the same thresholds.
2. Use the shot list filter (shot number, time, block, or mean MAE) to jump to weak shots. The inspector's shot chart marks frames ≥12 with red dots.
3. Open the 24 `worst/worst_XX.jpg` composites for side-by-side reference/final/diff context, or use deep links such as `?frame=187&mode=diff`.
4. Check plates with mode 3 and the inspector's plate card. `Δ 0f` means the current frame has an exact plate; larger deltas show where nearest-anchor selection is doing the work.
5. Use Split mode for motion and cut-boundary checks; use Diff mode to see whether residual error is edge/posterization (structured) or a timing/wrong-shot error (large area).
6. Use `E` to export a PNG for notes. The exported image is a review artifact; the official number still comes from the CSV.

### Acceptance and error budget

For this delivery, the hard condition is **no frame above 20** at half resolution: official v9 has 0 > 20, 0 > 15, and max 12.32. The Captain-quality reference bar was mean < ~10 with max < 20; v9 is well inside that. The remaining 5 frames above 12 (99.9% ≤ 12) are the exact-frame quantization floor, not a gate failure.

- Trace quantization dominates the worst frames: roughly **13–16 MAE at full resolution** from posterization/contour approximation.
- Encode and scale contribute roughly **2–4**.
- Further gains are structural. `traced/densify_gate.py` traced exact-frame plates for the labelled-history v5 frames above 12 (165 new plates, plate MAE mean 6.58), which underpins v6 (labelled history). A K128 HQ-retrace of the 19 remaining > 12 v6 anchors was done (19 retraced, plate MAE mean 8.32; worst anchor `a045__t77700` 12.93 → 10.70 on test, 10.95 in batch), leading to v7 (labelled history: mean 7.6766, max 14.83, 10 > 12); v8 then reverted 3 K128 regressions (`a003__t6233`, `a013` pair; mean 7.6755, max 13.66, 9 > 12), and v9 added 4 exact-frame plates (f159/1258/1662/3450) to reach mean 7.6729, max 12.32 (frame 187), 5 > 12 — the exact-frame quantization floor. Pixel-exact (0 MAE) would require storing raster frames, which defeats the reusable plate method; separately, the lossless raster master/QC file `traced/captain_lossless_raster.mp4` (3,247,393,277 B, `frames_all` 720 master → 1080×1920, libx264 qp0 yuv444p; High444, not browser-safe — master/QC only, not a studio/browser deliverable) is complete: vs the gate master mean 0.53 / median 0.48 / p99 1.40 / max 1.65, 0 > 12; vs `videoplayback.mp4` at full resolution mean 5.02 / median 4.759 / p90 7.23 / p99 10.623 / max 11.605, 0 > 12. Report the two raster comparisons separately; do not conflate them.
- Older `sim`/`sim2` numbers were measured on pre-encode renders; the exhaustive `verify_all` (official v9) measures the encoded MP4, so do not add an encode delta to these values.
- Half-res MAE is intentionally optimistic vs full-res inspection. Compare runs at the same resolution and aspect only.

---

## Design notes

- **No build step for the UI.** The browser loads plain HTML, CSS and two IIFEs. There is no framework, bundler, package manager, external font, CDN, analytics or network call. The page works entirely from the local server.
- **Precompute, then inspect.** All statistics, thumbnails, plate metadata and worst composites are built once by Python. The browser only fetches, draws and seeks; it does not run computer vision.
- **Official and visual metrics are separated.** `frames.json` carries the gate; the big number, chart and tooltip use it. The amplified diff is a visual explanation and is deliberately not presented as a second score.
- **One state, deep-linkable.** Frame, shot, mode, anchor and play state live in `engine.js`; the URL mirrors frame time and mode, and still mode strips the chrome for publication-quality captures.
- **Consistent thresholds.** 8 and 12 mean the same thing in the inspector tiers, shot chart, heat strip and legend.
- **Range-first media.** The two large videos are never copied or transcoded for viewing; HTTP Range seeking keeps startup light. The diff stream is precomputed precisely so Diff can be a normal seekable video.
- **Small deterministic build.** The data build is single-process, seeded where it uses k-means, and writes compact JSON. It is intentionally separate from the render/retrace pipeline so reviewing cannot mutate the deliverable.
- **Statistical scenes, not editorial ones.** The 17 runs are a colour-similarity convenience for navigation; the left rail's 12-shot blocks are a separate UI grouping. Neither is a claim about the episode's actual scene structure.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| “Studio data missing” overlay | `studio/data/*.json` absent or unreadable | `python studio/build_data.py`, then reload |
| Video is black / will not seek | Page opened via `file://`, or server without Range | Use `python studio/server.py 8321` and the `http://127.0.0.1:...` URL |
| Diff pane is black | `data/diff.mp4` missing, partial, or still being written | `python studio/build_diff.py`; wait for it to finish, then reload |
| Analysis link 404s | Companion analysis files are absent or being rebuilt | Restore `analysis.html` / `analysis.js`; the player does not need them |
| Final MP4 fails to load | Wrong working directory, missing `traced/captain_traced.mp4`, or port conflict | Start the server from the repo root; check the path with `Get-Item` |
| Data looks stale after a re-render | `frames.json`/`episode.json` not rebuilt, or browser cached | Re-run `build_data.py`; the server sends no-cache, but a hard reload is safe |
| `Address already in use` | Another process owns the port | `python studio/server.py 8322` and open that port |
| Thumbnails or worst images 404 | `studio/thumbs/` or `studio/worst/` cleaned without a data rebuild | `python studio/build_data.py` |
| Empty duration / immediate video error | Proxy or server stripped `Range` / `Content-Length` | Use the bundled server directly; do not put a buffering proxy in front |
| Slow first load | ~445 MB final (v9) + 72 MB reference + diff stream on disk | Expected on first seek; subsequent seeks use ranges |

---

## Known limitations

1. **Browser frame accuracy is approximate.** HTML video seeks to a decodable position and `currentTime` is converted with `round(t × 30)`. Hardware decoders can land one frame off around cuts or high-motion GOPs. Use `←`/`→` to confirm a frame; the official gate is unaffected because it decodes sequentially.
2. **The reference shown is not the gate's source frame dump.** The player serves `videoplayback.mp4` (1080×1920); the gate compares the final MP4 against `traced/frames_all/` — extracted from `originals/captain_instant_original.mp4` (720×1280 source master) — measured at 360×640. Different encodes, scaling and browser colour handling mean the visual diff and any client-side impression can differ slightly from `mae_half`. Cite the CSV, not the pane.
3. **Diff is a precomputed stream in the current build.** It must be rebuilt when either input video changes. `build_diff.py` writes the destination directly, so a killed run leaves a partial MP4 with no moov atom; delete/rerun. There is no automatic fallback to a live two-video diff.
4. **Diff is amplified and half-res.** ×3 makes faint errors visible but also amplifies compression noise. It is not a calibrated error map and cannot replace the gate.
5. **Plate mode is nearest-plate, not interpolation.** In the v9 data, 3,802 plates (3,633 original + 165 densify exact-frame + 4 v9 exact) cover 3,604 distinct depicted frames; 1,786 frames have no exact plate and show a neighbour, with `Δ` displayed. Large `maxGap` values in the inspector are the honest measure of that.
6. **Data rebuild depends on the gate CSV.** The studio can rebuild without re-verifying, but it will faithfully display whatever CSV `build_data.py` reads (the code default is being switched from the historical `verify_all_v5.csv` filename to v9 at freeze; set `GATE_CSV=verify_all_v9.csv` for the official v9 build regardless). Re-running the gate needs the complete 5,390-file `traced/frames_all/` dump, which exists in this workspace.
7. **Companion artifacts are independent.** `analysis.html` / `analysis.js` and the audit documents `QA_REPORT.md`, `DATA_AUDIT.md` and `ANALYSIS_DEEP.md` are separate deliverables; the player is designed to run without them.
8. **The server is a development server.** It binds loopback only, has no authentication or TLS, serves the whole workspace root, and supports a single byte range (`bytes=start-end` or `bytes=start-`) with no multipart ranges. Do not expose it on a network interface.
9. **The studio is Captain/9:16-specific.** The final is 9:16 with no audio; the 3:4 1080×1440 `test_ep` artifacts were deleted. The Python renderer is parameterized, but `build_data.py` and the UI literals assume this episode's 30 fps, 5,390 frames and 179.67 s.
10. **No editing, annotations, clip export or persistence.** Export is a single PNG per action. Review notes belong in the URL (`?frame=…&mode=…&still=1`) or in external documents.
11. **Large media cost.** The final (v9) is ~445 MB, the reference ~72 MB and the diff stream is ~288 MB. Initial metadata/seek latency and disk usage are expected; there is no proxy or mobile-optimized transcode. The lossless raster master (`traced/captain_lossless_raster.mp4`, ~3.25 GB, High444) is master/QC only and is not browser-safe.
12. **Scene runs are statistical.** The 17 runs and the 12-shot “BLOCK” groups are navigation aids, not editorial scene detection.

---

## Related documents

- `traced/README_PIPELINE.md` — the traced-vector pipeline, parameterization, gates and Captain quality record. The appended studio section records the final media cleanup and official v9 numbers (v5–v8 as labelled history).
- `studio/analysis.html` — companion deep-analysis page (separate component).
- `studio/QA_REPORT.md`, `studio/DATA_AUDIT.md`, `studio/ANALYSIS_DEEP.md` — companion audit reports.
- `studio/CLEANUP_*.md` — cleanup/provenance reports, when present.
