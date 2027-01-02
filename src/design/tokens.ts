// The values agreed in DESIGN.md. Use the role, never a raw value.
const light = {
  background: "#D2D2CF", table: "#C4C4C1", surface: "#F7F7F5", text: "#1B1B1A", textMuted: "#4A4A48", divider: "#A9A9A6",
  control: "#5F5F5C", action: "#1B1B1A", onAction: "#F7F7F5", focus: "#1B1B1A", notice: "#6B4300", mark: "#961A16", onMark: "#FFFFFF", print: "#FCFCFA",
};
const dark: Palette = {
  background: "#222221", table: "#2C2C2B", surface: "#333332", text: "#F2F2F0", textMuted: "#B9B9B5", divider: "#4A4A48",
  control: "#9A9A96", action: "#F2F2F0", onAction: "#333332", focus: "#F2F2F0", notice: "#F2C879", mark: "#FF8A7F", onMark: "#2A0806", print: "#F4F4F1",
};
export type Palette = typeof light;
export const palettes = { light, dark };

/** Paper is white in both themes, so what is on it does not change. */
export const onPrint = "#1B1B1A";
export const onPrintMuted = "#4A4A48";
export const markOnPrint = light.mark;

export const cardColors = [
  { name: "Teal", value: "#1F7F86" }, { name: "Gold", value: "#E3A62F" }, { name: "Clay", value: "#C8553D" }, { name: "Moss", value: "#5B7F4A" },
  { name: "Blue", value: "#3F5F8C" }, { name: "Rose", value: "#D9A3A0" }, { name: "Sand", value: "#E9E4D8" }, { name: "Ink", value: "#2B2B2A" },
] as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { print: 2, control: 10, sheet: 16 } as const;
export const touch = 48;

export const font = { regular: "InstrumentSans_400Regular", medium: "InstrumentSans_500Medium", semibold: "InstrumentSans_600SemiBold", bold: "InstrumentSans_700Bold" } as const;
export const type = {
  goal: { fontFamily: font.bold, fontSize: 28, lineHeight: 32 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 28 },
  heading: { fontFamily: font.bold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  detail: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
} as const;

export const motion = {
  pickUp: { stiffness: 260, damping: 22 },
  press: { duration: 120 },
  develop: { duration: 600 },
  /** Replaces movement when the phone asks for less of it. */
  fade: { duration: 150 },
  celebrate: { duration: 1600 },
  /** One loop of the drift. The glow rises and falls twice in it. */
  drift: { duration: 12000 },
} as const;
