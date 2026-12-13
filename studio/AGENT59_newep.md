# AGENT59 — New-episode readiness audit (different fps / duration / resolution)

Scope: static reads + grep only. `traced/*.py`, `studio/build_data.py`, studio UI
(`index.html`/`engine.js`, plus `timeline.js`/`analysis.*`/`build_diff.py`/`studio.css` where they share the literals).

## Verdict: NOT ready turnkey — render stage ready, tracing/gating/UI mapping layer is Captain-hardcoded

- **Ready with flags/env only:** `traced/render_video.py` (fully parameterized), `traced/detect_cuts.py`
  (`EP_FPS`/`EP_DURATION` + CLI), `traced/extract_frames.py` (argv source, native res).
- **Core tracing mechanics are resolution-agnostic** (`img.shape[:2]` → `vec{w,h}`, relative workscale in
  `batch_trace`/`densify.trace_job`, per-job `setInputSize(W,H)` in `hq_trace`): plates authored at any
  source resolution trace and render fine.
- **What breaks is the episode-mapping layer**, repeated in nearly every script: end-time literal `179.67`,
  frame conversions `round(t*30)` / `f/30`, frame clamp `min(5390, …)`, gate/MAE size `360×640`.
  Most failures are **silent** (wrong source frame picked, clamped to frame 5390, times off by fps ratio,
  stretched thumbnails) rather than crashes — worse than a hard error, because the gate CSVs then lie.
- `densify4.py` looks parameterized (`EP_FPS`/`EP_DURATION`) but imports `trace_job` from `densify.py`,
  which still clamps to 5390 at 30 fps — so densify4 is only as ready as densify.py.
- `studio/build_data.py` has **no `EP_*` envs at all** (only `GATE_CSV`); its `FPS`/`W`/`H` constants exist
  but lines 86/354 bypass them with literal `30`. The UI likewise ignores the `fps`/`width`/`height` already
  present in `episode.json`/`frames.json` and re-hardcodes 30 / 1080×1920.
- Scenario effort: **duration-only change** (still 30 fps integer, 9:16) ≈ S–M (the `179.67`/`5390` sweep,
  ~15 sites in `traced/*.py` + 2 in `build_data.py` + 3 in `timeline.js`); **different fps** ≈ M (all `*30`
  sites + UI `FPS`); **different aspect** ≈ M (above + all `360×640`-family resize literals, CSS pane
  `aspect-ratio:9/16`, export/diff sizes); **fractional fps (23.976/29.97)** ≈ M–L extra (`render_video --fps`
  is `type=int`).

Effort key: **0** = flags/env only · **XS** = 1–3 literal edits, one file · **S** = one file, several sites /
one shared constant · **M** = multi-file sweep.

## Component table

