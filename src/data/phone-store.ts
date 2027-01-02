import { randomUUID } from "expo-crypto";
import { openDatabaseSync } from "expo-sqlite";
import type { Db, Value } from "./db";
import { migrate } from "./migrations";
import { createStore, type Store } from "./store";

function openPhoneDb(): Db {
  const sqlite = openDatabaseSync("huewake.db");
  // Keeps finished edits safe if the app or phone stops in the middle of the next one.
  sqlite.execSync("PRAGMA journal_mode = WAL");
  return {
    exec: (sql) => sqlite.execSync(sql),
    run: (sql, ...params) => void sqlite.runSync(sql, params),
    all: <T>(sql: string, ...params: Value[]) => sqlite.getAllSync<T>(sql, params),
    transaction: (work) => sqlite.withTransactionSync(work),
  };
}

let store: Store | undefined;

/** Opens the boards on this phone. Throws a HuewakeError if they cannot be opened. */
export function phoneStore(): Store {
  if (!store) {
    const db = openPhoneDb();
    migrate(db);
    store = createStore(db, { newId: randomUUID, now: Date.now });
  }
  return store;
}
