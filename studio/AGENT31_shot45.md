# AGENT31 — Shot 45 (UI 046) deep dive

Sources (small Python pass, read-only): `studio/data/episode.json`,
`traced/anchors/verify_all_v6.csv`, `traced/anchors/verify_all_v7.csv`,
`studio/data/anchors.json`, plus the two anchor JSONs under `traced/anchors/`
and `studio/thumbs/shot_045.jpg` / `studio/worst/worst_00.jpg|01.jpg` for content.

## Verdict

Shot 45 is the hardest **peak** shot, not because of motion, but because of
(a) a uniformly high error floor from dense static detail, and
(b) two anomalously coarse plates at frames 2330–2331 that produced the
episode's two worst frames in v6.

v6→v7 changed essentially only those two frames: 14.81/14.86 → 12.28/12.28.
The underlying ~10.5 plateau and the other four >11 frames are untouched.

## 1. Episode stats (`episode.json`, shot index 45)

| Field | Value |
|---|---|
| Time | 77.433–78.967 s (1.534 s), scene 3 |
| Frames | 46 (startFrame 2323, endFrame 2369), start frame 2323 |
| MAE (episode/v6) | mean **10.81**, median 10.59, p90 11.34, **max 14.86, min 9.93** |
| Anchors | 40, anchorMAE **13.07**, anchorMax **15.86**, maxGap 5, 26.08 anchors/s |
| Visual | brightness 105.1, contrast 2.2, saturation **74.8**, colorfulness 41.1, edge **27.47**, motion 5.27 |
| Palette | `#2b270a`, `#8f5b27`, `#e0ad11` (vivid gold), `#d9c795` |
| Thumb | `thumbs/shot_045.jpg` |

Rank among all 111 shots:

- `mae.max` **#1** (14.86) and `anchorMax` **#1** (15.86).
- `mae.min` **#2** (9.93; only shot 12 at 10.05 has a higher floor) — even its
  best frame is worse than the episode median frame (global v6 median 7.58).
- `anchorMAE` **#2** (13.07; only shot 32 at 14.96 higher).
- `mae.mean` #7 (10.81), `mae.median` #9, `mae.p90` #10 — high but not the
  highest averages (shots 32/71/3/13/73 are higher on mean).
- `vis.edge` **#1 of 111**: 27.47 vs episode mean 13.09 / median 12.81
  (next: shot 3 at 25.25). `vis.saturation` #11 (74.8 vs median 56.2).
