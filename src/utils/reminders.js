import notifee, {
  AuthorizationStatus,
  EventType,
  RepeatFrequency,
  TriggerType,
} from '@notifee/react-native';
import {parseDate} from './healthDates';
import {NOTIFICATION_TYPES} from '../notifications/notificationPreferences';
import {
  assertCategoryAllowed,
  buildNotification,
  buildPayload,
} from '../notifications/notificationPayload';

const CHANNEL_ID = 'health-reminders';

export const ensureReminderPermission = async () => {
  const settings = await notifee.requestPermission();
  const authorized =
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;
  if (!authorized) {
    throw new Error('Allow notifications in device settings to set reminders.');
  }
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Health reminders',
  });
};

export const getTimeParts = time => {
  const match = (time || '').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) {
    return null;
  }
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (
    minutes > 59 ||
    hours > (meridiem ? 12 : 23) ||
    hours < (meridiem ? 1 : 0)
  ) {
    return null;
  }
  if (meridiem) {
    hours = (hours % 12) + (meridiem === 'PM' ? 12 : 0);
  }
  return {hours, minutes};
};

export const isValidReminderTime = time => Boolean(getTimeParts(time));

export const scheduleDailyReminder = async (id, title, body, time) => {
  const timeParts = getTimeParts(time);
  if (!timeParts) {
    throw new Error('Enter a valid reminder time, such as 08:00 AM.');
  }
  await ensureReminderPermission();
  const timestamp = new Date();
  timestamp.setHours(timeParts.hours, timeParts.minutes, 0, 0);
  if (timestamp.getTime() <= Date.now()) {
    timestamp.setDate(timestamp.getDate() + 1);
  }
  await notifee.cancelNotification(id);
  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {channelId: CHANNEL_ID},
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp: timestamp.getTime(),
      repeatFrequency: RepeatFrequency.DAILY,
    },
  );
};

const periodReminderIds = [4, 7].map(days => `period-reminder-${days}`);

export const cancelPeriodReminders = async () => {
  await Promise.all(
    periodReminderIds.map(id => notifee.cancelTriggerNotification(id)),
  );
};

export const schedulePeriodReminders = async (nextPeriod, daysBefore, time) => {
  if (!daysBefore.length) {
    await cancelPeriodReminders();
    return 0;
  }

  const timeParts = getTimeParts(time);
  if (!timeParts) {
    throw new Error('Enter a valid reminder time, such as 09:00 AM.');
  }
  if (!nextPeriod) {
    await cancelPeriodReminders();
    return 0;
  }

  await ensureReminderPermission();
  await cancelPeriodReminders();

  let scheduledCount = 0;
  for (const days of daysBefore) {
    const reminderDate = new Date(
      nextPeriod.getUTCFullYear(),
      nextPeriod.getUTCMonth(),
      nextPeriod.getUTCDate() - days,
      timeParts.hours,
      timeParts.minutes,
      0,
      0,
    );
    if (reminderDate.getTime() <= Date.now()) {
      continue;
    }

    await notifee.createTriggerNotification(
      {
        id: `period-reminder-${days}`,
        title: 'Your period may be coming soon',
        body: `Your period is estimated to start in about ${days} days. This is only an estimate.`,
        android: {channelId: CHANNEL_ID},
      },
      {
        type: TriggerType.TIMESTAMP,
        timestamp: reminderDate.getTime(),
      },
    );
    scheduledCount += 1;
  }

  return scheduledCount;
};

const toLocalDateTime = (date, timeParts) => {
  const parsedDate = parseDate(date);
  if (!parsedDate) {
    return null;
  }
  return new Date(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate(),
    timeParts.hours,
    timeParts.minutes,
  );
};

const cancelNotificationIds = async ids =>
  Promise.all(
    ids.map(async id => {
      await notifee.cancelTriggerNotification(id);
      await notifee.cancelNotification(id);
    }),
  );

export const cancelAppointmentReminders = async id =>
  cancelNotificationIds([
    `appointment-${id}`,
    `appointment-${id}-1day`,
    `appointment-${id}-1hour`,
  ]);

