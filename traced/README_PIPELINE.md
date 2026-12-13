# Traced-Vector Pipeline — Reusable Recipe (RobloxShorts `traced/`)

How to (re)produce an episode at Captain Instant quality, and how to make a
brand-new episode with the same machinery. This replicates the traced-vector
method proven in `C:\Users\User\Documents\OpenCode\PohonCerita\README.md`
("Recipe F" + base-grid underlay + iterative densification), adapted from a
1920x1080 web engine to a 720x1280@30 source video rendered out at 1080x1920.

Status at time of writing: Captain Instant anchors + gates are complete (see
Section 5 for verified numbers). `traced/out_frames/` exists because a render
was in progress; its contents were deliberately not inspected for this doc.

---

## 1. What the method is

### 1.1 Posterized contour plates + base grid

Each anchor frame is converted once into a flat vector plate (JSON), then the
renderer replays plates by nearest-anchor selection. No interpolation, no
morphing, no optical flow anywhere in the RobloxShorts code.

Trace one frame (`trace_one.py` / `batch_trace.py:trace_one()`):

1. Optional downscale to a *work* size (`--workscale`, batch uses 0.5), then a
   bilateral filter (`cv2.bilateralFilter(work, 5, 40, 5)`) to flatten texture
   while keeping edges.
2. **Base grid underlay** (`base_grid()`): the frame is tiled with `cell`-px
   squares, each filled with the median colour of its patch. This is painted
   first, underneath everything. It exists because the posterized polygons
   only cover ~85% of the frame (small contours are dropped by min-area), and
   without an underlay the previous anchor shows through the gaps. In the
   source project this single change took canvas worst shots from
   35.2/31.3/30.4/27.4 down to 16.2/17.9/18.0/11.9 MAE.
3. **Posterized contour layers** (`quantize_layers()`): k-means (K clusters,
   `cv2.KMEANS_PP_CENTERS`, 30 iter, eps 0.8, 3 attempts) over pixels ->
   one layer per cluster with the cluster centre as flat fill colour.
   Per cluster: `findContours(RETR_CCOMP)`, drop contours below `minarea`,
   simplify with `approxPolyDP(eps)`, drop polygons with <3 points.
   Layers are sorted by total contour area, largest first.
4. **Face pass (HQ recipe only)**: YuNet face detection; each face crop
   (padded 14% + 6px, min 24px) is re-bilateral-filtered and re-quantized at
   `faceK` clusters, appended on top of everything. Batch mode skips faces.
5. Output plate: `{'w': W, 'h': H, 'layers': [{'c': '#rrggbb', 'p': [[[x,y],...], ...]}, ...]}`
   in order grid -> posterized (large to small) -> faces. Painting is plain
   sequential `cv2.fillPoly`, so layer order = z-order. Coordinates are
   scaled back to full input size (`cs = 1/workscale`).

### 1.2 Two parameter sets (fast batch vs HQ Recipe F)

| Parameter | Fast batch (`batch_trace.py`, all `densify*.py`) | HQ (`trace_one.py` defaults, = PohonCerita Recipe F) |
|---|---|---|
| K (global clusters) | 32 | 48 |
| workscale | 0.5 (work at half res, coords x2) | 1.0 |
| eps (approxPolyDP) | 1.2 x workscale | 1.2 |
| minarea | 14 x workscale^2 | 14 |
| cell (base grid) | 48 (24 at work res) | 48 (PohonCerita original: 64) |
| face pass | off | on, faceK=16, YuNet score 0.6 / nms 0.3 |

Fast batch is what Captain Instant was built with: ~7 parallel workers trace
an anchor in well under a second. HQ is for re-tracing stubborn frames and
for new-episode keyframes where you can afford it. Note `trace_one.py` as
written only writes a preview JPEG + stdout MAE — it **discards the JSON**.
The JSON-writing tracers are `batch_trace.trace_one()` and
`densify.trace_job()`; reuse those functions (or add a `json.dump` to
`trace_one.py`) when you need plates, not previews.

All MAE numbers in this pipeline are measured at **half resolution,
360x640**, both images resized to that size, mean absolute error per channel.
That makes gates comparable across runs but optimistic vs full-res checking.

### 1.3 Nearest-anchor selection

- Time is divided into **shots** by `cuts.txt` (Section 3.1). An output frame
  belongs to shot `i` iff `cuts[i] <= t < cuts[i+1]`.
