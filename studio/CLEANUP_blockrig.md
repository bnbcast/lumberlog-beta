# BlockRig Cleanup Report

Scope: `blockrig/` only. Nothing outside `blockrig/` was deleted or modified.
Date: 2026-12-13
Status: **SAFE**

## Result

| | Before | After | Freed |
|---|---|---|---|
| Bytes | 45,232,092 | 2,285,913 | **42,946,179** |
| MiB | 43.14 | 2.18 | **40.96** |
| Files | 506 | 244 | 262 (51.8%) |

That is a **94.9%** reduction. The stated "45 MB" is the decimal byte count; the tree was 43.14 MiB.

`blockrig/` was a paused, superseded 3D path (BlockRig character builder, captain cast, Roblox fetch
flow). Almost all of its bulk was a nested clone's `.git`, git-ignored downloaded Roblox assets, and
README screenshots — not unique source.

## Deleted

| Path | Files | Bytes | Why it is regenerable |
|---|---|---|---|
| `blockrig/.git/` | 27 | 25,997,589 | Public clone of `https://github.com/dimasma0305/blockrig.git`; no local commits/stash (evidence below) |
| `blockrig/examples/template/assets/roblox/` | 217 | 14,773,462 | Downloaded Roblox catalog/Toolbox meshes & textures; matched by template `.gitignore` `/assets/`; refetched with `npm run roblox` |
| `blockrig/examples/template/assets/polypizza/shiba.glb` | 1 | 851,196 | Downloaded CC0 poly.pizza model; refetched with `npm run assets` |
| `blockrig/examples/template/assets/audio/timings.json` | 1 | 52 | Generated voice timings; rewritten by `npm run voice` |
| `blockrig/examples/{index,bodies,clothing,ik,rig,screens}.html` | 6 | 64,395 | Browser demo pages; unchanged upstream source, live demo entry |
| `blockrig/docs/*.png` (10 README screenshots) | 10 | 1,259,485 | Re-rendered by `npm run screenshots` (local Chrome/Edge) |
| **Total** | **262** | **42,946,179** | |

There was no `node_modules/`, `dist/`, `build/`, `coverage/` or cache directory — the size was
entirely `.git`, downloaded assets and media.

## Kept (verified)

- `blockrig/src/` — 122 files, 1,047,100 B. The library source, including `src/video/`, `src/voice/`,
  `src/cli/` (docs/voice/render pipeline) and `src/roblox/fetch.js` (the fetch flow).
- `blockrig/test/` — 46 files, 402,248 B. Tests plus fixtures (`studio-curves.json`, meshes), unchanged.
- `blockrig/examples/template/` — 60 files, 702,820 B, without the deleted `assets/` downloads:
  - `src/cast/*.ts` — **the cast source remains**: 7 files, 67,783 B
    (`characters.ts`, `clips.ts`, `packs.ts`, `presets.ts`, `props.ts`, `roblox.ts`, `wardrobe.ts`).
  - `src/debug/Labs.tsx` — the local captain work, incl. `HeroCU` / `HeroPodium` and the
    `person("captain", …)` scene (local uncommitted +90-line change, preserved).
  - `assets/manifest.json` — still lists `captainHair` (assetId 9930034046) and the rest of the cast's
    Roblox item IDs; only the downloaded bytes were removed.
  - `src/Root.tsx` (registers the HeroCU/HeroPodium compositions), `src/kit`, `src/world`,
    `src/direction`, `docs/`, `.agents/skills/`, package/tsconfig/README files.
- `blockrig/docs/reference-shorts.md` — 10,695 B, kept (documentation, not a screenshot).
- `blockrig/README.md`, `AGENTS.md`, `CHANGELOG.md`, `CLAUDE.md`, `LICENSE`, `package.json`,
  `package-lock.json`, `.gitignore`, `scripts/`, `.github/` — small unique docs/config, all kept.

## Evidence

### No active pipeline references

`Select-String -Pattern blockrig` over `studio/*.js`, `studio/*.html`, `studio/*.py`,
`traced/*.py` and `traced/README_PIPELINE.md` returned **zero matches**. A wider grep over
`*.{js,html,py,md,json,jsonc,ts,tsx}` found matches only inside `blockrig/` itself, plus one
historical sentence in `studio/CLEANUP_studio.md` line 34 ("Nothing under … `blockrig/` … was
touched"). Nothing in the active traced-vector pipeline imports, serves or reads `blockrig/`.

`traced/README_PIPELINE.md` documents the vector pipeline (plates → anchors → render) and the final
captain render; it does not reference BlockRig.

### Why removing `.git` was safe

Before deletion:

- `git remote -v` → `origin https://github.com/dimasma0305/blockrig.git` (public repository).
- `git log` → HEAD `c44baf2` "blockrig command, scored music and devices".
- `git rev-list --left-right --count origin/main...main` → `0  0`.
- `git ls-remote --heads origin` → `c44baf214dff5fab679ff35336efc7a334fdffb4 refs/heads/main`
  (identical to local HEAD).
- `git stash list` → empty; no untracked files.
- `git status` → 150 pre-existing working-tree deletions (the `bugfarm`/`crypto`/`opsec` examples and
  `docs/crypto*.mp4|gif`, `docs/opsec*.mp4|gif`, already removed before this task) and 4 modified
  files. The modified files are kept on disk:
  `examples/template/assets/manifest.json`, `src/Root.tsx`, `src/debug/Labs.tsx` (captain work) and
  `src/cli/index.js` (line-ending-only change).

The entire history is therefore recoverable with `git clone`; removing the 25.99 MB object store
destroys no unique commit.

### Cast source remains

Confirmed on disk after cleanup:

- `blockrig/examples/template/src/cast/characters.ts` (10,438 B), `wardrobe.ts` (19,113 B),
  `props.ts` (17,555 B), `clips.ts` (8,932 B), `presets.ts` (7,533 B), `packs.ts` (2,147 B),
  `roblox.ts` (2,065 B).
- `blockrig/examples/template/src/debug/Labs.tsx` (22.3 KB) still contains `HeroCU`, `HeroPodium`,
  `captainShirt()` and `person("captain", { … hair: … captainHair … })`.
- `blockrig/examples/template/assets/manifest.json` still has the `captainHair` entry.

Only the downloaded `.mesh`/texture bytes those IDs point to were deleted; `npm run roblox` restores
them (needs a signed-in Roblox browser tab, as the template documents).

## Warnings / consequences

1. `README.md` still links `docs/*.png` and `examples/*.html`. Those regenerable files are gone, so
   the README's images/demo links are dead and `test/readme.test.js`'s "every relative link and image
   exists" check would fail until `npm run screenshots` re-renders the images (and the demo HTML is
   restored from upstream if wanted). All source/unit tests are unaffected.
2. Local git history is gone by design. For a diff against upstream later, clone
   `https://github.com/dimasma0305/blockrig.git` at `c44baf2` to a temp folder and compare the kept
   captain files. The working-tree modifications themselves are preserved.
3. Regenerating the Roblox assets requires the signed-in-browser fetch flow; no credentials or
   cookies were read or stored.
4. The pre-existing 150 tracked deletions (example videos/projects) were already absent from disk
   before this task; they were not caused here, and their upstream copies remain on GitHub.
