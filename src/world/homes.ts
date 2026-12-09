/**
 * Homes: which agents have built a cottage, how much work each has finished, and which decor that has unlocked.
 *
 * Each home stands for the agent's private workspace and memory folder. For now the folder is only a path
 * shown in the side panel; the real adapters (Phase 1) will create it on disk.
 */

export interface DecorItem {
  id: 'flowerbox' | 'lantern' | 'rug' | 'shrub' | 'flag';
  name: string;
  /** Finished tasks needed to unlock it. */
  at: number;
}

/** In the order they unlock. */
export const DECOR: readonly DecorItem[] = [
  { id: 'flowerbox', name: 'Flower box', at: 2 },
  { id: 'lantern', name: 'Lantern', at: 5 },
  { id: 'rug', name: 'Doormat', at: 9 },
  { id: 'shrub', name: 'Potted shrub', at: 14 },
  { id: 'flag', name: 'Roof flag', at: 20 },
];

/** How long the cottage takes to go up, in milliseconds. */
export const BUILD_MS = 3000;

const KEY = 'capybara-cove.homes.v1';

interface Saved { built: string[]; done: Record<string, number> }

export class HomeStore {
  private built = new Set<string>();
  private done: Record<string, number> = {};
  /** Homes still going up: id -> time the building started. Not saved. */
  private building = new Map<string, number>();

  constructor(private readonly storage?: Pick<Storage, 'getItem' | 'setItem'>) {
    try {
      const raw = storage?.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Saved>;
        this.built = new Set(saved.built ?? []);
        this.done = saved.done ?? {};
      }
    } catch { /* private window or bad data: start fresh */ }
  }

  has(id: string): boolean { return this.built.has(id); }

  /** Start building. Returns false if it is already built or going up. */
  build(id: string, now: number): boolean {
    if (this.built.has(id) || this.building.has(id)) return false;
    this.building.set(id, now);
    return true;
  }

  /** Called every frame: completes homes whose building time is up. Returns the ids that just finished. */
  tick(now: number): string[] {
    const finished: string[] = [];
    for (const [id, since] of this.building) {
      if (now - since >= BUILD_MS) {
        this.building.delete(id);
        this.built.add(id);
        finished.push(id);
      }
    }
    if (finished.length) this.save();
    return finished;
  }

  /** 0 to 1 while going up, 1 when finished, 0 when nothing has started. */
  progress(id: string, now: number): number {
    if (this.built.has(id)) return 1;
    const since = this.building.get(id);
    return since === undefined ? 0 : Math.min(1, (now - since) / BUILD_MS);
  }

  isBuilding(id: string): boolean { return this.building.has(id); }

  tasks(id: string): number { return this.done[id] ?? 0; }

  /** One more finished task. */
  record(id: string): DecorItem | undefined {
    const before = this.unlocked(id).length;
    this.done[id] = this.tasks(id) + 1;
    this.save();
    const now = this.unlocked(id);
    return now.length > before ? now[now.length - 1] : undefined;
  }

  unlocked(id: string): DecorItem[] { return DECOR.filter((d) => this.tasks(id) >= d.at); }

  next(id: string): DecorItem | undefined { return DECOR.find((d) => this.tasks(id) < d.at); }

  /** Where this agent's memory and workspace will live. */
  path(id: string): string { return `~/.capybara-cove/homes/${id}/`; }

  private save(): void {
    try { this.storage?.setItem(KEY, JSON.stringify({ built: [...this.built], done: this.done } satisfies Saved)); } catch { /* ignore */ }
  }
}
