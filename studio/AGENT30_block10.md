# AGENT30 — Block 10: shots 108–110 (final three shots)

**Scope:** `studio/data/episode.json` shots `i=108,109,110` only, plus the
Block 10 / White House-ending context in `studio/ANALYSIS_DEEP.md` (§4, §6).
Read-only recomputation with a small Python pass over `episode.json`
(`json.load`; sums/means/medians over the three shot records). No other
shots were recomputed; episode-wide figures below are only the
episode.json comparison baselines needed to place these three shots.

**Headline:** Block 10 is the 3-shot remainder after nine 12-shot blocks:
175.533–179.670 s, frames 5266–5390 (124 frames, 4.137 s, 2.30% of the
episode). In current episode.json (gate **v6**) its unweighted shot-MAE
mean is **7.42** (frame-weighted 7.51), brightness/motion/edge
93.2 / 10.4 / 13.4 — the visual figures reproduce ANALYSIS_DEEP §6 to
rounding, the MAE does not (7.85 there is v5). It follows, but is not
itself, the bright White House shots.

---

## 1. Per-shot stats (episode.json, v6 gate)

Gate context in the same file: version `v6`, mean 7.68, `over12=19`,
3,798 anchors (`meta`). ANALYSIS_DEEP's MAE figures are v5 (§1, §8).

| Shot | Time (s) | Frames | Dur. (s) | MAE mean | Median | p90 | Max | Min | Anchors | Anchor MAE / Max | MaxGap | Anch/s | Scene |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|
| 108 | 175.533–176.300 | 5266–5289 (23) | 0.767 | 7.20 | 7.21 | 8.36 | 9.32 | 4.58 | 26 | 8.30 / 9.18 | 2 | 28.68 | 15 |
| 109 | 176.300–177.733 | 5289–5332 (43) | 1.433 | 7.26 | 7.01 | 8.53 | 11.01 | 5.04 | 42 | 9.13 / 10.12 | 4 | 25.12 | 16 |
| 110 | 177.733–179.670 | 5332–5390 (58) | 1.937 | 7.81 | 7.99 | 9.57 | 10.69 | 4.40 | 42 | 9.18 / 10.30 | 5 | 21.68 | 16 |

Contiguity checks: end-start frames equal `frames` for all three
(23/43/58); shots abut exactly (5289, 5332); block span
5390 − 5266 = 124 frames = 23 + 43 + 58. Shot 110 is the episode's
last shot (`endFrame=5390`, `end=179.67`).

| Shot | Brightness | Contrast | Saturation % | Colorfulness | Edge % | Motion | Dominant colours (episode.json) |
|---:|---:|---:|---:|---:|---:|---|---|
| 108 | 41.7 | 6.7 | 55.1 | 20.1 | 12.90 | 11.09 | `#080a0f`, `#2d4277`, `#584231`, `#888aa3` |
| 109 | 108.9 | 12.6 | 69.7 | 54.7 | 12.81 | 13.06 | `#490e07`, `#efd7c2`, `#e69d2d`, `#f70301` |
| 110 | 128.9 | 14.1 | 58.9 | 51.8 | 14.35 | 7.09 | `#debebe`, `#0f0704`, `#ea9b39`, `#ee0603` |

Per-shot reading (n = 3, so descriptive only):

- **108** — by far the darkest shot (41.7 vs 108.9/128.9), lowest
  contrast/colorfulness, yet motion is mid-high (11.09). Lowest MAE
  mean and max of the three; tightest anchor coverage (maxGap 2,
  28.68 anchors/s, inflated by the short 0.767 s duration).
- **109** — duration 1.433 s equals the episode median duration.
  Highest motion (13.06), saturation and colorfulness; MAE mean is
  essentially tied with 108 (7.26 vs 7.20) but its max (11.01) is the
  block's highest frame.
- **110** — longest shot (1.937 s, 46.8% of block frames), brightest,
  highest contrast and edge (14.35%), lowest motion (7.09). Highest
  MAE mean of the three (7.81; +0.61 over 108, +0.55 over 109) and
  widest anchor gap (5). Within this block only, that ordering is
  consistent with ANALYSIS_DEEP's episode-wide edge/brightness
  error drivers (§4) — three shots cannot establish causation.

## 2. Block aggregates

Primary method follows ANALYSIS_DEEP §8: block means are **unweighted**
(mean of the three shot values). Frame-weighted values are given as a
check because shot durations differ 2.5× (0.767 → 1.937 s).

| Block 108–110 | Unweighted (3 shots) | Frame-weighted (124 fr.) | Median of 3 | Range |
|---|---:|---:|---:|---|
| Duration | — (Σ 4.137 s) | — | 1.433 s | 0.767–1.937 s |
| MAE mean | **7.42** | 7.51 | 7.26 | 7.20–7.81 |
| MAE p90 (of shot p90s) | 8.82 | 8.98 | 8.53 | 8.36–9.57 |
| Brightness | 93.2 | 105.8 | 108.9 | 41.7–128.9 |
| Contrast | 11.1 | 12.2 | 12.6 | 6.7–14.1 |
| Saturation % | 61.2 | 61.9 | 58.9 | 55.1–69.7 |
| Colorfulness | 42.2 | 46.9 | 51.8 | 20.1–54.7 |
| Edge % | 13.4 | 13.5 | 12.9 | 12.81–14.35 |
| Motion | 10.4 | 9.9 | 11.1 | 7.09–13.06 |
| Anchors | Σ 110 (26+42+42) | 26.6/s (110 ÷ 4.137 s); 0.89/frame | — | maxGap 2–5 |

