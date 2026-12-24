import notifee, {
  AuthorizationStatus,
  RepeatFrequency,
  TriggerType,
} from '@notifee/react-native';
import {parseDate} from '../utils/healthDates';
import {
  scheduleAppointmentReminders,
  scheduleMedicalDateReminder,
  scheduleMedicineReminders,
} from '../utils/reminders';
import {addToHistory, loadSavedPlan, savePlan} from './notificationHistory';
import {
  buildNotification,
  buildPayload,
  ensureChannels,
  setActivePreferences,
  setNotificationUser,
} from './notificationPayload';
import {SMART_ID_PREFIX, planNotifications} from './notificationPlanner';
import {normalizeNotificationPreferences} from './notificationPreferences';

// Scheduled by older builds; replaced by the planner's own ids.
const LEGACY_PREFIXES = ['pregnancy-week-', 'water-reminder'];

export const PERMISSION = {
  granted: 'granted',
  denied: 'denied',
  notDetermined: 'not_determined',
};

export const toPermissionStatus = authorizationStatus =>
  authorizationStatus === AuthorizationStatus.AUTHORIZED ||
  authorizationStatus === AuthorizationStatus.PROVISIONAL
    ? PERMISSION.granted
    : authorizationStatus === AuthorizationStatus.NOT_DETERMINED
    ? PERMISSION.notDetermined
    : PERMISSION.denied;

export const getPermissionStatus = async () =>
  toPermissionStatus(
    (await notifee.getNotificationSettings()).authorizationStatus,
  );

// Shows the system prompt (Android 13+, iOS). Returns the new status.
export const requestPermission = async () =>
  toPermissionStatus((await notifee.requestPermission()).authorizationStatus);

const cancelIds = ids =>
  Promise.all(
    ids.map(async id => {
      await notifee.cancelTriggerNotification(id);
    }),
  );

const signature = payload =>
  `${payload.scheduled_at}|${payload.title}|${payload.body}`;

// Turns appointment, medicine and vaccination reminders off or back on with
// their switches. "Back on" means: a saved record that should have a
// reminder but has none scheduled (after a switch was off, after signing
// in again, or on a new phone) gets it again.
const syncRecordReminders = async (healthData, prefs, scheduledIds, now) => {
  const ids = [...scheduledIds];
  const has = prefix => ids.some(id => id.startsWith(prefix));
  const errors = [];
  const attempt = async task => {
    try {
      await task();
    } catch (error) {
      errors.push(error);
    }
  };

  const appointmentsOn = prefs.enabled && prefs.categories.appointments;
  if (!appointmentsOn) {
    await cancelIds(ids.filter(id => id.startsWith('appointment-')));
  } else {
    for (const appointment of healthData?.appointments || []) {
      const date = parseDate(appointment?.date);
      if (
        !date ||
        appointment.status === 'completed' ||
        appointment.reminderTiming === 'none' ||
        date.getTime() + 86400000 < now.getTime() ||
        has(`appointment-${appointment.id}-`)
      ) {
        continue;
      }
      await attempt(() =>
        scheduleAppointmentReminders(
          appointment.id,
          `${appointment.doctorName || appointment.doctor || 'Appointment'}${
            appointment.purpose ? ` · ${appointment.purpose}` : ''
          }`,
          appointment.date,
          appointment.time,
          appointment.reminderTiming,
        ),
      );
    }
  }

  const medicinesOn = prefs.enabled && prefs.categories.medications;
  if (!medicinesOn) {
    await cancelIds(ids.filter(id => id.startsWith('medicine-')));
  } else {
    for (const medicine of healthData?.medicines || []) {
      const end = parseDate(medicine?.endDate);
      if (
        medicine?.active === false ||
        !medicine?.time ||
        !end ||
        end.getTime() + 86400000 < now.getTime() ||
        has(`medicine-${medicine.id}-`)
      ) {
        continue;
      }
      await attempt(() => scheduleMedicineReminders(medicine));
    }
  }

  if (!prefs.enabled) {
    await cancelIds(ids.filter(id => id.startsWith('medical-')));
  } else {
    for (const record of healthData?.vaccinationRecords || []) {
      if (
        !record?.reminderEnabled ||
        !record.recommendedDate ||
        record.actualDate ||
        has(`medical-vaccination-${record.id}`)
      ) {
        continue;
      }
      // Past dates are skipped inside (returns false).
      await attempt(() =>
        scheduleMedicalDateReminder({
          id: `vaccination-${record.id}`,
          title: 'Doctor-provided vaccination reminder',
          body: `${record.name} · Follow the date confirmed by your doctor.`,
          date: record.recommendedDate,
          time: record.reminderTime,
        }),
      );
    }
  }
  return errors;
};

