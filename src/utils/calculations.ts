import type { BudgetSettings, Transaction } from '../types/models';
import { getMonthBounds, getWeekBounds, parseMonthKey, shiftMonthKey, toLocalDateString } from './dates';

export type LimitStatus = 'unset' | 'ok' | 'warning' | 'exceeded';

export interface LimitProgress {
  enabled: boolean;
  limitPaise: number | null;
  spentPaise: number;
  remainingPaise: number | null;
  pctUsed: number; // 0..∞
  status: LimitStatus;
}

export interface CategoryBreakdownItem {
  categoryKey: string;
  name: string;
  icon: string;
  color: string;
  amountPaise: number;
  percentage: number;
  count: number;
}

export interface MonthSummary {
  monthKey: string;
  incomePaise: number;
  expensePaise: number;
  remainingPaise: number;
  transactionCount: number;
  expenseCount: number;
  incomeCount: number;
  avgDailyExpensePaise: number;
  highestDay: { date: string; amountPaise: number } | null;
  noSpendDays: number;
  daysElapsed: number;
  dailyMap: Record<string, number>; // YYYY-MM-DD -> total expense paise
  categoryBreakdown: CategoryBreakdownItem[];
}

export function evaluateLimit(
  spentPaise: number,
  limitPaise: number | null,
  enabled: boolean,
  warningThresholdPct = 80
): LimitProgress {
  if (!enabled || limitPaise == null || limitPaise <= 0) {
    return { enabled: false, limitPaise: null, spentPaise, remainingPaise: null, pctUsed: 0, status: 'unset' };
  }
  const pct = (spentPaise / limitPaise) * 100;
  const status: LimitStatus =
    spentPaise >= limitPaise ? 'exceeded' : pct >= warningThresholdPct ? 'warning' : 'ok';
  return {
    enabled: true,
    limitPaise,
    spentPaise,
    remainingPaise: limitPaise - spentPaise,
    pctUsed: pct,
    status,
  };
}

export function computeBudgetStatuses(
  transactions: Transaction[],
  budget: BudgetSettings,
  todayStr: string = toLocalDateString()
): { daily: LimitProgress; weekly: LimitProgress; weekRange: { start: string; end: string } } {
  const weekRange = getWeekBounds(todayStr, budget.firstDayOfWeek);
  let dailySpent = 0;
  let weeklySpent = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (tx.date === todayStr) dailySpent += tx.amountPaise;
    if (tx.date >= weekRange.start && tx.date <= weekRange.end) weeklySpent += tx.amountPaise;
  }

  return {
    daily: evaluateLimit(dailySpent, budget.dailyLimitPaise, budget.dailyEnabled, budget.warningThresholdPct),
    weekly: evaluateLimit(weeklySpent, budget.weeklyLimitPaise, budget.weeklyEnabled, budget.warningThresholdPct),
    weekRange,
  };
}

