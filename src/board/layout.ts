import type { Item } from "../data/items.ts";

/** A board is a page twice as tall as it is wide. */
export const PAGE_RATIO = 2;

/** The largest page that fits the space given. */
export function pageSize(width: number, height: number): { width: number; height: number } {
  const w = Math.max(0, Math.min(width, height / PAGE_RATIO));
  return { width: w, height: w * PAGE_RATIO };
}

/** White paper around the picture or text, as a fraction of the item's width. */
export const BORDER = 0.04;

/** The height of a photo's print, divided by its width, so the picture keeps its own shape. */
export function printAspect(photo: { width: number; height: number }): number {
  return (photo.height / photo.width) * (1 - BORDER * 2) + BORDER * 2;
}

/** The strip under a goal's picture that says how far it is, as a fraction of the item's width. */
export const CAPTION = 0.12;
export const shownAspect = (item: Pick<Item, "aspect">, isGoal: boolean): number => item.aspect + (isGoal ? CAPTION : 0);

/** A starting width that gives tall and wide photos about the same area. */
export function startWidth(aspect: number): number {
  return Math.min(0.6, Math.max(0.24, 0.4 / Math.sqrt(aspect)));
}

export const TEXT_SIZE = 0.115; // Of the card's width
export const TEXT_LINE = 0.145;
const TEXT_PADDING = 0.1;
const LETTERS_PER_LINE = 13;

/** A text card's shape, from how many lines its words need. */
export function textAspect(text: string): number {
  let lines = 0;
  for (const paragraph of text.split("\n")) {
    let used = 0;
    lines += 1;
    for (const word of paragraph.split(/\s+/)) {
      if (used > 0 && used + 1 + word.length > LETTERS_PER_LINE) {
        lines += 1;
        used = 0;
      }
      used += (used > 0 ? 1 : 0) + word.length;
      while (used > LETTERS_PER_LINE) {
        lines += 1;
        used -= LETTERS_PER_LINE;
      }
    }
  }
  return Math.min(3, Math.max(0.5, lines * TEXT_LINE + TEXT_PADDING * 2));
}

// Places for new items, in order: the middle first, then around it.
const SPOTS = [[0.5, 0.45], [0.3, 0.25], [0.7, 0.25], [0.3, 0.7], [0.7, 0.7], [0.5, 0.15], [0.5, 0.85], [0.25, 0.48], [0.75, 0.48]] as const;

/** An open place for a new item: the spot farthest from everything already on the board. */
export function openSpot(items: readonly Pick<Item, "x" | "y">[]): { x: number; y: number } {
  let best = { x: SPOTS[0][0] as number, y: SPOTS[0][1] as number };
  let room = -1;
  for (const [x, y] of SPOTS) {
    const nearest = Math.min(9, ...items.map((i) => Math.hypot(i.x - x, (i.y - y) * PAGE_RATIO)));
    if (nearest > room + 1e-9) {
      room = nearest;
      best = { x, y };
    }
  }
  return best;
}

export const topLayer = (items: readonly Item[]): number => items.reduce((top, i) => Math.max(top, i.layer), -1) + 1;

/** What a screen reader calls an item. */
export function itemName(item: Item, items: readonly Item[], colorName: (value: string) => string): string {
  if (item.kind === "text") return `Text: ${item.text.replace(/\s+/g, " ")}`;
  if (item.kind === "color") return `${colorName(item.color)} card`;
  const photos = items.filter((i) => i.kind === "photo").sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  return `Photo ${photos.findIndex((i) => i.id === item.id) + 1}`;
}

/** Turns an item straight when it was let go almost straight, because two fingers are never exact. */
export function settleTurn(turn: number): number {
  "worklet";
  const full = Math.PI * 2;
  const straight = Math.round(turn / full) * full;
  return Math.abs(turn - straight) < 0.05 ? straight : turn;
}

/** The same direction as `turn`, reached from `from` by the shortest way round. */
export function nearestTurn(from: number, turn: number): number {
  "worklet";
  const full = Math.PI * 2;
  return turn + Math.round((from - turn) / full) * full;
}

export const MAX_ZOOM = 3;

/** How far an enlarged page may be moved from the middle, so that it always fills the space or stays centered. */
export function keepInView(offset: number, zoom: number, page: number, room: number): number {
  "worklet";
  const most = zoom <= 1 ? 0 : Math.max(0, (page * zoom - room) / 2);
  return Math.min(most, Math.max(-most, offset));
}
