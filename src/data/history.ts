import type { Change } from "./items.ts";

const LIMIT = 100;

/** The edits that can be undone on one board. Kept in memory, so it ends when the board is closed. */
export class History {
  #changes: Change[] = [];

  get canUndo(): boolean {
    return this.#changes.length > 0;
  }

  add(change: Change): void {
    this.#changes.push(change);
    if (this.#changes.length > LIMIT) this.#changes.shift();
  }

  /** The change that puts the last edit back. Call `drop` once it is saved. */
  peek(): Change | null {
    const last = this.#changes.at(-1);
    return last ? { before: last.after, after: last.before } : null;
  }

  drop(): void {
    this.#changes.pop();
  }
}
