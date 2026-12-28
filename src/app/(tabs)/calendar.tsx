import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../theme/ThemeContext';
import { EVENT_COLORS, EVENT_ICONS } from '../../theme/colors';
import { BORDER, RADIUS } from '../../theme/tokens';
import {
  AnimatedSection,
  BadgePill,
  EmptyState,
  NeoButton,
  NeoCard,
  ScreenHeader,
} from '../../components/NeoUI';
import { TransactionRow } from '../../components/TransactionRow';
import {
  buildMonthCalendarCells,
  eventOccursOnDate,
  formatDateReadable,
  formatMonthLabel,
  formatTime12h,
  getNextOccurrenceDate,
  getWeekdayHeaders,
  shiftMonthKey,
  toLocalDateString,
  toMonthKey,
} from '../../utils/dates';
import { computeMonthSummary } from '../../utils/calculations';

type CalendarMode = 'personal' | 'spending';

export default function CalendarScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, events, budget, formatMoney, toggleEventComplete } = useAppData();

  const today = toLocalDateString();
  const [mode, setMode] = useState<CalendarMode>('personal');
  const [monthKey, setMonthKey] = useState(toMonthKey());
  const [selectedDate, setSelectedDate] = useState(today);

  const cells = useMemo(
    () => buildMonthCalendarCells(monthKey, budget.firstDayOfWeek),
    [monthKey, budget.firstDayOfWeek]
  );
  const headers = useMemo(() => getWeekdayHeaders(budget.firstDayOfWeek), [budget.firstDayOfWeek]);
  const summary = useMemo(() => computeMonthSummary(transactions, monthKey, today), [transactions, monthKey, today]);

  const maxDaySpend = useMemo(() => {
    const vals = Object.values(summary.dailyMap);
    return vals.length > 0 ? Math.max(...vals) : 0;
  }, [summary.dailyMap]);

  const selectedDayTxs = useMemo(
    () => transactions.filter((t) => t.date === selectedDate),
    [transactions, selectedDate]
  );
  const selectedDaySpent = selectedDayTxs
    .filter((t) => t.type === 'expense')
    .reduce((a, b) => a + b.amountPaise, 0);

  const selectedDayEvents = useMemo(
    () => events.filter((e) => eventOccursOnDate(e, selectedDate)),
    [events, selectedDate]
  );

  const upcomingEvents = useMemo(() => {
    return events
      .filter((e) => !e.completed)
      .map((e) => ({ event: e, nextDate: getNextOccurrenceDate(e.date, e.repeatRule, today) }))
      .filter((x): x is { event: typeof events[number]; nextDate: string } => x.nextDate !== null)
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate))
      .slice(0, 8);
  }, [events, today]);

  const spendingIntensityColor = (amount: number) => {
    if (amount <= 0) return 'transparent';
    const ratio = maxDaySpend > 0 ? amount / maxDaySpend : 0;
    if (ratio > 0.72) return theme.orange;
    if (ratio > 0.36) return theme.yellow;
    return theme.mint;
  };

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
        title="Calendar"
        subtitle={mode === 'personal' ? 'Birthdays, plans & reminders' : 'Daily spending & no-spend days'}
      />

      {/* Mode Switcher — keeps Personal Planner and Financial Calendar crystal-clear & separate */}
      <View style={styles.modeRow}>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setMode('personal');
          }}
          style={[
            styles.modeBtn,
            {
              backgroundColor: mode === 'personal' ? theme.blue : theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Ionicons name="notifications-outline" size={16} color={mode === 'personal' ? theme.accentInk : theme.muted} />
          <Text style={[styles.modeTxt, { color: mode === 'personal' ? theme.accentInk : theme.ink }]}>
            Personal events
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setMode('spending');
          }}
          style={[
            styles.modeBtn,
            {
              backgroundColor: mode === 'spending' ? theme.yellow : theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Ionicons name="wallet-outline" size={16} color={mode === 'spending' ? theme.accentInk : theme.muted} />
          <Text style={[styles.modeTxt, { color: mode === 'spending' ? theme.accentInk : theme.ink }]}>
            Spending map
          </Text>
        </Pressable>
      </View>

      {/* Month Grid Card */}
      <AnimatedSection index={0}>
        <NeoCard accentColor={mode === 'personal' ? theme.blue : theme.yellow}>
          <View style={styles.calHead}>
            <Pressable
              onPress={() => setMonthKey(shiftMonthKey(monthKey, -1))}
              style={[styles.navBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
            >
              <Ionicons name="chevron-back" size={16} color={theme.ink} />
            </Pressable>
            <Text style={[styles.calTitle, { color: theme.ink }]}>{formatMonthLabel(monthKey, true)}</Text>
            <Pressable
              onPress={() => setMonthKey(shiftMonthKey(monthKey, 1))}
              style={[styles.navBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
            >
              <Ionicons name="chevron-forward" size={16} color={theme.ink} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {headers.map((h) => (
              <Text key={h} style={[styles.weekTxt, { color: theme.muted }]}>
                {h.slice(0, 2)}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((cell) => {
              const dayNum = Number(cell.date.slice(8, 10));
              const isSelected = cell.date === selectedDate;
              const isToday = cell.date === today;
              const daySpend = summary.dailyMap[cell.date] ?? 0;
              const dayEvents = events.filter((e) => eventOccursOnDate(e, cell.date));
              const isPastNoSpend =
                mode === 'spending' && cell.inMonth && cell.date <= today && daySpend === 0;

              const cellBg =
                mode === 'spending' && cell.inMonth && daySpend > 0
                  ? spendingIntensityColor(daySpend)
                  : isSelected
                    ? theme.surface2
                    : 'transparent';

              return (
                <Pressable
                  key={cell.date}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSelectedDate(cell.date);
                    if (!cell.inMonth) setMonthKey(cell.date.slice(0, 7));
                  }}
                  style={[
                    styles.cell,
                    {
                      backgroundColor: cellBg,
                      borderColor: isSelected ? theme.border : isToday ? theme.border : 'transparent',
                      borderWidth: isSelected ? 2 : isToday ? 1.5 : 0,
                      opacity: cell.inMonth ? 1 : 0.35,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.cellNum,
                      {
                        color:
                          mode === 'spending' && daySpend > 0 && cell.inMonth
                            ? theme.accentInk
                            : theme.ink,
                      },
                    ]}
                  >
                    {dayNum}
                  </Text>

                  {mode === 'personal' ? (
                    <View style={styles.dotsRow}>
                      {dayEvents.slice(0, 3).map((ev) => (
                        <View
                          key={ev.id}
                          style={[
                            styles.dot,
                            {
                              backgroundColor: EVENT_COLORS[ev.eventType] ?? theme.blue,
                              borderColor: theme.border,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  ) : daySpend > 0 && cell.inMonth ? (
                    <Text style={[styles.cellSpend, { color: theme.accentInk }]} numberOfLines={1}>
                      {formatMoney(daySpend, { compact: true })}
                    </Text>
                  ) : isPastNoSpend ? (
                    <View style={[styles.noSpendDot, { backgroundColor: theme.mint }]} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {mode === 'spending' ? (
            <View style={styles.legendRow}>
              <Text style={[styles.legTxt, { color: theme.muted }]}>
                No-spend days: {summary.noSpendDays}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={[styles.swatch, { backgroundColor: theme.mint, borderColor: theme.border }]} />
                <View style={[styles.swatch, { backgroundColor: theme.yellow, borderColor: theme.border }]} />
                <View style={[styles.swatch, { backgroundColor: theme.orange, borderColor: theme.border }]} />
                <Text style={[styles.legTxt, { color: theme.muted }]}>Low → High</Text>
              </View>
            </View>
          ) : null}
        </NeoCard>
      </AnimatedSection>

      {/* Selected Day Panel */}
      <AnimatedSection index={1}>
        {mode === 'personal' ? (
          <NeoCard
            headerLeft={`${formatDateReadable(selectedDate)} · ${selectedDate}`}
            headerRight={
              <NeoButton
                label="Add event"
                variant="blue"
                icon="add"
                compact
                onPress={() => router.push({ pathname: '/event-editor', params: { date: selectedDate } })}
              />
            }
          >
            {selectedDayEvents.length === 0 ? (
              <Text style={[styles.emptyInline, { color: theme.muted }]}>
                No events or reminders on this date.
              </Text>
            ) : (
              <View style={{ gap: 8 }}>
                {selectedDayEvents.map((ev) => (
                  <Pressable
                    key={ev.id}
                    onPress={() => router.push({ pathname: '/event-editor', params: { id: ev.id } })}
                    style={[
                      styles.evCard,
                      {
                        backgroundColor: theme.surface2,
                        borderColor: theme.border,
                        opacity: ev.completed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.evIcon,
                        { backgroundColor: EVENT_COLORS[ev.eventType] ?? theme.blue, borderColor: theme.border },
                      ]}
                    >
                      <Ionicons name={EVENT_ICONS[ev.eventType] ?? 'calendar'} size={15} color={theme.accentInk} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.evTitle,
                          { color: theme.ink, textDecorationLine: ev.completed ? 'line-through' : 'none' },
                        ]}
                        numberOfLines={1}
                      >
                        {ev.title}
                      </Text>
                      <Text style={[styles.evSub, { color: theme.muted }]}>
                        {ev.allDay ? 'All day' : formatTime12h(ev.time)}
                        {ev.repeatRule !== 'none' ? ` · repeats ${ev.repeatRule}` : ''}
                        {ev.reminderEnabled ? ' · reminder on' : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        toggleEventComplete(ev);
                      }}
                      hitSlop={8}
                    >
                      <Ionicons
                        name={ev.completed ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={theme.ink}
                      />
                    </Pressable>
                  </Pressable>
                ))}
              </View>
            )}
          </NeoCard>
        ) : (
          <NeoCard
            headerLeft={`${formatDateReadable(selectedDate)} · ${formatMoney(selectedDaySpent)} spent`}
            headerRight={
              <NeoButton
                label="Add entry"
                variant="yellow"
                icon="add"
                compact
                onPress={() => router.push({ pathname: '/(tabs)/add', params: { date: selectedDate } })}
              />
            }
          >
            {selectedDayTxs.length === 0 ? (
              <Text style={[styles.emptyInline, { color: theme.muted }]}>
                No transactions recorded on this date.
              </Text>
            ) : (
              selectedDayTxs.map((tx, idx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  formatMoney={formatMoney}
                  showDate={false}
                  isLast={idx === selectedDayTxs.length - 1}
                  onPress={() => router.push({ pathname: '/transaction-editor', params: { id: tx.id } })}
                />
              ))
            )}
          </NeoCard>
        )}
      </AnimatedSection>

      {/* Upcoming Events list (Personal mode) */}
      {mode === 'personal' ? (
        <AnimatedSection index={2}>
          <NeoCard headerLeft="Upcoming reminders & events">
            {upcomingEvents.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No upcoming events"
                message="Save birthdays, appointments, or deadlines and get local Android reminders."
                actionLabel="Add first event"
                onAction={() => router.push({ pathname: '/event-editor', params: { date: today } })}
              />
            ) : (
              <View style={{ gap: 8 }}>
                {upcomingEvents.map(({ event, nextDate }) => (
                  <Pressable
                    key={event.id}
                    onPress={() => router.push({ pathname: '/event-editor', params: { id: event.id } })}
                    style={styles.upRow}
                  >
                    <View
                      style={[
                        styles.evDotLg,
                        { backgroundColor: EVENT_COLORS[event.eventType] ?? theme.blue, borderColor: theme.border },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.evTitle, { color: theme.ink }]} numberOfLines={1}>
                        {event.title}
                      </Text>
                      <Text style={[styles.evSub, { color: theme.muted }]}>
                        {formatDateReadable(nextDate)} · {event.allDay ? 'All day' : formatTime12h(event.time)}
                        {event.repeatRule !== 'none' ? ` · ${event.repeatRule}` : ''}
                      </Text>
                    </View>
                    <BadgePill label={event.eventType} />
                  </Pressable>
                ))}
              </View>
            )}
          </NeoCard>
        </AnimatedSection>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
  },
  modeTxt: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  calHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekTxt: {
    flex: 1,
    textAlign: 'center',
    fontSize: 10.5,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.285%',
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.badge,
    paddingVertical: 3,
    gap: 2,
  },
  cellNum: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  cellSpend: {
    fontSize: 8.5,
    fontWeight: '800',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 2,
    height: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 1,
    borderWidth: 1,
  },
  noSpendDot: {
    width: 5,
    height: 5,
    borderRadius: 1,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(120,115,105,0.2)',
  },
  legTxt: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  swatch: {
    width: 10,
    height: 10,
    borderWidth: 1,
  },
  emptyInline: {
    fontSize: 12.5,
    fontWeight: '600',
    paddingVertical: 4,
  },
  evCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    padding: 9,
  },
  evIcon: {
    width: 30,
    height: 30,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  evSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  upRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  evDotLg: {
    width: 12,
    height: 12,
    borderWidth: BORDER.thin,
    borderRadius: 2,
  },
});
