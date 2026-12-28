import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Transaction } from '../types/models';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { formatDateReadable } from '../utils/dates';

interface TransactionRowProps {
  tx: Transaction;
  formatMoney: (paise: number, opts?: { signed?: boolean }) => string;
  onPress: () => void;
  showDate?: boolean;
  isLast?: boolean;
}

export function TransactionRow({
  tx,
  formatMoney,
  onPress,
  showDate = true,
  isLast = false,
}: TransactionRowProps) {
  const { theme } = useTheme();
  const isIncome = tx.type === 'income';
  const amountColor = isIncome ? theme.positive : theme.danger;
  const subParts = [
    showDate ? formatDateReadable(tx.date) : null,
    tx.categoryName,
    tx.paymentMethod,
  ].filter(Boolean);

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${isIncome ? 'Income' : 'Expense'} ${tx.note || tx.categoryName} ${formatMoney(isIncome ? tx.amountPaise : -tx.amountPaise, { signed: true })}. Tap to edit.`}
      style={({ pressed }) => [
        styles.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: theme.bgDot },
        pressed && { opacity: 0.72 },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: tx.categoryColor || theme.surface2, borderColor: theme.border },
        ]}
      >
        <Ionicons
          name={(tx.categoryIcon as keyof typeof Ionicons.glyphMap) || 'cash-outline'}
          size={16}
          color={theme.accentInk}
        />
      </View>

      <View style={styles.mid}>
        <Text style={[styles.title, { color: theme.ink }]} numberOfLines={1}>
          {tx.note || tx.categoryName}
        </Text>
        <Text style={[styles.sub, { color: theme.muted }]} numberOfLines={1}>
          {subParts.join(' · ')}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {formatMoney(isIncome ? tx.amountPaise : -tx.amountPaise, { signed: true })}
        </Text>
        <Text style={[styles.typeHint, { color: theme.muted }]}>
          {isIncome ? 'IN' : 'OUT'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mid: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  sub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 13.5,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  typeHint: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
});
