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
         (id, currency_code, currency_symbol, theme_mode, has_seen_intro, notifications_prompted, reduced_motion, profile_name, profile_bio, profile_avatar, daily_quotes_enabled, festival_theme_enabled, updated_at)
         VALUES (1, 'INR', '₹', 'light', 0, 0, 0, '', '', 'classic', 1, 1, ?);`,
        [now]
      );
    });
  } else if (meta.version < SCHEMA_VERSION) {
    // Non-destructive v2/v3/v4 migrations: add optional local profile, daily quotes, and festival theme columns.
    const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(app_settings);');
    const names = new Set(cols.map((c) => c.name));
    if (meta.version < 2) {
      if (!names.has('profile_name')) {
        await db.execAsync("ALTER TABLE app_settings ADD COLUMN profile_name TEXT NOT NULL DEFAULT '';");
      }
      if (!names.has('profile_bio')) {
        await db.execAsync("ALTER TABLE app_settings ADD COLUMN profile_bio TEXT NOT NULL DEFAULT '';");
      }
      if (!names.has('profile_avatar')) {
        await db.execAsync("ALTER TABLE app_settings ADD COLUMN profile_avatar TEXT NOT NULL DEFAULT 'classic';");
      }
    }
    if (meta.version < 3) {
      if (!names.has('daily_quotes_enabled')) {
        await db.execAsync('ALTER TABLE app_settings ADD COLUMN daily_quotes_enabled INTEGER NOT NULL DEFAULT 1;');
      }
    }
    if (meta.version < 4) {
      if (!names.has('festival_theme_enabled')) {
        await db.execAsync('ALTER TABLE app_settings ADD COLUMN festival_theme_enabled INTEGER NOT NULL DEFAULT 1;');
      }
    }
    await db.runAsync('UPDATE schema_meta SET version = ?, updated_at = ? WHERE id = 1;', [SCHEMA_VERSION, now]);
  }

  return db;
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
