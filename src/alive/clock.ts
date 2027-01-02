import { useFocusEffect } from "expo-router";
import { useCallback, useMemo } from "react";
import { AppState } from "react-native";
import { cancelAnimation, Easing, type SharedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { scheduleOnUI } from "react-native-worklets";
import { motion } from "@/design/tokens";

export type Clock = {
  /** Goes up by 1 in each loop. */
  time: SharedValue<number>;
  /** For worklets: stands still while something is dragged. */
  hold: () => void;
  release: () => void;
};

/**
 * One clock moves everything on a screen. It only runs while the screen is in front, the app is open, nothing is being dragged,
 * the phone allows motion, and `needed` says that something moves.
 */
export function useClock(needed: boolean): Clock {
  const still = useReducedMotion();
  const time = useSharedValue(0);
  const allowed = useSharedValue(false);
  const held = useSharedValue(0);

  const clock = useMemo(() => {
    const update = () => {
      "worklet";
      cancelAnimation(time);
      if (!allowed.get() || held.get() > 0) return;
      time.set(time.get() % 1);
      time.set(withRepeat(withTiming(time.get() + 1, { duration: motion.drift.duration, easing: Easing.linear }), -1));
    };
    return {
      time,
      hold: () => {
        "worklet";
        held.set(held.get() + 1);
        update();
      },
      release: () => {
        "worklet";
        held.set(Math.max(0, held.get() - 1));
        update();
      },
      allow: (on: boolean) => scheduleOnUI(() => {
        "worklet";
        if (allowed.get() === on) return;
        allowed.set(on);
        update();
      }),
    };
  }, [time, allowed, held]);

  useFocusEffect(useCallback(() => {
    const check = () => clock.allow(needed && !still && AppState.currentState === "active");
    check();
    const listener = AppState.addEventListener("change", check);
    return () => {
      listener.remove();
      clock.allow(false);
    };
  }, [clock, needed, still]));

  return clock;
}
