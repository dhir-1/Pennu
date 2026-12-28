import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import {
  AnimatedProgressBar,
  AnimatedSection,
  BadgePill,
  EmptyState,
  NeoButton,
  NeoCard,
  ScreenHeader,
} from '../components/NeoUI';
import { ConfirmDialog } from '../components/Overlays';
import { paiseToInputString, parseAmountToPaise } from '../utils/currency';
import { toLocalDateString } from '../utils/dates';
import type { SavingsGoal } from '../types/models';

const GOAL_COLORS = ['#B8D8C0', '#F4D35E', '#A9C7E8', '#F29E4C'];

export default function GoalsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { goals, formatMoney, addGoal, editGoal, contributeGoal, removeGoal } = useAppData();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);

  const [entryGoal, setEntryGoal] = useState<SavingsGoal | null>(null);
  const [entryType, setEntryType] = useState<'deposit' | 'withdraw'>('deposit');
  const [entryAmt, setEntryAmt] = useState('');
  const [entryNote, setEntryNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  const openNew = () => {
    setEditingGoal(null);
    setName('');
    setTargetStr('');
    setTargetDate('');
    setNote('');
    setColor(GOAL_COLORS[0]);
    setEditorOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditingGoal(g);
    setName(g.name);
    setTargetStr(paiseToInputString(g.targetPaise));
    setTargetDate(g.targetDate ?? '');
    setNote(g.note);
    setColor(g.color);
    setEditorOpen(true);
  };

  const saveGoal = async () => {
    const targetPaise = parseAmountToPaise(targetStr);
    if (!name.trim() || !targetPaise) return;
    if (editingGoal) {
      await editGoal(editingGoal.id, {
        name: name.trim(),
        targetPaise,
        targetDate: targetDate.trim() || null,
        note: note.trim(),
        color,
      });
    } else {
      await addGoal({
        name: name.trim(),
        targetPaise,
        targetDate: targetDate.trim() || null,
        note: note.trim(),
        color,
      });
    }
    setEditorOpen(false);
  };

  const submitEntry = async () => {
    if (!entryGoal) return;
    const amt = parseAmountToPaise(entryAmt);
    if (!amt) return;
    await contributeGoal({
      goalId: entryGoal.id,
      type: entryType,
      amountPaise: amt,
      date: toLocalDateString(),
      note: entryNote.trim(),
    });
    setEntryGoal(null);
    setEntryAmt('');
    setEntryNote('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader
        title="Savings goals"
        subtitle="Tracking only — doesn't double-count as expenses"
        onBack={() => router.back()}
        right={<NeoButton label="New" icon="add" variant="mint" compact onPress={openNew} />}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 11 }} showsVerticalScrollIndicator={false}>
        {goals.length === 0 ? (
          <NeoCard>
            <EmptyState
              icon="flag-outline"
              title="No savings goals yet"
              message="Create a target like an emergency fund, laptop, or trip and track manual deposits."
              actionLabel="Create first goal"
              onAction={openNew}
            />
          </NeoCard>
        ) : (
          goals.map((g, idx) => {
            const pct = g.targetPaise > 0 ? Math.round((g.currentPaise / g.targetPaise) * 100) : 0;
            return (
              <AnimatedSection key={g.id} index={idx}>
                <NeoCard accentColor={g.color}>
                  <View style={styles.headRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.goalName, { color: theme.ink }]}>{g.name}</Text>
                      {g.targetDate ? (
                        <Text style={[styles.sub, { color: theme.muted }]}>Target: {g.targetDate}</Text>
                      ) : null}
                    </View>
                    <BadgePill
                      label={g.completedAt ? 'Completed!' : `${pct}%`}
                      color={g.completedAt ? theme.yellow : g.color}
                    />
                  </View>

                  <View style={styles.amtRow}>
                    <Text style={[styles.bigAmt, { color: theme.ink }]}>{formatMoney(g.currentPaise)}</Text>
                    <Text style={[styles.sub, { color: theme.muted }]}>of {formatMoney(g.targetPaise)}</Text>
                  </View>

                  <AnimatedProgressBar progress={g.targetPaise > 0 ? g.currentPaise / g.targetPaise : 0} color={g.completedAt ? theme.yellow : g.color} />

                  {g.note ? <Text style={[styles.note, { color: theme.muted }]}>{g.note}</Text> : null}

                  <View style={styles.actions}>
                    <NeoButton
                      label="Add money"
                      variant="mint"
                      icon="add"
                      compact
                      style={{ flex: 1 }}
                      onPress={() => {
                        setEntryType('deposit');
                        setEntryGoal(g);
                      }}
                    />
                    <NeoButton
                      label="Withdraw"
                      compact
                      style={{ flex: 1 }}
                      onPress={() => {
                        setEntryType('withdraw');
                        setEntryGoal(g);
                      }}
                    />
                    <Pressable onPress={() => openEdit(g)} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}>
                      <Ionicons name="pencil" size={16} color={theme.ink} />
                    </Pressable>
                    <Pressable onPress={() => setDeleteTarget(g)} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}>
                      <Ionicons name="trash-outline" size={16} color={theme.danger} />
                    </Pressable>
                  </View>
                </NeoCard>
              </AnimatedSection>
            );
          })
        )}
      </ScrollView>

      {/* Goal Editor Modal */}
      <Modal visible={editorOpen} transparent animationType="fade" onRequestClose={() => setEditorOpen(false)}>
        <View style={[styles.scrim, { backgroundColor: theme.cardScrim }]}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.ink }]}>{editingGoal ? 'Edit goal' : 'New goal'}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Goal name (e.g. Emergency fund)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={targetStr}
              onChangeText={setTargetStr}
              placeholder="Target amount"
              placeholderTextColor={theme.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="Target date YYYY-MM-DD (optional)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Note (optional)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {GOAL_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={[styles.swatch, { backgroundColor: c, borderColor: theme.border, borderWidth: color === c ? 3 : 1.5 }]}
                />
              ))}
            </View>
            <View style={styles.modalBtns}>
              <NeoButton label="Cancel" compact style={{ flex: 1 }} onPress={() => setEditorOpen(false)} />
              <NeoButton label="Save" variant="mint" compact style={{ flex: 1 }} onPress={saveGoal} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Deposit / Withdraw Modal */}
      <Modal visible={!!entryGoal} transparent animationType="fade" onRequestClose={() => setEntryGoal(null)}>
        <View style={[styles.scrim, { backgroundColor: theme.cardScrim }]}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.ink }]}>
              {entryType === 'deposit' ? 'Add to goal' : 'Withdraw from goal'}
            </Text>
            <Text style={[styles.sub, { color: theme.muted }]}>
              {entryGoal?.name} · Tracking record only (does not alter spending totals)
            </Text>
            <TextInput
              value={entryAmt}
              onChangeText={setEntryAmt}
              placeholder="Amount"
              placeholderTextColor={theme.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={entryNote}
              onChangeText={setEntryNote}
              placeholder="Note (optional)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <View style={styles.modalBtns}>
              <NeoButton label="Cancel" compact style={{ flex: 1 }} onPress={() => setEntryGoal(null)} />
              <NeoButton
                label={entryType === 'deposit' ? 'Add' : 'Withdraw'}
                variant={entryType === 'deposit' ? 'mint' : 'orange'}
                compact
                style={{ flex: 1 }}
                onPress={submitEntry}
              />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Delete goal?"
        message={`Remove "${deleteTarget?.name}" and its tracking history?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await removeGoal(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  goalName: {
    fontSize: 15.5,
    fontWeight: '900',
  },
  sub: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  amtRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginVertical: 6,
  },
  bigAmt: {
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  note: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 7,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 11,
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
  swatch: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.control,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
});
