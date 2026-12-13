# AGENT55 — AGENT07 reproducibility re-check (post-hardening, read-only)

Scope: re-run of the AGENT07 named breaks only — `scdet.log`/`detect_cuts.py`,
`densify4` `GATE_CSV`, `cuts_frames.txt` generator, `render_video.py` defaults.
Method: re-read files at start; glob/grep/Test-Path + read-only list arithmetic.
**No pipeline script was run** (equivalence of the new detector is therefore
static/unverified, see below).

## Mid-check edit warning (mtimes)

| File | Snapshot 1 — 2026-12-13 20:27:53 | Snapshot 2 — 20:28:22 | End — 20:30:08 |
|---|---|---|---|
| `traced/scdet.log` | MISSING | MISSING | MISSING |
| `traced/detect_cuts.py` | 4,766 B, mtime 20:27:16 (landed <1 min before snapshot 1) | same | same |
| `traced/densify4.py` | **2,416 B, mtime 2026-12-12 19:04:13 — old hardcoded version** | **2,670 B, mtime 20:28:03 — edited mid-check** | same as snapshot 2 |
| `traced/render_video.py` | 5,464 B, mtime 15:26:06 | same | same |
| `traced/densify_gate.py` | 3,721 B, mtime 18:31:12 | same | same |
| `traced/README_PIPELINE.md` | 32,372 B, mtime 19:09:44 | same | same |

`densify4.py` was re-read in full after the mid-check edit; the densify4
finding below is against the 20:28:03 version. Stability window is only
~2 min (20:28:03–20:30:08) — re-check if the main session edits further.

## Verdict: CONDITIONAL PASS (improved over AGENT07)

Mainline Captain chain breaks #2 (densify4 input) and #3 (no `cuts_frames`
generator) are **fixed**; break #1 (`scdet.log`) is **bypassed** by a new
detector but not proven equivalent. Remaining breaks are ancillary
(eval helpers, a stale gate default, legacy `parse_cuts.py`, docs) — listed
at the end, per brief.

## Targeted re-checks

### 1. `scdet.log` still missing, but `detect_cuts.py` exists — FIXED-BY-REPLACEMENT (unverified equivalence)

- `traced/scdet.log`: **still MISSING** at start and end. Legacy
  `traced/parse_cuts.py:2` still opens `traced\scdet.log` (UTF-16, cwd-relative)
  and **still cannot re-run as-is**. AGENT07 break #1 stands for that tool.
- `traced/detect_cuts.py` (new, 4,766 B, mtime 2026-12-13 20:27:16): docstring
  "replaces the lost scdet step". Detect mode runs ffmpeg
  `select='gt(scene,{threshold})',metadata=print:key=lavfi.scene_score`
  (default `--threshold 0.4`), parses `pts_time:` from stdout+stderr,
  filters `0.05 < t < duration-0.05`, writes `cuts.txt` + `cuts_frames.txt`
  (lines 38–57, 96–99). Frames-only mode regenerates `cuts_frames.txt` from
  an existing `cuts.txt` (lines 88–95). `--compare <ref>` diffs detected vs
  reference within ±1 frame (lines 61–71, 100–104). `__main__` guard ✓.
  ffmpeg resolution: `--ffmpeg` → imageio-ffmpeg → `shutil.which` (20–27).
- Caveats (why still conditional, not clean PASS):
  - **No run performed** (read-only brief): whether threshold 0.4 reproduces
    Captain's 110 cuts is unproven until a `--compare traced/cuts.txt` run.
  - `traced/README_PIPELINE.md` does **not** mention `detect_cuts.py`
    (grep: only stale `scdet.log` at line 356) — new tool is undocumented.
  - Cosmetic: dead nested `near()` in `compare()` (line 64–65), unused.

### 2. `densify4` GATE_CSV — FIXED (mid-check edit)

