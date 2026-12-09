/**
 * One agent's body on the island: where it stands and what it is doing.
 *
 * Everything an agent does on its feet has a reason:
 *   - a task arrives, so it works at its desk and may carry the result to Michael;
 *   - its context fills up, so it soaks in the hot spring while the context is summarised;
 *   - it has had nothing to do for a while, so it naps by the campfire until the next task;
 *   - the session ends, so it walks home to its cottage (if it has one) and goes inside.
 * Otherwise it stands completely still.
 *
 *   idle -> incoming -> working -> (waiting) -> delivering -> reporting -> returning -> idle
 *   idle -> heading -> soaking -> waiting -> returning -> idle
 *   idle -> heading -> resting -> (new task) incoming -> waiting -> returning -> working
 *   idle -> heading -> indoors -> (new session) waiting -> returning -> idle
 */
import { AnimationController } from '../render/animation';

export interface Point { x: number; y: number }
export type Phase = 'idle' | 'incoming' | 'working' | 'waiting' | 'delivering' | 'reporting' | 'returning' | 'heading' | 'resting' | 'soaking' | 'indoors';
export type ActorEvent = 'started' | 'finished' | 'delivered' | 'home' | 'rest' | 'soak' | 'recovered' | 'indoors' | 'outdoors';
export type Place = 'campfire' | 'spring' | 'cottage';

/**
 * The aisles between the desks are one capybara wide, so only one agent walks them at a time.
 * Anyone else who is ready waits where they are, first come first served.
 */
export class Corridor {
  private holder: Actor | null = null;
  private line: Actor[] = [];

  /** Join the line (once). Returns true when it is this actor's turn. */
  request(a: Actor): boolean {
    if (this.holder === a) return true;
    if (!this.line.includes(a)) this.line.push(a);
    if (!this.holder && this.line[0] === a) {
      this.line.shift();
      this.holder = a;
      return true;
    }
    return false;
  }

  /** Take the aisle only if nobody is using it or waiting for it. For trips that can wait. */
  tryAcquire(a: Actor): boolean {
    if (this.holder === a) return true;
    if (!this.holder && this.line.length === 0) {
      this.holder = a;
      return true;
    }
    return false;
  }

  release(a: Actor): void {
    if (this.holder === a) this.holder = null;
    this.line = this.line.filter((x) => x !== a);
  }
}

/** A place that fits one capybara at a time, such as the hot spring. */
export class Site {
  occupant: Actor | null = null;

  claim(a: Actor): boolean {
    if (this.occupant && this.occupant !== a) return false;
    this.occupant = a;
    return true;
  }

  release(a: Actor): void {
    if (this.occupant === a) this.occupant = null;
  }
}

export interface Places {
  corridor?: Corridor;
  /** Shared by everyone: one soaker at a time. */
  spring?: Site;
  /** Routes from the desk to each place, ending on the spot where the agent stays. */
  toMichael?: readonly Point[];
  toCampfire?: readonly Point[];
  toSpring?: readonly Point[];
  /** Set once the agent's cottage is built. */
  toCottage?: readonly Point[];
  /** The shorter way to the cottage from the napping spot. */
  restToCottage?: readonly Point[];
}

export const TIMING = {
  /** World pixels per second. */
  walkSpeed: 33,
  surprisedMs: 700,
  thinkingMs: 1800,
  happyMs: 1600,
  celebrateMs: 1200,
  /** Idle this long at the desk and the capybara looks sleepy. It still does not move. */
  sleepyAfterMs: 12000,
  /** Idle this long and it walks to the campfire to nap. */
  restAfterMs: 25000,
  /** Time in the hot spring while the context is summarised. */
  soakMs: 9000,
  /** Context (percent) at which an agent goes to the spring, and what is left afterwards. */
  compactAt: 80,
  contextAfter: 12,
  /** Context used per second of work. */
  contextPerSecond: 2.4,
} as const;

export class Actor {
  readonly anim = new AnimationController();
  x: number;
  y: number;
  phase: Phase = 'idle';
  task = '';
  /** How full the agent's context is, 0 to 100. */
  context: number;
  /** Where the body is when it is not at its desk. */
  private at: 'desk' | Place = 'desk';
  /** The place being walked to, or stayed at. */
  private target: Place | undefined;
  private path: Point[] = [];
  /** Route from the desk to wherever the agent is now. Walking back follows it in reverse. */
  private away: readonly Point[] = [];
  private handover = false;
  private plan: 'deliver' | 'back' = 'back';
  private workPending = false;
  private timer = 0;
  private workMs = 0;
  private idleMs = 0;
  /** The session is over: go home, or to the campfire if there is no cottage. */
  private dayOver = false;

