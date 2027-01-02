import { Image } from "expo-image";
import { type ComponentProps, memo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { type SharedValue } from "react-native-reanimated";
import { Bloom } from "@/alive/bloom";
import { colorAt, grayOf, TEXT_START } from "@/alive/look";
import type { Life } from "@/alive/use-life";
import { Icon } from "@/components/icon";
import type { Goal } from "@/data/goals";
import type { Item } from "@/data/items";
import type { Photo } from "@/data/store";
import { font, markOnPrint, onPrint, onPrintMuted, palettes, radius } from "@/design/tokens";
import { progress, progressWords } from "@/goals/progress";
import { photoUri, type Size } from "@/photos/photos";
import { BORDER, CAPTION, shownAspect, TEXT_LINE, TEXT_SIZE } from "./layout";

type Props = {
  item: Item; photo: Photo | undefined; goal?: Goal | undefined; width: number;
  /** Moves and fades it. Without it, the card is a still picture of the same moment. */
  life?: Life;
  /** Opens the full color from the middle, when a goal is reached. */
  bloom?: SharedValue<number> | undefined;
  small?: boolean; size?: Size; caption?: boolean;
  /** How much larger than it is shown a photo is loaded, so it stays sharp when it grows. Every step costs graphics memory. */
  detail?: number;
};
type LayerStyle = ComponentProps<typeof Animated.View>["style"];

/** One print: a photo, some words, or a color, on white paper. A goal's picture has as much color as its progress, which is also in words. */
export const Card = memo(function Card({ item, photo, goal, width, life, bloom, small = false, size = "board", caption = true, detail = 1 }: Props) {
  const [missing, setMissing] = useState(false);
  const border = width * BORDER;
  const part = goal ? progress(goal) : 1;
  const words = goal !== undefined && caption;
  const inside = { width: width - border * 2, height: width * item.aspect - border * 2 };
  const still = colorAt(part);
  const color: LayerStyle = life ? life.color : { opacity: still };
  const photoLayer = (which: Size) => (
    // Only kept in memory, so no copy of a photo is left behind after it is deleted.
    <Image cachePolicy="memory" source={photoUri(photo!.file, which)} contentFit="cover" transition={null} onError={which === size ? () => setMissing(true) : undefined}
      style={{ width: inside.width * detail, height: inside.height * detail, transform: [{ scale: 1 / detail }], transformOrigin: "top left" }} />
  );
  return (
    <View style={[styles.paper, { width, height: width * shownAspect(item, words), padding: border }, !small && styles.shadow]}>
      {item.kind === "color" && (
        <View style={[styles.frame, goal && { backgroundColor: grayOf(item.color) }]}>
          <Animated.View style={[styles.fill, { backgroundColor: item.color }, color]} />
          {bloom && <Bloom open={bloom} {...inside}><View style={[styles.fill, { backgroundColor: item.color }]} /></Bloom>}
        </View>
      )}
      {item.kind === "text" && (
        <Animated.View style={[styles.words, life ? life.words : { opacity: TEXT_START + (1 - TEXT_START) * still }]}>
          <Text allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.5} numberOfLines={Math.max(1, Math.floor((item.aspect - BORDER * 2) / TEXT_LINE))}
            style={[styles.text, { fontSize: width * TEXT_SIZE, lineHeight: width * TEXT_LINE }]}>{item.text}</Text>
        </Animated.View>
      )}
      {item.kind === "photo" && (photo && !missing
        ? (
          <View style={styles.frame}>
            <Animated.View style={[styles.fill, goal && life?.drift]}>
              {/* On a board, a copy that cannot be seen is left out. Android's graphics memory does not fit two copies of 30 photos, and drawing then drops to a few frames per second. */}
              {goal && (part < 1 || size === "large") && <View style={StyleSheet.absoluteFill}>{photoLayer("gray")}</View>}
              {(part > 0 || size === "large") && <Animated.View style={[styles.fill, color]}>{photoLayer(size)}</Animated.View>}
              {bloom && <Bloom open={bloom} {...inside}>{photoLayer(size)}</Bloom>}
            </Animated.View>
          </View>
        )
        : (
          <View style={[styles.fill, styles.missing]}>
            <Icon name="image-off" size={Math.min(28, width * 0.3)} color={onPrintMuted} />
            {!small && width > 80 && <Text allowFontScaling={false} style={styles.note}>Photo missing</Text>}
          </View>
        ))}
      {words && (
        <Text numberOfLines={1} allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.6}
          style={[styles.caption, { height: width * CAPTION, lineHeight: width * CAPTION, fontSize: width * 0.085, top: border / 2 }, item.kind === "text" && styles.inset, part === 1 && styles.done]}>{progressWords(goal, true)}</Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  paper: { backgroundColor: palettes.light.print, borderRadius: radius.print },
  shadow: { borderBottomWidth: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: "rgba(0,0,0,0.22)" },
  fill: { flex: 1 },
  frame: { flex: 1, overflow: "hidden" },
  words: { flex: 1, justifyContent: "center", paddingHorizontal: "4%" },
  text: { fontFamily: font.semibold, color: onPrint },
  caption: { fontFamily: font.semibold, color: onPrintMuted },
  inset: { paddingHorizontal: "4%" },
  done: { color: markOnPrint },
  missing: { alignItems: "center", justifyContent: "center", backgroundColor: "#E4E4E1", gap: 4 },
  note: { fontFamily: font.medium, fontSize: 11, color: onPrintMuted },
});
