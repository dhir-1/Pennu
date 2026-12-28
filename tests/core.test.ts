import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatPaise, parseAmountToPaise } from '../src/utils/currency';
import {
  addMonthsClamped,
  eventOccursOnDate,
  getNextOccurrenceDate,
  getWeekBounds,
  isLeapYear,
} from '../src/utils/dates';
import {
  computeBudgetStatuses,
  computeMonthSummary,
  evaluateLimit,
  generateOfflineInsights,
} from '../src/utils/calculations';
import { getActiveFestival, getNextFestival } from '../src/theme/festivals';
import type { BudgetSettings, Transaction } from '../src/types/models';

function makeTx(overrides: Partial<Transaction>): Transaction {
  return {
    id: overrides.id ?? 'tx_1',
    type: overrides.type ?? 'expense',
    amountPaise: overrides.amountPaise ?? 10000,
    categoryId: overrides.categoryId ?? 'cat_food',
    categoryName: overrides.categoryName ?? 'Food',
    categoryIcon: overrides.categoryIcon ?? 'restaurant-outline',
    categoryColor: overrides.categoryColor ?? '#F29E4C',
    date: overrides.date ?? '2026-12-19',
    note: overrides.note ?? '',
    paymentMethod: overrides.paymentMethod ?? 'UPI',
    createdAt: '2026-12-19T00:00:00.000Z',
    updatedAt: '2026-12-19T00:00:00.000Z',
  };
}

describe('Currency (integer paise)', () => {
  it('parses valid amounts into exact integer paise', () => {
    assert.equal(parseAmountToPaise('100'), 10000);
    assert.equal(parseAmountToPaise('1,250.50'), 125050);
    assert.equal(parseAmountToPaise('₹99.5'), 9950);
    assert.equal(parseAmountToPaise('0.01'), 1);
  });

  it('rejects negative, zero, malformed, and overflowing amounts', () => {
    assert.equal(parseAmountToPaise('-50'), null);
    assert.equal(parseAmountToPaise('0'), null);
    assert.equal(parseAmountToPaise('abc'), null);
    assert.equal(parseAmountToPaise('12.345'), null);
    assert.equal(parseAmountToPaise('999999999999'), null);
    assert.equal(parseAmountToPaise('0', true), 0);
  });

  it('formats INR with Indian grouping and optional signs', () => {
    assert.equal(formatPaise(10000000), '₹1,00,000');
    assert.equal(formatPaise(125050), '₹1,250.50');
    assert.equal(formatPaise(-50000, { signed: true }), '-₹500');
    assert.equal(formatPaise(50000, { signed: true }), '+₹500');
  });
});

describe('Date boundaries & recurrence', () => {
  it('computes leap years properly', () => {
    assert.equal(isLeapYear(2024), true);
    assert.equal(isLeapYear(2026), false);
    assert.equal(isLeapYear(2000), true);
    assert.equal(isLeapYear(1900), false);
  });

  it('computes week boundaries honoring firstDayOfWeek', () => {
    // 2026-12-19 is a Saturday
    assert.deepEqual(getWeekBounds('2026-12-19', 1), { start: '2026-12-14', end: '2026-12-20' }); // Mon–Sun
    assert.deepEqual(getWeekBounds('2026-12-19', 0), { start: '2026-12-13', end: '2026-12-19' }); // Sun–Sat
    assert.deepEqual(getWeekBounds('2026-12-19', 6), { start: '2026-12-19', end: '2026-12-25' }); // Sat–Fri
  });

  it('clamps monthly recurring dates at month end', () => {
    assert.equal(addMonthsClamped('2026-01-31', 1, 31), '2026-02-28');
    assert.equal(addMonthsClamped('2024-01-31', 1, 31), '2024-02-29');
    assert.equal(eventOccursOnDate({ date: '2026-01-31', repeatRule: 'monthly' }, '2026-02-28'), true);
    assert.equal(eventOccursOnDate({ date: '2026-01-31', repeatRule: 'monthly' }, '2026-03-31'), true);
  });

  it('handles yearly birthdays including Feb 29 in non-leap years', () => {
    const bday = { date: '2024-05-27', repeatRule: 'yearly' as const };
    assert.equal(eventOccursOnDate(bday, '2026-05-27'), true);
    assert.equal(eventOccursOnDate(bday, '2027-05-27'), true);
    assert.equal(eventOccursOnDate(bday, '2023-05-27'), false);

    const leapBday = { date: '2024-02-29', repeatRule: 'yearly' as const };
    assert.equal(eventOccursOnDate(leapBday, '2026-02-28'), true);
    assert.equal(eventOccursOnDate(leapBday, '2028-02-29'), true);
    assert.equal(getNextOccurrenceDate('2024-05-27', 'yearly', '2026-12-19'), '2027-05-27');
  });
});

