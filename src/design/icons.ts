/** Where each icon is in the Lucide font. A test compares these with the installed version. */
export const icons = {
  "arrow-down": 57410, "arrow-left": 57416, "arrow-right": 57417, "arrow-up": 57418, "bring-to-front": 58607, camera: 57444, check: 57452, "chevron-left": 57454, "chevron-right": 57455, target: 57728, calendar: 57443,
  "circle-alert": 57463, "ellipsis-vertical": 57527, image: 57590, "image-off": 57792, images: 58820, "list-tree": 58376, maximize: 57618, minus: 57628, move: 57633, palette: 57821,
  pencil: 57849, plus: 57661, "rotate-ccw": 57672, "rotate-cw": 57673, "send-to-back": 58611, "trash-2": 57742, type: 57752, "undo-2": 58017, x: 57778, "zoom-in": 57782,
} as const;
export type IconName = keyof typeof icons;
