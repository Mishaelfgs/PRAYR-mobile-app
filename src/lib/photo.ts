import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const SIZE = 512;

/**
 * Lets the person choose one photo, and returns it as a small square JPEG (base64), or null if
 * they changed their mind. Redrawing it also leaves behind hidden details such as its location.
 */
export async function choosePhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1] });
  const photo = result.canceled ? undefined : result.assets[0];
  if (!photo) return null;
  try {
    // Measured from the picture itself: the size the picker reports can be wrong after cropping.
    const original = await ImageManipulator.manipulate(photo.uri).renderAsync();
    const side = Math.min(original.width, original.height);
    const square = await ImageManipulator.manipulate(original)
      .crop({
        originX: Math.floor((original.width - side) / 2),
        originY: Math.floor((original.height - side) / 2),
        width: side,
        height: side,
      })
      .resize({ width: SIZE, height: SIZE })
      .renderAsync();
    const { base64 } = await square.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (!base64) throw new Error('No image data');
    return base64.replace(/^data:[^,]*,/, '');
  } catch {
    throw Object.assign(new Error('The chosen photo could not be read'), { code: 'photo_unreadable' });
  }
}
