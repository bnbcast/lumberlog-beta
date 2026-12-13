# AGENT54 — Captain-specific literals audit (STATIC, traced/*.py + studio/*.py)

Snapshot: **2026-12-13 20:33**, after main-session EP_* sweep landed 20:28–20:32
(`build_data.py` 20:30:25, `densify_gate.py` 20:31:03, `detect_cuts.py` 20:32:22,
`densify4.py` 20:28:03, plus `batch_trace/densify*/hq_trace/measure_sim*/verify_all`
in the same window). Line numbers are as of this snapshot; files were changing
under the audit (e.g. `build_data.py:30` flipped mid-read).

Scope: top-level `traced/*.py` (16 files) + `studio/*.py` (4 files).
`traced/eval/*.py` is out of the requested glob — appendix §5 only.
Labels: **FIXED-BY-ENV** = `os.environ.get('EP_*'/'GATE_CSV', <Captain default>)`
(Captain values remain the unset-default) · **FIXED-BY-ARGV** = CLI/argv override,
Captain default (not env) · **STILL-HARDCODED** = no override.

## 1. The two target files

### studio/build_data.py
| Literal | Location | Status |
|---|---|---|
| `30` fps | `:30 FPS=float(os.environ.get('EP_FPS','30'))`; uses `:88 round(tnom*FPS)`, `:356 round(f/FPS,3)`, `:377 'fps':FPS` | FIXED-BY-ENV |
| `179.67` duration | `:31 EP_DURATION=…get('EP_DURATION','179.67')`; uses `:41 +[EP_DURATION]`, `:377 'duration':EP_DURATION` | FIXED-BY-ENV |
| `1080`/`1920` | `:32-33 EP_W/EP_H` env; emitted `:377` | FIXED-BY-ENV |
| `5390` frames | derived `:61 NFRAMES=max(mae_by_frame)+1`; `:5` docstring only | FIXED-BY-ENV (docstring stale) |
| gate CSV | `:52 GATE_CSV env, default verify_all_v9.csv`; `:53` ver derived | FIXED-BY-ENV |
| `videoplayback.mp4` REF / `captain_traced.mp4` FIN | `:28`, `:29`; meta `:376` | STILL-HARDCODED |
| meta title/creator/episode/aspect/date | `:375` Captain Instant/rinslystories/Roblox Shorts #1; `:378 '9:16', audio False`; `:386 '2026-12-13'` | STILL-HARDCODED |
| gate half-res `360×640` | `:180`, `:185` | STILL-HARDCODED |

### traced/densify_gate.py
| Literal | Location | Status |
|---|---|---|
| `30` fps | `:18 EP_FPS env`; uses `:33 round(tnom*FPS)`, `:51 round(f/FPS,4)`, `:89 round(t*FPS)` | FIXED-BY-ENV |
| `179.67` | `:19 EP_DURATION env`; use `:23 +[DURATION]` | FIXED-BY-ENV |
| gate CSV | `:39 GATE_CSV env` (default **v9** since 20:31 edit; was `verify_all_v5.csv`) | FIXED-BY-ENV |
| source `originals/captain_instant_original.mp4` | `:17 REF` | STILL-HARDCODED |
| `Pool(7)` | `:91` | STILL-HARDCODED (machine size, not episode) |
| docstring "v5 gate" | `:1` | stale comment |

Transitive check: `densify_gate.py:12`/`densify4.py:9` import `densify.trace_job` —
now clean: `densify.py:12 NFRAMES=round(DURATION*FPS)`, `:20 min(NFRAMES, round(t*FPS)+1)`.

## 2. Remaining STILL-HARDCODED code literals (top-level, post-sweep)

Only **three** episode-spec code literals survive in top-level `*.py`:

| # | Literal | Location | Status |
|---|---|---|---|
| 1 | `179.67` final cut | `traced/parse_cuts.py:6` (`+ [179.67]`) | STILL-HARDCODED |
| 2 | `5390` nframes | `traced/render_video.py:27 --nframes default=5390` | FIXED-BY-ARGV |
| 3 | `30` fps (diff stream) | `studio/build_diff.py:11 W,H,FPS=540,960,30` (docstring `:1`) | STILL-HARDCODED |
| — | `5390` | `studio/build_data.py:5` docstring only | comment |

Everything else `5390`/`179.67`/`*30`/`/30` in top-level code is now behind
`EP_FPS`/`EP_DURATION` env defaults (see §4). No `5389` anywhere.

