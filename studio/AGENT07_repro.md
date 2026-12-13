# AGENT07 — Pre-studio pipeline reproducibility checklist (read-only)

Source walked: `traced/README_PIPELINE.md` sections 1–8 + Captain v1–v5 notes
(lines 1–448, i.e. everything before `## Studio`, line 449), cross-checked
against the scripts themselves for the later extensions the task names
(`hq_trace.py`, `densify4.py`, `densify_gate.py`, `extract_frames.py`,
`verify_all.py`, `cuts_frames.txt` — documented only in the v4/v5 notes at
lines 430–446 / `render_video.py` defaults, or in the Studio section).

Method: glob / `Test-Path` / `Get-ChildItem` counts/sizes and header reads
only. **No pipeline script was run** and no plate/CSV content was validated
with `json.load`/MAE recomputation (existence + size + line counts only).
Encodes in progress were not touched.

**Verdict: CONDITIONAL PASS.** Every primary §3.1–3.8 script, input and
Captain output is on disk and counts match the docs exactly. Reproduction
breaks/gaps are confined to re-derivation inputs (`scdet.log`,
`verify_all.csv` default), one stale hardcoded link (`densify4.py`), and
documentation drift (`hq_backup`, `captain_traced_video.mp4`, `out_frames/`).
Details in "Missing items" below.

## Checklist