// Notifications showing in the tray now go into the in-app history.
export const recordDisplayedNotifications = async userId => {
  const displayed = await notifee.getDisplayedNotifications();
  const entries = displayed
    .map(item => item.notification?.data)
    .filter(data => data?.notification_id && data.user_id === userId)
    .map(data => ({
      notification_id: data.notification_id,
      notification_type: data.notification_type,
      title: data.title,
      body: data.body,
      user_id: data.user_id,
      scheduled_at: data.scheduled_at,
      deep_link: data.deep_link,
      read_status: 'unread',
    }));
  return addToHistory(userId, entries);
};

// Brings this phone's scheduled notifications in line with the profile and
// preferences. Safe to call often: unchanged notifications are left alone.
export const syncNotifications = async ({
  userId,
  healthData,
  preferences,
  now = new Date(),
}) => {
  const prefs = normalizeNotificationPreferences(preferences);
  setNotificationUser(userId);
  setActivePreferences(prefs);

  // What was planned before and is now due has been delivered: history.
  const previous = await loadSavedPlan(userId);
  const permission = await getPermissionStatus();
  if (permission === PERMISSION.granted) {
    await addToHistory(
      userId,
      previous.filter(
        payload => new Date(payload.scheduled_at).getTime() <= now.getTime(),
      ),
    );
  }

  const scheduledIds = await notifee.getTriggerNotificationIds();
  const plan = planNotifications({healthData, preferences: prefs, now});
  const payloads = plan.map(item => ({
    payload: buildPayload({...item, userId}),
    repeat: item.repeat,
    timestamp: item.timestamp,
  }));
  const planned = new Set(payloads.map(({payload}) => payload.notification_id));

  // Cancel what is no longer wanted: switched off, past, or changed dates.
  await cancelIds(
    scheduledIds.filter(
      id =>
        (id.startsWith(SMART_ID_PREFIX) && !planned.has(id)) ||
        LEGACY_PREFIXES.some(prefix => id.startsWith(prefix)),
    ),
  );

  if (permission !== PERMISSION.granted) {
    await savePlan(userId, []);
    return {permission, scheduled: 0, errors: []};
  }

  await ensureChannels();
  const before = new Map(
    previous.map(payload => [payload.notification_id, signature(payload)]),
  );
  const stillScheduled = new Set(scheduledIds);
  let scheduled = 0;
  for (const {payload, repeat, timestamp} of payloads) {
    // Same id replaces the old one, so there are never duplicates; skip
    // the call when nothing about it changed.
    if (
      stillScheduled.has(payload.notification_id) &&
      before.get(payload.notification_id) === signature(payload)
    ) {
      continue;
    }
    await notifee.createTriggerNotification(buildNotification(payload), {
      type: TriggerType.TIMESTAMP,
      timestamp,
      ...(repeat === 'daily' ? {repeatFrequency: RepeatFrequency.DAILY} : {}),
    });
    scheduled += 1;
  }
  // Daily repeating ones never "pass", so they stay out of the saved plan.
  await savePlan(
    userId,
    payloads.filter(({repeat}) => !repeat).map(({payload}) => payload),
  );

  const errors = await syncRecordReminders(
    healthData,
    prefs,
    scheduledIds,
    now,
  );
  await recordDisplayedNotifications(userId);
  return {permission, scheduled, errors};
};

// On sign-out: nothing of this account may fire on a shared phone.
export const cancelAllNotifications = async () => {
  setNotificationUser(null);
  setActivePreferences(null);
  await notifee.cancelAllNotifications();
};
