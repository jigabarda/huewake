import { DatabaseSync } from "node:sqlite";
import type { Db, Value } from "./db.ts";
import type { Item } from "./items.ts";
import { migrate } from "./migrations.ts";
import { createStore } from "./store.ts";

/** A database on this computer, in memory unless a file is named. Tests only. */
export function testDb(file = ":memory:"): Db & { close(): void } {
  const sqlite = new DatabaseSync(file);
  return {
    exec: (sql) => sqlite.exec(sql),
    run: (sql, ...params) => void sqlite.prepare(sql).run(...params),
    all: <T>(sql: string, ...params: Value[]) => sqlite.prepare(sql).all(...params).map((row) => ({ ...row })) as T[],
    transaction(work) {
      sqlite.exec("BEGIN");
      try {
        work();
        sqlite.exec("COMMIT");
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    close: () => sqlite.close(),
  };
}

export function testStore(db: Db = testDb()) {
  migrate(db);
  let id = 0;
  let time = 1000;
  return { db, store: createStore(db, { newId: () => `id-${++id}`, now: () => ++time }) };
}

export const textItem = (boardId: string, id: string, more: Partial<Extract<Item, { kind: "text" }>> = {}): Item => ({
  id, boardId, kind: "text", text: "Slow mornings", x: 0.5, y: 0.5, width: 0.3, aspect: 1, turn: 0, layer: 0, createdAt: 1, updatedAt: 1, ...more,
});
