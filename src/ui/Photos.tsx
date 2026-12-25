import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { choose, confirm, errorText, notify } from '../lib/dialog';
import { photoUri, pickPhotos, type PhotoSource } from '../lib/media';
import { Icon, T } from './kit';
import { useTheme } from './theme';

export const MAX_PHOTOS = 6;

export function Photos({ names, onChange }: { names: string[]; onChange?: (names: string[]) => void }) {
  const t = useTheme();
  const [busy, setBusy] = useState(false);
  const add = async () => {
    const source = await choose<PhotoSource>('Add photos', [
      { value: 'camera', label: 'Take a photo' },
      { value: 'library', label: 'Choose from library' },
    ]);
    if (!source) return;
    setBusy(true);
    try {
      const { photos, blocked } = await pickPhotos(source, MAX_PHOTOS - names.length);
      if (blocked) {
        if (await confirm('Camera is off for Haulworth', 'Turn it on in Settings to photograph the junk.', 'Open Settings')) {
          await Linking.openSettings();
        }
      } else if (photos.length) onChange?.([...names, ...photos]);
    } catch (e) {
      notify("Couldn't add that photo", errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const tile = { width: 98, height: 98, borderRadius: 10 };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {names.map((n, i) => (
        <View key={n}>
          <Image source={{ uri: photoUri(n) }} style={tile} contentFit="cover" accessibilityLabel={`Job photo ${i + 1}`} />
          {onChange ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} hitSlop={8}
              onPress={() => onChange(names.filter((x) => x !== n))}
              style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={12} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>
      ))}
      {onChange && names.length < MAX_PHOTOS ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Add photos" disabled={busy} onPress={add}
          style={[tile, { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.muted, alignItems: 'center', justifyContent: 'center', gap: 4, opacity: busy ? 0.5 : 1 }]}>
          <Icon name="camera" size={22} color={t.tint} />
          <T v="smallStrong" color={t.tint} maxFontSizeMultiplier={1.2}>{busy ? 'Adding' : 'Add'}</T>
        </Pressable>
      ) : null}
    </View>
  );
}
