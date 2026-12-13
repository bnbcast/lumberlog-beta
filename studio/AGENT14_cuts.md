# AGENT14 — cuts verification

**Verdict: PASS.** All cross-checks between `traced/cuts.txt`,
`traced/cuts_frames.txt`, and `studio/data/episode.json` agree exactly.
**Mismatched indices: none** (every mismatch list below is empty).

Scope: internal consistency only (files vs each other), not correctness of
scene detection against the source video. Verified with a small Python pass
(`float`/`int` parse, `json.load`, strict-increase and equality scans).

## Counts / indexing

| File | Entries | First | Last | Meaning |
|---|---|---|---|---|
| `traced/cuts.txt` | 110 | 1.433 | 177.733 | interior cut times only (no endpoints) |
| `traced/cuts_frames.txt` | 112 | 0 | 5390 | all boundaries = 0 + 110 interior + 5390 |
| `episode.json` `shots` | 111 | `i=0, startFrame=0, start=0.0` | `i=110, endFrame=5390, end=179.67` | 111 intervals between the 112 boundaries |
| `episode.json` `meta` | — | `shots=111` | `frames=5390, duration=179.67, fps=30.0` | consistent with the above |

So the hypothesised counts hold: 110 interior + 2 endpoints = 112 boundaries
→ 111 shots. The only apparent asymmetry is by design: `cuts.txt` omits the
0 / 179.67 endpoints, which `cuts_frames.txt[0]` / `[111]` and the episode
first/last shot supply. Reconstructed times `[0.0] + cuts + [179.67]` have
112 entries, matching `cuts_frames.txt` in length.

## Checks (all PASS)

1. **Monotonic (strictly increasing)** — `cuts.txt`: no index with
   `a[i] <= a[i-1]`. `cuts_frames.txt`: none either. All cuts are interior
   (`0 < c < 179.67`), all interior frames satisfy `0 < f < 5390`.
2. **Endpoints** — frames: first `0`, last `5390`. Time: first `0.0`,
   last `179.67` (episode). Note `5390 / 30 = 179.6666…`, which rounds to
   `179.67` at 2 dp; `round(179.67 * 30) = 5390`, so this is consistent.
3. **`round(cut * 30) == cutframe` for all** — compared `cuts[i]` against
   `cuts_frames[i+1]` (offset by the leading 0) for all 110 cuts:
   **0 mismatches**, i.e. `cuts_frames[1:-1] == [round(c*30) for c in cuts]`.
   No exact `.5` ties occur, so Python banker's rounding is irrelevant here.
4. **Shot frame counts** — consecutive diffs of `cuts_frames.txt`: 111
   intervals, sum = **5390** (= last − first), min = 2, max = 166.
   **No zero-length (or negative) shots.** Shortest is diff index 12
   (frames 651→653, shot `i=12`, 21.700→21.767 s, 2 frames); next shortest
   are 6 frames (shot 69) and 7 frames (shot 13).
5. **Episode contiguity** — for every shot `i>0`,
   `shots[i].startFrame == shots[i-1].endFrame`: **no gaps, no overlaps**.
   First `startFrame=0`, last `endFrame=5390`; `i` runs 0…110 with no
   gaps/dupes; `frames == endFrame − startFrame` for all 111 shots;
   `sum(frames) = 5390`; no zero/negative-length shots.
6. **Episode ↔ traced files (exact equality)** —
   `[shots[0].startFrame] + [s.endFrame for s in shots] == cuts_frames`
   (112 values, identical), and
   `[shots[0].start] + [s.end for s in shots] == [0.0] + cuts + [179.67]`
   (112 values, identical). Additionally,
   `round(start*30) == startFrame` and `round(end*30) == endFrame` hold for
   all 111 shots, and `duration == end − start` (within 1.5 ms) for all.

## Mismatched indices

None in any check: monotonic violations `[]`, `round()` mismatches `[]`,
episode contiguity breaks `[]`, `frames != endFrame−startFrame` `[]`,
boundary-list differences `[]`, time-list differences `[]`.
