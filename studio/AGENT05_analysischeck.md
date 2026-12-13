# AGENT05 — analysis.html / analysis.js static-number cross-check

Scope: read-only. Compared every hardcoded episode number in `studio/analysis.html` (body, L654+) and fallback/hard-coded numbers in `studio/analysis.js` against `studio/data/episode.json`. No page edits, no browser. Anchor coverage/unique values additionally spot-checked against `data/anchors.json` (they are **not** in episode.json). CSS px sizes, SVG paths, and the 8/12 MAE tier thresholds are design/policy constants, not episode values, and are excluded except where noted.

## Reference: episode.json (v6, as read)

- meta: duration 179.67 s, frames 5390, shots 111, 1080×1920, fps 30.0, audio false, aspect 9:16, generated 2026-12-13
- gate v6: mean **7.68**, median **7.58**, p90 **10.82**, p99 **11.91**, max **14.86**, over20 **0**, over15 **0**, over12 **19** (i.e. strictly >12; frames.json: 5367 <12, 4 exactly 12.0, 19 >12)
- anchors (meta): **3798**; per shot 3798/111 = **34.2**; per sec 3798/179.67 = **21.1**
- analysis.duration: median 1.43 s, mean 1.62 s; maeHistogram 8 bins; durationHistogram 6 bins, modal `1-2s` = 61
- correlations: edge density **0.83**, anchors/sec **0.57**, brightness **0.37**, motion **0.35** (next after edge is 0.57 → edge/next = 1.46×)
- top shots by mae.mean: #33 (i=32) **11.35**, #72 (i=71) **11.31**; no shot mean ≥12
- worst: 24 frames, #1 frame **2331** @ 14.86, #24 @ 11.99 → range 11.99–14.86
- palette: 8 colours, shares sum to 100.1 (1-dp rounding)
- scenes: 17 runs (i 0–16)
- maxGap over shots: median 4, mean 4.3 (4.315)
- anchors.json (for coverage only): 3798 entries, 3465 `frame` + 333 `batch`, 3600 unique frames → 66.8% coverage

Legend: **MATCH** = equals episode.json value (to shown precision). **MISMATCH** = differs.
**HYDRATED** = JS overwrites that element at runtime (static value only seen pre-hydration / no-JS / JS-error).
**STATIC-ONLY** = no JS updates it; wrong/stale value persists at runtime — these are the priority fixes.
**V7-STALE** = correct for v6 but hard-coded, so will go wrong on v7 rebuild unless changed or hydrated.

## A. MISMATCHES THAT PERSIST AT RUNTIME (static-only, priority)

| Where | Static text | Episode value | Verdict |
|---|---|---|---|
| html:758 Deliverable card sub | `TRACED FINAL · v5` | gate v6 | **MISMATCH / V7-STALE** — no id, never hydrated |
| html:804 §02 secMeta chip | `Gate v5 · per-shot Pearson r` | gate v6 | **MISMATCH / V7-STALE** — no id, never hydrated |
| html:905 §05 secSub | `the 3,633 traced plates` | 3798 | **MISMATCH / V7-STALE** — no id (JS only fixes the anchor-card h3) |
| html:834 corrKeyNote tail | `— roughly 2× the next signal` (the `<b>` 0.80 is fixed by js:289 to 0.83 at runtime) | 0.83 / 0.57 = 1.46× | **MISMATCH (ratio wrong even at runtime)** |
| js:394 findings template (runtime-generated) | hard-coded `<b>0 frames pass 20</b>` (not `g.over20`) | over20 = 0 | MATCH for v6, **V7-STALE**; inconsistent with the >20 chip at js:407 which does use `g.over20` |
| js:356 shotMaeNote template | hard-coded claim `No shot mean crosses 12` | max shot mean 11.35 | MATCH for v6, **V7-STALE** (asserted, not checked) |

## B. HTML static numbers — full inventory

### Hero / summary cards (html:684–759)

