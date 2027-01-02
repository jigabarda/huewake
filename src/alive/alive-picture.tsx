import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Card } from "@/board/card";
import type { Goal } from "@/data/goals";
import type { Item } from "@/data/items";
import type { Photo } from "@/data/store";
import { motion } from "@/design/tokens";
import { progress } from "@/goals/progress";
import { Around } from "./around";
import { useClock } from "./clock";
import { movesAt } from "./look";
import { useLife } from "./use-life";

/** A goal's picture on its own screen. `party` goes up by 1 when the goal is reached for the first time. */
export function AlivePicture({ item, photo, goal, width, party }: { item: Item; photo: Photo | undefined; goal: Goal; width: number; party: number }) {
  const still = useReducedMotion();
  const part = progress(goal);
  const clock = useClock(movesAt(part));
  const life = useLife(item.id, goal, clock, width, party > 0 && part === 1);
  const height = width * item.aspect;
  const time = useSharedValue(1);

  useEffect(() => {
    if (party === 0 || still) return;
    time.set(0);
    time.set(withTiming(1, { duration: motion.celebrate.duration, easing: Easing.linear }));
  }, [party, still, time]);

  const open = useDerivedValue(() => {
    const part = Math.min(1, time.get() / 0.9);
    return time.get() >= 1 ? 1 : 0.999 * (1 - (1 - part) ** 2);
  });
  // Rises quickly, then settles.
  const rise = useDerivedValue(() => Math.sin(Math.PI * Math.sqrt(time.get())));
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.045 * rise.get() }] }));
  const flare = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.14 * rise.get() }] }));
  const shadow = useAnimatedStyle(() => ({ opacity: Math.min(1, life.depth.get() + 0.15 * rise.get()) }));

  return (
    <View style={{ width, height }}>
      {part === 1 && <Animated.View pointerEvents="none" style={[{ position: "absolute", width, height }, flare]}><Around what="glow" width={width} height={height} style={life.glow} /></Animated.View>}
      <Animated.View style={[{ width, height }, lift]}>
        <Around what="shadow" width={width} height={height} style={shadow} />
        <Card item={item} photo={photo} goal={goal} width={width} life={life} size="large" caption={false} bloom={party > 0 && part === 1 ? open : undefined} />
      </Animated.View>
    </View>
  );
}
