// Works out which notifications this device should have scheduled, from
// the pregnancy profile and the notification preferences. Pure: no device
// calls, so it is fully testable. notificationScheduler.js applies the plan.
//
// Appointment and medicine reminders are not planned here: each saved
// appointment or medicine schedules its own reminders (utils/reminders.js),
// and the scheduler only turns those on or off with their category.
import {getDailyPregnancyTip} from '../data/pregnancyTips';
import {getPregnancyWeek} from '../data/pregnancyWeeks';
import {getBabySizeComparison, parseDate} from '../utils/healthDates';
import {getPregnancyDueDate} from '../utils/pregnancyCalculator';
import {getTimeParts} from '../utils/reminders';
import {
  DEEP_LINKS,
  NOTIFICATION_TYPES as T,
  normalizeNotificationPreferences,
} from './notificationPreferences';

export const SMART_ID_PREFIX = 'smart-';
const DAY_MS = 24 * 60 * 60 * 1000;
// Weekly items are planned this many weeks ahead, daily ones this many days.
const WEEKS_AHEAD = 6;
const DAYS_AHEAD = 14;
// Two weeks past the due date the app switches to postpartum check-ins,
// for twelve weeks after the birth.
const POSTPARTUM_AFTER_DUE_DAYS = 14;
const POSTPARTUM_WEEKS = 12;
// At most this many engagement notifications (updates, tips, countdown) on
// one day. Reminders the user set up (water, journal, scans, kick count,
// appointments, medicines) are not limited.
export const MAX_ENGAGEMENT_PER_DAY = 2;
// Notifications that land at the same minute are spread out by this much.
const STAGGER_MS = 3 * 60 * 60 * 1000;

const COUNTDOWN_DAYS = [200, 150, 100, 50, 30, 14, 7, 1, 0];

const MILESTONES = {
  20: {
    title: "❤️ You're halfway there!",
    body: "Congratulations! You've reached the halfway point of your pregnancy.",
  },
  30: {
    title: '🌟 10 weeks to go',
    body: "You've reached week 30. Around ten weeks until your estimated due date.",
  },
  37: {
    title: '🌼 Early term',
    body: 'At 37 weeks your baby is considered early term. Keep your care team’s plan close at hand.',
  },
  39: {
    title: '💖 Full term',
    body: 'At 39 weeks your baby is considered full term. Follow your care team’s advice as your due date nears.',
  },
};

// Lower number wins when a day has more than MAX_ENGAGEMENT_PER_DAY.
const PRIORITY = {
  [T.trimester]: 1,
  [T.countdown]: 2,
  [T.milestone]: 3,
  [T.weeklyUpdate]: 4,
  [T.postpartum]: 4,
  [T.weeklySummary]: 5,
  [T.babyDevelopment]: 6,
  [T.personalizedTip]: 7,
  [T.dailyTip]: 8,
};


const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const pad = value => `${value}`.padStart(2, '0');

// Local time on the calendar day `dayMs` (a UTC-midnight timestamp).
const localAt = (dayMs, time) => {
  const day = new Date(dayMs);
  const parts = getTimeParts(time) || {hours: 9, minutes: 0};
  return new Date(
    day.getUTCFullYear(),
    day.getUTCMonth(),
    day.getUTCDate(),
    parts.hours,
    parts.minutes,
  ).getTime();
};

