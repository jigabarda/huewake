import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle } from "react-native-reanimated";

/** Shows its content through a circle that opens from the middle. `open` goes from 0 to 1, and from 1 on nothing is drawn. */
export function Bloom({ open, width, height, children }: { open: SharedValue<number>; width: number; height: number; children: ReactNode }) {
  const across = Math.hypot(width, height) * 1.02;
  const circle = useAnimatedStyle(() => ({ opacity: open.get() >= 1 ? 0 : 1, transform: [{ scale: Math.max(0.02, Math.min(1, open.get() / 0.9)) }] }));
  // The content is scaled the other way, so it stays still while the circle grows.
  const content = useAnimatedStyle(() => ({ transform: [{ scale: 1 / Math.max(0.02, Math.min(1, open.get() / 0.9)) }] }));
  return (
    <View pointerEvents="none" style={styles.middle}>
      <Animated.View style={[styles.circle, { width: across, height: across, borderRadius: across / 2 }, circle]}>
        <Animated.View style={[{ width, height }, content]}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  circle: { overflow: "hidden", alignItems: "center", justifyContent: "center", flexShrink: 0 },
});
