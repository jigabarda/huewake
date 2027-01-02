import { Text } from "react-native";
import { type IconName, icons } from "@/design/icons";

/** A line icon. The control around it carries the name for screen readers. */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Text accessible={false} importantForAccessibility="no" aria-hidden allowFontScaling={false}
      style={{ fontFamily: "Lucide", fontSize: size, lineHeight: size, width: size, height: size, color, includeFontPadding: false }}>
      {String.fromCodePoint(icons[name])}
    </Text>
  );
}
