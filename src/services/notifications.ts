import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { CalendarEvent } from '../types/models';
import {
  getAppSettings,
  listEvents,
  listScheduledNotificationsForEvent,
  replaceScheduledNotificationsForEvent,
} from '../database/repositories';
import { getNextOccurrenceDate, getReminderTriggerDate, toLocalDateString } from '../utils/dates';

export const REMINDER_CHANNEL_ID = 'pennu-reminders';
export const DAILY_QUOTES_CHANNEL_ID = 'pennu-daily-notes';

// Warm, encouraging, non-shaming offline daily notes (morning / afternoon / evening)
const DAILY_QUOTES: Array<{ hour: number; minute: number; label: string; titles: string[]; bodies: string[] }> = [
  {
    hour: 9,
    minute: 0,
    label: 'Morning',
    titles: [
      '🐧 Good morning!',
      '☀️ Fresh start today',
      '🐧 Calm morning note',
      '✨ Little win ahead',
    ],
    bodies: [
      'Small steady steps beat rushing every time. Have a calm day!',
      'One thoughtful choice today builds a peaceful month.',
      'Breathe in, stretch, and take today at your own pace.',
      'You do not have to figure everything out today — just the next step.',
      'Kindness to yourself is always worth making room for.',
      'Progress can be quiet and still count just as much.',
      'Take a sip of water and enjoy the start of your day.',
      'Every calm habit you keep adds up faster than you think.',
      'Start light, stay curious, and keep it simple today.',
      'You are doing better than you give yourself credit for.',
    ],
  },
  {
    hour: 14,
    minute: 30,
    label: 'Afternoon',
    titles: [
      '🐧 Afternoon check-in',
      '🌤 Midday breather',
      '🐧 Quick pause',
      '💛 Friendly nudge',
    ],
    bodies: [
      'Halfway through the day — unclench your shoulders and take a breather.',
      'A short break helps your mind stay clear and calm.',
      'Notice one small thing that went well today.',
      'Hydrate, blink away from the screen, and keep going gently.',
      'Good days are built from tiny pauses, not non-stop hustle.',
      'Steady effort is plenty. No need to rush the afternoon.',
      'Be patient with yourself — you are showing up, and that matters.',
      'Whatever is left on your list, pick just one calm priority.',
      'A quiet moment now makes the rest of the day lighter.',
      'Hope your afternoon feels soft and unhurried.',
    ],
  },
  {
    hour: 20,
    minute: 30,
    label: 'Evening',
    titles: [
      '🌙 Evening wind-down',
      '🐧 Cozy night note',
      '✨ Day wrapped up',
      '🐧 Rest well tonight',
    ],
    bodies: [
      'You made it through another day. Give yourself a little credit.',
      'Let go of anything unfinished — tomorrow is a fresh page.',
      'One calm moment before sleep helps tomorrow start lighter.',
      'Even quiet, ordinary days deserve a gentle thank-you.',
      'Rest is part of the progress, not a detour from it.',
      'Celebrate one tiny thing you handled well today.',
      'Pennu is tucking in soon too — unwind and sleep peacefully.',
      'Tomorrow brings new energy. Tonight is just for resting.',
      'No stress over small detours — every day resets cleanly.',
      'Take a slow breath and enjoy the quiet of the night.',
    ],
  },
];

// Safe, calm foreground display configuration
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Pennu Reminders',
    description: 'Local reminders for birthdays, appointments, deadlines, and plans.',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 100, 200],
    lightColor: '#F4D35E',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
  await Notifications.setNotificationChannelAsync(DAILY_QUOTES_CHANNEL_ID, {
    name: 'Daily Positive Notes',
    description: 'Warm, calm encouragement from Pennu three times a day (offline).',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 120],
    lightColor: '#B8D8C0',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export async function getNotificationPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.granted) return 'granted';
    return perms.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'undetermined';
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await configureNotificationChannel();
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

function buildNotificationCopy(event: CalendarEvent): { title: string; body: string } {
  const lead = event.leadTimeMinutes;
  const whenNote =
    lead === 1440
      ? 'Coming up tomorrow'
      : lead === 60
        ? 'In 1 hour'
        : lead === 30
          ? 'In 30 minutes'
          : lead === 5
            ? 'In 5 minutes'
            : 'Happening now';

  // Cute, friendly, calm copy — never leaks sensitive financial amounts on lock screen.
  if (event.eventType === 'birthday') {
    return {
      title: `🎂 Birthday: ${event.title}`,
      body: `Pennu waved hello — ${whenNote.toLowerCase()}! Tap to open.`,
    };
  }
  if (event.eventType === 'deadline') {
    return {
      title: `📌 Heads up: ${event.title}`,
      body: `${whenNote} — calm focus! Tap to check it in Pennu.`,
    };
  }
  if (event.eventType === 'appointment') {
    return {
      title: `🐧 Reminder: ${event.title}`,
      body: `${whenNote} — Pennu saved your spot. Tap for details.`,
    };
  }
  return {
    title: `🐧 ${event.title}`,
    body: event.description ? `${whenNote} — tap to peek in Pennu.` : `${whenNote} — Pennu kept this safe for you.`,
  };
}

/** Fires a cute local preview notification so the user can see how Pennu alerts look. */
export async function sendTestNotification(userName?: string): Promise<boolean> {
  const perm = await getNotificationPermissionStatus();
  if (perm !== 'granted') {
    const granted = await requestNotificationPermission();
    if (!granted) return false;
  }
  await configureNotificationChannel();
  const hi = userName?.trim() ? `Hey ${userName.trim()}!` : 'Hey there!';
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `🐧 ${hi} Waddle check-in`,
      body: 'Your Pennu reminders are working smoothly and staying 100% private on this phone.',
      sound: true,
    },
    trigger:
      Platform.OS === 'android'
        ? {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 2,
            channelId: REMINDER_CHANNEL_ID,
          }
        : null,
  });
  return true;
}

