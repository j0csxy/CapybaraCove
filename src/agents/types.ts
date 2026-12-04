/** Which tool powers an agent. Only `simulated` exists today. */
export type Engine = 'simulated' | 'claude-code' | 'codex' | 'gemini-cli' | 'custom';

export type AgentState = 'work' | 'walk' | 'rest';

export interface AgentSpec {
  id: string;
  name: string;
  role: string;
  engine: Engine;
  /** Hat colour, the quickest way to tell capybaras apart. */
  hat: string;
  /** Only the orchestrator wears a crown. */
  orchestrator?: boolean;
}