| Line | Static | Episode / derived | Verdict | JS hydration |
|---|---|---|---|---|
| 671 specChip | 1080×1920 · 30 fps · video-only | 1080×1920, 30.0, audio false | MATCH | js:137 rewrites |
| 684 eyebrow gateVersion | **v5** | v6 | **MISMATCH** | js:136 rewrites |
| 686 heroShots / heroFrames | 111 / 5,390 | 111 / 5390 | MATCH | js:138–139 |
| 686 heroMean | **7.86** | 7.68 | **MISMATCH** | js:140 |
| 688 heroDuration | 179.67 s | 179.67 | MATCH | js:141 |
| 689 colour runs | 17 colour-similarity runs | 17 scenes | MATCH, **STATIC-ONLY / V7-STALE** (no id) |
| 690 heroPlates | **3,633** | 3798 | **MISMATCH** | js:142 |
| 691 | 1080×1920 · 30 fps | same | MATCH, STATIC-ONLY / V7-STALE (no id) |
| 697 heroQueue | **168** | over12 = 19 | **MISMATCH** | js:143 |
| 698 heroQueuePct | **3.1%** | 19/5390 = 0.4% (1 dp) | **MISMATCH** | js:144 |
| 700 heroOver20 | 0 | 0 | MATCH | js:145 |
| 701 heroOver15 | **2** | 0 | **MISMATCH** | js:146 |
| 702 heroOver12 | **168** | 19 | **MISMATCH** | js:147 |
| 711 sumRuntime | 179.67 | 179.67 | MATCH | js:149 |
| 712 sumRuntimeSub | 02:59.670 · 5,390 @ 30 fps | 179.67 s = 2:59.670 | MATCH | js:150 |
| 715 shots miniMeta | 17 COLOUR RUNS | 17 scenes | MATCH, STATIC-ONLY / V7-STALE |
| 716 sumShots | 111 | 111 | MATCH | js:151 |
| 717 sumShotsSub | median 1.43 s · mean 1.62 s | 1.43 / 1.62 | MATCH | js:152 |
| 721 sumFrames | 5,390 | 5390 | MATCH | js:153 |
| 722 sumFramesSub | 179.67 s · every frame gated | 179.67 | MATCH | js:154 |
| 726 sumPlates | **3,633** | 3798 | **MISMATCH** | js:155 |
| 727 sumPlatesSub | **32.7 avg/shot · 20.2/sec** | 34.2 · 21.1 | **MISMATCH** | js:156 |
| 731 gate tier chip | excellent · half-res | mean 7.68 <8 → excellent | MATCH | js:171–175 |
| 733 sumGateMean | **7.86** | 7.68 | **MISMATCH** | js:157 |
| 735 sumGateMedian | **7.74** | 7.58 | **MISMATCH** | js:158 |
| 736 sumGateP90 | **11.13** | 10.82 | **MISMATCH** | js:159 |
| 737 sumGateP99 | **13.46** | 11.91 | **MISMATCH** | js:160 |
| 738 sumGateMax | **15.53** | 14.86 | **MISMATCH** | js:161 |
| 741 sumGateSub | **gate v5** · 360×640 · 5,390 frames | v6 · 5390 frames | **MISMATCH (v5)**; frames MATCH; 360×640 not in episode.json (see §D) | js:162 |
| 747 sumOver20 | 0 | 0 | MATCH | js:163 |
| 748 sumOver15 | **2** | 0 | **MISMATCH** | js:164 |
| 749 sumOver12 | **168** | 19 | **MISMATCH** | js:165 |
| 751 sumTailSub | **168 / 5,390 · 3.1%** | 19 / 5390 · 0.4% | **MISMATCH** | js:166 |
| 756 sumDeliver | 1080×1920 | 1080×1920 | MATCH | js:167 |
| 757 | 30 fps · no audio · 9:16 | 30.0, audio false, 9:16 | MATCH, STATIC-ONLY / V7-STALE |
| 758 | **v5** (see §A) | v6 | **MISMATCH, STATIC-ONLY** |

### Timeline / charts (html:762–839)