  constructor(readonly home: Point, private readonly places: Places = {}, context = 0) {
    this.x = home.x;
    this.y = home.y;
    this.context = context;
  }

  /** Free to take a task: standing at the desk, or napping. */
  get free(): boolean { return this.phase === 'idle' || this.phase === 'resting'; }

  /** True if the current task ends with a walk to Michael. */
  get walksOver(): boolean { return this.handover; }

  /** The place the agent is heading to or staying at, if it is away from its desk. */
  get destination(): Place | undefined { return this.target; }

  /** True while the agent is inside its cottage (not drawn). */
  get indoors(): boolean { return this.phase === 'indoors'; }

  /** The session is over. Finish what is in hand, then go home. */
  endSession(): void { this.dayOver = true; }

  /** A new session: come out of the cottage and walk back to the desk. */
  startSession(): void {
    this.dayOver = false;
    if (this.phase === 'indoors') {
      this.plan = 'back';
      this.phase = 'waiting';
    }
  }

  /** Something happened to an idle agent (a message sent or received): it is no longer sleepy. */
  stir(): void {
    this.idleMs = 0;
    if (this.phase === 'idle') this.anim.setMood('neutral');
  }

  /**
   * Hand the agent a task. It reacts once `delayMs` has passed (the envelope's flight).
   * With `handover` it carries its result to Michael; otherwise it celebrates at its desk.
   * A napping agent wakes up and walks back to its desk first.
   */
  assign(task: string, opts: { delayMs: number; workMs: number; handover?: boolean }): boolean {
    if (!this.free) return false;
    this.task = task;
    this.phase = 'incoming';
    this.timer = opts.delayMs;
    this.workMs = opts.workMs;
    this.handover = !!opts.handover && !!this.places.toMichael?.length;
    this.idleMs = 0;
    this.anim.setMood('neutral');
    return true;
  }

  update(dtMs: number): ActorEvent[] {
    const events: ActorEvent[] = [];
    const before = { x: this.x, y: this.y };

    switch (this.phase) {
      case 'idle':
        this.idleMs += dtMs;
        if (this.idleMs >= TIMING.sleepyAfterMs) this.anim.setMood('sleepy');
        this.considerATrip();
        break;
      case 'incoming':
        this.timer -= dtMs;
        if (this.timer <= 0) {
          this.anim.react('surprised', TIMING.surprisedMs);
          if (this.at === 'desk') {
            this.startWork(events);
          } else {
            // Woken at the campfire: walk back to the desk, then start.
            this.workPending = true;
            this.plan = 'back';
            this.phase = 'waiting';
          }
        }
        break;
      case 'working': {
        this.timer -= dtMs;
        this.context = Math.min(100, this.context + (TIMING.contextPerSecond * dtMs) / 1000);
        const elapsed = this.workMs - this.timer;
        const thinking = elapsed > TIMING.surprisedMs && elapsed < TIMING.surprisedMs + TIMING.thinkingMs;
        this.anim.setMood(thinking ? 'thinking' : 'neutral');
        if (this.timer <= 0) {
          this.anim.setMood('neutral');
          events.push('finished');
          if (this.handover) {
            this.plan = 'deliver';
            this.phase = 'waiting';
          } else {
            this.celebrate();
          }
        }
        break;
      }
      case 'waiting':
        // Ready to walk, but someone else is in the aisle. Stand still until it is our turn.
        if (!this.places.corridor || this.places.corridor.request(this)) this.setOff(events);
        break;
      case 'delivering':
        if (this.walk(dtMs)) {
          events.push('delivered');
          this.celebrate();
        }
        break;
      case 'reporting':
        this.timer -= dtMs;
        if (this.timer <= 0) {
          if (this.away.length) this.walkBack(events);
          else this.settle(events);
        }
        break;
      case 'heading':
        if (this.walk(dtMs)) this.arrive(events);
        break;
      case 'resting': {
        // Asleep by the fire. Nothing moves until a task arrives, or the day is over and there is a home to go to.
        const { corridor, restToCottage, toCottage } = this.places;
        if (this.dayOver && toCottage?.length && restToCottage?.length && (!corridor || corridor.tryAcquire(this))) {
          this.target = 'cottage';
          this.away = toCottage;
          this.path = restToCottage.map((p) => ({ ...p }));
          this.phase = 'heading';
          this.anim.setMood('neutral');
        }
        break;
      }
      case 'indoors':
        break;
      case 'soaking':
        this.timer -= dtMs;
        if (this.timer <= 0) {
          this.context = TIMING.contextAfter;
          this.anim.setMood('neutral');
          this.anim.react('happy', TIMING.happyMs);
          events.push('recovered');
          this.plan = 'back';
          this.phase = 'waiting';
        }
        break;
      case 'returning':
        if (this.walk(dtMs)) {
          this.at = 'desk';
          this.target = undefined;
          this.away = [];
          this.places.corridor?.release(this);
          if (this.workPending) {
            this.workPending = false;
            this.startWork(events);
          } else {
            this.settle(events);
          }
        }
        break;
    }

    const dx = this.x - before.x;
    const dy = this.y - before.y;
    this.anim.update(dtMs, { dx, dy, working: this.phase === 'working', carrying: this.phase === 'delivering' });
    // Back at the desk: stand facing the viewer.
    if (this.phase === 'idle' && !this.anim.state.moving) this.anim.face('down');
    return events;
  }

