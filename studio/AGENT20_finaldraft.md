# AGENT20 — Final comparison report (DRAFT, singular source of truth)

**Status:** Draft for parent promotion. Every number below was recomputed or
transcribed from files in this workspace on 2026-12-13 — nothing was copied
from prose summaries without checking the underlying CSV/log. Where a file
does not contain a finished measurement, this draft says
**PENDING verification** instead of quoting a value.

**How to cite this draft:** cite the table in §2 for traced versions and the
raster gate, cite §4 for file specs, and cite §6 for anything not yet
measured. Older prose pages listed in §6 (P3) are stale where they conflict
with the CSVs/logs cited here.

---

## 1. What each number measures (read this before comparing numbers)

Two different comparisons exist in this workspace. They have different
references, different resolutions, and different denominators. **They must
not be mixed in one ranking.**

### 1A. Official half-res gate — vs the 720 master (`frames_all`)

- Script: `traced/verify_all.py`.
  Docstring: *"Exhaustive verification: EVERY frame of an MP4 vs source
  frames_all (half-res MAE)."*
- For every frame `f = 0…5389` (5,390 frames, 30 fps, 179.67 s):
  - candidate MP4 frame is resized to **360×640**;
  - source frame `traced/frames_all/<f+1:05d>.jpg` is resized to **360×640**;
  - per-frame MAE = mean absolute pixel/channel difference on the 0–255 scale.
- `traced/frames_all/` is 5,390 one-indexed JPGs extracted by
  `traced/extract_frames.py` from **`originals/captain_instant_original.mp4`
  (720×1280)** at JPEG quality 95. It is **not** `videoplayback.mp4`.
- CSV column name in every gate file: `mae_half`
  (columns: `frame,t,shot,mae_half`). Values in the CSVs are stored rounded
  to 2 decimal places; means recomputed in §2 are means of that stored
  column, using NumPy percentile (the same function `verify_all.py` uses).
- Consequence: both sides are downscaled to 360×640 (candidate 1080×1920 →
  360×640; source 720×1280 → 360×640), so this gate is **optimistic versus a
  full-resolution comparison** — small-scale encode/trace differences are
  averaged away. It is, however, exhaustive (all 5,390 frames, no sampling)
  and like-for-like across v5/v6/v7/raster.

### 1B. Full-res vs the 1080 reference (`videoplayback.mp4`)

- Script: `studio/verify_vs_ref.py`.
  Docstring: *"Exhaustive frame-aligned MAE of an MP4 vs videoplayback.mp4
  (1080x1920 ref). Reports full-res and half-res (360x640) stats."*
- It compares a candidate frame-aligned at native **1080×1920** against
  **`videoplayback.mp4` (1080×1920)**, and also reports a `half360` variant
  where both sides are resized to 360×640.
- **Status: no finished exhaustive output from this script was found in the
  workspace for any version** (no `fullres1080 …` summary log/CSV for
  v5/v6/v7/raster). The only candidate artefact is the incomplete raster-ref
  log in §3.4. Therefore **all full-res-vs-`videoplayback.mp4` numbers are
  PENDING verification** (§6, P1–P2). Do not substitute the §1A half-res gate
  numbers as if they were §1B numbers.

### 1C. Why the two references give different "lossless" answers

The raster file is built from the 720 master (§5), upscaled to 1080×1920.
Versus that same 720 master (gate §1A) it can be near-zero. Versus the native
1080 reference (§1B) it cannot be zero: a 720→1080 upscale plus a different
source encode/range (see §5: reference is limited-range `tv`/bt709
`yuv420p`; raster is full-range `pc` `yuvj444p`) guarantees a non-zero
difference even if the raster encode step itself were mathematically
lossless. The exact §1B magnitude for the raster is **PENDING verification**
— see §3.4 and §6 P1.

---

## 2. Headline verified results (half-res gate, §1A)

n = 5,390 frames for every row. "Mean (exact)" is recomputed from the stored
`mae_half` column to 4 dp; all other columns are the 2-dp values both
recomputed from the CSV and printed in the corresponding log (where a log
exists).

