import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/design/theme";
import { radius, space, type } from "@/design/tokens";
import { Button, IconButton } from "./button";
import { Icon } from "./icon";

/** A short line near the bottom: work going on, a problem, or something just done that can be undone. Problems stay until closed. */
export function Notice({ text, kind, onClose, onUndo }: { text: string; kind: "working" | "problem" | "done"; onClose?: () => void; onUndo?: () => void }) {
  const c = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: c.surface }]}>
      {kind === "problem" && <Icon name="circle-alert" color={c.notice} />}
      {kind === "working" && <ActivityIndicator color={c.text} />}
      <Text style={[type.label, styles.text, { color: kind === "problem" ? c.notice : c.text }]}>{text}</Text>
      {onUndo && <Button kind="plain" icon="undo-2" label="Undo" onPress={onUndo} />}
      {onClose && <IconButton icon="x" label="Close this message" onPress={onClose} />}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { minHeight: 56, marginHorizontal: space.l, marginBottom: space.s, paddingHorizontal: space.m, borderRadius: radius.control, flexDirection: "row", alignItems: "center", gap: space.m },
  text: { flex: 1, paddingVertical: space.s },
});