- Within that shot, the renderer/simulator picks the anchor whose *depicted*
  time is nearest to `t` (Section 6.2 for depicted vs nominal). Anchors from
  other shots are never candidates — except one fallback in `render_video.py`
  (nearest anchor overall when a shot has no anchors at all; see pitfalls).
- Animation quality is therefore a pure function of anchor spacing vs motion
  speed in the shot. Fast motion needs dense anchors; that is what the
  densify rounds buy. There is no camera-move compensation in the Python
  renderer (the PohonCerita web engine had relative camera zoom; this one
  does not — polygons are scaled by one uniform factor, Section 4.3).

## 2. File map (`traced/`)

| File | Role | Writes |
|---|---|---|
| `cuts.txt` | Shot cut times, sec, one per line, ascending (110 values for Captain) | — (input) |
| `trace_one.py` | Single-frame HQ tracer, diagnostic. Args: `FRAME.jpg OUT.jpg [--K 48] [--eps 1.2] [--minarea 14] [--faceK 16] [--cell 48] [--noface] [--workscale 1.0]` | preview JPEG only, prints MAE_half/MAE_full |
| `batch_trace.py` | Initial per-shot anchors at 12/50/88% of each shot. `Pool(7)` | `anchors/a{shot:03d}_{12\|50\|88}.json` + `r{shot:03d}_{pct}.jpg` renders, `anchors/mae.csv` |
| `measure_sim.py` | Round-1 gate: nearest *render* vs source, every 0.5s, **nominal** anchor times | `anchors/sim.csv` |
| `densify.py` | Round-1 densify: shots with worst sim sample >20 get 4fps (0.25s) grids; severity tiers 8fps (0.125s) if worst >40, 15fps (1/15s) if >60 (current code) | `anchors/a{shot:03d}__t{ms}.json` + `r*.jpg`, `anchors/densify_mae.csv` |
| `densify2.py` | Round-2 densify: +-0.6s windows around sim samples >20 (excluding samples <0.15s from a cut), 15fps (every 2nd frame), every frame if any sample in window >40 | same naming, `anchors/densify2_mae.csv` |
| `measure_sim2.py` | Frame-exact gate: every 15th output frame, **depicted** anchor times, source = `frames_all/{f+1:05d}.jpg` | `anchors/sim2.csv` |
| `densify3.py` | Round-3 densify: per-frame anchors for *depicted* frames missing inside +-0.6s windows around sim2 samples >20 (reads `sim2.csv`) | same naming, `anchors/densify3_mae.csv` |
| `render_video.py` | Final render: nearest anchor JSON per output frame, polygons drawn directly at 1080x1920, `Pool(7)` -> ffmpeg libx264 crf16 yuv420p + narration mux (aac, `-shortest`) if narration file exists | `out_frames/%05d.jpg`, `captain_traced.mp4` |

Shared inputs: `frames_all/%05d.jpg` (1-indexed frame dump of the source,
Section 3.1) and `anchors/` (all plates + renders + CSVs above).

## 3. Recipe A — recreate an episode from a reference video

Captain Instant parameters throughout: source 720x1280@30, duration 179.67s,
5390 frames, 111 shots. Every script rebuilds the shot list as
`cuts = [0.0] + cuts.txt + [179.67]` and clamps frame indices to 1..5390.

### 3.1 Cut detection + frame dump (pipeline contract)

1. Detect scene cuts; write `cuts.txt`, one ascending timestamp (seconds)
   per line. Captain's first lines: `1.433, 3.667, 5.033, 6.667, 7.200, ...`
   110 cuts -> 111 shots including the implicit `[0, first)` and
   `[last, 179.67]` shots.
2. Dump **every** frame at native fps as `frames_all/%05d.jpg`, 1-indexed
   (file `00001.jpg` depicts t=0; file *n* depicts t=(n-1)/30). The exact
   extraction command is not encoded in the traced scripts — reproduce it
   with ffmpeg image2 at 30fps with no frame dropping/duplication
   (`-fps_mode passthrough` on modern ffmpeg, `-vsync 0` on older), then
   verify: file count == 5390 == round(duration x fps), and spot-check that
   file *n* really is the frame at t=(n-1)/fps. A dump that is off by one
   frame poisons every later step (Section 6.2).

### 3.2 Anchor trace at 12/50/88%

```
python traced/batch_trace.py
```

