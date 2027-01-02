import { Image } from "expo-image";
import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import glow from "../../assets/images/glow.png";
import shadow from "../../assets/images/held-shadow.png";

const pictures = { glow, shadow };

/** A soft picture around a print, reaching 40% past each side. Ready-made, because drawing a blur live is slow. */
// Not cached on disk: that cache can show the old picture after an update.
export function Around({ what, width, height, style }: { what: keyof typeof pictures; width: number; height: number; style: ComponentProps<typeof Animated.View>["style"] }) {
  return (
    <Animated.View pointerEvents="none" style={[styles.around, { left: width * -0.4, top: height * -0.4, width: width * 1.8, height: height * 1.8 }, style]}>
      <Image source={pictures[what]} cachePolicy="memory" contentFit="fill" style={styles.fill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ around: { position: "absolute" }, fill: { flex: 1 } });
