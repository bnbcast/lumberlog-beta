# AGENT51 — `detect_cuts.py` frames-only verification

## Verdict

- **Line-identical: Y** — all 112 lines of generated `cuts_frames.txt` match `traced/cuts_frames.txt`; no differing lines.
- **Byte-identical: N** — sole byte difference is a trailing CRLF in the generated file (see below).

## Command run

```text
python traced/detect_cuts.py --cuts traced/cuts.txt --out-dir studio/_cuttest51
```

Output (exit 0):

```text
frames-only: 110 interior cuts -> studio/_cuttest51\cuts.txt + studio/_cuttest51\cuts_frames.txt
```

## `cuts_frames.txt` diff

- Reference `traced/cuts_frames.txt`: 112 lines, 648 bytes, SHA256 `AE6DCBD4E41DFFFF1D17F0A819DF9F8932DFAD8CEC04B926E49EE5F1FFD52DC6`
- Generated `studio/_cuttest51/cuts_frames.txt`: 112 lines, 650 bytes, SHA256 `86061AC40AC9D3ADDB0405B5175B239496F7CC312463BFABB93117F759022884`
- PowerShell `Compare-Object` on lines: identical (no output).
- `fc /N traced\cuts_frames.txt studio\_cuttest51\cuts_frames.txt`: `FC: no differences encountered`.
- Python `splitlines()` equality: `True`.
- Byte comparison: common prefix is the full 648-byte reference; generated file appends one final `CRLF` after the last value `5390`. Reference has 111 CRLF and no newline at EOF; generated has 112 CRLF including the trailing one.
- `git diff --no-index` therefore shows only:

```diff
@@ -109,4 +109,4 @@
 5266
 5289
 5332
-5390
\ No newline at end of file
+5390
```

Differing lines: **none** (values/order identical; only EOF newline differs).

Generated `studio/_cuttest51/cuts.txt` (923 bytes) also has identical 110 lines to `traced/cuts.txt`, with the same trailing-CRLF-only byte difference.

## `traced/cuts.txt` not overwritten

- Before: SHA256 `C1DFBD81646BB85869B9ADA0935E77F47BE12F7C4216E5BA708141F1A52E9F4B`, length 921, mtime `2026-12-12T15:21:21.8821060+07:00`
- After: SHA256 `C1DFBD81646BB85869B9ADA0935E77F47BE12F7C4216E5BA708141F1A52E9F4B`, length 921, mtime `2026-12-12T15:21:21.8821060+07:00`
- `git status --porcelain -- traced/cuts.txt traced/cuts_frames.txt` clean after run (only untracked scratch dir before cleanup).

With `--out-dir studio/_cuttest51`, outputs were written only under that scratch dir; `traced/cuts.txt` was read as input and left untouched.

## Cleanup

Scratch dir `studio/_cuttest51/` (created by the test run) was removed after capturing the diff evidence above. Verified `Test-Path studio/_cuttest51` = `False` after removal.
