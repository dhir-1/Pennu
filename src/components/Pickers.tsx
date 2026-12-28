import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import {
  addDays,
  buildMonthCalendarCells,
  formatDateReadable,
  formatMonthLabel,
  formatTime12h,
  getWeekdayHeaders,
  shiftMonthKey,
  toLocalDateString,
} from '../utils/dates';

export function DatePickerField({
  label,
  value,
  onChange,
  firstDayOfWeek = 1,
}: {
  label?: string;
  value: string;
  onChange: (nextDate: string) => void;
  firstDayOfWeek?: number;
}) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [monthKey, setMonthKey] = useState(value.slice(0, 7));
  const today = toLocalDateString();

  const cells = buildMonthCalendarCells(monthKey, firstDayOfWeek);
  const headers = getWeekdayHeaders(firstDayOfWeek);

  return (
    <View>
      {label ? <Text style={[styles.label, { color: theme.muted }]}>{label}</Text> : null}
      <View style={styles.row}>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onChange(addDays(value, -1));
          }}
          style={[styles.stepBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityLabel="Previous day"
        >
          <Ionicons name="chevron-back" size={16} color={theme.ink} />
        </Pressable>

        <Pressable
          onPress={() => {
            setMonthKey(value.slice(0, 7));
            setOpen(true);
          }}
          style={[styles.valueBox, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="calendar-outline" size={15} color={theme.ink} />
          <Text style={[styles.valueText, { color: theme.ink }]}>
            {formatDateReadable(value)} ({value})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onChange(addDays(value, 1));
          }}
          style={[styles.stepBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityLabel="Next day"
        >
          <Ionicons name="chevron-forward" size={16} color={theme.ink} />
        </Pressable>
      </View>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.scrim, { backgroundColor: theme.cardScrim }]} onPress={() => setOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.modalCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={styles.calHead}>
              <Pressable onPress={() => setMonthKey(shiftMonthKey(monthKey, -1))} style={styles.navIcon}>
                <Ionicons name="chevron-back" size={18} color={theme.ink} />
              </Pressable>
              <Text style={[styles.calTitle, { color: theme.ink }]}>{formatMonthLabel(monthKey, true)}</Text>
              <Pressable onPress={() => setMonthKey(shiftMonthKey(monthKey, 1))} style={styles.navIcon}>
                <Ionicons name="chevron-forward" size={18} color={theme.ink} />
              </Pressable>
            </View>
            <View style={styles.weekHead}>
              {headers.map((h) => (
                <Text key={h} style={[styles.weekText, { color: theme.muted }]}>
                  {h.slice(0, 2)}
                </Text>
              ))}
            </View>
            <View style={styles.grid}>
              {cells.map((c) => {
                const selected = c.date === value;
                const isToday = c.date === today;
                return (
                  <Pressable
                    key={c.date}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      onChange(c.date);
                      setOpen(false);
                    }}
                    style={[
                      styles.cell,
                      selected && { backgroundColor: theme.yellow, borderColor: theme.border, borderWidth: 1.5 },
                      !selected && isToday && { borderColor: theme.border, borderWidth: 1.5 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cellText,
                        { color: selected ? theme.accentInk : c.inMonth ? theme.ink : theme.muted },
                        !c.inMonth && { opacity: 0.45 },
                      ]}
                    >
                      {Number(c.date.slice(8, 10))}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.modalFoot}>
              <Pressable
                onPress={() => {
                  onChange(today);
                  setOpen(false);
                }}
                style={[styles.todayBtn, { backgroundColor: theme.mint, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.accentInk }}>Jump to Today</Text>
              </Pressable>
              <Pressable
                onPress={() => setOpen(false)}
                style={[styles.todayBtn, { backgroundColor: theme.surface2, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.ink }}>Close</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function TimeStepperField({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextTime: string) => void;
}) {
  const { theme } = useTheme();
  const [hStr, mStr] = value.split(':');
  const h = Number.parseInt(hStr, 10) || 9;
  const m = Number.parseInt(mStr, 10) || 0;

  const adjust = (deltaMin: number) => {
    Haptics.selectionAsync().catch(() => {});
    const total = (h * 60 + m + deltaMin + 1440) % 1440;
    const nh = Math.floor(total / 60);
    const nm = total % 60;
    onChange(`${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`);
  };

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => adjust(-30)}
        style={[styles.stepBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <Text style={[styles.stepTxt, { color: theme.ink }]}>-30m</Text>
      </Pressable>
      <View style={[styles.valueBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="time-outline" size={15} color={theme.ink} />
        <Text style={[styles.valueText, { color: theme.ink }]}>{formatTime12h(value)}</Text>
      </View>
      <Pressable
        onPress={() => adjust(30)}
        style={[styles.stepBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <Text style={[styles.stepTxt, { color: theme.ink }]}>+30m</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    height: 40,
    minWidth: 42,
    paddingHorizontal: 8,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTxt: {
    fontSize: 11,
    fontWeight: '800',
  },
  valueBox: {
    flex: 1,
    height: 40,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  valueText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scrim: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.card,
    padding: 14,
  },
  calHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navIcon: {
    padding: 6,
  },
  calTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  weekHead: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekText: {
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
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.badge,
  },
  cellText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  modalFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  todayBtn: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
  },
});
