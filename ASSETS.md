# Assets

The world is drawn in code (`src/render`, `src/world/island.ts`). The capybaras use image files.

## Art in the repo

| File | Source | Licence |
| --- | --- | --- |
| `assets/characters/capybara-reference.png` and the atlas cut from it, `capybara.png` | Mark (j0csxy) | All rights reserved |
| `assets/characters/capybara-accessories-reference.png` and the layers cut from it, `accessories.png` | Mark (j0csxy) | All rights reserved. The glasses and the back view of the cap are drawn in code to match |

The code is MIT (see `LICENSE`). The MIT licence does not cover the art in `assets/characters/`: anyone who copies the repo may reuse the code but not these images without Mark's permission.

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
