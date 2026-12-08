/** Which tool powers an agent. Only `simulated` exists today. */
export type Engine = 'simulated' | 'claude-code' | 'codex' | 'gemini-cli' | 'custom';

import type { Accessory } from '../render/accessoryAtlas';

export interface AgentSpec {
  id: string;
  name: string;
  role: string;
  engine: Engine;
  /** Name-tag and floor-ring colour, the quickest way to tell capybaras apart. */
  color: string;
  /** What this capybara wears, so each role is recognisable at a glance. */
  accessory?: Accessory;
  /** Only the orchestrator gets a crown on the name tag. */
  orchestrator?: boolean;
}