| Component | Ready? | Needs change (file:line) | Effort |
|---|---|---|---|
| `traced/detect_cuts.py` | ✅ Ready (conditional) | `--video/--fps/--duration/--out-dir` + `EP_FPS`/`EP_DURATION` env (L79, L90, L96); duration probed from video, **fps is not probed** — must set `--fps`/`EP_FPS`. Default `--video` is Captain path (override by arg). Writes correct `cuts_frames.txt` via `round(t*fps)` (L54). | 0 |
| `traced/extract_frames.py` | ✅ Ready | argv source (L11), native resolution, count from `CAP_PROP_FRAME_COUNT` (L18). Only caveat: `%05d` names (L25) overflow above 99,999 frames; default source path is Captain's (override by arg). | 0 |
| `traced/render_video.py` | ✅ Ready — model for the rest | All params are CLI: `--fps/--nframes/--width/--height/--cuts/--cutframes/--anchors-dir/--out-frames/--out/--narration/--workers/--ffmpeg` (L20–31). Per-anchor scale `sx=OW/vec['w'], sy=OH/vec['h']` (L71) renders any plate res at any target; shot by frame index via `cutf` (L94). Caveats: (a) `--fps type=int` (L26) — no fractional fps; (b) defaults *are* Captain (5390, 1080×1920, 30) so flags are mandatory; (c) existing `cuts_frames.txt` is trusted as-is except first/last patched (L39–44) — stale file from old episode silently misassigns shots, regenerate per episode; (d) non-uniform scale silently **distorts** if target aspect ≠ plate aspect (documented feature L8–10, hazard for new aspect); (e) `%05d` (L81). | 0 (int fps) / S (fractional fps) |
| `traced/batch_trace.py` | ⚠️ Core ready, mains not | `trace_one` mechanics resolution-agnostic (`H,W=img.shape`, WS-relative, L50–60). Hardcoded: `+ [179.67]` (L75), `max(1, min(5390, round(t*30)+1))` (L81), MAE resize `(360,640)` (L70, metric only — stretches new aspect). Params `K/WS/EPS/MINAREA/CELL` are module constants (L8), absolute-pixel tuned. | S |
| `traced/densify.py` (shared `trace_job` for densify2/3/4/gate) | ❌ Load-bearing break | L17: `max(1, min(5390, round(t*30)+1))` — at new fps picks wrong source frame; beyond 5390 frames **clamps to last Captain frame** instead of erroring. L41 `179.67`; L37 MAE `(360,640)`. Grid steps in seconds (L52) are fps-neutral. Fix here once → fixes all densify workers' tracing. | S (but critical) |
| `traced/densify2.py` | ❌ | L12 `179.67`; L31/L34 `*30`/`/30`; semantics assume 30 fps ("15fps" = every 2nd frame, L2/L32). Reuses `densify.trace_job` (inherits its break). | S |
| `traced/densify3.py` | ❌ | L18 `round(tnom*30)`, L22 `179.67`, L36/L38 `*30`/`/30`. Inherits `densify.trace_job`. | S |
| `traced/densify4.py` | ⚠️ Misleading partial | ✅ Own planning uses `EP_FPS`/`EP_DURATION`/`GATE_CSV` (L13–15, L18–20, L30, L49) — the pattern to copy. ❌ Imports `trace_job` from `densify.py` (L9), so actual frame lookup still `5390`/`30`. Ready only after densify.py fix; also ignores existing `cuts_frames.txt` (recomputes from cuts×fps, L19 — fine if fps right). | 0 after densify.py / S counted alone |
| `traced/densify_gate.py` | ❌ | L21 `179.67`; L31/L49/L87 `*30`/`/30`; `REF` hardcoded to `originals/captain_instant_original.mp4` (L17, no arg/env); `GATE_CSV` default stale `verify_all_v5.csv` (L37). ✅ Reads `cuts_frames.txt` for shot bounds (L22) if regenerated. Inherits `trace_job`. | S–M |
| `traced/hq_trace.py` | ⚠️ Resolution-mechanics ready, episode literals no | ✅ `H,W` from source image (L65), `vec{w:W,h:H}` (L87), face detector `setInputSize((W,H))` per job (L72), tunable `HQK/HQEPS/HQMINAREA/HQFACEK/HQCELL` env (L11–12). ❌ `depicted_frame_of`: L53 `+ [179.67]`, L58 `round(tnom*30)`; `FRAMES`/`ANCH` fixed under `traced/` (L9, no arg/env — reuse same dirs or edit); MAE resize `(360,640)` (L98, metric only). Tuning caveat: `CELL=48/MINAREA=14/EPS=1.2` are absolute pixels tuned at 720×1280 — at a different source res, plate density/quality shifts; re-tune via envs, test one anchor first. | S |
| `traced/trace_one.py` | ⚠️ Mostly ready | Mechanics take `W,H` from frame (L55); detector created at `(720,1280)` (L20) but `setInputSize((W,H))` before detect (L69) mitigates. MAE-half `(360,640)` (L98). Pre-existing (not episode-specific): parses args at import, writes JPEG only/no JSON. | XS |
| `traced/measure_sim.py` | ❌ | L8 `179.67`; L23 `while t < 179.67`; L29 `min(5390, round(t*30)+1)`; L31 MAE `(360,640)`. Produces `sim.csv` that drives densify/densify2 — must be fixed before the densify loop means anything. | S |
| `traced/measure_sim2.py` | ❌ | L8 `179.67`; L17 `round(tnom*30)/30`; L22 `range(7, 5390, 15)`; L23 `f/30`; L31 MAE size. Frame-exact gate matching renderer — same fix. | S |
| `traced/verify_all.py` | ❌ | L9 `179.67` (also: `next(shot…)` at L23 raises `StopIteration` once `t=f/30` passes 179.67 on a longer episode — the one loud failure); L22 `f/30`; L19–20 MAE `(360,640)`. Output CSV is what `build_data.py`/`densify4` consume. Frame count itself is dynamic (reads to EOF, L14–16) ✅. | S |
| `traced/parse_cuts.py` | ❌ Obsolete | L2 hardcoded `traced\scdet.log`; L4 `179.67`. Superseded by `detect_cuts.py` — skip it (0) or XS edit. | 0 (skip) |
| `traced/eval/*.py` (optional diagnostics) | ❌ | Same family: `+179.67` in `map_hq.py:3`, `map_hq2.py:3`, `map_hq96.py:3`, `compare_hq.py:13`, `analyze_verify.py:3`, `error_budget.py:7`; `/30`/`*30` in several; `error_budget` hardcodes 720×1280 (L37). Only matters if those diagnostics are used for the new episode. | S if needed, else 0 |
| `studio/build_data.py` | ❌ No `EP_*` envs exist | Only env is `GATE_CSV` (L50). Breaks: `FPS=30.0`/`W,H=1080,1920` constants (L30–31) **bypassed** by literal `round(tnom*30)` (L86) and `round(f/30)` (L354); `cuts … + [179.67]` (L39) — wrong last-shot bounds/durations for any other duration (shot *count* survives, values don't); meta `'duration': 179.67` (L375) + hardcoded title/source/final/`aspect:'9:16'`/date (L373–376, L384); `REF`/`FIN` hardcoded paths (L28–29). Aspect-shaped resizes (stretch, don't crash): `(90,160)` L132/L159, thumb `(150,267)` L156, MAE `(360,640)` L178/L183, `(60,107)` L233, `(30,53)` L298, worst plates `(216,384)` L338–346. ✅ Dynamic already: `NFRAMES` from gate CSV (L59), `nshots`/`cutf` from files, ref pass stops at `NFRAMES` (L128). Duration-only change still needs L39+L375 or the studio is silently wrong. | M (add `EP_FPS/EP_DURATION/EP_WIDTH/EP_HEIGHT/EP_REF/EP_FINAL` + derive MAE/thumb sizes from aspect) |
| `studio/build_diff.py` (adjacent, needed for Diff mode) | ❌ | `W,H,FPS = 540,960,30` (L11); `REF`/`FIN` hardcoded (L8–9). Frame count dynamic via `min(cap counts)` (L29) ✅. | XS |
| `studio/index.html` | ⚠️ Mixed | **Functional:** video `src`s `/videoplayback.mp4`, `/traced/captain_traced.mp4` (L59, L63) — 0 if new episode reuses those filenames, S if renamed. **Never updated by JS:** `REFERENCE · 1080×1920` tag (L60), `TRACED FINAL · v5` (L64), Deliverable `1080×1920 · 30fps` (L155), help note "720×1280 … 360×640 … 5,390 frames" (L190), title/brand Captain text (L6–7, L19). **Harmless placeholders** (overwritten at init): `specChip` (L34 ← engine L668), `frameLbl` 5390 (L102 ← updateUI), scrub `max=5389` (L170 ← engine L673), shot count 111 (L47 ← L669). | XS–S |
| `studio/engine.js` | ❌ Functional | `const FPS = 30` (L6) drives ~20 sites: seek/playback time↔frame (L104, L162–174, L349, L369, L382, L416), mode seeks (L444–446, L509–525), URL/still `t=` (L456, L465, L664), title (L680). `meta.fps`/`frames.fps` are loaded (L631–636) but never read. Export canvas hardcoded `W=1080,H=1920` (L494) — output PNG wrong size for new res (cover-cropped, not distorted). `specChip` overwritten with literal `'9:16 · 30 fps · no audio'` (L668). J/L keys step ±30 frames = ±1 s assumption (L593–594). Captain cosmetic: download prefix (L540), still title (L680). ✅ Dynamic: frame clamp/scrub from `meta.frames` (L116, L673), vector canvas uses plate `d.w/d.h` (L294). Fix is small: make `FPS`/`W`/`H` mutable from `meta` after load (all uses are post-load). | S |
| `studio/timeline.js` | ❌ | L151 `t / 179.67` axis labels (loop also caps `t <= 180`, L150); L186 hover `f/30`; L207 `fmtTime(f/30)`. Rest already dynamic via `nframes()` from meta (L20). FPS not exported by engine — read `S.data.meta.fps`. | XS |
| `studio/analysis.js` + `analysis.html` | ⚠️ Mostly ready | ✅ Largely meta-driven: `specChip` (analysis.js L137), hero/summary duration & frames, `sumDeliver` (L167) all set from `episode.json`. ❌ `const FPS=30` (analysis.js L9) used only in timeline tooltip (L1198); static text in `analysis.html`: L671, L688, L691, L711–712, L722, L757 (`30 fps · 9:16`), L790; gate-size label `360×640` in analysis.js L162. Placeholders mostly overwritten — cosmetic except tooltip times. | XS |
| `studio/studio.css` | ⚠️ Aspect only | `.pane{aspect-ratio:9/16}` (L163). For a different aspect the pane box is wrong-ratio; `object-fit:contain` (L175) prevents distortion but letterboxes/wastes split layout. Fix: set aspect from meta in engine init (or CSS var). No-op if episode stays 9:16. | XS |
| `studio/verify_vs_ref.py` (adjacent gate) | ❌ | `REF` hardcoded (L7); half-size `(360,640)` (L17); full/half labels assume 1080 (L22). Counts dynamic (reads to EOF) ✅. | XS |

