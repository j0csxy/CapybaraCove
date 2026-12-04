import type { AgentSpec, Engine } from './types';

/**
 * An adapter is the seam between the island and whatever actually does the work.
 * Today there is only a simulated adapter. Real ones (Claude Code, Codex, Gemini CLI)
 * will spawn a terminal process and stream its output through the same interface.
 */
export interface AgentAdapter {
  readonly engine: Engine;
  start(agent: AgentSpec): void;
  send(text: string): void;
  stop(): void;
  onOutput(cb: (line: string) => void): void;
}

const TASKS = ['refactoring auth middleware', 'writing unit tests', 'reviewing PR #214', 'updating the docs', 'fixing flaky CI', 'profiling the render loop'];
const LINES = ['read src/app/router.ts', 'edit src/lib/session.ts (+14 -3)', 'run npm test -> 42 passed', 'git diff --stat -> 3 files', 'memory: recalled "session bug"', 'lint: 0 problems'];
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export class SimulatedAdapter implements AgentAdapter {
  readonly engine: Engine = 'simulated';
  private listeners: Array<(line: string) => void> = [];
  private timer: ReturnType<typeof setInterval> | undefined;

  start(agent: AgentSpec): void {
    this.emit(`# ${agent.name} (${agent.role}) clocked in`);
    this.timer = setInterval(() => this.emit(pick(LINES)), 2500 + Math.random() * 2500);
  }
  send(text: string): void { this.emit(`$ ${text}`); }
  stop(): void { if (this.timer) clearInterval(this.timer); }
  onOutput(cb: (line: string) => void): void { this.listeners.push(cb); }
  private emit(line: string): void { this.listeners.forEach((l) => l(line)); }
}

export const randomTask = (): string => pick(TASKS);
