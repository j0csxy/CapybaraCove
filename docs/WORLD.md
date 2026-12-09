# The world

The island is a 480 x 336 pixel canvas. `src/world/zones.ts` lists every place on it. Each zone has a kind, a status (`built` or `planned`) and a purpose in the agent harness.

| Zone | Kind | Status | What it means for agents |
| --- | --- | --- | --- |
| The Office | office | built | The shared floor |
| Desks and Michael's tent | desk | built | One terminal session each |
| Hot spring | recreation | built | Context compaction: an agent walks here at 80% context and soaks while its memory is summarised |
| Campfire | recreation | built | Idle spot: agents nap here after 25 s with nothing to do |
| Dock | dock | built | Inbound chat, webhooks and visitors |
| Home lots (x6) | home | built | Click to build a cottage. It is the agent's private workspace and memory folder, and gains decor as the agent finishes tasks |
| Community garden | garden | planned, provisional | Long-running tasks grow as plants |
| Farm | farm | planned, provisional | Scheduled jobs come up as crops |
| Market stall | market | planned, provisional | Skills and capabilities to browse and bring home |

## Adding a place

1. Add a `Zone` to `ZONES`. Set `provisional: true` if the position is a guess.
2. Run `npm run check:zones`. It fails if the zone overlaps another, leaves the map, or sits in the water.
3. Add a prop for it in `src/render/props.ts`, place it in `scenery.ts` from the zone's rectangle, and update this table.

Purely decorative things (trees, rocks, flowers, palms, seaweed) live in `src/world/decor.ts`, and the same check confirms they stand on the right terrain.

## Growth

The island has room for about six homes along the south shore, a garden on the west side and a farm and market on the east. Beyond that, the four corner islets are the natural place for neighbouring coves.
