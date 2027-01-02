import { NotificationFeedbackType, notificationAsync, selectionAsync } from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { type ComponentRef, useCallback, useRef, useState } from "react";
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlivePicture } from "@/alive/alive-picture";
import { Button, IconButton } from "@/components/button";
import { useAttempt } from "@/components/explain";
import { Field } from "@/components/field";
import { Message } from "@/components/message";
import { Notice } from "@/components/notice";
import { Sheet, SheetActions, SheetRow, TextSheet } from "@/components/sheet";
import { MAX_STEP, type Step } from "@/data/goals";
import { phoneStore } from "@/data/phone-store";
import { useStore } from "@/data/use-store";
import { useTheme } from "@/design/theme";
import { space, type } from "@/design/tokens";
import { GoalSheet } from "@/goals/goal-sheet";
import { monthWords, progress, progressWords } from "@/goals/progress";
import { StepRow } from "@/goals/step-row";

const HEADER = 56;
type Open = "edit" | "remove" | "step" | "step words" | null;

export default function GoalScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const c = useTheme();
  const store = phoneStore();
  const still = useReducedMotion();
  const window = useWindowDimensions();
  const found = useStore(useCallback((s) => {
    const goal = s.goal(itemId);
    const item = s.item(itemId);
    return goal && item ? { goal, item, photo: item.kind === "photo" ? s.photos(item.boardId).get(item.photoId) : undefined } : null;
  }, [itemId]));
  const [open, setOpen] = useState<Open>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [words, setWords] = useState("");
  const [party, setParty] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [deleted, setDeleted] = useState<Step | null>(null);
  const { problem, setProblem, attempt } = useAttempt();
  const adding = useAttempt();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const close = () => setOpen(null);

  if (!found) {
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: c.background }]}>
        <Message problem title="This goal is gone" body="It may have been removed." action="Go to your boards" onAction={() => router.dismissTo("/")} />
      </SafeAreaView>
    );
  }
  const { goal, item, photo } = found;
  const done = progress(goal) === 1;
  const at = goal.steps.findIndex((s) => s.id === stepId);
  const step = goal.steps[at];
  // As large as fits, leaving room for the first steps below it.
  const width = Math.min(window.width - space.xl * 2, (window.height * 0.42) / item.aspect, 420);

  /** After a step or the goal is ticked or unticked. The first time a goal is reached, it is celebrated. */
  const tell = () => {
    const now = store.goal(itemId);
    if (!now) return;
    let first = false;
    if (progress(now) === 1) attempt(() => { first = store.celebrate(now.id); });
    AccessibilityInfo.announceForAccessibility(first ? `You did it. ${now.title} is done.` : progressWords(now));
    setParty((n) => (first ? n + 1 : 0));
    if (!first) return void selectionAsync().catch(() => {});
    Keyboard.dismiss();
    scroll.current?.scrollTo({ y: 0, animated: !still });
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  };
  const addStep = () => {
    if (!adding.attempt(() => void store.addStep(goal.id, words))) return;
    setWords("");
    setDeleted(null);
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
  };

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: c.background }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <View style={[styles.header, scrolled && { backgroundColor: c.background }]}>
          <IconButton icon="chevron-left" label="Back to the board" onPress={() => router.back()} />
          <View style={styles.fill} />
          <IconButton icon="pencil" label="Edit goal" onPress={() => setOpen("edit")} />
          <IconButton icon="trash-2" label="Remove goal" onPress={() => setOpen("remove")} />
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} scrollEventThrottle={16} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > space.s)}>
          <View accessible accessibilityRole="image" accessibilityLabel={`Picture for ${goal.title}`} style={styles.picture}>
            <AlivePicture item={item} photo={photo} goal={goal} width={width} party={party} />
          </View>
          <View style={styles.words}>
            <Text accessibilityRole="header" style={[type.goal, { color: c.text }]}>{goal.title}</Text>
            {goal.reason !== "" && <Text style={[type.body, { color: c.text }]}>{goal.reason}</Text>}
            {goal.target && <Text style={[type.label, { color: c.textMuted }]}>Planned for {monthWords(goal.target)}</Text>}
          </View>

          <View style={styles.steps}>
            <Text accessibilityRole="header" style={[type.heading, { color: done ? c.mark : c.text }]}>{done && party > 0 ? "Done. You did it." : progressWords(goal)}</Text>
            {goal.steps.length === 0 && (
              <>
                <Text style={[type.body, { color: c.textMuted }]}>{done ? "You finished this one." : "Add small steps below, or mark the goal as done when you get there."}</Text>
                <View style={styles.start}>
                  <Button kind="plain" icon={done ? "undo-2" : "check"} label={done ? "Not done yet" : "Mark as done"} onPress={() => { if (attempt(() => store.setGoalDone(goal.id, !done))) tell(); }} />
                </View>
              </>
            )}
            {goal.steps.map((s) => (
              <StepRow key={s.id} step={s} onMore={() => { setStepId(s.id); setOpen("step"); }}
                onToggle={() => { if (attempt(() => store.setStepDone(s.id, s.doneAt === null))) tell(); }} />
            ))}
          </View>

          <View style={[styles.add, adding.problem !== null && styles.addWithProblem]}>
            <View style={styles.fill}>
              <Field label={goal.steps.length === 0 ? "First step" : "Next step"} value={words} limit={MAX_STEP} problem={adding.problem} stayOpen onSubmit={addStep} onChange={(next) => { setWords(next); adding.setProblem(null); }} />
            </View>
            <View style={styles.addButton}><Button label="Add" onPress={addStep} /></View>
          </View>
        </ScrollView>
        {deleted && (
          <Notice kind="done" text="Step deleted" onClose={() => setDeleted(null)} onUndo={() => { if (attempt(() => store.restoreStep(deleted))) setDeleted(null); }} />
        )}
        {problem && <Notice kind="problem" text={problem} onClose={() => setProblem(null)} />}
      </KeyboardAvoidingView>

      {open === "edit" && (
        <GoalSheet title="Edit goal" action="Save goal" start={goal} onClose={close} onSave={(next) => { store.editGoal(goal.id, next); close(); }} />
      )}
      {open === "remove" && (
        <Sheet title={`Remove "${goal.title}"?`} onClose={close}>
          <Text style={[type.body, { color: c.textMuted }]}>
            {goal.steps.length === 0 ? "The goal is deleted." : `The goal and its ${goal.steps.length === 1 ? "step are" : `${goal.steps.length} steps are`} deleted.`} This cannot be undone. The picture stays on your board.
          </Text>
          <SheetActions cancel="Keep goal" onCancel={close} action="Remove goal" icon="trash-2" onAction={() => { close(); if (attempt(() => store.removeGoal(goal.id))) router.back(); }} />
        </Sheet>
      )}
      {open === "step" && step && (
        <Sheet title={step.text} onClose={close}>
          <SheetRow icon="pencil" label="Edit" onPress={() => setOpen("step words")} />
          <SheetRow icon="arrow-up" label="Move earlier" disabled={at === 0} onPress={() => attempt(() => store.moveStep(goal.id, step.id, -1))} />
          <SheetRow icon="arrow-down" label="Move later" disabled={at === goal.steps.length - 1} onPress={() => attempt(() => store.moveStep(goal.id, step.id, 1))} />
          <SheetRow icon="trash-2" label="Delete" onPress={() => { close(); if (attempt(() => store.deleteStep(step.id))) setDeleted(step); }} />
        </Sheet>
      )}
      {open === "step words" && step && (
        <TextSheet title="Edit step" label="Step" start={step.text} action="Save step" limit={MAX_STEP} onClose={close} onSave={(next) => { store.editStep(step.id, next); close(); }} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Lies over the top of the page, so the glow of a finished goal is not cut off below it.
  header: { position: "absolute", zIndex: 1, top: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", paddingHorizontal: space.s, minHeight: HEADER },
  content: { paddingHorizontal: space.xl, paddingTop: HEADER + space.s, paddingBottom: space.xxl, gap: space.xl },
  picture: { alignItems: "center" },
  words: { gap: space.s },
  steps: { gap: space.xs },
  start: { alignItems: "flex-start" },
  add: { flexDirection: "row", alignItems: "flex-end", gap: space.s },
  addWithProblem: { alignItems: "center" },
  addButton: { marginBottom: -5 }, // The button has room around it for its focus ring
});