For each shot `[a,b)`, trace at t = a + 0.12/0.50/0.88 x (b-a), source frame
`round(t*30)+1` clamped to [1, 5390]. Fast params (K=32, workscale 0.5,
cell 48, no faces), `Pool(7)`. Outputs `a{shot:03d}_{12|50|88}.json` plates,
matching `r*.jpg` flat renders for eyeballing, and `mae.csv`. Captain result:
333 anchors, mean MAE 6.62, max 13.27, 0 over 20 — i.e. at exact anchor
frames the posterization floor is ~6.6; everything above that in later gates
is temporal error between anchors.

### 3.3 Round-1 sim gate

```
python traced/measure_sim.py
```

Every 0.5s from t=0.25: nearest anchor render (same shot, nominal times)
vs source frame, half-res MAE -> `sim.csv`. Cost: one number per sample plus
the worst-12 list printed. Captain's `sim.csv` (the file the densify rounds
were built from): n=359, mean 11.24, max 97.01, 23 samples >20. The >20
samples, not the mean, drive all densification.

### 3.4 Densify round 1 — 4fps/8fps(/15fps) grids on bad shots

```
python traced/densify.py
```

Reads `sim.csv`, takes the worst sample per shot, and for every shot with
worst >20 traces a regular time grid across the whole shot (starting
a+0.04, stopping before b-0.03): 0.25s step (4fps) normally, 0.125s (8fps)
if worst >40, 1/15s if >60 in the current code. New plates are named
`a{shot:03d}__t{ms}.json` (ms = nominal time x1000). Existing files are
skipped, so re-running after editing the tiers only traces what is missing —
but see Section 6.3 before trusting that skip.

### 3.5 Re-measure, then densify round 2 — 15fps/per-frame windows

Re-run `measure_sim.py` (it overwrites `sim.csv`; keep a copy if you want an
audit trail), then:

```
python traced/densify2.py
```

Round 2 works on *windows*, not whole shots: for each `sim.csv` sample >20
that is at least 0.15s away from any cut, trace every 2nd frame (15fps) in
[a-0.6s, a+0.6s] clamped inside the shot; every frame (30fps) if any sample
in the merged window exceeds 40. Overlapping windows merge. The 0.15s
cut-exclusion is deliberate: samples hugging a cut are usually boundary
artefacts (Section 6.5), checked separately in the frame-exact gate.

### 3.6 Frame-exact sim gate

```
python traced/measure_sim2.py
```

Every 15th output frame f (f=7, 22, 37, ... <5390), t=f/30: nearest anchor
in the same shot by **depicted** time vs `frames_all/{f+1:05d}.jpg`,
half-res MAE -> `sim2.csv`. This is the gate that matches what the renderer
actually does, frame for frame.

**Gate targets.** The only hard, code-enforced gate is *every sample <= 20*
(over20 = 0, i.e. max < 20): >20 is exactly the trigger condition in all
three densify scripts. There is no coded mean target; as a quality reference
Captain finished at mean 8.93 / max 19.35 / 0 of 359 over 20 (Section 5) —
treat "mean < ~10 with max < 20" as the Captain-quality bar. Note both sim
gates measure pre-encode renders; crf16 encoding adds a small delta
(+0.29 mean / +0.43 max measured in the source project), so a max of 19.35
can decode slightly over 20. If 20 is a hard delivery ceiling, re-measure
the final MP4 and densify the frames that tip over.

### 3.7 Densify round 3 — per-frame fill of depicted gaps

```
python traced/densify3.py
python traced/measure_sim2.py   # re-run: sim2.csv is now the final gate record
```

Round 3 reads `sim2.csv`: for each sample >20, take the +-0.6s window
clamped inside the shot and trace every *depicted* frame not already covered
by an existing anchor (existing coverage is computed by converting every
`a{shot}_*.json` suffix back to a depicted frame number). Then re-run
`measure_sim2.py`. Loop 3.6-3.7 until over20 = 0 or gains flatten; remaining
error at that point is the posterization ceiling on dense texture, not
timing. Captain totals: 2073 plates (333 initial + 1740 densified).

### 3.8 Render 1080x1920 + narration mux

```
python traced/render_video.py
```

For each of 5390 output frames: same-shot nearest anchor by depicted time,
polygons drawn **directly at 1080x1920** (coordinates scaled by
SX = 1080/720 = 1.5; vector plates upscale cleanly, no bitmap resampling),
written as `out_frames/%05d.jpg` (1-indexed) via `Pool(7)` with a small
per-worker canvas cache (max 4). Then ffmpeg (imageio-ffmpeg binary):
image sequence @30fps -> libx264, yuv420p, crf16 -> `captain_traced_video.mp4`;
if the narration WAV exists it is muxed (`-c:v copy -c:a aac -shortest`) to
`captain_traced.mp4`, otherwise the video is renamed. A shot with no anchors
falls back to the nearest anchor overall (Section 6.5) — after the gates
pass this should never trigger; it exists so a broken shot cannot crash a
3-hour render, not as a feature.

