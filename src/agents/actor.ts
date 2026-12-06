/**
 * One agent's body on the island: where it stands and what it is doing.
 * idle -> incoming -> working -> delivering -> reporting -> returning -> idle
 */
import { AnimationController } from '../render/animation';

export interface Point { x: number; y: number }
export type Phase = 'idle' | 'incoming' | 'working' | 'delivering' | 'reporting' | 'returning';
export type ActorEvent = 'started' | 'finished' | 'delivered' | 'home';

export const TIMING = {
  /** World pixels per second. */
  walkSpeed: 33,
  surprisedMs: 700,
  thinkingMs: 1800,
  happyMs: 1600,
  celebrateMs: 1200,
  /** Idle this long and the capybara looks sleepy. It still does not move. */
  sleepyAfterMs: 30000,
} as const;

export class Actor {
  readonly anim = new AnimationController();
  x: number;
  y: number;
  phase: Phase = 'idle';
  task = '';
  private path: Point[] = [];
  private route: readonly Point[] = [];
  private timer = 0;
  private workMs = 0;
  private idleMs = 0;

  constructor(readonly home: Point) {
    this.x = home.x;
    this.y = home.y;
  }

  get free(): boolean { return this.phase === 'idle'; }

  /** Something happened to an idle agent (a message sent or received): it is no longer sleepy. */
  stir(): void {
    this.idleMs = 0;
    if (this.phase === 'idle') this.anim.setMood('neutral');
  }

  /**
   * Hand the agent a task. It reacts once `delayMs` has passed (the envelope's flight).
   * `route` leads from the desk to where the result is delivered; leave it empty to stay put.
   */
  assign(task: string, opts: { delayMs: number; workMs: number; route?: readonly Point[] }): boolean {
    if (!this.free) return false;
    this.task = task;
    this.phase = 'incoming';
    this.timer = opts.delayMs;
    this.workMs = opts.workMs;
    this.route = opts.route ?? [];
    return true;
  }

  update(dtMs: number): ActorEvent[] {
    const events: ActorEvent[] = [];
    const before = { x: this.x, y: this.y };

    switch (this.phase) {
      case 'idle':
        this.idleMs += dtMs;
        if (this.idleMs >= TIMING.sleepyAfterMs) this.anim.setMood('sleepy');
        break;
      case 'incoming':
        this.timer -= dtMs;
        if (this.timer <= 0) {
          this.phase = 'working';
          this.timer = this.workMs;
          this.idleMs = 0;
          this.anim.setMood('neutral');
          this.anim.react('surprised', TIMING.surprisedMs);
          events.push('started');
        }
        break;
      case 'working': {
        this.timer -= dtMs;
        const elapsed = this.workMs - this.timer;
        const thinking = elapsed > TIMING.surprisedMs && elapsed < TIMING.surprisedMs + TIMING.thinkingMs;
        this.anim.setMood(thinking ? 'thinking' : 'neutral');
        if (this.timer <= 0) {
          this.anim.setMood('neutral');
          events.push('finished');
          if (this.route.length) {
            this.phase = 'delivering';
            this.path = this.route.map((p) => ({ ...p }));
          } else {
            this.settle(events);
          }
        }
        break;
      }
      case 'delivering':
        if (this.walk(dtMs)) {
          events.push('delivered');
          this.anim.react('celebrating', TIMING.celebrateMs);
          this.phase = 'reporting';
          this.timer = TIMING.celebrateMs;
        }
        break;
      case 'reporting':
        this.timer -= dtMs;
        if (this.timer <= 0) {
          this.phase = 'returning';
          this.path = [...this.route.slice(0, -1)].reverse().concat(this.home).map((p) => ({ ...p }));
        }
        break;
      case 'returning':
        if (this.walk(dtMs)) this.settle(events);
        break;
    }

    const dx = this.x - before.x;
    const dy = this.y - before.y;
    this.anim.update(dtMs, { dx, dy, working: this.phase === 'working', carrying: this.phase === 'delivering' });
    // Back at the desk: stand facing the viewer.
    if (this.phase === 'idle' && !this.anim.state.moving) this.anim.face('down');
    return events;
  }

  private settle(events: ActorEvent[]): void {
    this.phase = 'idle';
    this.idleMs = 0;
    this.task = '';
    this.anim.react('happy', TIMING.happyMs);
    events.push('home');
  }

  /** Follow the path. Returns true once the last point is reached. */
  private walk(dtMs: number): boolean {
    let budget = (TIMING.walkSpeed * dtMs) / 1000;
    while (this.path.length) {
      const next = this.path[0];
      const d = Math.hypot(next.x - this.x, next.y - this.y);
      if (d > budget) {
        this.x += ((next.x - this.x) / d) * budget;
        this.y += ((next.y - this.y) / d) * budget;
        return false;
      }
      this.x = next.x;
      this.y = next.y;
      budget -= d;
      this.path.shift();
    }
    return true;
  }
}
