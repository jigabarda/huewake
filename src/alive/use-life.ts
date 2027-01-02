import { useEffect, useState } from "react";
import { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import type { Goal } from "@/data/goals";
import { motion } from "@/design/tokens";
import { progress } from "@/goals/progress";
import type { Clock } from "./clock";
import { colorAt, depthAt, movesAt, offsetOf, TEXT_START } from "./look";

const DRIFT = 0.02; // Of the picture's width, to each side

/**
 * How alive an item looks. Something that is not a goal is always in full color and still.
 * With `wait`, color and movement come once the celebration has opened the full picture.
 */
export function useLife(id: string, goal: Goal | undefined, clock: Clock, width: number, wait = false) {
  const still = useReducedMotion();
  const part = goal ? progress(goal) : null;
  const want = part === null ? { color: 1, depth: 0, motion: 0, glow: 0 } : { color: colorAt(part), depth: depthAt(part), motion: movesAt(part) ? 1 : 0, glow: part === 1 ? 1 : 0 };
  const [offset] = useState(() => offsetOf(id));
  const color = useSharedValue(want.color);
  const depth = useSharedValue(want.depth);
  const moving = useSharedValue(want.motion);
  const glow = useSharedValue(want.glow);

  useEffect(() => {
    const go = (to: number) => withTiming(to, still ? motion.fade : { ...motion.develop, easing: Easing.inOut(Easing.ease) });
    const later = (to: number) => (wait && !still ? withDelay(motion.celebrate.duration * 0.55, go(to)) : go(to));
    color.set(later(want.color));
    moving.set(later(want.motion));
    depth.set(go(want.depth));
    glow.set(go(want.glow));
  }, [want.color, want.depth, want.motion, want.glow, wait, still, color, depth, moving, glow]);

  const { time } = clock;
  // Each style reads the clock itself: a style is not drawn again for a value that only a helper reads.
  const wave = (at: number) => {
    "worklet";
    return still ? 0 : Math.sin((at + offset) * Math.PI * 2);
  };
  return {
    depth,
    color: useAnimatedStyle(() => ({ opacity: color.get() })),
    words: useAnimatedStyle(() => ({ opacity: TEXT_START + (1 - TEXT_START) * color.get() })),
    // Slightly larger than its frame, so no edge shows when it moves.
    drift: useAnimatedStyle(() => ({ transform: [{ translateX: moving.get() * wave(time.get()) * width * DRIFT }, { scale: 1 + moving.get() * (DRIFT * 2 + 0.01) }] })),
    glow: useAnimatedStyle(() => ({ opacity: glow.get() * (0.85 + 0.15 * wave(time.get() * 2)) })),
  };
}
export type Life = ReturnType<typeof useLife>;
