import { memo, useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Board } from "@/data/store";
import { useStore } from "@/data/use-store";
import { useTheme } from "@/design/theme";
import { radius, type } from "@/design/tokens";
import { Around } from "@/alive/around";
import { progress } from "@/goals/progress";
import { Card } from "./card";
import { PAGE_RATIO, shownAspect } from "./layout";

/** A small, still picture of a board. */
export const BoardPreview = memo(function BoardPreview({ board, onPress }: { board: Board; onPress: () => void }) {
  const c = useTheme();
  const { id } = board;
  const items = useStore(useCallback((s) => s.items(id), [id]));
  const photos = useStore(useCallback((s) => s.photos(id), [id]));
  const goals = useStore(useCallback((s) => s.goals(id), [id]));
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const placed = items.map((item) => {
    const goal = goals.get(item.id);
    const w = item.width * width;
    const height = w * shownAspect(item, goal !== undefined);
    return { item, goal, w, height, place: { transform: [{ translateX: item.x * width - w / 2 }, { translateY: item.y * width * PAGE_RATIO - height / 2 }, { rotate: `${item.turn}rad` }] } };
  });
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${board.title}, ${items.length === 0 ? "empty" : items.length === 1 ? "1 thing" : `${items.length} things`}`} accessibilityHint="Opens the board"
      onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={({ pressed }) => [styles.page, { backgroundColor: c.table, opacity: pressed ? 0.75 : 1 }]}
    >
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
        {items.length === 0 && <View style={styles.empty}><Text style={[type.label, { color: c.text }]}>Empty</Text></View>}
        {/* The glows lie on the table, under every print. */}
        {width > 0 && placed.map(({ item, goal, w, height, place }) => goal && progress(goal) === 1 && (
          <View key={item.id} style={[styles.item, { width: w, height }, place]}><Around what="glow" width={w} height={height} style={styles.glow} /></View>
        ))}
        {width > 0 && placed.map(({ item, goal, w, place }) => (
          <View key={item.id} style={[styles.item, place]}><Card small item={item} photo={item.kind === "photo" ? photos.get(item.photoId) : undefined} goal={goal} width={w} /></View>
        ))}
      </View>
      {focused && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: c.focus }]} />}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  page: { aspectRatio: 1 / PAGE_RATIO, borderRadius: radius.print, overflow: "hidden" },
  item: { position: "absolute", left: 0, top: 0 },
  glow: { opacity: 0.8 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
});
