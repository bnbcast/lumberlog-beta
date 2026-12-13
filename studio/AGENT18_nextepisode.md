# Next Episode — Production Checklist (this traced-vector engine)

Synthesis limited to `studio/ANALYSIS_DEEP.md` §7 (Production lessons) and
`traced/README_PIPELINE.md` (pipeline order, §6 pitfalls, final v4–v6/studio notes).
Captain Instant shot numbers below are examples of the principle, not a shot list
for a new episode. Anything operationalised beyond those docs is marked **[infer]**.

**What “1:1” promises:** same cuts, timing, framing, palette, captions, and
readable beats; indistinguishable at playback speed, close at 360×640. It cannot
mean pixel identity — the posterized-plate floor is structural (Captain v5 mean
7.86). Pixel-exact would mean storing raster frames and defeats the plate method.

---

## 1. Plate budget allocation — spend on edge, captions, motion (not uniform grids)

- [ ] **Baseline first, everywhere:** 12/50/88% anchors per shot. Captain exact-anchor
      floor was mean 6.62 / max 13.27; everything above that later is temporal error
      between anchors, not trace failure.
- [ ] **Rank shots by edge density before spending surplus plates [infer: ranking
      procedure for a new episode].** Edge is the dominant residual driver (r = +0.80,
      ~64% of shot-MAE variance): error concentrates on hair, captions, mullions,
      bars, flags, glasses, neon, crowd edges — all flattened/dropped by posterization
      and `minarea`. Captain's highest-edge shots (45, 3, 4, 57, 85) ran 9.2–11.1 MAE;
      prioritise high-edge × high-error-count shots first (Captain: 32, 63, 74, 72, 9).
- [ ] **Do not uniform-grid dark/static/low-edge shots.** Dark static shots sit at
      5–7 MAE; a uniform 4 fps grid wastes plates there. Long static shots are the
      easiest; short inserts carry more error per frame.
- [ ] **Fast motion gets density, because there is no interpolation.** Replay is
      nearest-anchor only, so quality is a pure function of anchor spacing vs motion
      speed (motion r = +0.32, secondary to edge but real). Allocate `__t`/per-frame
      fill where characters/camera actually move fast, not by clock time.
- [ ] **Densify by gate trigger, in order (proven escalation):**
  1. Round-1 sim worst sample per shot >20 → whole-shot 4 fps grid (0.25 s);
     >40 → 8 fps, >60 → 15 fps in current code. Re-run sim (keep a copy of the old CSV).
  2. Round-2 ±0.6 s windows around samples >20 at least 0.15 s from any cut →
     15 fps (every 2nd frame); every frame if any sample in window >40. Windows merge.
  3. Frame-exact gate >20 → per-frame anchors for *depicted* frames missing inside
     ±0.6 s windows. Loop until over20 = 0 or gains flatten; remaining error then is
     the posterization ceiling on dense texture, not timing.
- [ ] **Caption boundaries are anchors in their own right.** Four of Captain's worst
      twelve frames showed a *different caption word* — a nearest-anchor timing error
      on burned-in text, not a polygon failure. Add a plate at every caption change
      **[infer: exact depicted frame of the change]**, and on a tie prefer the earlier
      plate so text holds. A one-frame offset on text is expensive; more K alone will
      not fix a straddle. Check caption/boundary-artifact suspects on exact frames
      before spending HQ on them.
- [ ] **Budget sanity:** Captain ended at 3,633 plates for 5,390 frames (20.2/s); density
      *responds to* difficulty, it is not an independent lever — after controlling for
      edge, anchor density has ~no residual effect. Judge spend by edge/motion/caption
      risk per shot, not plates-per-second targets **[infer: no universal plates/s target
      is given in the docs]**.

## 2. HQ / K128 policy — schedule against the exhaustive gate, keep only wins

- [ ] **Fix timing/density before HQ.** Proven path: base 12/50/88 → 4 fps on bad shots →
      15 fps windows → per-frame gap fill → HQ retrace. Captain gate improved
      mean 11.20 / max 121.12 → 7.86 / 15.53 along that path.
