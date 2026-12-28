import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { CalendarEvent } from '../types/models';
import {
  listEvents,
  listScheduledNotificationsForEvent,
  replaceScheduledNotificationsForEvent,
} from '../database/repositories';
import { getNextOccurrenceDate, getReminderTriggerDate, toLocalDateString } from '../utils/dates';

export const REMINDER_CHANNEL_ID = 'pennu-reminders';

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

  // Friendly, calm copy — never leaks sensitive financial amounts on lock screen.
  if (event.eventType === 'birthday') {
    return {
      title: `Birthday reminder: ${event.title}`,
      body: `${whenNote} — Pennu saved this date for you.`,
    };
  }
  if (event.eventType === 'deadline') {
    return {
      title: `Deadline: ${event.title}`,
      body: `${whenNote} — tap to open in Pennu.`,
    };
  }
  return {
    title: event.title,
    body: event.description ? `${whenNote} — open Pennu for details.` : `${whenNote} — tap to view in Pennu.`,
  };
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

/** Reconcile and reschedule all active future notifications from SQLite on app launch. */
export async function reconcileAllNotifications(): Promise<void> {
  const perm = await getNotificationPermissionStatus();
  if (perm !== 'granted') return;

  await configureNotificationChannel();
  const events = await listEvents();
  for (const event of events) {
    if (event.reminderEnabled && !event.completed) {
      await scheduleEventNotifications(event);
    } else {
      await cancelEventNotifications(event.id);
    }
  }
}
