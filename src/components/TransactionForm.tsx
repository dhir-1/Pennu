import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { PaymentMethod, Transaction, TransactionType } from '../types/models';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { paiseToInputString, parseAmountToPaise } from '../utils/currency';
import { toLocalDateString } from '../utils/dates';
import { NeoButton, NeoCard } from './NeoUI';
import { DatePickerField } from './Pickers';
import { ConfirmDialog } from './Overlays';

const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Other'];

interface TransactionFormProps {
  existing?: Transaction | null;
  initialType?: TransactionType;
  initialDate?: string;
  onSaved?: () => void;
  onDeleted?: () => void;
}

export function TransactionForm({
  existing,
  initialType = 'expense',
  initialDate,
  onSaved,
  onDeleted,
}: TransactionFormProps) {
  const { theme } = useTheme();
  const router = useRouter();
  const { categories, budget, settings, addTransaction, editTransaction, removeTransaction } = useAppData();

  const [type, setType] = useState<TransactionType>(existing?.type ?? initialType);
  const [amountStr, setAmountStr] = useState(existing ? paiseToInputString(existing.amountPaise) : '');
  const [categoryId, setCategoryId] = useState<string | null>(existing?.categoryId ?? null);
  const [date, setDate] = useState(existing?.date ?? initialDate ?? toLocalDateString());
  const [note, setNote] = useState(existing?.note ?? '');
  const [paymentMethod, setPaymentMethod] = useState<string>(existing?.paymentMethod ?? 'UPI');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!existing && initialType) setType(initialType);
  }, [initialType, existing]);

  useEffect(() => {
    if (!existing && initialDate) setDate(initialDate);
  }, [initialDate, existing]);

  const typeCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (typeCategories.length > 0 && (!categoryId || !typeCategories.some((c) => c.id === categoryId))) {
      // If editing a transaction whose category was deleted, keep snapshot unless user picks a new one
      if (!existing) {
        setCategoryId(typeCategories[0].id);
      }
    }
  }, [type, typeCategories.length, categoryId, existing]);

  const handleSave = async () => {
    if (savingRef.current) return;
    setError(null);

    const amountPaise = parseAmountToPaise(amountStr);
    if (amountPaise === null) {
      setError('Enter a valid amount greater than 0.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    const chosenCat = typeCategories.find((c) => c.id === categoryId);
    const categoryName = chosenCat?.name ?? (existing?.categoryName || 'Other');
    const categoryIcon = chosenCat?.icon ?? (existing?.categoryIcon || 'ellipsis-horizontal-circle-outline');
    const categoryColor = chosenCat?.color ?? (existing?.categoryColor || '#D8D1C4');

    savingRef.current = true;
    setSaving(true);
    try {
      const payload = {
        type,
        amountPaise,
        categoryId: chosenCat?.id ?? (existing?.categoryId ?? null),
        categoryName,
        categoryIcon,
        categoryColor,
        date,
        note: note.trim(),
        paymentMethod,
      };
      if (existing) {
        await editTransaction(existing.id, payload);
      } else {
        await addTransaction(payload);
        setAmountStr('');
        setNote('');
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onSaved?.();
    } catch (e: any) {
      setError(e?.message ?? 'Could not save transaction. Please try again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existing) return;
    setConfirmDelete(false);
    await removeTransaction(existing.id);
    onDeleted?.();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Type Toggle */}
        <View style={styles.typeRow}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setType('expense');
            }}
            style={[
              styles.typeBtn,
              {
                backgroundColor: type === 'expense' ? theme.orange : theme.surface,
                borderColor: theme.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: type === 'expense' }}
          >
            <Ionicons
              name="arrow-up-circle-outline"
              size={17}
              color={type === 'expense' ? theme.accentInk : theme.muted}
            />
            <Text style={[styles.typeTxt, { color: type === 'expense' ? theme.accentInk : theme.ink }]}>
              Expense
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setType('income');
            }}
            style={[
              styles.typeBtn,
              {
                backgroundColor: type === 'income' ? theme.mint : theme.surface,
                borderColor: theme.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: type === 'income' }}
          >
            <Ionicons
              name="arrow-down-circle-outline"
              size={17}
              color={type === 'income' ? theme.accentInk : theme.muted}
            />
            <Text style={[styles.typeTxt, { color: type === 'income' ? theme.accentInk : theme.ink }]}>
              Income
            </Text>
          </Pressable>
        </View>

        {/* Big Numeric Amount Input */}
        <NeoCard accentColor={type === 'income' ? theme.mint : theme.orange}>
          <Text style={[styles.fieldLabel, { color: theme.muted }]}>Amount</Text>
          <View style={styles.amountRow}>
            <Text style={[styles.currencySym, { color: theme.ink }]}>{settings.currencySymbol}</Text>
            <TextInput
              value={amountStr}
              onChangeText={(txt) => {
                setAmountStr(txt);
                if (error) setError(null);
              }}
              placeholder="0"
              placeholderTextColor={theme.muted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: theme.ink }]}
              maxLength={12}
              accessibilityLabel="Transaction amount"
            />
          </View>
          {error ? <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text> : null}
        </NeoCard>

        {/* Category Selector */}
        <NeoCard
          headerLeft="Category"
          headerRight={
            <Pressable onPress={() => router.push('/categories')} hitSlop={8}>
              <Text style={[styles.manageLink, { color: theme.ink }]}>Manage</Text>
            </Pressable>
          }
        >
          <View style={styles.catGrid}>
            {typeCategories.map((cat) => {
              const selected = cat.id === categoryId;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setCategoryId(cat.id);
                  }}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: selected ? cat.color : theme.surface2,
                      borderColor: theme.border,
                      borderWidth: selected ? BORDER.width : BORDER.thin,
                    },
                  ]}
                >
                  <Ionicons
                    name={cat.icon as keyof typeof Ionicons.glyphMap}
                    size={15}
                    color={selected ? theme.accentInk : theme.ink}
                  />
                  <Text
                    style={[
                      styles.catLabel,
                      { color: selected ? theme.accentInk : theme.ink },
                    ]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </NeoCard>

        {/* Date, Note & Payment Method */}
        <NeoCard>
          <View style={{ gap: 14 }}>
            <DatePickerField
              label="Date"
              value={date}
              onChange={setDate}
              firstDayOfWeek={budget.firstDayOfWeek}
            />

            <View>
              <Text style={[styles.fieldLabel, { color: theme.muted }]}>Note (optional)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="e.g. Filter coffee, metro pass, freelance..."
                placeholderTextColor={theme.muted}
                style={[
                  styles.textInput,
                  { backgroundColor: theme.surface2, borderColor: theme.border, color: theme.ink },
                ]}
                maxLength={120}
              />
            </View>

            <View>
              <Text style={[styles.fieldLabel, { color: theme.muted }]}>Payment label (manual only)</Text>
              <View style={styles.payRow}>
                {PAYMENT_METHODS.map((m) => {
                  const active = paymentMethod === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setPaymentMethod(m);
                      }}
                      style={[
                        styles.payChip,
                        {
                          backgroundColor: active ? theme.yellow : theme.surface2,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text style={[styles.payTxt, { color: active ? theme.accentInk : theme.ink }]}>
                        {m}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </NeoCard>

        {/* Save / Delete */}
        <NeoButton
          label={saving ? 'Saving...' : existing ? 'Save changes' : type === 'income' ? 'Save income' : 'Save expense'}
          variant={type === 'income' ? 'mint' : 'yellow'}
          icon="checkmark-circle-outline"
          onPress={handleSave}
          disabled={saving}
        />

        {existing ? (
          <NeoButton
            label="Delete transaction"
            variant="danger"
            icon="trash-outline"
            onPress={() => setConfirmDelete(true)}
            compact
          />
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete transaction?"
        message="This will permanently remove this entry from your local records and update your totals."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
  },
  typeTxt: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currencySym: {
    fontSize: 30,
    fontWeight: '900',
  },
  amountInput: {
    flex: 1,
    fontSize: 34,
    fontWeight: '900',
    paddingVertical: 2,
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  manageLink: {
    fontSize: 11,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.control,
  },
  catLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  textInput: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    fontWeight: '600',
  },
  payRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  payChip: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  payTxt: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
