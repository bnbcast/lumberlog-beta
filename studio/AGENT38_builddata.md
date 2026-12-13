# AGENT38 — static review of `studio/build_data.py`

Scope: static read only of `studio/build_data.py` (399 lines), plus cross-reads of
`AGENT08_anchors.md`, `AGENT12_corr.md`, `AGENT13_gatecsv.md`, `AGENT15_specs.md`,
`AGENT20_finaldraft.md`, `README.md`. **No edits to `build_data.py`, no executions**
(a v7 rebuild was running it). Areas: `GATE_CSV` handling, saturation normalization,
`anchors/sec` definition, worst-composite generation, final-mp4 failure modes.

## Top findings (severity-ordered)

### F1 HIGH — missing/locked final mp4 degrades silently to `worst: []`, build still "succeeds"
Final opened at L325 with **no `isOpened()` assert** — asymmetric with the reference
at L112–113 (`assert cap.isOpened(), 'cannot open reference'`). On open/seek/read
failure the loop just prints and continues (L328–332: `capf.set(...)` return ignored,
`if not ok: print('failed final frame', f); continue`). After 24 failed seeks it
falls through to L357 `worst plates done 0`, writes `episode.json` with
`'worst': worst_meta` = `[]` (L386) and exits 0 (L397 "WROTE …"). Failure modes:
- **Missing/truncated `FIN`** (`traced/captain_traced.mp4`, L29): capture never opens →
  all 24 plates skipped → empty worst grid in UI, gate/meta stats still claim the file.
- **Locked** (exclusive lock / being replaced mid-run on Windows): same not-opened
  path; if only partly readable, subset of plates missing with rank gaps preserved
  (rank = loop index+1, L354) — a torn/mixed plate set, no warning beyond stdout.
- **Discovered late**: preflight happens only at L325, after the full reference decode
  pass (L111–189) and analytics (L192–321) — hours-of-work wasted before the cheapest
  failure. No `CAP_PROP_FRAME_COUNT`/dimension/fps check against `NFRAMES`/`W,H`/30
  (L30–31) anywhere, so a FIN with wrong frame count or size is also silently
  truncated/stretched (resizes at L338–339 squash aspect).

### F2 HIGH — gate CSV and final mp4 are not bound to each other (v7-specific trap)
`GATE_CSV` defaults to `verify_all_v5.csv` (L50) and only metadata `version` is derived
from the filename regex (L51); `FIN` is hardcoded `traced/captain_traced.mp4` (L29).
Nothing checks that the CSV version matches the FIN version. Per AGENT15/AGENT20 that
canonical filename on disk is **v6** (`captain_traced_v7.mp4` exists separately). So a
v7 rebuild run with `GATE_CSV=verify_all_v7.csv` but without swapping FIN produces:
gate stats/worst ranking/MAE labels from v7 (L108, L377–383, L348) composited over
**v6** traced frames (L345, L352) — mismatched plates presented as one version.
Provenance is also weak: the startup print (L60) logs rows/frames/shots only, not the
CSV filename (all gate versions have 5,390 rows — AGENT13 — so the log cannot prove
which CSV was used). `GATE_VER` regex `r'(v\d+)'` (L51) takes the *first* match in the
whole env string, so a path containing an earlier `vN` directory mislabels
`gate.version` (L377); an unversioned filename silently defaults to `'v5'` (L51).

### F3 MED-HIGH — `anchorsPerSec` ≠ `anchorCount/duration` by construction (explains AGENT12)
Stored definition (L219): `len(frames_sorted) / dur`, where `frames_sorted` is the
**distinct-frame** set (L202: `sorted(set(a['frame'] …))`), while `anchorCount` is the
raw plate count `len(ashot)` (L216). They differ whenever ≥2 anchors in a shot resolve
to the same frame — common: AGENT08 found 193 frames appearing >once (198 extra
records, max multiplicity 3). AGENT12's flag (derived r=0.52 vs stored-field r=0.57;
shot 11: 38.26 vs 30.01) is therefore expected behaviour of this code, not stale data —
but the field name invites the naive `anchorCount/duration` recomputation, and
`README.md:265` ("Distinct plate frames divided by shot duration") is the only place
the definition is stated. Consequences: (a) the correlation at L287 correctly uses the
stored field, so `0.57` reproduces; (b) semantically the field *undercounts* exactly
the densest shots (duplicate-frame plates dropped), biasing that correlation;
(c) aggravators: frames are clamped into `[0, NFRAMES-1]` (L86–87), so out-of-range
anchors pile onto boundary frames and dedupe; batch `pct=100` anchors land on the
*next* shot's first frame (L81) while counted in the previous shot; `frame`-kind
anchors (L75–76) are never asserted to lie inside their filename shot's cuts.
Fix direction (not applied): rename to `distinctFramesPerSec` or change numerator to
`len(ashot)` — pick one definition and align README + L287 label.

