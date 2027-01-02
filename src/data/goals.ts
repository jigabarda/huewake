import { type Db, HuewakeError } from "./db.ts";

export type Step = { id: string; goalId: string; text: string; position: number; doneAt: number | null; createdAt: number; updatedAt: number };
export type Goal = {
  id: string;
  /** The picture or card it belongs to. */
  itemId: string;
  title: string;
  reason: string;
  /** The month it is planned for, such as "2027-03", or null. */
  target: string | null;
  /** When it was marked as done. Only counts while it has no steps. */
  doneAt: number | null;
  /** When reaching it was celebrated, or null. */
  celebratedAt: number | null;
  steps: readonly Step[];
  createdAt: number;
  updatedAt: number;
};
export type GoalWords = { title: string; reason: string; target: string | null };

type GoalRow = { id: string; item_id: string; title: string; reason: string; target: string | null; done_at: number | null; celebrated_at: number | null; created_at: number; updated_at: number };
type StepRow = { id: string; goal_id: string; text: string; position: number; done_at: number | null; created_at: number; updated_at: number };

export const MAX_GOAL_TITLE = 80;
export const MAX_REASON = 280;
export const MAX_STEP = 120;
const TARGET = /^\d{4}-(0[1-9]|1[0-2])$/;

function clean(text: string, limit: number, missing: string): string {
  const words = text.trim().replace(/\s+/g, " ");
  if (words === "") throw new HuewakeError(missing);
  if (words.length > limit) throw new HuewakeError(`Keep it under ${limit} characters.`);
  return words;
}

function cleanGoal({ title, reason, target }: GoalWords): GoalWords {
  const why = reason.trim();
  if (why.length > MAX_REASON) throw new HuewakeError(`Keep the reason under ${MAX_REASON} characters.`);
  if (target !== null && !TARGET.test(target)) throw new Error("A target must look like 2027-03");
  return { title: clean(title, MAX_GOAL_TITLE, "Give the goal a name."), reason: why, target };
}

const toStep = (r: StepRow): Step => ({ id: r.id, goalId: r.goal_id, text: r.text, position: r.position, doneAt: r.done_at, createdAt: r.created_at, updatedAt: r.updated_at });