describe('Budget limits & monthly analytics', () => {
  const budget: BudgetSettings = {
    id: 1,
    dailyLimitPaise: 50000, // ₹500
    dailyEnabled: true,
    weeklyLimitPaise: 200000, // ₹2000
    weeklyEnabled: true,
    warningThresholdPct: 80,
    firstDayOfWeek: 1,
    updatedAt: '',
  };

  it('counts only expenses (not income) toward daily & weekly limits', () => {
    const txs = [
      makeTx({ id: '1', type: 'income', amountPaise: 500000, date: '2026-12-19' }),
      makeTx({ id: '2', type: 'expense', amountPaise: 42000, date: '2026-12-19' }), // 84% of ₹500 -> warning
      makeTx({ id: '3', type: 'expense', amountPaise: 100000, date: '2026-12-15' }), // same Mon–Sun week
      makeTx({ id: '4', type: 'expense', amountPaise: 90000, date: '2026-12-10' }), // previous week
    ];
    const res = computeBudgetStatuses(txs, budget, '2026-12-19');
    assert.equal(res.daily.spentPaise, 42000);
    assert.equal(res.daily.status, 'warning');
    assert.equal(res.weekly.spentPaise, 142000);
    assert.equal(res.weekly.status, 'ok');
  });

  it('flags exceeded status cleanly at 100%', () => {
    assert.equal(evaluateLimit(50000, 50000, true, 80).status, 'exceeded');
    assert.equal(evaluateLimit(0, null, false, 80).status, 'unset');
  });

  it('computes category breakdown, no-spend days, and deterministic insights', () => {
    const txs = [
      makeTx({ id: '1', type: 'income', amountPaise: 1000000, date: '2026-12-01' }),
      makeTx({ id: '2', type: 'expense', amountPaise: 60000, categoryId: 'cat_food', categoryName: 'Food', date: '2026-12-02' }),
      makeTx({ id: '3', type: 'expense', amountPaise: 40000, categoryId: 'cat_travel', categoryName: 'Travel', date: '2026-12-02' }),
    ];
    const cur = computeMonthSummary(txs, '2026-12', '2026-12-10');
    const prev = computeMonthSummary([], '2026-11', '2026-12-10');
    assert.equal(cur.incomePaise, 1000000);
    assert.equal(cur.expensePaise, 100000);
    assert.equal(cur.remainingPaise, 900000);
    assert.equal(cur.noSpendDays, 9);
    assert.equal(cur.highestDay?.date, '2026-12-02');
    assert.equal(cur.categoryBreakdown[0].name, 'Food');
    assert.equal(cur.categoryBreakdown[0].percentage, 60);

    const insights = generateOfflineInsights(cur, prev, (p) => formatPaise(p));
    assert.ok(insights.some((i) => i.text.includes('Food is your largest expense category')));
  });
});

describe('Auto festival themes', () => {
  it('activates Christmas, transitions to New Year, then returns to normal automatically', () => {
    assert.equal(getActiveFestival('2026-12-29')?.id, 'christmas');
    assert.equal(getActiveFestival('2026-12-30')?.id, 'christmas');
    assert.equal(getActiveFestival('2026-12-31')?.id, 'new_year');
    assert.equal(getActiveFestival('2027-01-02')?.id, 'new_year');
    assert.equal(getActiveFestival('2027-01-04'), null);
    assert.equal(getNextFestival('2026-12-29').id, 'new_year');
    assert.equal(getNextFestival('2027-01-04').id, 'sankranti');
    assert.equal(getActiveFestival('2026-11-08')?.id, 'diwali');
  });
});