| Version | Mean (exact, from CSV) | Mean (2 dp) | Median | p90 | p99 | Max | >20 | >15 | >12 | ≤12 share | Source artefact |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Traced v5 | **7.8560** | 7.86 | 7.74 | 11.13 | 13.46 | 15.53 | 0 | 2 | 168 | 96.88% (5,222/5,390) | `traced/anchors/verify_all_v5.csv` (recomputed) |
| Traced v6 | **7.6829** | 7.68 | 7.58 | 10.82 | 11.91 | 14.86 | 0 | 0 | 19 | 99.65% (5,371/5,390) | `traced/anchors/verify_all_v6.csv`; `traced/verify_v6_log.txt` |
| Traced v7 | **7.6766** | 7.68 | 7.57 | 10.81 | 11.87 | 14.83 | 0 | 0 | 10 | 99.81% (5,380/5,390) | `traced/anchors/verify_all_v7.csv`; `traced/verify_v7_log.txt` |
| Lossless raster (vs 720 master gate) | **0.5346** | 0.53 | 0.48 | 0.89 | 1.40 | 1.65 | 0 | 0 | 0 | 100.00% (5,390/5,390) | `traced/anchors/verify_raster_gate.csv`; `traced/verify_raster_gate_log.txt` |
| Lossless raster vs 1080 ref (§1B) | — | — | — | — | — | — | — | — | — | — | **PENDING verification** (§3.4, §6 P1) |

Reading the traced progression honestly:

- **v5 → v6:** mean 7.8560 → 7.6829 (−0.1731); frames >12 fall 168 → 19;
  frames >15 fall 2 → 0; max 15.53 → 14.86. This is a real tail improvement,
  not just a mean shift.
- **v6 → v7:** mean 7.6829 → 7.6766 (−0.0063, i.e. **unchanged at 2 dp:
  7.68 → 7.68**); median 7.58 → 7.57; frames >12 fall 19 → 10; max
  14.86 → 14.83. The v7 gain is in the tail count, not the mean. Do not
  claim a mean improvement beyond the 4-dp figure.
- **Raster gate vs traced:** mean 0.5346 is roughly 14× lower than traced
  v7 (7.6766) on the *same* §1A gate. That gap is the structural cost of the
  reusable traced-plate method (see §4) — the raster file stores bitmap
  frames instead of reusable vector plates, at ~7.3× the file size of v6
  (§5). It is a different deliverable class, not a traced "version".

Note on v5 corroboration: there is no `traced/verify_v5_log.txt` in the
workspace. The v5 row above is recomputed from `verify_all_v5.csv` and
matches `traced/README_PIPELINE.md` lines 441–443 (mean 7.86, median 7.74,
p90 11.13, p99 13.46, max 15.53, 2 >15, 168 >12).

---

## 3. Exact log lines (transcribed verbatim)

All `*_log.txt` files in `traced/` are UTF-16LE text; lines below are the
exact summary lines decoded from those files.

### 3.1 Traced v6 — `traced/verify_v6_log.txt`

```
frames=5390 mean=7.68 median=7.58 p90=10.82 p99=11.91 max=14.86 over20=0 over15=0 over12=19
```

### 3.2 Traced v7 — `traced/verify_v7_log.txt`

```
frames=5390 mean=7.68 median=7.57 p90=10.81 p99=11.87 max=14.83 over20=0 over15=0 over12=10
```

### 3.3 Lossless raster vs 720 master gate — `traced/verify_raster_gate_log.txt`

```
frames=5390 mean=0.53 median=0.48 p90=0.89 p99=1.40 max=1.65 over20=0 over15=0 over12=0
```

Recomputed from `traced/anchors/verify_raster_gate.csv` (5,390 rows,
`mae_half`): mean **0.5346**, median 0.48, p90 0.89, p99 1.4011,
max 1.65, over12/over15/over20 = 0/0/0 — consistent with the log line above.
Worst gate frame in the log: frame 1633 (t=54.433, shot 32) at 1.65. This is
*near*-zero versus the master; it is not 0.00 (see §4).

