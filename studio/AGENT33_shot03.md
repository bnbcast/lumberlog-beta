# AGENT33 shot 03 (index 3) — v6 vs v7 K128 regression, frames 142–190

Read-only Python pass (CSV + `r*.jpg` plate MAE). No anchors edited.
Sources: `traced/anchors/verify_all_v6.csv` vs `verify_all_v7.csv` (5390 common frames),
current plates in `traced/anchors/` vs backup plates in `studio/_k128_backup_v6/`.
Shot index 3 = frames 151–199 (5.033–6.667 s); the 142–190 window also covers the tail of shot 2 (142–150).

## Verdict: REVERT `a003__t6233` only; keep the other two shot-3 K128 plates

Restore `a003__t6233.json` + `r003__t6233.jpg` from `studio/_k128_backup_v6/`, re-render, re-verify.
Keep K128 `a003__t5267` and `a003__t5367`. A bundle revert of all shot-3 K128 plates would give up
a real −1.00 win at f161 to fix f187 — strictly worse than the selective revert.

## Per-frame MAE (gate CSVs, v6 → v7)

Window 142–190 (49 frames): mean 10.3845 → 10.4082 (sum Δ +1.16), max 12.43 → 14.83, `>12` count 3 → 3.
Shot 3 alone (151–199): mean 11.1416 → 11.1649 (sum Δ +1.14 over 49 frames).

**Worsened by >0.5: exactly one frame — f187 (+2.51).** Improved by >0.5: exactly one — f161 (−1.00).
Every other frame in the window moved ≤0.05 (re-encode noise band; max |Δ| excl. the three K128 frames = 0.05).

| Frame | v6 | v7 | Δ | Nearest anchor (render rule) |
|---:|---:|---:|---:|---|
| 150 | 6.40 | 6.39 | −0.01 | shot 2 tail |
| 157 | 11.45 | 11.46 | +0.01 | `a003_12` |
| 158 | 11.54 | 11.22 | **−0.32** | `a003__t5267` (exact) |
| 159 | 12.43 | 12.38 | −0.05 | `a003__t5267` (nearest) |
| 161 | 12.23 | 11.23 | **−1.00** | `a003__t5367` (exact) |
| 162 | 9.84 | 9.83 | −0.01 | `a003__t5400` |
| 186 | 11.97 | 11.98 | +0.01 | `a003__t6198`/`t6200` |
| 187 | 12.32 | 14.83 | **+2.51** | `a003__t6233` (exact, distance 0) |
| 188 | 11.97 | 12.01 | +0.04 | `a003__t6267` |
| 189 | 11.99 | 11.98 | −0.01 | `a003__t6300` |
| 190 | 11.89 | 11.91 | +0.02 | `a003__t6323`/`t6333` |

Damage is single-frame with no spillover: f187 depicts `a003__t6233` exactly (6.233×30 → frame 187),
and its neighbours have their own exact plates (f186, f188 unchanged within noise).
`>12` reshuffle in window: f161 drops out (12.23→11.23), f188 enters (11.97→12.01), f159 stays (12.43→12.38).

## Plate MAE now vs backup (from `r*.jpg`, computed here)

Two references, same conclusion for t6233:
(a) `frames_all` source used by `verify_all.py`/`hq_trace.py` (720×1280, resize 360×640 default);
(b) `videoplayback.mp4` sequential-decode + `INTER_AREA`, the `build_data.py`/`anchors.json` method
(backup values reproduce `studio/data/anchors.json` exactly: 11.21 / 11.81 / 13.11 — that file is the
v6 build, `jsonKB` matches backup sizes, so it supplies backup MAE only; "now" was computed from the current `r*.jpg`).

| Plate (frame) | (a) frames_all now / backup (Δ) | (b) videoplayback now / backup (Δ) | Gate Δ at exact frame |
|---|---|---|---|
| `a003__t5267` (158) | 9.89 / 9.64 (**+0.25**) | 11.48 / 11.21 (**+0.27**) | −0.32 |
| `a003__t5367` (161) | 9.93 / 10.23 (−0.30) | 11.49 / 11.81 (−0.32) | −1.00 |
| `a003__t6233` (187) | 13.17 / 10.66 (**+2.51**) | 15.41 / 13.11 (**+2.30**) | +2.51 |

Rendered pre-encode frames (`traced/out_frames_v6` vs `v7`, frames_all ref) confirm the gate:
f158 11.38→11.11 (−0.27), f161 12.09→11.14 (−0.95), f187 12.20→14.72 (+2.52).

Caveat on t5267: its 720p `r*.jpg` proxy worsens +0.25/+0.27 while the 1080p polygon render
(and hence the gate) improves −0.27/−0.32. Trust the rendered gate for the keep decision;
the magnitude is small either way and does not affect the t6233 verdict, where every method agrees (+2.30…+2.52).

## Why t6233's K128 failed: it lost geometry

| Plate | Layers now / backup | Polygons now / backup | Points now / backup | JSON KB now / backup |
|---|---|---|---|---|
| `a003__t5267` | 656 / 437 | 3826 / 2252 | 35084 / 22702 | 357.3 / 231.5 |
| `a003__t5367` | 619 / 437 | 3924 / 2314 | 36232 / 23676 | 367.6 / 241.4 |
| `a003__t6233` | **615 / 1113** | **5240 / 7407** | **47358 / 62285** | **482.0 / 640.7** |

The other two K128 retraces gained ~70% polygons; t6233 *lost* 29% of its polygons (and 498 layers)
despite the higher K — a structurally thinner plate, consistent with the +2.3…+2.5 MAE regression.
This is the largest worsening in the whole v6→v7 diff (cf. `AGENT13_gatecsv.md`: only three frames
moved >0.04, f187 +2.51 the worst).

## Expected effect of the selective revert (estimate, requires re-render/re-verify)

- f187: 14.83 → ≈12.32 (v6 value; still >12, so global `>12` count stays 10)
- Shot 3 mean: 11.1649 → ≈11.11; shot-3 sum Δ vs v6 flips +1.14 → −1.37
- Global v7 max: 14.83 (f187) → 14.18 (f656, `traced/anchors/verify_all_v7.csv` next-worst)

Action (not performed here): copy `studio/_k128_backup_v6/a003__t6233.json` and
`studio/_k128_backup_v6/r003__t6233.jpg` over `traced/anchors/`, re-render, re-run the exhaustive gate.
