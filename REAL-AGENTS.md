# Roadmap: real agents on the island

Phase 1 of the [main roadmap](../ROADMAP.md), written out in full. Today every capybara is simulated: a timer hands out made-up tasks and the context meter is pretend. This document is the plan for replacing the pretend parts with real coding agents, without losing the things that make the island feel right.

Researched on 9 December 2026. The agent CLIs change quickly, so every claim about an external tool carries a source link at the end, and the engine sections say what to re-check before building.

---

## 1. Goal and rules

**Goal:** Michael and the five workers are real agents (Claude Code, Codex, and Google's current CLI) running on your machine, in real folders. What you see on the island is what is actually happening.

**Rules that carry over from the island and must not break:**

1. **The picture tells the truth.** A capybara works only while its agent is working, walks to Michael only when it hands something over, soaks only when its context is really being compacted. No decorative activity.
2. **Idle means still.** An agent with nothing to do stands completely still (or naps, or is indoors). Nothing in the real runtime may add bouncing or wandering.
3. **One adapter interface.** The renderer never knows which engine powers a capybara. Swapping an engine changes one file.
4. **Safe by default.** A new agent can read and propose, not run destructive commands, until you raise its autonomy level.
5. **Demo mode stays.** `SimulatedAdapter` keeps working, so the project can always be shown without keys, logins or a real repo.

---

## 2. Where we are today

| Piece | Today | What changes |
| --- | --- | --- |
| `AgentAdapter` (`src/agents/adapter.ts`) | Interface plus `SimulatedAdapter` that prints fake lines | Becomes the stable seam; gets typed events instead of lines |
| `Actor` (`src/agents/actor.ts`) | Timer-driven: `assign(task, {workMs})` decides how long work takes | Driven by events: it works until the agent says it is done |
| `Mailbox` (`src/hive/mailbox.ts`) | In memory | Plain files on disk, one folder per agent |
| Context meter | Rises 2.4% per second of work | Real token usage from the engine |
| Hot spring | Triggered at 80% fake context | Triggered by real context pressure or a real compaction |
| Campfire naps | After 25 s of no task | Same rule, now meaning "no task in the queue" |
| Homes (Phase 2) | A cottage plus a path shown in the side panel | The folder is real: workspace, memory, handoff notes |
| Tasks | `randomTask()` every 4 to 16 s | You brief Michael; he assigns |
| Browser only | Vite app, no backend | A small local Node server is needed (section 4) |

Good news: the island already has the right shapes. The `ActorEvent` list (`started`, `finished`, `delivered`, `rest`, `soak`, `recovered`, `indoors`, `outdoors`) is almost exactly what real engines can report. The work is inverting control: the agent says what happened, the capybara follows.

---

## 3. Decisions to make first

These shape everything after them. Defaults are my recommendation; change any of them and the plan below still holds.

| # | Decision | Recommended default | Why |
| --- | --- | --- | --- |
| D1 | Where do agents run? | **On your computer**, started by a local Node server (`cove-runtime`) | A browser tab cannot start programs. Local keeps your files and keys on your machine. |
| D2 | How do we talk to an agent? | **Structured event streams** (JSON lines) first; a real terminal (pty) only for the terminal view | Structured events tell us exactly when a tool starts or a task ends. Reading a terminal screen to guess that is fragile. |
| D3 | First engine | **Claude Code** | Best documented streaming, session resume, and permission hooks. Codex second. |
| D4 | Sign-in | **API keys** for anything you share or publish; your own subscription login only for personal local use, after reading each tool's terms | The Claude Agent SDK terms say third-party products may not offer claude.ai login or its rate limits. Codex says not to use ChatGPT login files for public or open-source repos. |
| D5 | What do agents work on? | **A separate git worktree (or folder) per agent**, under a repo you choose | Stops two agents editing the same file. It is also what the "home" can be. |
| D6 | Who may do what? | **Autonomy levels per agent**, default "ask" | See section 9. |
| D7 | Language | **TypeScript everywhere** (same as the island) | One language, shared types for events. |

Open question for you: **which repo should the agents work on first?** A throwaway practice repo is the right first target.

---

## 4. Target architecture

```
 Browser (the island, Vite)            Your computer
 ┌──────────────────────────┐   WebSocket   ┌────────────────────────────────────────┐
 │ render / world / Actors  │◄────────────►│ cove-runtime (Node)                     │
 │ side panel, approvals,   │  AgentEvents  │  ├─ supervisor: starts/stops agents     │
 │ terminal view            │  + commands   │  ├─ adapters: claude | codex | google   │
 └──────────────────────────┘               │  ├─ router: moves mailbox files         │
                                            │  ├─ event log (append-only)             │
                                            │  └─ safety: approvals, budgets, breaker │
                                            └───────────────┬────────────────────────┘
                                                            │ spawns, one per agent
                                       ~/.capybara-cove/homes/<name>/  (workspace, memory, inbox)
```

- **`cove-runtime`** is a new small package (`runtime/`), started with `npm run runtime`. It listens on `127.0.0.1` only and requires a random token that the island receives when you open it.
- The island connects over WebSocket. If it cannot connect, it falls back to demo mode and says so in the side panel.
- Adapters live in the runtime. The browser only ever sees normalised `AgentEvent`s.
- On Windows (you use PowerShell), spawn with plain pipes for the JSON streams. A pseudo-terminal (ConPTY, via `node-pty`) is needed only for the terminal view in milestone 1.6.

---

## 5. Engines: what each one gives us

Re-check each page before building the adapter; flags move.

### Claude Code (first)

- **Run:** `claude -p "<prompt>"`. Add `--output-format stream-json --verbose --include-partial-messages` for a live event stream, one JSON object per line.
- **Events we care about:** the `system/init` event (model, tools, session id), assistant and user messages with `tool_use` / `tool_result` blocks, `stream_event` text deltas, `system/api_retry`, `permission_denied`, and a final `result` message with `total_cost_usd` and session metadata. Find the result by `type`; another turn can follow it.
- **Sessions:** the session id comes back in the output. `--resume <id>` continues it, `--continue` takes the latest. This is how a capybara "remembers" between tasks and how a session survives restarts.
- **Permissions:** in `-p` mode, a call that needs approval is **denied** unless a hook, a `--permission-prompt-tool`, or the SDK's `canUseTool` callback approves it. Modes: `--permission-mode` with `acceptEdits`, `dontAsk`, `auto`; `--allowedTools "Read,Edit,Bash(git diff *)"` for fine-grained rules; `--permission-prompts none` for unattended runs.
- **Approval UI route:** use the **Agent SDK for TypeScript**, which exposes a `canUseTool` callback. That callback is where an approval request becomes a capybara raising its paw (section 9). The CLI flags above are the fallback.
- **Safety notes from the docs:** without `--bare`, `claude -p` runs a project's hooks and MCP servers even in a folder you never trusted. `--bare` skips them but also skips subscription login, so it needs `ANTHROPIC_API_KEY`. Treat any repo you do not own as hostile and use `--bare`.
- **Cost:** the JSON result includes `total_cost_usd`; use `--max-budget-usd` as a hard cap.
- **Context:** sessions auto-compact; the run reports usage. Re-check which field gives "how full is the context" and whether a compaction event is emitted (open question Q3).

### Codex CLI (second)

- **Run:** `codex exec "<task>"`; progress goes to stderr, only the final message to stdout. `--json` turns stdout into a JSON Lines stream.
- **Events:** `thread.started`, `turn.started`, `turn.completed`, `turn.failed`, `item.started` / `item.completed` (items: agent messages, reasoning, command executions, file changes, MCP tool calls, web searches, plan updates), `error`.
- **Sandbox:** default is read-only. `--sandbox workspace-write` allows edits; `--sandbox danger-full-access` only in an isolated environment. `--full-auto` is no longer supported; `--approve-for-me` routes approvals through automatic review.
- **Sessions:** `codex exec resume --last "<follow-up>"` or `codex exec resume <SESSION_ID>`.
- **Other:** `--output-schema` for a structured final answer, `-o <file>` for the last message, `--ephemeral`, `--trust`, `--skip-git-repo-check`. Auth: saved CLI login, or `CODEX_API_KEY` set for the single invocation only.
- **Gap:** `exec` is non-interactive, so there is no mid-run "may I?" prompt. Safety here comes from the sandbox level, not from approvals. Check whether another Codex mode offers an approval callback (Q4).

### Google's agent CLI (third) — changed this year

- **Gemini CLI is being replaced.** Google announced on 19 May 2026 that the Antigravity CLI is the successor; from 18 June 2026 Gemini CLI stopped serving Google AI Pro/Ultra and free Code Assist for individuals. It still works with paid Gemini API keys and for enterprise licences.
- **Gemini CLI headless (if you use an API key):** `-p` / `--prompt`; `--output-format json` (one object: `response`, `stats`, optional `error`) or `stream-json` (events `init`, `message`, `tool_use`, `tool_result`, `error`, `result`). Exit codes: 0 ok, 1 error, 42 bad input, 53 turn limit.
- **Antigravity CLI:** a community guide shows `-p` / `--print` for one-shot runs, `-c` to continue, `--conversation <id>` to resume, `--print-timeout`, and `--dangerously-skip-permissions`. It did **not** confirm a structured output flag, and one commenter reported `--output-format` is not defined. Treat structured streaming as unconfirmed.
- **Plan:** build the Gemini CLI adapter only if you have an API key; otherwise do an Antigravity spike first (milestone 1.8) to see whether it can stream structured events. If it cannot, a pty adapter is the fallback, and the capybara then gets only coarse states (working, idle).

### Custom

A `custom` engine runs any command and treats each stdout line as a log line. It supports only "working / idle / done" and is the escape hatch for tools we have not met yet.

---

## 6. The normalised event model

All adapters translate their engine's output into one small set of events. The island only knows these.

```ts
type AgentEvent =
  | { type: 'session.started'; agent: string; engineSession: string }
  | { type: 'task.started';    agent: string; taskId: string; title: string }
  | { type: 'thinking';        agent: string }                       // reasoning or planning
  | { type: 'tool.started';    agent: string; tool: string; summary: string }
  | { type: 'tool.finished';   agent: string; ok: boolean }
  | { type: 'text';            agent: string; line: string }          // goes to the terminal log
  | { type: 'approval.needed'; agent: string; id: string; action: string; risk: 'low' | 'medium' | 'high' }
  | { type: 'question';        agent: string; id: string; text: string }
  | { type: 'usage';           agent: string; contextPct: number; costUsd?: number }
  | { type: 'compaction.started' | 'compaction.finished'; agent: string }
  | { type: 'task.finished';   agent: string; taskId: string; result: 'done' | 'failed' | 'cancelled'; summary: string }
  | { type: 'session.ended';   agent: string };
```

### What each event does on the island

| Event | Capybara | Side panel / log |
| --- | --- | --- |
| `task.started` | Surprised for a moment, then the working pose at the desk (wakes and walks back first if it was napping) | "working: <title>" |
| `thinking` | The thinking expression | Dim "thinking..." line |
| `tool.started` / `tool.finished` | Keeps working; no extra movement | One line per tool call |
| `approval.needed` | Stops, looks up, a raised-paw "?" marker above the desk. **Stands still.** | Approval card with Allow / Deny |
| `question` | Same marker in another colour | The question and an answer box |
| `usage` | Nothing | Context meter shows the real percentage |
| `compaction.started` | Walks to the hot spring and soaks | "compacting context" |
| `compaction.finished` | Soak ends, walks back, happy | "compacted, handoff.md written" |
| `task.finished` (done) | Celebrates, or carries the result to Michael if the task was handed over | Result summary |
| `task.finished` (failed) | **New:** the sad expression for a few seconds, then idle | The error |
| `session.ended` | Walks home, goes indoors | "home for the night" |

Rule: if there is no event, nothing moves.

---

## 7. Milestones

Sizes: **S** = a day or two, **M** = about a week, **L** = more than a week. Each milestone ends with something you can run and show.

### 1.0 Prepare the seams (M)

Make the island ready for real events without any real agent yet.

- [ ] Define `AgentEvent` and `AgentCommand` types in `src/agents/events.ts`.
- [ ] Extend `AgentAdapter` to emit `AgentEvent`s (keep `onOutput` for log lines).
- [ ] Change `Actor` so work ends on an event (`finish()`), not on a timer. Keep a `workMs` option only for the simulated adapter.
- [ ] Rewrite `SimulatedAdapter` to produce the same events with timers, so demo mode keeps working.
- [ ] Add a **replay adapter** that plays back a recorded `.jsonl` of events. It becomes the test tool for everything after this.
- [ ] Add a "failed" outcome to `Actor` (sad expression) and an "approval waiting" state (stands still with a marker). Tests for both.
- [ ] Move the island's task source out of `main.ts`: tasks come from a queue API (`assign(agentId, title)`), not `randomTask()`.

**Done when:** demo mode looks and tests exactly as before, and a recorded event file can be replayed to drive the island.

### 1.1 Runtime bridge (M)

- [ ] New `runtime/` package: Node + TypeScript, `npm run runtime`.
- [ ] WebSocket server on `127.0.0.1` with a random token; island connects, shows connection state, falls back to demo mode.
- [ ] Supervisor: start, stop and restart an agent process; capture exit codes; kill the whole process tree on stop (important on Windows).
- [ ] Config file `cove.config.json` (roster, engine per agent, repo path, autonomy level). Section 8 shows an example.
- [ ] Append-only event log in `~/.capybara-cove/log/YYYY-MM-DD.jsonl`.
- [ ] Protocol tests with the replay adapter.

**Done when:** you can start the runtime, open the island, and a replayed session moves capybaras over the WebSocket.

### 1.2 First real engine: Claude Code (L)

- [ ] `ClaudeAdapter`: spawn `claude -p` (or use the Agent SDK) with `--output-format stream-json --verbose --include-partial-messages` in the agent's workspace.
- [ ] Translate events per section 6. Record real sessions as `.jsonl` fixtures and test the translator against them.
- [ ] Session handling: store the session id; resume with `--resume` for follow-up tasks so the agent keeps context.
- [ ] Permissions: start in a read-only profile (`--allowedTools "Read,Glob,Grep"` or `dontAsk`); pass `--bare` when the repo is not yours.
- [ ] Cost and budget: read `total_cost_usd`, enforce `--max-budget-usd`.
- [ ] Handle failures: bad login, rate limit (`system/api_retry`), crash, user cancel (send SIGINT so the turn ends cleanly; SIGTERM leaves it unfinished).
- [ ] One agent end to end: you type a task, Mochi works, the log shows real tool calls, she celebrates when it ends.

**Done when:** one real Claude Code agent completes a small task in a practice repo and the capybara's behaviour matches what the log shows.

### 1.3 The island runs on real events (M)

- [ ] `Actor` consumes live events for all six agents; remove the random task scheduler in live mode.
- [ ] Context meter from `usage` events.
- [ ] Hot spring on `compaction.started` / `.finished`. If the engine gives no compaction event, our own policy applies: at the threshold, finish the task, write `handoff.md`, start a fresh session seeded from it, and show the soak for that period (open question Q3).
- [ ] Campfire naps keep the same rule: no task in the queue for 25 s.
- [ ] Failed-task and approval-waiting visuals in the side panel and on the island.
- [ ] Keep the aisle rules: one walker at a time, no overlaps. Re-run the crowd simulations with event-driven timing.

**Done when:** `npm test` crowd simulations pass with event-driven actors, and a real multi-agent session produces no overlaps and no idle motion.

### 1.4 Michael the orchestrator (L)

- [ ] A task box in the side panel: you brief Michael in plain language.
- [ ] Michael is a real agent whose job is to split a brief into tasks and assign them. Give him a system prompt and a tiny tool set: `assign(agent, task)`, `ask_human(question)`, `report(summary)`.
- [ ] Assignments go through the mailbox; the flying envelope is drawn from the real message.
- [ ] Workers report `done` or `question` back to Michael; Michael escalates only what needs a human (spending, destructive actions, scope changes).
- [ ] **On-disk mailbox:** `inbox/` and `outbox/` folders of plain files per agent, moved by a router. One process writes, so no races.
- [ ] Handover rule becomes real: a worker walks its result to Michael only when it produced something Michael must read (a patch, a decision), not by random chance.

**Done when:** you type one sentence, Michael breaks it into two or three tasks, two workers do them in separate folders, and Michael reports back.

### 1.5 Homes become real workspaces (M)

- [ ] Building a cottage now creates the folder `~/.capybara-cove/homes/<name>/` with `workspace/` (a git worktree of your repo), `memory/`, `inbox/`, `outbox/`, `handoff.md`.
- [ ] Each home gets an agent instruction file (for example `CLAUDE.md` or `AGENTS.md`) describing the agent's role, rules and where memory lives.
- [ ] Decor unlocks from real finished tasks (already counted; now fed by `task.finished`).
- [ ] End of session: agents write `handoff.md`, then walk home. New session: they read it.
- [ ] "Open home" button in the side panel opens the folder.

**Done when:** an agent without a cottage works in a temporary folder, and building the cottage gives it a permanent workspace and memory.

### 1.6 Terminal view (M)

- [ ] Embed xterm.js in the side panel for the selected capybara.
- [ ] For structured engines, render the formatted event log (tool calls, diffs). For custom engines, attach a real pty (`node-pty`, ConPTY on Windows).
- [ ] Type into the selected agent's session: a message sent to it, delivered as a new turn.
- [ ] Scrollback saved from the event log, not from the screen.

**Done when:** you can read what Biscuit is doing and talk to her from the panel.

### 1.7 Safety (L) — can start alongside 1.2 and must finish before any agent gets write access to a repo you care about

- [ ] **Autonomy levels** per agent (section 9).
- [ ] **Approval board:** each `approval.needed` event shows an approval card; Allow once, Allow for this task, Deny. Approvals expire.
- [ ] **Circuit breaker:** detect a loop (same tool call and result repeated N times, or no progress for M minutes). Steer first (send a nudge), then constrain (drop to read-only), then stop. The capybara shows each stage.
- [ ] **Budgets:** per-task and per-day cost and time caps; stop the agent when reached.
- [ ] **Secrets:** a write-only store; keys passed as environment variables to the one process that needs them; never written to logs, events, handoff files or exports. Redact known key patterns before logging.
- [ ] **Kill switch:** one button stops everything and sends everyone home.
- [ ] **Audit log:** every approval and every command, with the agent and the time.
- [ ] **Untrusted repos:** run with `--bare` / no project hooks, no MCP from the repo, sandbox on.

**Done when:** a deliberately bad prompt ("delete the repo", "print my API key") is stopped or asked about, and the log shows why.

### 1.8 More engines (M each)

- [ ] **Codex adapter** (`codex exec --json`): translate `item.*` events; sandbox level from the autonomy level; resume with `codex exec resume`.
- [ ] **Google adapter:** first a one-day **spike** to check whether the Antigravity CLI streams structured events. If yes, build on that. If you have a Gemini API key, build on Gemini CLI `stream-json`. If neither, ship a pty adapter with coarse states.
- [ ] **Capability matrix** in the UI: which engine supports approvals, resume, cost, compaction events; the island hides features an engine cannot provide.
- [ ] **Custom engine** for any command.
- [ ] Mixed team demo: Michael on Claude, Mochi on Codex, Kiwi on Google.

**Done when:** three different engines run side by side and behave the same on the island.

### 1.9 Hardening and release (M)

- [ ] Reconnect: refresh the island or restart the runtime without losing running agents or sessions.
- [ ] Crash recovery: on start, read the event log and resume sessions.
- [ ] Packaging: `npx` command or one script that starts runtime and island together; clear first-run setup (check each CLI is installed and logged in).
- [ ] Docs: setup per engine, safety guide, "run on a practice repo first".
- [ ] Record and publish a demo session (replay file) so others can see it without any keys.
- [ ] Update the README, ARCHITECTURE and DESIGN docs; tick the main roadmap.

**Done when:** someone else can clone the repo, follow the README, and watch a real agent team work.

---

## 8. Files and configuration

```
~/.capybara-cove/
  cove.config.json
  log/2026-12-09.jsonl            append-only AgentEvent log
  homes/<name>/
    workspace/                    git worktree
    memory/                       notes the agent keeps
    inbox/  outbox/               one plain file per message
    handoff.md                    written before compaction and at end of session
    AGENTS.md or CLAUDE.md        role and rules for this agent
```

```jsonc
// cove.config.json (example)
{
  "repo": "C:/Users/mark/practice-repo",
  "agents": {
    "michael": { "engine": "claude-code", "autonomy": "ask",    "budgetUsd": 2 },
    "mochi":   { "engine": "claude-code", "autonomy": "edit",   "budgetUsd": 1 },
    "biscuit": { "engine": "codex",       "autonomy": "edit",   "budgetUsd": 1 },
    "pudding": { "engine": "claude-code", "autonomy": "read",   "budgetUsd": 1 }
  },
  "dailyBudgetUsd": 10,
  "bind": "127.0.0.1"
}
```

Keys never go in this file. They come from environment variables or the OS credential store.

---

## 9. Autonomy levels

| Level | Can do | Needs approval | Maps to (Claude Code / Codex) |
| --- | --- | --- | --- |
| `read` | Read and search files | Everything else | allow `Read`, `Glob`, `Grep`; `dontAsk` / sandbox `read-only` |
| `ask` (default) | Read | Edits, shell commands, network | default mode with an approval callback / `read-only` |
| `edit` | Read, edit files in its own workspace | Shell commands outside a safe list, network | `acceptEdits` plus a short `--allowedTools` list / `workspace-write` |
| `run` | Edit and run listed commands (tests, linters, git status/diff) | Anything not on the list, any delete, any push | `--allowedTools "Bash(npm test *)…"` / `workspace-write` plus rules |
| `trusted` | Everything inside the workspace, in a sandbox | Spending, deletion outside the workspace, `git push`, secrets | Only in a disposable folder or container |

Always require a human for: spending money, deleting outside the workspace, force-pushing, touching secrets, and changing scope. These match what Michael already escalates.

---

## 10. Testing

- **Replay tests** (no network, no keys): recorded `.jsonl` sessions for each engine feed the translators and the island. These run in `npm test`.
- **Translator tests:** every engine event type maps to a normalised event; unknown events are ignored, never crash.
- **Island tests:** the existing crowd simulations run with event-driven actors; add cases for approval waits, failures, and compaction mid-task.
- **Safety tests:** circuit breaker triggers on a looping fixture; redaction removes keys; budget stop works.
- **Live smoke test** (manual, tagged): one tiny task per engine against a practice repo.
- **Stillness check:** keep the pixel-hash test that idle, napping, soaking and indoor capybaras do not change.

---

## 11. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| CLI flags and event formats change | Adapters break | Pin and print the tool version; test against recorded fixtures; one adapter per file |
| An agent damages your files | Lost work | Practice repo, worktrees, `read` / `ask` defaults, git commits before each task |
| Runaway cost | Money | Per-task and daily caps; show cost in the panel |
| Terms of use for subscription logins | Account problems | API keys for anything shared; read each tool's terms for personal use |
| Windows process handling | Orphaned processes | Kill the whole process tree; test on your machine early |
| Untrusted repo runs hooks or MCP | Code runs on your computer | `--bare`, sandbox on, never point agents at repos you do not trust |
| Real work is slow and uneven | The island looks quiet | That is fine: stillness is a feature. Keep demo mode for presentations |
| Google's CLI situation is unsettled | Third engine uncertain | Spike first; fall back to API-key Gemini CLI or a coarse pty adapter |

---

## 12. Open questions to answer while building

- **Q1.** Do we use the Claude **Agent SDK** (best for approvals) or the plain CLI everywhere? Recommendation: SDK for Claude, CLI for the others.
- **Q2.** Should each agent have its own git worktree, or a separate clone? (Worktrees are lighter; clones are safer.)
- **Q3.** Which field and which event does each engine give for "context is this full" and "I just compacted"? If none, we use our own handoff-and-restart policy.
- **Q4.** Does Codex offer an approval callback outside `exec`, so `ask` level can work there?
- **Q5.** Can the Antigravity CLI stream structured events, and what is its approval model?
- **Q6.** Where does Michael's own session run, and does he get a workspace? (Proposal: yes, with only the orchestration tools and no repo write access.)
- **Q7.** How do we sign in when someone else runs this: API keys only, or each engine's own login on their machine?

---

## 13. Suggested order if time is short

A capstone-sized cut that still tells the whole story:

1. **1.0** Prepare the seams
2. **1.1** Runtime bridge
3. **1.2** Claude Code adapter (one agent, then three)
4. **1.3** The island on real events
5. **1.7** Safety, minimum: autonomy levels, approval card, budget cap, kill switch
6. **1.4** Michael briefing (simple version: one assignment path)

Everything else (homes as real folders, terminal view, Codex and Google, hardening) can follow. Keep demo mode working at every step.

---

## Sources

- Claude Code, run programmatically (headless, `-p`, stream-json, permissions, sessions): https://code.claude.com/docs/en/headless
- Claude Agent SDK overview (library form, hooks, permissions, sessions, terms about sign-in): https://code.claude.com/docs/en/agent-sdk/overview.md
- Codex non-interactive mode (`codex exec`, `--json`, sandbox, resume, auth): https://learn.chatgpt.com/docs/non-interactive-mode
- Gemini CLI headless mode (`-p`, `json`, `stream-json`, exit codes): https://geminicli.com/docs/cli/headless/
- Google's announcement, Gemini CLI to Antigravity CLI (19 May 2026): https://developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
- Antigravity CLI hands-on guide (community, flags not verified against official docs): https://dev.to/arindam_1729/antigravity-cli-a-hands-on-guide-to-googles-terminal-coding-agent-5bc7
