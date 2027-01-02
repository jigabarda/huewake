import { router } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BoardPreview } from "@/board/board-preview";
import { explain } from "@/board/use-board";
import { Button, IconButton } from "@/components/button";
import { Message } from "@/components/message";
import { Notice } from "@/components/notice";
import { Sheet, SheetRow, TextSheet } from "@/components/sheet";
import { phoneStore } from "@/data/phone-store";
import { type Board, MAX_TITLE } from "@/data/store";
import { useStore } from "@/data/use-store";
import { useTheme } from "@/design/theme";
import { space, type } from "@/design/tokens";

type Open = "new" | "menu" | "rename" | "delete" | null;

const things = (count: number) => (count === 0 ? "nothing on it" : count === 1 ? "1 thing on it" : `${count} things on it`);

export default function Boards() {
  const c = useTheme();
  const store = phoneStore();
  const boards = useStore(useCallback((s) => s.boards(), []));
  const [open, setOpen] = useState<Open>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const at = boards.findIndex((b) => b.id === chosenId);
  const chosen = boards[at];
  const close = () => setOpen(null);

  const attempt = (work: () => void) => {
    try {
      work();
      setProblem(null);
    } catch (error) {
      setProblem(explain(error));
    }
  };
  const show = (board: Board) => router.push({ pathname: "/board/[id]", params: { id: board.id } });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.background }]}>
      <FlatList
        data={boards} keyExtractor={(b) => b.id} numColumns={2} columnWrapperStyle={styles.pair} contentContainerStyle={styles.list}
        ListHeaderComponent={boards.length === 0 ? undefined : (
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[type.title, styles.title, { color: c.text }]}>Your boards</Text>
            <Button icon="plus" label="New board" onPress={() => setOpen("new")} />
          </View>
        )}
        ListEmptyComponent={<Message title="Make your first board" body="A board holds pictures of what you want, like a home, a trip, or a skill. It stays on this phone." action="New board" onAction={() => setOpen("new")} />}
        renderItem={({ item: board }) => (
          <View style={styles.cell}>
            <BoardPreview board={board} onPress={() => show(board)} />
            <View style={styles.caption}>
              <Text numberOfLines={2} style={[type.label, styles.title, { color: c.text }]}>{board.title}</Text>
              <IconButton icon="ellipsis-vertical" label={`More for ${board.title}`} onPress={() => { setChosenId(board.id); setOpen("menu"); }} />
            </View>
          </View>
        )}
      />
      {problem && <Notice text={problem} onClose={() => setProblem(null)} />}

      {open === "new" && (
        <TextSheet title="New board" label="Board name" action="Create board" limit={MAX_TITLE} onClose={close}
          onSave={(title) => { const id = store.createBoard(title); close(); router.push({ pathname: "/board/[id]", params: { id } }); }} />
      )}
      {open === "menu" && chosen && (
        <Sheet title={chosen.title} onClose={close}>
          <SheetRow icon="pencil" label="Rename" onPress={() => setOpen("rename")} />
          <SheetRow icon="arrow-up" label="Move earlier" disabled={at === 0} onPress={() => attempt(() => store.moveBoard(chosen.id, -1))} />
          <SheetRow icon="arrow-down" label="Move later" disabled={at === boards.length - 1} onPress={() => attempt(() => store.moveBoard(chosen.id, 1))} />
          <SheetRow icon="trash-2" label="Delete" onPress={() => setOpen("delete")} />
        </Sheet>
      )}
      {open === "rename" && chosen && (
        <TextSheet title="Rename board" label="Board name" start={chosen.title} action="Save name" limit={MAX_TITLE} onClose={close} onSave={(title) => { store.renameBoard(chosen.id, title); close(); }} />
      )}
      {open === "delete" && chosen && (
        <Sheet title={`Delete "${chosen.title}"?`} onClose={close}>
          <Text style={[type.body, { color: c.textMuted }]}>This board has {things(store.items(chosen.id).length)}. Deleting it cannot be undone. Photos in your gallery stay, but photos you took inside Huewake are kept only here.</Text>
          <View style={styles.actions}>
            <Button kind="plain" label="Keep board" onPress={close} />
            <Button icon="trash-2" label="Delete board" onPress={() => { close(); attempt(() => store.deleteBoard(chosen.id)); }} />
          </View>
        </Sheet>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.xxl },
  header: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.s, paddingVertical: space.l },
  title: { flex: 1 },
  pair: { gap: space.l },
  cell: { flex: 1, maxWidth: "48%", paddingBottom: space.l },
  caption: { flexDirection: "row", alignItems: "center", paddingTop: space.xs },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: space.xs, paddingTop: space.s },
});
