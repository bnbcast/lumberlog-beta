# Engine2 Cleanup Report

Date: 2026-12-13
Scope: top-level `engine2/` only. No other project files were deleted or modified; this report is the only file added.
Result: **SAFE-DELETED**

## Measured before deletion

- Path: `C:\Users\User\Documents\OpenCode\RobloxShorts\engine2`
- Type: real directory, not a junction/reparse point; no child reparse points.
- Top-level contents: `out/` only.
- Total: **2 files, 141,582,425 bytes (135.02 MiB)**.

| File | Bytes | SHA-256 |
|---|---:|---|
| `engine2/out/captain_instant_ENGINE2.mp4` | 107,022,381 | `67299F4F27E6C80B63A32E209CDEAD4CBD155CCD991E6242F902D7FDE1E5DB36` |
| `engine2/out/narration.wav` | 34,560,044 | `D9CBBA6199EE2F1032681733AF43D2564E86ECEBBA146D278BB2A35323B6EFE5` |

`engine2/package.json` and `engine2/README*` do **not** exist. The directory contains no JS, HTML, Python, or other source files at all. Contrary to the task's assumption, `engine2/` is not an engine source tree; it is an output-only directory from the superseded engine. There was no engine source in it to preserve.

## Evidence checked

### Code/data references

Scanned `studio/*.js`, `studio/*.html`, `studio/*.py`, `traced/*.py`, and `traced/README_PIPELINE.md` for `engine2` (case-insensitive), then repeated the scan across all 3,675 non-`blockrig/.git` text files.

| File:line | Reference | Assessment |
|---|---|---|
| `traced/render_video.py:25` | `--narration` default = `.../engine2/out/narration.wav` | Active code, but **optional**, not a dependency |
| `traced/README_PIPELINE.md:280` | historical note that narration path is `engine2/out/narration.wav`, Captain-specific | Historical documentation |
| `studio/CLEANUP_studio.md:34` | scope note mentioning `engine2/` | Cleanup metadata, not code |
| `studio/CLEANUP_traced.md:4` | scope note mentioning `engine2/` | Cleanup metadata, not code |

- **`studio/` code has zero references** to engine2.
- **No `traced/*.py` file except `render_video.py` has any reference.**
- `render_video.py` only muxes narration if the file exists (lines 108-112); otherwise it renames the rendered video and succeeds. Deleting the WAV makes a default rerun produce a video-only file, which matches the current deliverable and the stated "audio is no longer wanted" requirement.
- The full text scan found no other code, config, or data reference to engine2.

### Current pipeline dependency check

- `studio/build_data.py:8` describes `traced/captain_traced.mp4` as the **"video-only final"**; lines 27-28 set `REF = videoplayback.mp4` and `FIN = traced/captain_traced.mp4`.
- `studio/index.html:59,63` loads `/videoplayback.mp4` and `/traced/captain_traced.mp4`. Both exist.
- `traced/captain_traced.mp4` exists: 429,293,845 bytes, modified 2026-12-13 14:55. ffmpeg reports 1080x1920 H.264, 30 fps, 179.67 s, **no audio stream**. It is self-contained.
- The final traced MP4 is newer than both engine2 outputs (engine2: 2026-12-12).
- The only WAV anywhere under the project root was `engine2/out/narration.wav` (confirmed by recursive `*.wav` scan and hash); there was no duplicate or backup.
- `out/captain_instant_ENGINE2.mp4` was not referenced anywhere, and is superseded by the newer `traced/captain_traced.mp4`.

### Unique/unbacked data

- The old engine2 MP4 was a unique superseded render, explicitly declared obsolete by the task.
- The narration WAV was the only audio copy, but audio is explicitly no longer wanted, and the rendering path treats it as optional.
- No data under `engine2/` is needed by the current studio or the final traced deliverable. Nothing had to be regenerated or preserved first.

## Deleted

- `engine2/out/captain_instant_ENGINE2.mp4`
- `engine2/out/narration.wav`
- Directories `engine2/out/` and `engine2/` (recursively; deletion succeeded with no file locks).

**Disk freed:** 141,582,425 logical bytes (**135.02 MiB**); observed C: free-space increase immediately after deletion: 141,619,200 bytes (**135.06 MiB**), a 36,775-byte difference from filesystem allocation/rounding.

## Post-deletion verification

- `C:\Users\User\Documents\OpenCode\RobloxShorts\engine2` does not exist.
- Root still contains exactly the intended survivors: `blockrig/`, `originals/`, `studio/`, `traced/`, `opencode.jsonc`, `videoplayback.mp4`.
- `traced/captain_traced.mp4` is still 429,293,845 bytes; `videoplayback.mp4` is still 72,270,330 bytes; `originals/captain_instant_original.mp4` is still 30,507,585 bytes.
- The two known references listed above remain, but neither creates a runtime requirement for the deleted files.

## Warnings / follow-up

1. `traced/render_video.py:25` now has a stale default path to the deleted narration WAV. This is safe because the file is optional and absence is handled, but a future maintainer may want to remove or parameterize that default. `traced/` was out of scope and was not modified.
2. The task expected `engine2/package.json`/README and a Three.js engine source tree; neither existed. The directory was output-only. This mismatch is documented above; it does not affect deletion safety.
3. Other cleanup agents were writing under `studio/` and `traced/` during this task; the measurements and integrity checks above apply to `engine2/` and the key deliverables specifically.

Conclusion: deletion was safe and completed.