### F4 MED — `GATE_CSV` parsing has no integrity validation; gaps crash late
L53–59: required columns fetched bare (`frame/t/shot/mae_half`, L55–56 — a `mae`-named
column or missing header → `KeyError`); no row-count, contiguity, duplicate, or
NaN/range checks. Duplicates silently last-win in `mae_by_frame` (L58, after the
frame-sort at L57 which also masks non-monotonic input). `NFRAMES = max(frame)+1`
(L59) trusts the CSV completely — never reconciled with `cuts_frames.txt` (L40–42),
reference length, or FIN length; CSV `t`/`shot` are parsed then essentially unused
(shot stats derive shot from `cutf` via L45–47/L199; worst shot comes from CSV at
L354 — the two are never cross-checked). A gap in frame ids survives until L264
(`mae_by_frame[f] for f in range(NFRAMES)`) or L360 — i.e. **after** the expensive
reference pass — then `KeyError` kills the build with no JSON written. Empty CSV →
`ValueError` at L59 max(). Empty-string env var → open of the `anchors/` directory
(L53) `IsADirectoryError` (fails fast, at least). AGENT13 verified the current
v5/v6/v7 CSVs are intact 0..5389, so this is latent, not active.

### F5 MED — worst plates: stale files and unchecked writes can mislabel images
`worst/` is created but never cleaned (L37); `cv2.imwrite` return values are ignored
everywhere (thumbs L157, ref L173, plates L351–352). Fallback ref path reads a
possibly-previous-run `worst/ref_{f:05d}.jpg` (L334–335) — if the current pass didn't
write it, a stale JPEG (possibly from an older gate/FIN) is silently composited and
even inflates the diff via JPEG artifacts. If a plate write fails (locked file, disk
full), `worst_meta` still appends the entry (L354–355) pointing at a missing or stale
`worst_XX.jpg` whose burned-in label (L347–349) describes the *old* frame/MAE.
Thumbs have the same pattern but fail louder later (scene grouping `cv2.imread` →
`resize(None)` crash, L232–233). Ref plates also retained unboundedly (no purge).

### F6 LOW-MED — worst diff label vs pixels mismatch; minor plate geometry
Selection: top-24 by CSV MAE (L108), stable tie-break by frame (L57+L108) — sound.
But the burned-in `MAE {r['mae']:.2f}` (L348) is the gate's `mae_half` value, while
the diff pixels are recomputed at 216×384 from full-res decodes with ×3 amplification
clipped at 255 (L338–341): anything ≥85 saturates, and the plate's visual diff will
not correspond quantitatively to the labelled half-res MAE. Canvas geometry itself is
correct (680×424, margins check out, L343–346); the 0.52pt label in the 216px-wide
diff column (L347–349) is borderline overflow/truncation. Memory note: `ref_cache`
(L119, L172) plus the never-read `shot_mid` dict holding a full-res copy of every
shot midpoint (L116, L155 — ~111 × 6.2 MB ≈ 690 MB, `shot_mid` is written but never
read) are avoidable OOM contributors during the rebuild.

### F7 LOW (correct) — saturation normalization is right; definition caveats only
Accumulation is mean OpenCV 8-bit HSV S over a 90×160 downscale (L132, L138–139;
S∈[0,255] for 8-bit), stored as `round(st['sat']/n/255*100, 1)` (L221) — a true
0–100 percentage, matching `README.md:271`. The `/255*100` is a pure linear scale, so
the saturation Pearson r (L284) is unaffected (AGENT12 recomputed −0.15 matches;
the older `DATA_AUDIT.md` −0.17/+0.03 "stale saturation" finding predates the v6 fix
per `QA_REPORT.md:36`). Caveats: shots with zero decoded frames get a misleading
`0.0%` rather than null (L196 `n=max(1,…)` + L221); mean-S includes near-black pixels
(S≈0), so it is "mean HSV saturation", not a perceptual colourfulness (that is the
separate `cf` field, L140–144/L221).

### F8 LOW — output writes are non-atomic
`frames.json`/`anchors.json`/`episode.json` are written sequentially at the end
(L361–395) with no temp-file+rename; a crash/power/disk-full between writes leaves a
mixed-version data set (e.g. new `frames.json` + old `episode.json`) that the UI will
happily load. Same stale-file class as F5.

## Fix directions (none applied — rebuild running)
1. Preflight FIN before L111: `assert capf.isOpened()`, frame count ≥ `NFRAMES`,
   size == 1080×1920; raise (not continue) on per-frame read failure at L330–332.
2. Bind versions: derive/verify FIN from `GATE_VER` (or assert both), log the full
   `GATE_CSV` path at L60, fix L51 regex to match the basename/version token only.
3. Validate CSV at L53–59: exact 0..N-1 frame set, no dups/NaN, `mae_half` present;
   fail fast before the reference pass.
4. Resolve F3: either `anchorsPerSec = len(ashot)/dur` (matches name + AGENT12
   expectation) or rename field + label (L287) to distinct-frames-per-sec; drop the
   L86–87 clamp pile-up by asserting anchor frames lie within their shot.
5. Worst plates: purge/own `worst/` per run, check every `imwrite` return, drop the
   stale-JPG fallback (L334–335) or namespace it by gate version; delete dead
   `shot_mid` retention (L116/L155). Write JSONs atomically (tmp + `os.replace`).
