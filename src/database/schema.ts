// Versioned local SQLite schema and default category definitions for Pennu.
// Strictly NO fake sample transactions — only default categories, settings, and budget row.

export const SCHEMA_VERSION = 4;

export interface DefaultCategorySeed {
  id: string;
  name: string;
  type: 'expense' | 'income';
  icon: string;
  color: string;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  // Expense categories
  { id: 'cat_food', name: 'Food', type: 'expense', icon: 'restaurant-outline', color: '#F29E4C', sortOrder: 1 },
  { id: 'cat_travel', name: 'Travel', type: 'expense', icon: 'bus-outline', color: '#A9C7E8', sortOrder: 2 },
  { id: 'cat_shopping', name: 'Shopping', type: 'expense', icon: 'bag-outline', color: '#F4D35E', sortOrder: 3 },
  { id: 'cat_groceries', name: 'Groceries', type: 'expense', icon: 'cart-outline', color: '#B8D8C0', sortOrder: 4 },
  { id: 'cat_health', name: 'Health', type: 'expense', icon: 'medkit-outline', color: '#E8A59E', sortOrder: 5 },
  { id: 'cat_education', name: 'Education', type: 'expense', icon: 'book-outline', color: '#B8C4E8', sortOrder: 6 },
  { id: 'cat_entertainment', name: 'Entertainment', type: 'expense', icon: 'film-outline', color: '#F4C995', sortOrder: 7 },
  { id: 'cat_bills', name: 'Bills', type: 'expense', icon: 'receipt-outline', color: '#D9C8A9', sortOrder: 8 },
  { id: 'cat_personal', name: 'Personal', type: 'expense', icon: 'person-outline', color: '#C5D8CE', sortOrder: 9 },
  { id: 'cat_other_exp', name: 'Other', type: 'expense', icon: 'ellipsis-horizontal-circle-outline', color: '#D8D1C4', sortOrder: 10 },
  // Income categories
  { id: 'cat_salary', name: 'Salary', type: 'income', icon: 'briefcase-outline', color: '#B8D8C0', sortOrder: 1 },
  { id: 'cat_internship', name: 'Internship', type: 'income', icon: 'school-outline', color: '#A9C7E8', sortOrder: 2 },
  { id: 'cat_freelance', name: 'Freelance', type: 'income', icon: 'laptop-outline', color: '#F4D35E', sortOrder: 3 },
  { id: 'cat_gift', name: 'Gift', type: 'income', icon: 'gift-outline', color: '#F2B8B0', sortOrder: 4 },
  { id: 'cat_other_inc', name: 'Other', type: 'income', icon: 'cash-outline', color: '#D8D1C4', sortOrder: 5 },
];

export const MIGRATION_V1_SQL = `
CREATE TABLE IF NOT EXISTS schema_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  category_id TEXT,
  category_name TEXT NOT NULL,
  category_icon TEXT NOT NULL,
  category_color TEXT NOT NULL,
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'UPI',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_type_date ON transactions(type, date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(category_id);

CREATE TABLE IF NOT EXISTS budget_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  daily_limit_paise INTEGER,
  daily_enabled INTEGER NOT NULL DEFAULT 0,
  weekly_limit_paise INTEGER,
  weekly_enabled INTEGER NOT NULL DEFAULT 0,
  warning_threshold_pct INTEGER NOT NULL DEFAULT 80,
  first_day_of_week INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS calendar_events (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  time TEXT,
  all_day INTEGER NOT NULL DEFAULT 1,
  event_type TEXT NOT NULL CHECK (event_type IN ('birthday', 'appointment', 'event', 'deadline', 'task', 'reminder')),
  reminder_enabled INTEGER NOT NULL DEFAULT 1,
  lead_time_minutes INTEGER NOT NULL DEFAULT 0,
  repeat_rule TEXT NOT NULL CHECK (repeat_rule IN ('none', 'daily', 'weekly', 'monthly', 'yearly')) DEFAULT 'none',
  completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_date ON calendar_events(date ASC);

CREATE TABLE IF NOT EXISTS scheduled_notifications (
  id TEXT PRIMARY KEY NOT NULL,
  event_id TEXT NOT NULL,
  notification_id TEXT NOT NULL,
  trigger_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (event_id) REFERENCES calendar_events(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sched_event ON scheduled_notifications(event_id);

CREATE TABLE IF NOT EXISTS savings_goals (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  target_paise INTEGER NOT NULL CHECK (target_paise > 0),
  current_paise INTEGER NOT NULL DEFAULT 0 CHECK (current_paise >= 0),
  target_date TEXT,
  note TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#B8D8C0',
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS savings_goal_entries (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('deposit', 'withdraw')),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_goal_entries_goal ON savings_goal_entries(goal_id, date DESC);

CREATE TABLE IF NOT EXISTS quick_notes (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  pinned INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#FFFDF7',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recurring_expenses (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  category_id TEXT,
  category_name TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  next_date TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'UPI',
  enabled INTEGER NOT NULL DEFAULT 1,
  auto_record INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  currency_code TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  theme_mode TEXT NOT NULL DEFAULT 'light' CHECK (theme_mode IN ('light', 'dark')),
  has_seen_intro INTEGER NOT NULL DEFAULT 0,
  notifications_prompted INTEGER NOT NULL DEFAULT 0,
  reduced_motion INTEGER NOT NULL DEFAULT 0,
  profile_name TEXT NOT NULL DEFAULT '',
  profile_bio TEXT NOT NULL DEFAULT '',
  profile_avatar TEXT NOT NULL DEFAULT 'classic',
  daily_quotes_enabled INTEGER NOT NULL DEFAULT 1,
  festival_theme_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
`;
