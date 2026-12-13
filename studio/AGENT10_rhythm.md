# AGENT10 — Rhythm / Duration Verification

Source (read-only): `studio/data/episode.json` — `shots[]` (`duration`, `start`, `i`).
Compared against: `analysis.duration` and `analysis.durationHistogram` in the same file.
Method: one small Python pass over `shots[]` (111 shots); durations taken as stored, starts as stored.
Cuts per window = shots whose `start` falls in the window (window is `[start, end)`). Fixed windows are aligned to t=0.

## Recomputed duration stats vs stored (`analysis.duration`)

| Stat | Recomputed | Stored | Diff (recomputed − stored) | Verdict |
|---|---:|---:|---:|---|
| count | 111 | — (not stored) | — | — |
| total | 179.670 s | 179.67 | 0.000 | match |
| mean | 1.618649 s | 1.62 | −0.001351 | match (2 dp rounding) |
| median | 1.433 s | 1.43 | +0.003000 | match (2 dp rounding) |
| min | 0.067 s | 0.07 | −0.003000 | match (2 dp rounding) |
| max | 5.534 s | 5.53 | +0.004000 | match (2 dp rounding) |

Sum of `shots[].duration` = 179.670 s = last shot end (179.670). Stored values are the recomputed values rounded to 2 decimal places.

## Histogram (`analysis.durationHistogram`, buckets as stored: `[lo, hi)`, `5s+` = ≥5)

| Bucket | Stored | Recomputed | Match |
|---|---:|---:|---|
| 0–0.5s | 4 | 4 | ✓ |
| 0.5–1s | 22 | 22 | ✓ |
| 1–2s | 61 | 61 | ✓ |
| 2–3s | 13 | 13 | ✓ |
| 3–5s | 8 | 8 | ✓ |
| 5s+ | 3 | 3 | ✓ |
| **Total** | **111** | **111** | ✓ |

## Cuts per 30 s window (fixed, shots starting in window)

| Window | Shots (indices) | Shots/min equiv. |
|---|---:|---:|
| [0,30) | 18 (0–17) | 36.0 |
| [30,60) | 17 (18–34) | 34.0 |
| [60,90) | 20 (35–54) | 40.0 |
| [90,120) | 21 (55–75) | 42.0 |
| [120,150) | 16 (76–91) | 32.0 |
| [150,180) | 19 (92–110) | 38.0 |

Total = 111. (Cuts excluding the opening shot at t=0: 17 in the first window; all other windows as above.)
Slowest 30 s stretch: [120,150) with 16 shots. Fastest: [90,120) with 21 shots.

## Fastest / slowest 10 s window

Fixed 10 s buckets (aligned to t=0):

| Extreme | Window | Shots | Indices |
|---|---|---:|---|
| Fastest | [100,110) | 9 | 63–71 |
| Slowest | [140,150) | 3 | 89–91 |
| Next slowest | [110,120) | 4 | 72–75 |

Sliding 10 s windows (shot-aligned `[start_i, start_i+10)`, window fully inside the timeline):

- **Fastest: 10 shots** — windows starting at 99.700 (shot 62), 100.867 (63), 102.833 (64), and 103.933 (65).
- **Slowest: 3 shots** — window starting at 146.200 (shot 91), i.e. [146.200, 156.200) containing shots 91–93.
  (The trivial 1-shot window at the final shot, start 177.733, is excluded: it extends past the end of the timeline.)

## Shortest 5 shots

| # | Shot `i` | Start (s) | Duration (s) |
|---:|---:|---:|---:|
| 1 | 12 | 21.700 | 0.067 |
| 2 | 69 | 108.700 | 0.200 |
| 3 | 13 | 21.767 | 0.233 |
| 4 | 68 | 108.300 | 0.400 |
| 5 | 41 | 71.733 | 0.500 |

## Longest 5 shots

| # | Shot `i` | Start (s) | Duration (s) |
|---:|---:|---:|---:|
| 1 | 75 | 115.933 | 5.534 |
| 2 | 34 | 56.600 | 5.433 |
| 3 | 93 | 152.133 | 5.034 |
| 4 | 91 | 146.200 | 4.533 |
| 5 | 89 | 140.867 | 3.900 |

## Mismatch verdict

**No mismatches.** `analysis.duration` (mean/median/min/max/total) reproduces exactly from `shots[].duration` up to the stored 2 dp rounding, and all six `analysis.durationHistogram` buckets match the recomputed counts exactly (total 111 = 111). Nothing to flag.