## 4. Recipe B — a NEW episode from authored keyframes

Proven in the source project (keyframe art -> traced plates -> engine
measured 6.44/10.41 MAE vs the keyframes). The quality ceiling of a new episode is the
quality of the supplied keyframe art; the pipeline adds only posterization
loss (roughly 6-13 MAE depending on params).

### 4.1 Author keyframe art at target resolution

Compose each keyframe as a finished still (background, characters, lighting)
at the output aspect (Section 7). Decide the shot timeline up front: shot
boundaries, each shot's duration, and which keyframes exist per shot. Static
shots need one keyframe; shots with camera moves or action need several
(Section 4.4).

### 4.2 Trace keyframes into plates

Use `batch_trace.trace_one()` / `densify.trace_job()` (they write JSON), or
add JSON output to `trace_one.py`. Prefer HQ params for authored art
(K=48, workscale 1.0, faceK=16 with faces on) unless throughput matters;
fast params (K=32, workscale 0.5, no faces) are fine for a first pass and are
what Captain shipped with. Check each plate's `r*.jpg` render against the
art before building timelines on it — this render is your only preview of
posterization loss per keyframe.

### 4.3 Build per-shot anchor JSONs + timeline

Naming is load-bearing: every consumer globs `a{shot:03d}_*.json` and parses
the suffix — `_{12|50|88}` means percent of the shot, `__t{ms}` means nominal
milliseconds. Plate JSON must carry the art's real `w`/`h`. The timeline
files are the same contract as Recipe A: a `cuts.txt` (shot boundaries in
seconds, may be empty for a single shot) plus a total duration. Minimum per
shot: one plate (50%). Recommended: 12/50/88 per shot if there is any
intra-shot movement, then `__t` fill-ins where the action is fast.

### 4.4 What must be parameterized in `render_video.py`

As shipped it is Captain-specific. Before reusing, parameterize:

- `FPS=30`, `NFRAMES=5390`, `OW,OH=1080,1920` (line 10)
- `SX = OW/720.0` — source width hardcoded as 720, and one factor for both
  axes. For art authored at (srcW x srcH) use SX=OW/srcW, SY=OH/srcH, and
  assert SX==SY or handle crop explicitly; never silently stretch.
- Final shot end `179.67` in `load_cuts()` (line 15) -> episode duration;
  depicted-time conversion `round(tnom*30)/30` (line 28) -> `round(tnom*FPS)/FPS`
- `FF` ffmpeg binary path (imageio-ffmpeg) and `NARR` narration path
  (currently `engine2/out/narration.wav`, Captain-specific) (lines 11-12)
- Output names `captain_traced_video.mp4` / `captain_traced.mp4` (lines 68-69)
- `ROOT`-relative `anchors/`, `cuts.txt`, `out_frames/` conventions and
  `Pool(7)` worker count

The same literal sweep applies to the other scripts (Section 7).

### 4.5 Verify a new episode

There is no source video to sim against, so verification is: (a) per-keyframe
plate renders vs art (posterization MAE at half res, target <= ~13 as in
Recipe A anchors); (b) eyeball a contact sheet of rendered frames at shot
starts/middles/ends and at every `__t` cluster; (c) if you *do* have any
reference stills or a previz video, run the `measure_sim2` pattern against
them. Watch the first and last frame of every shot (Section 6.5).

## 5. Captain Instant quality record (verified from disk)

Recomputed from `traced/anchors/mae.csv` and `traced/anchors/sim2.csv`
(numpy, half-res 360x640 MAE):

| Stage | n | mean | median | p90 | max | >20 |
|---|---|---|---|---|---|---|
| Anchors exact-frame (`mae.csv`, 12/50/88%) | 333 | **6.62** | 6.53 | 9.55 | 13.27 | 0 |
| Round-1 sim (`sim.csv`, 0.5s sampling) | 359 | 11.24 | 8.82 | 18.91 | 97.01 | 23 |
| **Final frame-exact sim (`sim2.csv`, every 15th frame)** | **359** | **8.93** | **8.09** | **15.23** | **19.35** | **0** |

