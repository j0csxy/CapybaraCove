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

- Draw at the logical size (480 x 336) and scale up with `image-rendering: pixelated`. Never draw at screen size.
- Terrain uses 8px cells for a fine stepped coastline.
- Use whole-pixel positions and no anti-aliasing.

## Capybaras

- About 16 x 15 px, drawn in `src/render/capybara.ts`.
- Warm brown body, lighter belly, rosy cheek, dark outline.
- Identity comes from the hat colour. Only Michael wears a crown.
- Poses: work, walk, rest (sunk low, eyes closed).

## Tone

Cozy and unhurried. Capybaras nap, soak and visit their empty lots while they work. Labels use plain sentence case.
