import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking, Share } from 'react-native';

const inCache = (name: string): File => {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  return file;
};

const MARGIN = 44;

export async function makePdf(html: string, file: File): Promise<void> {
  // US Letter at 72 points per inch. iOS takes margins here and ignores the ones in CSS.
  const { uri } = await Print.printToFileAsync({
    html, width: 612, height: 792, margins: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
  });
  await new File(uri).move(file);
}

export async function sharePdf(html: string, name: string): Promise<void> {
  const file = inCache(name);
  await makePdf(html, file);
  await Sharing.shareAsync(file.uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
}

/** Opens Messages with the text filled in, or the share sheet when there is no number. */
export async function sendText(message: string, phone: string): Promise<void> {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.length >= 7) {
    try {
      await Linking.openURL(`sms:${digits}&body=${encodeURIComponent(message)}`);
      return;
    } catch {
      // No Messages app on this device: fall through to the share sheet.
    }
  }
  await Share.share({ message });
}

export async function shareFile(name: string, contents: string, mimeType: string, uti: string): Promise<void> {
  const file = inCache(name);
  await file.write(contents);
  await Sharing.shareAsync(file.uri, { mimeType, UTI: uti });
}

export async function pickTextFile(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  const asset = r.canceled ? undefined : r.assets[0];
  return asset ? new File(asset.uri).text() : null;
}

export const openMaps = (address: string): Promise<unknown> =>
  Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(address)}`);
export const callPhone = (phone: string): Promise<unknown> =>
  Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);

/** Screen tests only: leaves a finished PDF where the test can pick it up. */
export async function samplePdf(html: string): Promise<void> {
  const file = new File(Paths.document, 'sample-quote.pdf');
  if (file.exists) file.delete();
  await makePdf(html, file);
}
