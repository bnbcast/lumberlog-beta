# AGENT46 — v8 plan: selectively revert the 3 worsened K128 anchors

Read-only planning audit. **Nothing was executed for this plan** — no file in
`traced/` was copied, rendered, or verified by AGENT46. All numbers below are
modelled from `traced/anchors/verify_all_v6.csv` vs `verify_all_v7.csv`
(5,390 frames each; method per `studio/AGENT13_gatecsv.md`).

> **Concurrency warning (observed during this audit, not caused by it):**
> at audit start the 3 target anchors in `traced/anchors/` still held the v7
> (K128) versions. A later re-check in the same session found those exact
> 6 files already byte-identical to `studio/_k128_backup_v6/`, the other
> 16 backup anchors untouched, `traced/render_v8_log.txt` present and
> `traced/out_frames_v8/` filling (5,387/5,390 at 18:14:59). I.e. another
> session/process performed the selective restore and started the v8 render
> while this plan was being written. The restore commands in §5 are
> idempotent (copying the backup over an already-restored file changes
> nothing), but step 0 (preserving the v7 originals) can no longer be
> satisfied from `traced/anchors/` — see §6 rollback note.

## 1. Verdict in one line

Reverting **only** `a003__t6233`, `a013__t21833`, `a013__t21867` (`.json`+`.jpg`
each) is predicted to give: **max 14.83 → 13.66 (f1662), `>12` stays 10,
mean 7.6766 → 7.6755 (−0.0011; still 7.68 at 2 dp)**. The win is the max /
top-3 cleanup, not the mean or the `>12` count.

## 2. Model

Primary model = take the v7 per-frame array verbatim, replace exactly the
frames served by the 3 anchors with their v6 `mae_half` values, recompute.
Justification for "exactly those frames":

- `traced/render_video.py:46-59,92-100` renders per output frame the
  **same-shot nearest anchor by depicted time** `round(t_nom·30)/30`
  (`min()` on `|anchor_t − frame_t|`). No interpolation/blending.
- Served sets computed with that rule (checked under earlier-wins,
  later-wins, and strict-unique tie rules — identical result):

| Anchor | Depicted frame | Frames served (nearest in shot) | v6 → v7 gate MAE |
|---|---|---|---|
| `a003__t6233` | 187 (t 6.233, shot 3) | **{187} only** | 12.32 → 14.83 (**+2.51**) |
| `a013__t21833` | 655 (t 21.833, shot 13) | **{655} only** | 12.26 → 13.99 (**+1.73**) |
| `a013__t21867` | 656 (t 21.867, shot 13) | **{656} only** | 12.26 → 14.18 (**+1.92**) |

### Neighbouring frames (the ±few check)

- **Shot 3 (f151–199) is dense.** Depicted neighbours of f187: f184
  `a003__t6133`, f185 `a003__t6167`, f186 `a003__t6198` **and** `a003__t6200`
  (both round to depicted frame 186 — tie between them, irrelevant here),
  f188 `a003__t6267`, f189 `a003__t6300`, f190 `a003__t6323`/`t6333`.
  f187 is distance-0 to its own anchor and distance-1 to f186/f188 anchors,
  so it is the sole frame served by `a003__t6233` under every tie rule.
  Gate deltas v6→v7 around it: f184 0.00, f185 0.00, f186 +0.01,
  **f188 +0.04**, f189 −0.01, f190 +0.02 — the ≤0.05 re-encode noise band
  (`studio/AGENT33_shot03.md:20,36-37`). None of these frames is served by
  `a003__t6233`; their tiny deltas are encode spill from the changed f187,
  not anchor service.