| # | Step (README §) | Command as documented | Inputs present? | Outputs present? | Gotchas |
|---|---|---|---|---|---|
| 0 | Contract (§3 intro, §7) | — (720x1280@30, 179.67 s, 5390 frames, 111 shots) | ✓ `cuts.txt` 110 lines → 111 shots; `frames_all/` 5390 files; `originals/captain_instant_original.mp4` exists (30,507,585 B) | — | Resolution/fps/duration **not** probed (ls-only audit); `extract_frames_log.txt` head confirms `…captain_instant_original.mp4 frames 5390`. All scripts hardcode `179.67`/`5390`/`30` — new episode must sweep (§7). |
| 1a | Cut detection (§3.1.1) | No literal command in README (prose: "detect scene cuts"); on-disk tool is `python traced/parse_cuts.py` | ✗ `traced/scdet.log` **MISSING** (parse_cuts.py:2 opens it UTF-16) | ✓ `traced/cuts.txt` — 110 lines, first lines `1.433, 3.667, 5.033, 6.667, 7.200` exactly as documented, last `177.733` | Cannot re-derive cuts from scratch on this disk; Captain `cuts.txt` itself is present so downstream steps are unaffected. `parse_cuts.py` has no `__main__` guard (runs at import — do not import). |
| 1b | Frame-index cuts (§4.4/§5 notes, render defaults) | No documented command; no generator script on disk | ✓ `traced/cuts_frames.txt` — 112 lines (`0, 43, 110, 151, 200, 216, … 5332, 5390`) | ✓ same file (110 cuts + `0`/`5390` sentinels = 112) | **Generator missing**: `grep cuts_frames` finds only readers (`render_video.py:21`, `densify_gate.py:22`, `eval/*.py`). Produced manually/by deleted tooling. `densify4.py:15` recomputes `round(cut*30)` in-memory instead; `render_video.py:42-43` falls back to that and forces `[0]`/`[-1]=nframes` if absent. For a new episode you must write this file yourself. Note `densify_gate.py:23` only forces `[0]` (relies on file's trailing `5390`). |
| 1c | Frame dump (§3.1.2) | Prose ffmpeg image2 (`-fps_mode passthrough` / `-vsync 0`), no literal command; on-disk tool: `python traced/extract_frames.py [video]` | ✓ default source `originals/captain_instant_original.mp4` (extract_frames.py:11–12); explicit arg overrides | ✓ `traced/frames_all/%05d.jpg` — **5390 files**, `00001.jpg` (78,990 B) … `05390.jpg` (53,442 B), 0 zero-byte; specimen `00001.jpg`/`00007.jpg`/`05390.jpg` all present | **frames_all source must be the `originals/` 720x1280 master, NOT `videoplayback.mp4`** (1080x1920 Reference, present but wrong — silently poisons every gate; all consumers read `frames_all/` blindly, no source check). Passing `videoplayback.mp4` as argv[1] is the trap. 1-indexing: file *n* = t=(n−1)/30 (extract_frames writes `i+1`). |
| 2 | Anchor trace 12/50/88% (§3.2) | `python traced/batch_trace.py` | ✓ `cuts.txt`, `frames_all/` | ✓ `anchors/a{shot:03d}_{12\|50\|88}.json` — **333 files** (regex count), matching `r*.jpg`; `anchors/mae.csv` 334 lines (header+333) | Pool guard ✓ (`batch_trace.py:96-97`, worker `trace_one()` top-level). Top level does `os.makedirs(ANCH)` at import (line 12) — benign, stays importable for `densify.py`. |
| 3 | Round-1 sim gate (§3.3) | `python traced/measure_sim.py` | ✓ `cuts.txt`, `frames_all/`, `anchors/r*.jpg` | ✓ `anchors/sim.csv` 360 lines (header+359), header `t,shot,mae_half` | No Pool, no guard — runs at import (lines 8–40 top-level); never import it. Nominal-time selection (by design, §6.2). Re-running **overwrites** `sim.csv` — §3.5 warns to keep a copy. |
| 4 | Densify round 1 (§3.4) | `python traced/densify.py` | ✓ `anchors/sim.csv`, `cuts.txt`, `frames_all/` | ✓ `anchors/densify_mae.csv` 858 lines; `__t{ms}` plates exist (3,465 cumulative across all rounds, see §Counts) | Pool guard ✓ (68–69); `trace_job` top-level, imported by densify2/3/4/gate. **Skip-if-exists + direct (non-atomic) JSON write** (`densify.py:16,31`) — §6.3 zero-byte trap after killed runs; HQ re-trace requires deleting old plate first. |
| 5 | Re-measure + densify round 2 (§3.5) | `python traced/measure_sim.py` then `python traced/densify2.py` | ✓ `sim.csv` (current on-disk copy is presumably a later re-run; original round-1 `sim.csv` audit copy not separately kept) | ✓ `anchors/densify2_mae.csv` 629 lines | Pool guard ✓ (`densify2.py:49-50`). Chain: densify2 → `densify.trace_job` → `batch_trace` constants; top levels must stay side-effect-free (§6.1). |
| 6 | Frame-exact sim gate (§3.6) | `python traced/measure_sim2.py` | ✓ `cuts.txt`, `frames_all/`, `anchors/r*.jpg` | ✓ `anchors/sim2.csv` 360 lines (header+359) | No guard (top-level run). Depicted-time code at line 17 ✓, but file docstring (line 2) still says "by nominal time" — stale docstring, code is depicted per §3.6/§6.2. |
| 7 | Densify round 3 (§3.7) | `python traced/densify3.py` then `python traced/measure_sim2.py` | ✓ `sim2.csv`, `cuts.txt`, `frames_all/` (via trace_job) | ✓ `anchors/densify3_mae.csv` 256 lines | Pool guard ✓ (52–53). Reads `sim2.csv` samples >20 — on final Captain disk those are 0, so a re-run today correctly traces nothing. |
| 8 | Render + encode (§3.8, §4.4) | `python traced/render_video.py` (bare in §3.8; current argparse defaults reproduce Captain) | ✓ `cuts.txt`, `cuts_frames.txt`, `anchors/` (3,798 plates); narration `engine2/out/narration.wav` ✗ **MISSING** but not needed — current default `--narration ''` = video-only (render_video.py:25,108). ffmpeg fallback binary (imageio-ffmpeg path, line 86) ✓ exists | ✓ `traced/captain_traced.mp4` (444,316,662 B, matches Studio-section size); `captain_traced_v5_backup.mp4` (429,293,845 B) ✓. ✗ `captain_traced_video.mp4` MISSING — **by design**: current code writes `<out>.video.mp4` transient then `os.replace` (lines 105–112); §3.8's two-name flow is obsolete. ✗ `traced/out_frames/` MISSING — **by design/cleanup**, recreated by `makedirs` (line 90) | Pool guard ✓ (115–116); workers `render_frame`/`init_worker` top-level ✓. **PowerShell empty-arg gotcha**: `--narration ''` / `--ffmpeg ''` (defaults are already `''`, lines 25/31) — PowerShell 5.1 drops empty quoted args to native commands, so argparse sees a flag with no value (error / consumes next token). **Omit both flags** for video-only/default-ffmpeg; never pass `""` positionally to `verify_all.py`/`extract_frames.py` either (arg drops, positionals shift). Shot with no anchors falls back to nearest-overall silently (lines 96–98, §6.5). |
| 9a | Exhaustive verify (§5 notes ll.431–443) | Code docstring: `python traced/verify_all.py [mp4] [out_csv]` (no command block in README) | ✓ `captain_traced.mp4`, `frames_all/`, `cuts.txt` (hardcoded `179.67` line 9; ignores `cuts_frames.txt` — stale vs render) | ✓ `anchors/verify_all_v5.csv`, `verify_all_v6.csv`, `verify_all_v7.csv` — each 5391 lines (header+5390). ✗ default `anchors/verify_all.csv` **MISSING** | Bare run creates unversioned `verify_all.csv`; the versioned records required explicit argv[2]. This missing default file breaks step 9b as-is. No `__main__` guard (top-level). |
| 9b | Densify round 4 (§5 v2 note) | `python traced/densify4.py` (implied only) | ✗ **MISSING input**: `anchors/verify_all.csv` hardcoded at densify4.py:31 (see 9a) — also `cuts.txt`, `frames_all/` ✓ | ✓ `anchors/densify4_mae.csv` 1459 lines (historical, from when `verify_all.csv` existed) | Pool guard ✓ (62–63). To re-run: copy/rename a versioned gate CSV to `verify_all.csv` first (or edit line 31). Same hardcoded name in `eval/analyze_verify.py`, `eval/size_densify4.py`. |
| 9c | HQ retrace (§5 ll.437,441–445; §1.2/§4.2) | `python traced/hq_trace.py ANCHOR_JSON …` / driver `python traced/run_hq.py [hq_list.txt] [out_csv]`; knobs via env `HQK/HQEPS/HQMINAREA/HQFACEK/HQCELL` | ✓ anchor JSONs, `frames_all/`; `anchors/hq_list.txt` ✓; YuNet model `C:\Users\User\Documents\OpenCode\PohonCerita\analysis\face_detection_yunet_2023mar.onnx` ✓ exists (232,589 B) — absolute external path, machine-specific (§6.6) | ✓ `anchors/hq_mae.csv` (123 lines), `hq96_mae.csv` (381 lines); plates overwritten in place. ✗ `anchors/hq_backup/` **MISSING** | Pool guard ✓ (hq_trace.py:113–115; Pool created inside imported `main()`, `run_hq.py` itself guarded 14–15; worker `hq_job` top-level). **Doc drift**: README §5 (l.437) claims "restore-if-worse vs backup" — current `hq_trace.py` has **no backup/restore logic**, only atomic tmp+`os.replace` unconditional overwrite (lines 89–91). Treat HQ retrace as destructive; back up manually. |
| 9d | Gate-driven densify (§Studio l.516; user-named) | `python traced/densify_gate.py [threshold]` (default 12, code docstring) | ✓ `anchors/verify_all_v5.csv` — **hardcoded** (line 37; redoing for v6/v7 requires editing), `cuts.txt`, `cuts_frames.txt`, `frames_all/`, REF `originals/captain_instant_original.mp4` (line 17) ✓ | ✓ `anchors/densify_gate_mae.csv` 166 lines (header+165, matches "165 new plates") | Pool guard ✓ (104–105); imports `densify.trace_job`. `extract()` only fills missing frames from REF — same 720-master source rule as 1c. |
| 9e | HQ diagnostic tracer (§1.1–1.2, §4.2) | `python traced/trace_one.py FRAME.jpg OUT.jpg [--K 48] [--eps 1.2] [--minarea 14] [--faceK 16] [--cell 48] [--noface] [--workscale 1.0]` | ✓ specimen source `frames_all/00001.jpg`; YuNet ✓ (see 9c) | ✓ by design preview JPEG + stdout MAE only — **JSON discarded** (§1.2 warning confirmed in code: `vec` built line 84, never dumped) | **Cannot be imported by a Pool driver**: argparse + YuNet construction + full trace all run at import (lines 8–20, 54–98) — exactly the §6.1 trap. Use `batch_trace.trace_one()`/`densify.trace_job()`/`hq_trace.hq_job()` when plates are needed. |
| 10 | Recipe B — new episode (§4) | No runnable command block; §4.4 lists what to parameterize in `render_video.py` — **now done** (argparse, lines 18–32) | Partial: new-episode `cuts.txt`/`cuts_frames.txt`/plates do not exist (expected — authoring task); `cuts_frames.txt` generator absent (1b) | — | Other scripts still hardcode `5390`/`179.67`/`30`/`360x640` (batch_trace.py:75,81; densify.py:17,41; measure_sim*.py; verify_all.py:9) — §7 sweep still required outside render. `test_ep` artifacts (l.438) deleted — ✗ none on disk (by design per cleanup notes). |

## Counts (ls-verified, this disk)

| Item | Documented | On disk | Match |
|---|---|---|---|
| `cuts.txt` values | 110 cuts → 111 shots | 110 lines | ✓ |
| `cuts_frames.txt` values | (frame-index boundaries) | 112 lines (`0`…`5390`) | ✓ sentinel-inclusive |
| `frames_all/` JPGs | 5390 (`00001`–`05390`) | 5390, 0 zero-byte | ✓ |
| Batch anchors 12/50/88% | 333 | 333 `a###_{12,50,88}.json` | ✓ |
| Total plates `a*.json` | 3798 (3633 + 165 gate) / §5-era 2073 | **3798**, 0 zero-byte | ✓ (2073 was pre-HQ-rounds state) |
| `__t{ms}` plates | 3465 (= 3798 − 333) | 3465 | ✓ |
| Plate renders `r*.jpg` | = plate count | 3798 | ✓ 1:1 |
| Anchors dir files | — | 7615 (= 2×3798 + 19 CSV/TXT) | — |
| `mae.csv` rows | n=333 | 334 lines | ✓ |
| `sim.csv` / `sim2.csv` rows | n=359 each | 360 lines each | ✓ |
| `verify_all_v5/v6/v7.csv` rows | 5390 frames each | 5391 lines each | ✓ |
| Densify CSVs | r1 857 fresh, r2 120, r3 255 fresh (§5) | `densify_mae` 858 / `densify2_mae` 629 / `densify3_mae` 256 / `densify4_mae` 1459 / `densify_gate_mae` 166 lines (rows incl. skips — not fresh-only counts) | ✓ files present |
| Scripts | batch, densify×3, measure×2, render (§2) + trace_one, parse_cuts, extract_frames, hq_trace, run_hq, verify_all, densify4, densify_gate | All 15 `traced/*.py` present (incl. `eval/` helpers) | ✓ |
| Specimens | `frames_all/00001.jpg`, `a001_12.json`, `a045__t77700.json` | 78,990 B / 207,304 B / 440,511 B | ✓ |

Post-document state noticed (not verified — encodes running, out of scope):
`captain_traced_v7.mp4` (444,944,964 B), `verify_all_v7.csv`, and
`captain_lossless_raster.mp4` (3,247,393,277 B) exist on disk although the
README text still calls v7 "pending verification" — pre-studio numbers
(v1–v5, §5 table) should not be quoted for them.

## Gotcha summary (code-confirmed)

- **Windows Pool guard (§6.1):** ✓ present in every Pool script —
  `batch_trace.py:96`, `densify.py:68`, `densify2.py:49`, `densify3.py:52`,
  `densify4.py:62`, `densify_gate.py:104`, `hq_trace.py:113`,
  `render_video.py:115`, `run_hq.py:14`, `extract_frames.py:33`. Workers are
  top-level. The import chain densify2/3/4/gate → `densify.trace_job` →
  `batch_trace` constants must keep top levels side-effect-free (only
  `batch_trace`'s `makedirs` occurs). Non-Pool scripts (`measure_sim.py`,
  `measure_sim2.py`, `verify_all.py`, `trace_one.py`, `parse_cuts.py`) execute
  at import — never import them.
- **PowerShell empty-arg:** `render_video.py` defaults `--narration ''` and
  `--ffmpeg ''` (lines 25, 31) exist precisely so you **omit** them.
  Passing `--narration ""` from PowerShell 5.1 drops the empty argument and
  breaks argparse. Same risk for any `""` positional (`verify_all.py`,
  `extract_frames.py`). Omit, don't pass empty.
- **frames_all source = originals 720 master:** `extract_frames.py:11–12` and
  `densify_gate.py:17` default to `originals/captain_instant_original.mp4`;
  `videoplayback.mp4` (1080 Reference) must never be dumped into
  `frames_all/`. Nothing downstream checks the source — a wrong dump fails
  silently (all MAEs resize to 360x640).
- **Skip-existing / non-atomic writes (§6.3):** `densify.trace_job` skips any
  existing JSON and writes directly to the final path; `hq_trace.hq_job`
  writes tmp+replace (atomic) ✓. Current disk: 0 zero-byte of 3798 plates
  (size check only — no `json.load` sweep done in this audit).
- **UTF-16 logs (§6.4):** surviving `traced/*_log.txt` files are the
  PowerShell-redirected logs; `batch_log.txt` and `scdet.log` named in §6.4
  are themselves now missing (cleanup) — see Missing.
- **Boundary artefacts (§6.5):** mitigations present in code (densify grids
  `a+0.04`…`b−0.03`, window clamp `±0.02`, round-2 0.15 s cut exclusion);
  render's nearest-overall fallback (lines 96–98) still silently leaks
  neighbour-shot frames if any shot ever has 0 anchors.

## Missing items

Real breaks (would fail or mislead a from-scratch re-run):

1. `traced/scdet.log` — missing; `traced/parse_cuts.py` cannot re-run
   (§3.1.1 cut re-derivation blocked; existing `cuts.txt` unaffected).
   Related: no literal ffmpeg `scdet` command is documented anywhere.
2. `traced/anchors/verify_all.csv` (unversioned) — missing; it is
   `densify4.py:31`'s hardcoded input (and `verify_all.py`'s default output).
   `densify4.py` fails as-is until a versioned CSV is copied/renamed to that
   name. (Captain's v4-era flow evidently had this file under a name that
   was later versioned away.)
