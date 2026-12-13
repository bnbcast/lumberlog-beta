# AGENT32 — shot index 32

Read-only snapshot via one small Python pass over `episode.json`, `anchors.json`,
`verify_all_v6.csv`, `verify_all_v7.csv`, and the two named K128 anchor files
(current `traced/anchors/` vs `studio/_k128_backup_v6/` copies). No other files modified.

- **Sources:** `studio/data/episode.json`, `studio/data/anchors.json`,
  `traced/anchors/verify_all_v6.csv`, `traced/anchors/verify_all_v7.csv`,
  `traced/anchors/a032__t53767.json`, `traced/anchors/a032__t55367.json`
  (and their `_k128_backup_v6/` counterparts)
- **Shot identity:** array index 32 = `"i": 32` = shot 32. The two definitions agree,
  and the anchor prefix `a032` matches.

## 1. `episode.json` — shot 32 (`shots[32]`)

| Field | Value |
|---|---|
| Timing | start 53.633 s, end 55.700 s, duration 2.067 s |
| Frames | `startFrame` 1609, `endFrame` 1671 (exclusive end; 62 frames, f1609–1670 in the CSVs) |
| Scene / thumb | scene 3, `thumbs/shot_032.jpg` |
| Render MAE (`mae`) | mean **11.35**, median **11.46**, p90 **11.79**, max **14.11**, min **8.99** |
| Anchors | `anchorCount` **62**, `anchorMAE` **14.96**, `anchorMax` **15.8**, `maxGap` **3**, `anchorsPerSec` **28.06** |
| Visual (`vis`) | brightness 84.1, contrast 8.5, saturation 54.4, colorfulness 41.7, edge 15.23, motion 8.03 |
| Dominant colors | `#211311`, `#a08c86`, `#a10502`, `#f4b40e` |

Notes:

- The episode-level gate in the same file is still **v6** (mean 7.68, median 7.58,
  p90 10.82, p99 11.91, max 14.86, over12 = 19). Shot 32's stored MAE block above
  reproduces the **v6** CSV stats for this shot to rounding (see §2), i.e. it is
  pre-v7/K128 metadata.
- `anchors.json` cross-check for shot 32: 62 records (59 `frame` + 3 `batch`
  at pct 12/50/88), covering 58 distinct frames over f1609–1670, max distinct-frame
  gap 3 — consistent with `maxGap: 3`. `anchorsPerSec` 28.06 = 58 distinct frames / 2.067 s.
- File mtimes: `episode.json` / `anchors.json` 2026-12-13 16:17:59;
  `verify_all_v6.csv` 16:08:55; `verify_all_v7.csv` 17:22:09.

## 2. Frames with `mae_half > 10` — v6 vs v7

Filter: CSV `shot == 32`, strict `mae_half > 10`. Both versions have 62 records
(f1609–1670, t53.633–55.667).

| Stat (shot 32, render `mae_half`) | v6 | v7 | Δ (v7 − v6) |
|---|---:|---:|---:|
| Mean | 11.3524 | 11.2771 | **−0.0753** (−0.66%) |
| Median | 11.465 | 11.455 | −0.01 |
| p90 (linear interp.) | 11.789 | 11.768 | −0.021 |
| Min | 8.99 | 8.98 | −0.01 |
| Max | 14.11 | 13.66 | −0.45 |
| Frames > 10 | **56 / 62 (90.3%)** | **56 / 62 (90.3%)** | 0 |
| Frames > 12 | 2 | 1 | −1 |

- The **>10 frame set is identical** in v6 and v7 (56 frames, listed below).
- The 6 frames ≤ 10 in both versions: f1610 (9.13→9.12), f1615 (9.95→9.95),
  f1616 (8.99→8.98), f1659 (9.58→9.58), f1663 (9.35→9.33), f1664 (9.24→9.24).
- Frames > 12: v6 = f1614 (13.23), f1662 (14.11); v7 = f1662 only (13.66).
- Only **4 frames changed by more than 0.05** between versions (all listed in §4);
  the other 58 moved by at most 0.04 (largest regression f1666, +0.04).

