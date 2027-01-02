import { type Db, HuewakeError } from "./db.ts";

// Add new versions at the end. Never edit one that has been released.
export const VERSIONS: readonly string[] = [
  `
  CREATE TABLE boards (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (title <> ''),
    position INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE photos (
    id TEXT PRIMARY KEY,
    file TEXT NOT NULL UNIQUE CHECK (file <> '' AND file NOT LIKE '%/%' AND file NOT LIKE '%\\%'),
    width INTEGER NOT NULL CHECK (width > 0),
    height INTEGER NOT NULL CHECK (height > 0),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE items (
    id TEXT PRIMARY KEY,
    board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('photo', 'text', 'color')),
    x REAL NOT NULL,
    y REAL NOT NULL,
    width REAL NOT NULL CHECK (width > 0),
    aspect REAL NOT NULL CHECK (aspect > 0),
    turn REAL NOT NULL,
    layer INTEGER NOT NULL,
    photo_id TEXT REFERENCES photos(id),
    text TEXT,
    color TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    CHECK ((kind = 'photo') = (photo_id IS NOT NULL)),
    CHECK ((kind = 'text') = (text IS NOT NULL)),
    CHECK ((kind = 'color') = (color IS NOT NULL))
  ) STRICT;
  CREATE INDEX items_board ON items(board_id, layer);
  CREATE INDEX items_photo ON items(photo_id);
  `,
  // A goal may outlive its item for a while, so undo can bring both back. That is why item_id is not a foreign key.
  `
  CREATE TABLE goals (
    id TEXT PRIMARY KEY,
    item_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL CHECK (title <> ''),
    reason TEXT NOT NULL,
    target TEXT CHECK (target GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]'),
    done_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE steps (
    id TEXT PRIMARY KEY,
    goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    text TEXT NOT NULL CHECK (text <> ''),
    position INTEGER NOT NULL,
    done_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX steps_goal ON steps(goal_id, position);
  `,
  // A goal is celebrated once, even when a step is unticked and ticked again.
  `ALTER TABLE goals ADD COLUMN celebrated_at INTEGER;`,
];

/** Brings the database up to date. Each version is saved whole or not at all. */
export function migrate(db: Db, versions: readonly string[] = VERSIONS): void {
  db.exec("PRAGMA foreign_keys = ON");
  const current = db.all<{ user_version: number }>("PRAGMA user_version")[0]?.user_version ?? 0;
  if (current > versions.length) {
    throw new HuewakeError("These boards were saved by a newer version of Huewake. Update the app to open them.");
  }
  for (const [i, sql] of versions.entries()) {
    if (i < current) continue;
    db.transaction(() => {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${i + 1}`);
    });
  }
}