3. No generator for `traced/cuts_frames.txt` on disk (file present, 112
   lines) — Recipe B / new-episode border must be authored by hand.
4. `traced/anchors/hq_backup/` + restore-if-worse logic claimed at README
   l.437 — absent from disk and from current `hq_trace.py`; HQ retrace is
   unconditional overwrite (atomic, but not reversible from the script).

Missing by design / obsolete documentation (not failures):

5. `traced/out_frames/` — deleted render intermediate; recreated on render.
6. `captain_traced_video.mp4` — §3.8-era intermediate name; current code
   uses `<out>.video.mp4` transient + `os.replace`.
7. `engine2/out/narration.wav` — Captain-specific old narration path (§4.4);
   current render is video-only by default (`--narration` omitted).
8. `traced/batch_log.txt`, `traced/*_log.txt` partially cleaned — surviving
   logs: `densify_gate_log.txt`, `extract_frames_log.txt`,
   `render_v6_log.txt`, `render_v7_log.txt`, `verify_*_log.txt`.
9. `test_ep` 3:4 artifacts (README l.438) — deleted, as noted in cleanup.

**Bottom line:** the Captain chain §3.1 (`cuts.txt`+`frames_all`) → §3.2 →
§3.3 → §3.4 → §3.5 → §3.6 → §3.7 → §3.8 is fully present on disk with exact
documented counts (110 cuts / 5390 frames / 333 batch / 3798 total plates /
16 gate CSVs). A from-scratch new-episode reproduction additionally needs:
`scdet` command + log, a `cuts_frames.txt` generator, a decision on the
`verify_all.csv` name, and manual backup before `hq_trace.py` re-traces.
