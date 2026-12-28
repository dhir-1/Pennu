import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { AnimatedSection, BadgePill, EmptyState, NeoButton, NeoCard, ScreenHeader } from '../components/NeoUI';
import { ConfirmDialog } from '../components/Overlays';
import { paiseToInputString, parseAmountToPaise } from '../utils/currency';
import { toLocalDateString } from '../utils/dates';
import type { RecurringExpense } from '../types/models';

const FREQS: Array<RecurringExpense['frequency']> = ['daily', 'weekly', 'monthly', 'yearly'];

export default function RecurringScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { recurringExpenses, categories, formatMoney, addRecurring, editRecurring, logRecurringNow, removeRecurring } = useAppData();

  const expenseCats = categories.filter((c) => c.type === 'expense');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringExpense | null>(null);
  const [title, setTitle] = useState('');
  const [amtStr, setAmtStr] = useState('');
  const [freq, setFreq] = useState<RecurringExpense['frequency']>('monthly');
  const [nextDate, setNextDate] = useState(toLocalDateString());
  const [catId, setCatId] = useState<string | null>(expenseCats[0]?.id ?? null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringExpense | null>(null);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setAmtStr('');
    setFreq('monthly');
    setNextDate(toLocalDateString());
    setCatId(expenseCats[0]?.id ?? null);
    setOpen(true);
  };

  const openEdit = (item: RecurringExpense) => {
    setEditing(item);
    setTitle(item.title);
    setAmtStr(paiseToInputString(item.amountPaise));
    setFreq(item.frequency);
    setNextDate(item.nextDate);
    setCatId(item.categoryId);
    setOpen(true);
  };

  const save = async () => {
    const amountPaise = parseAmountToPaise(amtStr);
    if (!title.trim() || !amountPaise) return;
    const cat = expenseCats.find((c) => c.id === catId);
    const payload = {
      title: title.trim(),
      amountPaise,
      categoryId: cat?.id ?? null,
      categoryName: cat?.name ?? 'Bills',
      frequency: freq,
      nextDate: nextDate.trim() || toLocalDateString(),
      paymentMethod: 'UPI',
      enabled: editing?.enabled ?? true,
      autoRecord: false, // opt-in manual confirmation avoids silent duplicates
    };
    if (editing) await editRecurring(editing.id, payload);
    else await addRecurring(payload);
    setOpen(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader
        title="Recurring expenses"
        subtitle="Optional templates — tap Log to record"
        onBack={() => router.back()}
        right={<NeoButton label="New" icon="add" variant="yellow" compact onPress={openNew} />}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 10 }} showsVerticalScrollIndicator={false}>
        <NeoCard accentColor={theme.blue}>
          <Text style={[styles.hint, { color: theme.muted }]}>
            Templates do not automatically deduct or create duplicate entries. Whenever a bill is due, tap Log now to save an actual expense.
          </Text>
        </NeoCard>

        {recurringExpenses.length === 0 ? (
          <NeoCard>
            <EmptyState
              icon="repeat-outline"
              title="No recurring templates"
              message="Totally optional — add things like rent, phone recharge, or subscriptions whenever you want."
              actionLabel="Add template"
              onAction={openNew}
            />
          </NeoCard>
        ) : (
          recurringExpenses.map((item, idx) => (
            <AnimatedSection key={item.id} index={idx}>
              <NeoCard accentColor={item.enabled ? theme.yellow : theme.surface2}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: theme.ink }]}>{item.title}</Text>
                    <Text style={[styles.sub, { color: theme.muted }]}>
                      {item.categoryName} · {item.frequency} · next {item.nextDate}
                    </Text>
                  </View>
                  <Switch
                    value={item.enabled}
                    onValueChange={(v) => editRecurring(item.id, { enabled: v })}
                    trackColor={{ false: theme.surface2, true: theme.mint }}
                    thumbColor={theme.ink}
                  />
                </View>

                <View style={styles.footRow}>
                  <Text style={[styles.amt, { color: theme.ink }]}>{formatMoney(item.amountPaise)}</Text>
                  <BadgePill label="Template" />
                </View>

                <View style={styles.actions}>
                  <NeoButton
                    label="Log now"
                    variant="orange"
                    icon="checkmark-outline"
                    compact
                    style={{ flex: 1 }}
                    onPress={() => logRecurringNow(item)}
                    disabled={!item.enabled}
                  />
                  <Pressable onPress={() => openEdit(item)} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}>
                    <Ionicons name="pencil" size={16} color={theme.ink} />
                  </Pressable>
                  <Pressable onPress={() => setDeleteTarget(item)} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}>
                    <Ionicons name="trash-outline" size={16} color={theme.danger} />
                  </Pressable>
                </View>
              </NeoCard>
            </AnimatedSection>
          ))
        )}
      </ScrollView>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.scrim, { backgroundColor: theme.cardScrim }]}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.ink }]}>{editing ? 'Edit template' : 'New template'}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title (e.g. Wi-Fi bill)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={amtStr}
              onChangeText={setAmtStr}
              placeholder="Amount"
              placeholderTextColor={theme.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={nextDate}
              onChangeText={setNextDate}
              placeholder="Next date YYYY-MM-DD"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {FREQS.map((f) => (
                <Pressable
                  key={f}
                  onPress={() => setFreq(f)}
                  style={[styles.freqChip, { backgroundColor: freq === f ? theme.yellow : theme.surface2, borderColor: theme.border }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: freq === f ? theme.accentInk : theme.ink, textTransform: 'capitalize' }}>
                    {f}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <NeoButton label="Cancel" compact style={{ flex: 1 }} onPress={() => setOpen(false)} />
              <NeoButton label="Save" variant="yellow" compact style={{ flex: 1 }} onPress={save} />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Delete template?"
        message={`Remove "${deleteTarget?.title}"? Already recorded transactions will not be affected.`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await removeRecurring(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  footRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  amt: {
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
    alignItems: 'center',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    width: '100%',
    maxWidth: 360,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.card,
    padding: 16,
    gap: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  input: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    fontWeight: '600',
  },
  freqChip: {
    flex: 1,
    paddingVertical: 7,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
  },
});
