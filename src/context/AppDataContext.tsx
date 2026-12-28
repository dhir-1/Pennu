import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  BackupPayload,
  BudgetSettings,
  CalendarEvent,
  Category,
  QuickNote,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types/models';
import {
  createCategory,
  createEvent,
  createGoal,
  createNote,
  createRecurringExpense,
  createTransaction,
  deleteCategory,
  deleteEvent,
  deleteGoal,
  deleteNote,
  deleteRecurringExpense,
  deleteTransaction,
  getAppSettings,
  getBudgetSettings,
  listCategories,
  listEvents,
  listGoals,
  listNotes,
  listRecurringExpenses,
  listTransactions,
  recordGoalEntry,
  updateAppSettings,
  updateBudgetSettings,
  updateCategory,
  updateEvent,
  updateGoal,
  updateNote,
  updateRecurringExpense,
  updateTransaction,
} from '../database/repositories';
import { computeBudgetStatuses } from '../utils/calculations';
import { formatPaise, getCurrencyLocale } from '../utils/currency';
import { advanceRecurringDate, toLocalDateString } from '../utils/dates';
import { useMascot } from '../features/mascot/MascotContext';
import {
  cancelEventNotifications,
  reconcileAllNotifications,
  scheduleDailyQuotes,
  scheduleEventNotifications,
} from '../services/notifications';
import { applyBackupRestore } from '../services/backup';

interface ToastState {
  message: string;
  tone: 'success' | 'info' | 'warn' | 'error';
  nonce: number;
}

interface AppDataContextValue {
  ready: boolean;
  loadError: string | null;
  categories: Category[];
  transactions: Transaction[];
  budget: BudgetSettings;
  events: CalendarEvent[];
  goals: SavingsGoal[];
  notes: QuickNote[];
  recurringExpenses: RecurringExpense[];
  settings: AppSettings;
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
  formatMoney: (paise: number, opts?: { signed?: boolean; compact?: boolean; showDecimals?: boolean }) => string;
  refreshAll: () => Promise<void>;
  // Transactions
  addTransaction: (input: Parameters<typeof createTransaction>[0]) => Promise<Transaction>;
  editTransaction: (id: string, input: Parameters<typeof updateTransaction>[1]) => Promise<Transaction>;
  removeTransaction: (id: string) => Promise<void>;
  // Categories
  addCategory: (input: Parameters<typeof createCategory>[0]) => Promise<Category>;
  editCategory: (id: string, input: Parameters<typeof updateCategory>[1]) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  // Budgets
  saveBudget: (input: Partial<Omit<BudgetSettings, 'id' | 'updatedAt'>>) => Promise<void>;
  // Events
  addEvent: (input: Parameters<typeof createEvent>[0]) => Promise<CalendarEvent>;
  editEvent: (id: string, input: Parameters<typeof updateEvent>[1]) => Promise<CalendarEvent>;
  removeEvent: (id: string) => Promise<void>;
  toggleEventComplete: (event: CalendarEvent) => Promise<void>;
  // Goals
  addGoal: (input: Parameters<typeof createGoal>[0]) => Promise<SavingsGoal>;
  editGoal: (id: string, input: Parameters<typeof updateGoal>[1]) => Promise<SavingsGoal>;
  contributeGoal: (input: Parameters<typeof recordGoalEntry>[0]) => Promise<{ justCompleted: boolean }>;
  removeGoal: (id: string) => Promise<void>;
  // Notes
  addNote: (input: Parameters<typeof createNote>[0]) => Promise<QuickNote>;
  editNote: (id: string, input: Parameters<typeof updateNote>[1]) => Promise<QuickNote>;
  removeNote: (id: string) => Promise<void>;
  // Recurring
  addRecurring: (input: Parameters<typeof createRecurringExpense>[0]) => Promise<RecurringExpense>;
  editRecurring: (id: string, input: Parameters<typeof updateRecurringExpense>[1]) => Promise<void>;
  logRecurringNow: (item: RecurringExpense) => Promise<void>;
  removeRecurring: (id: string) => Promise<void>;
  // Settings & backup
  saveSettings: (input: Partial<Omit<AppSettings, 'updatedAt'>>) => Promise<void>;
  restoreBackup: (payload: BackupPayload) => Promise<void>;
}

