import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { IconButton } from "@/components/button";
import { useAttempt } from "@/components/explain";
import { Field } from "@/components/field";
import { Sheet, SheetActions, SheetRow } from "@/components/sheet";
import { type GoalWords, MAX_GOAL_TITLE, MAX_REASON } from "@/data/goals";
import { useTheme } from "@/design/theme";
import { radius, space, touch, type } from "@/design/tokens";
import { monthNames, monthWords } from "./progress";

/** Asks for a goal's name, its reason, and the month it is planned for. Only the name is needed. */
export function GoalSheet({ title, action, start, onSave, onClose }: { title: string; action: string; start: GoalWords; onSave: (words: GoalWords) => void; onClose: () => void }) {
  const [name, setName] = useState(start.title);
  const [reason, setReason] = useState(start.reason);
  const [target, setTarget] = useState(start.target);
  const [choosing, setChoosing] = useState(false);
  const { problem, setProblem, attempt } = useAttempt();
  useEffect(() => Keyboard.dismiss, []);
  return (
    <Sheet title={title} onClose={onClose}>
      <Field autoFocus={start.title === ""} label="What do you want?" value={name} limit={MAX_GOAL_TITLE} problem={problem} onChange={(next) => { setName(next); setProblem(null); }} />
      <Field label="Why does it matter to you? (optional)" value={reason} limit={MAX_REASON} lines={2} onChange={setReason} />
      <SheetRow icon="calendar" label={target ? `Planned for ${monthWords(target)}` : "Plan a month (optional)"} onPress={() => { Keyboard.dismiss(); setChoosing(!choosing); }} />
      {choosing && <Months target={target} onPick={(next) => { setTarget(next); setChoosing(false); }} />}
      <SheetActions action={action} onCancel={onClose} onAction={() => void attempt(() => onSave({ title: name, reason, target }))} />
    </Sheet>
  );
}

function Months({ target, onPick }: { target: string | null; onPick: (target: string | null) => void }) {
  const c = useTheme();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(target ? Number(target.slice(0, 4)) : thisYear);
  return (
    <View>
      <View style={styles.year}>
        <IconButton icon="chevron-left" label="Year before" disabled={year <= thisYear} onPress={() => setYear(year - 1)} />
        <Text accessibilityLiveRegion="polite" style={[type.heading, { color: c.text }]}>{year}</Text>
        <IconButton icon="chevron-right" label="Year after" disabled={year >= thisYear + 30} onPress={() => setYear(year + 1)} />
      </View>
      <View style={styles.months}>
        {monthNames.map((name, at) => {
          const value = `${year}-${String(at + 1).padStart(2, "0")}`;
          const chosen = value === target;
          return (
            <Pressable key={name} accessibilityRole="button" accessibilityLabel={`${name} ${year}`} accessibilityState={{ selected: chosen }} onPress={() => onPick(value)}
              style={({ pressed }) => [styles.month, { opacity: pressed ? 0.6 : 1 }, chosen && { backgroundColor: c.action }]}>
              <Text style={[type.label, { color: chosen ? c.onAction : c.text }]}>{name.slice(0, 3)}</Text>
            </Pressable>
          );
        })}
      </View>
      {target && <SheetRow icon="x" label="No month" onPress={() => onPick(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  year: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: space.xs },
  months: { flexDirection: "row", flexWrap: "wrap" },
  month: { width: "25%", minHeight: touch, alignItems: "center", justifyContent: "center", borderRadius: radius.control },
});
