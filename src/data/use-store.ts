import { useMemo, useSyncExternalStore } from "react";
import { phoneStore } from "./phone-store";
import type { Store } from "./store";

/** Reads from the store, and reads again after every saved change. `read` must keep its identity between renders. */
export function useStore<T>(read: (store: Store) => T): T {
  const store = phoneStore();
  const version = useSyncExternalStore(store.subscribe, store.version);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the version says when saved data has changed
  return useMemo(() => read(store), [store, version, read]);
}
