# AGENT47 caption-timing vs quantization — v7 tail test

**Question.** `ANALYSIS_DEEP.md` (v5 era) claims 4 of the worst 12 frames were
caption-timing errors, not polygon failures. Does that hold on v6/v7 data?
Test: for every frame with `mae_half > 12` in `verify_all_v7.csv`, compute the
same-shot nearest *depicted-frame* anchor delta; count exact-frame plates
(delta 0) vs nearest > 0.

**Verdict (v7 tail, strict `>12`): 6 exact / 4 nearest>0 out of 10 — i.e.
60% quantization-verified, 40% timing-*plausible* (an upper bound, not a
caption-confirmed count).** The top 3 v7 frames are all exact-frame plates.
The v5 "4 of worst 12" caption subset does not carry over as a majority
cause; at most 4 of the 10 remaining tail frames could be timing-related,
and only a visual caption check on those 4 can confirm any of them.

## Method (exact port of `traced/densify_gate.py` `plan()`)

- `load_cutf()`: `cuts = [0.0] + cuts.txt + [179.67]`, `cutf` from
  `cuts_frames.txt` with `cutf[0]=0` (`densify_gate.py:20-24`).
- Shot of frame `f`: first `i` with `cutf[i] <= f < cutf[i+1]` (`:44`).
  Cross-check: derived shot == the CSV `shot` column for every `>12` frame
  in v5/v6/v7 (0 mismatches).
- Depicted frame of each anchor file `a{shot:03d}_*.json`
  (`anchor_frame()`, `:27-31`): suffix after last `_`, leading `_` stripped;
  `__t{ms}` → nominal `ms/1000` s; bare `{pct}` → `a + (b-a)*pct/100` s in
  shot seconds `[a,b)`; depicted frame = `round(tnom * 30)`.
- `delta = min |f - depicted|` over the same shot's depicted-frame set
  (the `have` set in `plan()`, `:46-47`); brackets/gaps from the sorted
  depicted frames (prev ≤ f, next ≥ f in-shot).
- Renderer equivalence: `render_video.py:46-59,92-100` selects the same-shot
  anchor minimising `|round(tnom*30)/30 - f/30|`, i.e. the identical
  depicted-frame nearest rule. Signed delta is therefore well-defined
  except on exact ties (both bracketing plates listed below).
- Threshold: strict `mae_half > 12` at CSV precision (matches gate logs;
  v7 has four frames at exactly 12.00 that are excluded).
- Current anchor filenames on disk (3,798 `a*.json`) are the set used for
  both v6 and v7 renders: both build logs report `anchors parsed=3798`,
  and v6→v7 changed plate *contents* only (K128 HQ-retrace in place,
  `README_PIPELINE.md:480-482,556-558`), not filenames.

Classification: **delta 0 ⇒ quantization** (an exact-frame plate exists and
is unique — a nearest-plate renderer must depict frame f, so timing is
excluded as the cause; only trace/encode error remains).
**delta > 0 ⇒ timing-plausible upper bound** (the rendered plate depicts a
different source frame, so a caption/motion change in between *could*
explain the error — not proof that the caption word differs).

## Historical control: why the v5 tail cannot be recomputed naively

`ANALYSIS_DEEP.md:92-111`: worst-12 caption-differing frames are 2139
(71.300 s, shot 40), 4372 (145.733 s, shot 90), 1256 (41.867 s, shot 24),
1765 (58.833 s, shot 34) — "four of the top twelve show a different caption
word" (`:94`).

At the v5 gate itself, however, **all 12** worst frames were delta>0:
`densify_gate_log.txt` records `gate >12.0: 168 frames; exact anchors 3;
new jobs 165`, and `densify_gate_mae.csv` (the 165 jobs) contains every
worst-12 frame (12/12). So in v5 the timing-plausible ceiling was 12/12,
of which visual inspection confirmed only 4/12 as caption-word changes —
delta>0 overcounts caption errors by design, and `densify_gate.py` then
added exact plates for those 165 frames (3,633 → 3,798 plates,
`README_PIPELINE.md:516-519`). Recomputing the v5 tail against *today's*
filenames trivially yields 168/168 delta 0 and is not a valid test; the
valid tests are v6/v7, whose renders used the current filename set.

## v7 tail: all frames with `mae_half > 12` (10 of 5,390)

Sorted by MAE desc. "Nearest depicted" lists both plates on a tie
(signed delta = nearest − frame). Gaps: `f−prev / next−f / next−prev`.

