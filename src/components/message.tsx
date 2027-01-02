import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/design/theme";
import { space, type } from "@/design/tokens";
import { Button } from "./button";
import { Icon } from "./icon";

/** Fills a screen that has nothing to show yet, or cannot show it. */
export function Message({ title, body, action, onAction, problem = false }: { title: string; body: string; action?: string; onAction?: () => void; problem?: boolean }) {
  const c = useTheme();
  return (
    <View style={styles.message}>
      {problem && <Icon name="circle-alert" size={32} color={c.notice} />}
      <Text accessibilityRole="header" style={[type.heading, styles.center, { color: c.text }]}>{title}</Text>
      <Text style={[type.body, styles.center, { color: c.textMuted }]}>{body}</Text>
      {action && onAction && <View style={styles.action}><Button label={action} onPress={onAction} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: space.xxl, gap: space.s },
  center: { textAlign: "center", maxWidth: 320 },
  action: { paddingTop: space.m },
});
