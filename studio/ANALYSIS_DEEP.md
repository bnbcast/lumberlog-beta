# Captain Instant — Deep Visual Analysis

**Episode:** Roblox Shorts #1, “Captain Instant” (rinslystories)  
**Reference:** `videoplayback.mp4`, 1080×1920, 30 fps, 5,390 frames, 179.67 s, video-only  
**Final:** `traced/captain_traced.mp4`, 1080×1920, video-only  
**Gate:** v5, 360×640 half-res MAE (0–255; lower is better)  
**Data:** `studio/data/*.json`, `studio/thumbs/`, `studio/worst/`

“Half-res” means 360×640, half of the 720×1280 source master, not half of the 1080×1920 delivery. Shot means are unweighted; the gate mean is frame-weighted.

## 1. Executive summary

A 179.67-second vertical Roblox superhero story in 111 shots and 17 colour-similarity runs (statistical, not editorial scenes). It is high-saturation, poster-like machinima: blocky characters, crowded city and courtroom sets, burned-in two-to-four-word captions, and a palette of near-black, dark red-brown, blue, orange, and cream. The arc reads as hero introduction → launch → league briefing → red-lit villain passage → courtroom trial → White House ending.

Pacing is brisk but controlled: mean shot 1.62 s (median 1.43 s), 18.5 cuts per 30 s, 55% of shots 1–2 s. Fastest 10 s: 100–110 s (9 cuts); slowest: 140–150 s (3 cuts).

v5 over 5,390 frames: mean **7.86**, median **7.74**, p90 **11.13**, p99 **13.46**, max **15.53**; **0** frames >20, **2** >15, **168** >12. So 96.9% are at or below 12. The final is 3,633 posterized plates replayed by nearest anchor — 1:1 in edit/story, not pixels.

## 2. Shot rhythm

| Duration | Shots | Share |
|---|---:|---:|
| 0–0.5 s | 4 | 3.6% |
| 0.5–1 s | 22 | 19.8% |
| 1–2 s | 61 | 55.0% |
| 2–3 s | 13 | 11.7% |
| 3–5 s | 8 | 7.2% |
| 5 s+ | 3 | 2.7% |

83 of 111 shots (74.8%) last 0.5–2 s; three long holds pull up the mean.

Shortest: 12 (0.07 s, 2 frames, 10.07 MAE), 69 (0.20), 13 (0.23), 68 (0.40). Longest: 75 (5.53 s, 166 frames, 4.90 MAE), 34 (5.43, 6.55), 93 (5.03, 7.21), 91 (4.53, 7.53). Long shots are static and easiest; short inserts carry more error per frame.

Cuts per 30 s: **18, 17, 20, 21, 16, 19**. Densest 30 s: 90–120 s (21); sparsest: 120–150 s (16). Fastest 10 s: **100–110 s**, shots 68–71 at 0.40, 0.20, 0.53, 0.70 s, four cuts in 1.83 s, averaging 9.97 MAE. Slowest 10 s: **140–150 s**, shot 89 holds 3.90 s (6.87), then 90 holds 1.43 s (6.51).

## 3. Visual signature

| Palette | Hex | Share |
|---|---|---:|
| Near-black | `#0f0a0a` | 27.8% |
| Dark red-brown | `#5b2617` | 16.8% |
| Tan / skin-brown | `#8f5c3e` | 12.7% |
| Slate blue | `#354d6e` | 12.0% |
| Warm grey | `#9c9090` | 10.9% |
| Orange | `#e39426` | 6.9% |
| Cream | `#e4d1b6` | 6.8% |
| Pure red | `#df170e` | 6.2% |

The first four colours are 69.3% of sampled pixels: near-black space, red-brown interiors, blue night exteriors, orange accents, cream architecture. Lighting swings from red villain rooms to orange dusk, hospital neon, and high-key courtroom cream.