export function computeMonthSummary(
  transactions: Transaction[],
  monthKey: string,
  todayStr: string = toLocalDateString()
): MonthSummary {
  const { start, end, daysCount } = getMonthBounds(monthKey);
  const currentMonth = todayStr.slice(0, 7);
  const daysElapsed =
    monthKey === currentMonth
      ? Math.max(1, Number.parseInt(todayStr.slice(8, 10), 10))
      : monthKey < currentMonth
        ? daysCount
        : 0;

  let incomePaise = 0;
  let expensePaise = 0;
  let expenseCount = 0;
  let incomeCount = 0;
  const dailyMap: Record<string, number> = {};
  const catMap = new Map<string, { name: string; icon: string; color: string; amountPaise: number; count: number }>();

  for (const tx of transactions) {
    if (tx.date < start || tx.date > end) continue;
    if (tx.type === 'income') {
      incomePaise += tx.amountPaise;
      incomeCount++;
    } else {
      expensePaise += tx.amountPaise;
      expenseCount++;
      dailyMap[tx.date] = (dailyMap[tx.date] || 0) + tx.amountPaise;
      const key = tx.categoryId ?? `snap:${tx.categoryName}`;
      const existing = catMap.get(key);
      if (existing) {
        existing.amountPaise += tx.amountPaise;
        existing.count++;
      } else {
        catMap.set(key, {
          name: tx.categoryName,
          icon: tx.categoryIcon,
          color: tx.categoryColor,
          amountPaise: tx.amountPaise,
          count: 1,
        });
      }
    }
  }

  let highestDay: { date: string; amountPaise: number } | null = null;
  for (const [date, amountPaise] of Object.entries(dailyMap)) {
    if (!highestDay || amountPaise > highestDay.amountPaise) {
      highestDay = { date, amountPaise };
    }
  }

  const spendDaysCount = Object.keys(dailyMap).filter((d) => d <= (monthKey === currentMonth ? todayStr : end)).length;
  const noSpendDays = daysElapsed > 0 ? Math.max(0, daysElapsed - spendDaysCount) : 0;

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(catMap.entries())
    .map(([categoryKey, val]) => ({
      categoryKey,
      ...val,
      percentage: expensePaise > 0 ? (val.amountPaise / expensePaise) * 100 : 0,
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);

  return {
    monthKey,
    incomePaise,
    expensePaise,
    remainingPaise: incomePaise - expensePaise,
    transactionCount: incomeCount + expenseCount,
    expenseCount,
    incomeCount,
    avgDailyExpensePaise: daysElapsed > 0 ? Math.round(expensePaise / daysElapsed) : 0,
    highestDay,
    noSpendDays,
    daysElapsed,
    dailyMap,
    categoryBreakdown,
  };
}

export interface InsightItem {
  id: string;
  kind: 'fact' | 'suggestion';
  text: string;
}

/** Generate strictly deterministic, honest offline insights from recorded SQLite data. */
export function generateOfflineInsights(
  current: MonthSummary,
  previous: MonthSummary,
  formatMoney: (paise: number) => string
): InsightItem[] {
  const items: InsightItem[] = [];
  if (current.expenseCount === 0 && current.incomeCount === 0) {
    return [{ id: 'empty', kind: 'fact', text: 'No entries recorded for this month yet.' }];
  }

  if (current.categoryBreakdown.length > 0) {
    const top = current.categoryBreakdown[0];
    items.push({
      id: 'top-cat',
      kind: 'fact',
      text: `${top.name} is your largest expense category at ${Math.round(top.percentage)}% (${formatMoney(top.amountPaise)}).`,
    });
  }

  if (previous.expensePaise > 0 && current.expensePaise > 0) {
    const diff = current.expensePaise - previous.expensePaise;
    const pct = Math.round((Math.abs(diff) / previous.expensePaise) * 100);
    if (pct >= 3) {
      items.push({
        id: 'mom',
        kind: 'fact',
        text: `Spending is ${pct}% ${diff > 0 ? 'higher' : 'lower'} than last month (${formatMoney(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}).`,
      });
    } else {
      items.push({
        id: 'mom-flat',
        kind: 'fact',
        text: 'Spending is closely matching last month so far.',
      });
    }
  }

  // Category-level month-over-month comparison (only when both months have data)
  if (previous.categoryBreakdown.length > 0) {
    for (const curCat of current.categoryBreakdown.slice(0, 3)) {
      const prevCat = previous.categoryBreakdown.find((p) => p.name === curCat.name);
      if (prevCat && curCat.amountPaise > prevCat.amountPaise * 1.25 && curCat.amountPaise - prevCat.amountPaise >= 20000) {
        items.push({
          id: `cat-up-${curCat.categoryKey}`,
          kind: 'fact',
          text: `${curCat.name} spending is higher than last month (${formatMoney(curCat.amountPaise)} vs ${formatMoney(prevCat.amountPaise)}).`,
        });
        break;
      }
    }
  }

  if (current.noSpendDays > 0 && current.daysElapsed >= 2) {
    items.push({
      id: 'no-spend',
      kind: 'fact',
      text: `You logged ${current.noSpendDays} no-spend ${current.noSpendDays === 1 ? 'day' : 'days'} out of ${current.daysElapsed} days so far.`,
    });
  }

  if (current.incomePaise > 0 && current.expensePaise > current.incomePaise) {
    items.push({
      id: 'neg-bal',
      kind: 'suggestion',
      text: 'Expenses exceed income this month — reviewing your top category could help balance things out.',
    });
  } else if (current.incomePaise > 0 && current.remainingPaise > 0) {
    const savedPct = Math.round((current.remainingPaise / current.incomePaise) * 100);
    items.push({
      id: 'saved-pct',
      kind: 'fact',
      text: `You've kept ${savedPct}% of this month's income (${formatMoney(current.remainingPaise)}).`,
    });
  }

  return items;
}

export function buildMonthlyTrend(
  transactions: Transaction[],
  endMonthKey: string,
  monthsCount = 6
): Array<{ monthKey: string; label: string; incomePaise: number; expensePaise: number }> {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const out = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const mk = shiftMonthKey(endMonthKey, -i);
    const { month } = parseMonthKey(mk);
    const s = computeMonthSummary(transactions, mk);
    out.push({ monthKey: mk, label: MONTHS[month - 1], incomePaise: s.incomePaise, expensePaise: s.expensePaise });
  }
  return out;
}
