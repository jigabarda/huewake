import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { HuewakeError } from "./db.ts";
import { History } from "./history.ts";
import { type Item, moveLayer } from "./items.ts";
import { migrate } from "./migrations.ts";
import { testDb, testStore, textItem } from "./test-store.ts";

const titles = (store: ReturnType<typeof testStore>["store"]) => store.boards().map((b) => b.title);

test("boards keep their order, and a new one goes last", () => {
  const { store } = testStore();
  const a = store.createBoard("2027");
  store.createBoard("  Career   plans ");
  const c = store.createBoard("Home");
  assert.deepEqual(titles(store), ["2027", "Career plans", "Home"]);
  store.moveBoard(c, -1);
  assert.deepEqual(titles(store), ["2027", "Home", "Career plans"]);
  store.moveBoard(a, -1);
  assert.deepEqual(titles(store), ["2027", "Home", "Career plans"]);
  store.deleteBoard(c);
  store.createBoard("Travel");
  assert.deepEqual(titles(store), ["2027", "Career plans", "Travel"]);
});

test("a board needs a name of a sensible length", () => {
  const { store } = testStore();
  assert.throws(() => store.createBoard("   "), HuewakeError);
  assert.throws(() => store.createBoard("x".repeat(61)), HuewakeError);
  const id = store.createBoard("2027");
  assert.throws(() => store.renameBoard(id, ""), HuewakeError);
  assert.throws(() => store.renameBoard("missing", "New"), HuewakeError);
  assert.deepEqual(titles(store), ["2027"]);
});

test("names and text are saved as typed, never run as database commands", () => {
  const { store } = testStore();
  const nasty = "'); DROP TABLE boards; --";
  const id = store.createBoard(nasty);
  store.apply(id, { before: [], after: [textItem(id, "t", { text: nasty })] });
  assert.deepEqual(titles(store), [nasty]);
  assert.equal((store.items(id)[0] as { text: string }).text, nasty);
});

test("deleting a board deletes its items and leaves other boards alone", () => {
  const { db, store } = testStore();
  const a = store.createBoard("A");
  const b = store.createBoard("B");
  store.apply(a, { before: [], after: [textItem(a, "a1")] });
  store.apply(b, { before: [], after: [textItem(b, "b1")] });
  store.deleteBoard(a);
  assert.deepEqual(db.all<{ id: string }>("SELECT id FROM items").map((i) => i.id), ["b1"]);
  assert.throws(() => store.apply(a, { before: [], after: [textItem(a, "a2")] }), HuewakeError);
});

test("an edit that fails part way saves nothing", () => {
  const { store } = testStore();
  const id = store.createBoard("2027");
  const first = textItem(id, "one");
  store.apply(id, { before: [], after: [first] });
  const broken = { ...textItem(id, "two"), text: " " } as Item;
  assert.throws(() => store.apply(id, { before: [first], after: [broken] }), HuewakeError);
  assert.deepEqual(store.items(id).map((i) => i.id), ["one"]);
});

test("an edit cannot touch another board", () => {
  const { store } = testStore();
  const a = store.createBoard("A");
  const b = store.createBoard("B");
  assert.throws(() => store.apply(a, { before: [], after: [textItem(b, "x")] }));
  assert.equal(store.items(b).length, 0);
});

test("items stay reachable however far they are dragged, shrunk, or turned", () => {
  const { store } = testStore();
  const id = store.createBoard("2027");
  store.apply(id, { before: [], after: [textItem(id, "t", { x: -4, y: 9, width: 0.001, turn: Math.PI * 5.5 })] });
  const [saved] = store.items(id);
  assert.deepEqual([saved!.x, saved!.y, saved!.width], [0, 1, 0.1]);
  assert.ok(Math.abs(saved!.turn - -Math.PI / 2) < 1e-9);
  assert.throws(() => store.apply(id, { before: [], after: [textItem(id, "t", { x: NaN })] }));
});

test("undo puts back a move, a deletion, and an addition, newest first", () => {
  const { store } = testStore();
  const id = store.createBoard("2027");
  const history = new History();
  const edit = (before: Item[], after: Item[]) => {
    store.apply(id, { before, after });
    history.add({ before, after });
  };
  const undo = () => {
    store.apply(id, history.peek()!);
    history.drop();
  };
  const start = textItem(id, "t");
  const moved = { ...start, x: 0.9 };
  edit([], [start]);
  edit([start], [moved]);
  edit([moved], []);
  assert.equal(store.items(id).length, 0);
  undo();
  assert.equal(store.items(id)[0]!.x, 0.9);
  assert.equal(store.items(id)[0]!.createdAt, 1);
  undo();
  assert.equal(store.items(id)[0]!.x, 0.5);
  undo();
  assert.equal(store.items(id).length, 0);
  assert.equal(history.canUndo, false);
  assert.equal(history.peek(), null);
});

