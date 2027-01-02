import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import type { IconName } from "@/design/icons";
import { useTheme } from "@/design/theme";
import { radius, space, touch, type } from "@/design/tokens";
import { Icon } from "./icon";

type Props = { label: string; onPress: () => void; icon?: IconName; disabled?: boolean; hint?: string };

/** `main` for the one action a screen is about, `plain` for the rest. */
export function Button({ label, onPress, icon, kind = "main", busy = false, disabled = false, hint }: Props & { kind?: "main" | "plain"; busy?: boolean }) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  const ink = kind === "main" ? c.onAction : c.text;
  const off = disabled || busy;
  return (
    <View style={[styles.ring, { borderColor: focused ? c.focus : "transparent" }]}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled: off, busy }}
        disabled={off} onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={({ pressed }) => [styles.button, kind === "main" ? { backgroundColor: c.action } : { borderWidth: 1.5, borderColor: c.control }, { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}
      >
        {busy ? <ActivityIndicator color={ink} /> : icon ? <Icon name={icon} size={20} color={ink} /> : null}
        <Text style={[type.label, { color: ink }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

/** An icon with its name below it, or the icon alone when the name is for screen readers only. */
export function IconButton({ label, icon, onPress, showLabel = false, selected, disabled = false, hint }: Props & { icon: IconName; showLabel?: boolean; selected?: boolean }) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled, selected }}
      disabled={disabled} onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.icon, showLabel && styles.tool, { borderColor: focused ? c.focus : "transparent", opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }, selected && { backgroundColor: c.surface }]}
    >
      <Icon name={icon} color={c.text} />
      {showLabel && <Text numberOfLines={1} maxFontSizeMultiplier={1.3} adjustsFontSizeToFit minimumFontScale={0.7} style={[type.detail, { color: c.text }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 3, borderRadius: radius.control + 5, padding: 2 },
  button: { minHeight: touch, borderRadius: radius.control, paddingHorizontal: space.l, paddingVertical: space.s, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.s },
  icon: { minWidth: touch, minHeight: touch, borderRadius: radius.control, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  tool: { flex: 1, minHeight: 60, gap: 2 },
});
