import Storage from 'expo-sqlite/kv-store';

/**
 * SQLite lives in the app's Documents folder, so iCloud and computer backups
 * include it. (React Native's AsyncStorage is excluded from backups by default.)
 */
export const db = {
  get: (key: string): string | null => Storage.getItemSync(key),
  set: (key: string, value: string): void => Storage.setItemSync(key, value),
  remove: (key: string): void => {
    Storage.removeItemSync(key);
  },
  keys: (): string[] => Storage.getAllKeysSync(),
};
