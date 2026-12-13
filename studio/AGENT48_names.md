# AGENT48 — Naming-consistency audit (read-only, no renames made)

**Scope:** `traced/*.mp4`, `traced/*_log.txt`, `traced/anchors/verify_*.csv` (v5/v6/v7/raster/baseline),
`traced/frames_all/`, `traced/out_frames_v6|v7/`, `traced/*.py` + `traced/eval/*.py`,
`originals/*.mp4`, root `videoplayback.mp4`, `studio/AGENT*.md` + other studio docs/logs/scripts, `studio/data/`.
**Snapshot:** 2026-12-13 ~18:07 +07. **Live-workspace warning:** the tree was changing during the audit —
new `AGENT21–50_*` files kept appearing and `studio/build_data_v7_log.txt` was locked/in-progress
(258 → 326 B, growing) with `studio/thumbs/` only partly regenerated. Statements below are
"on disk at snapshot"; several AGENT01–20 claims were already stale by then (noted as such).

## 1. Deliverable MP4s — the v7 promotion trap

Evidence for a promotion rename chain (size + mtime, **not** hash-verified):

- Pre-promotion docs (AGENT01/02/03/06/07/15/16/20) consistently record
  `captain_traced_v7.mp4` = 444,944,964 B and `captain_traced.mp4` = 444,316,662 B "(v6)",
  with **`captain_traced_v6_backup.mp4` absent** (AGENT01 §3, AGENT03, AGENT15: probed repeatedly, missing).
- At snapshot: `captain_traced.mp4` = **444,944,964 B, mtime 17:17:36** (= `render_v7_log.txt` DONE time),
  `captain_traced_v6.mp4`/`_v7.mp4` **do not exist**, and `captain_traced_v6_backup.mp4` = **444,316,662 B, mtime 16:04:52**
  (= `render_v6_log.txt` DONE time). I.e. `…_v6.mp4 → captain_traced.mp4 → captain_traced_v6_backup.mp4`
  and `…_v7.mp4 → captain_traced.mp4`, in two promotion steps (v6 promoted by ~16:04, v7 by 17:17).
- Code defaults all point at the unversioned name, so they silently changed meaning at promotion:
  `traced/render_video.py:24`, `traced/verify_all.py:7`, `studio/build_data.py:29` (`FIN`),
  `studio/build_diff.py:9` (`FIN`), `traced/eval/error_budget.py:24`.

| Current on-disk name | Size / mtime | Creation name in log | Problem |
|---|---|---|---|
| `traced/captain_traced.mp4` | 444,944,964 B, 17:17:36 | `captain_traced_v7.mp4` (`render_v7_log.txt:1512` DONE) | **Name hides version.** Every pre-17:17 doc that says "captain_traced.mp4 = v6" (README_PIPELINE:461, studio/README, AGENT20 §5) is now wrong for the bytes on disk. A reader searching `*v7*.mp4` finds nothing. |
| `traced/captain_traced_v6_backup.mp4` | 444,316,662 B, 16:04:52 | `captain_traced_v6.mp4` (`render_v6_log.txt:1445` DONE) | Correct final-state pattern (`_v<N>_backup` = superseded), but it did not exist when AGENT01/03/15/20 were written — those files' "ABSENT" tables are stale. |
| `traced/captain_traced_v5_backup.mp4` | 429,293,845 B, 14:55:41 | (pre-dates v6/v7 logs) | Consistent with the `_v<N>_backup` rule. Good. |
| `traced/captain_lossless_raster.mp4` | 3,247,393,277 B, 17:36:01 | (no `render_*_log` for it in `traced/`) | **No version suffix at all**, unlike every traced MP4. Also "raster" is used for two different comparisons (see §2): gate vs 720 master, and ref vs 1080 reference. |
| `originals/captain_instant_original.mp4` | 30,507,585 B | — | Role = 720×1280 gate master (source of `frames_all/`), the only file with audio. Name says "original" but is *not* the 1080 reference. |
| `videoplayback.mp4` (root) | 72,270,330 B | — | Role = 1080×1920 studio Reference (`build_data.py:28`, `build_diff.py:8`, `verify_vs_ref.py:7`). No episode slug, no resolution/role in name; sits at root while the other master is in `originals/`. The pair is the easiest swap-by-mistake in the workspace (AGENT07 §1c). |
| `studio/data/diff.mp4` | 288,376,185 B, **16:19:20** | `build_diff_v6_log.txt` | Unversioned output built from `FIN=captain_traced.mp4` **when that file was still v6**. Name gives no hint it is v6-derived while `captain_traced.mp4` is now v7. No `build_diff_v7_log.txt` exists. |

