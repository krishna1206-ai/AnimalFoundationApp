import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

const BUCKET = 'post-images';
const MAX_BYTES = 5 * 1024 * 1024;

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/**
 * Let the admin pick a photo, upload it to Supabase Storage and return its public URL.
 * Returns null if the admin cancels. Throws with a readable message on failure.
 */
export async function pickAndUploadImage(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    base64: true,
    quality: 0.8,
  });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  if (!asset.base64) throw new Error('Could not read the selected image.');

  const mime = asset.mimeType ?? 'image/jpeg';
  if (!/^image\/(jpeg|png|webp|gif)$/.test(mime)) throw new Error('Please choose a JPG, PNG, WEBP or GIF image.');
  const bytes = base64ToBytes(asset.base64);
  if (bytes.byteLength > MAX_BYTES) throw new Error('Image is larger than 5 MB. Please choose a smaller one.');

  // Demo mode (no backend): use the picked image directly so the editor still works.
  if (!supabase) return asset.uri;

  const ext = mime.split('/')[1].replace('jpeg', 'jpg');
  const path = `${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    contentType: mime,
    upsert: false,
  });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