### 3.4 Lossless raster vs 1080 reference — `traced/verify_raster_ref_log.txt` — INCOMPLETE

The file exists (38 bytes, UTF-16LE) but contains **only** these three
progress lines and **no summary line**:

```
1000
2000
3000
```

There is no `verify_raster_ref.csv` anywhere in the workspace (globbed).
**Therefore the raster-vs-1080-ref result is PENDING verification.** No
mean/median/percentile/max for that comparison is quoted in this draft.

> Upstream tasking mentioned an expected raster-vs-1080-ref mean of ~5.5.
> That figure could **not** be traced to any log or CSV in this workspace at
> draft time, so it is deliberately **not adopted here as a measurement**.
> It is recorded only as an unverified expectation to confirm or refute by
> completing the run (§6, P1). The *mechanism* (720→1080 upscale + different
> encode/range ⇒ non-zero vs the native 1080 ref) is sound; the magnitude
> is unmeasured in-file.

---

## 4. Honest "1:1" statement

**Traced versions (v5/v6/v7): 1:1 in edit, not 1:1 in pixels. No
pixel-exact claim is made or should be implied.**

- "1:1" for the traced engine means the same cuts, timing, framing,
  palette, captions and readable beats replayed from posterized vector
  plates — the definition already used in `traced/README_PIPELINE.md`
  (line 447: *"Pixel-exact (0 MAE) would require storing raster frames,
  defeating the reusable-plate method"*) and `studio/ANALYSIS_DEEP.md`
  (line 169).
- The measured residual is structural, not a bug being hidden: v7 half-res
  mean 7.68, p99 11.87, max 14.83 over all 5,390 frames (§2). Pipeline docs
  attribute the error budget mainly to trace/posterization quantization
  (13–16 full-res on worst frames) over encode+scale (~2–4)
  (`traced/README_PIPELINE.md` lines 444, 553). Those budget figures are
  documentation claims, not recomputed here; the gate means/maxima above
  are the measured floor.
- Correct claim: *"exhaustively verified at half-res against the 720
  master; v7: mean 7.68, 0 frames >15, 10 frames >12 out of 5,390."*
  Incorrect claims to avoid: "pixel-identical / pixel-exact / lossless"
  for any traced version; quoting a full-res-vs-`videoplayback.mp4` mean
  (PENDING, §1B).

**Lossless raster: "lossless" describes only the encode step, and only
versus its own input — it is not identity to either reference in §1.**

- Vs the 720 master gate (§1A): measured mean **0.53**, max 1.65 (§3.3) —
  near-zero, not zero. Residue sources include the JPEG-compressed 720
  master (`frames_all`, quality 95), the 720→1080 upscale, and decode +
  downscale back to 360×640 for the gate.
- Vs the native 1080 reference (§1B): necessarily non-zero (§1C);
  magnitude **PENDING verification** (§3.4). Do not call the raster
  "0 MAE vs the original" without naming which original, at which
  resolution.
- Header metadata alone cannot prove a QP-0/lossless encode
  (`studio/AGENT01_codecs.md` line 52). The raster's High 4:4:4 Predictive
  `yuvj444p` profile at ~144.6 Mb/s is *consistent with* a lossless x264
  master (`traced/README_PIPELINE.md` lines 483–485 describe the intended
  `libx264 qp0 yuv444p` encode from the 720 master to 1080×1920), but a
  decode-diff against its actual 1080 upscaled input frames is not in the
  workspace — see §6 P4 if that specific claim is ever needed.

---

## 5. File sizes / specs

Sizes are byte-exact from `os.stat` at draft time; resolution/fps/frame
count were re-read directly from each file (OpenCV) for this draft —
all MP4s below: 30 fps, 5,390 frames, 179.67 s. Codec/pixel-format/range
and audio-stream columns are from the `ffmpeg -i` probes in
`studio/AGENT01_codecs.md` and `studio/AGENT02_audio.md` (sizes in those
probes match the byte counts here exactly).

| File | Role | Bytes | Size | Resolution | Video codec / pix_fmt | Range / colour tags | Audio |
|---|---|---:|---|---|---|---|---|
| `videoplayback.mp4` | 1080 reference (§1B only) | 72,270,330 | 72.3 MB (68.9 MiB) | 1080×1920 | h264 (High), `yuv420p` | tv (limited) / bt709 | none (video-only) |
| `originals/captain_instant_original.mp4` | 720 source master → `frames_all` | 30,507,585 | 30.5 MB (29.1 MiB) | 720×1280 | h264 (High), `yuv420p` | — (per AGENT02 stream line) | AAC HE-AACv2 44.1 kHz stereo 64 kb/s — **only file here with audio** |
| `traced/frames_all/` (5,390 JPGs) | §1A gate source frames | 505,856,063 (sum) | 505.9 MB | 720×1280 each | JPEG (quality 95) | — | — |
| `traced/captain_traced_v5_backup.mp4` | Traced **v5** (labelled backup/history) | 429,293,845 | 429.3 MB (409.4 MiB) | 1080×1920 | h264 (High), `yuvj420p` | pc (full) / bt470bg, unknown | none |
| `traced/captain_traced.mp4` | Traced **v6** — current canonical deliverable file* | 444,316,662 | 444.3 MB (423.7 MiB) | 1080×1920 | h264 (High), `yuvj420p` | pc (full) / bt470bg, unknown | none |
| `traced/captain_traced_v7.mp4` | Traced **v7** | 444,944,964 | 444.9 MB (424.3 MiB) | 1080×1920 | h264 (High), `yuvj420p` | pc (full) / bt470bg, unknown | none |
| `traced/captain_lossless_raster.mp4` | Lossless raster (separate deliverable class) | 3,247,393,277 | 3,247.4 MB (3,097.0 MiB) | 1080×1920 | h264 (High 4:4:4 Predictive), `yuvj444p` | pc (full) / bt470bg, unknown | none |

\* Naming trap, verified on disk: there is **no** `captain_traced_v6.mp4`
or `captain_traced_v6_backup.mp4` file in `traced/` (cf.
`studio/AGENT01_codecs.md` §3). The v6 encode is the file named
`traced/captain_traced.mp4` — `traced/README_PIPELINE.md` line 461 calls it
"(**v6**)", and `studio/data/episode.json` still records gate version `v6`
for that file. Anyone promoting v7 as final must decide the canonical
filename deliberately (§6 P3).

Size context (ratios to `videoplayback.mp4`, 72.3 MB): v5 ≈ 5.9×,
v6 ≈ 6.1×, v7 ≈ 6.2×, raster ≈ 44.9× (≈7.3× v6). Stream bitrates probed
in AGENT01: `videoplayback.mp4` header 4,088 kb/s (container-effective
≈3,217 kb/s — AGENT01 flags this inconsistency; trust the container figure
for size economics), v5 19,112 kb/s, raster 144,594 kb/s. Traced v6/v7
stream bitrates were not probed in AGENT01; container-effective rates
derived from size ÷ 179.67 s are ≈19,784 kb/s (v6) and ≈19,812 kb/s (v7).

Browser note (from AGENT01, not re-measured here): High + `yuv420p` traced
files are the universally decodable combination (bitrate aside); the
raster's High 4:4:4 Predictive `yuvj444p` at 3.25 GB is **not** a browser
delivery codec — archival/intermediate master only.

---

## 6. Pending markers — everything NOT yet verified in-file

Nothing below may be quoted as a measured result until its artefact exists
in the workspace and this draft is updated.

- **P1 — Raster vs 1080 reference, exhaustive: PENDING verification.**
  `traced/verify_raster_ref_log.txt` stops at progress line `3000`
  (no summary, no CSV). Action: complete/re-run
  `studio/verify_vs_ref.py traced/captain_lossless_raster.mp4` to all
  5,390 frames and preserve both the log and a CSV. Until then: no
  full-res mean/median/p90/p99/max/over-counts for the raster vs
  `videoplayback.mp4`, and the upstream ~5.5 expectation (§3.4) stays
  unverified.
- **P2 — Full-res (§1B) numbers for traced v5/v6/v7: PENDING verification.**
  `studio/verify_vs_ref.py` exists; no finished `fullres1080`/`half360`
  output log or CSV for any traced version was found. Action if wanted:
  run it per version and archive outputs. Until then the only traced
  quality numbers that may be cited are the §1A half-res gate (§2).
- **P3 — Stale prose to update on promotion (parent-owned, not measured
  here).** These pages contradict the artefacts above and must be fixed
  when this draft is promoted to source of truth:
  - `traced/README_PIPELINE.md` lines 480–485 and 556–562 — still say
    "v7 pending verification (no v7 numbers yet)" and raster "being
    encoded … no MAE numbers yet". Both are superseded by §2/§3.2/§3.3.
  - `studio/README.md` line 460 — same stale v7/raster wording.
  - `studio/ANALYSIS_DEEP.md` line 171 — "v6 … pending verification";
    v6 (§3.1) and v7 (§3.2) are both verified in-file now.
  - `studio/data/episode.json` — gate block still records `v6` for
    `captain_traced.mp4`. Correct for that file, but a rebuild is needed
    if/when v7 is promoted as the canonical deliverable (incl. the
    filename decision in §5).
- **P4 — "Lossless encode" proof for the raster: PENDING (definition
  required).** No decode-diff of the raster against its own 1080×1920
  upscaled input frames exists in the workspace, and `-i` headers cannot
  prove QP0 (AGENT01 line 52). The verified claim available today is only
  §3.3 (0.53 mean vs the 720 JPEG master gate). Define the denominator
  before claiming more.
- **P5 — Baseline-recheck discrepancy (minor, historical).**
  `traced/verify_baseline_log.txt` / `anchors/verify_baseline_check.csv`
  recompute to mean 7.8748, median 7.755, over12 = 170, over15 = 3 —
  close to, but not identical with, the v5 gate CSV (7.8560, 168, 2).
  No in-file explanation of the difference was found. This draft does
  not use the baseline recheck for any headline number; cite
  `verify_all_v5.csv` (§2) for v5. Clarify or retire the baseline
  artefact on promotion to avoid a second, conflicting "v5" figure.

---

## 7. Source map (what was read to produce this draft)

| Claim group | Artefacts read |
|---|---|
| Traced v5/v6/v7 + raster-gate statistics (§2) | `traced/anchors/verify_all_v5.csv`, `…_v6.csv`, `…_v7.csv`, `verify_raster_gate.csv` — recomputed (n=5,390 each, `mae_half`) |
| Log summary lines (§3) | `traced/verify_v6_log.txt`, `verify_v7_log.txt`, `verify_raster_gate_log.txt`, `verify_raster_ref_log.txt` (all UTF-16LE) |
| Gate definition (§1A) | `traced/verify_all.py`, `traced/extract_frames.py` |
| Full-res definition (§1B) | `studio/verify_vs_ref.py` (script only; no finished output found) |
| File sizes / resolutions (§5) | `os.stat` byte counts + direct file reads (OpenCV: W×H/fps/frames) for all six MP4s and `frames_all` |
| Codec/range/audio (§5) | `studio/AGENT01_codecs.md`, `studio/AGENT02_audio.md` (ffmpeg `-i` probes; sizes cross-checked identical) |
| Method wording (§4) | `traced/README_PIPELINE.md` lines 441–447, 461, 480–485, 550–562; `studio/ANALYSIS_DEEP.md` line 169 ff. |
| Stale-prose list (§6 P3/P5) | `studio/README.md` line 460; `studio/ANALYSIS_DEEP.md` line 171; `studio/data/episode.json` gate block; `traced/verify_baseline_log.txt`, `traced/anchors/verify_baseline_check.csv` |

*End of draft. Promotion checklist: resolve §5 filename decision, complete
P1 (and P2 if full-res numbers are wanted), update P3 prose, then replace
this header with a non-draft "source of truth" notice.*