const localDayKey = timestamp => {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const utcDay = date =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

const formatUtcDay = dayMs => new Date(dayMs).toISOString().slice(0, 10);

// 'pregnant' (with week, due date), 'postpartum' (with birth date) or null.
export const getNotificationStage = (healthData, now = new Date()) => {
  const today = utcDay(now);
  const postpartumStart = parseDate(healthData?.postpartumStartDate);
  if (postpartumStart) {
    return {stage: 'postpartum', birthDay: postpartumStart.getTime(), today};
  }
  const dueDate = getPregnancyDueDate(healthData);
  if (!dueDate) {
    return {stage: null, today};
  }
  const dueDay = dueDate.getTime();
  const daysPregnant = 280 - Math.round((dueDay - today) / DAY_MS);
  if (daysPregnant < 0) {
    return {stage: null, today};
  }
  if (daysPregnant > 280 + POSTPARTUM_AFTER_DUE_DAYS) {
    return {stage: 'postpartum', birthDay: dueDay, today};
  }
  return {
    stage: 'pregnant',
    week: Math.floor(daysPregnant / 7) + 1,
    dueDay,
    today,
  };
};

const weekStartDay = (dueDay, week) => dueDay + (-280 + (week - 1) * 7) * DAY_MS;

const countAppointmentsBetween = (appointments, fromDay, toDay) =>
  (Array.isArray(appointments) ? appointments : []).filter(appointment => {
    const date = parseDate(appointment?.date);
    return (
      date &&
      appointment.status !== 'completed' &&
      date.getTime() >= fromDay &&
      date.getTime() < toDay
    );
  }).length;

const pregnancyItems = ({healthData, prefs, info}) => {
  const {categories: on, times} = prefs;
  const {week: currentWeek, dueDay, today} = info;
  const items = [];
  const add = (type, key, dayMs, time, title, body) =>
    items.push({
      id: `${SMART_ID_PREFIX}${type}-${key}`,
      type,
      title,
      body,
      timestamp: localAt(dayMs, time),
    });

  const lastWeek = Math.min(40, currentWeek + WEEKS_AHEAD);
  for (let week = Math.max(2, currentWeek); week <= lastWeek; week += 1) {
    const start = weekStartDay(dueDay, week);
    const content = getPregnancyWeek(week);
    const size = getBabySizeComparison(week);

    if ((week === 14 || week === 28) && on.trimester) {
      const name = week === 14 ? '2nd' : '3rd';
      add(
        T.trimester,
        `w${week}`,
        start,
        times.updates,
        `🌸 Welcome to your ${name} trimester!`,
        `You've entered week ${week} and a new stage of your pregnancy. See what's ahead.`,
      );
    } else if (on.weeklyUpdate) {
      add(
        T.weeklyUpdate,
        `w${week}`,
        start,
        times.updates,
        `🎉 Welcome to week ${week}!`,
        `You've completed week ${week - 1}. Your baby is now about the size of ${size}. See what's new this week.`,
      );
    }

    if (MILESTONES[week] && on.milestones) {
      add(
        T.milestone,
        `w${week}`,
        start + DAY_MS,
        times.updates,
        MILESTONES[week].title,
        MILESTONES[week].body,
      );
    }

    if (on.babyDevelopment && content?.development?.[0]) {
      add(
        T.babyDevelopment,
        `w${week}`,
        start + 2 * DAY_MS,
        times.updates,
        `👶 Baby development: week ${week}`,
        `This week, ${lowerFirst(content.development[0])}`,
      );
    }

    if (on.personalizedTips && content?.tips?.[0]) {
      add(
        T.personalizedTip,
        `w${week}`,
        start + 4 * DAY_MS,
        times.updates,
        `💡 A tip for week ${week}`,
        content.tips[0],
      );
    }

    if (on.weeklySummary) {
      const summaryDay = start + 6 * DAY_MS;
      const daysLeft = Math.max(0, Math.round((dueDay - summaryDay) / DAY_MS));
      const percent = Math.min(100, Math.round(((week * 7) / 280) * 100));
      const appointments = countAppointmentsBetween(
        healthData?.appointments,
        summaryDay,
        summaryDay + 8 * DAY_MS,
      );
      const plans = appointments
        ? `${appointments} appointment${appointments === 1 ? '' : 's'} coming up next week.`
        : 'No appointments saved for next week.';
      add(
        T.weeklySummary,
        `w${week}`,
        summaryDay,
        times.updates,
        `✨ Your week ${week} summary`,
        `Baby: about the size of ${size}. Progress: ${percent}% · ${daysLeft} days to go. ${plans} Tap to ask your companion anything.`,
      );
    }
  }

  if (on.countdown) {
    COUNTDOWN_DAYS.forEach(days => {
      const day = dueDay - days * DAY_MS;
      if (day < today) {
        return;
      }
      const [title, body] =
        days === 0
          ? [
              '🗓️ Today is your estimated due date',
              'Babies arrive on their own schedule. Keep in touch with your care team.',
            ]
          : days === 1
          ? [
              '🗓️ Your due date is tomorrow',
              'Your estimated due date is tomorrow. Keep your hospital bag and contacts ready.',
            ]
          : [
              `🗓️ Only ${days} days to go!`,
              `Only ${days} days left until your estimated due date.`,
            ];
      add(T.countdown, `d${days}`, day, times.updates, title, body);
    });
  }

  if (on.dailyTip) {
    for (let offset = 0; offset < DAYS_AHEAD; offset += 1) {
      const day = today + offset * DAY_MS;
      const daysPregnant = 280 - Math.round((dueDay - day) / DAY_MS);
      const week = Math.floor(daysPregnant / 7) + 1;
      if (week > 42) {
        break;
      }
      const date = new Date(day);
      const tip = getDailyPregnancyTip(
        week,
        new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
      );
      add(
        T.dailyTip,
        formatUtcDay(day),
        day,
        times.dailyTip,
        `💡 ${tip.category} tip`,
        tip.text,
      );
    }
  }

  return items;
};

const postpartumItems = ({prefs, info}) => {
  if (!prefs.categories.weeklyUpdate) {
    return [];
  }
  const items = [];
  for (let week = 1; week <= POSTPARTUM_WEEKS; week += 1) {
    const day = info.birthDay + week * 7 * DAY_MS;
    if (day < info.today || day > info.today + WEEKS_AHEAD * 7 * DAY_MS) {
      continue;
    }
    items.push({
      id: `${SMART_ID_PREFIX}${T.postpartum}-w${week}`,
      type: T.postpartum,
      title: '🌷 Your weekly check-in',
      body: 'How are you feeling this week? Rest when you can, and note anything you would like to raise with your care team.',
      timestamp: localAt(day, prefs.times.updates),
    });
  }
  return items;
};

const journalItems = ({healthData, prefs, info}) => {
  if (!prefs.categories.journal) {
    return [];
  }
  const written = new Set(
    (healthData?.pregnancyJournalEntries || []).map(entry => entry?.date),
  );
  const items = [];
  for (let offset = 0; offset < DAYS_AHEAD; offset += 1) {
    const day = info.today + offset * DAY_MS;
    const key = formatUtcDay(day);
    if (written.has(key)) {
      continue;
    }
    items.push({
      id: `${SMART_ID_PREFIX}${T.journal}-${key}`,
      type: T.journal,
      title: '📝 A moment for your journal',
      body: 'How are you feeling today? Take a minute to note it in your journal.',
      timestamp: localAt(day, prefs.times.journal),
    });
  }
  return items;
};

const scanItems = ({healthData, prefs, info}) => {
  if (!prefs.categories.scans) {
    return [];
  }
  return (healthData?.ultrasoundRecords || [])
    .map(record => ({record, date: parseDate(record?.date)}))
    .filter(({date}) => date && date.getTime() > info.today)
    .map(({record, date}) => ({
      id: `${SMART_ID_PREFIX}${T.scan}-${record.id}`,
      type: T.scan,
      title: '📋 Your scan is tomorrow',
      body: "Your scheduled scan is coming up. Bring any reports or questions you'd like to ask.",
      timestamp: localAt(date.getTime() - DAY_MS, prefs.times.updates),
    }));
};

// Daily repeating reminders: first time is the next occurrence.
const nextOccurrence = (time, now) => {
  const parts = getTimeParts(time);
  const next = new Date(now);
  next.setHours(parts.hours, parts.minutes, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next.getTime();
};

const repeatingItems = ({prefs, info, now}) => {
  const items = [];
  if (prefs.categories.water) {
    prefs.waterTimes.forEach(time => {
      items.push({
        id: `${SMART_ID_PREFIX}${T.water}-${time.replace(/\W/g, '')}`,
        type: T.water,
        title: '💧 Hydration check-in',
        body: 'Take a moment to drink some water, following any fluid advice from your care team.',
        timestamp: nextOccurrence(time, now),
        repeat: 'daily',
      });
    });
  }
  if (
    info.stage === 'pregnant' &&
    prefs.categories.kickCount &&
    prefs.kickCountAdvised
  ) {
    items.push({
      id: `${SMART_ID_PREFIX}${T.kickCount}`,
      type: T.kickCount,
      title: "👣 Time for your baby's movement check",
      body: 'As advised by your doctor or midwife. If you notice reduced movements, contact your maternity unit.',
      timestamp: nextOccurrence(prefs.times.kickCount, now),
      repeat: 'daily',
    });
  }
  return items;
};

// Keeps at most MAX_ENGAGEMENT_PER_DAY engagement items per local day (by
// priority) and spreads out items that land on the same minute.
const limitPerDay = items => {
  const engagement = items.filter(item => PRIORITY[item.type]);
  const others = items.filter(item => !PRIORITY[item.type]);
  const byDay = new Map();
  engagement
    .sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type])
    .forEach(item => {
      const key = localDayKey(item.timestamp);
      const kept = byDay.get(key) || [];
      if (kept.length >= MAX_ENGAGEMENT_PER_DAY) {
        return;
      }
      let timestamp = item.timestamp;
      while (kept.some(other => other.timestamp === timestamp)) {
        timestamp += STAGGER_MS;
      }
      kept.push({...item, timestamp});
      byDay.set(key, kept);
    });
  return [...[...byDay.values()].flat(), ...others];
};

export const planNotifications = ({
  healthData,
  preferences,
  now = new Date(),
}) => {
  const prefs = normalizeNotificationPreferences(preferences);
  if (!prefs.enabled) {
    return [];
  }
  const info = getNotificationStage(healthData, now);
  const context = {healthData, prefs, info, now};

  const items = [
    ...(info.stage === 'pregnant' ? pregnancyItems(context) : []),
    ...(info.stage === 'postpartum' ? postpartumItems(context) : []),
    ...(info.stage ? journalItems(context) : []),
    ...(info.stage === 'pregnant' ? scanItems(context) : []),
    ...repeatingItems(context),
  ].filter(item => item.timestamp > now.getTime());

  // One entry per id (ids are unique per week/day/record already).
  const unique = [...new Map(items.map(item => [item.id, item])).values()];

  return limitPerDay(unique)
    .map(item => ({...item, deepLink: DEEP_LINKS[item.type]}))
    .sort((a, b) => a.timestamp - b.timestamp);
};
