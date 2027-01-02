import { type Db, HuewakeError } from "./db.ts";
import { createGoals } from "./goals.ts";
import { type Change, cleanText, type Item, keepOnPage } from "./items.ts";

export type Board = { id: string; title: string; position: number; createdAt: number; updatedAt: number };
export type Photo = { id: string; file: string; width: number; height: number };

type Tools = { now: () => number; newId: () => string };
type BoardRow = { id: string; title: string; position: number; created_at: number; updated_at: number };
type ItemRow = {
  id: string; board_id: string; kind: Item["kind"]; x: number; y: number; width: number; aspect: number; turn: number; layer: number;
  photo_id: string | null; text: string | null; color: string | null; created_at: number; updated_at: number;
};

export const MAX_TITLE = 60;
const COLOR = /^#[0-9A-F]{6}$/;

function cleanTitle(title: string): string {
  const clean = title.trim().replace(/\s+/g, " ");
  if (clean === "") throw new HuewakeError("Give the board a name.");
  if (clean.length > MAX_TITLE) throw new HuewakeError(`Keep the name under ${MAX_TITLE} characters.`);
  return clean;
}

function toItem(r: ItemRow): Item {
  const base = { id: r.id, boardId: r.board_id, x: r.x, y: r.y, width: r.width, aspect: r.aspect, turn: r.turn, layer: r.layer, createdAt: r.created_at, updatedAt: r.updated_at };
  if (r.kind === "photo") return { ...base, kind: "photo", photoId: r.photo_id! };
  if (r.kind === "text") return { ...base, kind: "text", text: r.text! };
  return { ...base, kind: "color", color: r.color! };
}

/** The only way screens read or change what is saved. */
export function createStore(db: Db, { now, newId }: Tools) {
  const listeners = new Set<() => void>();
  let version = 0;
  const changed = () => {
    version += 1;
    listeners.forEach((tell) => tell());
  };

  const boards = (): Board[] =>
    db.all<BoardRow>("SELECT * FROM boards ORDER BY position, id").map((r) => ({ id: r.id, title: r.title, position: r.position, createdAt: r.created_at, updatedAt: r.updated_at }));

  const mustExist = (id: string) => {
    if (db.all("SELECT 1 FROM boards WHERE id = ?", id).length === 0) throw new HuewakeError("This board no longer exists.");
  };

  function save(item: Item, time: number): void {
    const i = keepOnPage(item);
    if (i.kind === "color" && !COLOR.test(i.color)) throw new Error("A color must look like #1F7F86");
    db.run(
      `INSERT INTO items (id, board_id, kind, x, y, width, aspect, turn, layer, photo_id, text, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET x = excluded.x, y = excluded.y, width = excluded.width, aspect = excluded.aspect, turn = excluded.turn,
         layer = excluded.layer, photo_id = excluded.photo_id, text = excluded.text, color = excluded.color, updated_at = excluded.updated_at`,
      i.id, i.boardId, i.kind, i.x, i.y, i.width, i.aspect, i.turn, i.layer,
      i.kind === "photo" ? i.photoId : null, i.kind === "text" ? cleanText(i.text) : null, i.kind === "color" ? i.color : null, i.createdAt, time,
    );
  }

  return {
    newId,
    now,
    /** Goes up with every saved change. */
    version: () => version,
    /** Calls `tell` after every saved change. Returns a function that stops it. */
    subscribe(tell: () => void): () => void {
      listeners.add(tell);
      return () => void listeners.delete(tell);
    },

    ...createGoals(db, { now, newId }, changed),

    boards,

    createBoard(title: string): string {
      const id = newId();
      const time = now();
      db.run(
        "INSERT INTO boards (id, title, position, created_at, updated_at) VALUES (?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM boards), ?, ?)",
        id, cleanTitle(title), time, time,
      );
      changed();
      return id;
    },

    renameBoard(id: string, title: string): void {
      mustExist(id);
      db.run("UPDATE boards SET title = ?, updated_at = ? WHERE id = ?", cleanTitle(title), now(), id);
      changed();
    },

    /** Moves a board one place earlier (-1) or later (1) in the list. */
    moveBoard(id: string, by: -1 | 1): void {
      const list = boards();
      const from = list.findIndex((b) => b.id === id);
      const to = from + by;
      if (from < 0 || to < 0 || to >= list.length) return;
      list.splice(to, 0, ...list.splice(from, 1));
      const time = now();
      db.transaction(() => {
        for (const [position, b] of list.entries()) {
          if (b.position !== position) db.run("UPDATE boards SET position = ?, updated_at = ? WHERE id = ?", position, time, b.id);
        }
      });
      changed();
    },

    /** Deletes a board and everything on it. Its photos are cleared by `forgetUnused` later. */
    deleteBoard(id: string): void {
      db.transaction(() => {
        db.run("DELETE FROM goals WHERE item_id IN (SELECT id FROM items WHERE board_id = ?)", id);
        db.run("DELETE FROM boards WHERE id = ?", id);
      });
      changed();
    },

    item: (id: string): Item | undefined => db.all<ItemRow>("SELECT * FROM items WHERE id = ?", id).map(toItem)[0],

    items: (boardId: string): Item[] => db.all<ItemRow>("SELECT * FROM items WHERE board_id = ? ORDER BY layer, id", boardId).map(toItem),

    /** Saves one edit, all of it or none of it. */
    apply(boardId: string, change: Change): void {
      if ([...change.before, ...change.after].some((i) => i.boardId !== boardId)) throw new Error("An edit can only touch one board");
      mustExist(boardId);
      const time = now();
      const kept = new Set(change.after.map((i) => i.id));
      db.transaction(() => {
        for (const item of change.before) if (!kept.has(item.id)) db.run("DELETE FROM items WHERE id = ?", item.id);
        for (const item of change.after) save(item, time);
        db.run("UPDATE boards SET updated_at = ? WHERE id = ?", time, boardId);
      });
      changed();
    },

    photos: (boardId: string): Map<string, Photo> =>
      new Map(db.all<Photo>("SELECT DISTINCT p.id, p.file, p.width, p.height FROM photos p JOIN items i ON i.photo_id = p.id WHERE i.board_id = ?", boardId).map((p) => [p.id, p])),

    /** Records a photo whose file is already saved. */
    addPhoto(photo: Omit<Photo, "id">): Photo {
      const id = newId();
      const time = now();
      db.run("INSERT INTO photos (id, file, width, height, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)", id, photo.file, photo.width, photo.height, time, time);
      return { id, ...photo };
    },

    /**
     * Forgets photos that no item uses and goals whose item is gone, and returns the photo files that are still needed.
     * Call it only when the app starts: until then, undo may bring a deleted item back.
     */
    forgetUnused(): Set<string> {
      db.run("DELETE FROM goals WHERE item_id NOT IN (SELECT id FROM items)");
      db.run("DELETE FROM photos WHERE id NOT IN (SELECT photo_id FROM items WHERE photo_id IS NOT NULL)");
      return new Set(db.all<{ file: string }>("SELECT file FROM photos").map((p) => p.file));
    },
  };
}

export type Store = ReturnType<typeof createStore>;
