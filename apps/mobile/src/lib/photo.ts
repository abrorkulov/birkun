import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Pick a photo from the library and return it as a compact JPEG data: URL, ready to send to the API
 * (avatars, chat photos, dispute receipts). The image is downscaled so the longest side is `max` px.
 * Returns null if the user cancelled or denied access.
 */
export async function pickPhoto({ max = 900, quality = 0.62, square = false }: { max?: number; quality?: number; square?: boolean } = {}): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted && perm.canAskAgain === false) return null;
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
    quality: 1,
  });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  const w = a.width || max;
  const h = a.height || max;
  const k = Math.min(1, max / Math.max(w, h));
  const ctx = ImageManipulator.manipulate(a.uri);
  if (k < 1) ctx.resize(w >= h ? { width: Math.round(w * k) } : { height: Math.round(h * k) });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ base64: true, compress: quality, format: SaveFormat.JPEG });
  return out.base64 ? `data:image/jpeg;base64,${out.base64}` : null;
}
