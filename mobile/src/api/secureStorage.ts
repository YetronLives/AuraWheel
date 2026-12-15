import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The keychain is unreliable for values over ~2 KB, and a Supabase session is
// usually larger, so values are split across numbered entries.
const CHUNK_SIZE = 1800;

const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');
const countKey = (key: string) => `${safeKey(key)}.count`;
const chunkKey = (key: string, index: number) => `${safeKey(key)}.${index}`;

async function readChunks(key: string): Promise<string | null> {
  const count = Number(await SecureStore.getItemAsync(countKey(key)));
  if (!count) return null;
  const parts = await Promise.all(
    Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(chunkKey(key, i)))
  );
  if (parts.some((part) => part == null)) return null;
  return parts.join('');
}

async function removeChunks(key: string, from = 0): Promise<void> {
  const count = Number(await SecureStore.getItemAsync(countKey(key))) || 0;
  for (let i = from; i < count; i += 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, i));
  }
  if (from === 0) await SecureStore.deleteItemAsync(countKey(key));
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const value = await readChunks(key);
    if (value != null) return value;

    // Sessions saved by earlier builds lived in AsyncStorage; move them over once.
    const legacy = await AsyncStorage.getItem(key);
    if (legacy != null) {
      await secureStorage.setItem(key, legacy);
      await AsyncStorage.removeItem(key);
    }
    return legacy;
  },

  async setItem(key: string, value: string): Promise<void> {
    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }
    await removeChunks(key, chunks.length);
    for (let i = 0; i < chunks.length; i += 1) {
      await SecureStore.setItemAsync(chunkKey(key, i), chunks[i]);
    }
    await SecureStore.setItemAsync(countKey(key), String(chunks.length));
  },

  async removeItem(key: string): Promise<void> {
    await removeChunks(key);
    await AsyncStorage.removeItem(key);
  },
};
