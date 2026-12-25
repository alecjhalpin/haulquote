import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { newId } from './id';

const folder = () => new Directory(Paths.document, 'photos');

export type PhotoSource = 'camera' | 'library';
export type PickResult = { photos: string[]; blocked: boolean };

/** Copies picked photos into the app, scaled down so quotes stay small enough to text. */
export async function pickPhotos(source: PhotoSource, limit: number): Promise<PickResult> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return { photos: [], blocked: true };
  }
  // The photo library picker runs outside the app, so it needs no permission.
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: limit,
        });
  if (result.canceled) return { photos: [], blocked: false };

  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true });
  const photos: string[] = [];
  for (const asset of result.assets.slice(0, limit)) {
    const wide = asset.width >= asset.height;
    const image = await ImageManipulator.manipulate(asset.uri)
      .resize(wide ? { width: Math.min(1400, asset.width) } : { height: Math.min(1400, asset.height) })
      .renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 });
    const name = `${newId()}.jpg`;
    await new File(saved.uri).move(new File(dir, name));
    photos.push(name);
  }
  return { photos, blocked: false };
}

export const photoUri = (name: string): string => new File(folder(), name).uri;

export async function photoDataUri(name: string): Promise<string | null> {
  const file = new File(folder(), name);
  return file.exists ? `data:image/jpeg;base64,${await file.base64()}` : null;
}

export function deletePhotos(names: string[]): void {
  for (const name of names) {
    const file = new File(folder(), name);
    if (file.exists) file.delete();
  }
}