- **Shot 13 is 7 frames (f653–659, `cuts_frames.txt`) with an anchor at
  every frame:** f653 `a013__t21767`, f654 `a013_12`, f655 `a013__t21833`,
  f656 `a013__t21867`, f657 `a013_50`, f658 `a013__t21933`, f659 `a013_88`.
  Each anchor serves exactly its own frame — no ties possible. Neighbours
  confirm empirically: f654 Δ0.00 and f657 Δ0.00 v6→v7, i.e. the ±1 frames
  did not move when these anchors were retraced, so they will not move on
  revert. (Shot-13 range f653–659 mean: v7 11.6086 → predicted v8 11.0871,
  exactly the v6 value, since f655/f656 are its only changed frames. Note
  `verify_all.py:23` assigns shot labels by `cuts.txt` times, so printed
  shot-mean labels in verify logs can differ from `cutf` frame ranges.)
- **Plate-level cross-check** (`studio/AGENT35_k128audit.md`, `r*.jpg` vs
  source at depicted frame): backup beats current by +2.51 (t6233),
  +1.77 (t21833), +2.04 (t21867) — same sign and near-identical magnitude
  to the gate deltas above (small differences = encode/scale path). The
  backup plates themselves are better; this is not a CSV artefact.
- Modelling consequence: on re-render, f187/f655/f656 should return to
  ≈ their v6 values (12.32 / 12.26 / 12.26, ±~0.05 encode noise) and every
  other frame should stay at its v7 value ±~0.05. No other frame needs a
  v6 substitution.

## 3. Predicted v8 stats (primary model)

Substitution: f187 14.83→12.32 (−2.51), f655 13.99→12.26 (−1.73),
f656 14.18→12.26 (−1.92). Total sum delta **−6.16** over 5,390 frames.

| Stat | v6 (actual) | v7 (actual) | **v8 predicted** |
|---|---:|---:|---:|
| Sum `mae_half` | 41,411.07 | 41,376.95 | **41,370.79** |
| Mean (unrounded) | 7.682944 | 7.676614 | **7.675471** |
| Mean (2 dp, as stored) | 7.68 | 7.68 | **7.68** |
| Median | 7.58 | 7.57 | **7.57** |
| p90 | 10.82 | 10.81 | **10.81** |
| p99 | 11.91 | 11.87 | **11.87** |
| **Max** | 14.86 @f2331 | 14.83 @f187 | **13.66 @f1662** |
| **>12** (strict) | 19 | 10 | **10** |
| >15 | 0 | 0 | **0** |
| >20 | 0 | 0 | **0** |

- **Mean delta:** v8−v7 = −6.16/5390 = **−0.001143**; v8−v6 = −40.28/5390 =
  **−0.007473**. Invisible at the stored 2-dp precision (7.68 either way) —
  do not oversell v8 on the mean.
- **Max:** all three v7 leaders (f187 14.83, f656 14.18, f655 13.99) leave
  the top. New leader **f1662 = 13.66** (unchanged v7 value), then f1258
  13.45, f159 12.38, f187 12.32 (reverted), f2330/f2331 12.28,
  f656/f655 12.26 (reverted), f3450 12.15, f188 12.01. Margin over the
  runner-up (0.21) is >4× the ±0.05 encode-noise band, so 13.66 @f1662 is
  a robust prediction.
- **>12:** stays **10**, because all three reverted values (12.32, 12.26,
  12.26) are still >12 — the frames drop in rank but not across the
  threshold. Predicted >12 set: {1662, 1258, 159, 187, 2330, 2331, 656,
  655, 3450, 188}. (v6→v7 got its 19→10 from the *other* 16 anchors'
  improvements crossing down; those are kept.)
- Median/p90/p99 unchanged: the 3 substituted values remain in the extreme
  top tail (ranks ~4–8 of 5,390), above p99, so order statistics at
  p50/p90/p99 do not move (verified by direct recomputation, linear and
  nearest-rank percentiles identical).

### Sensitivity (neighbour spill)

