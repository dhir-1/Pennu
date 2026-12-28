import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { AppDataProvider, useAppData } from '../context/AppDataContext';
import { MascotProvider, useMascot } from '../features/mascot/MascotContext';
import { ThemeProvider, useTheme } from '../theme/ThemeContext';
import { SplashIntro, ToastBanner } from '../components/Overlays';

function AppShell() {
  const { settings, ready, toast } = useAppData();
  const { trigger } = useMascot();
  const router = useRouter();
  const [showSplash, setShowSplash] = useState(true);

  // Trigger a single welcoming wave once ready!
  useEffect(() => {
    if (ready) {
      const t = setTimeout(() => trigger('greeting'), 1050);
      return () => clearTimeout(t);
    }
  }, [ready, trigger]);

  // Open the matching event when user taps a local Android reminder notification
  useEffect(() => {
    const handleResponse = (res: Notifications.NotificationResponse | null) => {
      const eventId = res?.notification?.request?.content?.data?.eventId;
      if (typeof eventId === 'string' && eventId.length > 0) {
        router.push({ pathname: '/event-editor', params: { id: eventId } });
      }
    };

    Notifications.getLastNotificationResponseAsync().then(handleResponse).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => sub.remove();
  }, [router]);

  return (
    <ThemeProvider mode={settings.themeMode} festivalEnabled={settings.festivalThemeEnabled}>
      <ThemedNavigator toast={toast} showSplash={showSplash} onSplashDone={() => setShowSplash(false)} />
    </ThemeProvider>
  );
}

function ThemedNavigator({
  toast,
  showSplash,
  onSplashDone,
}: {
  toast: ReturnType<typeof useAppData>['toast'];
  showSplash: boolean;
  onSplashDone: () => void;
}) {
  const { theme, isDark } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
          animation: 'slide_from_right',
          animationDuration: 220,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
        <Stack.Screen name="analytics" />
        <Stack.Screen name="budgets" />
        <Stack.Screen name="goals" />
        <Stack.Screen name="notes" />
        <Stack.Screen name="recurring" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="transaction-editor" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="event-editor" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
      <ToastBanner toast={toast} />
      {showSplash ? <SplashIntro onFinish={onSplashDone} /> : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MascotProvider>
        <AppDataProvider>
          <AppShell />
        </AppDataProvider>
      </MascotProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
