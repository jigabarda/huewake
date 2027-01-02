import { HuewakeError } from "./db.ts";

type Base = {
  id: string;
  boardId: string;
  /** Center, as a fraction of the page's width and height. */
  x: number;
  y: number;
  /** As a fraction of the page's width, so a board looks the same on any phone. */
  width: number;
  /** Height divided by width. */
  aspect: number;
  /** Radians. */
  turn: number;
  /** Higher is nearer the front. */
  layer: number;
  createdAt: number;
  updatedAt: number;
};

export type PhotoItem = Base & { kind: "photo"; photoId: string };
export type TextItem = Base & { kind: "text"; text: string };
export type ColorItem = Base & { kind: "color"; color: string };
export type Item = PhotoItem | TextItem | ColorItem;

/** One edit. `before` and `after` hold every item it touches, so undoing swaps them. */
export type Change = { before: readonly Item[]; after: readonly Item[] };

export const MIN_WIDTH = 0.1;
export const MAX_WIDTH = 1.5;
export const MAX_TEXT = 280;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Keeps an item reachable: its center stays on the page, and it is never too small to touch. */
export function keepOnPage<T extends Item>(item: T): T {
  if (![item.x, item.y, item.width, item.turn].every(Number.isFinite)) throw new Error("An item has an impossible position");
  const full = Math.PI * 2;
  const turn = ((item.turn % full) + full) % full;
  return {
    ...item,
    x: clamp(item.x, 0, 1),
    y: clamp(item.y, 0, 1),
    width: clamp(item.width, MIN_WIDTH, MAX_WIDTH),
    turn: turn > Math.PI ? turn - full : turn,
  };
}

export function cleanText(text: string): string {
  const clean = text.trim();
  if (clean === "") throw new HuewakeError("Write something first.");
  if (clean.length > MAX_TEXT) throw new HuewakeError(`Keep the text under ${MAX_TEXT} characters.`);
  return clean;
}

export type LayerMove = "front" | "forward" | "backward" | "back";

/** The change that moves one item through the stack, or null when it is already there. */
export function moveLayer(items: readonly Item[], id: string, move: LayerMove): Change | null {
  const stack = [...items].sort((a, b) => a.layer - b.layer || (a.id < b.id ? -1 : 1));
  const from = stack.findIndex((i) => i.id === id);
  if (from < 0) return null;
  const last = stack.length - 1;
  const to = move === "front" ? last : move === "back" ? 0 : clamp(from + (move === "forward" ? 1 : -1), 0, last);
  if (to === from) return null;
  const order = [...stack];
  order.splice(to, 0, ...order.splice(from, 1));
  const before: Item[] = [];
  const after: Item[] = [];
  for (const [layer, item] of order.entries()) {
    if (item.layer === layer) continue;
    before.push(item);
    after.push({ ...item, layer });
  }
  return { before, after };
}
