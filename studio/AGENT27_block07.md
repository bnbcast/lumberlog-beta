# AGENT27 — Block 07: shots 72–83

Source (read-only): `studio/data/episode.json` — `shots[]` filtered to stored
`i ∈ [72, 83]` (0-based ids as stored; 12 shots), plus `scenes[]` / `meta.gate`
in the same file for context. Method: one small Python pass over `shots[]`;
no other files modified. All aggregates below are recomputed from the stored
per-shot fields, not copied from prose.

## Headline

| Item | Value |
|---|---|
| Time range | **110.133–132.100 s** (span 21.967 s; sum of shot `duration` = 21.967 s) |
| Frames | 659 frames (`startFrame` 3304 → `endFrame` 3963, end-exclusive) |
| Contiguity | Contiguous: every shot `end` = next shot `start` |
| Duration per shot | mean 1.831 s, median 1.500 s, min 0.567 s (shot 78), max 5.534 s (shot 75) |
| MAE (frame-weighted mean of `mae.mean`) | **7.35** (7.3516) |
| MAE (simple mean of the 12 shot `mae.mean` values) | 7.98 (7.9750); median of shot means 8.035 |
| MAE block max (`max` of shot `mae.max`) | **13.01** (shot 74) |
| Worst / best shot by `mae.mean` | worst: shot 73 (11.05); best: shot 75 (4.79) |
| Scenes touched | 7 (shot 72), 8 (shot 73), 9 (shots 74–82), 10 (shot 83 only) |

Frame-weighted is the primary block mean: it weights each shot's stored
`mae.mean` by its `frames` count. As a cross-check of that method, the same
computation over all 111 shots gives 7.6827, matching `meta.gate.mean` = 7.68.
The simple (unweighted) mean is higher here (7.98) because the longest shot in
the block, shot 75 (166 of 659 frames, 25.2%), is also its lowest-MAE shot
(4.79). Against the episode gate mean (7.68), this block is slightly better
frame-weighted (7.35) and slightly worse unweighted (7.98).

Only one shot in the block has a per-shot `mae.max` above 12: shot 74
(13.01). Shot 73 sits exactly at 12.00; all other shot maxima are ≤ 11.88.
The lowest per-shot minimum is 3.06 (shot 75). Mean of shot `mae.p90` = 9.78
(max p90 = 11.81, shot 73).

## Visibility (`vis`) means, shots 72–83

Simple mean = mean over the 12 shots; frame-weighted = weighted by `frames`.
Global column is the simple mean over all 111 shots, for scale only.

| `vis` field | Simple mean (n=12) | Frame-weighted | Median | Min (shot) | Max (shot) | Global simple (n=111) |
|---|---:|---:|---:|---|---|---:|
| brightness | 76.25 | 71.81 | 71.45 | 42.4 (75) | 125.4 (83) | 78.76 |
| contrast | 7.27 | 9.37 | 4.30 | 1.4 (78, 83) | 21.1 (82) | 7.45 |
| saturation | 56.30 | 55.66 | 61.85 | 21.4 (83) | 76.3 (80) | 54.56 |
| colorfulness | 32.57 | 32.55 | 31.95 | 13.5 (72) | 60.2 (80) | 32.76 |
| edge | 12.78 | 11.88 | 14.11 | 7.02 (75) | 17.3 (76) | 13.09 |
| motion | 8.09 | 7.98 | 6.35 | 2.24 (78) | 17.8 (73) | 8.01 |

Notes: contrast is skewed — median 4.30 vs means 7.27/9.37 — by high-contrast
shots 82 (21.1), 74 (14.4) and 81 (13.3); shot 75 (the block's long, low-MAE
shot) pulls the frame-weighted brightness/edge down (42.4 / 7.02, both block
minima). Otherwise block vis means sit close to the global values.

## Scenes in this block (`scenes[]` records touched)

