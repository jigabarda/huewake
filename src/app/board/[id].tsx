import { selectionAsync } from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useClock } from "@/alive/clock";
import { movesAt } from "@/alive/look";
import { BoardItem, type Place } from "@/board/board-item";
import { openSpot, printAspect, startWidth, textAspect, topLayer } from "@/board/layout";
import { CameraDeniedSheet, ColorSheet, ItemsSheet, nameOf, PhotoSheet } from "@/board/sheets";
import { Stage } from "@/board/stage";
import { useBoard } from "@/board/use-board";
import { IconButton } from "@/components/button";
import { explain } from "@/components/explain";
import { Message } from "@/components/message";
import { Notice } from "@/components/notice";
import { TextSheet } from "@/components/sheet";
import { MAX_GOAL_TITLE } from "@/data/goals";
import { cleanText, type Item, keepOnPage, type LayerMove, MAX_TEXT, MAX_WIDTH, MIN_WIDTH, moveLayer } from "@/data/items";
import { phoneStore } from "@/data/phone-store";
import { useTheme } from "@/design/theme";
import { space, type } from "@/design/tokens";
import { GoalSheet } from "@/goals/goal-sheet";
import { progress } from "@/goals/progress";
import { forgetPicked, fromCamera, fromGallery } from "@/photos/add";
import { savePhoto } from "@/photos/photos";

type Open = "photo" | "camera denied" | "text" | "color" | "items" | "edit" | "goal" | null;
const STEP = 0.03;
const TURN = Math.PI / 36; // 5 degrees

