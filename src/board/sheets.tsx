import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/button";
import { Sheet, SheetRow } from "@/components/sheet";
import type { Goal } from "@/data/goals";
import type { Item } from "@/data/items";
import type { Photo } from "@/data/store";
import { useTheme } from "@/design/theme";
import { cardColors, radius, space, touch, type } from "@/design/tokens";
import { progressWords } from "@/goals/progress";
import { Card } from "./card";
import { itemName } from "./layout";

export const colorName = (value: string): string => cardColors.find((color) => color.value === value)?.name ?? "Color";

/** An item in words, with its goal and how far that is. */
export const nameOf = (item: Item, items: readonly Item[], goal: Goal | undefined): string =>
  itemName(item, items, colorName) + (goal ? `. Goal: ${goal.title}. ${progressWords(goal)}` : "");

export function PhotoSheet({ onGallery, onCamera, onClose }: { onGallery: () => void; onCamera: () => void; onClose: () => void }) {
  return (
    <Sheet title="Add photos" onClose={onClose}>
      <SheetRow icon="images" label="Choose from your gallery" detail="Up to 10 at a time" onPress={onGallery} />
      <SheetRow icon="camera" label="Take a photo" onPress={onCamera} />
    </Sheet>
  );
}

export function CameraDeniedSheet({ onGallery, onClose }: { onGallery: () => void; onClose: () => void }) {
  const c = useTheme();
  return (
    <Sheet title="Huewake can't use the camera" onClose={onClose}>
      <Text style={[type.body, { color: c.textMuted }]}>You can still add photos from your gallery, or allow the camera in Settings.</Text>
      <View style={styles.actions}>
        <Button kind="plain" label="Open settings" onPress={() => void Linking.openSettings()} />
        <Button label="Choose from gallery" onPress={onGallery} />
      </View>
    </Sheet>
  );
}

export function ColorSheet({ title, current, onPick, onClose }: { title: string; current?: string; onPick: (value: string) => void; onClose: () => void }) {
  const c = useTheme();
  return (
    <Sheet title={title} onClose={onClose}>
      <View style={styles.colors}>
        {cardColors.map((color) => (
          <Pressable key={color.value} accessibilityRole="button" accessibilityLabel={color.name} accessibilityState={{ selected: color.value === current }} onPress={() => onPick(color.value)}
            style={({ pressed }) => [styles.color, { opacity: pressed ? 0.6 : 1 }]}>
            <View style={[styles.swatch, { backgroundColor: color.value, borderColor: color.value === current ? c.focus : c.control, borderWidth: color.value === current ? 3 : 1 }]} />
            <Text style={[type.detail, { color: c.text }]}>{color.name}</Text>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

/** Everything on the board in words, for finding what is covered and for screen readers. The front comes first. */
export function ItemsSheet({ items, photos, goals, onPick, onClose }: { items: readonly Item[]; photos: ReadonlyMap<string, Photo>; goals: ReadonlyMap<string, Goal>; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet title="On this board" onClose={onClose}>
      {[...items].reverse().map((item, at) => (
        <SheetRow key={item.id} label={nameOf(item, items, goals.get(item.id))} detail={at === 0 ? "In front" : at === items.length - 1 ? "At the back" : undefined} onPress={() => onPick(item.id)}
          left={<View style={styles.thumb}><Card small item={item} photo={item.kind === "photo" ? photos.get(item.photoId) : undefined} width={Math.min(40, 48 / item.aspect)} /></View>} />
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: space.xs, paddingTop: space.s },
  colors: { flexDirection: "row", flexWrap: "wrap" },
  color: { width: "25%", alignItems: "center", gap: space.xs, paddingVertical: space.s },
  swatch: { width: touch, height: touch, borderRadius: radius.print },
  thumb: { width: touch, height: touch, alignItems: "center", justifyContent: "center" },
});
