import { Image } from "expo-image";
import { memo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@/components/icon";
import type { Item } from "@/data/items";
import type { Photo } from "@/data/store";
import { font, onPrint, onPrintMuted, palettes, radius } from "@/design/tokens";
import { photoUri } from "@/photos/photos";
import { BORDER, TEXT_LINE, TEXT_SIZE } from "./layout";

/** One print: a photo, some words, or a color, on white paper. Used on boards and in their previews. */
export const Card = memo(function Card({ item, photo, width, small = false }: { item: Item; photo: Photo | undefined; width: number; small?: boolean }) {
  const [missing, setMissing] = useState(false);
  const border = width * BORDER;
  return (
    <View style={[styles.paper, { width, height: width * item.aspect, padding: border }, !small && styles.shadow]}>
      {item.kind === "color" && <View style={[styles.fill, { backgroundColor: item.color }]} />}
      {item.kind === "text" && (
        <View style={styles.words}>
          <Text allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.5} numberOfLines={Math.max(1, Math.floor((item.aspect - BORDER * 2) / TEXT_LINE))}
            style={[styles.text, { fontSize: width * TEXT_SIZE, lineHeight: width * TEXT_LINE }]}>{item.text}</Text>
        </View>
      )}
      {item.kind === "photo" && (photo && !missing
        ? <Image source={photoUri(photo.file, "board")} style={styles.fill} contentFit="cover" allowDownscaling={small} transition={null} onError={() => setMissing(true)} />
        : (
          <View style={[styles.fill, styles.missing]}>
            <Icon name="image-off" size={Math.min(28, width * 0.3)} color={onPrintMuted} />
            {!small && width > 80 && <Text allowFontScaling={false} style={styles.note}>Photo missing</Text>}
          </View>
        ))}
    </View>
  );
});

const styles = StyleSheet.create({
  paper: { backgroundColor: palettes.light.print, borderRadius: radius.print },
  shadow: { borderBottomWidth: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: "rgba(0,0,0,0.22)" },
  fill: { flex: 1 },
  words: { flex: 1, justifyContent: "center", paddingHorizontal: "4%" },
  text: { fontFamily: font.semibold, color: onPrint },
  missing: { alignItems: "center", justifyContent: "center", backgroundColor: "#E4E4E1", gap: 4 },
  note: { fontFamily: font.medium, fontSize: 11, color: onPrintMuted },
});