- Snapshot-1 version (2,416 B): hardcoded `anchors/verify_all.csv` at line 31;
  `verify_all.csv` (unversioned) is **still missing** on disk, so that version
  would fail as-is (AGENT07 break #2).
- Current version (2,670 B, mtime 20:28:03, re-read in full):
  `GATE_CSV = os.environ.get('GATE_CSV', 'verify_all_v9.csv')` (line 15),
  used at line 35 (`os.path.join(ANCH, GATE_CSV)`); also parameterized
  `EP_FPS` (13) / `EP_DURATION` (14), `cutf[-1] = round(DURATION*FPS)` (20).
- Default target exists: `traced/anchors/verify_all_v9.csv` present
  (110,920 B, 5,391 lines) alongside v5–v8. Bare `densify4.py` now resolves
  its gate input with **no copy/rename** of an unversioned CSV. Break #2 fixed
  for the mainline script.

### 3. `cuts_frames` generator — FIXED; sole writer is `detect_cuts.py`

- Generator list (repo-wide grep for `cuts_frames`): **only writer** is
  `traced/detect_cuts.py:55–57` (`write_outputs`: `[0] + round(cut*fps) +
  [round(duration*fps)]`, lines 47–57), reachable in both detect mode and
  frames-only `--cuts` mode. No other generator/list script exists
  (glob `*list*` = only `hq_list*.txt` inputs; `*cut*` = `cuts.txt`,
  `cuts_frames.txt`, `parse_cuts.py`, `detect_cuts.py`).
- All other hits are readers: `render_video.py:21`, `densify_gate.py:22`,
  `studio/build_data.py:40`, `traced/eval/map_hq*.py`, `eval/error_budget.py`.
- Static equivalence to on-disk file (read-only arithmetic, script not run):
  `cuts.txt` 110 lines (first 1.433, last 177.733); `cuts_frames.txt` 112
  lines (`0,43,110,151,200 … 5332,5390`); `[0]+round(cut*30)+[5390]` matches
  with **0 mismatches**. AGENT07 break #3 fixed.

### 4. `render_video.py` defaults — UNCHANGED, Captain-correct

Unchanged during check (5,464 B, mtime 15:26:06, stable start→end).
Defaults (lines 20–31): `--cuts traced/cuts.txt`, `--cutframes
traced/cuts_frames.txt`, `--anchors-dir traced/anchors`, `--out-frames
traced/out_frames`, `--out traced/captain_traced.mp4`, `--narration ''`,
`--fps 30`, `--nframes 5390`, `--width 1080`, `--height 1920`,
`--workers 7`, `--ffmpeg ''`. ffmpeg fallback (line 86): `--ffmpeg` →
`shutil.which('ffmpeg')` → hardcoded absolute imageio-ffmpeg Python311 path.
`load_cutf` (38–44) still falls back to `round(cut*fps)` + forced
`[0]`/`[-1]=nframes` if `cuts_frames.txt` is absent — render is not
hard-blocked on the file (now generatable anyway). Bare run = video-only
Captain render. No new break; AGENT07 gotchas unchanged: omit
`--narration ''`/`--ffmpeg ''` under PowerShell 5.1 (empty-arg drop),
Captain-specific defaults/hardcoded fallback path require flags on a
new episode.

## Remaining breaks only

1. **`parse_cuts.py` legacy path dead + detector equivalence/docs unproven:**
   `scdet.log` still missing → `parse_cuts.py:2` cannot re-run;
   `detect_cuts.py` (threshold 0.4) has not been run/compared against
   Captain's 110 cuts in this check, and `README_PIPELINE.md` never mentions
   it (stale `scdet.log` line 356). Run `detect_cuts.py --compare` +
   document it to close.
2. **Ancillary eval helpers still hardcode the missing unversioned CSV:**
   `traced/eval/size_densify4.py:7` and `traced/eval/analyze_verify.py:5`
   open `anchors/verify_all.csv` (missing) — both fail as-is despite
   `densify4.py` itself being fixed. `verify_all.py:8` default output is
   still that unversioned name (naming drift only; mainline unaffected).
3. **`densify_gate.py` gate default stale vs densify4/build_data:**
   `densify_gate.py:37` honours `GATE_CSV` but defaults to
   `verify_all_v5.csv`, while `densify4.py:15` and `studio/build_data.py:50`
   default to `verify_all_v9.csv`. With env unset, gate-densify silently
   uses the old v5 gate — set `GATE_CSV=verify_all_v9.csv` explicitly
   (README acknowledges the switch-over; code default not yet aligned).
4. **Carried over, existence-only this round:** `traced/anchors/hq_backup/`
   still missing (Test-Path false) — AGENT07 break #4 (HQ retrace revocation)
   not re-audited in depth here. `densify_gate.py:22–23` still requires
   `cuts_frames.txt` on disk and forces only `[0]` (relies on trailing
   sentinel) — now mitigated by the generator in #3, unchanged in code.