- Not motion/sparsity: motion 5.27 (#65 descending, i.e. low-mid), 40 anchors
  over 46 frames, every shot-45 anchor has `nearestGap = 1`, maxGap only 5.

Episode `worst` list: shot 45 occupies **ranks 1 and 2** — frame 2331
(t 77.700, 14.86, `worst/worst_00.jpg`) and frame 2330 (t 77.667, 14.81,
`worst/worst_01.jpg`). No other shot-45 frame makes the worst-20.

Content (thumb/worst frames): a static city-street framing — two blocky
Roblox figures (green/white left, red/black right) with a caption, a large
bright-yellow brick pavement in the foreground, building façades/windows,
green foliage, and a street lamp. The ×3 diff panels show residual error
spread over essentially every edge: brick joints, foliage, façades, figures
and text — i.e. high-frequency texture everywhere, not one bad object.

## 2. Frames in `verify_all_v6.csv` vs `v7` (`mae_half`)

Grouping note: CSV `shot == 45` yields **47 rows**, frames 2323–2369. Frame
2369 (t 78.967, 4.31 in both versions) is the boundary row also used as
shot 46's start in `episode.json`; the episode's 46-frame stats above exclude
it. Stats below give both views.

| View | Version | Mean | Median | p90 | Min | Max | >11 | >12 |
|---|---|---|---|---|---|---|---|---|
| 46 frames (2323–2368, = episode window) | v6 | 10.808 | 10.595 | 11.34 | 9.93 | 14.86 | 6 | 2 |
| 46 frames | v7 | 10.697 | 10.585 | 11.34 | 9.92 | 12.28 | 6 | 2 |
| 47 CSV rows (2323–2369) | v6 | 10.670 | 10.59 | — | 4.31 | 14.86 | 6 | 2 |
| 47 CSV rows | v7 | 10.561 | 10.58 | — | 4.31 | 12.28 | 6 | 2 |

Frames with `mae_half > 11` (identical set in v6 and v7):

| Frame | t | v6 | v7 | Δ (v7−v6) |
|---|---|---|---|---|
| 2325 | 77.500 | 11.27 | 11.28 | +0.01 |
| 2326 | 77.533 | 11.40 | 11.40 | 0.00 |
| 2327 | 77.567 | 11.50 | 11.49 | −0.01 |
| 2330 | 77.667 | **14.81** | **12.28** | **−2.53** |
| 2331 | 77.700 | **14.86** | **12.28** | **−2.58** |
| 2364 | 78.800 | 11.93 | 11.92 | −0.01 |

The remaining 41 frames sit on a tight ~9.9–10.9 plateau (44 of 46 episode
frames >10), which is why the floor is second-highest in the episode.

## 3. K128 anchors `a045__t77667` / `a045__t77700` (`studio/data/anchors.json`)

Both are present in `anchors.json` (which is the v6 snapshot:
`episode.json` meta gate = v6, mean 7.68 / max 14.86 / over12 = 19, matching
the v6 CSV exactly). Their plate MAEs (`mae` field):

| Anchor | Frame | t | Plate MAE | jsonKB | Kind |
|---|---|---|---|---|---|
| `a045__t77667` | 2330 | 77.667 | **15.60** | 291.2 | frame |
| `a045__t77700` | 2331 | 77.700 | **15.86** | 302.0 | frame |

These are the worst two plates in shot 45 by a wide margin. The other 38
anchors range only 12.43–13.38 (shot mean 13.07, median 12.97; global anchor
median ≈ 8.66). Inspecting the anchor JSONs explains the spike — these two
plates are traced much more coarsely than every other shot-45 plate:

|  | The two spike anchors | Other 38 shot-45 anchors |
|---|---|---|
| First-layer cell size | **48 px** | 32 px |
| Layers (`len(layers)`) | 532 / 533 | 1016–1039 |
| Polygons (total) | 4177 / 4239 | 6229–6652 |
| jsonKB | 291.2 / 302.0 | 571.2–601.6 |

So the v6 peak is not a content transient (neighbours 2329/2332 are back at
~10.6–10.7 in v6 playback): it is two under-detailed plates at exactly the
two worst frames. Secondary detail: four of the six >11 frames
(2325, 2326, 2327, 2364) have no anchor of their own — shot 45's missing
anchor frames are 2325–2328 and 2364–2365 — so they are interpolated and
also stay >11 in v7.

## 4. Why this shot is hardest

1. **Static high-frequency detail at #1 edge density.** Edge 27.47 is the
   highest of 111 shots (~2.1× the median shot), with saturation #11 and a
   bright gold palette (`#e0ad11` brick pavement filling much of the frame).
   Flat-colour tracing necessarily averages away brick joints, foliage and
   façade windows; the ×3 diffs show error on all of them simultaneously.
2. **Uniformly high floor, not just spikes.** Min 9.93 is the 2nd-highest
   floor in the episode; 44/46 frames exceed 10. Every one of its 40 plates
   is bad (12.43–15.86, anchorMAE #2), so interpolation between plates cannot
   rescue it. Motion (5.27) and anchoring density are not the cause.
3. **Two coarse plates amplified the peak.** Cell-48 / ~532-layer plates
   (plate MAE 15.60/15.86, ~half the JSON size of normal plates) made frames
   2330–2331 the global worst two frames in v6 playback (14.81/14.86).

## 5. v6 → v7 change for shot 45

- **Only frames 2330 and 2331 changed materially**: 14.81→12.28 (−2.53) and
  14.86→12.28 (−2.58), consistent with those two coarse plates being
  re-traced/replaced in the v7 render. Of the 47 CSV rows, 15 differ at all,
  and 13 of those differ by only ±0.01 (rounding); all other frames are
  identical.
- Shot mean (episode 46-frame window): 10.808→10.697 (−0.11, driven entirely
  by the two frames). Max: 14.86→12.28. Counts unchanged: still 6 frames
  >11 and 2 frames >12 — the same two frames, now at 12.28.
- Globally, v7 mean barely moves (7.683→7.677, median 7.58→7.57, >11 frames
  443→438), but >12 frames drop 19→10 and the global max is no longer
  shot 45: v7's worst frame is shot 3, frame 187 at 14.83, with shot 45's
  12.28s outside the v7 top-5.
- Net: v7 removed shot 45's anomalous peak but left its intrinsic hardness
  (the ~10.5 plateau, edge/saturation-driven plate floor, and the
  uninterpolated >11 frames 2325–2327 and 2364) completely untouched.
  `anchors.json`/`episode.json` still describe the pre-fix v6 plates.