Final-gate worst samples: t=25.233 shot 15 (19.35), t=171.233 shot 103
(19.30), t=37.733 shot 21 (19.21). Densify CSVs on disk: round 1 traced 857
fresh anchors (mean 6.41, max 13.36; the rest of its rows are skips of
pre-existing plates), round 2 traced 120 (mean 7.75, max 10.75), round 3
traced 255 (mean 7.88, max 13.07); 2073 plates total, none zero-byte at
verification time. Source: 111 shots from 110 cuts, 5390 frames @30fps.

## 6. Known pitfalls

### 6.1 Windows multiprocessing needs the main guard

All `Pool` scripts wrap entry in `if __name__ == '__main__': main()` and keep
worker functions top-level and importable, because Windows spawns fresh
interpreters that re-import the module. `densify2.py`/`densify3.py` import
`trace_job` from `densify.py`, which imports constants/functions from
`batch_trace.py` — so module top level of anything in that chain must stay
side-effect free (no Pool starts, no prints of consequence, definitely no
`argparse` at import: `trace_one.py` parses args at import time and therefore
cannot be imported by a Pool driver). Keep new drivers in the same shape.

### 6.2 Depicted-frame vs nominal-time anchor selection

Anchors are traced from frame file `round(t*30)+1` but *named* by nominal t.
File *n* depicts t=(n-1)/30, so the frame an anchor actually depicts is at
`round(tnom*30)/30`. `measure_sim.py` selects by nominal time;
`measure_sim2.py`, `densify3.py` and `render_video.py` select by depicted
time. Mixing the two conventions shifts picks by a frame, and in fast motion
one frame is worth a lot (source project: raw frames 0.08s apart differ by
MAE 16-24 in a whip shot; half-rounding neighbour picks produced 79-88 MAE
outliers that vanished once depicted-frame logic was used consistently).
Rule: whichever convention a selector uses, the gate that validates it must
use the same one, and source lookups must use the same +1 file indexing.

### 6.3 Zero-byte / truncated JSONs after killed runs

`densify.trace_job` skips any job whose JSON path already exists
(`os.path.exists -> 'skip'`), and writes JSON directly to the final path.
Kill a run mid-write and you can be left with a truncated or 0-byte plate
that every later run skips and `render_video.py` then chokes on
(`json.load` fails) or silently misrenders. Current disk state is clean
(2073 JSONs, 0 zero-byte), but after any killed run: delete 0-byte/invalid
JSONs (validate with `json.load` + presence of `w`/`h`/`layers`) before
re-running. For new code, write to a temp file + atomic rename, and treat
"exists but invalid" as "missing". The same skip logic means an *HQ re-trace*
requires deleting the old plate first — re-running the tracer never
overwrites.

### 6.4 PowerShell UTF-16 logs

All `traced/*_log.txt` / `scdet.log` on disk are UTF-16LE with BOM (PowerShell
5.1 `>` redirection). They look garbled to `grep`, `csv`, and most tooling.
Convert before use: `Get-Content traced\batch_log.txt | Out-File -Encoding utf8 ...`
or read with `encoding='utf-16'` in Python. Prefer running long jobs with
`Tee-Object`/`Out-File -Encoding utf8` from the start.

### 6.5 One-frame boundary artefacts at cuts

Shot membership is `cuts[i] <= t < cuts[i+1]`, but anchor source frames are
picked by rounding — an anchor nominally inside a shot can depict the last
frame of the previous shot (or the first of the next). Symptoms: sim samples
near cuts spike to 40-97 while mid-shot samples are clean, and the renderer
flashes one frame of the wrong shot. Mitigations already in the code:
densify grids start at a+0.04 and stop before b-0.03, window densify clamps
to [a+0.02, b-0.02], and round 2 ignores samples within 0.15s of a cut.
Always include each shot's first/last frames in verification, and keep the
`render_video.py` nearest-overall fallback in mind: if a shot ever ends up
with zero anchors, frames from the neighbouring shot leak in silently.

### 6.6 Smaller traps

- **Half-res optimism**: all gates are 360x640. Fine for comparing runs of
  the same episode; do not compare numbers across resolutions/aspects.
- **Non-determinism**: `cv2.kmeans` is called without a seed, so re-traces
  jitter slightly. Set `cv2.setRNGSeed(...)` in new code if reproducible
  plates matter.
- **Suffix parsing is fragile**: consumers regex `a{shot:03d}_(\w+)\.(json|jpg)$`.
  Stray files with underscores in `anchors/` can be misparsed as anchors.
- **Absolute machine paths**: ffmpeg (imageio-ffmpeg), narration WAV, and the
  YuNet ONNX model path in `trace_one.py` are hardcoded absolute Windows
  paths. They are part of the environment contract, not the format.