| Scene `i` | Shots | Time range | Stored `meanMae` |
|---:|---|---|---:|
| 7 | 72 only | 110.133–112.333 | 7.71 |
| 8 | 73 only | 112.333–113.733 | 11.05 |
| 9 | 74–82 (9 shots) | 113.733–130.833 | 7.41 |
| 10 | 83 of 83–93 (11 shots) | 130.833–132.100 (83 only; scene ends 157.167) | 7.51 (whole scene) |

## Plates (per-shot `colors` palette + `thumb`)

`episode.json` has no explicit plate-file field per shot; the plate proxies
stored per shot are `colors` (4 hex palette entries) and `thumb`. All 12
thumb files exist on disk under `studio/thumbs/`, and all 48 palette slots
are unique hex values across the block (no repeats).

| Shot | Time (s) | Frames / dur (s) | Scene | `mae.mean` / `mae.max` | `colors` | `thumb` |
|---:|---|---|---:|---|---|---|
| 72 | 110.133–112.333 | 66 / 2.200 | 7 | 7.71 / 11.45 | `#aa9372` `#625a42` `#18150f` `#e4d6b6` | `thumbs/shot_072.jpg` |
| 73 | 112.333–113.733 | 42 / 1.400 | 8 | 11.05 / 12.00 | `#181a23` `#5a5858` `#d9d1c5` `#0ab7ee` | `thumbs/shot_073.jpg` |
| 74 | 113.733–115.933 | 66 / 2.200 | 9 | 8.23 / 13.01 | `#4c2813` `#80605f` `#a28889` `#da4608` | `thumbs/shot_074.jpg` |
| 75 | 115.933–121.467 | 166 / 5.534 | 9 | 4.79 / 11.01 | `#020000` `#814846` `#392b43` `#db2e07` | `thumbs/shot_075.jpg` |
| 76 | 121.467–122.433 | 29 / 0.966 | 9 | 8.79 / 10.57 | `#884844` `#440f0b` `#c78784` `#0955ae` | `thumbs/shot_076.jpg` |
| 77 | 122.433–123.333 | 27 / 0.900 | 9 | 9.74 / 11.02 | `#9f3028` `#cf8d80` `#ed1b23` `#5a1c0e` | `thumbs/shot_077.jpg` |
| 78 | 123.333–123.900 | 17 / 0.567 | 9 | 5.86 / 10.48 | `#040000` `#5d0303` `#e5380c` `#7f5c65` | `thumbs/shot_078.jpg` |
| 79 | 123.900–124.967 | 32 / 1.067 | 9 | 6.86 / 11.62 | `#581713` `#150201` `#975f61` `#e6420d` | `thumbs/shot_079.jpg` |
| 80 | 124.967–127.000 | 61 / 2.033 | 9 | 6.29 / 11.88 | `#d55328` `#014f9b` `#180909` `#d4edd5` | `thumbs/shot_080.jpg` |
| 81 | 127.000–128.600 | 48 / 1.600 | 9 | 8.29 / 10.42 | `#b0a1ac` `#0f0403` `#e9260f` `#6b3d38` | `thumbs/shot_081.jpg` |
| 82 | 128.600–130.833 | 67 / 2.233 | 9 | 7.84 / 11.84 | `#3a160d` `#e42429` `#804a4c` `#c48886` | `thumbs/shot_082.jpg` |
| 83 | 130.833–132.100 | 38 / 1.267 | 10 | 10.25 / 11.85 | `#73737c` `#dedbbc` `#2b242e` `#bb6625` | `thumbs/shot_083.jpg` |

## Verdict

Block 07 (shots 72–83) is a contiguous 21.967 s / 659-frame stretch
(110.133–132.100 s) with frame-weighted MAE 7.35 (vs episode gate 7.68),
block max 13.01 on shot 74, and one long low-error anchor shot (75: 5.534 s,
mean 4.79) doing most of the weighting. Vis means are near-global except the
contrast skew noted above. All 12 plate thumbs exist; palettes are fully
unique across the block.