Double-extension transient also worth knowing: renders pass through `<out>.video.mp4`
(e.g. logs show `captain_traced_v7.mp4.video.mp4`, `render_video.py:105`) — globbing `*.mp4`
mid-render catches these; `captain_traced_video.mp4` in README_PIPELINE:227/281 is the retired
two-name flow, not a missing deliverable.

## 2. Verify CSVs (`traced/anchors/`) — three naming regimes in one directory

All five present CSVs share header `frame,t,shot,mae_half`, 5,391 lines (header + 5,390):

| CSV (in `traced/anchors/`) | Size / mtime | Log pair in `traced/` | Regime / ambiguity |
|---|---|---|---|
| `verify_all_v5.csv` | 111,071 B, 02:44:38 | none with that stem (closest: baseline, below) | Canonical-pattern: `<script-ish>_<version>`. **Hardcoded** as gate input by `traced/densify_gate.py:37` and is `studio/build_data.py:50` default (`GATE_VER` regex `v\d+` → `v5`). |
| `verify_all_v6.csv` | 110,914 B, 16:08:55 | `verify_v6_log.txt` | Same CSV pattern; log drops `_all` (`verify_v6` ≠ `verify_all_v6`). |
| `verify_all_v7.csv` | 110,920 B, 17:22:09 | `verify_v7_log.txt` (mean 7.68, over12=10) | Current official gate for the promoted final. **Nothing hardcodes it** — `build_data.py` needs `GATE_CSV=verify_all_v7.csv` env override. |
| `verify_baseline_check.csv` | 111,087 B, 15:51:11 | `verify_baseline_log.txt` (mean 7.87, over12=170) | **Second, conflicting "v5-era" figure.** Timestamp sits between v5 backup (14:55) and v6 render (16:04); stats are close to but not identical with `verify_all_v5.csv` (7.8560/168/>15=2 vs 7.8748/170/>15=3, AGENT20 §6-P5, AGENT06:94). Stem breaks the pattern twice: `baseline` instead of `_v<N>`, and `_check` suffix present in CSV but absent in log stem. No in-file explanation of the delta was found by AGENT20/06. |
| `verify_raster_gate.csv` | 109,960 B, 17:41:42 | `verify_raster_gate_log.txt` (mean 0.53) | Parallel CSV↔log stems (the good example), but no version number: `raster` replaces `_v<N>`, so a future raster re-encode overwrites/overloads this name. Subject is `captain_lossless_raster.mp4` vs the 720 `frames_all` gate — neither word (`gate` is the only hint) says which MP4 or which reference. |
| — `verify_raster_ref.csv` **MISSING** | — | `verify_raster_ref_log.txt` (910 B, 17:58:20; tail now shows completed `fullres1080/half360 n=5390` summary — AGENT17/20 "incomplete/stops at 3000" is stale) | **Log-only, pattern-breaking:** `studio/verify_vs_ref.py` prints to stdout and has no CSV writer at all, so every `verify_vs_ref` run (any MP4 vs 1080 ref) can only ever produce a log. Anyone globbing `verify_*.csv` misses this entire comparison class. |

Referenced-but-absent CSV names (scripts/docs will fail or mislead):

- `anchors/verify_all.csv` — **default** output of `traced/verify_all.py:8` and hardcoded input of
  `traced/densify4.py:31`, `traced/eval/analyze_verify.py:5`, `traced/eval/size_densify4.py:7`. Missing on disk;
  all versioned CSVs required explicit `argv[2]`. A bare `verify_all.py` run would create a 6th,
  unversioned CSV that looks canonical but is just "whatever was verified last".
