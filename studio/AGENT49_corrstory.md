# AGENT49 — Correlation story, in plain language

**Scope:** read-only. No page edits. This file explains what the correlations
already on record mean — and what they do not mean.

**Numbers:**

- Main correlations: `AGENT12_corr.md` — v6 stored values for 111 shots
  (`studio/data/episode.json`, `shots[].mae.mean` as the target;
  lower MAE = closer traced match). AGENT12 recomputed 8 of 9 to within
  rounding; see the anchors/sec footnote below.
- Partial correlations: `ANALYSIS_DEEP.md` §4, which reports e.g. max-gap
  **+0.15 after controlling for edge density**. Caution: those partials sit
  on that document's earlier (v5-era) raw values — edge +0.80,
  anchors/sec +0.49, max-gap −0.30 — so they are used here for the
  *sign-flip lesson*, not as fresh v6 partials.

## How to read an `r`

Pearson `r` runs from −1 to +1 for the 111 shots:

- **Sign** = direction. Positive: shots scoring higher on the metric tend to
  have higher MAE (a worse traced match). Negative: higher metric, lower MAE.
- **Magnitude** = how tightly the shots line up. As a rough yardstick only:
  ~0.1 is weak, ~0.3 is moderate, ~0.5 is strong, ~0.8 is very strong.
  Squaring `r` gives the share of shot-to-shot MAE variation that lines up
  linearly with that one metric (edge 0.83² ≈ 69%; anchors/sec 0.57² ≈ 32%;
  everything else below ≈ 18%).

Correlation is not causation, and every row below is a simple two-variable
line-up. Several metrics travel together, so rows are not independent levers
you can dial.

## The rows, one by one (v6, from AGENT12)

| Metric | r vs shot MAE | Plain reading |
|---|---:|---|
| Edge density | **+0.83** | **Very strong positive — the story.** The more fine detail in a shot (contours, thin lines, text, bars, crowd edges), the worse the traced match. That fits the method: the tracer flattens gradients and drops tiny contours, so error collects exactly where there is lots of edge to lose. |
| Anchors/sec | **+0.57** | **Strong positive on paper, misleading as a lever** — see the confounder section. Face-value reading would be "more plates, more error," which is backwards as advice. Dense plates were *sent to* hard shots. |
| Max anchor gap | **−0.43** | **Moderate negative on paper, also misleading.** Face value: shots with a bigger largest gap between plates have *lower* error. That does not mean bigger gaps help; it means big gaps were left in easy shots. Controlling for edge flips it to +0.15 (weak positive) — the intuitive direction, just small. |
| Brightness | +0.37 | **Weak-to-moderate positive.** Brighter shots miss a bit more: bright, flat areas (sky, pale walls) expose the flattening/banding, while darkness hides small quantization errors. Real but secondary to detail. |
| Motion | +0.35 | **Weak-to-moderate positive.** Faster-changing shots miss a bit more. The replay picks the nearest plate with no interpolation, so moving content is sampled coarsely. Also secondary. |
| Colorfulness | −0.22 | **Weak negative.** Slight tendency for more colourful shots to match a bit better in this episode. Small enough to treat as a side-effect of shot type, not a knob to turn. |
| Duration | −0.20 | **Weak negative.** Longer shots have slightly lower MAE. Waiting does not fix a frame; long shots in this cut just happen to be calmer/static ones, while short inserts carry more error per frame. Duration is a content proxy. |
| Contrast | −0.19 | **Weak negative.** Slight tendency the other way from brightness, at a size close to noise for storytelling purposes. Do not build a rule on it. |
| Saturation | −0.15 | **Weakest row.** Essentially "barely any linear relationship." Saturation is high almost everywhere in this episode; the residual problem is shape/detail loss, not colour loss. |

The three colour rows (saturation −0.15, contrast −0.19, colorfulness −0.22)
form one weak family pointing the same way — treat them as one small
side-note, not three separate findings.

## The big caveat: plate density encodes difficulty

Anchors/sec (+0.57) and max-gap (−0.43) cannot be read at face value,
because plates were not assigned at random. Densification rounds added
plates where simulated error was predicted to be high. So:

- Hard shots got **more plates per second** and **smaller gaps** — and still
  ended with higher MAE.
- Easy shots were left sparse — **big gaps**, low MAE.

That is why the two rows point in the "wrong" direction: they record *where
the tracer already knew trouble was*, like more firefighters at bigger fires
or more medicine given to sicker patients. Adding plates to a shot does not
cause its error; expected error caused the plates.

Two pieces of evidence in `ANALYSIS_DEEP.md` §4 back this up:

1. **The two density measures are near-inverses of each other**
   (anchors/sec vs max-gap, r = −0.78). They are two views of one allocation
   decision, not two independent discoveries.
2. **Controlling for edge density collapses/flips them.** On the
   ANALYSIS_DEEP (v5-era) scale, anchors/sec falls from +0.49 raw to
   **−0.04** once edge is held constant — i.e. nothing left, its raw signal
   was borrowed from edge/difficulty. Max-gap flips from −0.30 raw to
   **+0.15**: comparing shots of *similar* detail, a longer gap does hurt
   slightly, exactly as intuition expects — but the effect is weak. (v6 raw
   max-gap is −0.43; no v6 partial was recomputed here.)

Footnote on anchors/sec itself: AGENT12 flagged it as the one mismatch.
Stored **0.57** matches the stored per-shot `anchorsPerSec` field, but
recomputing `anchorCount/duration` from the current file gives **0.52**
(delta −0.046; 51 of 111 shots differ between the two definitions). Either
way it is a moderately strong positive *raw* correlation, and either way it
is confounded — the definitional wobble does not change the story.

## Flag: the "roughly 2×" line on the analysis page

`studio/analysis.html:834` (the correlation card's key-finding note) says, in
static text:

> edge density r = 0.80 — **roughly 2× the next signal**

Two problems, both flagged in `AGENT05_analysischeck.md`:

- The 0.80 is stale pre-hydration text (JS rewrites it to the v6 **0.83** at
  runtime), **but the "roughly 2×" tail is never rewritten**, so the wrong
  ratio persists at runtime.
- The arithmetic does not give 2×. The next-largest v6 correlation is
  anchors/sec at **0.57**, and 0.83 / 0.57 = **1.46×** — about one-and-a-half
  times, not roughly twice. (And that runner-up is itself the confounded
  density measure above, so even 1.46× flatters the comparison.)

Suggested replacement wording, for whoever owns the page (not applied here):
"edge density r = 0.83 — about 1.5× the next signal (anchors/sec, 0.57)".
No page edit was made in this task.

## Bottom line

In plain terms: **the trace loses detail where the picture has a lot of fine
detail** — edges, text, thin geometry, crowds (r = +0.83, the only dominant
signal). Brightness and motion add a smaller, secondary penalty (+0.37,
+0.35). Colour measures and shot duration barely move the needle
(|r| ≤ 0.22). And the two plate-density numbers (+0.57 anchors/sec,
−0.43 max-gap) mostly tell us where the tracer already spent effort because
a shot looked hard; once edge density is held constant, anchors/sec drops to
≈0 and max-gap flips to a weak +0.15. Spend future plates against *edge and
motion in hard frames* — do not chase the raw density correlations, and fix
the "roughly 2×" line to ≈1.46×.
