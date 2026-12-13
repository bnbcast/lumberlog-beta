# AGENT12 — Pearson correlation recomputation

Source: `studio/data/episode.json` (`shots[]`, n=111; `episode.analysis.correlations`, v6)
Target: `shots[].mae.mean`
Method: one small numpy pass (`np.corrcoef`) over all 111 shots. No missing fields in the used keys.
Delta = recomputed − stored. Flag: |delta| > 0.02.

Metric definitions:
- edge density: `vis.edge`
- anchors/sec: `anchorCount / duration` (as instructed)
- brightness / motion / saturation / contrast / colorfulness: `vis.*`
- duration: `duration`
- maxGap: `maxGap` (stored correlation label: "max anchor gap")

| metric | stored r | recomputed r | recomputed (2dp) | delta (recomp. − stored) | flag |
|---|---:|---:|---:|---:|---|
| edge density | 0.83 | 0.826386 | 0.83 | -0.003614 | |
| anchors/sec (`anchorCount/duration`) | 0.57 | 0.523947 | 0.52 | -0.046053 | **FLAG >0.02** |
| brightness | 0.37 | 0.366409 | 0.37 | -0.003591 | |
| motion | 0.35 | 0.349977 | 0.35 | -0.000023 | |
| saturation | -0.15 | -0.145567 | -0.15 | +0.004433 | |
| contrast | -0.19 | -0.194709 | -0.19 | -0.004709 | |
| colorfulness | -0.22 | -0.221140 | -0.22 | -0.001140 | |
| duration | -0.20 | -0.196558 | -0.20 | +0.003442 | |
| maxGap | -0.43 | -0.429818 | -0.43 | +0.000182 | |

Verdict: 8 of 9 match the stored v6 values within rounding (all |delta| ≤ 0.0047). One flag: anchors/sec.

## Anchors/sec diagnostic (explains the flag)

- Using the instructed `anchorCount/duration`: r = 0.523947 → 0.52, delta −0.046053 vs stored 0.57. **Flagged.**
- Using the stored per-shot field `anchorsPerSec` directly: r = 0.569457 → 0.57, delta −0.000543 vs stored 0.57 (matches).
- The stored `anchorsPerSec` field does not equal `anchorCount/duration` in this file: max abs difference 8.25/sec; 51 of 111 shots differ by >0.05/sec (45 by >0.5/sec). E.g. shot 11: `anchorCount/duration` = 38.26 vs field 30.01.

So the stored 0.57 is consistent with the stored `anchorsPerSec` field, but not with `anchorCount/duration` recomputed from the current file. The stored field (or `anchorCount`) appears stale/inconsistent for a subset of shots; arithmetic on the other eight metrics reproduces exactly.
