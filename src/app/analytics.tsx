import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import {
  AnimatedProgressBar,
  AnimatedSection,
  BadgePill,
  EmptyState,
  NeoCard,
  ScreenHeader,
  StackedCategoryBar,
} from '../components/NeoUI';
import {
  buildMonthlyTrend,
  computeMonthSummary,
  generateOfflineInsights,
} from '../utils/calculations';
import {
  formatDateReadable,
  formatMonthLabel,
  getMonthBounds,
  shiftMonthKey,
  toLocalDateString,
  toMonthKey,
} from '../utils/dates';
import { BORDER, RADIUS } from '../theme/tokens';

export default function AnalyticsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, formatMoney } = useAppData();

  const today = toLocalDateString();
  const [monthKey, setMonthKey] = useState(toMonthKey());

  const current = useMemo(() => computeMonthSummary(transactions, monthKey, today), [transactions, monthKey, today]);
  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const previous = useMemo(() => computeMonthSummary(transactions, prevMonthKey, today), [transactions, prevMonthKey, today]);
  const trend = useMemo(() => buildMonthlyTrend(transactions, monthKey, 6), [transactions, monthKey]);
  const insights = useMemo(
    () => generateOfflineInsights(current, previous, (p) => formatMoney(p)),
    [current, previous, formatMoney]
  );

  const maxTrendVal = Math.max(
    1,
    ...trend.map((m) => Math.max(m.incomePaise, m.expensePaise))
  );

  const { daysCount } = getMonthBounds(monthKey);
  const dailySeries = useMemo(() => {
    const arr = [];
    for (let d = 1; d <= daysCount; d++) {
      const ds = `${monthKey}-${String(d).padStart(2, '0')}`;
      arr.push({ day: d, spent: current.dailyMap[ds] ?? 0 });
    }
    return arr;
  }, [monthKey, daysCount, current.dailyMap]);
  const maxDaily = Math.max(1, ...dailySeries.map((d) => d.spent));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 10,
        paddingHorizontal: 14,
        paddingBottom: 28,
        gap: 11,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Analytics"
        subtitle="Computed offline from your SQLite records"
        onBack={() => router.back()}
      />

      {/* Month Switcher */}
      <View style={styles.monthBar}>
        <Pressable
          onPress={() => setMonthKey(shiftMonthKey(monthKey, -1))}
          style={[styles.navBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="chevron-back" size={16} color={theme.ink} />
        </Pressable>
        <Text style={[styles.monthTitle, { color: theme.ink }]}>{formatMonthLabel(monthKey, true)}</Text>
        <Pressable
          onPress={() => setMonthKey(shiftMonthKey(monthKey, 1))}
          style={[styles.navBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="chevron-forward" size={16} color={theme.ink} />
        </Pressable>
      </View>

      {current.transactionCount === 0 && previous.transactionCount === 0 ? (
        <NeoCard>
          <EmptyState
            icon="stats-chart-outline"
            title="Not enough data yet"
            message="Record a few expenses or income entries to unlock charts and spending insights."
            actionLabel="Add transaction"
            onAction={() => router.push('/(tabs)/add')}
          />
        </NeoCard>
      ) : (
        <>
          {/* Quick Stat Tiles */}
          <AnimatedSection index={0}>
            <View style={styles.statGrid}>
              <NeoCard accentColor={theme.yellow} style={{ flex: 1 }}>
                <Text style={[styles.statLbl, { color: theme.muted }]}>Avg daily spend</Text>
                <Text style={[styles.statVal, { color: theme.ink }]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatMoney(current.avgDailyExpensePaise)}
                </Text>
              </NeoCard>
              <NeoCard accentColor={theme.mint} style={{ flex: 1 }}>
                <Text style={[styles.statLbl, { color: theme.muted }]}>No-spend days</Text>
                <Text style={[styles.statVal, { color: theme.ink }]}>
                  {current.noSpendDays}
                </Text>
              </NeoCard>
            </View>
          </AnimatedSection>

          <AnimatedSection index={1}>
            <View style={styles.statGrid}>
              <NeoCard accentColor={theme.orange} style={{ flex: 1 }}>
                <Text style={[styles.statLbl, { color: theme.muted }]}>Highest day</Text>
                <Text style={[styles.statVal, { color: theme.danger }]} numberOfLines={1} adjustsFontSizeToFit>
                  {current.highestDay ? formatMoney(current.highestDay.amountPaise) : '—'}
                </Text>
                <Text style={[styles.statSub, { color: theme.muted }]}>
                  {current.highestDay ? formatDateReadable(current.highestDay.date) : 'No expenses'}
                </Text>
              </NeoCard>
              <NeoCard accentColor={theme.blue} style={{ flex: 1 }}>
                <Text style={[styles.statLbl, { color: theme.muted }]}>vs Last month</Text>
                <Text style={[styles.statVal, { color: theme.ink }]} numberOfLines={1} adjustsFontSizeToFit>
                  {previous.expensePaise > 0
                    ? `${current.expensePaise - previous.expensePaise >= 0 ? '+' : '-'}${Math.round(
                        (Math.abs(current.expensePaise - previous.expensePaise) / previous.expensePaise) * 100
                      )}%`
                    : '—'}
                </Text>
                <Text style={[styles.statSub, { color: theme.muted }]}>
                  {previous.expensePaise > 0 ? `Prev: ${formatMoney(previous.expensePaise)}` : 'No prior data'}
                </Text>
              </NeoCard>
            </View>
          </AnimatedSection>

          {/* Top Categories Stacked Bar + List */}
          <AnimatedSection index={2}>
            <NeoCard headerLeft="Expenses by category">
              <StackedCategoryBar items={current.categoryBreakdown} formatMoney={formatMoney} />
              {current.categoryBreakdown.length > 0 ? (
                <View style={{ marginTop: 12, gap: 10 }}>
                  {current.categoryBreakdown.map((cat) => (
                    <View key={cat.categoryKey}>
                      <View style={styles.catRowHead}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name={cat.icon as keyof typeof Ionicons.glyphMap} size={14} color={theme.ink} />
                          <Text style={[styles.catName, { color: theme.ink }]}>{cat.name}</Text>
                        </View>
                        <Text style={[styles.catAmt, { color: theme.muted }]}>
                          {formatMoney(cat.amountPaise)} · {Math.round(cat.percentage)}%
                        </Text>
                      </View>
                      <AnimatedProgressBar progress={cat.percentage / 100} color={cat.color} height={9} />
                    </View>
                  ))}
                </View>
              ) : null}
            </NeoCard>
          </AnimatedSection>

          {/* 6-Month Income vs Expenses Chart */}
          <AnimatedSection index={3}>
            <NeoCard
              headerLeft="Income vs expenses (6 months)"
              headerRight={
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <BadgePill label="In" color={theme.mint} />
                  <BadgePill label="Out" color={theme.orange} />
                </View>
              }
            >
              <View style={{ alignItems: 'center' }}>
                <Svg width="100%" height={138} viewBox="0 0 320 138">
                  {trend.map((m, i) => {
                    const groupX = 10 + i * 51;
                    const incH = Math.max(m.incomePaise > 0 ? 4 : 0, Math.round((m.incomePaise / maxTrendVal) * 100));
                    const expH = Math.max(m.expensePaise > 0 ? 4 : 0, Math.round((m.expensePaise / maxTrendVal) * 100));
                    return (
                      <React.Fragment key={m.monthKey}>
                        <Rect
                          x={groupX}
                          y={112 - incH}
                          width={16}
                          height={incH}
                          fill={theme.mint}
                          stroke={theme.border}
                          strokeWidth={1.5}
                        />
                        <Rect
                          x={groupX + 19}
                          y={112 - expH}
                          width={16}
                          height={expH}
                          fill={theme.orange}
                          stroke={theme.border}
                          strokeWidth={1.5}
                        />
                        <SvgText
                          x={groupX + 17.5}
                          y={128}
                          fontSize="10"
                          fontWeight="700"
                          fill={m.monthKey === monthKey ? theme.ink : theme.muted}
                          textAnchor="middle"
                        >
                          {m.label}
                        </SvgText>
                      </React.Fragment>
                    );
                  })}
                </Svg>
              </View>
            </NeoCard>
          </AnimatedSection>

          {/* Daily Spending Trend Chart */}
          <AnimatedSection index={4}>
            <NeoCard headerLeft={`Daily spending · ${formatMonthLabel(monthKey)}`}>
              {current.expensePaise === 0 ? (
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.muted }}>
                  No expenses logged in this month yet.
                </Text>
              ) : (
                <Svg width="100%" height={98} viewBox="0 0 310 98">
                  {dailySeries.map((d) => {
                    const barW = Math.max(4, 290 / daysCount - 2);
                    const x = 10 + (d.day - 1) * (290 / daysCount);
                    const h = d.spent > 0 ? Math.max(4, Math.round((d.spent / maxDaily) * 70)) : 2;
                    return (
                      <React.Fragment key={d.day}>
                        <Rect
                          x={x}
                          y={78 - h}
                          width={barW}
                          height={h}
                          fill={d.spent > 0 ? (d.spent === maxDaily ? theme.orange : theme.yellow) : theme.surface2}
                          stroke={d.spent > 0 ? theme.border : 'transparent'}
                          strokeWidth={0.8}
                        />
                        {(d.day === 1 || d.day === 10 || d.day === 20 || d.day === daysCount) ? (
                          <SvgText x={x + barW / 2} y={92} fontSize="9" fontWeight="700" fill={theme.muted} textAnchor="middle">
                            {d.day}
                          </SvgText>
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </Svg>
              )}
            </NeoCard>
          </AnimatedSection>

          {/* Deterministic Offline Insights */}
          <AnimatedSection index={5}>
            <NeoCard headerLeft="Insights" accentColor={theme.blue}>
              <View style={{ gap: 8 }}>
                {insights.map((ins) => (
                  <View key={ins.id} style={styles.insightRow}>
                    <BadgePill
                      label={ins.kind === 'fact' ? 'Fact' : 'Idea'}
                      color={ins.kind === 'fact' ? theme.mint : theme.yellow}
                    />
                    <Text style={[styles.insightTxt, { color: theme.ink }]}>{ins.text}</Text>
                  </View>
                ))}
              </View>
            </NeoCard>
          </AnimatedSection>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statLbl: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  statVal: {
    fontSize: 19,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  statSub: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  catRowHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  catName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  catAmt: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  insightTxt: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
});
