import type {
  AppSettings,
  BackupPayload,
  BudgetSettings,
  CalendarEvent,
  Category,
  QuickNote,
  RecurringExpense,
  SavingsGoal,
  SavingsGoalEntry,
  ScheduledNotificationRecord,
  Transaction,
  TransactionType,
} from '../types/models';
import { getDatabase, generateId } from './db';

const nowIso = () => new Date().toISOString();

// ==================== MAPPERS ====================

const mapCategory = (r: any): Category => ({
  id: r.id,
  name: r.name,
  type: r.type,
  icon: r.icon,
  color: r.color,
  isDefault: Boolean(r.is_default),
  sortOrder: r.sort_order ?? 0,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapTx = (r: any): Transaction => ({
  id: r.id,
  type: r.type,
  amountPaise: r.amount_paise,
  categoryId: r.category_id ?? null,
  categoryName: r.category_name,
  categoryIcon: r.category_icon,
  categoryColor: r.category_color,
  date: r.date,
  note: r.note ?? '',
  paymentMethod: r.payment_method ?? 'UPI',
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapBudget = (r: any): BudgetSettings => ({
  id: 1,
  dailyLimitPaise: r.daily_limit_paise ?? null,
  dailyEnabled: Boolean(r.daily_enabled),
  weeklyLimitPaise: r.weekly_limit_paise ?? null,
  weeklyEnabled: Boolean(r.weekly_enabled),
  warningThresholdPct: r.warning_threshold_pct ?? 80,
  firstDayOfWeek: r.first_day_of_week ?? 1,
  updatedAt: r.updated_at,
});

const mapEvent = (r: any): CalendarEvent => ({
  id: r.id,
  title: r.title,
  description: r.description ?? '',
  date: r.date,
  time: r.time ?? null,
  allDay: Boolean(r.all_day),
  eventType: r.event_type,
  reminderEnabled: Boolean(r.reminder_enabled),
  leadTimeMinutes: r.lead_time_minutes ?? 0,
  repeatRule: r.repeat_rule ?? 'none',
  completed: Boolean(r.completed),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapGoal = (r: any): SavingsGoal => ({
  id: r.id,
  name: r.name,
  targetPaise: r.target_paise,
  currentPaise: r.current_paise,
  targetDate: r.target_date ?? null,
  note: r.note ?? '',
  color: r.color ?? '#B8D8C0',
  completedAt: r.completed_at ?? null,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapGoalEntry = (r: any): SavingsGoalEntry => ({
  id: r.id,
  goalId: r.goal_id,
  type: r.type,
  amountPaise: r.amount_paise,
  date: r.date,
  note: r.note ?? '',
  createdAt: r.created_at,
});

const mapNote = (r: any): QuickNote => ({
  id: r.id,
  title: r.title,
  body: r.body ?? '',
  pinned: Boolean(r.pinned),
  color: r.color ?? '#FFFDF7',
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapRecurring = (r: any): RecurringExpense => ({
  id: r.id,
  title: r.title,
  amountPaise: r.amount_paise,
  categoryId: r.category_id ?? null,
  categoryName: r.category_name,
  frequency: r.frequency,
  nextDate: r.next_date,
  paymentMethod: r.payment_method ?? 'UPI',
  enabled: Boolean(r.enabled),
  autoRecord: Boolean(r.auto_record),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapSettings = (r: any): AppSettings => ({
  currencyCode: r.currency_code ?? 'INR',
  currencySymbol: r.currency_symbol ?? '₹',
  themeMode: r.theme_mode === 'dark' ? 'dark' : 'light',
  hasSeenIntro: Boolean(r.has_seen_intro),
  notificationsPrompted: Boolean(r.notifications_prompted),
  reducedMotion: Boolean(r.reduced_motion),
  profileName: r.profile_name ?? '',
  profileBio: r.profile_bio ?? '',
  profileAvatar:
    r.profile_avatar === 'mint' || r.profile_avatar === 'blue' || r.profile_avatar === 'orange'
      ? r.profile_avatar
      : 'classic',
  dailyQuotesEnabled: r.daily_quotes_enabled === undefined ? true : Boolean(r.daily_quotes_enabled),
  festivalThemeEnabled: r.festival_theme_enabled === undefined ? true : Boolean(r.festival_theme_enabled),
  updatedAt: r.updated_at,
});

// ==================== CATEGORIES ====================

export async function listCategories(type?: TransactionType): Promise<Category[]> {
  const db = await getDatabase();
  const rows = type
    ? await db.getAllAsync('SELECT * FROM categories WHERE type = ? ORDER BY sort_order ASC, name ASC;', [type])
    : await db.getAllAsync('SELECT * FROM categories ORDER BY type ASC, sort_order ASC, name ASC;');
  return rows.map(mapCategory);
}

export async function createCategory(input: { name: string; type: TransactionType; icon: string; color: string }): Promise<Category> {
  const db = await getDatabase();
  const id = generateId('cat');
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO categories (id, name, type, icon, color, is_default, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, 50, ?, ?);`,
    [id, input.name.trim(), input.type, input.icon, input.color, now, now]
  );
  const row = await db.getFirstAsync('SELECT * FROM categories WHERE id = ?;', [id]);
  return mapCategory(row);
}

export async function updateCategory(id: string, input: { name: string; icon: string; color: string }): Promise<void> {
  const db = await getDatabase();
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE categories SET name = ?, icon = ?, color = ?, updated_at = ? WHERE id = ?;',
      [input.name.trim(), input.icon, input.color, now, id]
    );
    // Keep snapshots fresh for linked historical transactions
    await db.runAsync(
      'UPDATE transactions SET category_name = ?, category_icon = ?, category_color = ?, updated_at = ? WHERE category_id = ?;',
      [input.name.trim(), input.icon, input.color, now, id]
    );
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDatabase();
  // Historical transactions keep their snapshot (category_name/icon/color); FK sets category_id = NULL.
  await db.runAsync('DELETE FROM categories WHERE id = ?;', [id]);
}

// ==================== TRANSACTIONS ====================

export async function listTransactions(): Promise<Transaction[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM transactions ORDER BY date DESC, created_at DESC;');
  return rows.map(mapTx);
}

export async function getTransactionById(id: string): Promise<Transaction | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM transactions WHERE id = ?;', [id]);
  return row ? mapTx(row) : null;
}

export async function createTransaction(input: {
  type: TransactionType;
  amountPaise: number;
  categoryId: string | null;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  date: string;
  note: string;
  paymentMethod: string;
}): Promise<Transaction> {
  if (!Number.isSafeInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Amount must be greater than zero.');
  }
  const db = await getDatabase();
  const id = generateId('tx');
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO transactions
     (id, type, amount_paise, category_id, category_name, category_icon, category_color, date, note, payment_method, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      input.type,
      input.amountPaise,
      input.categoryId,
      input.categoryName.trim() || 'Other',
      input.categoryIcon || 'ellipsis-horizontal-circle-outline',
      input.categoryColor || '#D8D1C4',
      input.date,
      input.note.trim(),
      input.paymentMethod || 'UPI',
      now,
      now,
    ]
  );
  const row = await db.getFirstAsync('SELECT * FROM transactions WHERE id = ?;', [id]);
  return mapTx(row);
}

export async function updateTransaction(
  id: string,
  input: {
    type: TransactionType;
    amountPaise: number;
    categoryId: string | null;
    categoryName: string;
    categoryIcon: string;
    categoryColor: string;
    date: string;
    note: string;
    paymentMethod: string;
  }
): Promise<Transaction> {
  if (!Number.isSafeInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Amount must be greater than zero.');
  }
  const db = await getDatabase();
  const now = nowIso();
  await db.runAsync(
    `UPDATE transactions
     SET type = ?, amount_paise = ?, category_id = ?, category_name = ?, category_icon = ?, category_color = ?,
         date = ?, note = ?, payment_method = ?, updated_at = ?
     WHERE id = ?;`,
    [
      input.type,
      input.amountPaise,
      input.categoryId,
      input.categoryName.trim() || 'Other',
      input.categoryIcon || 'ellipsis-horizontal-circle-outline',
      input.categoryColor || '#D8D1C4',
      input.date,
      input.note.trim(),
      input.paymentMethod || 'UPI',
      now,
      id,
    ]
  );
  const row = await db.getFirstAsync('SELECT * FROM transactions WHERE id = ?;', [id]);
  if (!row) throw new Error('Transaction not found.');
  return mapTx(row);
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?;', [id]);
}

// ==================== BUDGET SETTINGS ====================

export async function getBudgetSettings(): Promise<BudgetSettings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM budget_settings WHERE id = 1;');
  if (row) return mapBudget(row);
  const now = nowIso();
  return {
    id: 1,
    dailyLimitPaise: null,
    dailyEnabled: false,
    weeklyLimitPaise: null,
    weeklyEnabled: false,
    warningThresholdPct: 80,
    firstDayOfWeek: 1,
    updatedAt: now,
  };
}

export async function updateBudgetSettings(input: Partial<Omit<BudgetSettings, 'id' | 'updatedAt'>>): Promise<BudgetSettings> {
  const db = await getDatabase();
  const cur = await getBudgetSettings();
  const next: BudgetSettings = { ...cur, ...input, updatedAt: nowIso() };
  await db.runAsync(
    `UPDATE budget_settings
     SET daily_limit_paise = ?, daily_enabled = ?, weekly_limit_paise = ?, weekly_enabled = ?,
         warning_threshold_pct = ?, first_day_of_week = ?, updated_at = ?
     WHERE id = 1;`,
    [
      next.dailyLimitPaise,
      next.dailyEnabled ? 1 : 0,
      next.weeklyLimitPaise,
      next.weeklyEnabled ? 1 : 0,
      Math.max(10, Math.min(100, Math.round(next.warningThresholdPct))),
      Math.max(0, Math.min(6, Math.round(next.firstDayOfWeek))),
      next.updatedAt,
    ]
  );
  return next;
}

// ==================== CALENDAR EVENTS ====================

export async function listEvents(): Promise<CalendarEvent[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM calendar_events ORDER BY date ASC, time ASC, created_at ASC;');
  return rows.map(mapEvent);
}

export async function getEventById(id: string): Promise<CalendarEvent | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM calendar_events WHERE id = ?;', [id]);
  return row ? mapEvent(row) : null;
}

export async function createEvent(input: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<CalendarEvent> {
  const db = await getDatabase();
  const id = generateId('ev');
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO calendar_events
     (id, title, description, date, time, all_day, event_type, reminder_enabled, lead_time_minutes, repeat_rule, completed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      input.title.trim(),
      input.description.trim(),
      input.date,
      input.allDay ? null : input.time,
      input.allDay ? 1 : 0,
      input.eventType,
      input.reminderEnabled ? 1 : 0,
      input.leadTimeMinutes,
      input.repeatRule,
      input.completed ? 1 : 0,
      now,
      now,
    ]
  );
  const row = await db.getFirstAsync('SELECT * FROM calendar_events WHERE id = ?;', [id]);
  return mapEvent(row);
}

export async function updateEvent(id: string, input: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<CalendarEvent> {
  const db = await getDatabase();
  const now = nowIso();
  await db.runAsync(
    `UPDATE calendar_events
     SET title = ?, description = ?, date = ?, time = ?, all_day = ?, event_type = ?,
         reminder_enabled = ?, lead_time_minutes = ?, repeat_rule = ?, completed = ?, updated_at = ?
     WHERE id = ?;`,
    [
      input.title.trim(),
      input.description.trim(),
      input.date,
      input.allDay ? null : input.time,
      input.allDay ? 1 : 0,
      input.eventType,
      input.reminderEnabled ? 1 : 0,
      input.leadTimeMinutes,
      input.repeatRule,
      input.completed ? 1 : 0,
      now,
      id,
    ]
  );
  const row = await db.getFirstAsync('SELECT * FROM calendar_events WHERE id = ?;', [id]);
  if (!row) throw new Error('Event not found.');
  return mapEvent(row);
}

export async function deleteEvent(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM calendar_events WHERE id = ?;', [id]);
}

// ==================== SCHEDULED NOTIFICATIONS ====================

export async function listScheduledNotificationsForEvent(eventId: string): Promise<ScheduledNotificationRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>('SELECT * FROM scheduled_notifications WHERE event_id = ?;', [eventId]);
  return rows.map((r) => ({
    id: r.id,
    eventId: r.event_id,
    notificationId: r.notification_id,
    triggerAt: r.trigger_at,
    createdAt: r.created_at,
  }));
}

export async function replaceScheduledNotificationsForEvent(
  eventId: string,
  items: Array<{ notificationId: string; triggerAt: string }>
): Promise<void> {
  const db = await getDatabase();
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM scheduled_notifications WHERE event_id = ?;', [eventId]);
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO scheduled_notifications (id, event_id, notification_id, trigger_at, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [generateId('sn'), eventId, item.notificationId, item.triggerAt, now]
      );
    }
  });
}

// ==================== SAVINGS GOALS ====================

export async function listGoals(): Promise<SavingsGoal[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM savings_goals ORDER BY completed_at IS NOT NULL ASC, created_at DESC;');
  return rows.map(mapGoal);
}

export async function listGoalEntries(goalId: string): Promise<SavingsGoalEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM savings_goal_entries WHERE goal_id = ? ORDER BY date DESC, created_at DESC;', [goalId]);
  return rows.map(mapGoalEntry);
}

export async function listAllGoalEntries(): Promise<SavingsGoalEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM savings_goal_entries ORDER BY date DESC, created_at DESC;');
  return rows.map(mapGoalEntry);
}

export async function createGoal(input: {
  name: string;
  targetPaise: number;
  currentPaise?: number;
  targetDate: string | null;
  note: string;
  color: string;
}): Promise<SavingsGoal> {
  const db = await getDatabase();
  const id = generateId('goal');
  const now = nowIso();
  const cur = Math.max(0, input.currentPaise ?? 0);
  const completedAt = cur >= input.targetPaise ? now : null;
  await db.runAsync(
    `INSERT INTO savings_goals (id, name, target_paise, current_paise, target_date, note, color, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [id, input.name.trim(), input.targetPaise, cur, input.targetDate, input.note.trim(), input.color, completedAt, now, now]
  );
  const row = await db.getFirstAsync('SELECT * FROM savings_goals WHERE id = ?;', [id]);
  return mapGoal(row);
}

export async function updateGoal(
  id: string,
  input: { name: string; targetPaise: number; targetDate: string | null; note: string; color: string }
): Promise<SavingsGoal> {
  const db = await getDatabase();
  const curRow = await db.getFirstAsync<any>('SELECT * FROM savings_goals WHERE id = ?;', [id]);
  if (!curRow) throw new Error('Goal not found.');
  const now = nowIso();
  const completedAt = curRow.current_paise >= input.targetPaise ? curRow.completed_at ?? now : null;
  await db.runAsync(
    `UPDATE savings_goals SET name = ?, target_paise = ?, target_date = ?, note = ?, color = ?, completed_at = ?, updated_at = ? WHERE id = ?;`,
    [input.name.trim(), input.targetPaise, input.targetDate, input.note.trim(), input.color, completedAt, now, id]
  );
  const row = await db.getFirstAsync('SELECT * FROM savings_goals WHERE id = ?;', [id]);
  return mapGoal(row);
}

export async function recordGoalEntry(input: {
  goalId: string;
  type: 'deposit' | 'withdraw';
  amountPaise: number;
  date: string;
  note: string;
}): Promise<{ goal: SavingsGoal; justCompleted: boolean }> {
  const db = await getDatabase();
  const now = nowIso();
  let justCompleted = false;
  let updatedGoal: SavingsGoal | null = null;

  await db.withTransactionAsync(async () => {
    const curRow = await db.getFirstAsync<any>('SELECT * FROM savings_goals WHERE id = ?;', [input.goalId]);
    if (!curRow) throw new Error('Goal not found.');
    const prevPaise = curRow.current_paise as number;
    const nextPaise = Math.max(0, input.type === 'deposit' ? prevPaise + input.amountPaise : prevPaise - input.amountPaise);
    const wasDone = Boolean(curRow.completed_at);
    const isNowDone = nextPaise >= curRow.target_paise;
    justCompleted = !wasDone && isNowDone;

    await db.runAsync(
      `INSERT INTO savings_goal_entries (id, goal_id, type, amount_paise, date, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [generateId('ge'), input.goalId, input.type, input.amountPaise, input.date, input.note.trim(), now]
    );
    await db.runAsync(
      `UPDATE savings_goals SET current_paise = ?, completed_at = ?, updated_at = ? WHERE id = ?;`,
      [nextPaise, isNowDone ? curRow.completed_at ?? now : null, now, input.goalId]
    );
    const after = await db.getFirstAsync('SELECT * FROM savings_goals WHERE id = ?;', [input.goalId]);
    updatedGoal = mapGoal(after);
  });

  return { goal: updatedGoal!, justCompleted };
}

export async function deleteGoal(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?;', [id]);
}

// ==================== QUICK NOTES ====================

export async function listNotes(): Promise<QuickNote[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM quick_notes ORDER BY pinned DESC, updated_at DESC;');
  return rows.map(mapNote);
}

export async function createNote(input: { title: string; body: string; pinned: boolean; color: string }): Promise<QuickNote> {
  const db = await getDatabase();
  const id = generateId('note');
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO quick_notes (id, title, body, pinned, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [id, input.title.trim(), input.body.trim(), input.pinned ? 1 : 0, input.color, now, now]
  );
  const row = await db.getFirstAsync('SELECT * FROM quick_notes WHERE id = ?;', [id]);
  return mapNote(row);
}

export async function updateNote(id: string, input: { title: string; body: string; pinned: boolean; color: string }): Promise<QuickNote> {
  const db = await getDatabase();
  const now = nowIso();
  await db.runAsync(
    'UPDATE quick_notes SET title = ?, body = ?, pinned = ?, color = ?, updated_at = ? WHERE id = ?;',
    [input.title.trim(), input.body.trim(), input.pinned ? 1 : 0, input.color, now, id]
  );
  const row = await db.getFirstAsync('SELECT * FROM quick_notes WHERE id = ?;', [id]);
  if (!row) throw new Error('Note not found.');
  return mapNote(row);
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM quick_notes WHERE id = ?;', [id]);
}

// ==================== RECURRING EXPENSES ====================

export async function listRecurringExpenses(): Promise<RecurringExpense[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM recurring_expenses ORDER BY enabled DESC, next_date ASC;');
  return rows.map(mapRecurring);
}

export async function createRecurringExpense(
  input: Omit<RecurringExpense, 'id' | 'createdAt' | 'updatedAt'>
): Promise<RecurringExpense> {
  const db = await getDatabase();
  const id = generateId('rec');
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO recurring_expenses
     (id, title, amount_paise, category_id, category_name, frequency, next_date, payment_method, enabled, auto_record, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      input.title.trim(),
      input.amountPaise,
      input.categoryId,
      input.categoryName,
      input.frequency,
      input.nextDate,
      input.paymentMethod,
      input.enabled ? 1 : 0,
      input.autoRecord ? 1 : 0,
      now,
      now,
    ]
  );
  const row = await db.getFirstAsync('SELECT * FROM recurring_expenses WHERE id = ?;', [id]);
  return mapRecurring(row);
}

export async function updateRecurringExpense(
  id: string,
  input: Partial<Omit<RecurringExpense, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM recurring_expenses WHERE id = ?;', [id]);
  if (!row) return;
  const cur = mapRecurring(row);
  const next = { ...cur, ...input };
  await db.runAsync(
    `UPDATE recurring_expenses
     SET title = ?, amount_paise = ?, category_id = ?, category_name = ?, frequency = ?, next_date = ?,
         payment_method = ?, enabled = ?, auto_record = ?, updated_at = ?
     WHERE id = ?;`,
    [
      next.title.trim(),
      next.amountPaise,
      next.categoryId,
      next.categoryName,
      next.frequency,
      next.nextDate,
      next.paymentMethod,
      next.enabled ? 1 : 0,
      next.autoRecord ? 1 : 0,
      nowIso(),
      id,
    ]
  );
}

export async function deleteRecurringExpense(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recurring_expenses WHERE id = ?;', [id]);
}

// ==================== APP SETTINGS ====================

export async function getAppSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM app_settings WHERE id = 1;');
  if (row) return mapSettings(row);
  return {
    currencyCode: 'INR',
    currencySymbol: '₹',
    themeMode: 'light',
    hasSeenIntro: false,
    notificationsPrompted: false,
    reducedMotion: false,
    profileName: '',
    profileBio: '',
    profileAvatar: 'classic',
    dailyQuotesEnabled: true,
    festivalThemeEnabled: true,
    updatedAt: nowIso(),
  };
}

export async function updateAppSettings(input: Partial<Omit<AppSettings, 'updatedAt'>>): Promise<AppSettings> {
  const db = await getDatabase();
  const cur = await getAppSettings();
  const next: AppSettings = { ...cur, ...input, updatedAt: nowIso() };
  await db.runAsync(
    `UPDATE app_settings
     SET currency_code = ?, currency_symbol = ?, theme_mode = ?, has_seen_intro = ?,
         notifications_prompted = ?, reduced_motion = ?, profile_name = ?, profile_bio = ?,
         profile_avatar = ?, daily_quotes_enabled = ?, festival_theme_enabled = ?, updated_at = ?
     WHERE id = 1;`,
    [
      next.currencyCode,
      next.currencySymbol,
      next.themeMode,
      next.hasSeenIntro ? 1 : 0,
      next.notificationsPrompted ? 1 : 0,
      next.reducedMotion ? 1 : 0,
      next.profileName,
      next.profileBio,
      next.profileAvatar,
      next.dailyQuotesEnabled ? 1 : 0,
      next.festivalThemeEnabled ? 1 : 0,
      next.updatedAt,
    ]
  );
  return next;
}

// ==================== BACKUP & RESTORE ====================

export async function exportAllDataPayload(): Promise<BackupPayload> {
  const [
    categories,
    transactions,
    budgetSettings,
    calendarEvents,
    savingsGoals,
    savingsGoalEntries,
    quickNotes,
    recurringExpenses,
    appSettings,
  ] = await Promise.all([
    listCategories(),
    listTransactions(),
    getBudgetSettings(),
    listEvents(),
    listGoals(),
    listAllGoalEntries(),
    listNotes(),
    listRecurringExpenses(),
    getAppSettings(),
  ]);

  return {
    version: 1,
    appName: 'Pennu',
    exportedAt: nowIso(),
    data: {
      categories,
      transactions,
      budgetSettings,
      calendarEvents,
      savingsGoals,
      savingsGoalEntries,
      quickNotes,
      recurringExpenses,
      appSettings,
    },
  };
}

export async function restoreAllDataPayload(payload: BackupPayload): Promise<void> {
  const db = await getDatabase();
  const d = payload.data;
  const now = nowIso();

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM scheduled_notifications;
      DELETE FROM savings_goal_entries;
      DELETE FROM savings_goals;
      DELETE FROM transactions;
      DELETE FROM recurring_expenses;
      DELETE FROM calendar_events;
      DELETE FROM quick_notes;
      DELETE FROM categories;
    `);

    for (const c of d.categories) {
      await db.runAsync(
        `INSERT INTO categories (id, name, type, icon, color, is_default, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [c.id, c.name, c.type, c.icon, c.color, c.isDefault ? 1 : 0, c.sortOrder, c.createdAt || now, c.updatedAt || now]
      );
    }
    for (const t of d.transactions) {
      await db.runAsync(
        `INSERT INTO transactions
         (id, type, amount_paise, category_id, category_name, category_icon, category_color, date, note, payment_method, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          t.id, t.type, t.amountPaise, t.categoryId, t.categoryName, t.categoryIcon, t.categoryColor,
          t.date, t.note ?? '', t.paymentMethod ?? 'UPI', t.createdAt || now, t.updatedAt || now,
        ]
      );
    }
    const b = d.budgetSettings;
    await db.runAsync(
      `UPDATE budget_settings
       SET daily_limit_paise = ?, daily_enabled = ?, weekly_limit_paise = ?, weekly_enabled = ?,
           warning_threshold_pct = ?, first_day_of_week = ?, updated_at = ? WHERE id = 1;`,
      [b.dailyLimitPaise, b.dailyEnabled ? 1 : 0, b.weeklyLimitPaise, b.weeklyEnabled ? 1 : 0, b.warningThresholdPct, b.firstDayOfWeek, now]
    );
    for (const e of d.calendarEvents) {
      await db.runAsync(
        `INSERT INTO calendar_events
         (id, title, description, date, time, all_day, event_type, reminder_enabled, lead_time_minutes, repeat_rule, completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          e.id, e.title, e.description ?? '', e.date, e.time, e.allDay ? 1 : 0, e.eventType,
          e.reminderEnabled ? 1 : 0, e.leadTimeMinutes ?? 0, e.repeatRule ?? 'none', e.completed ? 1 : 0,
          e.createdAt || now, e.updatedAt || now,
        ]
      );
    }
    for (const g of d.savingsGoals) {
      await db.runAsync(
        `INSERT INTO savings_goals (id, name, target_paise, current_paise, target_date, note, color, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [g.id, g.name, g.targetPaise, g.currentPaise, g.targetDate, g.note ?? '', g.color ?? '#B8D8C0', g.completedAt, g.createdAt || now, g.updatedAt || now]
      );
    }
    for (const ge of d.savingsGoalEntries) {
      await db.runAsync(
        `INSERT INTO savings_goal_entries (id, goal_id, type, amount_paise, date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [ge.id, ge.goalId, ge.type, ge.amountPaise, ge.date, ge.note ?? '', ge.createdAt || now]
      );
    }
    for (const n of d.quickNotes) {
      await db.runAsync(
        `INSERT INTO quick_notes (id, title, body, pinned, color, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [n.id, n.title, n.body ?? '', n.pinned ? 1 : 0, n.color ?? '#FFFDF7', n.createdAt || now, n.updatedAt || now]
      );
    }
    for (const r of d.recurringExpenses) {
      await db.runAsync(
        `INSERT INTO recurring_expenses
         (id, title, amount_paise, category_id, category_name, frequency, next_date, payment_method, enabled, auto_record, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          r.id, r.title, r.amountPaise, r.categoryId, r.categoryName, r.frequency, r.nextDate,
          r.paymentMethod ?? 'UPI', r.enabled ? 1 : 0, r.autoRecord ? 1 : 0, r.createdAt || now, r.updatedAt || now,
        ]
      );
    }
    const s = d.appSettings;
    await db.runAsync(
      `UPDATE app_settings
       SET currency_code = ?, currency_symbol = ?, theme_mode = ?, has_seen_intro = ?,
           notifications_prompted = ?, reduced_motion = ?, profile_name = ?, profile_bio = ?,
           profile_avatar = ?, daily_quotes_enabled = ?, festival_theme_enabled = ?, updated_at = ? WHERE id = 1;`,
      [
        s.currencyCode,
        s.currencySymbol,
        s.themeMode,
        s.hasSeenIntro ? 1 : 0,
        s.notificationsPrompted ? 1 : 0,
        s.reducedMotion ? 1 : 0,
        s.profileName ?? '',
        s.profileBio ?? '',
        s.profileAvatar ?? 'classic',
        s.dailyQuotesEnabled === undefined ? 1 : s.dailyQuotesEnabled ? 1 : 0,
        s.festivalThemeEnabled === undefined ? 1 : s.festivalThemeEnabled ? 1 : 0,
        now,
      ]
    );
  });
}
