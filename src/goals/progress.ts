import type { Goal } from "../data/goals.ts";

/** How far a goal is, from 0 to 1. Without steps it is either done or not. */
export function progress(goal: Pick<Goal, "steps" | "doneAt">): number {
  const { steps } = goal;
  if (steps.length === 0) return goal.doneAt === null ? 0 : 1;
  return steps.filter((s) => s.doneAt !== null).length / steps.length;
}

/** The same in words, because color alone is not enough. */
export function progressWords(goal: Pick<Goal, "steps" | "doneAt">, short = false): string {
  const part = progress(goal);
  if (part === 1) return "Done";
  if (part === 0) return "Not started";
  const done = goal.steps.filter((s) => s.doneAt !== null).length;
  return `${done} of ${goal.steps.length} ${short ? "steps" : "steps done"}`;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
export const monthNames: readonly string[] = MONTHS;

/** "2027-03" as "March 2027". */
export function monthWords(target: string): string {
  const [year, month] = target.split("-").map(Number) as [number, number];
  return `${MONTHS[month - 1]} ${year}`;
}