If ±1…±6 neighbour frames also returned exactly to v6 (they should not —
different anchors; only codec spill is in play): sum moves by −0.01…−0.06
extra (mean by ≤0.000012, still 7.68), max stays 13.66, median/p90/p99
unchanged. The **only** statistic that can flip is `>12`: f188 sits at
12.01 in v7 (v6: 11.97, Δ+0.04 noise). If the v8 encode lets f188 fall
back ≤12.00, empirical `>12` will read **9** instead of the modelled 10.
Accept either 9 or 10; anything else means the restore/render did not
take effect as modelled.

## 4. Files to restore (exact set — nothing else)

From `studio/_k128_backup_v6/` → `traced/anchors/` (6 files). Both halves
of each pair matter: `render_video.py` reads the `.json` polygons only,
while `r*.jpg` feeds `build_data.py`'s per-anchor plate MAE and the
studio plate pane. JSON-only restore would fix the gate but leave the
studio showing K128 plates.

| File | Backup size (B) | Backup SHA-256 (target after restore) | v7 size at audit start (B) |
|---|---:|---|---:|
| `a003__t6233.json` | 656,041 | `bab5d99dee10e9fbcbc85a8a28330e8f65216ec4ce758aadff7c5d0f3db6a73a` | 493,520 |
| `r003__t6233.jpg` | 223,238 | `22a322b5f5f989dd98df9508c2e916c3b20f3b0ab35c11a8cddef943c8559b0e` | 223,378 |
| `a013__t21833.json` | 616,248 | `cddfb7fe15e85fff5589b7082f16fcec2fb0f54ae50389774901fae9dd33ba7a` | 404,516 |
| `r013__t21833.jpg` | 199,238 | `4cb0e659da17e8b44dee035d564fbe5c866efd25f7836749d37c2bd7e8e67c90` | 188,207 |
| `a013__t21867.json` | 698,575 | `3de973d8270b44527664b524f371b3100d3d14ea52582f50017a065ac48227bc` | 462,746 |
| `r013__t21867.jpg` | 207,978 | `177c4b253281d77dc81c79581d3913ae253cd34466623eb2a6eb83a78ad79ee5` | 191,986 |

Do **not** restore the other 16 backup anchors (32 files): their K128
retraces improved the gate (net −40.28 sum vs v6); a bundle revert would
return to ≈v6 stats (max 14.86, >12 = 19) and forfeit that.

## 5. Exact commands (PowerShell, repo root) — NOT executed by AGENT46

```powershell
# 0. Preserve the current (v7/K128) versions first, so this stays reversible
New-Item -ItemType Directory -Force studio\_k128_v7_replaced | Out-Null
Copy-Item traced\anchors\a003__t6233.json, traced\anchors\r003__t6233.jpg, traced\anchors\a013__t21833.json, traced\anchors\r013__t21833.jpg, traced\anchors\a013__t21867.json, traced\anchors\r013__t21867.jpg studio\_k128_v7_replaced\

# 1. Restore exactly the 3 anchors (json = render source, jpg = plate pane)
Copy-Item studio\_k128_backup_v6\a003__t6233.json  traced\anchors\a003__t6233.json  -Force
Copy-Item studio\_k128_backup_v6\r003__t6233.jpg   traced\anchors\r003__t6233.jpg   -Force
Copy-Item studio\_k128_backup_v6\a013__t21833.json traced\anchors\a013__t21833.json -Force
Copy-Item studio\_k128_backup_v6\r013__t21833.jpg  traced\anchors\r013__t21833.jpg  -Force
Copy-Item studio\_k128_backup_v6\a013__t21867.json traced\anchors\a013__t21867.json -Force
Copy-Item studio\_k128_backup_v6\r013__t21867.jpg  traced\anchors\r013__t21867.jpg  -Force

# 2. Prove the restore took: hashes in traced\anchors\ must equal the
#    backup hashes in the table above (pairs must match line-for-line)
Get-FileHash studio\_k128_backup_v6\a003__t6233.json, traced\anchors\a003__t6233.json, studio\_k128_backup_v6\r003__t6233.jpg, traced\anchors\r003__t6233.jpg, studio\_k128_backup_v6\a013__t21833.json, traced\anchors\a013__t21833.json, studio\_k128_backup_v6\r013__t21833.jpg, traced\anchors\r013__t21833.jpg, studio\_k128_backup_v6\a013__t21867.json, traced\anchors\a013__t21867.json, studio\_k128_backup_v6\r013__t21867.jpg, traced\anchors\r013__t21867.jpg

# 3. Render v8 (versioned out + frames; omit --narration/--ffmpeg entirely —
#    PowerShell drops empty quoted args, cf. AGENT07; defaults are video-only)
python traced\render_video.py --out traced\captain_traced_v8.mp4 --out-frames traced\out_frames_v8

# 4. Exhaustive gate -> official v8 CSV (explicit argv paths; bare run
#    would write the unversioned traced\anchors\verify_all.csv)
python traced\verify_all.py traced\captain_traced_v8.mp4 traced\anchors\verify_all_v8.csv

# 5. Promote + rebuild studio data against v8
#    (build_data.py:29 FIN is hardcoded to captain_traced.mp4 and :50 reads
#     GATE_CSV, so promotion must precede the rebuild)
Copy-Item traced\captain_traced.mp4 traced\captain_traced_v7_backup.mp4
Copy-Item traced\captain_traced_v8.mp4 traced\captain_traced.mp4 -Force
$env:GATE_CSV = "verify_all_v8.csv"; python studio\build_data.py
python studio\build_diff.py
Remove-Item Env:GATE_CSV
```