- [ ] **Parameter sets (do not mix silently):**

  | Set | K | workscale | eps | minarea | cell | Faces |
  |---|---|---|---|---|---|---|
  | Fast batch (baseline) | 32 | 0.5 | 1.2×ws | 14×ws² | 48 | off |
  | HQ Recipe F | 48 | 1.0 | 1.2 | 14 | 48 | on, faceK=16 |
  | HQ96 round (v5) | 96 | [not stated] | 1.0 | 8 | 32 | faceK=24 |

  K128 was applied to the 19 remaining >12 anchors in v6 (plate MAE mean 8.32); the docs
  do not specify K128's other knobs — **[infer]** test one anchor first before batching,
  and do not assume HQ96's eps/minarea/cell carry over unchanged.
- [ ] **Retrace only anchors behind bad frames, worst first:** >15 frames in earlier
      rounds (121 anchors → K48; then 102 new HQ per-frame anchors for exact >15 frames),
      then >12 frames (380 anchors → K96/eps 1.0/minarea 8/faceK 24/cell 32, 376 kept;
      168 frames >12 concentrated in 15 shots holding 51% of them — start there).
      Prioritise edge × bad-frame count.
- [ ] **Keep a plate only if it wins:** use atomic replace + restore-if-worse against a
      backup (the `hq_trace.py` behaviour; env knobs `HQK/HQEPS/HQMINAREA/HQFACEK/HQCELL`).
      Never rely on the densify skip rule for HQ — see §4.3.
- [ ] **Use a JSON-writing tracer** (`batch_trace.trace_one()` / `densify.trace_job()`, or
      add `json.dump` to `trace_one.py`). As shipped, `trace_one.py` writes only a preview
      JPEG and discards the JSON, and it parses args at import so it cannot be imported
      by a `Pool` driver.
- [ ] **Re-gate exhaustively after every HQ round — expect new worst neighbours.**
      v5 *raised* max from 14.99 to 15.53 while improving the mean: a fresh worst frame
      appeared next to a fixed one. Never carry a previous round's max forward as the
      new round's max.
- [ ] **Stop at the plateau.** Trace quantization dominates worst frames (13–16 full-res)
      over encode+scale (~2–4); mean floor ~5–8 is structural. Do not promise 0 MAE.
- [ ] **Version status at writing:** v6 is the current official gate record; the K128
      retrace of the 19 remaining >12 anchors is done but the v7 render+verify is
      **pending — quote no v7 numbers** until its exhaustive gate exists.

## 3. Verify gates — sampled sims guide, exhaustive gate decides

All MAE at **half-res 360×640** (both images resized, per-channel mean abs error,
0–255, lower is better). Comparable within an episode; optimistic vs full-res.

- [ ] **Gate sequence, in order, each archived (CSV + UTF-8 log):**
  1. Exact-anchor MAE (`mae.csv`) — posterization floor.
  2. Round-1 sim (`measure_sim.py`, every 0.5 s, **nominal** times) — drives densify.
  3. Densify round 1 → re-sim → densify round 2 windows.
  4. Frame-exact sim (`measure_sim2.py`, every 15th frame, **depicted** times) —
     this is the gate that matches what the renderer actually does. Densify round 3
     reads it; loop 4↔round 3 until over20 = 0 or gains flatten.
  5. **Exhaustive per-frame verification of the encoded MP4 vs source, all frames.**
     Sampled sims hide bad ranges — always verify exhaustively before calling done.
- [ ] **Hard gate:** every sample ≤20 (over20 = 0, max <20) at half-res — >20 is the
      trigger condition in all densify scripts. Captain-quality reference (not a coded
      mean target): sampled mean <~10 with max <20; final exhaustive v6 was
      mean 7.68 / median 7.58 / p90 10.82 / p99 11.91 / max 14.86, 0 >15, 19 >12.
      **[infer]** treat Captain's numbers as a bar to aim at, not a guarantee for new art.
