# Architecture

Four layers, each replaceable on its own.

```
render      draws the world and the capybaras (Canvas 2D today)
world       terrain + zone registry (what is where)
agents      roster + adapters (what does the work)
hive        mailbox, later memory and an event log (how agents talk)
```

## Agents and adapters

An agent is a `AgentSpec` (name, role, hat, engine) plus an `AgentAdapter`. The adapter hides what powers the agent:

```ts
interface AgentAdapter {
  engine: Engine;
  start(agent: AgentSpec): void;
  send(text: string): void;
  stop(): void;
  onOutput(cb: (line: string) => void): void;
}
```

`SimulatedAdapter` fakes output for the demo. Real adapters will spawn a CLI in a pseudo-terminal and stream it through the same interface, so nothing in the renderer changes.

## The hive

Agents never call each other directly. They send a `Message` (`assign`, `handoff`, `question`, `done`) through the `Mailbox`. The renderer listens to `onSend` and draws a flying envelope between the two desks, so the picture always matches what really happened.

Planned: one folder of plain files per agent (`inbox/`, `outbox/`, `memory/`), a router that moves messages, and an append-only event log. A single process writes, so there are no races.

## Michael

Michael is the only agent you brief. He reads requests, resolves routine ones himself, assigns work and escalates only what needs a human: spending, destructive actions and scope changes.

## Safety

Real agents will run commands on your machine, so the runtime should ship with these from the start:

- Per-agent autonomy levels, with approvals for risky actions.
- A circuit breaker that steers, constrains, then stops an agent that loops.
- Secrets in a write-only store, never in logs or exported files.
