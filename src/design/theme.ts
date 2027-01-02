import { useColorScheme } from "react-native";
import { type Palette, palettes } from "./tokens";

export const useIsDark = (): boolean => useColorScheme() === "dark";
export const useTheme = (): Palette => (useIsDark() ? palettes.dark : palettes.light);