- [ ] **Encode-delta caveat:** sim gates measure pre-encode renders; crf16 adds a small
      delta (+0.29 mean / +0.43 max measured in the source project). If 20 is a hard
      delivery ceiling, re-measure the final MP4 and densify frames that tip over —
      which is why step 5 above is on the *encoded* file.
- [ ] **Shot boundaries checked separately:** verify each shot's first/last two frames.
      A plate can belong to one shot but depict a neighbouring frame (rounding at cuts);
      keep assignment frame-indexed (`cuts_frames.txt`), membership `cuts[i] ≤ t < cuts[i+1]`.
      Confirm every shot has ≥1 anchor — a shot with none silently falls back to the
      nearest anchor overall and leaks neighbouring-shot frames into the render.
- [ ] **Selector/gate convention must match:** depicted-time selection
      (`measure_sim2`, `densify3`, renderer) vs nominal-time (`measure_sim`) — whichever
      a selector uses, its validating gate uses the same one (see §4.2).
- [ ] **New authored episode (no source video):** per-keyframe plate renders vs art
      (posterization MAE at half-res, target ≤~13); eyeball a contact sheet at shot
      starts/middles/ends and every `__t` cluster; run the `measure_sim2` pattern
      against any reference stills/previz you do have. First/last frame of every shot
      visually checked.
- [ ] **Frame dump integrity (Recipe A):** count == round(duration×fps), 1-indexed,
      file *n* depicts t=(n−1)/fps, spot-checked. An off-by-one dump poisons every
      later step.

## 4. Windows pitfalls (all proven on this machine)

- [ ] **4.1 Multiprocessing main guard.** Every `Pool` driver wraps entry in
      `if __name__ == '__main__': main()`, worker functions top-level/importable,
      module top level of the import chain side-effect free (no Pool starts, no
      `argparse` at import). Windows spawns fresh interpreters that re-import the module.
- [ ] **4.2 Depicted vs nominal frames.** Anchors are traced from `round(t·30)+1` but
      *named* by nominal t; the frame actually depicted is `round(tnom·30)/30`.
      Mixing conventions shifts picks by a frame — in fast motion that produced
      79–88 MAE outliers in the source project. Renderer and its gate must agree, and
      source lookups must use the same +1 indexing. **[infer]** parameterise as
      `round(tnom·FPS)/FPS` for a new fps.
- [ ] **4.3 Zero-byte/truncated JSONs after killed runs.** `densify.trace_job` skips any
      existing JSON path and writes directly to the final path, so a killed run leaves a
      truncated plate every later run skips and the renderer chokes/misrenders on. After
      any killed run: delete 0-byte/invalid JSONs (validate `json.load` + `w`/`h`/`layers`)
      before re-running. New code: temp file + atomic rename, treat “exists but invalid”
      as missing. Corollary: an HQ re-trace via the skip-based tracers requires deleting
      the old plate first — re-running never overwrites.
- [ ] **4.4 PowerShell UTF-16 logs.** `*_log.txt` are UTF-16LE+BOM (PS 5.1 `>`); they look
      garbled to `grep`/csv/tooling. Convert (`Get-Content … | Out-File -Encoding utf8`)
      or read with `encoding='utf-16'`; prefer `Tee-Object`/`Out-File -Encoding utf8`
      from the start.
- [ ] **4.5 One-frame boundary artefacts at cuts.** Rounding lets an in-shot anchor depict
      the neighbouring shot's frame: sim samples near cuts spike (40–97) while mid-shot is
      clean, renderer flashes one wrong frame. Existing mitigations: densify grids start
      a+0.04 / stop before b−0.03, windows clamp to [a+0.02, b−0.02], round 2 ignores
      samples within 0.15 s of a cut. Keep them; include first/last frames in verification.
- [ ] **4.6 Smaller traps:** half-res numbers are not comparable across resolutions/aspects;
      `cv2.kmeans` has no seed (re-traces jitter — `cv2.setRNGSeed(...)` if reproducibility
      matters); suffix parsing `a{shot:03d}_(\w+)\.(json|jpg)$` is fragile — stray
      underscore files in `anchors/` get misparsed as anchors; ffmpeg (imageio-ffmpeg),
      narration WAV, and YuNet ONNX paths are hardcoded absolute Windows paths — part of
      the environment contract, update deliberately.