| Metric | Min | Max | Mean | Median |
|---|---:|---:|---:|---:|
| Brightness | 27.8 | 172.1 | 78.8 | 72.0 |
| Contrast | 0.0 | 27.8 | 7.5 | 6.0 |
| Saturation % | 37.7 | 99.7 | 64.1 | 63.5 |
| Colorfulness | 9.8 | 60.7 | 32.8 | 32.3 |
| Edge % | 5.27 | 27.47 | 13.09 | 12.81 |
| Motion | 0.00 | 34.97 | 8.01 | 6.52 |

Extremes: darkest shot 34 (27.8) is 6.55 MAE because darkness hides quantization; brightest 69 (172.1) is 8.52. Highest edge: 45 (27.47%, 10.69), 3 (25.25%, 11.12), 4 (24.01%, 10.82); lowest 99 (5.27%). Highest motion: 13 (34.97), 11 (30.54), 68 (28.73). Saturation is nearly always high, so posterization is a shape problem, not colour loss.

## 4. Error science

| MAE band | Frames | Share |
|---|---:|---:|
| 0–6 | 1,361 | 25.3% |
| 6–7 | 780 | 14.5% |
| 7–8 | 709 | 13.2% |
| 8–10 | 1,381 | 25.6% |
| 10–12 | 990 | 18.4% |
| 12–15 | 166 | 3.1% |
| 15–20 | 3 | 0.1% |
| 20+ | 0 | 0% |

The distribution is bimodal: an easy 0–6 mode and a working 8–10 mode, no heavy tail. The 168 frames >12 are the whole practical problem.

| Feature | r vs shot MAE | Partial r controlling edge |
|---|---:|---:|
| Edge density | **+0.80** | — |
| Anchors/sec | +0.49 | **−0.04** |
| Brightness | +0.33 | — |
| Motion | +0.32 | — |
| Max anchor gap | **−0.30** | **+0.15** |
| Duration | −0.22 | — |

**Edge drives posterization residual.** The tracer flattens gradients and drops contours below `minarea`; error concentrates on hair, captions, mullions, bars, flags, glasses, neon, and crowd edges. Highest-edge shots (45, 3, 4, 57, 85) are 9.2–11.1 MAE; lowest (99, 49, 25) are 5.2–7.3.

**The max-gap sign is counterintuitive because density encodes difficulty.** Raw r is −0.30, but gap and anchors/sec are nearly inverses (r = −0.78), and densify rounds were triggered by simulated error. Biggest gaps sit in easy shots: 98 (12 plates, gap 21, 7.37 MAE), 51 (9, 17, 7.53), 90 (9, 16, 6.51). Shot 102 has 103 plates (gap 3) and 10.77 MAE. Control for edge and the sign flips to **+0.15**: longer gaps slightly hurt within similar content. Density responds to difficulty; it is not an independent lever.

**Brightness and motion are secondary.** Brightness (+0.33) exposes banding: White House shots 104, 105, and 107 are 149.0–153.2 brightness and 9.36–9.41 MAE (106 is dimmer: 117.0, 6.57); dark 34/89/90 are 27.8–40.3 and 6.51–6.87. Motion (+0.32) matters because nearest-anchor replay has no interpolation; duration (−0.22) is a content proxy.

### Worst 12 frames

Four of the top twelve show a different caption word, a nearest-anchor timing error on burned-in text rather than a polygon failure.

| Rank | Time | Shot | MAE | Content |
|---:|---:|---:|---:|---|
| 1 | 71.300 | 40 | 15.53 | Hero/donut close-up; caption differs (`BORED`/`LIKE`) |
| 2 | 45.100 | 26 | 15.12 | Bus in fog; soft gradient, thin trim |
| 3 | 163.067 | 98 | 15.00 | Dark window/door frame; high-contrast trim |
| 4 | 145.733 | 90 | 14.88 | Judge, glasses, flags; caption differs (`OTHER`/`EACH`) |
| 5 | 47.300 | 27 | 14.85 | Red/black armoured figure, fire sparks |
| 6 | 111.100 | 72 | 14.69 | Jail corridor; repeating thin bars |
| 7 | 48.900 | 28 | 14.68 | Night skyline, blue hat, orange cape |
| 8 | 176.133 | 108 | 14.64 | Dark courthouse crowd |
| 9 | 41.867 | 24 | 14.50 | Bridge at dusk; blur; caption differs (`A PUDDLE`/`LADY`) |
| 10 | 58.833 | 34 | 14.49 | Masked close-up; caption differs (`NEVER`/`HOPING`) |
| 11 | 86.000 | 51 | 14.49 | Neon hospital sign |
| 12 | 4.733 | 2 | 14.46 | Wide hero vs skyscraper grid |

