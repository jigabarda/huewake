import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTheme } from "@/design/theme";
import { radius, space, touch, type } from "@/design/tokens";

type Props = {
  label: string; value: string; onChange: (text: string) => void; limit: number; lines?: number; problem?: string | null; autoFocus?: boolean; onSubmit?: () => void;
  /** Keeps the keyboard open, for adding several things in a row. */
  stayOpen?: boolean;
};

/** A labelled text field, with its problem in words below it. */
export function Field({ label, value, onChange, limit, lines = 1, problem, autoFocus, onSubmit, stayOpen = false }: Props) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  const many = lines > 1;
  return (
    <View style={styles.field}>
      <Text style={[type.label, { color: c.textMuted }]}>{label}</Text>
      <TextInput
        autoFocus={autoFocus} accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={limit}
        multiline={many} numberOfLines={lines} submitBehavior={many ? "newline" : stayOpen ? "submit" : "blurAndSubmit"} returnKeyType={many ? "default" : "done"} onSubmitEditing={many ? undefined : onSubmit}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} selectionColor={c.textMuted}
        style={[type.body, styles.input, {
          color: c.text, backgroundColor: c.surface, borderColor: problem ? c.notice : focused ? c.focus : c.control, borderWidth: focused || problem ? 2.5 : 1.5, minHeight: many ? lines * 23 + 26 : touch,
        }]}
      />
      {problem && <Text accessibilityRole="alert" style={[type.label, { color: c.notice }]}>{problem}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s },
  input: { borderRadius: radius.control, paddingHorizontal: space.m, paddingVertical: space.m, textAlignVertical: "top" },
});