export const scheduleAppointmentReminders = async (
  id,
  title,
  date,
  time,
  reminderTiming = '1day',
) => {
  const timeParts = getTimeParts(time);
  if (!timeParts) {
    throw new Error('Enter a valid appointment time, such as 10:30 AM.');
  }
  const appointment = toLocalDateTime(date, timeParts);
  if (!appointment) {
    throw new Error('Choose a valid appointment date.');
  }
  const offsets =
    reminderTiming === 'both'
      ? [
          {key: '1day', millis: 86400000, label: '1 day'},
          {key: '1hour', millis: 3600000, label: '1 hour'},
        ]
      : reminderTiming === '1hour'
      ? [{key: '1hour', millis: 3600000, label: '1 hour'}]
      : reminderTiming === '1day'
      ? [{key: '1day', millis: 86400000, label: '1 day'}]
      : [];
  await cancelAppointmentReminders(id);
  if (!offsets.length) {
    return 0;
  }
  assertCategoryAllowed('appointments', 'Appointment reminders');
  await ensureReminderPermission();
  let scheduledCount = 0;
  for (const offset of offsets) {
    const reminderAt = appointment.getTime() - offset.millis;
    if (reminderAt <= Date.now()) {
      continue;
    }
    await notifee.createTriggerNotification(
      buildNotification(
        buildPayload({
          id: `appointment-${id}-${offset.key}`,
          type: NOTIFICATION_TYPES.appointment,
          title: `🩺 Your appointment is in ${offset.label}`,
          body: title,
          timestamp: reminderAt,
        }),
      ),
      {type: TriggerType.TIMESTAMP, timestamp: reminderAt},
    );
    scheduledCount += 1;
  }
  return scheduledCount;
};

export const scheduleAppointmentReminder = async (id, title, date, time) =>
  (await scheduleAppointmentReminders(id, title, date, time, '1day')) > 0;

export const scheduleMedicalDateReminder = async ({
  id,
  title,
  body,
  date,
  time = '09:00 AM',
  offsetMs = 86400000,
}) => {
  const timeParts = getTimeParts(time);
  if (!timeParts) {
    throw new Error('Enter a valid reminder time, such as 09:00 AM.');
  }
  const eventDate = toLocalDateTime(date, timeParts);
  if (!eventDate) {
    throw new Error('Choose a valid reminder date.');
  }
  const notificationId = `medical-${id}`;
  await notifee.cancelTriggerNotification(notificationId);
  await notifee.cancelNotification(notificationId);
  const reminderAt = eventDate.getTime() - offsetMs;
  if (reminderAt <= Date.now()) {
    return false;
  }
  assertCategoryAllowed(null, 'Notifications');
  await ensureReminderPermission();
  await notifee.createTriggerNotification(
    buildNotification(
      buildPayload({
        id: notificationId,
        type: NOTIFICATION_TYPES.appointment,
        title,
        body,
        timestamp: reminderAt,
        deepLink: 'Vaccinations',
      }),
    ),
    {type: TriggerType.TIMESTAMP, timestamp: reminderAt},
  );
  return true;
};

export const cancelMedicalDateReminder = async id => {
  const notificationId = `medical-${id}`;
  await notifee.cancelTriggerNotification(notificationId);
  await notifee.cancelNotification(notificationId);
};

export const cancelMedicineReminders = async medicineId => {
  const ids = [
    `medicine-${medicineId}-daily`,
    ...Array.from({length: 7}, (_, day) => `medicine-${medicineId}-${day}`),
    `medicine-${medicineId}-expiry`,
    `medicine-${medicineId}`,
  ];
  await cancelNotificationIds(ids);
};