## Minimal-change recipe (what "ready" would take)

1. **Adopt the existing `EP_*` convention everywhere** (already in `detect_cuts.py`/`densify4.py`):
   `EP_FPS`, `EP_DURATION`, `EP_NFRAMES` in `batch_trace`, `densify*`, `densify_gate`, `hq_trace`,
   `measure_sim*`, `verify_all`; derive MAE size as `(srcW//2, srcH//2)` instead of `(360,640)`.
   Fix `densify.trace_job` (L17) first — every densify round inherits it.
2. **`build_data.py`:** add `EP_FPS/EP_DURATION/EP_WIDTH/EP_HEIGHT/EP_REF/EP_FINAL` (fallback to probing
   the ref MP4), replace literal `30`s (L86, L354) with `FPS`, and derive thumb/MAE/worst sizes from
   `W:H` aspect instead of the nine `9:16`-shaped literals.
3. **Studio UI:** read `fps/width/height/duration` from `episode.json` (already emitted) in
   `engine.js`/`timeline.js`/`analysis.js` instead of constants; point CSS pane aspect at meta ratio;
   update the few never-overwritten static tags in `index.html`.
4. **`render_video.py` needs nothing** for integer fps — pass `--fps/--nframes/--width/--height` and a
   freshly generated `cuts_frames.txt`; only touch it for fractional fps (`type=float` + ffmpeg string).

Until steps 1–3 land, a new-fps/duration/resolution episode will render (step 4) but be traced from wrong
source frames, gated against wrong times, and displayed with wrong times/sizes — with little to no error
output. Treat any `179.67` / `5390` / `*30` / `(360,640)` remaining in the run as a blocker.
