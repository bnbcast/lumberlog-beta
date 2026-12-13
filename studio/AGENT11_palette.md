# AGENT11 — Palette verification

Source (read-only): `studio/data/episode.json` (`palette`, `shots[].colors`)
Method: small Python pass — regex `^#[0-9a-fA-F]{6}$`, sums/order, `Counter` over shot colors.

## Palette table verdict: PASS (with rounding note)

| # | hex | share (%) | hex valid `#rrggbb` |
|---|---|---:|---|
| 0 | `#0f0a0a` | 27.8 | yes |
| 1 | `#5b2617` | 16.8 | yes |
| 2 | `#8f5c3e` | 12.7 | yes |
| 3 | `#354d6e` | 12.0 | yes |
| 4 | `#9c9090` | 10.9 | yes |
| 5 | `#e39426` | 6.9 | yes |
| 6 | `#e4d1b6` | 6.8 | yes |
| 7 | `#df170e` | 6.2 | yes |

- Entries: 8; all hex valid, all lowercase, no duplicates.
- Share sum: **100.1** (27.8+16.8+12.7+12.0+10.9+6.9+6.8+6.2) — 0.1 over 100, consistent with 1-decimal rounding; not exact.
- Ordering: strictly descending by share — pass.

## Per-shot colors verdict: PASS

- Shots: 111 (matches `meta.shots`); every shot has exactly 4 colors.
- Total: **444** (111 × 4) as expected; 0 malformed — all match `#rrggbb`, all lowercase.
- Unique shot colors: 443.

## Most common shot color

- **`#564947` — 2 occurrences** (shots `i=28`, `i=38`), 0.45% of 444 slots; unique leader, no tie (every other color appears once).
