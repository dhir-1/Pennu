import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import {
  AnimatedProgressBar,
  AnimatedSection,
  BadgePill,
  NeoButton,
  NeoCard,
  ScreenHeader,
} from '../components/NeoUI';
import { computeBudgetStatuses } from '../utils/calculations';
import { paiseToInputString, parseAmountToPaise } from '../utils/currency';
import { getWeekRangeLabel, toLocalDateString } from '../utils/dates';

const WEEK_DAYS = [
  { id: 1, label: 'Mon' },
  { id: 0, label: 'Sun' },
  { id: 6, label: 'Sat' },
];

const THRESHOLDS = [60, 70, 80, 90];

export default function BudgetsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, budget, settings, formatMoney, saveBudget } = useAppData();

  const [dailyEnabled, setDailyEnabled] = useState(budget.dailyEnabled);
  const [dailyStr, setDailyStr] = useState(paiseToInputString(budget.dailyLimitPaise));
  const [weeklyEnabled, setWeeklyEnabled] = useState(budget.weeklyEnabled);
  const [weeklyStr, setWeeklyStr] = useState(paiseToInputString(budget.weeklyLimitPaise));
  const [threshold, setThreshold] = useState(budget.warningThresholdPct);
  const [firstDay, setFirstDay] = useState(budget.firstDayOfWeek);
  const [error, setError] = useState<string | null>(null);

  const today = toLocalDateString();
  const liveStatus = useMemo(
    () => computeBudgetStatuses(transactions, {
      ...budget,
      dailyEnabled,
      dailyLimitPaise: parseAmountToPaise(dailyStr),
      weeklyEnabled,
      weeklyLimitPaise: parseAmountToPaise(weeklyStr),
      warningThresholdPct: threshold,
      firstDayOfWeek: firstDay,
    }, today),
    [transactions, budget, dailyEnabled, dailyStr, weeklyEnabled, weeklyStr, threshold, firstDay, today]
  );

  const handleSave = async () => {
    setError(null);
    const dPaise = dailyStr.trim() ? parseAmountToPaise(dailyStr) : null;
    const wPaise = weeklyStr.trim() ? parseAmountToPaise(weeklyStr) : null;
    if (dailyEnabled && (dPaise === null || dPaise <= 0)) {
      setError('Enter a valid daily spending limit above 0, or turn it off.');
      return;
    }
    if (weeklyEnabled && (wPaise === null || wPaise <= 0)) {
      setError('Enter a valid weekly spending limit above 0, or turn it off.');
      return;
    }
    await saveBudget({
      dailyEnabled,
      dailyLimitPaise: dPaise,
      weeklyEnabled,
      weeklyLimitPaise: wPaise,
      warningThresholdPct: threshold,
      firstDayOfWeek: firstDay,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader
        title="Spending limits"
        subtitle="Counts expenses only, using each entry's date"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Daily Limit */}
        <AnimatedSection index={0}>
          <NeoCard accentColor={theme.mint}>
            <View style={styles.switchRow}>
              <Text style={[styles.title, { color: theme.ink }]}>Daily spending limit</Text>
              <Switch
                value={dailyEnabled}
                onValueChange={setDailyEnabled}
                trackColor={{ false: theme.surface2, true: theme.mint }}
                thumbColor={theme.ink}
              />
            </View>
            <View style={styles.inputRow}>
              <Text style={[styles.sym, { color: theme.ink }]}>{settings.currencySymbol}</Text>
              <TextInput
                value={dailyStr}
                onChangeText={setDailyStr}
                placeholder="e.g. 500"
                placeholderTextColor={theme.muted}
                keyboardType="decimal-pad"
                style={[styles.input, { color: theme.ink, backgroundColor: theme.surface2, borderColor: theme.border }]}
              />
            </View>
            {liveStatus.daily.status !== 'unset' && liveStatus.daily.limitPaise ? (
              <View style={{ marginTop: 10 }}>
                <View style={styles.metaRow}>
                  <Text style={[styles.meta, { color: theme.muted }]}>
                    Spent today: {formatMoney(liveStatus.daily.spentPaise)}
                  </Text>
                  <BadgePill
                    label={
                      liveStatus.daily.status === 'exceeded'
                        ? 'Reached'
                        : liveStatus.daily.status === 'warning'
                          ? 'Near limit'
                          : `${formatMoney(liveStatus.daily.remainingPaise ?? 0)} left`
                    }
                    color={
                      liveStatus.daily.status === 'exceeded'
                        ? theme.orange
                        : liveStatus.daily.status === 'warning'
                          ? theme.yellow
                          : theme.mint
                    }
                  />
                </View>
                <AnimatedProgressBar
                  progress={liveStatus.daily.pctUsed / 100}
                  color={
                    liveStatus.daily.status === 'exceeded'
                      ? theme.orange
                      : liveStatus.daily.status === 'warning'
                        ? theme.yellow
                        : theme.mint
                  }
                />
              </View>
            ) : null}
          </NeoCard>
        </AnimatedSection>

        {/* Weekly Limit */}
        <AnimatedSection index={1}>
          <NeoCard accentColor={theme.yellow}>
            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.title, { color: theme.ink }]}>Weekly spending limit</Text>
                <Text style={[styles.sub, { color: theme.muted }]}>
                  Current calendar week ({getWeekRangeLabel(today, firstDay)})
                </Text>
              </View>
              <Switch
                value={weeklyEnabled}
                onValueChange={setWeeklyEnabled}
                trackColor={{ false: theme.surface2, true: theme.yellow }}
                thumbColor={theme.ink}
              />
            </View>
            <View style={styles.inputRow}>
              <Text style={[styles.sym, { color: theme.ink }]}>{settings.currencySymbol}</Text>
              <TextInput
                value={weeklyStr}
                onChangeText={setWeeklyStr}
                placeholder="e.g. 3500"
                placeholderTextColor={theme.muted}
                keyboardType="decimal-pad"
                style={[styles.input, { color: theme.ink, backgroundColor: theme.surface2, borderColor: theme.border }]}
              />
            </View>
            {liveStatus.weekly.status !== 'unset' && liveStatus.weekly.limitPaise ? (
              <View style={{ marginTop: 10 }}>
                <View style={styles.metaRow}>
                  <Text style={[styles.meta, { color: theme.muted }]}>
                    This week: {formatMoney(liveStatus.weekly.spentPaise)}
                  </Text>
                  <BadgePill
                    label={
                      liveStatus.weekly.status === 'exceeded'
                        ? 'Reached'
                        : liveStatus.weekly.status === 'warning'
                          ? 'Near limit'
                          : `${formatMoney(liveStatus.weekly.remainingPaise ?? 0)} left`
                    }
                    color={
                      liveStatus.weekly.status === 'exceeded'
                        ? theme.orange
                        : liveStatus.weekly.status === 'warning'
                          ? theme.yellow
                          : theme.mint
                    }
                  />
                </View>
                <AnimatedProgressBar
                  progress={liveStatus.weekly.pctUsed / 100}
                  color={
                    liveStatus.weekly.status === 'exceeded'
                      ? theme.orange
                      : liveStatus.weekly.status === 'warning'
                        ? theme.yellow
                        : theme.mint
                  }
                />
              </View>
            ) : null}
          </NeoCard>
        </AnimatedSection>

        {/* Threshold & First Day of Week */}
        <AnimatedSection index={2}>
          <NeoCard headerLeft="Preferences">
            <View style={{ gap: 14 }}>
              <View>
                <Text style={[styles.lbl, { color: theme.muted }]}>Warning threshold</Text>
                <View style={styles.chipRow}>
                  {THRESHOLDS.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setThreshold(t)}
                      style={[
                        styles.chip,
                        { backgroundColor: threshold === t ? theme.yellow : theme.surface2, borderColor: theme.border },
                      ]}
                    >
                      <Text style={[styles.chipTxt, { color: threshold === t ? theme.accentInk : theme.ink }]}>
                        {t}%
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View>
                <Text style={[styles.lbl, { color: theme.muted }]}>First day of week</Text>
                <View style={styles.chipRow}>
                  {WEEK_DAYS.map((d) => (
                    <Pressable
                      key={d.id}
                      onPress={() => setFirstDay(d.id)}
                      style={[
                        styles.chip,
                        { backgroundColor: firstDay === d.id ? theme.blue : theme.surface2, borderColor: theme.border },
                      ]}
                    >
                      <Text style={[styles.chipTxt, { color: firstDay === d.id ? theme.accentInk : theme.ink }]}>
                        {d.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </NeoCard>
        </AnimatedSection>

        {error ? <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.danger }}>{error}</Text> : null}

        <NeoButton label="Save limits" variant="yellow" icon="checkmark-circle-outline" onPress={handleSave} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sym: {
    fontSize: 22,
    fontWeight: '900',
  },
  input: {
    flex: 1,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  meta: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  lbl: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
  },
  chipTxt: {
    fontSize: 12.5,
    fontWeight: '800',
  },
});
