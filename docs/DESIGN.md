# Design

## Look

Soft pastel pixel art, top-down: minty water with darker teal shallows, cream sand, lime grass, and warm brown timber with stilt huts. The reference is a small island seen from above with chunky, stepped shorelines, little islets and seaweed.

## Palette

Defined in `src/palette.ts`. Use these tokens rather than raw hex values.

| Token | Value | Use |
| --- | --- | --- |
| waterDeep | #90d9bd / #96dcc2 | Open water, in a 16px checker |
| waterShallow | #6fc4b3 / #76c9b8 | Darker band hugging the shore |
| sand | #f4e4a4 | Beaches |
| grass | #a9de7d / #b1e385 | Land |
| wood | #6b4426 · #a97c50 · #c9a06a | Desks, docks, signs |
| ink | #3b2a1a | Text on land |

## Pixel rules

- Positions and sizes are in world pixels (480 x 336). The canvas renders at `RENDER_SCALE` (4x).
- The island is pixel art, painted at world size and scaled up without smoothing. Characters are smooth.
- Terrain uses 8px cells for a fine stepped coastline.
- Use whole-pixel positions and no anti-aliasing.

## Capybaras

- Upright, rounded, smooth art with a dark brown outline, about 30 world pixels tall.
- Source: `assets/characters/capybara-reference.png`. `scripts/build-sprites.py` cuts it into `capybara.png`.
- Identity comes from the name tag and floor-ring colour. Only Michael's tag has a crown.
- Poses: idle (default), walk (4 frames), work, carry. Expressions: happy, sad, sleepy, surprised, thinking, celebrating.
- The walk cycle faces right; left is mirrored. Walking up uses the back view with a small step bounce.
- **Idle agents stand completely still.** No bounce, no blink. The walk cycle advances with distance travelled, never with time.
- To see every pose, run `npm run dev` and open `/sprites.html`.

## Tone

Cozy and unhurried. Capybaras rest quietly between tasks; movement always means something is happening. Labels use plain sentence case.