const getMedicineStartTimestamp = (medicine, timeParts, selectedDay) => {
  const start = parseDate(medicine.startDate);
  if (!start) {
    return null;
  }
  const firstOccurrence = new Date(
    start.getUTCFullYear(),
    start.getUTCMonth(),
    start.getUTCDate(),
    timeParts.hours,
    timeParts.minutes,
  );
  if (selectedDay != null) {
    const dayOffset = (selectedDay - firstOccurrence.getDay() + 7) % 7;
    firstOccurrence.setDate(firstOccurrence.getDate() + dayOffset);
  }
  while (firstOccurrence.getTime() <= Date.now()) {
    firstOccurrence.setDate(
      firstOccurrence.getDate() +
        (selectedDay == null ? 1 : 7),
    );
  }
  return firstOccurrence;
};

export const scheduleMedicineReminders = async medicine => {
  await cancelMedicineReminders(medicine.id);
  if (medicine.active === false || !medicine.time) {
    return [];
  }
  const timeParts = getTimeParts(medicine.time);
  const start = parseDate(medicine.startDate);
  const end = parseDate(medicine.endDate);
  if (!timeParts || !start || !end || end < start) {
    throw new Error('The saved medicine schedule has invalid dates or time.');
  }
  const days =
    medicine.frequency === 'daily'
      ? [null]
      : Array.isArray(medicine.daysOfWeek)
      ? medicine.daysOfWeek
      : [];
  if (!days.length) {
    throw new Error('Choose the days for this medicine reminder.');
  }
  assertCategoryAllowed('medications', 'Medication reminders');
  const endExclusive = new Date(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate(),
    23,
    59,
    59,
  );
  await ensureReminderPermission();
  const notificationIds = [];
  for (const day of days) {
    const firstOccurrence = getMedicineStartTimestamp(
      medicine,
      timeParts,
      day,
    );
    if (!firstOccurrence || firstOccurrence > endExclusive) {
      continue;
    }
    const notificationId =
      day == null
        ? `medicine-${medicine.id}-daily`
        : `medicine-${medicine.id}-${day}`;
    await notifee.createTriggerNotification(
      buildNotification(
        buildPayload({
          id: notificationId,
          type: NOTIFICATION_TYPES.medication,
          title: `💊 Time for ${medicine.name}`,
          body: `${medicine.dosage} · Your saved schedule. Follow your clinician’s instructions.`,
          timestamp: firstOccurrence.getTime(),
        }),
        {medicalReminderType: 'medicine', medicineId: medicine.id},
      ),
      {
        type: TriggerType.TIMESTAMP,
        timestamp: firstOccurrence.getTime(),
        repeatFrequency:
          day == null ? RepeatFrequency.DAILY : RepeatFrequency.WEEKLY,
      },
    );
    notificationIds.push(notificationId);
  }

  const expiryId = `medicine-${medicine.id}-expiry`;
  if (notificationIds.length && endExclusive.getTime() > Date.now()) {
    await notifee.createTriggerNotification(
      buildNotification(
        buildPayload({
          id: expiryId,
          type: NOTIFICATION_TYPES.medication,
          title: 'Medicine reminder period ended',
          body: `The saved reminder period for ${medicine.name} has ended. Follow your clinician’s instructions.`,
          timestamp: endExclusive.getTime(),
        }),
        {
          medicalReminderType: 'medicine-expiry',
          medicineReminderIds: JSON.stringify(notificationIds),
        },
      ),
      {
        type: TriggerType.TIMESTAMP,
        timestamp: endExclusive.getTime(),
      },
    );
    notificationIds.push(expiryId);
  }
  return notificationIds;
};

export const handleMedicineReminderExpiryEvent = async event => {
  if (event.type !== EventType.DELIVERED) {
    return false;
  }
  const notification = event.detail?.notification;
  if (notification?.data?.medicalReminderType !== 'medicine-expiry') {
    return false;
  }
  let reminderIds;
  try {
    reminderIds = JSON.parse(
      notification.data.medicineReminderIds || '[]',
    );
  } catch {
    throw new Error('Could not read the medicine reminder cancellation data.');
  }
  if (!Array.isArray(reminderIds)) {
    throw new Error('Medicine reminder cancellation data is invalid.');
  }
  await cancelNotificationIds(reminderIds);
  await notifee.cancelTriggerNotification(notification.id);
  return true;
};
