/** Session storage on phones: the iOS Keychain / Android Keystore. */
import * as SecureStore from "expo-secure-store";

export const storage = {
  get: (key: string) => SecureStore.getItemAsync(key),
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  remove: (key: string) => SecureStore.deleteItemAsync(key),
};