export default function BoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const { board, items, photos, goals, edit, undo, canUndo, problem, setProblem, failures } = useBoard(id);
  const clock = useClock([...goals.values()].some((g) => movesAt(progress(g))));
  const [open, setOpen] = useState<Open>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const selected = items.find((i) => i.id === selectedId);

  // Gestures end after the render they began in, so they look up the newest items.
  const latest = useRef({ items, goals, selectedId });
  useLayoutEffect(() => {
    latest.current = { items, goals, selectedId };
  }, [items, goals, selectedId]);

  const openGoal = useCallback((itemId: string) => router.push({ pathname: "/goal/[itemId]", params: { itemId } }), []);

  const change = useCallback((item: Item, to: Partial<Place> & { text?: string; aspect?: number; color?: string }) => {
    edit({ before: [item], after: [keepOnPage({ ...item, ...to } as Item)] });
  }, [edit]);

  // The first tap selects. A second one opens the goal, or lets go of something that is not a goal.
  const press = useCallback((itemId: string) => {
    const again = latest.current.selectedId === itemId;
    setAdjusting(false);
    if (again && latest.current.goals.has(itemId)) openGoal(itemId);
    else setSelectedId(again ? null : itemId);
  }, [openGoal]);
  const pickUp = useCallback((itemId: string) => {
    setSelectedId(itemId);
    selectionAsync().catch(() => {});
  }, []);
  const place = useCallback((itemId: string, to: Place) => {
    const item = latest.current.items.find((i) => i.id === itemId);
    if (item) change(item, to);
  }, [change]);
  const pressEmpty = useCallback(() => {
    setSelectedId(null);
    setAdjusting(false);
  }, []);

  const add = (kind: { kind: "photo"; photoId: string } | { kind: "text"; text: string } | { kind: "color"; color: string }, aspect: number, width: number): boolean => {
    const store = phoneStore();
    // Read again, because photos are added one after another.
    const now = store.items(id);
    const time = store.now();
    const item: Item = { id: store.newId(), boardId: id, ...openSpot(now), width, aspect, turn: 0, layer: topLayer(now), createdAt: time, updatedAt: time, ...kind };
    const added = edit({ before: [], after: [item] });
    if (added) setSelectedId(item.id);
    return added;
  };

  const addPhotos = async (pick: () => Promise<string[] | null>) => {
    setOpen(null);
    let failed = 0;
    let reason = "";
    try {
      const uris = await pick();
      if (!uris) return setOpen("camera denied");
      for (const [at, uri] of uris.entries()) {
        setAdding(uris.length === 1 ? "Adding your photo" : `Adding photo ${at + 1} of ${uris.length}`);
        try {
          const photo = phoneStore().addPhoto(await savePhoto(uri));
          if (!add({ kind: "photo", photoId: photo.id }, printAspect(photo), startWidth(printAspect(photo)))) break;
        } catch (error) {
          failed += 1;
          reason = explain(error);
        } finally {
          forgetPicked(uri);
        }
      }
      if (failed > 0) setProblem(uris.length === 1 ? reason : `${failed} of ${uris.length} photos could not be added. ${reason}`);
    } catch {
      setProblem("Your photos could not be opened. Try again.");
    } finally {
      setAdding(null);
    }
  };

  const layer = (move: LayerMove) => {
    const moved = selected && moveLayer(items, selected.id, move);
    if (moved && edit(moved)) AccessibilityInfo.announceForAccessibility(move === "forward" ? "Moved forward" : "Moved backward");
  };
  const remove = () => {
    if (!selected || !edit({ before: [selected], after: [] })) return;
    setSelectedId(null);
    setAdjusting(false);
    AccessibilityInfo.announceForAccessibility("Deleted. Undo is at the top.");
  };
  const close = () => setOpen(null);

  if (!board) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: c.background }]}>
        <Message problem title="This board is gone" body="It may have been deleted." action="Go to your boards" onAction={() => router.dismissTo("/")} />
      </SafeAreaView>
    );
  }

  const tools = !selected ? (
    <>
      <IconButton showLabel icon="image" label="Photo" hint="Adds photos to the board" disabled={adding !== null} onPress={() => setOpen("photo")} />
      <IconButton showLabel icon="type" label="Text" hint="Adds a text card" onPress={() => setOpen("text")} />
      <IconButton showLabel icon="palette" label="Color" hint="Adds a color card" onPress={() => setOpen("color")} />
    </>
  ) : (
    <>
      {goals.has(selected.id)
        ? <IconButton showLabel icon="target" label="Open goal" onPress={() => openGoal(selected.id)} />
        : <IconButton showLabel icon="target" label="Make goal" hint="Adds a goal and steps to it" onPress={() => setOpen("goal")} />}
      {selected.kind !== "photo" && <IconButton showLabel icon="pencil" label="Edit" onPress={() => setOpen("edit")} />}
      <IconButton showLabel icon="move" label="Adjust" hint="Shows buttons to move, resize, turn, and layer it" onPress={() => setAdjusting(true)} />
      <IconButton showLabel icon="trash-2" label="Delete" onPress={remove} />
      <IconButton showLabel icon="check" label="Done" onPress={() => setSelectedId(null)} />
    </>
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <IconButton icon="chevron-left" label="Your boards" onPress={() => router.back()} />
        <Text accessibilityRole="header" numberOfLines={1} style={[type.heading, styles.title, { color: c.text }]}>{board.title}</Text>
        <IconButton icon="undo-2" label="Undo" disabled={!canUndo} onPress={undo} />
        <IconButton icon="list-tree" label="List what is on this board" disabled={items.length === 0} onPress={() => setOpen("items")} />
      </View>

      <View style={styles.middle}>
        {/* The extra buttons cover the bottom of the board, so an item there is shown higher up. */}
        <View style={[styles.screen, selected && adjusting && selected.y > 0.5 && styles.raised]}>
          <Stage label={items.length === 0 ? "Empty board" : board.title} focus={selected} onPressEmpty={pressEmpty}>
            {(page, zoom, zoomed) => (
              <>
                {items.length === 0 && (
                  <View pointerEvents="none" style={styles.empty}>
                    <Text style={[type.heading, styles.center, { color: c.text }]}>This board is empty</Text>
                    <Text style={[type.body, styles.center, { color: c.text }]}>Add a photo of something you want this year.</Text>
                  </View>
                )}
                {items.map((item) => (
                  <BoardItem
                    key={item.id} item={item} photo={item.kind === "photo" ? photos.get(item.photoId) : undefined} goal={goals.get(item.id)} label={nameOf(item, items, goals.get(item.id))} page={page} zoom={zoom} close={zoomed > 1.5} clock={clock}
                    selected={item.id === selectedId} failures={failures} onPress={press} onPickUp={pickUp} onPlace={place}
                  />
                ))}
              </>
            )}
          </Stage>
        </View>
        <View pointerEvents="box-none" style={styles.notices}>
          {adding && <Notice kind="working" text={adding} />}
          {problem && <Notice kind="problem" text={problem} onClose={() => setProblem(null)} />}
        </View>
      </View>
      <View style={[styles.tools, { borderColor: c.divider }]}>{tools}</View>

      {selected && adjusting && (
        <SafeAreaView edges={["bottom"]} style={[styles.adjust, { backgroundColor: c.background, borderColor: c.divider }]}>
          <View style={styles.row}>
            <IconButton showLabel icon="arrow-left" label="Left" disabled={selected.x <= 0} onPress={() => change(selected, { x: selected.x - STEP })} />
            <IconButton showLabel icon="arrow-right" label="Right" disabled={selected.x >= 1} onPress={() => change(selected, { x: selected.x + STEP })} />
            <IconButton showLabel icon="arrow-up" label="Up" disabled={selected.y <= 0} onPress={() => change(selected, { y: selected.y - STEP / 2 })} />
            <IconButton showLabel icon="arrow-down" label="Down" disabled={selected.y >= 1} onPress={() => change(selected, { y: selected.y + STEP / 2 })} />
            <IconButton showLabel icon="bring-to-front" label="Forward" disabled={!moveLayer(items, selected.id, "forward")} onPress={() => layer("forward")} />
            <IconButton showLabel icon="send-to-back" label="Backward" disabled={!moveLayer(items, selected.id, "backward")} onPress={() => layer("backward")} />
          </View>
          <View style={styles.row}>
            <IconButton showLabel icon="minus" label="Smaller" disabled={selected.width <= MIN_WIDTH} onPress={() => change(selected, { width: selected.width / 1.1 })} />
            <IconButton showLabel icon="plus" label="Bigger" disabled={selected.width >= MAX_WIDTH} onPress={() => change(selected, { width: selected.width * 1.1 })} />
            <IconButton showLabel icon="rotate-ccw" label="Turn left" onPress={() => change(selected, { turn: selected.turn - TURN })} />
            <IconButton showLabel icon="rotate-cw" label="Turn right" onPress={() => change(selected, { turn: selected.turn + TURN })} />
            <IconButton showLabel icon="check" label="Done" onPress={() => setAdjusting(false)} />
          </View>
        </SafeAreaView>
      )}

      {open === "photo" && <PhotoSheet onGallery={() => void addPhotos(fromGallery)} onCamera={() => void addPhotos(fromCamera)} onClose={close} />}
      {open === "camera denied" && <CameraDeniedSheet onGallery={() => void addPhotos(fromGallery)} onClose={close} />}
      {open === "items" && <ItemsSheet items={items} photos={photos} goals={goals} onClose={close} onPick={(itemId) => { setSelectedId(itemId); close(); }} />}
      {open === "goal" && selected && (
        <GoalSheet title="Make this a goal" action="Save goal" start={{ title: selected.kind === "text" ? selected.text.replace(/\s+/g, " ").slice(0, MAX_GOAL_TITLE) : "", reason: "", target: null }} onClose={close}
          onSave={(words) => { phoneStore().makeGoal(selected.id, words); close(); openGoal(selected.id); }} />
      )}
      {open === "text" && (
        <TextSheet title="Add text" label="What do you want to remember?" action="Add text" lines={3} limit={MAX_TEXT} onClose={close}
          onSave={(words) => { const text = cleanText(words); if (add({ kind: "text", text }, textAspect(text), 0.4)) close(); }} />
      )}
      {open === "color" && <ColorSheet title="Add a color card" onClose={close} onPick={(color) => { if (add({ kind: "color", color }, 1.25, 0.28)) close(); }} />}
      {open === "edit" && selected?.kind === "text" && (
        <TextSheet title="Edit text" label="Text" start={selected.text} action="Save text" lines={3} limit={MAX_TEXT} onClose={close}
          onSave={(words) => { const text = cleanText(words); change(selected, { text, aspect: textAspect(text) }); close(); }} />
      )}
      {open === "edit" && selected?.kind === "color" && <ColorSheet title="Change the color" current={selected.color} onClose={close} onPick={(color) => { change(selected, { color }); close(); }} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.s, minHeight: 56 },
  middle: { flex: 1, overflow: "hidden" },
  raised: { transform: [{ translateY: -68 }] },
  // Over the board, so the page keeps its size.
  notices: { position: "absolute", left: 0, right: 0, bottom: 0 },
  title: { flex: 1, paddingHorizontal: space.xs },
  tools: { flexDirection: "row", paddingHorizontal: space.s, paddingVertical: space.xs, borderTopWidth: StyleSheet.hairlineWidth, minHeight: 68 },
  adjust: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.s, paddingVertical: space.xs, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row" },
  empty: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", padding: space.xl, gap: space.s },
  center: { textAlign: "center" },
});
