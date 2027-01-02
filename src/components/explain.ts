import { useCallback, useState } from "react";
import { HuewakeError } from "@/data/db";

/** What to tell the person when something could not be saved. */
export const explain = (error: unknown): string =>
  error instanceof HuewakeError ? error.message : "This could not be saved. Your phone may be out of space. Free some up, then try again.";

/** Runs a change, and keeps what went wrong for the screen to show. `attempt` returns whether it worked. */
export function useAttempt() {
  const [problem, setProblem] = useState<string | null>(null);
  const attempt = useCallback((work: () => void): boolean => {
    try {
      work();
      setProblem(null);
      return true;
    } catch (error) {
      setProblem(explain(error));
      return false;
    }
  }, []);
  return { problem, setProblem, attempt };
}
