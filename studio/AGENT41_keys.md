# AGENT41 — Keyboard shortcut mismatch audit (static)

Sources compared, read-only:

- Help overlay: `studio/index.html:178-192` (rows at 182-188; plus button `title`s at 79-93)
- Handler: `studio/engine.js:583-596` (`window.addEventListener('keydown', …)`), with `prevShot/nextShot/stepFrame/seekTo/togglePlay/exportPNG/openHelp` at 124-150, 339-421, 490-562, 565-575
- README table: `studio/README.md:107-120`

Guard in handler (applies to every key below): `engine.js:584-585` returns early if
target tag is `input`/`textarea`, or `metaKey||ctrlKey||altKey`. `Shift` is *not* a guard.

## Mismatches / misleading claims

| Key | Claimed | Actual | Type |
|---|---|---|---|
| `H` / `?` | Overlay: **absent** — no row for opening help (182-188). README: "`H` or `?` Opens the shortcut overlay" (117). | `engine.js:591`: `e.key.toLowerCase()==='h' \|\| e.key==='?'` → `openHelp(true)`. Works (case-insensitive, so Shift/Caps `H` too). On US layout `?` requires Shift+`/` (`e.key==='?'`); plain `/` does nothing — neither doc says so. | Overlay omission; README correct on function |
| `Esc` | Overlay: **absent** — no close instruction. README: "`Esc` Close help … Also closes by clicking the backdrop" (118). | `engine.js:589`: `Escape` → `openHelp(false)` only (does not pause). Backdrop click also closes (`575`). | Overlay omission; README correct |
| `Shift+←` (prev shot) | Overlay "Previous / next shot `Shift + ← / →`" (184); button title "Previous shot (Shift+←)" (`index.html:79`); README "Previous / next shot … Jumps to the shot's start frame" (113). | `engine.js:587` → `prevShot()` (139-144): if `cur > shot.startFrame+2` it goes to the **current** shot's start, *not* the previous shot; only at/near shot start (≤ start+2) does it go to the previous shot's start. `Shift+→` → `nextShot()` (146-150) does go to next shot start, and is a no-op on the last shot. | **Substantive mismatch** for `Shift+←` mid-shot; README wording ambiguous/wrong if read as always previous-shot start |
| `Space`, `←`/`→`, `Shift+←`/`→`, `J`/`L`, `E`, `H`/`?`, `1`-`5` (all) | Overlay states each unconditionally (182-187). README 120: "ignored while focus is in the filter input and whenever Ctrl, Alt or Meta is held." | Guard `584-585` ignores **any** `input`/`textarea`, not only the filter: this includes the scrub `<input type=range id=scrub>` (`index.html:170`) — README's "the filter input" understates scope. Ctrl/Alt/Meta suppression is correct. Overlay omits the caveat entirely. Buttons are *not* guarded, so e.g. `Space`/digits fire globally even with a button focused. | README scope understated; overlay omission |
| `←`/`→` step, `Shift+←`/`→`, `J`/`L`, `1`-`5`, `E` | Overlay: no pause behaviour mentioned. README mentions pausing only for step frame (112). | Actual pauses first in all cases: `stepFrame` (134-137), `prevShot/nextShot` (139-150) via `seekTo` (124-127), `J`/`L` via `seekTo`, `setMode` pauses (434-436), `exportPNG` pauses (491). | Documentation omission (overlay; README rows other than step) |
| `J` / `L` | Overlay: "Jump 1 s `J / L`" (187) — direction per key not stated. README: "Jump ±1 second `J`/`L` … ±30 frames, clamped" (115). | `engine.js:592-593`: `J` = `cur-30`, `L` = `cur+30` (direction only implied by order/convention in both docs); clamped to `0..frames-1` by `setFrame` (113-115), pauses via `seekTo`. Case-insensitive: Shift/Caps `J`/`L` also jump. | Ambiguity/omission, not false mapping; magnitude (±30f = 1.0s @30fps) matches |
| `E` export | Overlay "Export PNG `E`" (186); README "Exports the current mode/frame" (116). | `engine.js:590`: `toLowerCase()==='e'` → `exportPNG()`. Matches, but case-insensitive (Shift/Caps `E` also exports — undocumented) and Ctrl/Alt/Meta+`E` is guarded out (correct per README 120, absent from overlay). Also pauses if playing (491). | No mapping mismatch; undocumented case/pause behaviour |
| Letter keys generally (`E`,`H`,`J`,`L`) | Docs list plain letters. | `toLowerCase()` comparisons (590-593) mean shifted/capital variants also trigger. Conversely digits: Shift+`1` yields `!` (US) so `1`-`5` do *not* fire shifted, and `?` *requires* shift. Numpad digits produce the same `e.key` (`'1'`…`'5'`) so they work, undocumented. | Undocumented extra/conditional behaviour |

## Checked — no mapping mismatch

| Key | Overlay | README | Actual (`engine.js`) |
|---|---|---|---|
| `Space` | Play/pause (182) | Play/pause; "At the last frame, play restarts from frame 0" (111) | `586`: `' '` → `togglePlay()`; `play()` resets `cur=0` at last frame (341). Matches (restart note is README-only, overlay omission). Subject to guard above. |
| `←` / `→` | Step frame (183) | Step one frame, pauses first (112) | `587-588`: `stepFrame(∓1)`. Matches. |
| `Shift+→` | Next shot (184) | Next shot (113) | `588` → `nextShot()` → next shot start (146-150). Matches (no-op at last shot, undocumented). |
| `1`-`5` | `1 Ref · 2 Final · 3 Plate · 4 Split · 5 Diff` (185) | Same order (114) | `594-595`: `{1:ref, 2:final, 3:plate, 4:split, 5:diff}`. **Exact match all three sources.** |
| `J`/`L` magnitude, `E`, `H`/`?`, `Esc` | — | — | All documented-in-README keys exist in handler; no overlay-claimed key is missing from the handler. |

## Presentation note (not a key)

- Overlay row "Still URL `<kbd>?t=45&mode=diff&still=1</kbd>`" (`index.html:188`) is a URL query example rendered as a `<kbd>`, not a keyboard shortcut; no key handler is involved (deep-link parsing at `engine.js:625-664`). README documents it correctly as deep links (136-161).

## Summary

1. Only substantive false claim: `Shift+←` "previous shot" — mid-shot it jumps to the *current* shot start (`engine.js:142`).
2. Overlay omits `H`/`?` (open) and `Esc` (close), the input/modifier guard, pause-on-seek side effects, `Space` restart-at-end, and `J`=back/`L`=forward direction.
3. README is functionally correct on `H`/`?`, `Esc`, `1`-`5`, `E`, `J`/`L` magnitude/clamp, but understates the guard ("filter input" vs any `input`/`textarea`, incl. scrub range at `index.html:170`) and its `Shift+←` "jumps to the shot's start frame" wording hides the current-vs-previous-shot behaviour.
4. `1`-`5` mapping and `Space`/`←`/`→`/`Shift+→`/`E` mappings have no mismatch between overlay, README, and handler.
