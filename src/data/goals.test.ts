import assert from "node:assert/strict";
import { test } from "node:test";
import { monthWords, progress, progressWords } from "../goals/progress.ts";
import { HuewakeError } from "./db.ts";
import { migrate, VERSIONS } from "./migrations.ts";
import { testDb, testStore, textItem } from "./test-store.ts";

const words = { title: "Learn to swim", reason: "To see a reef", target: "2027-03" };

function withGoal() {
  const { db, store } = testStore();
  const board = store.createBoard("2027");
  const item = textItem(board, "swim");
  store.apply(board, { before: [], after: [item] });
  const goal = store.makeGoal("swim", words);
  return { db, store, board, item, goal, now: () => store.goal("swim")! };
}

test("progress follows the steps, and goes back when one is unticked", () => {
  const { store, goal, now } = withGoal();
  assert.deepEqual([progress(now()), progressWords(now())], [0, "Not started"]);
  const ids = ["Buy goggles", "Book lessons", "Swim one lap"].map((text) => store.addStep(goal, text));
  assert.equal(progress(now()), 0);
  store.setStepDone(ids[0]!, true);
  assert.equal(progressWords(now()), "1 of 3 steps done");
  ids.forEach((id) => store.setStepDone(id, true));
  assert.deepEqual([progress(now()), progressWords(now())], [1, "Done"]);
  store.setStepDone(ids[2]!, false);
  assert.ok(Math.abs(progress(now()) - 2 / 3) < 1e-9);
});

test("a goal without steps is done or not done, and steps take over once added", () => {
  const { store, goal, now } = withGoal();
  store.setGoalDone(goal, true);
  assert.equal(progress(now()), 1);
  store.setGoalDone(goal, false);
  assert.equal(progress(now()), 0);
  store.setGoalDone(goal, true);
  const step = store.addStep(goal, "Buy goggles");
  assert.equal(progress(now()), 0);
  store.deleteStep(step);
  assert.equal(progress(now()), 0);
});

test("a goal is celebrated only once", () => {
  const { store, goal, now } = withGoal();
  store.setGoalDone(goal, true);
  assert.equal(now().celebratedAt, null);
  assert.equal(store.celebrate(goal), true);
  store.setGoalDone(goal, false);
  store.setGoalDone(goal, true);
  assert.equal(store.celebrate(goal), false);
  assert.notEqual(now().celebratedAt, null);
});

test("steps keep their order, and a deleted one goes back where it was", () => {
  const { store, goal, now } = withGoal();
  const [a, b, c] = ["a", "b", "c"].map((text) => store.addStep(goal, text)) as [string, string, string];
  const order = () => now().steps.map((s) => s.text).join("");
  store.moveStep(goal, c, -1);
  assert.equal(order(), "acb");
  store.moveStep(goal, a, -1);
  store.moveStep(goal, b, 1);
  assert.equal(order(), "acb");
  store.setStepDone(c, true);
  const gone = now().steps[1]!;
  store.deleteStep(c);
  assert.equal(order(), "ab");
  store.restoreStep(gone);
  assert.equal(order(), "acb");
  assert.notEqual(now().steps[1]!.doneAt, null);
});

test("undoing the deletion of a picture brings back its goal and steps", () => {
  const { store, board, item, goal } = withGoal();
  store.addStep(goal, "Buy goggles");
  store.apply(board, { before: [item], after: [] });
  assert.equal(store.goal("swim"), undefined);
  assert.equal(store.goals(board).size, 0);
  store.apply(board, { before: [], after: [item] });
  assert.equal(store.goals(board).get("swim")?.steps.length, 1);
});

test("goals of deleted pictures and boards are not kept for good", () => {
  const { db, store, board, item, goal } = withGoal();
  const count = () => db.all<{ n: number }>("SELECT (SELECT COUNT(*) FROM goals) + (SELECT COUNT(*) FROM steps) AS n")[0]!.n;
  store.addStep(goal, "Buy goggles");
  store.forgetUnused();
  assert.equal(count(), 2);
  store.apply(board, { before: [item], after: [] });
  store.forgetUnused();
  assert.equal(count(), 0);

  const other = withGoal();
  other.store.addStep(other.goal, "Buy goggles");
  other.store.deleteBoard(other.board);
  assert.deepEqual(other.db.all("SELECT id FROM goals UNION SELECT id FROM steps"), []);
});

test("removing a goal keeps its picture", () => {
  const { store, board, goal } = withGoal();
  store.addStep(goal, "Buy goggles");
  store.removeGoal(goal);
  assert.equal(store.goal("swim"), undefined);
  assert.equal(store.items(board).length, 1);
  assert.throws(() => store.addStep(goal, "Too late"), HuewakeError);
});

test("goals and steps need words, and a picture has one goal at most", () => {
  const { store, goal } = withGoal();
  assert.throws(() => store.editGoal(goal, { ...words, title: "  " }), HuewakeError);
  assert.throws(() => store.editGoal(goal, { ...words, reason: "x".repeat(281) }), HuewakeError);
  assert.throws(() => store.editGoal(goal, { ...words, target: "2027-13" }));
  assert.throws(() => store.addStep(goal, " "), HuewakeError);
  assert.throws(() => store.makeGoal("swim", words));
  assert.throws(() => store.makeGoal("missing", words), HuewakeError);
  store.editGoal(goal, { title: "Swim", reason: "", target: null });
  assert.deepEqual([store.goal("swim")!.title, store.goal("swim")!.target], ["Swim", null]);
});

test("boards from the first version keep everything when goals are added", () => {
  const db = testDb();
  migrate(db, VERSIONS.slice(0, 1));
  db.run("INSERT INTO boards VALUES ('b', 'Old board', 0, 1, 1)");
  db.run("INSERT INTO items VALUES ('i', 'b', 'text', 0.5, 0.5, 0.3, 1, 0, 0, NULL, 'Hello', NULL, 1, 1)");
  const { store } = testStore(db);
  assert.equal(store.items("b").length, 1);
  store.makeGoal("i", words);
  assert.equal(store.goals("b").size, 1);
});

test("a planned month is written out", () => assert.equal(monthWords("2027-03"), "March 2027"));
