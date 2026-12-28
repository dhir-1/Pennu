import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { formatShortFestivalDate } from '../theme/festivals';
import { BORDER, RADIUS } from '../theme/tokens';
import { AnimatedSection, BadgePill, NeoButton, NeoCard, ScreenHeader } from '../components/NeoUI';
import { ConfirmDialog } from '../components/Overlays';
import { CURRENCIES } from '../utils/currency';
import { getNotificationPermissionStatus, requestNotificationPermission, sendTestNotification } from '../services/notifications';
import { exportBackupJSON, exportTransactionsCSV, pickAndValidateBackupFile } from '../services/backup';
import { checkForAppUpdate, getCurrentAppVersion, openUpdateDownload, type UpdateCheckResult } from '../services/updater';
import type { BackupPayload } from '../types/models';

export default function SettingsScreen() {
  const { theme, activeFestival, todayFestival, nextFestival } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, transactions, events, goals, notes, saveSettings, restoreBackup, showToast } = useAppData();

  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [pendingRestore, setPendingRestore] = useState<{ payload: BackupPayload; filename: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [updateUrl, setUpdateUrl] = useState('');
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  useEffect(() => {
    getNotificationPermissionStatus().then(setPermStatus);
  }, []);

  const handleExportJSON = async () => {
    setBusy(true);
    try {
      const res = await exportBackupJSON();
      showToast(`Exported ${res.filename}`, 'success');
    } catch (e: any) {
      showToast(e?.message ?? 'Backup export failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCSV = async () => {
    setBusy(true);
    try {
      const res = await exportTransactionsCSV(settings.currencyCode);
      showToast(`Exported ${res.count} entries to CSV`, 'success');
    } catch (e: any) {
      showToast(e?.message ?? 'CSV export failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePickRestore = async () => {
    setBusy(true);
    try {
      const res = await pickAndValidateBackupFile();
      if (res.status === 'error') {
        showToast(res.error, 'error');
      } else if (res.status === 'ready') {
        setPendingRestore({ payload: res.payload, filename: res.filename });
      }
    } catch (e: any) {
      showToast(e?.message ?? 'Could not open backup file', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader
        title="Settings"
        subtitle="100% offline · data stays on this phone"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 11 }} showsVerticalScrollIndicator={false}>
        {/* Appearance */}
        <AnimatedSection index={0}>
          <NeoCard headerLeft="Appearance" accentColor={theme.yellow}>
            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.label, { color: theme.ink }]}>Dark mode</Text>
                <Text style={[styles.sub, { color: theme.muted }]}>Warm dark desktop palette</Text>
              </View>
              <Switch
                value={settings.themeMode === 'dark'}
                onValueChange={(v) => saveSettings({ themeMode: v ? 'dark' : 'light' })}
                trackColor={{ false: theme.surface2, true: theme.yellow }}
                thumbColor={theme.ink}
              />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.bgDot }]} />
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.ink }]}>
                  {todayFestival ? `${todayFestival.emoji} ${todayFestival.name} & festival themes` : 'Festival themes (auto)'}
                </Text>
                <Text style={[styles.sub, { color: theme.muted }]}>
                  {activeFestival
                    ? `${activeFestival.name} ends ${formatShortFestivalDate(activeFestival.endDate)} · Next: ${nextFestival.emoji} ${nextFestival.name} (${formatShortFestivalDate(nextFestival.startDate)})`
                    : todayFestival
                      ? `${todayFestival.name} theme paused · Next: ${nextFestival.emoji} ${nextFestival.name} (${formatShortFestivalDate(nextFestival.startDate)})`
                      : `Auto-switches on festivals · Next: ${nextFestival.emoji} ${nextFestival.name} (${formatShortFestivalDate(nextFestival.startDate)})`}
                </Text>
              </View>
              <Switch
                value={settings.festivalThemeEnabled}
                onValueChange={(v) => {
                  saveSettings({ festivalThemeEnabled: v });
                  if (v && todayFestival) {
                    showToast(`${todayFestival.emoji} ${todayFestival.name} theme turned on!`, 'success');
                  } else if (!v) {
                    showToast('Switched to classic Pennu theme', 'info');
                  }
                }}
                trackColor={{ false: theme.surface2, true: theme.orange }}
                thumbColor={theme.ink}
              />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.bgDot }]} />
            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.label, { color: theme.ink }]}>Reduce mascot motion</Text>
                <Text style={[styles.sub, { color: theme.muted }]}>Keep penguin calm and minimal</Text>
              </View>
              <Switch
                value={settings.reducedMotion}
                onValueChange={(v) => saveSettings({ reducedMotion: v })}
                trackColor={{ false: theme.surface2, true: theme.mint }}
                thumbColor={theme.ink}
              />
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Currency */}
        <AnimatedSection index={1}>
          <NeoCard headerLeft="Currency">
            <View style={styles.chipWrap}>
              {CURRENCIES.map((c) => {
                const active = settings.currencyCode === c.code;
                return (
                  <Pressable
                    key={c.code}
                    onPress={() => saveSettings({ currencyCode: c.code, currencySymbol: c.symbol })}
                    style={[
                      styles.chip,
                      { backgroundColor: active ? theme.yellow : theme.surface2, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.chipTxt, { color: active ? theme.accentInk : theme.ink }]}>
                      {c.symbol} {c.code}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Quick Links */}
        <AnimatedSection index={2}>
          <NeoCard headerLeft="Manage">
            <View style={{ gap: 8 }}>
              <NeoButton
                label="My profile"
                icon="person-outline"
                variant="yellow"
                compact
                onPress={() => router.push('/profile')}
              />
              <NeoButton
                label="Spending limits & week start"
                icon="speedometer-outline"
                compact
                onPress={() => router.push('/budgets')}
              />
              <NeoButton
                label="Manage categories"
                icon="pricetags-outline"
                compact
                onPress={() => router.push('/categories')}
              />
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Notifications */}
        <AnimatedSection index={3}>
          <NeoCard headerLeft="Android notifications" accentColor={theme.blue}>
            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: theme.ink }]}>Status</Text>
              <BadgePill
                label={permStatus === 'granted' ? 'Allowed' : permStatus === 'denied' ? 'Blocked' : 'Not asked'}
                color={permStatus === 'granted' ? theme.mint : permStatus === 'denied' ? theme.orange : theme.surface2}
              />
            </View>
            <Text style={[styles.sub, { color: theme.muted, marginTop: 6, marginBottom: 10 }]}>
              Reminders are scheduled locally on Android without servers. Battery optimization may delay exact delivery on some phones.
            </Text>
            <View style={[styles.divider, { backgroundColor: theme.bgDot }]} />
            <View style={[styles.switchRow, { marginBottom: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.ink }]}>Daily positive notes (3×/day)</Text>
                <Text style={[styles.sub, { color: theme.muted }]}>
                  Warm quotes at 9:00 AM · 2:30 PM · 8:30 PM
                </Text>
              </View>
              <Switch
                value={settings.dailyQuotesEnabled}
                onValueChange={async (v) => {
                  if (v && permStatus !== 'granted') {
                    const ok = await requestNotificationPermission();
                    setPermStatus(ok ? 'granted' : 'denied');
                    if (!ok) {
                      showToast('Allow notifications first in Android settings', 'warn');
                      return;
                    }
                  }
                  await saveSettings({ dailyQuotesEnabled: v });
                  showToast(
                    v ? 'Daily positive notes scheduled (3×/day)' : 'Daily positive notes paused',
                    v ? 'success' : 'info'
                  );
                }}
                trackColor={{ false: theme.surface2, true: theme.mint }}
                thumbColor={theme.ink}
              />
            </View>
            <View style={{ gap: 8 }}>
              <NeoButton
                label="Send cute test notification"
                icon="notifications-outline"
                variant="yellow"
                compact
                onPress={async () => {
                  const ok = await sendTestNotification(settings.profileName);
                  if (ok) {
                    setPermStatus('granted');
                    showToast('Cute reminder sent! Check notification bar', 'success');
                  } else {
                    setPermStatus('denied');
                    showToast('Allow notifications first in Android settings', 'warn');
                  }
                }}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {permStatus !== 'granted' ? (
                  <NeoButton
                    label="Allow"
                    variant="blue"
                    compact
                    style={{ flex: 1 }}
                    onPress={async () => {
                      const ok = await requestNotificationPermission();
                      setPermStatus(ok ? 'granted' : 'denied');
                    }}
                  />
                ) : null}
                <NeoButton
                  label="Open Android settings"
                  icon="open-outline"
                  compact
                  style={{ flex: 1 }}
                  onPress={() => Linking.openSettings().catch(() => {})}
                />
              </View>
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Backup & Export */}
        <AnimatedSection index={4}>
          <NeoCard headerLeft="Local backup & export" accentColor={theme.mint}>
            <Text style={[styles.sub, { color: theme.muted, marginBottom: 10 }]}>
              Nothing is uploaded anywhere. Save a JSON backup manually so your data is safe when switching phones.
            </Text>
            <Text style={[styles.statsLine, { color: theme.ink }]}>
              Stored now: {transactions.length} entries · {events.length} events · {goals.length} goals · {notes.length} notes
            </Text>
            <View style={{ gap: 8, marginTop: 10 }}>
              <NeoButton
                label="Export full backup (JSON)"
                icon="download-outline"
                variant="mint"
                compact
                disabled={busy}
                onPress={handleExportJSON}
              />
              <NeoButton
                label="Restore from backup (JSON)"
                icon="push-outline"
                variant="yellow"
                compact
                disabled={busy}
                onPress={handlePickRestore}
              />
              <NeoButton
                label="Export transactions (CSV)"
                icon="grid-outline"
                compact
                disabled={busy}
                onPress={handleExportCSV}
              />
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* Free GitHub In-App Update Check */}
        <AnimatedSection index={5}>
          <NeoCard headerLeft="App updates (optional)" accentColor={theme.yellow}>
            <Text style={[styles.sub, { color: theme.muted, marginBottom: 8 }]}>
              Paste a free GitHub raw/Pages version.json URL to check for newer Pennu APKs. Leave blank to stay 100% offline.
            </Text>
            <TextInput
              value={updateUrl}
              onChangeText={setUpdateUrl}
              placeholder="https://raw.githubusercontent.com/you/pennu/main/version.json"
              placeholderTextColor={theme.muted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.urlInput,
                { color: theme.ink, backgroundColor: theme.surface2, borderColor: theme.border },
              ]}
            />
            <View style={{ gap: 8, marginTop: 8 }}>
              <NeoButton
                label={checkingUpdate ? 'Checking...' : 'Check for updates'}
                icon="refresh-outline"
                variant="yellow"
                compact
                disabled={checkingUpdate}
                onPress={async () => {
                  setCheckingUpdate(true);
                  const res = await checkForAppUpdate(updateUrl);
                  setUpdateResult(res);
                  setCheckingUpdate(false);
                  if (res.status === 'no-url') showToast('Paste your version.json URL first', 'info');
                  else if (res.status === 'up-to-date') showToast(`You're on the latest (${res.currentVersion})`, 'success');
                  else if (res.status === 'error') showToast(res.message, 'error');
                }}
              />
              {updateResult?.status === 'available' ? (
                <NeoButton
                  label={`Download v${updateResult.remote.version} APK`}
                  icon="download-outline"
                  variant="mint"
                  compact
                  onPress={() => openUpdateDownload(updateResult.remote.apkUrl)}
                />
              ) : null}
              {updateResult?.status === 'available' && updateResult.remote.notes ? (
                <Text style={[styles.sub, { color: theme.ink }]}>{updateResult.remote.notes}</Text>
              ) : null}
            </View>
          </NeoCard>
        </AnimatedSection>

        {/* About */}
        <AnimatedSection index={6}>
          <NeoCard headerLeft="About Pennu">
            <Text style={[styles.label, { color: theme.ink }]}>Pennu v{getCurrentAppVersion()}</Text>
            <Text style={[styles.sub, { color: theme.muted, marginTop: 3 }]}>
              Personal offline expense tracker, planner, and companion. Package: com.pennu.personal. No accounts, no cloud, no ads, no AI calls.
            </Text>
          </NeoCard>
        </AnimatedSection>
      </ScrollView>

      <ConfirmDialog
        visible={!!pendingRestore}
        title="Restore backup?"
        message={`Restoring "${pendingRestore?.filename}" will replace all current transactions, events, goals, notes, and settings on this phone.`}
        confirmLabel="Replace & restore"
        destructive
        onConfirm={async () => {
          if (pendingRestore) await restoreBackup(pendingRestore.payload);
          setPendingRestore(null);
        }}
        onCancel={() => setPendingRestore(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 16,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipTxt: {
    fontSize: 12,
    fontWeight: '800',
  },
  statsLine: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  urlInput: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 11.5,
    fontWeight: '600',
  },
});
