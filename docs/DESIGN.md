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
- Identity comes from a role accessory plus a name tag and floor-ring colour. Only Michael's tag has a crown.
- Accessories (from `capybara-accessories-reference.png`): Michael a collared shirt and tie, Mochi a flower, Biscuit a cap, Pudding a chef hat, Kiwi a bandana, Yuzu round glasses. Set one with `accessory` in `src/agents/roster.ts`.
- Each accessory is a layer the same size as the body atlas (`accessories.png`), lined up to the muzzle on every frame, so it stays on while walking, carrying and expressing. Seen from behind, only the cap and chef hat show.
- Poses: idle (default), walk (4 frames), work, carry. Expressions: happy, sad, sleepy, surprised, thinking, celebrating.
- The walk cycle faces right; left is mirrored. Walking up uses the back view with a small step bounce.
- **Idle agents stand completely still.** No bounce, no blink. The walk cycle advances with distance travelled, never with time.
- To see every pose and accessory, run `npm run dev` and open `/sprites.html`.
- After changing either reference sheet, run `python scripts/build-sprites.py`. It rebuilds the body atlas, the accessory atlas and the generated `.ts` files.

### Movement

- The aisles between desks are one capybara wide, so only one agent walks to Michael at a time (`Corridor` in `src/agents/actor.ts`). An agent that finishes while another is walking stands still at its desk and goes next, in the order they finished.
- About 40% of results are carried to Michael; the rest are sent from the desk with a flying envelope and a celebration in place.
- **Context fills, then the hot spring.** Each worker has a context meter that rises while it works. At 80% it finishes the task in hand, walks to the hot spring and soaks for 9 s while the context is summarised (an `ActorEvent` of `soak`, then `recovered`). Only one agent soaks at a time; the next waits at its desk.
- **Idle agents nap at the campfire.** After 25 s with nothing to do a worker walks to its own spot by the campfire and lies down (sleepy frame, perfectly still). A new task wakes it and it walks back to its desk first. Dozing at the desk after 12 s is unchanged. This is the only time an idle agent walks, and it happens once per idle spell. Set `TIMING.restAfterMs` very high in `src/agents/actor.ts` to turn it off.
- All trips share the aisle, so they take turns. Routes live in `src/world/routes.ts` and are checked against the island and every building.
- Michael stays in his tent during the day; at the end of a session he walks to his own cottage like everyone else.
- **Homes (Phase 2).** Click an empty lot to build that agent's cottage (3 s, with a scaffold). The roof takes the agent's colour. Finished tasks unlock decor in order: flower box (2), lantern (5), doormat (9), potted shrub (14), roof flag (20). Michael's count is the results he receives. Homes and task counts are saved in the browser (`localStorage`); logic is in `src/world/homes.ts`.
- **End session / Start session** (button in the side panel). When a session ends, each agent finishes what it is doing, walks to its cottage door and goes inside (not drawn, window lit, smoke from the chimney); with no cottage it naps at the campfire. A napper goes straight home along the south lane. A new session brings everyone back to their desks. Nobody is given work while the session is over.
- Side panel: the selected agent's status line and context meter. Open the page with `?debug` to reach the actors from the console as `__cove`.
- `npm test` simulates 40 simultaneous rushes and 5 ten-minute days and fails if two capybaras ever come within 12 px, if two share the spring, or if a napper or someone indoors moves. It also runs the evening (end session, everyone home, new session) with all, some and no cottages.

## Tone

Cozy and unhurried. Capybaras rest quietly between tasks; movement always means something is happening. Labels use plain sentence case.