- `anchors/verify_all_v2.csv` / `_v3.csv` / `_v4.csv` — hardcoded by `traced/eval/map_hq.py:16`,
  `map_hq2.py:16`, `map_hq96.py:16`, `error_budget.py:20`; `v4` also cited in README_PIPELINE:436.
  None exist (only v5/v6/v7). These eval scripts are frozen/broken as-is.
- Other anchor CSVs use yet other stems: `mae.csv`, `sim.csv`/`sim2.csv` (359-row sampled gates),
  `densify_mae.csv`, `densify2_mae.csv`, `densify3_mae.csv`, `densify4_mae.csv`, `densify_gate_mae.csv`,
  `hq_mae.csv`, `hq_mae2.csv`, `hq96_mae.csv`. Generation is encoded as glued suffix (`densify2`, `hq96`),
  `_mae` suffix here but not in `sim*`. Same "version by filename archaeology" problem, lower stakes.

## 3. Logs (`*_log.txt`) — stems usually, but not always, mirror outputs

All logs at snapshot are UTF-16LE (FF FE BOM) — encoding is uniform, naming is not.

| Log | Mirrors | Issue |
|---|---|---|
| `traced/render_v6_log.txt` / `render_v7_log.txt` | `captain_traced_v6.mp4` / `_v7.mp4` (DONE lines) | Creation names no longer exist (§1). Log names are the only remaining on-disk evidence linking bytes → version. |
| `traced/verify_v6_log.txt` / `verify_v7_log.txt` | `verify_all_v6.csv` / `_v7.csv` | Stem mismatch (`verify_v6` vs `verify_all_v6`) — the pair is only findable by reading the log tail. There is **no** `verify_v5_log.txt` for the v5 canonical CSV. |
| `traced/verify_baseline_log.txt` | `verify_baseline_check.csv` | `_check` dropped in log stem (see §2). |
| `traced/verify_raster_gate_log.txt` / `verify_raster_ref_log.txt` | `verify_raster_gate.csv` / (no CSV) | Perfect mirror for gate; phantom mirror for ref. |
| `traced/densify_gate_log.txt`, `extract_frames_log.txt` | unversioned single runs | Fine today; a rerun silently overwrites the only record. No `densify_log`, `extract_frames_v<N>_log`, etc. |
| `studio/build_data_v6_log.txt` (2,036 B, complete) / `build_data_v7_log.txt` (in progress at snapshot) | `studio/data/*.json` generation | Good versioned-stem pattern, **but outputs are unversioned** (`episode.json`, `frames.json`, `anchors.json`) — version lives only in `episode.json:meta.gate.version`, still `"v6"` at snapshot while `captain_traced.mp4` is v7 bytes. Mid-rebuild, `studio/thumbs/shot_*.jpg` (and `worst/`) are a mix of 16:11 v6 and 18:00+ v7 files in one unversioned dir. |
| `studio/build_diff_log.txt` (15:29) vs `studio/build_diff_v6_log.txt` (16:19) | both → `studio/data/diff.mp4` | Duplicate-log ambiguity: same 362 B size, different hashes, same output. The unversioned one is superseded but nothing in either name says so. No v7 pair exists. |

## 4. Frame directories and anchor plates

