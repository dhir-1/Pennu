import React, { useMemo, useState } from 'react';
import {
  Image,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { useMascot } from '../features/mascot/MascotContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { AnimatedSection, BadgePill, NeoButton, NeoCard, ScreenHeader } from '../components/NeoUI';
import { computeMonthSummary } from '../utils/calculations';
import { getWeekRangeLabel, toLocalDateString, toMonthKey } from '../utils/dates';
import type { ProfileAvatarId } from '../types/models';

const PROFILE_PIC = require('../../assets/pennu-profile-pic.png');

const AVATAR_THEMES: Array<{ id: ProfileAvatarId; label: string; key: 'yellow' | 'mint' | 'blue' | 'orange' }> = [
  { id: 'classic', label: 'Butter', key: 'yellow' },
  { id: 'mint', label: 'Mint', key: 'mint' },
  { id: 'blue', label: 'Sky', key: 'blue' },
  { id: 'orange', label: 'Peach', key: 'orange' },
];

export default function ProfileScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { trigger } = useMascot();
  const {
    settings,
    transactions,
    events,
    goals,
    notes,
    budget,
    saveSettings,
    showToast,
  } = useAppData();

  const [name, setName] = useState(settings.profileName);
  const [bio, setBio] = useState(settings.profileBio);
  const [avatar, setAvatar] = useState<ProfileAvatarId>(settings.profileAvatar);
  const [saving, setSaving] = useState(false);

  const today = toLocalDateString();
  const monthKey = toMonthKey();
  const monthSummary = useMemo(
    () => computeMonthSummary(transactions, monthKey, today),
    [transactions, monthKey, today]
  );

  const completedGoals = useMemo(() => goals.filter((g) => !!g.completedAt).length, [goals]);
  const upcomingEvents = useMemo(() => events.filter((e) => !e.completed).length, [events]);

  const avatarTint =
    avatar === 'mint'
      ? theme.mint
      : avatar === 'blue'
        ? theme.blue
        : avatar === 'orange'
          ? theme.orange
          : theme.yellow;

  const isDirty =
    name.trim() !== settings.profileName ||
    bio.trim() !== settings.profileBio ||
    avatar !== settings.profileAvatar;

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveSettings({
        profileName: name.trim().slice(0, 40),
        profileBio: bio.trim().slice(0, 90),
        profileAvatar: avatar,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      trigger('happy', 'Profile saved locally!');
      showToast('Profile saved on this phone', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 14,
          paddingBottom: 32,
          gap: 12,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="My profile"
          subtitle="Saved locally on this phone"
          onBack={() => router.back()}
        />

        {/* Hero Avatar Card */}
        <AnimatedSection index={0}>
          <NeoCard accentColor={avatarTint} shadowOffset={3}>
            <View style={styles.heroRow}>
              <View style={styles.avatarWrap}>
                <View style={[styles.avatarShadow, { backgroundColor: theme.shadow }]} />
                <View
                  style={[
                    styles.avatarFrame,
                    { backgroundColor: avatarTint, borderColor: theme.border },
                  ]}
                >
                  <Image source={PROFILE_PIC} style={styles.avatarImg} resizeMode="cover" />
                </View>
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.displayName, { color: theme.ink }]} numberOfLines={1}>
                  {name.trim() || 'Pennu Friend'}
                </Text>
                <Text style={[styles.displayBio, { color: theme.muted }]} numberOfLines={2}>
                  {bio.trim() || 'Keeping money calm & daily plans tidy.'}
                </Text>
                <BadgePill label="100% Offline · No Login" color={theme.mint} style={{ alignSelf: 'flex-start' }} />
              </View>
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Edit Details */}
        <AnimatedSection index={1}>
          <NeoCard headerLeft="Your details">
            <Text style={[styles.fieldLabel, { color: theme.ink }]}>Display name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Dhir"
              placeholderTextColor={theme.muted}
              maxLength={40}
              style={[
                styles.input,
                { color: theme.ink, backgroundColor: theme.surface2, borderColor: theme.border },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.ink, marginTop: 12 }]}>Short note / bio</Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="e.g. Saving steady & tracking calm days"
              placeholderTextColor={theme.muted}
              maxLength={90}
              multiline
              style={[
                styles.input,
                styles.inputMulti,
                { color: theme.ink, backgroundColor: theme.surface2, borderColor: theme.border },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.ink, marginTop: 12 }]}>Badge frame color</Text>
            <View style={styles.colorRow}>
              {AVATAR_THEMES.map((opt) => {
                const selected = avatar === opt.id;
                const c = theme[opt.key];
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setAvatar(opt.id);
                    }}
                    style={[
                      styles.colorChip,
                      {
                        backgroundColor: c,
                        borderColor: theme.border,
                        borderWidth: selected ? 2.5 : BORDER.thin,
                        opacity: selected ? 1 : 0.72,
                      },
                    ]}
                  >
                    {selected ? (
                      <Ionicons name="checkmark" size={14} color={theme.accentInk} />
                    ) : null}
                    <Text style={[styles.colorTxt, { color: theme.accentInk }]}>{opt.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: 14 }}>
              <NeoButton
                label={saving ? 'Saving...' : isDirty ? 'Save profile' : 'Saved'}
                icon={isDirty ? 'checkmark-circle-outline' : 'checkmark-done-outline'}
                variant={isDirty ? 'yellow' : 'default'}
                disabled={saving || !isDirty}
                onPress={handleSave}
              />
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Personal Snapshot Stats */}
        <AnimatedSection index={2}>
          <NeoCard headerLeft="Your snapshot" accentColor={theme.blue}>
            <View style={styles.statsGrid}>
              <View style={[styles.statBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                <Text style={[styles.statVal, { color: theme.ink }]}>{transactions.length}</Text>
                <Text style={[styles.statLbl, { color: theme.muted }]}>Entries</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                <Text style={[styles.statVal, { color: theme.ink }]}>{monthSummary.noSpendDays}</Text>
                <Text style={[styles.statLbl, { color: theme.muted }]}>Calm days</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                <Text style={[styles.statVal, { color: theme.ink }]}>{upcomingEvents}</Text>
                <Text style={[styles.statLbl, { color: theme.muted }]}>Reminders</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                <Text style={[styles.statVal, { color: theme.ink }]}>
                  {completedGoals}/{goals.length}
                </Text>
                <Text style={[styles.statLbl, { color: theme.muted }]}>Goals</Text>
              </View>
            </View>

            <View style={[styles.prefRow, { borderTopColor: theme.bgDot }]}>
              <BadgePill label={`Currency: ${settings.currencyCode} (${settings.currencySymbol})`} />
              <BadgePill label={`Week: ${getWeekRangeLabel(today, budget.firstDayOfWeek)}`} />
              <BadgePill label={`Notes: ${notes.length}`} />
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Quick Links */}
        <AnimatedSection index={3}>
          <View style={styles.linkRow}>
            <NeoButton
              label="Spending limits"
              icon="speedometer-outline"
              variant="orange"
              compact
              style={{ flex: 1 }}
              onPress={() => router.push('/budgets')}
            />
            <NeoButton
              label="Settings & backup"
              icon="settings-outline"
              variant="mint"
              compact
              style={{ flex: 1 }}
              onPress={() => router.push('/settings')}
            />
          </View>
        </AnimatedSection>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    position: 'relative',
    width: 82,
    height: 82,
  },
  avatarShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    borderRadius: 42,
  },
  avatarFrame: {
    width: 82,
    height: 82,
    borderRadius: 42,
    borderWidth: BORDER.width,
    overflow: 'hidden',
    padding: 2,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  displayName: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  displayBio: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },
  input: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '600',
  },
  inputMulti: {
    minHeight: 62,
    textAlignVertical: 'top',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.control,
  },
  colorTxt: {
    fontSize: 12,
    fontWeight: '800',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 17,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  prefRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  linkRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
