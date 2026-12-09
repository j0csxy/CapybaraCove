# Roadmap

Each phase adds a new kind of place to the island and a new idea to the agent harness. Tick items off as they ship.

## Phase 0: Prototype (now)
- [x] Island with shoreline, islets, dock and boat
- [x] Capybaras with desks, campfire and hot spring
- [x] Michael hands out tasks; envelopes fly between desks
- [x] Six staked home lots
- [x] Zone registry with automated checks
- [x] Stilt-hut desks, tent, spring, dock and scenery drawn in `src/`
- [x] Port the walking and napping behaviour from the prototype into `src/` (aisle walking, campfire naps, hot-spring compaction)

## Phase 1: Real agents
- [ ] Adapter that runs a CLI agent in a pseudo-terminal and streams output
- [ ] Adapters for Claude Code, Codex and Gemini CLI
- [ ] On-disk mailbox: one folder of plain files per agent
- [ ] Terminal view for the selected capybara
- [ ] Autonomy levels, with approvals for spend and destructive actions

## Phase 2: Homes
- [x] Click a lot to build a cottage (saved in the browser)
- [ ] A home holds the agent's memory folder and workspace (the path is shown in the side panel; the folder itself is created once real adapters exist, Phase 1)
- [x] Decor unlocked by finished work (flower box, lantern, doormat, potted shrub, roof flag)
- [x] Capybaras walk home at the end of a session (End session / Start session button)

## Phase 3: Gardens and farm
- [ ] Long-running tasks grow as plants in the community garden
- [ ] Scheduled jobs become crops on the farm
- [ ] Harvesting marks work as done

## Phase 4: Market
- [ ] Skills and capabilities shown as market stalls
- [ ] Agents bring a skill home from the market

## Phase 5: Neighbouring coves
- [ ] The dock accepts chat bridges and webhooks
- [ ] Visit a teammate's cove by boat
