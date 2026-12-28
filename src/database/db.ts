import * as SQLite from 'expo-sqlite';
import { DEFAULT_CATEGORIES, MIGRATION_V1_SQL, SCHEMA_VERSION } from './schema';

const DB_NAME = 'pennu.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = initDatabase();
  }
  return dbPromise;
}

async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  await db.execAsync(MIGRATION_V1_SQL);

  const meta = await db.getFirstAsync<{ version: number }>('SELECT version FROM schema_meta WHERE id = 1;');
  const now = new Date().toISOString();

  if (!meta) {
    await db.withTransactionAsync(async () => {
      await db.runAsync('INSERT INTO schema_meta (id, version, updated_at) VALUES (1, ?, ?);', [SCHEMA_VERSION, now]);

      // Seed default categories (never fake transactions!)
      for (const cat of DEFAULT_CATEGORIES) {
        await db.runAsync(
          `INSERT OR IGNORE INTO categories (id, name, type, icon, color, is_default, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?);`,
          [cat.id, cat.name, cat.type, cat.icon, cat.color, cat.sortOrder, now, now]
        );
      }

      // Default budget settings row (limits unset until user chooses them)
      await db.runAsync(
        `INSERT OR IGNORE INTO budget_settings
         (id, daily_limit_paise, daily_enabled, weekly_limit_paise, weekly_enabled, warning_threshold_pct, first_day_of_week, updated_at)
         VALUES (1, NULL, 0, NULL, 0, 80, 1, ?);`,
        [now]
      );

      // Default app settings row (INR / ₹, light theme)
      await db.runAsync(
        `INSERT OR IGNORE INTO app_settings
         (id, currency_code, currency_symbol, theme_mode, has_seen_intro, notifications_prompted, reduced_motion, updated_at)
         VALUES (1, 'INR', '₹', 'light', 0, 0, 0, ?);`,
        [now]
      );
    });
  } else if (meta.version < SCHEMA_VERSION) {
    // Future schema migrations go here safely without dropping user data.
    await db.runAsync('UPDATE schema_meta SET version = ?, updated_at = ? WHERE id = 1;', [SCHEMA_VERSION, now]);
  }

  return db;
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
