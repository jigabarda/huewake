import { InstrumentSans_400Regular } from "@expo-google-fonts/instrument-sans/400Regular";
import { InstrumentSans_500Medium } from "@expo-google-fonts/instrument-sans/500Medium";
import { InstrumentSans_600SemiBold } from "@expo-google-fonts/instrument-sans/600SemiBold";
import { InstrumentSans_700Bold } from "@expo-google-fonts/instrument-sans/700Bold";
import { useFonts } from "expo-font";
import { type ErrorBoundaryProps, SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Lucide from "lucide-static/font/lucide.ttf";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Message } from "@/components/message";
import { HuewakeError } from "@/data/db";
import { phoneStore } from "@/data/phone-store";
import { useTheme } from "@/design/theme";
import { clearUnused } from "@/photos/photos";

void SplashScreen.preventAutoHideAsync();

/** Opens the saved boards. Returns what went wrong, or null. */
function start(): string | null {
  try {
    const store = phoneStore();
    try {
      clearUnused(store.forgetUnusedPhotos());
    } catch {
      // Leftover files only take up space. They are tried again at the next start.
    }
    return null;
  } catch (error) {
    return error instanceof HuewakeError ? error.message : "Your phone may be out of space. Nothing was deleted. Free some space, then try again.";
  }
}

export default function Layout() {
  const c = useTheme();
  const [fontsReady, fontProblem] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold, Lucide });
  const [problem, setProblem] = useState(start);
  const ready = fontsReady || fontProblem !== null;
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={[styles.fill, { backgroundColor: c.background }]}>
      <StatusBar style="auto" />
      {problem === null
        ? <Stack screenOptions={{ headerShown: false, freezeOnBlur: true, contentStyle: { backgroundColor: c.background } }} />
        : <Message problem title="Your boards could not be opened" body={problem} action="Try again" onAction={() => setProblem(start())} />}
    </GestureHandlerRootView>
  );
}

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const c = useTheme();
  useEffect(() => SplashScreen.hide(), []);
  return (
    <View style={[styles.fill, { backgroundColor: c.background }]}>
      <Message problem title="Something went wrong" body="Your boards are still saved on this phone." action="Try again" onAction={() => void retry()} />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