| Line | Static | Episode / derived | Verdict | JS hydration |
|---|---|---|---|---|
| 768 §01 secSub | all 5,390 frames; 24 worst frames | 5390; worst len 24 | MATCH, STATIC-ONLY / V7-STALE (worst count) |
| 781 chartLead | mean 7.68 / max 14.86; 360×640 half-res | 7.68 / 14.86 | MATCH, **STATIC-ONLY / V7-STALE** (no id — one of the few hero-side numbers already updated to v6 in source) |
| 785 canvas aria-label | 5,390 frames | 5390 | MATCH, STATIC-ONLY |
| 790 tlRange | 0.000–179.667 s · 5,390 | meta 179.67; JS writes 179.670 (toFixed(3)) | frames MATCH; duration differs 0.003 s from JS/meta rounding — trivial | js:169 rewrites |
| 804 | **Gate v5** (see §A) | v6 | **MISMATCH, STATIC-ONLY** |
| 809 dist head | 5,390 frames · 8 bins | 5390; maeHistogram len 8 | MATCH, STATIC-ONLY / V7-STALE |
| 811 distNote | 99.6% ≤12; 19 pass 12; 0 pass 20 | >12 = 19 → ≤12 = 99.647% → 99.6% | MATCH (note: 4 frames are exactly 12.0, so "<12" would be 5367) | js:343–344 rewrites to under/at/above split |
| 815 dur head | 111 shots · 6 bins | 111; durationHistogram len 6 | MATCH, STATIC-ONLY |
| 817 durNote | 61 of 111 shots between 1–2 s | 1-2s bin = 61 | MATCH | js:348–350 (modal bin) |
| 821 shotMae head | SHOT 001–111 · gate mean 7.68 | 111; 7.68 | MATCH, **STATIC-ONLY / V7-STALE** |
| 823 shotMaeNote | Peak shot 33 at **11.38**; no shot mean crosses 12 | shot #33 mean **11.35**; max <12 true | **MISMATCH (11.38 vs 11.35)**; second clause MATCH | js:352–356 rewrites (33 @ 11.35, #72 @ 11.31) |
| 829 visNote | brightness **0.33**, motion **0.32** | 0.37 / 0.35 | **MISMATCH** | js:362–364 |
| 833 corr head | 111 SHOTS | 111 | MATCH, STATIC-ONLY |
| 834 corrKeyNote | edge r = **0.80**; ~2× next | 0.83; 1.46× | **MISMATCH** both | js:289 fixes `<b>` only; "2×" tail persists (§A) |
| 836 corrFoot | n = 111 | 111 | MATCH, STATIC-ONLY |

### Shot explorer (§03, html:841–883) — all MATCH
847 secSub "All 111 shots"; 858 shotCount "111 of 111"; 863 table caption "All 111 shots" — all = 111. STATIC-ONLY (count chip is hydrated at js:525). V7-STALE if shot count changes.

### Worst frames (§04, html:885–897)

| Line | Static | Episode | Verdict |
|---|---|---|---|
| 891 secSub | 24 highest-MAE frames | worst len 24 | MATCH, STATIC-ONLY / V7-STALE |
| 891 secSub | ×3 amplification (diff mode) | not in episode.json | UNVERIFIABLE from episode.json |
| 894 secMeta chip | Top 24 · 11.99–14.86 MAE | min 11.99, max 14.86, len 24 | MATCH | js:330–331 rewrites from worst[] |

### Palette & anchors (§05, html:899–945)

