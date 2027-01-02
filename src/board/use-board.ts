import { useCallback, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { HuewakeError } from "@/data/db";
import { History } from "@/data/history";
import type { Change } from "@/data/items";
import { phoneStore } from "@/data/phone-store";
import { useStore } from "@/data/use-store";

export const explain = (error: unknown): string =>
  error instanceof HuewakeError ? error.message : "This could not be saved. Your phone may be out of space. Free some up, then try again.";

/** One board, and every way to change it. Each edit is saved at once and can be undone until the board is closed. */
export function useBoard(id: string) {
  const store = phoneStore();
  const board = useStore(useCallback((s) => s.boards().find((b) => b.id === id), [id]));
  const items = useStore(useCallback((s) => s.items(id), [id]));
  const photos = useStore(useCallback((s) => s.photos(id), [id]));
  const [history] = useState(() => new History());
  const [canUndo, setCanUndo] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Goes up when an edit could not be saved, so items return to where they were.
  const [failures, setFailures] = useState(0);

  const fail = useCallback((error: unknown) => {
    setProblem(explain(error));
    setFailures((n) => n + 1);
  }, []);

  const edit = useCallback((change: Change): boolean => {
    try {
      store.apply(id, change);
    } catch (error) {
      fail(error);
      return false;
    }
    history.add(change);
    setCanUndo(true);
    setProblem(null);
    return true;
  }, [store, id, history, fail]);

  const undo = useCallback(() => {
    const change = history.peek();
    if (!change) return;
    try {
      store.apply(id, change);
    } catch (error) {
      return fail(error);
    }
    history.drop();
    setCanUndo(history.canUndo);
    setProblem(null);
    AccessibilityInfo.announceForAccessibility("Undone");
  }, [store, id, history, fail]);

  return { board, items, photos, edit, undo, canUndo, problem, setProblem, failures };
}