const DEFAULT_BUDGET: BudgetSettings = {
  id: 1,
  dailyLimitPaise: null,
  dailyEnabled: false,
  weeklyLimitPaise: null,
  weeklyEnabled: false,
  warningThresholdPct: 80,
  firstDayOfWeek: 1,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_SETTINGS: AppSettings = {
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
  updatedAt: new Date().toISOString(),
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { trigger } = useMascot();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budget, setBudget] = useState<BudgetSettings>(DEFAULT_BUDGET);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, tone, nonce: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const refreshAll = useCallback(async () => {
    const [cats, txs, bdg, evs, gls, nts, recs, sets] = await Promise.all([
      listCategories(),
      listTransactions(),
      getBudgetSettings(),
      listEvents(),
      listGoals(),
      listNotes(),
      listRecurringExpenses(),
      getAppSettings(),
    ]);
    setCategories(cats);
    setTransactions(txs);
    setBudget(bdg);
    setEvents(evs);
    setGoals(gls);
    setNotes(nts);
    setRecurringExpenses(recs);
    setSettings(sets);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refreshAll();
        if (mounted) setReady(true);
        // Reconcile local scheduled notifications from SQLite silently in background
        reconcileAllNotifications().catch(() => {});
      } catch (e: any) {
        if (mounted) {
          setLoadError(e?.message ?? 'Could not open local database.');
          setReady(true);
          trigger('confused', 'Database error. Please reopen.');
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAll, trigger]);

  const formatMoney = useCallback(
    (paise: number, opts?: { signed?: boolean; compact?: boolean; showDecimals?: boolean }) =>
      formatPaise(paise, {
        symbol: settings.currencySymbol,
        locale: getCurrencyLocale(settings.currencyCode),
        ...opts,
      }),
    [settings.currencyCode, settings.currencySymbol]
  );

  const evaluateExpenseReaction = useCallback(
    (nextTxs: Transaction[], bdg: BudgetSettings, txDate: string) => {
      const today = toLocalDateString();
      if (txDate !== today) {
        trigger('saved');
        return;
      }
      const { daily, weekly } = computeBudgetStatuses(nextTxs, bdg, today);
      if (daily.status === 'exceeded') {
        trigger('concerned', "Today's limit reached. Let's take a look.");
      } else if (weekly.status === 'exceeded') {
        trigger('concerned', "Weekly limit reached. Take a look.");
      } else if (daily.status === 'warning' || weekly.status === 'warning') {
        trigger('thoughtful');
      } else {
        trigger('saved');
      }
    },
    [trigger]
  );

  const addTransaction = useCallback(
    async (input: Parameters<typeof createTransaction>[0]) => {
      const created = await createTransaction(input);
      const nextTxs = [created, ...transactions];
      setTransactions(nextTxs);
      if (input.type === 'income') {
        trigger('income');
        showToast('Income saved', 'success');
      } else {
        evaluateExpenseReaction(nextTxs, budget, input.date);
        showToast('Expense saved', 'success');
      }
      return created;
    },
    [transactions, budget, trigger, showToast, evaluateExpenseReaction]
  );

  const editTransaction = useCallback(
    async (id: string, input: Parameters<typeof updateTransaction>[1]) => {
      const updated = await updateTransaction(id, input);
      const nextTxs = transactions.map((t) => (t.id === id ? updated : t));
      setTransactions(nextTxs);
      trigger(input.type === 'income' ? 'income' : 'saved', 'Updated!');
      showToast('Transaction updated', 'success');
      return updated;
    },
    [transactions, trigger, showToast]
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      await deleteTransaction(id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      showToast('Transaction deleted', 'info');
    },
    [showToast]
  );

  const addCategory = useCallback(
    async (input: Parameters<typeof createCategory>[0]) => {
      const c = await createCategory(input);
      setCategories((prev) => [...prev, c]);
      showToast('Category added', 'success');
      return c;
    },
    [showToast]
  );

  const editCategory = useCallback(
    async (id: string, input: Parameters<typeof updateCategory>[1]) => {
      await updateCategory(id, input);
      await refreshAll();
      showToast('Category updated', 'success');
    },
    [refreshAll, showToast]
  );

  const removeCategory = useCallback(
    async (id: string) => {
      await deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast('Category removed', 'info');
    },
    [showToast]
  );

  const saveBudget = useCallback(
    async (input: Partial<Omit<BudgetSettings, 'id' | 'updatedAt'>>) => {
      const next = await updateBudgetSettings(input);
      setBudget(next);
      trigger('happy', 'Limits updated!');
      showToast('Spending limits saved', 'success');
    },
    [trigger, showToast]
  );

  const addEvent = useCallback(
    async (input: Parameters<typeof createEvent>[0]) => {
      const created = await createEvent(input);
      setEvents((prev) => [...prev, created].sort((a, b) => a.date.localeCompare(b.date)));
      if (created.reminderEnabled) {
        await scheduleEventNotifications(created);
      }
      trigger('reminder');
      showToast('Event saved', 'success');
      return created;
    },
    [trigger, showToast]
  );

  const editEvent = useCallback(
    async (id: string, input: Parameters<typeof updateEvent>[1]) => {
      const updated = await updateEvent(id, input);
      setEvents((prev) => prev.map((e) => (e.id === id ? updated : e)).sort((a, b) => a.date.localeCompare(b.date)));
      if (updated.reminderEnabled && !updated.completed) {
        await scheduleEventNotifications(updated);
      } else {
        await cancelEventNotifications(updated.id);
      }
      trigger('reminder', 'Event updated!');
      showToast('Event updated', 'success');
      return updated;
    },
    [trigger, showToast]
  );

  const removeEvent = useCallback(
    async (id: string) => {
      await cancelEventNotifications(id);
      await deleteEvent(id);
      setEvents((prev) => prev.filter((e) => e.id !== id));
      showToast('Event deleted', 'info');
    },
    [showToast]
  );

  const toggleEventComplete = useCallback(
    async (event: CalendarEvent) => {
      const updated = await updateEvent(event.id, {
        title: event.title,
        description: event.description,
        date: event.date,
        time: event.time,
        allDay: event.allDay,
        eventType: event.eventType,
        reminderEnabled: event.reminderEnabled,
        leadTimeMinutes: event.leadTimeMinutes,
        repeatRule: event.repeatRule,
        completed: !event.completed,
      });
      setEvents((prev) => prev.map((e) => (e.id === event.id ? updated : e)));
      if (updated.completed) {
        await cancelEventNotifications(event.id);
        trigger('happy', 'Nice, checked off!');
      } else if (updated.reminderEnabled) {
        await scheduleEventNotifications(updated);
      }
    },
    [trigger]
  );

  const addGoal = useCallback(
    async (input: Parameters<typeof createGoal>[0]) => {
      const created = await createGoal(input);
      setGoals((prev) => [created, ...prev]);
      trigger('happy', 'New goal set!');
      showToast('Goal created', 'success');
      return created;
    },
    [trigger, showToast]
  );

  const editGoal = useCallback(
    async (id: string, input: Parameters<typeof updateGoal>[1]) => {
      const updated = await updateGoal(id, input);
      setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
      showToast('Goal updated', 'success');
      return updated;
    },
    [showToast]
  );

  const contributeGoal = useCallback(
    async (input: Parameters<typeof recordGoalEntry>[0]) => {
      const { goal, justCompleted } = await recordGoalEntry(input);
      setGoals((prev) => prev.map((g) => (g.id === goal.id ? goal : g)));
      if (justCompleted) {
        trigger('celebrate', `${goal.name} reached!`);
        showToast('Goal completed!', 'success');
      } else if (input.type === 'deposit') {
        trigger('happy', 'One step closer!');
        showToast('Savings updated', 'success');
      } else {
        showToast('Withdrawal recorded', 'info');
      }
      return { justCompleted };
    },
    [trigger, showToast]
  );

  const removeGoal = useCallback(
    async (id: string) => {
      await deleteGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
      showToast('Goal deleted', 'info');
    },
    [showToast]
  );

  const addNote = useCallback(
    async (input: Parameters<typeof createNote>[0]) => {
      const n = await createNote(input);
      setNotes((prev) => [n, ...prev].sort((a, b) => Number(b.pinned) - Number(a.pinned)));
      showToast('Note saved', 'success');
      return n;
    },
    [showToast]
  );

  const editNote = useCallback(
    async (id: string, input: Parameters<typeof updateNote>[1]) => {
      const n = await updateNote(id, input);
      setNotes((prev) => prev.map((x) => (x.id === id ? n : x)).sort((a, b) => Number(b.pinned) - Number(a.pinned)));
      showToast('Note updated', 'success');
      return n;
    },
    [showToast]
  );

  const removeNote = useCallback(
    async (id: string) => {
      await deleteNote(id);
      setNotes((prev) => prev.filter((x) => x.id !== id));
      showToast('Note deleted', 'info');
    },
    [showToast]
  );

  const addRecurring = useCallback(
    async (input: Parameters<typeof createRecurringExpense>[0]) => {
      const r = await createRecurringExpense(input);
      setRecurringExpenses((prev) => [...prev, r]);
      showToast('Template saved', 'success');
      return r;
    },
    [showToast]
  );

  const editRecurring = useCallback(
    async (id: string, input: Parameters<typeof updateRecurringExpense>[1]) => {
      await updateRecurringExpense(id, input);
      const next = await listRecurringExpenses();
      setRecurringExpenses(next);
      showToast('Template updated', 'success');
    },
    [showToast]
  );

  const logRecurringNow = useCallback(
    async (item: RecurringExpense) => {
      const matchedCat = categories.find((c) => c.id === item.categoryId);
      await addTransaction({
        type: 'expense' as TransactionType,
        amountPaise: item.amountPaise,
        categoryId: matchedCat?.id ?? null,
        categoryName: matchedCat?.name ?? item.categoryName,
        categoryIcon: matchedCat?.icon ?? 'repeat-outline',
        categoryColor: matchedCat?.color ?? '#D9C8A9',
        date: toLocalDateString(),
        note: item.title,
        paymentMethod: item.paymentMethod,
      });
      const nextDate = advanceRecurringDate(item.nextDate, item.frequency);
      await updateRecurringExpense(item.id, { nextDate });
      setRecurringExpenses(await listRecurringExpenses());
    },
    [categories, addTransaction]
  );

  const removeRecurring = useCallback(
    async (id: string) => {
      await deleteRecurringExpense(id);
      setRecurringExpenses((prev) => prev.filter((r) => r.id !== id));
      showToast('Template deleted', 'info');
    },
    [showToast]
  );

  const saveSettings = useCallback(async (input: Partial<Omit<AppSettings, 'updatedAt'>>) => {
    const next = await updateAppSettings(input);
    setSettings(next);
    if ('dailyQuotesEnabled' in input || 'profileName' in input) {
      scheduleDailyQuotes(next.dailyQuotesEnabled, next.profileName).catch(() => {});
    }
  }, []);

  const restoreBackup = useCallback(
    async (payload: BackupPayload) => {
      await applyBackupRestore(payload);
      await refreshAll();
      reconcileAllNotifications().catch(() => {});
      trigger('happy', 'Backup restored!');
      showToast('Backup restored successfully', 'success');
    },
    [refreshAll, trigger, showToast]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      ready,
      loadError,
      categories,
      transactions,
      budget,
      events,
      goals,
      notes,
      recurringExpenses,
      settings,
      toast,
      showToast,
      formatMoney,
      refreshAll,
      addTransaction,
      editTransaction,
      removeTransaction,
      addCategory,
      editCategory,
      removeCategory,
      saveBudget,
      addEvent,
      editEvent,
      removeEvent,
      toggleEventComplete,
      addGoal,
      editGoal,
      contributeGoal,
      removeGoal,
      addNote,
      editNote,
      removeNote,
      addRecurring,
      editRecurring,
      logRecurringNow,
      removeRecurring,
      saveSettings,
      restoreBackup,
    }),
    [
      ready, loadError, categories, transactions, budget, events, goals, notes, recurringExpenses, settings,
      toast, showToast, formatMoney, refreshAll,
      addTransaction, editTransaction, removeTransaction,
      addCategory, editCategory, removeCategory, saveBudget,
      addEvent, editEvent, removeEvent, toggleEventComplete,
      addGoal, editGoal, contributeGoal, removeGoal,
      addNote, editNote, removeNote,
      addRecurring, editRecurring, logRecurringNow, removeRecurring,
      saveSettings, restoreBackup,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