| Line | Static | Episode / derived | Verdict | JS hydration |
|---|---|---|---|---|
| 905 secSub | **3,633** plates (see §A) | 3798 | **MISMATCH, STATIC-ONLY** |
| 917 palette miniMeta | 8 COLORS · Σ 100% | 8 colours; shares sum 100.1 | MATCH (100% nominal; 0.1 rounding) | — (palette bars themselves data-driven, js:180ff) |
| 927 anchorCard h3 | **3,633** plates for 5,390 frames | 3798 / 5390 | **MISMATCH (plates)** | js:226 |
| 931 anchorTotal | **3,633** | 3798 | **MISMATCH** | js:219 |
| 932 anchorAvg / anchorRate | **32.7 / 20.2** | 34.2 / 21.1 | **MISMATCH** | js:220–221 |
| 934 anchorMedianGap | 4f | median maxGap 4 | MATCH | js:222 |
| 935 anchorMeanGap | **5.0f** | mean maxGap 4.3 | **MISMATCH** | js:223 |
| 936 anchorUnique | **3,435** | anchors.json: 3600 unique (not in episode.json) | **MISMATCH** vs anchors.json | js:230–234 |
| 939 anchorCoverage | **63.7%** | 3600/5390 = 66.8% | **MISMATCH** | js:235 |
| 940 anchorCoverageBar width | 63.7% | 66.8% | **MISMATCH** | js:237 |
| 941 coverageNote | 1 plate / 1.48 frames; **3,300** frame + 333 batch | 5390/3798 = 1.42; 3465 frame + 333 batch | **MISMATCH** (1.48 & 3,300 stale; 333 batch MATCH) | js:238–240 rewrites whole note |

### Findings + lever + caveat + footer (html:947–1009)

| Line | Static | Episode / derived | Verdict | JS hydration |
|---|---|---|---|---|
| 962 findings ¶1 | edge r **0.80**, anchors/sec **0.49**, brightness **0.33**, motion **0.32** | 0.83 / 0.57 / 0.37 / 0.35 | **MISMATCH ×4** | js:386–392 renderFindings replaces body |
| 963 findings ¶2 | 99.6% ≤12; 0 pass 20; 0 pass 15; 5,390-frame mean 7.68, median 7.58 | 99.647%→99.6; 0; 0; 5390; 7.68; 7.58 | MATCH ×6 | js:393–396 (runtime derives %/mean/median/over15; "0 pass 20" hard-coded, §A) |
| **964 findings ¶3 (findings %)** | K128+ retrace of **19** frames >12; **0.4%** of cut | over12 19; 0.35%→0.4% (1 dp) | **MATCH** | js:397–398 derives both |
| 966 fChip edge | r **0.80** | 0.83 | **MISMATCH** | js:403 |
| 967 fChip anchors/sec | **0.49** | 0.57 | **MISMATCH** | js:404 |
| 968 fChip motion | **0.32** | 0.35 | **MISMATCH** | js:405 |
| 969 fChip >12 | **168** | 19 | **MISMATCH** | js:406 |
| 970 fChip >20 | 0 | 0 | MATCH | js:407 |
| 977 leverCount | 19 frames >12 | 19 | MATCH | js:168 |
| 978 lever text | "rest already clears 12" | 5371 ≤12 | MATCH (qualitative) | — |
| 980–982 leverRows | >20 **0**, >15 **0**, >12 **19** | 0 / 0 / 19 | MATCH, **STATIC-ONLY / V7-STALE** — no ids; only leverCount (977) is hydrated |
| 984 leverLink href | frame=2331 | worst #1 = 2331 | MATCH | js:325 rewrites to worst[0] |
| 997 caveat | 0 frames above 20; gate **v6**; 5,390 frames; 360×640 | 0; v6; 5390 | MATCH, STATIC-ONLY / V7-STALE (720×1280 ref: see §D) |
| 1005 footer | Gate **v6** · 5,390 frames · generated **2026-12-13** | v6; 5390; 2026-12-13 | MATCH, **STATIC-ONLY / V7-STALE** (version + date will stale on v7) |
| 1007 footer worst link | frame=2331 | worst #1 = 2331 | MATCH, **STATIC-ONLY / V7-STALE** (no id; unlike leverLink it is never JS-updated) |

## C. analysis.js hard-coded numbers (fallbacks & fixed claims)