/** Goals and their steps. Part of the store. `changed` tells the screens after every saved change. */
export function createGoals(db: Db, { now, newId }: { now: () => number; newId: () => string }, changed: () => void) {
  function read(where: string, value: string): Goal[] {
    const steps = new Map<string, Step[]>();
    for (const row of db.all<StepRow>(`SELECT s.* FROM steps s JOIN goals g ON g.id = s.goal_id ${where} ORDER BY s.position, s.id`, value)) {
      const list = steps.get(row.goal_id) ?? [];
      list.push(toStep(row));
      steps.set(row.goal_id, list);
    }
    return db.all<GoalRow>(`SELECT g.* FROM goals g ${where}`, value).map((r) => ({
      id: r.id, itemId: r.item_id, title: r.title, reason: r.reason, target: r.target, doneAt: r.done_at, celebratedAt: r.celebrated_at, steps: steps.get(r.id) ?? [], createdAt: r.created_at, updatedAt: r.updated_at,
    }));
  }

  const goalExists = (id: string) => {
    if (db.all("SELECT 1 FROM goals WHERE id = ?", id).length === 0) throw new HuewakeError("This goal no longer exists.");
  };
  const stepsOf = (goalId: string) => db.all<StepRow>("SELECT * FROM steps WHERE goal_id = ? ORDER BY position, id", goalId).map(toStep);

  return {
    /** The goals on a board, by the item they belong to. */
    goals: (boardId: string): Map<string, Goal> => new Map(read("JOIN items i ON i.id = g.item_id AND i.board_id = ?", boardId).map((g) => [g.itemId, g])),

    goal: (itemId: string): Goal | undefined => read("JOIN items i ON i.id = g.item_id AND i.id = ?", itemId)[0],

    makeGoal(itemId: string, words: GoalWords): string {
      const { title, reason, target } = cleanGoal(words);
      if (db.all("SELECT 1 FROM items WHERE id = ?", itemId).length === 0) throw new HuewakeError("This picture is no longer on the board.");
      const id = newId();
      const time = now();
      db.run("INSERT INTO goals (id, item_id, title, reason, target, done_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)", id, itemId, title, reason, target, time, time);
      changed();
      return id;
    },

    editGoal(id: string, words: GoalWords): void {
      const { title, reason, target } = cleanGoal(words);
      goalExists(id);
      db.run("UPDATE goals SET title = ?, reason = ?, target = ?, updated_at = ? WHERE id = ?", title, reason, target, now(), id);
      changed();
    },

    /** Marks a goal without steps as done, or not done after all. */
    setGoalDone(id: string, done: boolean): void {
      goalExists(id);
      const time = now();
      db.run("UPDATE goals SET done_at = ?, updated_at = ? WHERE id = ?", done ? time : null, time, id);
      changed();
    },

    /** Remembers that reaching this goal was celebrated. Returns false when it already was. */
    celebrate(id: string): boolean {
      if (db.all("SELECT 1 FROM goals WHERE id = ? AND celebrated_at IS NULL", id).length === 0) return false;
      const time = now();
      db.run("UPDATE goals SET celebrated_at = ?, updated_at = ? WHERE id = ?", time, time, id);
      changed();
      return true;
    },

    /** Deletes a goal and its steps. The picture stays on the board. */
    removeGoal(id: string): void {
      db.run("DELETE FROM goals WHERE id = ?", id);
      changed();
    },

    addStep(goalId: string, text: string): string {
      const words = clean(text, MAX_STEP, "Write the step first.");
      goalExists(goalId);
      const id = newId();
      const time = now();
      db.transaction(() => {
        db.run(
          "INSERT INTO steps (id, goal_id, text, position, done_at, created_at, updated_at) VALUES (?, ?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM steps WHERE goal_id = ?), NULL, ?, ?)",
          id, goalId, words, goalId, time, time,
        );
        // From here on, the steps say whether it is done.
        db.run("UPDATE goals SET done_at = NULL, updated_at = ? WHERE id = ?", time, goalId);
      });
      changed();
      return id;
    },

    editStep(id: string, text: string): void {
      db.run("UPDATE steps SET text = ?, updated_at = ? WHERE id = ?", clean(text, MAX_STEP, "Write the step first."), now(), id);
      changed();
    },

    setStepDone(id: string, done: boolean): void {
      const time = now();
      db.run("UPDATE steps SET done_at = ?, updated_at = ? WHERE id = ?", done ? time : null, time, id);
      changed();
    },

    /** Moves a step one place earlier (-1) or later (1). */
    moveStep(goalId: string, id: string, by: -1 | 1): void {
      const list = stepsOf(goalId);
      const from = list.findIndex((s) => s.id === id);
      const to = from + by;
      if (from < 0 || to < 0 || to >= list.length) return;
      list.splice(to, 0, ...list.splice(from, 1));
      const time = now();
      db.transaction(() => {
        for (const [position, s] of list.entries()) if (s.position !== position) db.run("UPDATE steps SET position = ?, updated_at = ? WHERE id = ?", position, time, s.id);
      });
      changed();
    },

    deleteStep(id: string): void {
      db.run("DELETE FROM steps WHERE id = ?", id);
      changed();
    },

    /** Puts back a step that was just deleted, where it was and as done as it was. */
    restoreStep(step: Step): void {
      goalExists(step.goalId);
      db.run(
        "INSERT INTO steps (id, goal_id, text, position, done_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING",
        step.id, step.goalId, step.text, step.position, step.doneAt, step.createdAt, now(),
      );
      changed();
    },
  };
}
