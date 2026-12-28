import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../theme/ThemeContext';
import { AnimatedSection, EmptyState, NeoCard, ScreenHeader } from '../../components/NeoUI';
import { TransactionRow } from '../../components/TransactionRow';
import { formatDateReadable, formatMonthLabel, shiftMonthKey, toMonthKey } from '../../utils/dates';
import { BORDER, RADIUS } from '../../theme/tokens';
import type { Transaction, TransactionType } from '../../types/models';

type SortMode = 'newest' | 'oldest' | 'highest' | 'lowest';

export default function HistoryScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, categories, formatMoney } = useAppData();

  const [monthKey, setMonthKey] = useState<string | 'all'>(toMonthKey());
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (monthKey !== 'all' && !tx.date.startsWith(monthKey)) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryName !== categoryFilter) return false;
      if (q && !tx.note.toLowerCase().includes(q) && !tx.categoryName.toLowerCase().includes(q) && !tx.paymentMethod.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'oldest') return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      if (sortMode === 'highest') return b.amountPaise - a.amountPaise;
      if (sortMode === 'lowest') return a.amountPaise - b.amountPaise;
      return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    });
  }, [transactions, monthKey, typeFilter, categoryFilter, sortMode, query]);

  const totals = useMemo(() => {
    let inc = 0, exp = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') inc += tx.amountPaise;
      else exp += tx.amountPaise;
    }
    return { inc, exp };
  }, [filtered]);

  const grouped = useMemo(() => {
    if (sortMode === 'highest' || sortMode === 'lowest') {
      return [{ label: sortMode === 'highest' ? 'Highest first' : 'Lowest first', items: filtered }];
    }
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const arr = map.get(tx.date) ?? [];
      arr.push(tx);
      map.set(tx.date, arr);
    }
    return Array.from(map.entries()).map(([date, items]) => ({
      label: `${formatDateReadable(date)} · ${date}`,
      items,
    }));
  }, [filtered, sortMode]);

  const uniqueCatNames = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name));
    transactions.forEach((t) => names.add(t.categoryName));
    return ['all', ...Array.from(names)];
  }, [categories, transactions]);

  const cycleSort = () => {
    Haptics.selectionAsync().catch(() => {});
    const order: SortMode[] = ['newest', 'oldest', 'highest', 'lowest'];
    setSortMode(order[(order.indexOf(sortMode) + 1) % order.length]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10 }}>
      <View style={{ paddingHorizontal: 14 }}>
        <ScreenHeader
          title="History"
          subtitle={`${filtered.length} ${filtered.length === 1 ? 'entry' : 'entries'} · tap any row to edit`}
          right={
            <Pressable
              onPress={cycleSort}
              style={[styles.sortBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Ionicons name="swap-vertical" size={14} color={theme.ink} />
              <Text style={[styles.sortTxt, { color: theme.ink }]}>{sortMode}</Text>
            </Pressable>
          }
        />

        {/* Search Input */}
        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search" size={16} color={theme.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search note, category, or method..."
            placeholderTextColor={theme.muted}
            style={[styles.searchInput, { color: theme.ink }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={16} color={theme.muted} />
            </Pressable>
          ) : null}
        </View>

        {/* Month Switcher + All toggle */}
        <View style={styles.monthBar}>
          <Pressable
            onPress={() => setMonthKey(monthKey === 'all' ? toMonthKey() : shiftMonthKey(monthKey, -1))}
            style={[styles.smallBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="chevron-back" size={15} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() => setMonthKey(monthKey === 'all' ? toMonthKey() : 'all')}
            style={[
              styles.monthPill,
              { backgroundColor: monthKey === 'all' ? theme.yellow : theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.monthTxt, { color: monthKey === 'all' ? theme.accentInk : theme.ink }]}>
              {monthKey === 'all' ? 'All months' : formatMonthLabel(monthKey)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMonthKey(monthKey === 'all' ? toMonthKey() : shiftMonthKey(monthKey, 1))}
            style={[styles.smallBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="chevron-forward" size={15} color={theme.ink} />
          </Pressable>
        </View>

        {/* Type Chips */}
        <View style={styles.chipRow}>
          {(['all', 'expense', 'income'] as const).map((t) => {
            const active = typeFilter === t;
            const bg = active
              ? t === 'income' ? theme.mint : t === 'expense' ? theme.orange : theme.yellow
              : theme.surface2;
            return (
              <Pressable
                key={t}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTypeFilter(t);
                }}
                style={[styles.chip, { backgroundColor: bg, borderColor: theme.border }]}
              >
                <Text style={[styles.chipTxt, { color: active ? theme.accentInk : theme.ink }]}>
                  {t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Category horizontal strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catStrip}>
          {uniqueCatNames.map((name) => {
            const active = categoryFilter === name;
            return (
              <Pressable
                key={name}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setCategoryFilter(name);
                }}
                style={[
                  styles.catPill,
                  {
                    backgroundColor: active ? theme.blue : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.catPillTxt, { color: active ? theme.accentInk : theme.muted }]}>
                  {name === 'all' ? 'All categories' : name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 28, gap: 10 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Filtered Summary Strip */}
        <NeoCard accentColor={theme.blue}>
          <View style={styles.totRow}>
            <View>
              <Text style={[styles.totLbl, { color: theme.muted }]}>Income</Text>
              <Text style={[styles.totVal, { color: theme.positive }]}>{formatMoney(totals.inc)}</Text>
            </View>
            <View>
              <Text style={[styles.totLbl, { color: theme.muted }]}>Expenses</Text>
              <Text style={[styles.totVal, { color: theme.danger }]}>{formatMoney(totals.exp)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.totLbl, { color: theme.muted }]}>Net</Text>
              <Text style={[styles.totVal, { color: theme.ink }]}>{formatMoney(totals.inc - totals.exp)}</Text>
            </View>
          </View>
        </NeoCard>

        {grouped.length === 0 ? (
          <NeoCard>
            <EmptyState
              icon="receipt-outline"
              title="No matching entries"
              message="Try clearing a filter or add your first transaction."
              actionLabel="Add transaction"
              onAction={() => router.push('/(tabs)/add')}
            />
          </NeoCard>
        ) : (
          grouped.map((g, gi) => (
            <AnimatedSection key={g.label} index={gi}>
              <NeoCard headerLeft={g.label}>
                {g.items.map((tx, idx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    formatMoney={formatMoney}
                    showDate={sortMode === 'highest' || sortMode === 'lowest'}
                    isLast={idx === g.items.length - 1}
                    onPress={() => router.push({ pathname: '/transaction-editor', params: { id: tx.id } })}
                  />
                ))}
              </NeoCard>
            </AnimatedSection>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
  },
  sortTxt: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 10,
    height: 40,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  smallBtn: {
    width: 32,
    height: 32,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthPill: {
    flex: 1,
    height: 32,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTxt: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
  },
  chipTxt: {
    fontSize: 12,
    fontWeight: '800',
  },
  catStrip: {
    gap: 6,
    paddingVertical: 4,
    marginBottom: 4,
  },
  catPill: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  catPillTxt: {
    fontSize: 11,
    fontWeight: '700',
  },
  totRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totLbl: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  totVal: {
    fontSize: 15,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
});
