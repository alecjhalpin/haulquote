import * as ImagePicker from 'expo-image-picker';
import type { PhotoSource, PickResult } from './media';

/** Browser stand-in for screen tests: photos are kept as data URIs. */
export async function pickPhotos(_source: PhotoSource, limit: number): Promise<PickResult> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true });
  return { photos: r.canceled ? [] : r.assets.slice(0, limit).map((a) => a.uri), blocked: false };
}
export const photoUri = (name: string): string => name;
export const photoDataUri = async (name: string): Promise<string | null> => name;
export const deletePhotos = (_names: string[]): void => undefined;
