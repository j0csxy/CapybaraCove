# Assets

Everything visible in the current build is drawn in code (`src/render`, `src/world/island.ts`), so the repo contains no third-party art.

## Art references

| Pack | Used for | Notes |
| --- | --- | --- |
| Free Island Adventure Pixel Top-Down Minigame Kit (CraftPix) | Terrain, trees, camp objects, UI frames | Listed as free for commercial and personal use. Pixel art, PNG and PSD. |
| Capybara Merge Defense 2D Mobile Game Kit (CraftPix) | Capybara character reference | Premium pack, available to members. Glossy vector style (AI, EPS, PNG), not pixel art. |

Check CraftPix's file licenses at https://craftpix.net/file-licenses/ before use.

## Rules

- Put downloaded packs in `assets/third-party/`. That folder is git-ignored on purpose.
- Do not commit paid or redistribution-restricted art to a public repo.
- Because the capybara kit is vector and the island kit is pixel art, they clash. Either redraw the capybaras as pixel sprites (as `src/render/capybara.ts` does) or commission a pixel set.
- Any art that does ship in the repo needs an entry here with its author, source URL and licence.
