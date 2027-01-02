import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/design/theme";
import { radius, space, type } from "@/design/tokens";
import { IconButton } from "./button";
import { Icon } from "./icon";

/** A short line above the tools: work going on, or a problem that stays until it is closed. */
export function Notice({ text, onClose }: { text: string; onClose?: () => void }) {
  const c = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: c.surface }]}>
      {onClose ? <Icon name="circle-alert" color={c.notice} /> : <ActivityIndicator color={c.text} />}
      <Text style={[type.label, styles.text, { color: onClose ? c.notice : c.text }]}>{text}</Text>
      {onClose && <IconButton icon="x" label="Close this message" onPress={onClose} />}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { minHeight: 56, marginHorizontal: space.l, marginBottom: space.s, paddingHorizontal: space.m, borderRadius: radius.control, flexDirection: "row", alignItems: "center", gap: space.m },
  text: { flex: 1, paddingVertical: space.s },
});