Against episode.json's own episode-wide baselines (unweighted shot
means: MAE 7.89, brightness 78.8, contrast 7.45, saturation 54.6,
colorfulness 32.8, edge 13.1, motion 8.0; frame-weighted MAE 7.68,
recomputed 7.6827 from shot means = the v6 gate): Block 10 MAE sits
slightly below the episode average either way (−0.47 unweighted,
−0.17 frame-weighted), brightness/motion/colorfulness sit above
average, and edge is essentially average (+0.3). The brightness
comparison is fragile: the 87.2-point within-block range makes the
unweighted 93.2 vs frame-weighted 105.8 gap (12.6 points) the largest
method sensitivity in the block — quote the method with the number.

Also note Block 10 is not one colour-similarity scene in
episode.json: shot 108 is scene 15 alone (meanMae 7.20), shots
109–110 are scene 16 (meanMae 7.54 unweighted). "Block" here is the
ANALYSIS_DEEP 12-shot grouping, not an episode.json scene.

## 3. Reconciliation with ANALYSIS_DEEP §6 (v5 → v6)

| Block 10 item | ANALYSIS_DEEP §6 (v5) | episode.json recomputed (v6) | Match? |
|---|---|---|---|
| Time | 175.53–179.67 | 175.533–179.670 | Yes |
| Shots | 108–110 | 108–110 (3 shots) | Yes |
| MAE | 7.85 | 7.42 unweighted / 7.51 frame-weighted | **No — v6 lower by 0.43 (unw.)** |
| Brightness / Motion / Edge | 93 / 10.4 / 13.4 | 93.2 / 10.4 / 13.4 (unweighted) | Yes, to rounding |
| Description | “Final three shots: dark city crowd, desk/papers, closing close-up.” | Colours/vis consistent (dark 108 → bright 109/110) | Qualitative |

The v5→v6 MAE drop is not a recomputation error: episode.json's
`meta.gate.version` is `v6` with 3,798 anchors vs ANALYSIS_DEEP's
v5 figures (3,633 plates, gate mean 7.86). Anyone quoting
“Block 10 MAE 7.85” is quoting the superseded v5 trace.

Tail check: ANALYSIS_DEEP §4 lists shot 108 frame at 176.133 s,
MAE 14.64 (rank 8 worst v5 frame, “dark courthouse crowd” — §6 calls
the same opening shot “dark city crowd”; wording differs, both agree
it is a dark crowd shot, not a bright exterior), and §5 credits
shot 108 with four frames >12 in v5. In episode.json v6 none of
shots 108–110 appears in the 24-entry `worst` list and every
shot-level `mae.max` is ≤ 11.01, i.e. no frame in the block exceeds
12 in v6.

## 4. White House ending context (ANALYSIS_DEEP)

Per ANALYSIS_DEEP §1/§6 the episode arc ends “…→ courtroom trial →
White House ending”, and the White House material itself sits in the
**preceding** block: Block 9 (shots 96–107, 159.83–175.53 s) ends
with “White House gate, Oval Office” (§6). §4 quantifies the bright
White House shots 104, 105 and 107 at brightness 149.0–153.2 and
MAE 9.36–9.41 (v5; shot 106 dimmer at 117.0 / 6.57), attributed to
“white stone, flags, grids” (§6 closing note).

Block 10 starts exactly where that area ends (175.533 s). Its own
shots are the closing aftermath — a dark crowd shot (108,
brightness 41.7), then two progressively brighter interior/close
shots (109: 108.9; 110: 128.9) — still well below the 149+ White
House brightness range, with v6 MAE means of 7.20–7.81 vs the v5
White House shots' 9.36–9.41. Do not attribute Block 10's figures
to the White House shots, or vice versa: the block boundary at
shot 108 is precisely the transition from the bright institutional
finale to the dark closing crowd/desk/close-up sequence.

## 5. Caveats

- **n = 3.** Every block mean above is three shots; medians are the
  middle shot, ranges are wide (brightness 41.7–128.9). Treat
  Block 10 aggregates as descriptive bookkeeping for the episode
  tail, not as a statistical sample.
- **Version mixing.** ANALYSIS_DEEP MAE/block figures are v5;
  episode.json is v6. Visual (brightness/motion/edge) block figures
  agree to rounding across versions; MAE figures do not (§3).
- **Saturation mismatch (pre-existing).** Episode.json's
  episode-wide saturation (mean 54.6, median 56.2, min 14.8,
  max 89.8) does not reproduce ANALYSIS_DEEP §3 (64.1 / 63.5,
  37.7–99.7), although the other five visual metrics reproduce §3
  exactly. Block 10 saturation above is therefore compared only
  within episode.json; ANALYSIS_DEEP's §3 saturation line (and
  “Block 9 highest saturation”, §6) should be treated as
  stale/differently-calculated until reconciled. This does not
  affect shots 108–110's stored values themselves.
- **Scene ≠ block.** Block 10 spans episode.json scenes 15–16 (§2).

## 6. Source map

| Claim | Source |
|---|---|
| All per-shot times/frames/MAE/anchors/vis/colours/scene IDs | `studio/data/episode.json` → `shots[108:111]`, recomputed |
| Block aggregates (unw./fw./median/range) | Same records, Python sums over the 3 shots |
| Episode baselines & v6 gate (7.68, over12=19, 3,798 anchors) | `episode.json` `meta` + `shots` recomputation |
| Block table definition, “final three shots” description, unweighted block method | `studio/ANALYSIS_DEEP.md` §6, §8 |
| White House shots 104/105/107 brightness/MAE, §4 worst-frame & §5 >12 count for shot 108 | `studio/ANALYSIS_DEEP.md` §4, §5 (v5 — flagged as such) |
