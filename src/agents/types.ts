/** Which tool powers an agent. Only `simulated` exists today. */
export type Engine = 'simulated' | 'claude-code' | 'codex' | 'gemini-cli' | 'custom';

export interface AgentSpec {
  id: string;
  name: string;
  role: string;
  engine: Engine;
  /** Name-tag and floor-ring colour, the quickest way to tell capybaras apart. */
  color: string;
  /** Only the orchestrator gets a crown on the name tag. */
  orchestrator?: boolean;
}