### Acceptance criteria after step 4 (compare vs §3 model)

- Printed gate line ≈ `mean=7.68 median=7.57 p90=10.81 p99=11.87
  max=13.66 over20=0 over15=0 over12=10` (over12 = 9 acceptable, §3 f188).
- In `verify_all_v8.csv`: f187 ≈ 12.32, f655 ≈ 12.26, f656 ≈ 12.26
  (each within ~±0.1 of its v6 value). If any is still ≈ its v7 value
  (14.83 / 13.99 / 14.18), the restore did not take — recheck step 2
  hashes and that render used the default `traced\anchors\` dir.
- Max frame is f1662 (13.66); no frame >15.

## 6. Rollback

```powershell
Copy-Item studio\_k128_v7_replaced\* traced\anchors\ -Force
Copy-Item traced\captain_traced_v7_backup.mp4 traced\captain_traced.mp4 -Force
$env:GATE_CSV = "verify_all_v7.csv"; python studio\build_data.py
python studio\build_diff.py
Remove-Item Env:GATE_CSV
# re-render from the restored v7 anchors only if captain_traced.mp4 was
# overwritten without the step-5 backup copy
```

Caveat given the concurrency warning at the top: if the restore already
happened without a step-0 preservation copy, the v7 `.json`/`.jpg` originals
for these 3 anchors are not recoverable from `studio/_k128_backup_v6/`
(that dir holds v6). The v7 render survives as `traced/out_frames_v7/`
(rendered frames) and, until step 5 promotion, as the then-current
`traced/captain_traced.mp4`; the anchors themselves would need a K128
re-trace (`traced/hq_trace.py` path) to recreate exactly.

## 7. Sources

`traced/anchors/verify_all_v6.csv`, `verify_all_v7.csv` (recomputed here);
`studio/AGENT13_gatecsv.md` (gate integrity, the 3 worsenings);
`studio/AGENT33_shot03.md` (shot-3 neighbours, noise band);
`studio/AGENT35_k128audit.md` (plate-level backup-vs-current deltas);
`traced/render_video.py:46-59,92-100` (nearest-anchor rule);
`traced/verify_all.py:7-9,29` (gate invocation/output);
`studio/build_data.py:29,50-51` (hardcoded final + `GATE_CSV`);
hash/size/mtime checks of all 38 files in `studio/_k128_backup_v6/` vs
`traced/anchors/` run during this audit.
