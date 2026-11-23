import AsyncStorage from '@react-native-async-storage/async-storage';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

const DATABASE_NAME = 'collecta-offline.db';
const TABLE_NAME = 'offline_storage';

let databasePromise: Promise<SQLiteDatabase> | null = null;

async function migrateLegacyStorage(database: SQLiteDatabase): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) =>
    key.startsWith('@COLLECTA/')
  );

  if (keys.length === 0) return;

  const entries = await AsyncStorage.multiGet(keys);

  await database.withTransactionAsync(async () => {
    for (const [key, value] of entries) {
      if (value !== null) {
        await database.runAsync(
          `INSERT OR IGNORE INTO ${TABLE_NAME} (key, value) VALUES (?, ?)`,
          key,
          value
        );
      }
    }
  });

  const migratedKeys = entries
    .filter(([, value]) => value !== null)
    .map(([key]) => key);

  if (migratedKeys.length > 0) {
    await AsyncStorage.multiRemove(migratedKeys);
  }
}

async function initializeDatabase(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync(DATABASE_NAME);

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  await migrateLegacyStorage(database);

  return database;
}

function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initializeDatabase().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}

export async function lireValeurLocale(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }

  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    `SELECT value FROM ${TABLE_NAME} WHERE key = ?`,
    key
  );

  return row?.value ?? null;
}

export async function enregistrerValeurLocale(
  key: string,
  value: string
): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }

  const database = await getDatabase();
  await database.runAsync(
    `INSERT INTO ${TABLE_NAME} (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value
  );
}