At 71.300 s the nearest plates straddle a caption change; a one-frame offset is expensive on text, and K128 alone will not fix it.

## 5. Anchor coverage

The episode uses **3,633 plates**: 32.7 per shot, 20.2 per second, median 30. Coverage is bimodal: 14 shots <10 plates, 17 at 10–19, 24 at 20–29, 20 at 30–39, 24 at 40–59, 12 at 60+. Highest counts: 102 (103 plates, gap 3, 10.77 MAE), 43 (86), 34 (78), 75 (76), 9 (70). Lowest: 12 (3 plates in 0.07 s), 78 (5), 41 (6), 69 (6), 13 (7), 49 (7). Very short shots are over-covered by boundary anchors, inflating anchors/sec.

The meaningful sparse shots are long and easy: 98 (12 plates, gap 21, 7.37), 51 (9, 17, 7.53), 90 (9, 16, 6.51), 56 (9, 15, 7.12), 49 (7, 14, 7.34). All at or below the mean.

### Candidate shots for a future K128+ pass

The 168 frames >12 span 61 shots but are concentrated: the top 15 hold **86 frames (51.2%)** and **28.3 s (15.7%)** of runtime.

| Shot | Start s | >12 frames | Shot MAE | Edge |
|---:|---:|---:|---:|---:|
| 38 | 65.97 | 10 | 9.64 | 13.6 |
| 74 | 113.73 | 9 | 8.84 | 14.6 |
| 89 | 140.87 | 7 | 6.87 | 9.78 |
| 72 | 110.13 | 7 | 8.31 | 13.7 |
| 32 | 53.63 | 6 | 11.38 | 15.2 |
| 26 | 43.60 | 6 | 7.19 | 8.96 |
| 9 | 15.87 | 6 | 8.84 | 15.8 |
| 98 | 161.77 | 5 | 7.37 | 8.26 |
| 63 | 100.87 | 5 | 10.30 | 19.0 |
| 33 | 55.70 | 5 | 9.87 | 11.9 |

Also four each: 108, 64, 51, 31, 2. Prioritise **edge × count**: 32, 63, 74, 72, 9. Shot 38 has most bad frames but moderate edge; 89 and 98 look like caption/boundary artifacts — check exact frames first.

## 6. Block-by-block walkthrough

| Block | Time | Shots | MAE | Br / Mo / Ed | Visual description |
|---:|---|---:|---:|---|---|
| 1 | 0.00–21.70 | 0–11 | 8.20 | 81 / 12.3 / 14.8 | City intro: red-haired hero, parade, child flashback, bus, orange lift/sky, cyan figure. |
| 2 | 21.70–41.60 | 12–23 | 8.75 | 97 / 9.7 / 14.7 | Brightest: cyan ghost, red sky beam, glowing yellow figure, mayor’s office, donut, armoured figure, fire. |
| 3 | 41.60–63.10 | 24–35 | 8.29 | 64 / 6.7 / 11.7 | Dark red passage: bridge creature, garage, villain lair, red-vs-black fight, hospital, blue-haired character. |
| 4 | 63.10–81.57 | 36–47 | 7.73 | 74 / 4.7 / 11.5 | Hero lineup and League of Supers briefing; close-ups, wanted/weapon donut, car. Lowest motion. |
| 5 | 81.57–96.40 | 48–59 | 7.72 | 72 / 4.9 / 10.8 | Meeting-room/stage dialogue, overhead table, morning crowd, microphone. Lowest edge. |
| 6 | 96.40–110.13 | 60–71 | 8.43 | 87 / 11.4 / 14.8 | Speech, street fire, crowd, League of Greatness banner, rally, rapid fight inserts; fastest passage. |
| 7 | 110.13–132.10 | 72–83 | 8.07 | 76 / 8.1 / 12.8 | Jail exterior, Captain Instant sign, rooftop sunset, suburban house, police, crowd march. |
| 8 | 132.10–159.83 | 84–95 | 7.60 | 63 / 5.8 / 13.4 | Courtroom, free-him signs, flags, judge, witness stand, courthouse dusk. Darkest, lowest MAE. |
| 9 | 159.83–175.53 | 96–107 | 7.94 | 91 / 7.8 / 13.4 | Courtroom chaos, red-faced close-up, reporters, White House gate, Oval Office. Highest saturation. |
| 10 | 175.53–179.67 | 108–110 | 7.85 | 93 / 10.4 / 13.4 | Final three shots: dark city crowd, desk/papers, closing close-up. |

