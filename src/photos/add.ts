import { File, Paths } from "expo-file-system";
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from "expo-image-picker";

const MOST_AT_ONCE = 10;

/** Asks for photos from the gallery. Android and iOS show their own picker, so no permission is needed. */
export async function fromGallery(): Promise<string[]> {
  const picked = await launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: MOST_AT_ONCE, orderedSelection: true, quality: 1 });
  return picked.assets?.slice(0, MOST_AT_ONCE).map((a) => a.uri) ?? [];
}

/** Takes one photo, or returns null when the camera is not allowed. */
export async function fromCamera(): Promise<string[] | null> {
  const permission = await requestCameraPermissionsAsync();
  if (!permission.granted) return null;
  const taken = await launchCameraAsync({ mediaTypes: ["images"], quality: 1 });
  return taken.assets?.map((a) => a.uri) ?? [];
}

/** The picker leaves a full copy behind, with its location. It is deleted once the app has its own copy. */
export function forgetPicked(uri: string): void {
  if (!uri.startsWith(Paths.cache.uri)) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}