| # | Frame | t (s) | Shot | MAE | Nearest depicted (signed Δ) | \|Δ\| | Class | Bracket prev→next (gaps) | Nearest plate file(s) |
|---:|---:|---:|---:|---:|---|---:|---|---|---|
| 1 | 187 | 6.233 | 3 | 14.83 | 187 (0) | 0 | quantization | 186→187 (1/0/1) | `a003__t6233.json` |
| 2 | 656 | 21.867 | 13 | 14.18 | 656 (0) | 0 | quantization | 655→656 (1/0/1) | `a013__t21867.json` |
| 3 | 655 | 21.833 | 13 | 13.99 | 655 (0) | 0 | quantization | 654→655 (1/0/1) | `a013__t21833.json` |
| 4 | 1662 | 55.400 | 32 | 13.66 | 1661 (−1) / 1663 (+1) | 1 | timing-plausible | 1661→1663 (1/1/2) | `a032__t55367.json` / `a032__t55423.json` |
| 5 | 1258 | 41.933 | 24 | 13.45 | 1256 (−2) / 1260 (+2) | 2 | timing-plausible | 1256→1260 (2/2/4) | `a024__t41867.json` / `a024_50.json` |
| 6 | 159 | 5.300 | 3 | 12.38 | 158 (−1) / 160 (+1) | 1 | timing-plausible | 158→160 (1/1/2) | `a003__t5267.json` / `a003__t5323.json` |
| 7 | 2330 | 77.667 | 45 | 12.28 | 2330 (0) | 0 | quantization | 2329→2330 (1/0/1) | `a045__t77667.json` |
| 8 | 2331 | 77.700 | 45 | 12.28 | 2331 (0) | 0 | quantization | 2330→2331 (1/0/1) | `a045__t77700.json` |
| 9 | 3450 | 115.000 | 74 | 12.15 | 3449 (−1) / 3451 (+1) | 1 | timing-plausible | 3449→3451 (1/1/2) | `a074__t114967.json` / `a074__t115023.json` |
| 10 | 188 | 6.267 | 3 | 12.01 | 188 (0) | 0 | quantization | 187→188 (1/0/1) | `a003__t6267.json` |

Notes: every delta-0 plate above is the *only* file depicting that frame in
its shot (no duplicate-depicted ambiguity). Every delta>0 case is an exact
midpoint tie between the neighbouring plates, so the renderer's chosen
side (and hence any caption word shown) is not determined by the
depicted-frame set alone (`render_video.py:99` `min()` over glob order) —
either neighbour depicts a different source frame from f. Frame 1258 sits
in the widest bracket (gap 4; shot 24 has only 14 distinct depicted frames
over its 25 frames, 1248–1272).

Footnote on "worst 12": ranking by MAE, ranks 11–12 in v7 are frames at
exactly 12.00 (excluded by strict `>`): 56 (shot 1, Δ=3, nearest 59) and
3295 (shot 71, Δ=0). Including them would give 7 exact / 5 nearest>0.

## v6 comparison (same filename set, pre-K128 plate contents)

v6 tail: 19 frames `>12` → **7 delta 0 (36.8%) / 12 delta>0 (63.2%)**
(|Δ| distribution 0×7, 1×11, 2×1 [frame 1258]).

- Exact (7): 2331, 2330, 737, 187, 655, 656, 161 — precisely the v6 tail
  frames that were also `>12` in v5 (they received exact plates in the
  densify round and *still* fail), which independently corroborates the
  delta computation.
- Nearest>0 (12): 1258 (Δ2), 1662, 1614, 3450, 1245, 4520, 555, 159, 1485,
  1766, 504, 3083 (all Δ1).

v6→v7 transition (filenames unchanged; K128 retraced plates in place):
8 of the 12 delta>0 frames dropped to ≤12 on neighbour-plate quality alone
(504, 555, 1245, 1485, 1614, 1766, 3083, 4520), joining exact-plate frames
161 and 737 below threshold; the 4 delta>0 frames that persist are exactly
the v7 timing-plausible set (159, 1258, 1662, 3450). Conversely the exact
frames 187/655/656 *worsened* after retrace (12.32→14.83, 12.26→13.99,
12.26→14.18) and 188 crossed up (11.97→12.01) — quantization error on an
exact plate moves either way with recipe changes.

## Interpretation

1. **Timing vs quantization split for the v7 tail: 4 timing-plausible
   (ceiling) vs 6 quantization-verified, out of 10.** The v5-era claim
   (4 caption-timing of worst 12, visually confirmed) has *not* persisted
   as the dominant mode: after the densify round added exact plates, the
   residual tail is majority quantization, including the top 3 frames and
   the v7 maximum (187, 14.83, shot 3).
2. **Where a caption error can still hide:** only frames 1662, 1258, 159,
   3450 (Δ = 1, 2, 1, 1; all midpoint ties). Frame 1258 — two frames after
   v5's caption-flagged frame 1256 in the same sparse shot 24, bracket
   1256→1260 — is the single most caption-suspect v7 frame. Confirming any
   of the four requires the visual word check `ANALYSIS_DEEP` applied in
   v5; delta>0 alone overcounted by 3× there (12 ceiling vs 4 confirmed).
3. **Fixability differs by class.** `plan()`-style densify would add zero
   jobs for the 6 exact frames (plate already depicted-frame-exact) — they
   need retrace/recipe work, not more anchors. The 4 nearest>0 frames are
   one-plate densify candidates (adding the exact frame is feasible:
   bracket gaps are only 2–4 frames), and 8 v6 precedents show even
   neighbour-plate retrace can pull such frames under 12 without an exact
   plate — so they are not necessarily caption errors either.
