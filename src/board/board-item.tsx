import { Image } from "expo-image";
import { memo, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useRotationGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import heldShadow from "../../assets/images/held-shadow.png";
import type { Goal } from "@/data/goals";
import { type Item, MAX_WIDTH, MIN_WIDTH } from "@/data/items";
import type { Photo } from "@/data/store";
import { useTheme } from "@/design/theme";
import { motion, radius } from "@/design/tokens";
import { Card } from "./card";
import { nearestTurn, settleTurn, shownAspect } from "./layout";

export type Place = Pick<Item, "x" | "y" | "width" | "turn">;
type Props = {
  item: Item; photo: Photo | undefined; goal: Goal | undefined; label: string; page: { width: number; height: number }; zoom: SharedValue<number>; selected: boolean; failures: number;
  onPress: (id: string) => void; onPickUp: (id: string) => void; onPlace: (id: string, place: Place) => void;
};

/** One thing on the board. Fingers move it directly, and its new place is saved once, when the last finger lifts. */
export const BoardItem = memo(function BoardItem({ item, photo, goal, label, page, zoom, selected, failures, onPress, onPickUp, onPlace }: Props) {
  const c = useTheme();
  const still = useReducedMotion();
  const { id } = item;
  // The size it is drawn at stays the same. Resizing only scales it, so nothing is laid out again under a finger.
  const [base] = useState(() => item.width * page.width);
  const height = base * shownAspect(item, goal !== undefined);
  const x = useSharedValue(item.x);
  const y = useSharedValue(item.y);
  const width = useSharedValue(item.width);
  const turn = useSharedValue(item.turn);
  const lift = useSharedValue(0);
  const active = useSharedValue(0);

  // Follows what is saved: after undo, after a button, and after an edit that failed.
  useEffect(() => {
    const saved = { x: item.x, y: item.y, width: item.width, turn: item.turn };
    scheduleOnUI(() => {
      "worklet";
      if (active.get() > 0) return;
      const go = (value: SharedValue<number>, to: number) => {
        if (Math.abs(value.get() - to) > 1e-6) value.set(still ? to : withSpring(to, motion.pickUp));
      };
      go(x, saved.x);
      go(y, saved.y);
      go(width, saved.width);
      go(turn, nearestTurn(turn.get(), saved.turn));
    });
  }, [item.x, item.y, item.width, item.turn, failures, still, active, x, y, width, turn]);

  // Moving, resizing, and turning can overlap. The edit begins with the first and ends with the last.
  const begin = () => {
    "worklet";
    active.set(active.get() + 1);
    if (active.get() > 1) return;
    lift.set(still ? withTiming(1, { duration: 150 }) : withSpring(1, motion.pickUp));
    scheduleOnRN(onPickUp, id);
  };
  const end = () => {
    "worklet";
    active.set(Math.max(0, active.get() - 1));
    if (active.get() > 0) return;
    lift.set(still ? withTiming(0, { duration: 150 }) : withSpring(0, motion.pickUp));
    scheduleOnRN(onPlace, id, { x: x.get(), y: y.get(), width: width.get(), turn: settleTurn(turn.get()) });
  };

  const pan = usePanGesture({
    averageTouches: true,
    onActivate: begin,
    onUpdate: (e) => {
      "worklet";
      x.set(Math.min(1, Math.max(0, x.get() + e.changeX / (page.width * zoom.get()))));
      y.set(Math.min(1, Math.max(0, y.get() + e.changeY / (page.height * zoom.get()))));
    },
    onDeactivate: end,
  });
  const pinch = usePinchGesture({
    onActivate: begin,
    onUpdate: (e) => {
      "worklet";
      width.set(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width.get() * e.scaleChange)));
    },
    onDeactivate: end,
  });
  const rotation = useRotationGesture({
    onActivate: begin,
    onUpdate: (e) => {
      "worklet";
      turn.set(turn.get() + e.rotationChange);
    },
    onDeactivate: end,
  });
  const tap = useTapGesture({
    maxDistance: 10, // Without a limit, a quick drag would also count as a tap.
    onActivate: () => {
      "worklet";
      scheduleOnRN(onPress, id);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, rotation, tap);

  const place = useAnimatedStyle(() => ({
    zIndex: lift.get() > 0.02 ? 1 : 0,
    transform: [
      { translateX: x.get() * page.width - base / 2 },
      { translateY: y.get() * page.height - height / 2 },
      { rotate: `${turn.get()}rad` },
      { scale: ((width.get() * page.width) / base) * (1 + (still ? 0 : lift.get() * 0.03)) },
    ],
  }));
  const held = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, lift.get())) }));
  // The outline keeps its thickness on screen, however large the item or the page is.
  const ring = (rings: number) => {
    "worklet";
    const line = (2.5 * base) / (width.get() * page.width * zoom.get());
    return { borderWidth: line, top: -line * rings, left: -line * rings, right: -line * rings, bottom: -line * rings };
  };
  const inner = useAnimatedStyle(() => ring(1));
  const outer = useAnimatedStyle(() => ring(2));

  // The gestures sit inside the part that moves. Outside it, they would stay at the page's corner, and screen readers would look there.
  return (
    <Animated.View
      collapsable={false} accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} accessibilityHint={selected && goal ? "Opens the goal" : "Shows the tools for it"}
      accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={() => onPress(id)}
      style={[styles.item, { width: base, height }, place]}
    >
      <GestureDetector gesture={gesture}>
        <View collapsable={false} style={{ width: base, height }}>
          <Animated.View pointerEvents="none" style={[styles.item, { left: base * -0.4, top: height * -0.4, width: base * 1.8, height: height * 1.8 }, held]}>
            <Image source={heldShadow} contentFit="fill" style={styles.fill} />
          </Animated.View>
          <Card item={item} photo={photo} goal={goal} width={base} />
          {selected && <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: c.surface }, inner]} />}
          {selected && <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: c.focus }, outer]} />}
        </View>
      </GestureDetector>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  item: { position: "absolute", left: 0, top: 0 },
  fill: { flex: 1 },
  ring: { position: "absolute", borderRadius: radius.print },
});