export async function cancelEventNotifications(eventId: string): Promise<void> {
  try {
    const existing = await listScheduledNotificationsForEvent(eventId);
    for (const rec of existing) {
      await Notifications.cancelScheduledNotificationAsync(rec.notificationId).catch(() => {});
    }
    await replaceScheduledNotificationsForEvent(eventId, []);
  } catch {
    // Gracefully ignore cancellation failures on devices without support
  }
}

/**
 * Schedule the upcoming local notification(s) for a single calendar event.
 * Uses concrete DATE triggers for accurate month-end / leap-year / birthday handling
 * and avoids duplicate scheduling by cancelling old IDs first.
 */
export async function scheduleEventNotifications(event: CalendarEvent): Promise<number> {
  await cancelEventNotifications(event.id);
  if (!event.reminderEnabled || event.completed) return 0;

  const perm = await getNotificationPermissionStatus();
  if (perm !== 'granted') return 0;

  await configureNotificationChannel();
  const now = new Date();
  const todayStr = toLocalDateString(now);

  // Schedule next upcoming occurrence (for daily/weekly/monthly/yearly we schedule next 3 cycles so it fires reliably even offline before next app launch!)
  const maxAhead = event.repeatRule === 'none' ? 1 : event.repeatRule === 'daily' ? 7 : event.repeatRule === 'weekly' ? 4 : 3;
  const scheduled: Array<{ notificationId: string; triggerAt: string }> = [];
  let cursor = todayStr;

  for (let i = 0; i < maxAhead; i++) {
    const nextDate = getNextOccurrenceDate(event.date, event.repeatRule, cursor);
    if (!nextDate) break;

    const triggerDate = getReminderTriggerDate(event, nextDate);
    if (triggerDate.getTime() > now.getTime() + 5000) {
      const copy = buildNotificationCopy(event);
      try {
        const nid = await Notifications.scheduleNotificationAsync({
          content: {
            title: copy.title,
            body: copy.body,
            data: { eventId: event.id, eventType: event.eventType, date: nextDate },
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
          },
        });
        scheduled.push({ notificationId: nid, triggerAt: triggerDate.toISOString() });
      } catch {
        // Ignore individual schedule error
      }
    }

    if (event.repeatRule === 'none') break;
    // Advance cursor past this occurrence for next cycle
    const nextDay = new Date(
      Number(nextDate.slice(0, 4)),
      Number(nextDate.slice(5, 7)) - 1,
      Number(nextDate.slice(8, 10)) + 1
    );
    cursor = toLocalDateString(nextDay);
  }

  await replaceScheduledNotificationsForEvent(event.id, scheduled);
  return scheduled.length;
}

/** Cancels any previously scheduled daily positive quote notifications (never touches event reminders). */
export async function cancelDailyQuotes(): Promise<void> {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of all) {
      if (item.content?.data?.kind === 'daily_quote') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {});
      }
    }
  } catch {
    // Ignore on unsupported environments
  }
}

/**
 * Schedules 3 calm daily positive quotes (9:00 AM, 2:30 PM, 8:30 PM) for the next 5 days offline.
 * Rotating deterministic indices ensure distinct quotes every day with zero duplicates.
 */
export async function scheduleDailyQuotes(enabled: boolean, userName?: string): Promise<number> {
  await cancelDailyQuotes();
  if (!enabled) return 0;

  const perm = await getNotificationPermissionStatus();
  if (perm !== 'granted') return 0;

  await configureNotificationChannel();
  const now = new Date();
  const daySeed = Math.floor(now.getTime() / (24 * 60 * 60 * 1000));
  const greetingPrefix = userName?.trim() ? `${userName.trim()}, ` : '';
  let count = 0;

  for (let d = 0; d < 5; d++) {
    for (let s = 0; s < DAILY_QUOTES.length; s++) {
      const slot = DAILY_QUOTES[s];
      const fireDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + d,
        slot.hour,
        slot.minute,
        0,
        0
      );
      if (fireDate.getTime() <= now.getTime() + 15000) continue;

      const idx = (daySeed + d + s * 3) % slot.bodies.length;
      const titleIdx = (daySeed + d + s) % slot.titles.length;
      const rawBody = slot.bodies[idx];
      const body =
        greetingPrefix && s === 0
          ? `${greetingPrefix}${rawBody.charAt(0).toLowerCase()}${rawBody.slice(1)}`
          : rawBody;

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: slot.titles[titleIdx],
            body,
            data: { kind: 'daily_quote', slot: slot.label },
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: fireDate,
            channelId: Platform.OS === 'android' ? DAILY_QUOTES_CHANNEL_ID : undefined,
          },
        });
        count += 1;
      } catch {
        // Ignore individual schedule error
      }
    }
  }
  return count;
}

/** Reconcile and reschedule all active future notifications & daily positive quotes from SQLite on app launch. */
export async function reconcileAllNotifications(): Promise<void> {
  const perm = await getNotificationPermissionStatus();
  if (perm !== 'granted') return;

  await configureNotificationChannel();
  const [events, settings] = await Promise.all([listEvents(), getAppSettings()]);
  for (const event of events) {
    if (event.reminderEnabled && !event.completed) {
      await scheduleEventNotifications(event);
    } else {
      await cancelEventNotifications(event.id);
    }
  }
  await scheduleDailyQuotes(settings.dailyQuotesEnabled, settings.profileName);
}
