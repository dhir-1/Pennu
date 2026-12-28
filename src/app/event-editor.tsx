import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { EVENT_COLORS } from '../theme/colors';
import { BORDER, RADIUS } from '../theme/tokens';
import { NeoButton, NeoCard, ScreenHeader } from '../components/NeoUI';
import { DatePickerField, TimeStepperField } from '../components/Pickers';
import { ConfirmDialog } from '../components/Overlays';
import { toLocalDateString } from '../utils/dates';
import { getNotificationPermissionStatus, requestNotificationPermission } from '../services/notifications';
import type { EventCategory, RepeatRule } from '../types/models';

const EVENT_TYPES: Array<{ id: EventCategory; label: string }> = [
  { id: 'birthday', label: 'Birthday' },
  { id: 'appointment', label: 'Appointment' },
  { id: 'event', label: 'Event' },
  { id: 'deadline', label: 'Deadline' },
  { id: 'task', label: 'Task' },
  { id: 'reminder', label: 'Reminder' },
];

const REPEAT_RULES: Array<{ id: RepeatRule; label: string }> = [
  { id: 'none', label: 'Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

const LEAD_TIMES: Array<{ min: number; label: string }> = [
  { min: 0, label: 'At time' },
  { min: 5, label: '5m before' },
  { min: 30, label: '30m before' },
  { min: 60, label: '1h before' },
  { min: 1440, label: '1d before' },
];

export default function EventEditorScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const { events, budget, addEvent, editEvent, removeEvent } = useAppData();

  const existing = useMemo(() => events.find((e) => e.id === params.id) ?? null, [events, params.id]);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [date, setDate] = useState(existing?.date ?? (typeof params.date === 'string' ? params.date : toLocalDateString()));
  const [allDay, setAllDay] = useState(existing?.allDay ?? true);
  const [time, setTime] = useState(existing?.time ?? '09:00');
  const [eventType, setEventType] = useState<EventCategory>(existing?.eventType ?? 'reminder');
  const [repeatRule, setRepeatRule] = useState<RepeatRule>(existing?.repeatRule ?? 'none');
  const [reminderEnabled, setReminderEnabled] = useState(existing?.reminderEnabled ?? true);
  const [leadTimeMinutes, setLeadTimeMinutes] = useState(existing?.leadTimeMinutes ?? 0);
  const [completed, setCompleted] = useState(existing?.completed ?? false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);

  const ensurePermissionIfNeeded = async (): Promise<boolean> => {
    const status = await getNotificationPermissionStatus();
    if (status === 'granted') return true;
    if (status === 'undetermined') {
      const ok = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Allow local reminders?',
          'Pennu schedules reminders right on your phone with no internet or servers. Allow notifications so you never miss birthdays or deadlines.',
          [
            { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Allow', onPress: async () => resolve(await requestNotificationPermission()) },
          ]
        );
      });
      return ok;
    }
    Alert.alert(
      'Notifications disabled',
      'Notifications are turned off for Pennu in Android Settings. Your event will still be saved.',
      [
        { text: 'OK' },
        { text: 'Open Settings', onPress: () => Linking.openSettings().catch(() => {}) },
      ]
    );
    return false;
  };

  const handleSave = async () => {
    if (savingRef.current) return;
    if (!title.trim()) {
      setError('Please enter a title for this event.');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      if (reminderEnabled) {
        await ensurePermissionIfNeeded();
      }
      const payload = {
        title: title.trim(),
        description: description.trim(),
        date,
        time: allDay ? null : time,
        allDay,
        eventType,
        reminderEnabled,
        leadTimeMinutes,
        repeatRule,
        completed,
      };
      if (existing) {
        await editEvent(existing.id, payload);
      } else {
        await addEvent(payload);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.back();
    } catch (e: any) {
      setError(e?.message ?? 'Could not save event.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader
        title={existing ? 'Edit event' : 'New event'}
        subtitle="Saved locally with optional Android reminders"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <NeoCard accentColor={EVENT_COLORS[eventType]}>
          <View style={{ gap: 12 }}>
            <View>
              <Text style={[styles.lbl, { color: theme.muted }]}>Title</Text>
              <TextInput
                value={title}
                onChangeText={(txt) => {
                  setTitle(txt);
                  if (error) setError(null);
                }}
                placeholder="e.g. Aarav's Birthday, Dentist, Project deadline"
                placeholderTextColor={theme.muted}
                style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.border, color: theme.ink }]}
                maxLength={100}
              />
              {error ? <Text style={{ fontSize: 12, fontWeight: '700', color: theme.danger, marginTop: 4 }}>{error}</Text> : null}
            </View>

            <View>
              <Text style={[styles.lbl, { color: theme.muted }]}>Notes (optional)</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Add details..."
                placeholderTextColor={theme.muted}
                multiline
                style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.border, color: theme.ink, minHeight: 68, textAlignVertical: 'top' }]}
                maxLength={300}
              />
            </View>

            <View>
              <Text style={[styles.lbl, { color: theme.muted }]}>Type</Text>
              <View style={styles.chipWrap}>
                {EVENT_TYPES.map((t) => {
                  const active = eventType === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setEventType(t.id);
                        if (t.id === 'birthday' && !existing) setRepeatRule('yearly');
                      }}
                      style={[
                        styles.chip,
                        { backgroundColor: active ? EVENT_COLORS[t.id] : theme.surface2, borderColor: theme.border },
                      ]}
                    >
                      <Text style={[styles.chipTxt, { color: active ? theme.accentInk : theme.ink }]}>{t.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </NeoCard>

        <NeoCard headerLeft="Date & time">
          <View style={{ gap: 12 }}>
            <DatePickerField value={date} onChange={setDate} firstDayOfWeek={budget.firstDayOfWeek} />
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: theme.ink }]}>All-day event</Text>
              <Switch
                value={allDay}
                onValueChange={setAllDay}
                trackColor={{ false: theme.surface2, true: theme.mint }}
                thumbColor={theme.ink}
              />
            </View>
            {!allDay ? <TimeStepperField value={time} onChange={setTime} /> : null}
          </View>
        </NeoCard>

        <NeoCard headerLeft="Repeat & reminder">
          <View style={{ gap: 12 }}>
            <View>
              <Text style={[styles.lbl, { color: theme.muted }]}>Repeat</Text>
              <View style={styles.chipWrap}>
                {REPEAT_RULES.map((r) => {
                  const active = repeatRule === r.id;
                  return (
                    <Pressable
                      key={r.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setRepeatRule(r.id);
                      }}
                      style={[
                        styles.chip,
                        { backgroundColor: active ? theme.yellow : theme.surface2, borderColor: theme.border },
                      ]}
                    >
                      <Text style={[styles.chipTxt, { color: active ? theme.accentInk : theme.ink }]}>{r.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchLabel, { color: theme.ink }]}>Android reminder notification</Text>
                <Text style={[styles.switchHint, { color: theme.muted }]}>
                  Delivered locally; Android battery settings may affect exact timing.
                </Text>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: theme.surface2, true: theme.blue }}
                thumbColor={theme.ink}
              />
            </View>

            {reminderEnabled ? (
              <View>
                <Text style={[styles.lbl, { color: theme.muted }]}>Notify me</Text>
                <View style={styles.chipWrap}>
                  {LEAD_TIMES.map((l) => {
                    const active = leadTimeMinutes === l.min;
                    return (
                      <Pressable
                        key={l.min}
                        onPress={() => setLeadTimeMinutes(l.min)}
                        style={[
                          styles.chip,
                          { backgroundColor: active ? theme.blue : theme.surface2, borderColor: theme.border },
                        ]}
                      >
                        <Text style={[styles.chipTxt, { color: active ? theme.accentInk : theme.ink }]}>{l.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {existing ? (
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: theme.ink }]}>Mark as completed</Text>
                <Switch
                  value={completed}
                  onValueChange={setCompleted}
                  trackColor={{ false: theme.surface2, true: theme.mint }}
                  thumbColor={theme.ink}
                />
              </View>
            ) : null}
          </View>
        </NeoCard>

        <NeoButton
          label={saving ? 'Saving...' : existing ? 'Save changes' : 'Save event'}
          variant="blue"
          icon="checkmark-circle-outline"
          onPress={handleSave}
          disabled={saving}
        />

        {existing ? (
          <NeoButton
            label="Delete event"
            variant="danger"
            icon="trash-outline"
            compact
            onPress={() => setConfirmDelete(true)}
          />
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete event?"
        message="This will remove the event and cancel any scheduled local notifications for it."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          setConfirmDelete(false);
          if (existing) await removeEvent(existing.id);
          router.back();
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  lbl: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    fontWeight: '600',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipTxt: {
    fontSize: 12,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchHint: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 1,
  },
});
