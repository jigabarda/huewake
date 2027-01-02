// How a goal looks at each point, as agreed in DESIGN.md.

// Color rises slowly at first and faster near the end, so each step looks different from the one before.
const COLOR = [[0, 0], [0.25, 0.15], [0.5, 0.4], [0.75, 0.7], [1, 1]] as const;

/** How much of its color a goal's picture has, from 0 to 1. */
export function colorAt(progress: number): number {
  for (const [i, [to, high]] of COLOR.entries()) {
    if (progress > to) continue;
    const [from, low] = COLOR[i - 1] ?? [0, 0];
    return to === from ? high : low + ((high - low) * (progress - from)) / (to - from);
  }
  return 1;
}

/** How strong the shadow under a print is: flat, lifted from halfway, and high when done. Darker than this would turn the glow brown. */
export const depthAt = (progress: number): number => (progress >= 1 ? 0.6 : progress >= 0.5 ? 0.5 : 0);

/** From halfway on, the picture moves a little. */
export const movesAt = (progress: number): boolean => progress >= 0.5;

/** A starting point between 0 and 1 for each item, so they do not all move together. */
export function offsetOf(id: string): number {
  let sum = 0;
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 997;
  return sum / 997;
}

const FLAT = 0.62;
const BRIGHT = 0.29;
/** Turns a color into the gray of a goal that has not started: flat, and slightly bright. One row of a color matrix. */
export const GRAY_ROW = [FLAT * 0.2126, FLAT * 0.7152, FLAT * 0.0722, 0, BRIGHT] as const;

/** The same gray for a plain color such as "#1F7F86". */
export function grayOf(color: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255) as [number, number, number];
  const level = Math.round(Math.min(1, GRAY_ROW[0] * r + GRAY_ROW[1] * g + GRAY_ROW[2] * b + GRAY_ROW[4]) * 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${level}${level}${level}`;
}

/** How strong the words of a text card are before the first step. They stay readable. */
export const TEXT_START = 0.68;