The arc is bright/crowded intro → dark red conflict → static league/courtroom dialogue → bright institutional finale. Error tracks edge density, not emotion — dark courtroom low, bright White House higher (white stone, flags, grids).

## 7. Production lessons

**Spend plates on edge and motion, not uniform grids.** Edge explains 64% of shot-MAE variance (r = 0.80). Target highest-edge shots (45, 3, 4, 57, 85) and high-edge/high-MAE shots (32, 63, 64, 72). Dark static shots (34, 89, 90) sit at 5–7 MAE; a uniform 4 fps grid wastes plates.

**Treat caption boundaries as anchors.** Four of the worst twelve show a different caption word. The nearest-plate rule can land on the wrong side of a one-frame change; add plates at every caption change and, on a tie, prefer the earlier plate so text holds.

**Schedule HQ against the exhaustive gate.** The v1→v5 path was base 12/50/88 → 4 fps on bad shots → 15 fps windows → per-frame gap fill → HQ K96 on 380 anchors (376 kept). Gate: mean 11.20 / max 121.12 → 7.86 / 15.53. Next is K128 on the 168 frames above 12, starting with the 15 shots holding 51% of them. Re-gate per frame: v5 raised max from 14.99 to 15.53 — a new worst neighbour.

**Check shot boundaries separately.** A plate can belong to one shot but depict a neighbouring frame. Verify each shot's first/last two frames; keep assignment frame-indexed (`cuts_frames.txt`).

**Why audio was removed.** `videoplayback.mp4` is video-only; audio exists only in `originals/captain_instant_original.mp4` (720×1280, AAC). `render_video.py` muxes narration only if `engine2/out/narration.wav` exists, and that folder is gone. The narration/music are the creator's; re-muxing them would make this a complete substitute. Captions carry the story, so video-only is safer.

**Why the 3:4 test artifacts were deleted.** The source is 9:16. The 3:4 1080×1440 mini-episode was only a parameterisation test, never this episode. 9:16 plates in 3:4 need scaling or cropping; keeping them invites a wrong-aspect upload.

**What “1:1” means here.** For a traced-vector engine, 1:1 means the same cuts, timing, framing, palette, captions, and readable beats. It cannot mean pixel identity: the v5 floor (mean 7.86, p99 13.46) is structural. A raster copy could be pixel-exact but would be 5,390 bitmaps and defeat the plate method. The target: indistinguishable at playback speed, close at 360×640, honest about the residual.

> **v6 update pending:** Exact-frame densification for the 168 frames above 12 (165 new plates) and a K128 retrace are the pending fidelity levers; all figures above remain v5, and v6 gate numbers are pending verification.

## 8. Method appendix

