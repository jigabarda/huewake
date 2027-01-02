import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { IconButton } from "@/components/button";
import { Icon } from "@/components/icon";
import type { Step } from "@/data/goals";
import { useTheme } from "@/design/theme";
import { radius, space, touch, type } from "@/design/tokens";

/** A step to tick off. The whole line is the checkbox. */
export function StepRow({ step, onToggle, onMore }: { step: Step; onToggle: () => void; onMore: () => void }) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  const done = step.doneAt !== null;
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={step.text} accessibilityState={{ checked: done }} onPress={onToggle} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={({ pressed }) => [styles.press, { borderColor: focused ? c.focus : "transparent", opacity: pressed ? 0.6 : 1 }]}>
        <View style={[styles.box, done ? { backgroundColor: c.mark, borderColor: c.mark } : { borderColor: c.control }]}>{done && <Icon name="check" size={18} color={c.onMark} />}</View>
        <Text style={[type.body, styles.text, { color: done ? c.textMuted : c.text }]}>{step.text}</Text>
      </Pressable>
      <IconButton icon="ellipsis-vertical" label={`More for ${step.text}`} onPress={onMore} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginHorizontal: -space.s },
  press: { flex: 1, minHeight: touch, flexDirection: "row", alignItems: "center", gap: space.m, paddingHorizontal: space.s, paddingVertical: space.s, borderWidth: 3, borderRadius: radius.control },
  box: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
});
