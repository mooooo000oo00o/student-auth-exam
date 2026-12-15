import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const isWeb = Platform.OS === "web";

const memoryStorage = new Map<string, string>();

export async function getSecureValue(key: string): Promise<string | null> {
  if (isWeb) {
    return globalThis.localStorage?.getItem(key) ?? memoryStorage.get(key) ?? null;
  }

  return SecureStore.getItemAsync(key);
}

export async function setSecureValue(key: string, value: string): Promise<void> {
  if (isWeb) {
    if (globalThis.localStorage) {
      globalThis.localStorage.setItem(key, value);
    } else {
      memoryStorage.set(key, value);
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

export async function deleteSecureValue(key: string): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.removeItem(key);
    memoryStorage.delete(key);
    return;
  }

  await SecureStore.deleteItemAsync(key);
}