## 7. Output format note — parameterize W/H/FPS, never hardcode

Source verified: **9:16, 720x1280 @30fps** (hence half-res gates at 360x640
and render upscale to 1080x1920, also 9:16). At one point 3:4 was mentioned
as the desired shape; it was not what the source is. If a future episode
really is 3:4 (or 1:1, or 16:9), do **not** stretch this pipeline's numbers:
every literal below silently assumes 720x1280@30, and a uniform polygon
scale (`SX`) cannot turn 9:16 plates into 3:4 output without distortion or
crop. Decide aspect at the art/trace stage, then set one config block:

```
SRC_W, SRC_H      # plate canvas, e.g. 720x1280
FPS               # e.g. 30
DURATION_S        # replaces every literal 179.67
NFRAMES           # = frame-dump file count; verify == round(DURATION_S*FPS)
OUT_W, OUT_H      # e.g. 1080x1920; SX=OUT_W/SRC_W, SY=OUT_H/SRC_H (assert equal or crop)
MAE_W, MAE_H      # half-res gate size, e.g. 360x640 proportional to SRC
```

Literal inventory to sweep when parameterizing: `30` (fps in all frame-index
math), `5390` (frame clamp/count), `179.67` (duration), `720` (source width
in render scale), `360x640` (MAE size), `1080x1920` (output), `Pool(7)`.
Locations: `batch_trace.py` lines 70, 75, 81; `densify.py` lines 17, 41;
`densify2.py` lines 12, 31-34; `densify3.py` lines 18-19, 22, 36-38;
`measure_sim.py` lines 8, 23, 29, 31; `measure_sim2.py` lines 8, 17, 22-29;
`render_video.py` lines 10, 15, 28, 56-57.

## 8. Pre-flight checklist for a new episode

1. Aspect decided and recorded (Section 7 config); art authored at that aspect.
2. `cuts.txt` + duration defined; frame dump (if any) count/indexing verified.
3. Plates traced with JSON actually written (not just previews); `r*.jpg`
   renders eyeballed; zero invalid JSONs (`json.load` sweep).
4. Every shot has >=1 anchor; fast-motion spans have `__t` density matched
   to motion speed.
5. Gates run in order (anchors -> sim -> densify rounds -> frame-exact sim),
   over20 = 0 and max < 20 at half-res, with the encode-delta caveat noted.
6. First/last frame of every shot visually checked (cut boundaries).
7. Render constants (FPS, NFRAMES, OUT_W/OUT_H, scale factors, ffmpeg,
   narration, output names) set for *this* episode, not Captain's.
8. Logs captured as UTF-8; gate CSVs archived with the episode.

## Captain Instant — final exhaustive results (2026-12-12, v4)
Exhaustive per-frame verification of the ENCODED mp4 vs source (verify_all.py,
half-res MAE, all 5390 frames — sampled sims hide bad ranges, always verify exhaustively):
- v1 (batch anchors only): mean 11.20, max 121.12, 373>20
- v2 (+densify4 per-frame in >18 ranges, frame-index cuts): mean 8.44, max 18.00, 0>20
- v3 (+HQ K48 retrace of 121 anchors behind >15 frames): mean 8.36, max 18.74, 0>20, 102>15
- **v4 FINAL (+102 new HQ per-frame anchors for exact >15 frames): mean 8.10, median 7.89, p90 11.70, p99 14.55, max 14.99, 0/5390 >15, 0>20** (anchors/verify_all_v4.csv)
- HQ rounds: hq_trace.py (K48 full-res + face crops, atomic replace, restore-if-worse vs backup)
- Parameterized render proven on test_ep: 3:4 1080x1440 mini-episode via CLI args only
- render_video.py now: argparse everywhere, frame-index shot assignment (cuts_frames.txt),
  depicted-time anchor selection, per-anchor plate scaling (any source->target res)
- v5 FINAL (HQ96 round: 380 anchors behind v4's >12 frames retraced K96/eps1.0/minarea8/
  faceK24/cell32, 376 kept): **mean 7.86, median 7.74, p90 11.13, p99 13.46, max 15.53,
  2/5390 >15, 0>20, 168>12** (anchors/verify_all_v5.csv)
- Error budget (worst frames): trace quantization dominates (13-16 full-res) over encode+scale (~2-4);
  HQ recipe knobs via env in hq_trace.py (HQK/HQEPS/HQMINAREA/HQFACEK/HQCELL)