### All frames > 10 (v6 and v7 — same frame set)

| Frame | t (s) | v6 | v7 | Δ |
|---:|---:|---:|---:|---:|
| 1609 | 53.633 | 11.66 | 11.63 | −0.03 |
| 1611 | 53.700 | 11.66 | 11.65 | −0.01 |
| 1612 | 53.733 | 11.70 | 11.71 | +0.01 |
| 1613 | 53.767 | 11.75 | 10.03 | **−1.72** |
| 1614 | 53.800 | 13.23 | 11.53 | **−1.70** |
| 1617 | 53.900 | 11.54 | 11.52 | −0.02 |
| 1618 | 53.933 | 11.41 | 11.42 | +0.01 |
| 1619 | 53.967 | 11.44 | 11.44 | 0.00 |
| 1620 | 54.000 | 11.70 | 11.72 | +0.02 |
| 1621 | 54.033 | 11.79 | 11.77 | −0.02 |
| 1622 | 54.067 | 11.72 | 11.71 | −0.01 |
| 1623 | 54.100 | 11.47 | 11.48 | +0.01 |
| 1624 | 54.133 | 11.52 | 11.51 | −0.01 |
| 1625 | 54.167 | 11.58 | 11.58 | 0.00 |
| 1626 | 54.200 | 11.57 | 11.57 | 0.00 |
| 1627 | 54.233 | 11.78 | 11.78 | 0.00 |
| 1628 | 54.267 | 11.85 | 11.85 | 0.00 |
| 1629 | 54.300 | 11.73 | 11.73 | 0.00 |
| 1630 | 54.333 | 11.60 | 11.61 | +0.01 |
| 1631 | 54.367 | 11.66 | 11.67 | +0.01 |
| 1632 | 54.400 | 11.62 | 11.63 | +0.01 |
| 1633 | 54.433 | 11.96 | 11.97 | +0.01 |
| 1634 | 54.467 | 11.80 | 11.80 | 0.00 |
| 1635 | 54.500 | 11.94 | 11.95 | +0.01 |
| 1636 | 54.533 | 11.55 | 11.54 | −0.01 |
| 1637 | 54.567 | 11.61 | 11.61 | 0.00 |
| 1638 | 54.600 | 11.47 | 11.47 | 0.00 |
| 1639 | 54.633 | 11.75 | 11.75 | 0.00 |
| 1640 | 54.667 | 11.47 | 11.46 | −0.01 |
| 1641 | 54.700 | 11.71 | 11.73 | +0.02 |
| 1642 | 54.733 | 11.57 | 11.57 | 0.00 |
| 1643 | 54.767 | 11.21 | 11.20 | −0.01 |
| 1644 | 54.800 | 11.01 | 11.01 | 0.00 |
| 1645 | 54.833 | 11.17 | 11.17 | 0.00 |
| 1646 | 54.867 | 11.23 | 11.23 | 0.00 |
| 1647 | 54.900 | 11.19 | 11.19 | 0.00 |
| 1648 | 54.933 | 11.46 | 11.46 | 0.00 |
| 1649 | 54.967 | 11.39 | 11.39 | 0.00 |
| 1650 | 55.000 | 11.21 | 11.21 | 0.00 |
| 1651 | 55.033 | 10.97 | 10.97 | 0.00 |
| 1652 | 55.067 | 11.17 | 11.17 | 0.00 |
| 1653 | 55.100 | 11.45 | 11.45 | 0.00 |
| 1654 | 55.133 | 11.50 | 11.50 | 0.00 |
| 1655 | 55.167 | 11.40 | 11.40 | 0.00 |
| 1656 | 55.200 | 11.29 | 11.29 | 0.00 |
| 1657 | 55.233 | 11.31 | 11.30 | −0.01 |
| 1658 | 55.267 | 11.41 | 11.41 | 0.00 |
| 1660 | 55.333 | 11.30 | 11.30 | 0.00 |
| 1661 | 55.367 | 11.29 | 10.53 | **−0.76** |
| 1662 | 55.400 | 14.11 | 13.66 | **−0.45** |
| 1665 | 55.500 | 11.24 | 11.24 | 0.00 |
| 1666 | 55.533 | 11.31 | 11.35 | +0.04 |
| 1667 | 55.567 | 11.16 | 11.15 | −0.01 |
| 1668 | 55.600 | 11.37 | 11.37 | 0.00 |
| 1669 | 55.633 | 11.31 | 11.31 | 0.00 |
| 1670 | 55.667 | 11.34 | 11.33 | −0.01 |

