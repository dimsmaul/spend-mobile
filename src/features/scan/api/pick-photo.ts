import * as ImagePicker from 'expo-image-picker';

/** Chooses a photo from the gallery. Null when the user backs out. */
export async function pickFromGallery(): Promise<string | null> {
  // Full quality: small receipt print is hard to read from a compressed photo.
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 1 });
  return result.canceled ? null : result.assets[0].uri;
}