- Plateau: traced plates are posterized approximations; MAE floor ~5-8 mean is structural.
  Pixel-exact (0 MAE) would require storing raster frames, defeating the reusable-plate method.

## Studio (Traced Studio, 2026-12-13)

The review UI for the delivered episode is `studio/` — a static browser app plus a
stdlib Python server with HTTP Range. Its build reads the official v9 gate CSV
(`traced/anchors/verify_all_v9.csv`, via `GATE_CSV`) and the existing
`traced/anchors/` plates; the UI reads the generated JSON and media. It does not
re-render or modify the deliverable. Full usage, data schema and troubleshooting:
`studio/README.md`. Companion audits: `studio/QA_REPORT.md` and
`studio/DATA_AUDIT.md`.

### Final deliverable state

- `traced/captain_traced.mp4` (**v9**): **1080x1920, 30 fps, 5,390 frames, 179.67 s, video-only**,
  445,506,294 bytes (~445 MB). Labelled backups/history: `captain_traced_v5_backup.mp4`
  (429,293,845 B), `captain_traced_v6_backup.mp4` (444,316,662 B),
  `captain_traced_v7_backup.mp4` (444,944,964 B); `captain_traced_v8.mp4` also on disk
  (445,010,014 B).
- **Audio removed** with an ffmpeg stream-copy remux (`-c:v copy`, audio dropped with
  `-an`). The encoded video bitstream is unchanged; `ffmpeg -i` now reports a single
  video stream and no audio track. New renders are video-only by default too:
  `render_video.py --narration` defaults to empty.
- The 3:4 1080x1440 `test_ep` render artifacts were deleted. The delivered episode and
  the studio are 9:16 only; the parameterized renderer still accepts other output sizes
  via its CLI for future tests.
- Cleanup notes: `traced/out_frames/` is a render intermediate and is not retained;
  `traced/frames_all/` **exists** — 5,390 1-indexed JPGs extracted by
  `traced/extract_frames.py` from `originals/captain_instant_original.mp4` (720x1280
  source master). It is the gate's source frame dump, **not** the 1080x1920
  `videoplayback.mp4` the studio shows as Reference;
  `traced/anchors/verify_all_v9.csv` is the official gate record (v5-v8 retained
  as labelled history/backup); a few regenerable pipeline logs
  (`densify_gate_log.txt`, `extract_frames_log.txt`, `render_v6_log.txt`,
  `verify_baseline_log.txt`) remain under `traced/`.
- K128 HQ-retrace of the 19 remaining >12 v6 (labelled history) anchors was done
  (19 retraced; plate MAE mean 8.32; worst anchor `a045__t77700` 12.93 -> 10.70 on
  test, 10.95 in batch), leading to v7 (labelled history: mean 7.6766, max 14.83,
  10 >12). v8 (labelled history: mean 7.6755, max 13.66, 9 >12) reverted 3 K128
  regressions (`a003__t6233`, `a013` pair); v9 added 4 exact-frame plates
  (f159/1258/1662/3450) for mean 7.6729, max 12.32 (frame 187), 5 >12.
- Separately, the lossless raster master `traced/captain_lossless_raster.mp4`
  (3,247,393,277 B, `frames_all` 720 master -> 1080x1920, libx264 qp0 yuv444p) is
  complete and is master/QC only (High444, not browser-safe): vs the gate master
  mean 0.53 / median 0.48 / p99 1.40 / max 1.65, 0 >12; vs `videoplayback.mp4` at
  full resolution mean 5.02 / median 4.759 / p90 7.23 / p99 10.623 / max 11.605,
  0 >12. Report the two comparisons separately.

### Run the studio

```
python studio/server.py 8321
```

Open `http://127.0.0.1:8321/studio/index.html` (or `/`, which redirects there). The
server serves the workspace root, binds **127.0.0.1** only, and implements HTTP Range
(required for frame-accurate `<video>` seeking). Do not open `index.html` via `file://`.

Modes: Reference, Final MP4, Traced Plate (JPG or in-browser vector render), Split, and
Diff (precomputed `studio/data/diff.mp4`, 540x960/30fps amplified x3 difference; the
pane tag shows the official per-frame MAE). Deep
links: `?t=45&mode=diff`, `?frame=187&mode=diff`, `?shot=40` (one-based), `&still=1`;
shortcuts: Space, arrows, `1`-`5`, J/L, E, H/?, Esc.

### Rebuild the studio data

```
$env:GATE_CSV='verify_all_v9.csv'; python studio/build_data.py ; python studio/build_diff.py
```