| Dir / pattern | On disk | Issue |
|---|---|---|
| `traced/frames_all/` | 5,390 JPGs, `00001–05390.jpg` (1-indexed, file *n* = frame *n−1*) | Unversioned — correct as the single source-master dump, but the name doesn't say which master (must be `originals/captain_instant_original.mp4` 720p, **not** root `videoplayback.mp4`; AGENT07 §1c). |
| `traced/out_frames_v6/`, `traced/out_frames_v7/` | 5,390 each, `00001–05390.jpg` | Versioned correctly per render. But code default is bare `out_frames/` (`render_video.py:16,23`) which **does not exist** (only via explicit `--out-frames`); no `out_frames_v5/` (v5's intermediate was cleaned). README_PIPELINE:10/471 still describes bare `out_frames/` as the intermediate. A rerun with defaults would recreate `out_frames/` and look like a third, unversioned generation. |
| `traced/anchors/aNNN_<pct>.json` (333) + `rNNN_<pct>.jpg` (333) | pct = `12/50/88` | Single underscore. |
| `traced/anchors/aNNN__t<ms>.json` (3,465) + `rNNN__t<ms>.jpg` (3,465) | `t` = depicted time in ms | Double underscore — a deliberate second pattern (`render_video.py:51-55` parses both), but `_12` vs `__t12000` is the classic glob/regex trap; documented in AGENT07/08, invisible from filenames alone. |
| `studio/_k128_backup_v6/` (19 json+jpg pairs) | — | Proper `_v6` suffix; sibling `studio/_k128_test2/` uses vague `_test2` (no version, no purpose). |
| `studio/_k128_plan.py` vs `studio/_k128_plan6.py` | reads `verify_all_v5.csv` / `verify_all_v6.csv` respectively | **Version encoding differs from everywhere else:** implicit (no suffix = v5) vs glued `6`. Compare `_lossless_probe.py` (leading-underscore scratch, no version). |
| `studio/thumbs/shot_000–110.jpg`, `studio/worst/{worst_NN,ref_NNNNNN,traced_NNNNNN}.jpg` | mixed mtimes | Unversioned canonical-current outputs (fine once a build completes atomically), but `ref_NNNNNN` (5-digit frame) vs `worst_NN` (rank) vs `shot_NNN` (shot) are three index bases in adjacent dirs with nothing in the name saying so. |

## 5. Scripts and docs — three coexisting regimes

- **`traced/*.py` generations:** `densify.py`, `densify2.py`, `densify3.py`, `densify4.py`, `densify_gate.py`;
  `measure_sim.py`/`measure_sim2.py`; `eval/map_hq.py`/`map_hq2.py`/`map_hq96.py`, `hq_list.txt`/`hq_list2.txt`/`hq96_list.txt`.
  Suffix = glued number (round 2/3/4) or glued parameter (`96`, `gate`). Freezing these is fine;
  *extending* the pattern (`densify5`? `densify_gate2`?) is where it breaks. `run_hq.py` vs `hq_trace.py`
  (driver vs worker) is the one clear naming pair.
- **`studio/AGENT##_<topic>.md`:** zero-padded 2-digit number + lowercase snake topic — consistent.
  42 files at snapshot (AGENT01–50 sparse). Gaps (e.g. 28, 31, 32, 34, 43, 46, 47 at snapshot) are
  in-flight siblings appearing during the audit, **not deletions — do not renumber**: AGENT files
  cross-cite each other by number (e.g. AGENT20 cites AGENT01/02/06/07/15/16). This file
  (`AGENT48_names.md`) fits the regime.
- **Non-AGENT studio docs:** `README.md`, `QA_REPORT.md`, `DATA_AUDIT.md`, `ANALYSIS_DEEP.md`,
  `CLEANUP_AUDIT.md`, `CLEANUP_<area>.md` — uppercase-snake regime coexisting with AGENT regime;
  `traced/README_PIPELINE.md` is a third, prefixed form. Harmless if roles are stated in-file,
  confusing when globbing `studio/*.md` for "the docs".

## 6. Recommended canonical final state (proposals only — nothing renamed)

**Rule 1 — one unversioned final + versioned backups (MP4s).** Keep exactly this pattern, which the
workspace has already converged on:
- Canonical final: `traced/captain_traced.mp4` *(= v7 bytes; all code defaults already point here)*.
  Do **not** resurrect `captain_traced_v7.mp4` as a second final. Instead document the promotion
  once (README_PIPELINE + studio/README): "v7 render (`render_v7_log.txt` DONE
  `captain_traced_v7.mp4`, 444,944,964 B) promoted to `captain_traced.mp4`".
- Superseded finals stay `captain_traced_v<N>_backup.mp4` (v5 ✓, v6 ✓). Next promotion follows the
  same rename chain. This makes "search `*backup*` = history, bare name = current" always true.
- Raster: version the class at freeze → `traced/captain_lossless_raster_v1.mp4`
  (kept only if a second raster encode is ever retained; otherwise document
  `captain_lossless_raster.mp4` as "raster v1").

