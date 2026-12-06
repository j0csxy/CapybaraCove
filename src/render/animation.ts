/**
 * Decides which picture of a capybara to show. Pure logic: no canvas, no randomness.
 *
 * The one rule that matters: an idle capybara is completely still. The walk cycle is driven by
 * distance travelled, not by the clock, so it cannot play unless the agent actually moves.
 */
export type Facing = 'down' | 'up' | 'left' | 'right';
export type Mood = 'neutral' | 'happy' | 'sad' | 'sleepy' | 'surprised' | 'thinking' | 'celebrating';
export type Pose = 'idle' | 'walk' | 'work' | 'carry';

export const ANIM = {
  walkFrames: 4,
  /** Pixels travelled per walk frame. */
  stridePx: 5,
} as const;

export interface AnimInput {
  /** Movement since the last update, in world pixels. */
  dx: number;
  dy: number;
  working: boolean;
  carrying: boolean;
}

export interface AnimFrame {
  pose: Pose;
  facing: Facing;
  /** 0-3 while walking or carrying on the move. Every standing pose is frame 0. */
  frame: number;
  /** True only on updates where the agent changed position. */
  moving: boolean;
  mood: Mood;
}

const facingFor = (dx: number, dy: number): Facing =>
  Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';

export class AnimationController {
  private facing: Facing = 'down';
  private travelled = 0;
  private baseMood: Mood = 'neutral';
  private flash: { mood: Mood; ms: number } | undefined;
  private current: AnimFrame = { pose: 'idle', facing: 'down', frame: 0, moving: false, mood: 'neutral' };

  /** The expression that stays until changed. */
  setMood(mood: Mood): void {
    this.baseMood = mood;
    this.current = { ...this.current, mood: this.flash?.mood ?? mood };
  }

  /** Show an expression for a while, then fall back to the lasting one. */
  react(mood: Mood, ms: number): void {
    this.flash = { mood, ms };
    this.current = { ...this.current, mood };
  }

  face(facing: Facing): void {
    this.facing = facing;
    this.current = { ...this.current, facing };
  }

  get state(): AnimFrame { return this.current; }

  update(dtMs: number, input: AnimInput): AnimFrame {
    if (this.flash) {
      this.flash.ms -= dtMs;
      if (this.flash.ms <= 0) this.flash = undefined;
    }

    const distance = Math.hypot(input.dx, input.dy);
    const moving = distance > 0.001;
    let pose: Pose;
    let frame = 0;

    if (moving) {
      this.facing = facingFor(input.dx, input.dy);
      this.travelled = (this.travelled + distance) % (ANIM.stridePx * ANIM.walkFrames);
      pose = input.carrying ? 'carry' : 'walk';
      frame = Math.floor(this.travelled / ANIM.stridePx);
    } else {
      this.travelled = 0;
      pose = input.carrying ? 'carry' : input.working ? 'work' : 'idle';
    }

    if (pose === 'work') this.facing = 'down';

    this.current = { pose, facing: this.facing, frame, moving, mood: this.flash?.mood ?? this.baseMood };
    return this.current;
  }
}