## 3. K128 anchors `a032__t53767` / `a032__t55367`

Both are `kind: "frame"`, `nearestGap: 1` in `anchors.json`. Current plates are in
`traced/anchors/`; the pre-K128 copies are in `studio/_k128_backup_v6/`.
JSON structure in both: `{w: 720, h: 1280, layers: [...]}` (unchanged canvas).

| Anchor | t / frame | Stored `anchors.json` (`mae` / `jsonKB`) | Plate JSON: backup → current | Layers: backup → current | Ref JPG: backup → current |
|---|---|---|---|---|---|
| `a032__t53767` | 53.767 / f1613 | 15.10 / 171.6 KiB | 175,701 B (171.6 KiB) → 189,131 B (184.7 KiB), +7.6% | 437 → **531** (+94, +21.5%) | 117,618 B → 108,228 B |
| `a032__t55367` | 55.367 / f1661 | 14.62 / 183.1 KiB | 187,516 B (183.1 KiB) → 240,056 B (234.4 KiB), +28.0% | 437 → **530** (+93, +21.3%) | 121,335 B → 106,660 B |

Detail from the JSON layer lists:

| Anchor | Distinct layer colors: backup → current | Path points: backup → current |
|---|---|---|
| `a032__t53767` | 392 → 470 | 16,667 → 17,439 |
| `a032__t55367` | 378 → 458 | 17,750 → 22,480 |

Staleness note: the stored `jsonKB` values (171.6, 183.1) match the **backup_v6**
file sizes exactly, and `episode.json`/`anchors.json` were built at 16:17:59,
before the current K128 plates landed on disk (JSON mtimes 2026-12-13 16:58:03,
ref JPGs 16:58:04). So the stored `mae`/`jsonKB` for these two anchors (and the
shot-32 block in §1) pre-date the K128 retrace — a data rebuild is needed for the
UI metadata to reflect the current plates. Stored `mae` (15.10 / 14.62) is also a
different quantity from the render-gate `mae_half` in §2 (11.75→10.03 / 11.29→10.53).

## 4. v6 → v7 delta for shot 32 (summary)

- The improvement is **entirely local to the two K128 anchors and their +1 neighbours**.
  Only four frames moved by > 0.05:

  | Frame | Anchor relation | v6 | v7 | Δ |
  |---:|---|---:|---:|---:|
  | **1613** | `a032__t53767` itself | 11.75 | 10.03 | **−1.72** |
  | **1614** | +1 frame after `a032__t53767` | 13.23 | 11.53 | **−1.70** |
  | **1661** | `a032__t55367` itself | 11.29 | 10.53 | **−0.76** |
  | **1662** | +1 frame after `a032__t55367` | 14.11 | 13.66 | **−0.45** |

- Shot-level effect: mean 11.3524 → 11.2771 (**−0.0753**), max 14.11 → 13.66 (−0.45),
  >12 count 2 → 1 (f1614 fixed; f1662 remains the shot max and sole >12 frame).
- **No change to the >10 problem:** still 56/62 frames > 10, same frame set,
  because the shot sits uniformly around 11.3–11.9. Even the retraced anchor frames
  stay just above the line (f1613: 10.03; f1661: 10.53). K128 bought targeted
  relief at f1613–1614 and f1661–1662, not a shot-wide shift — shot 32 remains
  well above the v6 global mean (7.68) and would need a denser/wider retrace,
  not just its two named anchors, to move the >10 count.