Reads the reference (`videoplayback.mp4`), final MP4, `traced/anchors/` and the gate
CSV (official record `traced/anchors/verify_all_v9.csv`; the code default is being
switched from the historical `verify_all_v5.csv` to v9 at freeze, and the env form
above works regardless); takes roughly 3-5 minutes; writes
`studio/data/{episode,frames,anchors}.json`, `studio/thumbs/shot_XXX.jpg` and
`studio/worst/worst_XX.jpg`. The scene threshold in `build_data.py` is **0.75** (HSV
histogram distance) and saturation is stored as a **percent**; the current build
produces **17** colour-similarity runs (statistical only, not editorial scenes).
`traced/densify_gate.py` (which now also honours `GATE_CSV`) added exact-frame plates
for the labelled-history v5 frames above MAE 12 (165 new plates; 3 of those 168
already had an exact anchor; traced plate MAE mean 6.58), and v9 added 4 exact-frame
plates (f159/1258/1662/3450), taking plates from 3,633 original to **3,802**
(3,633 + 165 + 4), now reflected in the v9 `episode.json`/`anchors.json`.
`studio/patch_scenes.py` was a one-off, has been
applied, and was removed during cleanup.

Current Diff mode uses the precomputed stream (`studio/data/diff.mp4`, 540x960,
30 fps, CRF 20, no audio); its pane tag shows the official per-frame MAE:

```
python studio/build_diff.py
```

Rebuild it after either input video changes. See `studio/README.md` for the full rebuild
and verification workflow.

### v9 gate — official (`traced/anchors/verify_all_v9.csv`)

| Metric | Value |
|---|---:|
| Frames | 5,390 |
| Mean | **7.67** (7.6729 unrounded) |
| Median | **7.57** |
| p90 | **10.80** |
| p99 | **11.85** |
| Max | **12.32** (frame 187) |
| Frames > 20 | **0 / 5,390** |
| Frames > 15 | **0** |
| Frames > 12 | **5** (99.9% <= 12) |

Traced progression (half-res 360x640 gate vs `frames_all`): v5 mean 7.8560 / max 15.53 /
168 >12 -> v6 7.6829 / 14.86 / 19 -> v7 7.6766 / 14.83 / 10 (K128 x19) -> v8 7.6755 /
13.66 / 9 (reverted 3 K128 regressions: `a003__t6233`, `a013` pair) -> v9 mean 7.6729,
median 7.57, p90 10.80, p99 11.85, max 12.32 (frame 187), 5 >12, 0 >15/20. The
remaining 5 are the exact-frame quantization floor.

Other facts (v9 studio data): 111 shots; **3,802 anchor plates** in
`episode.json`/`anchors.json` (`a*.json` + `r*.jpg`; 3,633 original + 165 exact-frame
`densify_gate` plates + 4 v9 exact plates for f159/1258/1662/3450; 333 batch at
12/50/88% + 3,469 per-frame, covering 3,604 distinct depicted frames; 19 K128-retraced
as replacements, 3 reverted); 17 HSV colour-similarity runs (TH 0.75, statistical
only) in `episode.json`. The gate is exhaustive, half-res 360x640, measured on the
encoded MP4 vs `traced/frames_all/` (extracted from
`originals/captain_instant_original.mp4`, 720x1280 — not `videoplayback.mp4`); error
is dominated by trace quantization (13-16 full-res on the worst frames) versus
encode/scale (2-4). Like-for-like: the official v5 CSV vs the same frames gives mean
7.8560 with 168 frames >12, so the v5->v9 gain is like-for-like. The K128 HQ-retrace
of the 19 remaining >12 anchors was done (plate MAE mean 8.32; worst anchor
`a045__t77700` 12.93 -> 10.70 on test, 10.95 in batch); v7/v8 are labelled history
only (see progression above). The lossless raster master
(`traced/captain_lossless_raster.mp4`, 3,247,393,277 B, `frames_all` 720 master ->
1080x1920, libx264 qp0 yuv444p) is complete and master/QC only (High444, not
browser-safe): vs the gate master mean 0.53 / median 0.48 / p99 1.40 / max 1.65,
0 >12; vs `videoplayback.mp4` at full resolution mean 5.02 / median 4.759 / p90 7.23 /
p99 10.623 / max 11.605, 0 >12 — report the two separately. v5-v8 figures/files
remain only as labelled history/backup (`captain_traced_v5_backup.mp4` /
`_v6_backup` / `_v7_backup`, `captain_traced_v8.mp4`, `verify_all_v5.csv` ..
`verify_all_v8.csv`).
