import { type ReactNode, useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@/design/icons";
import { useTheme } from "@/design/theme";
import { radius, space, type } from "@/design/tokens";
import { Button } from "./button";
import { useAttempt } from "./explain";
import { Field } from "./field";
import { Icon } from "./icon";

/** A panel that comes up from the bottom. Back, or a tap outside, closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable style={styles.shade} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View accessibilityViewIsModal style={[styles.panel, { backgroundColor: c.surface, paddingBottom: insets.bottom + space.l }]}>
          <Text accessibilityRole="header" style={[type.heading, styles.title, { color: c.text }]}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetRow({ label, detail, icon, onPress, disabled = false, left }: { label: string; detail?: string; icon?: IconName; onPress: () => void; disabled?: boolean; left?: ReactNode }) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={detail ? `${label}, ${detail}` : label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.row, { borderColor: focused ? c.focus : "transparent", opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}
    >
      {left ?? (icon && <Icon name={icon} color={c.text} />)}
      <View style={styles.words}>
        <Text numberOfLines={2} style={[type.body, { color: c.text }]}>{label}</Text>
        {detail && <Text style={[type.detail, { color: c.textMuted }]}>{detail}</Text>}
      </View>
    </Pressable>
  );
}

/** Asks for some words. `onSave` may throw a HuewakeError, which is shown under the field. */
export function TextSheet({ title, label, start = "", limit, lines = 1, action, onSave, onClose }: {
  title: string; label: string; start?: string; limit: number; lines?: number; action: string; onSave: (text: string) => void; onClose: () => void;
}) {
  const [text, setText] = useState(start);
  const { problem, setProblem, attempt } = useAttempt();
  useEffect(() => Keyboard.dismiss, []);
  const save = () => void attempt(() => onSave(text));
  return (
    <Sheet title={title} onClose={onClose}>
      <Field autoFocus label={label} value={text} limit={limit} lines={lines} problem={problem} onSubmit={save} stayOpen onChange={(next) => { setText(next); setProblem(null); }} />
      <SheetActions action={action} onAction={save} onCancel={onClose} />
    </Sheet>
  );
}

/** The two buttons at the end of a form. */
export function SheetActions({ action, onAction, onCancel, cancel = "Cancel", icon }: { action: string; onAction: () => void; onCancel: () => void; cancel?: string; icon?: IconName }) {
  return (
    <View style={styles.actions}>
      <Button kind="plain" label={cancel} onPress={onCancel} />
      <Button label={action} icon={icon} onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.45)" },
  panel: { maxHeight: "85%", borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: space.xl },
  title: { paddingHorizontal: space.xl, paddingBottom: space.m },
  content: { paddingHorizontal: space.xl, gap: space.s },
  row: { minHeight: 56, marginHorizontal: -space.s, paddingHorizontal: space.s, flexDirection: "row", alignItems: "center", gap: space.l, borderWidth: 3, borderRadius: radius.control },
  words: { flex: 1 },
  actions: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: space.xs, paddingTop: space.s },
});
