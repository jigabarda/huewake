import { type ReactNode, useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HuewakeError } from "@/data/db";
import type { IconName } from "@/design/icons";
import { useTheme } from "@/design/theme";
import { radius, space, touch, type } from "@/design/tokens";
import { Button } from "./button";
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
  const c = useTheme();
  const [text, setText] = useState(start);
  const [problem, setProblem] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  useEffect(() => Keyboard.dismiss, []);
  const save = () => {
    try {
      onSave(text);
    } catch (error) {
      setProblem(error instanceof HuewakeError ? error.message : "This could not be saved. Your phone may be out of space. Free some up, then try again.");
    }
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <Text style={[type.label, { color: c.textMuted }]}>{label}</Text>
      <TextInput
        autoFocus accessibilityLabel={label} value={text} onChangeText={(next) => { setText(next); setProblem(null); }} maxLength={limit}
        multiline={lines > 1} numberOfLines={lines} submitBehavior={lines > 1 ? "newline" : "submit"} returnKeyType={lines > 1 ? "default" : "done"} onSubmitEditing={lines > 1 ? undefined : save}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} selectionColor={c.textMuted}
        style={[type.body, styles.field, { color: c.text, borderColor: problem ? c.notice : focused ? c.focus : c.control, borderWidth: focused || problem ? 2.5 : 1.5, minHeight: lines > 1 ? lines * 23 + 26 : touch }]}
      />
      {problem && <Text accessibilityRole="alert" style={[type.label, { color: c.notice }]}>{problem}</Text>}
      <View style={styles.actions}>
        <Button kind="plain" label="Cancel" onPress={onClose} />
        <Button label={action} onPress={save} />
      </View>
    </Sheet>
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
  field: { borderRadius: radius.control, paddingHorizontal: space.m, paddingVertical: space.m, textAlignVertical: "top" },
  actions: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: space.xs, paddingTop: space.s },
});
