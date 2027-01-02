import { Image } from "expo-image";
import { memo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@/components/icon";
import type { Item } from "@/data/items";
import type { Goal } from "@/data/goals";
import type { Photo } from "@/data/store";
import { font, markOnPrint, onPrint, onPrintMuted, palettes, radius } from "@/design/tokens";
import { progress, progressWords } from "@/goals/progress";
import { photoUri, type Size } from "@/photos/photos";
import { BORDER, CAPTION, shownAspect, TEXT_LINE, TEXT_SIZE } from "./layout";

/** One print: a photo, some words, or a color, on white paper. A goal also says how far it is. */
export const Card = memo(function Card({ item, photo, goal, width, small = false, size = "board" }: { item: Item; photo: Photo | undefined; goal?: Goal | undefined; width: number; small?: boolean; size?: Size }) {
  const [missing, setMissing] = useState(false);
  const border = width * BORDER;
  return (
    <View style={[styles.paper, { width, height: width * shownAspect(item, goal !== undefined), padding: border }, !small && styles.shadow]}>
      {item.kind === "color" && <View style={[styles.fill, { backgroundColor: item.color }]} />}
      {item.kind === "text" && (
        <View style={styles.words}>
          <Text allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.5} numberOfLines={Math.max(1, Math.floor((item.aspect - BORDER * 2) / TEXT_LINE))}
            style={[styles.text, { fontSize: width * TEXT_SIZE, lineHeight: width * TEXT_LINE }]}>{item.text}</Text>
        </View>
      )}
      {item.kind === "photo" && (photo && !missing
        ? <Image source={photoUri(photo.file, size)} style={styles.fill} contentFit="cover" allowDownscaling={small || size === "large"} transition={null} onError={() => setMissing(true)} />
        : (
          <View style={[styles.fill, styles.missing]}>
            <Icon name="image-off" size={Math.min(28, width * 0.3)} color={onPrintMuted} />
            {!small && width > 80 && <Text allowFontScaling={false} style={styles.note}>Photo missing</Text>}
          </View>
        ))}
      {goal && (
        <Text numberOfLines={1} allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.6}
          style={[styles.caption, { height: width * CAPTION, lineHeight: width * CAPTION, fontSize: width * 0.085, top: border / 2 }, item.kind === "text" && styles.inset, progress(goal) === 1 && styles.done]}>{progressWords(goal, true)}</Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  paper: { backgroundColor: palettes.light.print, borderRadius: radius.print },
  shadow: { borderBottomWidth: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: "rgba(0,0,0,0.22)" },
  fill: { flex: 1 },
  words: { flex: 1, justifyContent: "center", paddingHorizontal: "4%" },
  text: { fontFamily: font.semibold, color: onPrint },
  caption: { fontFamily: font.semibold, color: onPrintMuted },
  inset: { paddingHorizontal: "4%" },
  done: { color: markOnPrint },
  missing: { alignItems: "center", justifyContent: "center", backgroundColor: "#E4E4E1", gap: 4 },
  note: { fontFamily: font.medium, fontSize: 11, color: onPrintMuted },
});
