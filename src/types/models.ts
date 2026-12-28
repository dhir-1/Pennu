export type TransactionType = 'expense' | 'income';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Other';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountPaise: number; // integer minor units (e.g., ₹100.50 = 10050)
  categoryId: string | null;
  categoryName: string; // snapshot preserved if category deleted
  categoryIcon: string;
  categoryColor: string;
  date: string; // local YYYY-MM-DD
  note: string;
  paymentMethod: PaymentMethod | string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetSettings {
  id: number;
  dailyLimitPaise: number | null;
  dailyEnabled: boolean;
  weeklyLimitPaise: number | null;
  weeklyEnabled: boolean;
  warningThresholdPct: number; // default 80
  firstDayOfWeek: number; // 0 = Sun, 1 = Mon, ... 6 = Sat
  updatedAt: string;
}

export type EventCategory = 'birthday' | 'appointment' | 'event' | 'deadline' | 'task' | 'reminder';
export type RepeatRule = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD (base/anchor date)
  time: string | null; // HH:mm or null if all-day
  allDay: boolean;
  eventType: EventCategory;
  reminderEnabled: boolean;
  leadTimeMinutes: number; // 0, 5, 30, 60, 1440
  repeatRule: RepeatRule;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledNotificationRecord {
  id: string;
  eventId: string;
  notificationId: string;
  triggerAt: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetPaise: number;
  currentPaise: number;
  targetDate: string | null; // YYYY-MM-DD
  note: string;
  color: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoalEntry {
  id: string;
  goalId: string;
  type: 'deposit' | 'withdraw';
  amountPaise: number;
  date: string;
  note: string;
  createdAt: string;
}

export interface QuickNote {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringExpense {
  id: string;
  title: string;
  amountPaise: number;
  categoryId: string | null;
  categoryName: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  nextDate: string; // YYYY-MM-DD
  paymentMethod: string;
  enabled: boolean;
  autoRecord: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ThemeMode = 'light' | 'dark';

export interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
  locale: string;
}

export type ProfileAvatarId = 'classic' | 'mint' | 'blue' | 'orange';

export interface AppSettings {
  currencyCode: string;
  currencySymbol: string;
  themeMode: ThemeMode;
  hasSeenIntro: boolean;
  notificationsPrompted: boolean;
  reducedMotion: boolean;
  profileName: string;
  profileBio: string;
  profileAvatar: ProfileAvatarId;
  dailyQuotesEnabled: boolean;
  festivalThemeEnabled: boolean;
  updatedAt: string;
}

export interface BackupPayload {
  version: number;
  appName: 'Pennu';
  exportedAt: string;
  data: {
    categories: Category[];
    transactions: Transaction[];
    budgetSettings: BudgetSettings;
    calendarEvents: CalendarEvent[];
    savingsGoals: SavingsGoal[];
    savingsGoalEntries: SavingsGoalEntry[];
    quickNotes: QuickNote[];
    recurringExpenses: RecurringExpense[];
    appSettings: AppSettings;
  };
}