## 5. Deliverable checklist

- [ ] **Aspect decided first, recorded in one config block — never hardcode.** Proven
      shape is **9:16** (source 720×1280@30 → render **1080×1920**, half-res gate 360×640).
      A uniform polygon scale cannot turn 9:16 plates into 3:4 without distortion or crop:
      set `SRC_W/SRC_H, FPS, DURATION_S, NFRAMES, OUT_W/OUT_H, MAE_W/MAE_H`, assert
      `SX==SY` or handle crop explicitly, never silently stretch. Sweep the literal
      inventory (`30`, `5390`, `179.67`, `720`, `360x640`, `1080x1920`, `Pool(7)`) across
      `batch_trace/densify*/measure_sim*/render_video` (locations in README §7) and the
      Captain-specific constants in `render_video.py` (FPS/NFRAMES/OW·OH, `SX`, final shot
      end, depicted conversion, ffmpeg/narration/output names). The parameterized renderer
      (argparse CLI, frame-indexed `cuts_frames.txt`, per-anchor scaling) is proven — but
      its 3:4 test artifacts were **deleted**; do not resurrect wrong-aspect renders.
- [ ] **Video-only output.** The reference is video-only; audio exists only in the
      720×1280 source master, and `render_video` muxes narration only if its WAV exists
      (now `--narration` defaults to empty — video-only by default). Captions carry the
      story; re-muxing the creator's narration/music would make a complete substitute.
      Verify the deliverable reports a single video stream (audio was removed by
      `-c:v copy -an` stream copy, bitstream unchanged). **[infer]** only add audio for a
      new episode if rights/cleared assets exist — no such case is documented.
- [ ] **Render:** per output frame, same-shot nearest anchor by depicted time, polygons
      drawn directly at output res (vector plates upscale cleanly), libx264 yuv420p crf16
      @30 fps. The nearest-overall fallback must never trigger after gates pass.
- [ ] **Final exhaustive gate on the encoded file** (§3 step 5) recorded as the official
      `verify_all_v*.csv`; keep prior versions as labelled backup/history only
      (e.g. `captain_traced_v5_backup.mp4`), never as the current record.
- [ ] **Studio rebuild with the current gate:** set `GATE_CSV` to the *current* official
      CSV before rebuilding — the code still defaults to the historical
      `verify_all_v5.csv` filename, so e.g. `GATE_CSV=verify_all_v6.csv`:
      `python studio/build_data.py` (~3–5 min at Captain scale) writes
      `studio/data/{episode,frames,anchors}.json`, `studio/thumbs/`, `studio/worst/`.
      Scene threshold in the build is 0.75 (HSV histogram distance, saturation as
      percent); its “runs” are statistical colour-similarity runs, not editorial scenes.
      The studio reads the gate CSV and existing plates; it does not re-render or modify
      the deliverable.
- [ ] **Diff rebuild after either input video changes:** `python studio/build_diff.py`
      regenerates the precomputed `studio/data/diff.mp4` (540×960, 30 fps, diff amplified
      ×3, CRF 20, no audio); its pane tag shows the official per-frame MAE from the gate CSV.
- [ ] **Serve correctly:** `python studio/server.py 8321`, open
      `http://127.0.0.1:8321/studio/index.html` (binds 127.0.0.1 only, HTTP Range required
      for frame-accurate seeking). Do not open via `file://`.
- [ ] **Housekeeping:** `out_frames/` is a render intermediate, not retained; the frame
      dump (`frames_all/`, extracted from the 720×1280 master) is the gate's source and
      is *not* the 1080×1920 reference the studio displays — keep the distinction in any
      handoff. Archive gate CSVs + UTF-8 logs with the episode (README §8 pre-flight).
- [ ] **Pre-flight re-check before render:** aspect/config set for *this* episode; cuts +
      duration defined; dump count/indexing verified; zero invalid JSONs; every shot ≥1
      anchor; fast spans matched in `__t` density; boundary frames eyeballed.