  /** At the desk with nothing to do: maybe it is time for the hot spring or a nap. */
  private considerATrip(): void {
    const { corridor, spring, toSpring, toCampfire } = this.places;
    if (this.at !== 'desk') return;
    if (this.dayOver) {
      const { toCottage } = this.places;
      if (toCottage?.length && (!corridor || corridor.tryAcquire(this))) this.leave('cottage', toCottage);
      else if (!toCottage?.length && toCampfire && (!corridor || corridor.tryAcquire(this))) this.leave('campfire', toCampfire);
      return;
    }
    if (this.context >= TIMING.compactAt && toSpring && spring) {
      if (!spring.claim(this)) return;
      if (!corridor || corridor.tryAcquire(this)) this.leave('spring', toSpring);
      else spring.release(this);
    } else if (this.idleMs >= TIMING.restAfterMs && toCampfire) {
      if (!corridor || corridor.tryAcquire(this)) this.leave('campfire', toCampfire);
    }
  }

  private leave(place: Place, route: readonly Point[]): void {
    this.target = place;
    this.away = route;
    this.path = route.map((p) => ({ ...p }));
    this.phase = 'heading';
    this.anim.setMood('neutral');
  }

  /** Our turn in the aisle: start the walk that was waiting. */
  private setOff(events: ActorEvent[]): void {
    if (this.plan === 'deliver') {
      this.away = this.places.toMichael ?? [];
      this.path = this.away.map((p) => ({ ...p }));
      this.phase = 'delivering';
    } else {
      this.walkBack(events);
    }
  }

  private walkBack(events?: ActorEvent[]): void {
    if (this.at === 'cottage') events?.push('outdoors');
    // Leaving the spring, so the next soaker may come in once we are out of the aisle.
    if (this.at === 'spring') this.places.spring?.release(this);
    this.path = [...this.away.slice(0, -1)].reverse().map((p) => ({ ...p }));
    this.path.push({ ...this.home });
    this.phase = 'returning';
  }

  private arrive(events: ActorEvent[]): void {
    this.places.corridor?.release(this);
    this.at = this.target ?? 'desk';
    if (this.target === 'cottage') {
      this.phase = 'indoors';
      this.anim.setMood('neutral');
      events.push('indoors');
    } else if (this.target === 'spring') {
      this.phase = 'soaking';
      this.timer = TIMING.soakMs;
      this.anim.setMood('sleepy');
      events.push('soak');
    } else {
      this.phase = 'resting';
      this.anim.setMood('sleepy');
      events.push('rest');
    }
  }

  private startWork(events: ActorEvent[]): void {
    this.phase = 'working';
    this.timer = this.workMs;
    this.idleMs = 0;
    events.push('started');
  }

  /** Stop and celebrate where we stand. */
  private celebrate(): void {
    this.phase = 'reporting';
    this.timer = TIMING.celebrateMs;
    this.anim.react('celebrating', TIMING.celebrateMs);
  }

  private settle(events: ActorEvent[]): void {
    this.phase = 'idle';
    this.idleMs = 0;
    this.task = '';
    this.handover = false;
    this.away = [];
    this.at = 'desk';
    this.target = undefined;
    this.places.corridor?.release(this);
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
