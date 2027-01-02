import { ImageFormat, Skia } from "@shopify/react-native-skia";
import { randomUUID } from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { ImageManipulator, type ImageRef, SaveFormat } from "expo-image-manipulator";
import { HuewakeError } from "@/data/db";
import type { Photo } from "@/data/store";

const LONG_SIDE = 2048;
const BOARD_SIDE = 768;
// Gray, flat, and slightly bright: how a goal looks before its first step.
const GRAY = (() => {
  const k = 0.62, lift = 0.29;
  const row = [k * 0.2126, k * 0.7152, k * 0.0722, 0, lift];
  return [...row, ...row, ...row, 0, 0, 0, 1, 0];
})();

const folder = new Directory(Paths.document, "photos");
const unfinished = new Directory(Paths.cache, "adding");
// Where the picker and the resizer leave full copies if the app stops halfway.
const leftovers = ["ImagePicker", "ImageManipulator"].map((name) => new Directory(Paths.cache, name));

/** Each photo is saved three times: large for a goal's own screen, small for boards, and small in gray. */
const copies = (file: string) => ({ large: file, board: file.replace(/\.jpg$/, ".board.jpg"), gray: file.replace(/\.jpg$/, ".gray.jpg") });
export type Size = keyof ReturnType<typeof copies>;
export const photoUri = (file: string, size: Size): string => new File(folder, copies(file)[size]).uri;

async function resized(source: ImageRef, side: number): Promise<ImageRef> {
  const { width, height } = source;
  const scale = side / Math.max(width, height);
  const work = ImageManipulator.manipulate(source);
  if (scale < 1) work.resize({ width: Math.round(width * scale), height: Math.round(height * scale) });
  return work.renderAsync();
}

/** Saving draws the picture again, so its location and camera details are left behind. */
async function save(image: ImageRef, to: File): Promise<void> {
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  await new File(saved.uri).move(to);
}

async function makeGray(from: File, to: File): Promise<void> {
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(await from.bytes()));
  const surface = image && Skia.Surface.Make(image.width(), image.height());
  if (!image || !surface) throw new Error("The gray copy could not be drawn");
  const paint = Skia.Paint();
  paint.setColorFilter(Skia.ColorFilter.MakeMatrix(GRAY));
  surface.getCanvas().drawImage(image, 0, 0, paint);
  to.writeSync(surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 82));
  surface.dispose();
  image.dispose();
}

/** Copies a chosen picture into the app. The files are complete before this returns. */
export async function savePhoto(uri: string): Promise<Omit<Photo, "id">> {
  const file = `${randomUUID()}.jpg`;
  const names = copies(file);
  unfinished.create({ intermediates: true, idempotent: true });
  folder.create({ intermediates: true, idempotent: true });
  const temporary = (size: Size) => new File(unfinished, names[size]);
  // A full picture can take 200 MB of memory, so each one is let go as soon as the next is ready.
  const open: ImageRef[] = [];
  const keep = (image: ImageRef) => {
    open.push(image);
    return image;
  };
  try {
    const original = keep(await ImageManipulator.manipulate(uri).renderAsync());
    const large = keep(await resized(original, LONG_SIDE));
    open.shift()?.release(); // The original
    await save(large, temporary("large"));
    const board = keep(await resized(large, BOARD_SIDE));
    await save(board, temporary("board"));
    const size = { width: large.width, height: large.height };
    await makeGray(temporary("board"), temporary("gray"));
    for (const name of ["gray", "board", "large"] as const) await temporary(name).move(new File(folder, names[name]));
    return { file, ...size };
  } catch (cause) {
    throw new HuewakeError("This picture could not be added. It may be damaged, or your phone may be out of space.", { cause });
  } finally {
    for (const image of open) image.release();
  }
}

/** Deletes files that no board needs, and anything left from an interrupted addition. Only when the app starts. */
export function clearUnused(needed: Set<string>): void {
  for (const temporary of [unfinished, ...leftovers]) if (temporary.exists) temporary.delete();
  if (!folder.exists) return;
  const keep = new Set([...needed].flatMap((file) => Object.values(copies(file))));
  for (const entry of folder.list()) if (entry instanceof File && !keep.has(entry.name)) entry.delete();
}
