# AGENT42 — studio/thumbs verification

## Verdict: PASS (snapshot, rebuild in flight)

At the final check pass **2026-12-13T18:03:03–18:03:04+07:00**, `studio/thumbs/`
contained exactly the expected **111 files `shot_000.jpg` … `shot_110.jpg`**,
and every one was:

- present (0 missing, 0 extra files in the directory)
- non-zero size (min 5,763 B `shot_025.jpg`; max 16,832 B `shot_045.jpg`;
  total 1,131,403 B; mean 10,192.8 B)
- readable by OpenCV `cv2.imread` (cv2 5.1.0, Python 3.11.9) — 0 `None`/corrupt
- shape `[267, 150, 3]` for all 111, i.e. 150×267 (W×H), 3-channel — 0 bad shapes

No missing, corrupt, zero-byte, or wrong-size files were found.

## Anomalies

### 1. (Only anomaly) v7 rebuild actively rewriting thumbs during the check — mixed mtimes

Mtimes are bimodal, and the "new" cluster was visibly advancing between passes:

| Pass (local, +07:00) | Files with 18:00-hour mtime | Newest file rewritten |
|---|---|---|
| 18:01:50–18:01:55 (full cv2 pass) | `shot_000`–`shot_026` (27) | `shot_026.jpg` 18:01:42 |
| 18:02:22 (stat-only recheck) | `shot_000`–`shot_030` (31) | `shot_030.jpg` 18:02:20 |
| 18:03:03–18:03:04 (final full cv2 pass) | `shot_000`–`shot_034` (35) | `shot_034.jpg` 18:03:03 |

- Overall mtime range at final pass: **2026-12-13T16:12:06+07:00 (`shot_035.jpg`)
  to 2026-12-13T18:03:03+07:00 (`shot_034.jpg`)**.
- New cluster (final pass): `shot_000`–`shot_034`, 18:00:08 → 18:03:03.
- Old cluster (final pass): `shot_035`–`shot_110` (76 files), 16:12:06 → 16:17:12
  (the earliest old file, `shot_027.jpg` at 16:11:27 in the first pass, was
  itself rewritten minutes later — hence the shifting minimum).
- Rewritten files so far kept identical byte sizes (directory total stayed
  1,131,403 B across all passes), and files rewritten mid-check re-read cleanly.
- No file changed during the first pass's own 18:01:50→18:01:55 window beyond
  what the sequential rewrite had already done; the rewrite front simply
  continued between passes (~1 file per few seconds, in index order).

So the set is currently a mix of freshly rebuilt thumbs (low indices) and
pre-rebuild thumbs (shot_035 onward, as of the final pass). This is expected
given the in-flight v7 rebuild, not corruption — but mtime counts above will
have drifted further by the time this is read. Re-run after the rebuild
finishes (~shot_110 rewritten) for a clean single-generation verdict;
content-wise all 111 already pass.

## Method

Lightweight Python: `os.listdir`/`os.stat` for presence, size, mtime;
`cv2.imread` per expected file and shape assert `[267, 150, 3]`. No files
were modified (read-only check; this report is the only write).