| Line | Hard-coded | Episode value | Verdict |
|---|---|---|---|
| js:9 `FPS = 30` | 30 | 30.0 | MATCH; redundant constant, V7-STALE if fps changes (timeline tip uses it, never reads meta.fps) |
| js:362–363 visNote fallbacks | brightness `?? 0.33`, motion `?? 0.32` | 0.37 / 0.35 | **MISMATCH (fallback-only)** — dead while correlations present |
| js:378–381 findings fallbacks | edge `?? 0.80`, anchors/sec `?? 0.49`, brightness `?? 0.33`, motion `?? 0.32` | 0.83 / 0.57 / 0.37 / 0.35 | **MISMATCH (fallback-only)** |
| js:383–384 shot fallbacks | shotA 33, shotB 72 | #33 / #72 | MATCH (coincidentally current top-2) |
| js:400–401 shot fallbacks | 11.38 / 11.29 | 11.35 / 11.31 | **MISMATCH (fallback-only)** |
| js:394 | `0 frames pass 20` literal | 0 | MATCH v6, V7-STALE (§A) |
| js:356 | `No shot mean crosses 12` literal | true (max 11.35) | MATCH v6, V7-STALE |
| js:897, js:988 | axis ticks `[1,20,40,60,80,100,111]` | 111 shots | MATCH v6, V7-STALE if shot count changes |
| js:1145–1149 | timeline ticks `0…180 step 30` | duration 179.67 | MATCH-ish v6 (180 tick clamped to duration), V7-STALE if duration passes 180 s |
| js:802/1013 etc. | chart maxY 13 / 16, tier ticks 0/4/8/12/16 | policy scales, not data | n/a (not episode values) |

Everything else numeric in analysis.js is derived from episode/frames/anchors at runtime (hydrateSummary js:128ff, hydrateAnchors js:214ff, renderCorrelations js:251ff, renderWorst js:293ff, renderFindings js:372ff, hydrateNotes js:336ff).

## D. Not verifiable from episode.json (flagged, not counted as mismatches)

- html:741/781/997 `360×640 half-res`, html:997 `720×1280 reference` — internally consistent (360×640 = half of 720×1280) but neither resolution is in episode.json (meta is 1080×1920 final). V7-STALE if gate resolution changes.
- html:891 `×3 amplification` diff-mode claim — not in episode.json.
- js:308 worst img `width=680 height=424` (and css aspect-ratio html:423) — thumbnail dims, not in episode.json.
- html:941-derived unique/coverage/frame-vs-batch split (936/939/940) — requires anchors.json; cross-checked there above (3600 unique, 3465+333).

## E. Episode.json internal note (affects page consistency)

maeHistogram bin `12-15` = **23** counts frames **≥12** (includes the 4 frames at exactly 12.0), while gate.over12 = **19** counts **>12**. The dist chart (js:670ff) draws the histogram bar as 23 while every card says 19. Not an HTML static error, but "19 pass 12" (html:811) is only true under the strict->12 reading.

## F. Summary counts

- §A runtime-persistent mismatches: **4** (html:758 v5, html:804 v5, html:905 3,633, html:834 "2×") + 2 js hard-coded claims that are correct only for v6.
- Hydrated-at-runtime static mismatches (wrong only pre-hydration/no-JS): hero mean/plates/queue/pct/over15/over12, all five gate-card figures + v5 sub, plates avg/rate, tail sub, shotMaeNote 11.38, visNote 0.33/0.32, corrKeyNote 0.80, anchor stats (total/avg/rate/meanGap/unique/coverage/note), findings ¶1 correlations + chips (0.80/0.49/0.32/168).
- MATCH (v6) but STATIC-ONLY → will silently go stale on v7: html:689 (17 runs), 715, 757–758 area, 768, 781, 804, 809, 815, 821, 847/863, 891, 917, 980–982 lever rows, 997 caveat, 1005 footer, 1007 footer link; js:394, js:356, js:897/988/1145, js:9.
- Already-correct-for-v6 statics worth noting as done: html:781 (7.68/14.86), 811, 894 (11.99–14.86), 963–964 (incl. findings % 0.4%), 977/980–982 lever (19/0/0), 997/1005 (v6).