test("an item moves through the layers, and stops at the ends", () => {
  const stack = ["a", "b", "c"].map((id, layer) => textItem("x", id, { layer }));
  const after = (id: string, move: Parameters<typeof moveLayer>[2]) => {
    const change = moveLayer(stack, id, move);
    const merged = stack.map((i) => change?.after.find((n) => n.id === i.id) ?? i);
    return merged.sort((p, q) => p.layer - q.layer).map((i) => i.id).join("");
  };
  assert.equal(after("a", "front"), "bca");
  assert.equal(after("a", "forward"), "bac");
  assert.equal(after("c", "back"), "cab");
  assert.equal(after("c", "backward"), "acb");
  assert.equal(moveLayer(stack, "c", "front"), null);
  assert.equal(moveLayer(stack, "missing", "front"), null);
  const tied = ["b", "a", "c"].map((id) => textItem("x", id, { layer: 0 }));
  assert.deepEqual(moveLayer(tied, "a", "front")!.after.map((i) => [i.id, i.layer]), [["c", 1], ["a", 2]]);
});

test("a photo is forgotten only when nothing uses it", () => {
  const { store } = testStore();
  const id = store.createBoard("2027");
  const used = store.addPhoto({ file: "used.jpg", width: 800, height: 600 });
  const spare = store.addPhoto({ file: "spare.jpg", width: 800, height: 600 });
  const { text: _text, ...base } = textItem(id, "p") as Extract<Item, { kind: "text" }>;
  const item: Item = { ...base, kind: "photo", photoId: used.id };
  store.apply(id, { before: [], after: [item] });
  assert.deepEqual([...store.photos(id).values()], [used]);
  assert.deepEqual([...store.forgetUnusedPhotos()], ["used.jpg"]);
  assert.throws(() => store.apply(id, { before: [], after: [{ ...item, id: "q", photoId: spare.id }] }));
  store.deleteBoard(id);
  assert.equal(store.forgetUnusedPhotos().size, 0);
});

test("a photo's file name cannot point outside the photo folder", () => {
  const { store } = testStore();
  for (const file of ["../secret.jpg", "a/b.jpg", "a\\b.jpg", ""]) {
    assert.throws(() => store.addPhoto({ file, width: 1, height: 1 }), file);
  }
});

test("screens are told about saved changes only", () => {
  const { store } = testStore();
  let told = 0;
  const stop = store.subscribe(() => told++);
  store.createBoard("2027");
  assert.equal(told, 1);
  assert.throws(() => store.createBoard(""));
  assert.equal(told, 1);
  stop();
  store.createBoard("2028");
  assert.equal(told, 1);
});

test("boards are still there after the app is closed and opened again", () => {
  const folder = mkdtempSync(join(tmpdir(), "huewake-"));
  try {
    const file = join(folder, "test.db");
    const first = testDb(file);
    const { store } = testStore(first);
    store.createBoard("2027");
    first.close();
    const second = testDb(file);
    assert.deepEqual(titles(testStore(second).store), ["2027"]);
    second.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("updating keeps old records, and a failed update changes nothing", () => {
  const db = testDb();
  const one = "CREATE TABLE a (id INTEGER PRIMARY KEY) STRICT; INSERT INTO a VALUES (7);";
  migrate(db, [one]);
  assert.throws(() => migrate(db, [one, "CREATE TABLE b (id INTEGER) STRICT; INSERT INTO nowhere VALUES (1);"]));
  assert.equal(db.all<{ user_version: number }>("PRAGMA user_version")[0]!.user_version, 1);
  assert.equal(db.all("SELECT name FROM sqlite_master WHERE name = 'b'").length, 0);
  migrate(db, [one, "ALTER TABLE a ADD COLUMN note TEXT;"]);
  assert.deepEqual(db.all("SELECT * FROM a")[0], { id: 7, note: null });
});

test("a database from a newer app is refused and left as it is", () => {
  const db = testDb();
  db.exec("PRAGMA user_version = 99");
  assert.throws(() => migrate(db), HuewakeError);
  assert.equal(db.all<{ user_version: number }>("PRAGMA user_version")[0]!.user_version, 99);
});
