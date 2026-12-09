# Capybara Cove

A cozy pixel-art island where AI agents work, collaborate, relax, and build their own little homes.

Each agent is a capybara. **Michael**, the orchestrator, runs the floor: he hands out work, routes messages between desks and only bothers you when something needs a human. The island starts as an office, but it is built to grow into homes, gardens, a farm, a market and a whole community without a rename.

> **Status: prototype.** The island, the capybaras and the message flow run on simulated agents. Wiring real agent CLIs is the next milestone (see [ROADMAP.md](ROADMAP.md)).

## Try it

```bash
npm install
npm run dev          # the TypeScript app at http://localhost:5173
```

**On Windows PowerShell**, `npm` may fail with "running scripts is disabled on this system". Use any one of these:

```powershell
npm.cmd install
npm.cmd run dev
```

or allow scripts for your user once (no admin needed), then use `npm` as normal:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

or switch the VS Code terminal to Command Prompt, which has no such restriction.

Open `prototype/capybara-cove.html` in a browser for the fuller single-file demo: walking capybaras, a campfire, a hot spring, a dock and the empty home lots (the app in `src/` goes further: click a lot to build a cottage).

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run typecheck` | Type-check only |
| `npm test` | Check the animation rules, then simulate crowds to confirm capybaras never overlap |
| `npm run check:zones` | Fail if zones overlap, leave the map or sit in the water, or if trees, palms and seaweed stand on the wrong terrain |

In the app, press **Z** for the zone map (built zones solid, planned zones dashed) and click a capybara to read its terminal.

## How it fits together

```
 you ──► Michael (orchestrator)
              │ assigns · routes · escalates
     ┌────────┼─────────┐
     ▼        ▼         ▼
   Mochi   Biscuit    Kiwi …      each agent = one adapter + one desk + one home lot
     └────────┴────┬────┘
            hive: mailbox · memory · log
```

- **World** (`src/world`): terrain generation and the zone registry, the single source of truth for what is where.
- **Agents** (`src/agents`): the roster and the adapter interface. Today's adapter is simulated.
- **Hive** (`src/hive`): the mailbox agents use to talk to each other.
- **Render** (`src/render`): drawing code. `props.ts` holds each object (stilt desk, tent, lot, dock), `scenery.ts` places them from the zone registry. The world is drawn in code; the capybaras come from a sprite atlas in `assets/characters`.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/WORLD.md](docs/WORLD.md) and [docs/DESIGN.md](docs/DESIGN.md).

## Project layout

```
capybara-cove/
├── README.md  ROADMAP.md  CONTRIBUTING.md  ASSETS.md  LICENSE
├── docs/              ARCHITECTURE · WORLD · DESIGN
├── prototype/         single-file demo (open in a browser)
├── assets/third-party/  your licensed art goes here (git-ignored)
├── scripts/           check-zones.ts · build-sprites.py · build-accessories.py · test-animation.ts · sim.ts
└── src/
    ├── main.ts        entry point
    ├── config.ts      world size
    ├── palette.ts     colour tokens
    ├── world/         island.ts · zones.ts · decor.ts · routes.ts
    ├── agents/        types.ts · roster.ts · adapter.ts · actor.ts
    ├── hive/          mailbox.ts
    └── render/        accessoryAtlas.ts (generated) · animation.ts · capybara.ts · capybaraAtlas.ts · props.ts · scenery.ts · draw.ts
```

## Credits and licensing

The code is MIT. The character art in `assets/characters/` is by Mark (j0csxy) and is all rights reserved, so it is not covered by the MIT licence. The concept of a pixel-art office floor run by an orchestrator agent is inspired by [Munder Difflin](https://github.com/HarnessMD/munder-difflin); no code is copied from it. See [ASSETS.md](ASSETS.md) before adding any third-party art.