### Other Captain-specific literals still hardcoded (not fps/duration)
| Literal | Locations | Override? |
|---|---|---|
| gate `360×640` resize (½ of 720×1280 source) | `build_data.py:180,185`; `batch_trace.py:73`; `densify.py:40`; `hq_trace.py:100`; `measure_sim.py:34`; `measure_sim2.py:34`; `verify_all.py:21-22`; `studio/verify_vs_ref.py:17`; `trace_one.py:98 mae_at(360,640)` | none — STILL |
| `720×1280` detector input | `trace_one.py:20 FaceDetectorYN_create(YUNET,'',(720,1280),…)` | none — STILL |
| `540×960` diff size | `studio/build_diff.py:11` | none — STILL |
| `1080×1920` render-out | `render_video.py:16 OW,OH` globals (initial only), `:28-29 --width/--height` defaults | FIXED-BY-ARGV |
| `captain_instant_original.mp4` | `densify_gate.py:17`; `extract_frames.py:12` (argv[1] override); `detect_cuts.py:78` (`--video` default) | mixed |
| `captain_traced.mp4` | `build_data.py:29,376`; `build_diff.py:9`; `render_video.py:24 --out` default; `verify_all.py:9` argv default; `verify_vs_ref.py:8` argv default | mixed (build_data/build_diff STILL) |
| `videoplayback.mp4` | `build_data.py:28,376`; `build_diff.py:8`; `verify_vs_ref.py:7` | none — STILL |
| `Pool(7)` | `batch_trace.py:87`; `densify.py:61`; `densify2.py:41`; `densify3.py:44`; `densify4.py:56`; `densify_gate.py:91`; `hq_trace.py:106` | none (render_video `--workers` default 7 `:30` = FIXED-BY-ARGV) |

## 3. Absolute paths (filesystem) — 3 code hits, all STILL-HARDCODED
| Path | Location | Note |
|---|---|---|
| `C:\Users\User\Documents\OpenCode\PohonCerita\analysis\face_detection_yunet_2023mar.onnx` | `traced/trace_one.py:19`, `traced/hq_trace.py:10` | outside repo; no env/argv override (hq_trace's `HQK/HQEPS/…:11-12` envs don't cover it) |
| `C:\Users\User\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe` | `traced/render_video.py:86` | last-resort fallback after `--ffmpeg` (`:31`) and `shutil.which`; pins machine+Python311+version. Contrast `detect_cuts.py:20-27`/`build_diff.py:14-19`: `imageio_ffmpeg.get_ffmpeg_exe()`→`which`, no absolute path |

Not absolute paths: `build_data.py:95-96 '/traced/anchors/…'` and `:376` are
root-relative **web URLs** written into JSON (served by `studio/server.py`).
False positives: `server.py:5,77` `127.0.0.1` URL. Cwd-relative (fragile, not
absolute): `parse_cuts.py` `open(r'traced\scdet.log')` / `open(r'traced\cuts.txt','w')`
— requires repo-root cwd.

## 4. FIXED-BY-ENV inventory (main-session sweep, 20:28–20:32)
Env definitions (Captain value = default in every case):
`build_data.py:30-33,52` · `densify_gate.py:18-19,39` · `densify4.py:13-15` ·
`detect_cuts.py:81` (`EP_FPS`; `:92,98 EP_DURATION` default `'0'`→probed, the one
file with no Captain duration default) · `batch_trace.py:13-15` ·
`densify.py:10-12` · `densify2.py:10-11` · `densify3.py:10-11` ·
`hq_trace.py:13-14` · `measure_sim.py:8-10` · `measure_sim2.py:8-10` ·
`verify_all.py:7-8`. `NFRAMES=round(DURATION*FPS)` derived at
`batch_trace.py:15`, `densify.py:12`, `measure_sim.py:10`, `measure_sim2.py:10`.
Uses verified at e.g. `batch_trace.py:84`, `densify.py:20`, `measure_sim.py:26,32`,
`measure_sim2.py:20,25`, `densify2.py:33,36`, `densify3.py:20,38,40`, `hq_trace.py:60`.

Clean (never had episode literals): `traced/run_hq.py` (argv paths),
`studio/server.py` (root derived `:10`, port argv `:76`),
`traced/extract_frames.py` re fps/duration (probes `CAP_PROP_FRAME_COUNT:18`;
only the captain filename default + `720x1280/1080x1920` docstring `:3-4` remain),
`traced/trace_one.py` re fps/duration (none; only §2/§3 items above).

## 5. Appendix — traced/eval/*.py (outside requested glob)
STILL-HARDCODED: `map_hq.py:3,13,24,32` · `map_hq2.py:3,13,26` ·
`map_hq96.py:3,13,21` · `compare_hq.py:13,18` (+`:21 360×640`) ·
`error_budget.py:7,17,29` (+`:20 verify_all_v4.csv`, `:24 captain_traced.mp4`, `:37 720×1280`).
FIXED-BY-ENV: `analyze_verify.py:3-4,6` (EP_FPS/EP_DURATION/GATE_CSV),
`size_densify4.py:7` (GATE_CSV).

## 6. Sweep notes / false positives excluded
`30` non-fps hits ignored: kmeans `TERM_CRITERIA…,30,…` (`batch_trace.py:16`-orig,
`trace_one.py:24`, `hq_trace.py:23`-orig), `build_data.py:237` hist bins `[30,8]`,
`build_data.py:300` resize `(30,53)`, docstrings (`measure_sim2.py:1`, `build_diff.py:1`,
`densify4.py:5`). Data files (`cuts_frames.txt` sentinel `5390`, logs, JSON) out of scope.
