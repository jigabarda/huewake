import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { IconButton } from "@/components/button";
import { useTheme } from "@/design/theme";
import { motion, radius, space } from "@/design/tokens";
import { keepInView, MAX_ZOOM, pageSize } from "./layout";

type Size = { width: number; height: number };

/** The board's page, as large as fits. Pinch or the buttons bring it closer, and a finger on an empty part moves it. */
export function Stage({ label, focus, onPressEmpty, children }: {
  label: string; focus: { x: number; y: number } | undefined; onPressEmpty: () => void; children: (page: Size, zoom: SharedValue<number>, zoomed: number) => ReactNode;
}) {
  const c = useTheme();
  const still = useReducedMotion();
  const [room, setRoom] = useState<Size | null>(null);
  const [zoomed, setZoomed] = useState(1);
  const zoom = useSharedValue(1);
  const left = useSharedValue(0);
  const top = useSharedValue(0);
  const width = room?.width ?? 0;
  const height = room?.height ?? 0;
  const page = pageSize(width - space.l * 2, height - space.s * 2);

  const show = (to: number) => {
    const at = to > 1 && focus ? focus : { x: 0.5, y: 0.5 };
    const go = (value: SharedValue<number>, target: number) => value.set(still ? target : withSpring(target, motion.pickUp));
    go(zoom, to);
    go(left, keepInView((0.5 - at.x) * page.width * to, to, page.width, width));
    go(top, keepInView((0.5 - at.y) * page.height * to, to, page.height, height));
    setZoomed(to);
  };

  const pan = usePanGesture({
    averageTouches: true,
    onUpdate: (e) => {
      "worklet";
      left.set(keepInView(left.get() + e.changeX, zoom.get(), page.width, width));
      top.set(keepInView(top.get() + e.changeY, zoom.get(), page.height, height));
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (e) => {
      "worklet";
      const before = zoom.get();
      const after = Math.min(MAX_ZOOM, Math.max(1, before * e.scaleChange));
      // What is between the fingers stays between them.
      const atX = e.focalX - width / 2;
      const atY = e.focalY - height / 2;
      zoom.set(after);
      left.set(keepInView(atX - ((atX - left.get()) * after) / before, after, page.width, width));
      top.set(keepInView(atY - ((atY - top.get()) * after) / before, after, page.height, height));
    },
    onDeactivate: () => {
      "worklet";
      scheduleOnRN(setZoomed, zoom.get());
    },
  });
  const tap = useTapGesture({
    maxDistance: 10, // Without a limit, a quick drag would also count as a tap.
    onActivate: () => {
      "worklet";
      scheduleOnRN(onPressEmpty);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, tap);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: left.get() }, { translateY: top.get() }, { scale: zoom.get() }] }));

  return (
    <View style={styles.stage} onLayout={(e) => {
      const next = e.nativeEvent.layout;
      setRoom((now) => (now && now.width === next.width && now.height === next.height ? now : { width: next.width, height: next.height }));
    }}>
      {room && (
        <GestureDetector gesture={gesture}>
          <View collapsable={false} style={styles.middle}>
            <Animated.View key={page.width} accessibilityLabel={label} style={[page, styles.page, { backgroundColor: c.table }, move]}>{children(page, zoom, zoomed)}</Animated.View>
          </View>
        </GestureDetector>
      )}
      <View style={[styles.zoom, { backgroundColor: c.background }]}>
        {zoomed > 1.01 && <IconButton icon="maximize" label="Show the whole board" onPress={() => show(1)} />}
        {zoomed < MAX_ZOOM - 0.01 && <IconButton icon="zoom-in" label="Zoom in" onPress={() => show(Math.min(MAX_ZOOM, zoomed * 1.5))} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, overflow: "hidden" },
  middle: { flex: 1, alignItems: "center", justifyContent: "center" },
  page: { borderRadius: radius.print, overflow: "hidden" },
  zoom: { position: "absolute", right: space.s, bottom: space.s, borderRadius: radius.control },
});