**Provenance.** `episode.json` (111 shots, 17 colour-similarity runs (statistical, not editorial scenes), palette, 24 worst frames, gate, histograms, correlations) was built by `studio/build_data.py` on 2026-12-13 from `verify_all_v5.csv` (5,390 rows) and 3,633 anchor JSON/JPG pairs. `frames.json` holds per-frame v5 MAE; `anchors.json` holds plate time/frame/MAE/paths. Thumbnails are 150×267 mid-shot frames; worst composites are reference | traced | diff×3. Pipeline history and the 360×640 definition are in `traced/README_PIPELINE.md`; `originals/captain_instant_original.mp4` (720×1280, AAC) confirms audio exists outside the video-only reference/final.

| Metric | Exact procedure |
|---|---|
| MAE | Resize ref and trace to 360×640; `MAE = (1/(360·640·3))·Σ\|I_ref − I_trace\|` over B,G,R, 0–255 |
| Brightness | `mean(gray)` at 90×160, 0–255 |
| Contrast | `std(gray)` = `sqrt(E[L²] − E[L]²)` at 90×160 |
| Saturation | HSV `S` mean / 255 × 100 |
| Colorfulness | Hasler–Süsstrunk: `rg=R−G`, `yb=0.5(R+G)−B`; `C=sqrt(σ_rg²+σ_yb²)+0.3·sqrt(μ_rg²+μ_yb²)`, ×100 |
| Edge | `Canny(gray,50,150)`; percent of pixels >0 |
| Motion | `mean(\|gray_t−gray_{t−1}\|)` at 90×160; first frame of each shot skipped |
| Anchor gap | Sort unique depicted frames; `max(first−start, diffs, end−1−last)` |

Block means are unweighted, hence slightly above the frame-weighted 7.86 gate. Descriptions come from thumbnail sheets and worst-frame composites; no dialogue is inferred.

**Bottom line:** a coherent, fast, visually distinctive traced-vector episode with a 96.9% pass rate at 12 MAE. Residual error concentrates in text, thin geometry, crowds, and fast motion; the next gain is targeted K128 plates plus caption-aware anchor placement, not more plates everywhere.

## 9. Update: v6-v9 densification/K128 results and the lossless raster (2026-12-13)

Sections 1-8 analyse the v5 gate. The targeted programme those sections recommended was then executed and exhaustively re-verified (360x640 vs the 720x1280 `frames_all` master, all 5,390 frames):

| Generation | Mean | Median | p99 | Max | >12 | >15 |
|---|---:|---:|---:|---:|---:|---:|
| v5 | 7.8560 | 7.74 | 13.46 | 15.53 (f2139) | 168 | 2 |
| v6 (165 exact-frame plates for >12) | 7.6829 | 7.58 | 11.91 | 14.86 (f2331) | 19 | 0 |
| v7 (K128 retrace of those 19) | 7.6766 | 7.57 | 11.87 | 14.83 (f187) | 10 | 0 |
| v8 (revert 3 K128 regressions) | 7.6755 | 7.57 | 11.87 | 13.66 (f1662) | 9 | 0 |
| v9 (4 exact plates: f159/1258/1662/3450) | 7.6729 | 7.57 | 11.85 | 12.32 (f187) | 5 | 0 |

The 5 remaining >12 frames are exact-frame posterization-bound (quantization floor); timing/caption-placement error is eliminated (99.9% of frames at or below 12). K128 helped 15 of 19 plates and hurt 4; the 3 substantial regressions were reverted from backup. Deliverable: `traced/captain_traced.mp4` = v9 (445,506,294 B, video-only); anchors 3,802 pairs.

Separately, a lossless raster proof file was built (`traced/captain_lossless_raster.mp4`, 720 master upscaled to 1080x1920, libx264 qp0 yuv444p, 3,247,393,277 B): vs the gate master mean 0.53 / max 1.65 / 0 frames >12 (residual is upscale-filter loss, codec is lossless); vs `videoplayback.mp4` full-res mean 5.02 / max 11.61 / 0 frames >12 (the gap is the reference's own encode/upscale). It is a QC master only (High 4:4:4 does not play in browsers/phones). This confirms the traced plateau is structural: pixel-exactness requires raster storage.