**Rule 2 — CSV stem = log stem = `<job>_<subject-tags>_v<N>`, logs mirror CSVs exactly.**
- Traced gate (keep existing, it is the de-facto standard): `verify_all_v<N>.csv` +
  `verify_v<N>_log.txt`. Add the missing v5 log only if regenerated — do not fabricate one.
- Baseline recheck: rename (when renames are authorised) to `verify_all_v5_recheck.csv` +
  `verify_v5_recheck_log.txt`, filed as *non-official recheck of the v5 era*, or retire it —
  its differing stats (7.87/170 vs official 7.86/168) must not circulate as a second "v5 gate".
- Raster pair: `verify_raster_gate_v1.csv` + `verify_raster_gate_v1_log.txt`;
  `verify_raster_ref_v1.csv` + `verify_raster_ref_v1_log.txt`. The ref CSV requires adding a
  CSV writer to `studio/verify_vs_ref.py` (currently stdout-only) — until then, treat
  `verify_raster_ref_log.txt` as log-only by design and say so in README_PIPELINE.
- **Do not create unversioned `verify_all.csv`.** Point `densify4.py` / `eval/*` hardcoded
  `verify_all.csv` and missing `verify_all_v2/v3/v4.csv` at `verify_all_v7.csv` (current official)
  or an env/argv override, matching `build_data.py`'s `GATE_CSV` pattern. Likewise change
  `build_data.py:50` default from `verify_all_v5.csv` to the current official `verify_all_v7.csv`
  at freeze (and `GATE_VER` fallback `v5` → derive-or-fail).

**Rule 3 — studio outputs stay unversioned-canonical, version lives in logs + `episode.json`.**
`studio/data/{episode,frames,anchors}.json` and `studio/data/diff.mp4` keep their names (UI paths),
but final state requires: completed `build_data_v7` rebuild so `meta.gate.version == "v7"` matches
`captain_traced.mp4` bytes; a `build_diff_v7_log.txt` rebuild of `diff.mp4` from the v7 final;
retire `build_diff_log.txt` (superseded by `_v6`, then `_v7`). Log rule: `<script>_v<N>_log.txt`
mirrors the gate version consumed, never the output name.

**Rule 4 — frame dirs:** `frames_all/` stays bare (single master dump) but document its source
(`originals/captain_instant_original.mp4`) wherever the name appears. Retained renders stay
`out_frames_v<N>/`; change `render_video.py` default `--out-frames` from `out_frames/` to
`out_frames_v<N>` (per-invocation) or document bare `out_frames/` as transient scratch only.
At freeze, retain at most the final generation's `out_frames_v7/` (or none, per README's
"not retained" note) — not both v6+v7.

**Rule 5 — masters: document, don't rename (yet).** `videoplayback.mp4` (1080 ref) and
`originals/captain_instant_original.mp4` (720 gate master, only audio) are hardcoded in
5+ scripts and in `episode.json:meta.source`. Renaming either alone breaks the pipeline.
If ever unified, do it as one change: `originals/captain_instant_1080p_ref.mp4` +
`originals/captain_instant_720p_master.mp4`, updating all `REF` constants together.

**Rule 6 — freeze legacy script/doc names; fix only the misleading defaults.**
Don't rename `densify2/3/4`, `map_hq2/96`, `sim2`, AGENT files (cross-cited), or `CLEANUP_*`/
uppercase docs. Proposed scratch tidy (optional, low priority):
`studio/_k128_plan.py → _k128_plan_v5.py`, `_k128_plan6.py → _k128_plan_v6.py`
(aligns with Rule 2's `_v<N>`), and `_k128_test2/` → purpose-named or folded into
`_k128_backup_v6/`'s note. Update README_PIPELINE §counts/specs (lines 10, 227-229, 436, 461-485,
509-511, 532-562) and studio/README (lines 355-503) wording that still calls
`captain_traced.mp4` "v6", cites missing `verify_all_v4.csv`, or describes bare `out_frames/`.

**Bottom line:** the only load-bearing ambiguities are (1) `captain_traced.mp4` silently became
v7 while `episode.json`/`diff.mp4` still describe v6, and (2) `verify_baseline_check.csv` is a
second, unexplained v5-era gate wearing a non-pattern name. Everything else is pattern drift
that Rule 1–6 above freezes without breaking existing code paths.
