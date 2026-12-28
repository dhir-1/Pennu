import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../theme/ThemeContext';
import { useMascot } from '../../features/mascot/MascotContext';
import { PenguinMascot } from '../../features/mascot/PenguinMascot';
import {
  AnimatedProgressBar,
  AnimatedSection,
  BadgePill,
  EmptyState,
  NeoButton,
  NeoCard,
  StackedCategoryBar,
} from '../../components/NeoUI';
import { TransactionRow } from '../../components/TransactionRow';
import { computeBudgetStatuses, computeMonthSummary } from '../../utils/calculations';
import {
  daysBetween,
  formatDateReadable,
  formatMonthLabel,
  formatTime12h,
  getNextOccurrenceDate,
  getWeekRangeLabel,
  shiftMonthKey,
  toLocalDateString,
  toMonthKey,
} from '../../utils/dates';
import { BORDER, RADIUS } from '../../theme/tokens';
import {
  FestivalBackdropParticles,
  FestivalGarland,
  FestivalGreetingBanner,
} from '../../components/FestivalDecor';

const PENNU_APP_ICON = require('../../../assets/pennu-profile-pic.png');

export default function HomeScreen() {
  const { theme, activeFestival } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { trigger } = useMascot();
  const { ready, transactions, budget, events, goals, settings, formatMoney } = useAppData();

  const today = toLocalDateString();
  const [monthKey, setMonthKey] = useState(toMonthKey());

  const summary = useMemo(() => computeMonthSummary(transactions, monthKey, today), [transactions, monthKey, today]);
  const budgetStatus = useMemo(() => computeBudgetStatuses(transactions, budget, today), [transactions, budget, today]);

  const recentTxs = useMemo(() => {
    return transactions
      .filter((t) => t.date.startsWith(monthKey))
      .slice(0, 4);
  }, [transactions, monthKey]);

  const nextUpcomingEvent = useMemo(() => {
    const candidates = events
      .filter((e) => !e.completed)
      .map((e) => ({ event: e, nextDate: getNextOccurrenceDate(e.date, e.repeatRule, today) }))
      .filter((x): x is { event: typeof events[number]; nextDate: string } => x.nextDate !== null)
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate));
    return candidates[0] ?? null;
  }, [events, today]);

  const activeGoal = useMemo(
    () => goals.find((g) => !g.completedAt) ?? goals[0] ?? null,
    [goals]
  );

  const changeMonth = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = shiftMonthKey(monthKey, delta);
    setMonthKey(next);
    trigger('thinking', formatMonthLabel(next));
  };

  const dailyBarColor =
    budgetStatus.daily.status === 'exceeded'
      ? theme.orange
      : budgetStatus.daily.status === 'warning'
        ? theme.yellow
        : theme.mint;
  const weeklyBarColor =
    budgetStatus.weekly.status === 'exceeded'
      ? theme.orange
      : budgetStatus.weekly.status === 'warning'
        ? theme.yellow
        : theme.mint;

  const hasAnyTx = transactions.length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <FestivalBackdropParticles reducedMotion={settings.reducedMotion} />
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 14,
          paddingBottom: 28,
          gap: 11,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Festive twinkling garland (only visible during active festivals!) */}
        <FestivalGarland reducedMotion={settings.reducedMotion} />

        {/* Top App Header */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.brandIconWrap}>
            <View style={[styles.brandIconShadow, { backgroundColor: theme.shadow }]} />
            <Image
              source={PENNU_APP_ICON}
              style={[styles.brandIcon, { borderColor: theme.border, backgroundColor: theme.yellow }]}
              resizeMode="cover"
            />
          </View>
          <Text style={[styles.brand, { color: theme.ink }]}>Pennu</Text>
        </View>
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => changeMonth(-1)}
            style={[styles.monthBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            accessibilityLabel="Previous month"
          >
            <Ionicons name="chevron-back" size={16} color={theme.ink} />
          </Pressable>
          <Text style={[styles.monthLbl, { color: theme.ink }]}>{formatMonthLabel(monthKey)}</Text>
          <Pressable
            onPress={() => changeMonth(1)}
            style={[styles.monthBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            accessibilityLabel="Next month"
          >
            <Ionicons name="chevron-forward" size={16} color={theme.ink} />
          </Pressable>
        </View>
      </View>

      {/* Festive Greeting Banner (only visible during active festivals) */}
      {activeFestival ? (
        <AnimatedSection index={0}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              trigger('celebrate', activeFestival.greeting);
            }}
          >
            <FestivalGreetingBanner reducedMotion={settings.reducedMotion} />
          </Pressable>
        </AnimatedSection>
      ) : null}

      {/* Hero Balance Card with BORDERLESS 72x72 Calm-Alive Penguin Perched on Top-Right Edge! */}
      <AnimatedSection index={0} style={{ marginTop: 34 }}>
        <View style={styles.heroAnchor}>
          <View style={styles.penguinPerch}>
            <PenguinMascot size={72} reducedMotionPref={settings.reducedMotion} />
          </View>
          <NeoCard accentColor={theme.blue} shadowOffset={3}>
            <View style={styles.heroContent}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.kpiLabel, { color: theme.muted }]}>Left this month</Text>
                <Text
                  style={[
                    styles.heroVal,
                    { color: summary.remainingPaise < 0 ? theme.danger : theme.ink },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {formatMoney(summary.remainingPaise)}
                </Text>
              </View>
              {summary.daysElapsed > 0 ? (
                <BadgePill
                  label={`${summary.noSpendDays} calm ${summary.noSpendDays === 1 ? 'day' : 'days'}`}
                  color={theme.mint}
                />
              ) : null}
            </View>
          </NeoCard>
        </View>
      </AnimatedSection>

      {/* Income / Expenses KPI row */}
      <AnimatedSection index={1}>
        <View style={styles.kpiRow}>
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/(tabs)/history');
            }}
          >
            <NeoCard accentColor={theme.mint}>
              <Text style={[styles.kpiLabel, { color: theme.muted }]}>Income</Text>
              <Text style={[styles.kpiVal, { color: theme.ink }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(summary.incomePaise)}
              </Text>
              <Text style={[styles.kpiMeta, { color: theme.muted }]}>
                {summary.incomeCount} {summary.incomeCount === 1 ? 'entry' : 'entries'}
              </Text>
            </NeoCard>
          </Pressable>
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/analytics');
            }}
          >
            <NeoCard accentColor={theme.orange}>
              <Text style={[styles.kpiLabel, { color: theme.muted }]}>Expenses</Text>
              <Text style={[styles.kpiVal, { color: theme.danger }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(summary.expensePaise)}
              </Text>
              <Text style={[styles.kpiMeta, { color: theme.muted }]}>
                {summary.expenseCount} {summary.expenseCount === 1 ? 'entry' : 'entries'}
              </Text>
            </NeoCard>
          </Pressable>
        </View>
      </AnimatedSection>

      {/* Quick Actions */}
      <AnimatedSection index={2}>
        <View style={styles.quickRow}>
          <NeoButton
            label="Expense"
            icon="remove-circle-outline"
            variant="orange"
            compact
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/(tabs)/add', params: { type: 'expense' } })}
          />
          <NeoButton
            label="Income"
            icon="add-circle-outline"
            variant="mint"
            compact
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/(tabs)/add', params: { type: 'income' } })}
          />
          <NeoButton
            label="Reminder"
            icon="notifications-outline"
            variant="blue"
            compact
            style={{ flex: 1 }}
            onPress={() => router.push('/event-editor')}
          />
        </View>
      </AnimatedSection>

      {/* Spending Limits */}
      <AnimatedSection index={3}>
        <NeoCard
          headerLeft="Spending limits"
          headerRight={
            <Pressable onPress={() => router.push('/budgets')} hitSlop={8}>
              <BadgePill label={getWeekRangeLabel(today, budget.firstDayOfWeek)} />
            </Pressable>
          }
        >
          {budgetStatus.daily.status === 'unset' && budgetStatus.weekly.status === 'unset' ? (
            <Pressable
              onPress={() => router.push('/budgets')}
              style={styles.unsetRow}
            >
              <Text style={[styles.unsetText, { color: theme.muted }]}>
                No daily or weekly limit set yet. Tap to set your own calm limits.
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.ink} />
            </Pressable>
          ) : (
            <View style={{ gap: 10 }}>
              {budgetStatus.daily.status !== 'unset' && budgetStatus.daily.limitPaise ? (
                <Pressable onPress={() => router.push('/budgets')}>
                  <View style={styles.barHead}>
                    <Text style={[styles.barLabel, { color: theme.ink }]}>Today</Text>
                    <Text style={[styles.barSub, { color: theme.muted }]}>
                      {formatMoney(budgetStatus.daily.spentPaise)} / {formatMoney(budgetStatus.daily.limitPaise)} (
                      {Math.round(budgetStatus.daily.pctUsed)}%)
                    </Text>
                  </View>
                  <AnimatedProgressBar progress={budgetStatus.daily.pctUsed / 100} color={dailyBarColor} />
                </Pressable>
              ) : null}
              {budgetStatus.weekly.status !== 'unset' && budgetStatus.weekly.limitPaise ? (
                <Pressable onPress={() => router.push('/budgets')}>
                  <View style={styles.barHead}>
                    <Text style={[styles.barLabel, { color: theme.ink }]}>This week</Text>
                    <Text style={[styles.barSub, { color: theme.muted }]}>
                      {formatMoney(budgetStatus.weekly.spentPaise)} / {formatMoney(budgetStatus.weekly.limitPaise)} (
                      {Math.round(budgetStatus.weekly.pctUsed)}%)
                    </Text>
                  </View>
                  <AnimatedProgressBar progress={budgetStatus.weekly.pctUsed / 100} color={weeklyBarColor} />
                </Pressable>
              ) : null}
            </View>
          )}
        </NeoCard>
      </AnimatedSection>

      {/* Top Categories — 100% REAL computed SQLite breakdown with animated stacked bar */}
      <AnimatedSection index={4}>
        <NeoCard
          headerLeft="Top categories"
          headerRight={
            <Pressable onPress={() => router.push('/analytics')} hitSlop={8}>
              <Text style={[styles.linkText, { color: theme.ink }]}>Analytics</Text>
            </Pressable>
          }
        >
          <StackedCategoryBar items={summary.categoryBreakdown} formatMoney={formatMoney} />
        </NeoCard>
      </AnimatedSection>

      {/* Active Savings Goal */}
      {activeGoal ? (
        <AnimatedSection index={5}>
          <Pressable onPress={() => router.push('/goals')}>
            <NeoCard accentColor={theme.mint}>
              <View style={styles.barHead}>
                <Text style={[styles.barLabel, { color: theme.ink }]} numberOfLines={1}>
                  {activeGoal.name}
                </Text>
                <Text style={[styles.barSub, { color: theme.muted }]}>
                  {formatMoney(activeGoal.currentPaise)} / {formatMoney(activeGoal.targetPaise)}
                </Text>
              </View>
              <AnimatedProgressBar
                progress={activeGoal.targetPaise > 0 ? activeGoal.currentPaise / activeGoal.targetPaise : 0}
                color={activeGoal.completedAt ? theme.yellow : theme.mint}
              />
            </NeoCard>
          </Pressable>
        </AnimatedSection>
      ) : null}

      {/* Next Upcoming Personal Event */}
      {nextUpcomingEvent ? (
        <AnimatedSection index={6}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/event-editor', params: { id: nextUpcomingEvent.event.id } })
            }
          >
            <NeoCard accentColor={theme.blue}>
              <View style={styles.eventRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.eventTitle, { color: theme.ink }]} numberOfLines={1}>
                    {nextUpcomingEvent.event.title}
                  </Text>
                  <Text style={[styles.eventSub, { color: theme.muted }]}>
                    {formatDateReadable(nextUpcomingEvent.nextDate)} ·{' '}
                    {nextUpcomingEvent.event.allDay ? 'All day' : formatTime12h(nextUpcomingEvent.event.time)}
                    {nextUpcomingEvent.event.repeatRule !== 'none' ? ` · ${nextUpcomingEvent.event.repeatRule}` : ''}
                  </Text>
                </View>
                {(() => {
                  const diff = daysBetween(today, nextUpcomingEvent.nextDate);
                  return (
                    <BadgePill
                      label={diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : `In ${diff}d`}
                      color={diff <= 1 ? theme.yellow : theme.surface2}
                    />
                  );
                })()}
              </View>
            </NeoCard>
          </Pressable>
        </AnimatedSection>
      ) : null}

      {/* Recent Transactions (or friendly Empty State) */}
      <AnimatedSection index={7}>
        <NeoCard
          headerLeft={hasAnyTx ? 'Recent' : 'Getting started'}
          headerRight={
            hasAnyTx ? (
              <Pressable onPress={() => router.push('/(tabs)/history')} hitSlop={8}>
                <Text style={[styles.linkText, { color: theme.ink }]}>View all</Text>
              </Pressable>
            ) : null
          }
        >
          {ready && !hasAnyTx ? (
            <EmptyState
              icon="wallet-outline"
              title="Your ledger is ready"
              message="Everything stays privately on your phone. Add your first expense or income to bring Pennu to life."
              actionLabel="Add first transaction"
              onAction={() => router.push('/(tabs)/add')}
            />
          ) : recentTxs.length === 0 ? (
            <EmptyState
              icon="calendar-clear-outline"
              title={`Nothing in ${formatMonthLabel(monthKey)}`}
              message="Switch months above or add a new entry for this month."
              actionLabel="Add transaction"
              onAction={() => router.push('/(tabs)/add')}
            />
          ) : (
            <View>
              {recentTxs.map((tx, idx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  formatMoney={formatMoney}
                  isLast={idx === recentTxs.length - 1}
                  onPress={() =>
                    router.push({ pathname: '/transaction-editor', params: { id: tx.id } })
                  }
                />
              ))}
            </View>
          )}
        </NeoCard>
      </AnimatedSection>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIconWrap: {
    position: 'relative',
    width: 30,
    height: 30,
  },
  brandIconShadow: {
    position: 'absolute',
    left: 2,
    top: 2,
    right: -2,
    bottom: -2,
    borderRadius: RADIUS.control,
  },
  brandIcon: {
    width: 30,
    height: 30,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
  },
  brand: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.5,
    includeFontPadding: false,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthBtn: {
    width: 28,
    height: 28,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLbl: {
    fontSize: 13,
    fontWeight: '800',
    minWidth: 74,
    textAlign: 'center',
    includeFontPadding: false,
  },
  heroAnchor: {
    position: 'relative',
  },
  penguinPerch: {
    position: 'absolute',
    right: 6,
    top: -66,
    zIndex: 10,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroVal: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  kpiMeta: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  barHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  barLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  barSub: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  unsetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  unsetText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
  },
  linkText: {
    fontSize: 11,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eventTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  eventSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
