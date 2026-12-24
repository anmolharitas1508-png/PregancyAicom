// Notification preferences, kept per account in the health data store
// (healthData.notificationPreferences), so they survive restarts and are
// restored when the same account signs in again.

export const NOTIFICATION_TYPES = {
  weeklyUpdate: 'weekly_update',
  babyDevelopment: 'baby_development',
  milestone: 'milestone',
  trimester: 'trimester_change',
  countdown: 'due_date_countdown',
  appointment: 'appointment_reminder',
  scan: 'scan_reminder',
  kickCount: 'kick_count_reminder',
  medication: 'medication_reminder',
  dailyTip: 'daily_tip',
  water: 'water_reminder',
  journal: 'journal_reminder',
  personalizedTip: 'personalized_tip',
  weeklySummary: 'ai_weekly_summary',
  postpartum: 'postpartum_check_in',
};

// Where tapping each type opens (route names in navigation/rootstack.js).
export const DEEP_LINKS = {
  [NOTIFICATION_TYPES.weeklyUpdate]: 'PregnancyWeek',
  [NOTIFICATION_TYPES.babyDevelopment]: 'PregnancyWeek',
  [NOTIFICATION_TYPES.milestone]: 'Timeline',
  [NOTIFICATION_TYPES.trimester]: 'PregnancyWeek',
  [NOTIFICATION_TYPES.countdown]: 'Home',
  [NOTIFICATION_TYPES.appointment]: 'Appointment',
  [NOTIFICATION_TYPES.scan]: 'UltrasoundHistory',
  [NOTIFICATION_TYPES.kickCount]: 'KickCounter',
  [NOTIFICATION_TYPES.medication]: 'Medicines',
  [NOTIFICATION_TYPES.dailyTip]: 'Home',
  [NOTIFICATION_TYPES.water]: 'WaterIntake',
  [NOTIFICATION_TYPES.journal]: 'PregnancyJournal',
  [NOTIFICATION_TYPES.personalizedTip]: 'PregnancyWeek',
  [NOTIFICATION_TYPES.weeklySummary]: 'HealthChat',
  [NOTIFICATION_TYPES.postpartum]: 'Home',
};

// The settings screen lists these groups in this order.
export const NOTIFICATION_GROUPS = [
  {
    title: 'Pregnancy updates',
    items: [
      {
        key: 'weeklyUpdate',
        label: 'Weekly progress',
        description: 'When you start a new pregnancy week.',
      },
      {
        key: 'babyDevelopment',
        label: 'Baby development',
        description: "What's developing this week.",
      },
      {
        key: 'milestones',
        label: 'Milestones',
        description: 'Halfway there, full term and other moments.',
      },
      {
        key: 'trimester',
        label: 'Trimester changes',
        description: 'When you enter a new trimester.',
      },
    ],
  },
  {
    title: 'Reminders',
    items: [
      {
        key: 'countdown',
        label: 'Due date countdown',
        description: 'At key points such as 100 days to go. Never daily.',
      },
      {
        key: 'appointments',
        label: 'Appointments',
        description: 'Uses the reminder time set on each appointment.',
      },
      {
        key: 'scans',
        label: 'Scans',
        description: 'The day before a scan saved with a future date.',
      },
      {
        key: 'medications',
        label: 'Medications',
        description: 'Uses the schedule saved for each medicine.',
      },
      {
        key: 'kickCount',
        label: 'Kick count',
        description: 'Only if your doctor or midwife has advised it.',
        timeKey: 'kickCount',
      },
    ],
  },
  {
    title: 'Daily wellness',
    items: [
      {
        key: 'dailyTip',
        label: 'Daily pregnancy tip',
        description: 'One tip a day.',
        timeKey: 'dailyTip',
      },
      {
        key: 'water',
        label: 'Water reminders',
        description: 'Gentle check-ins at the times you choose.',
      },
      {
        key: 'journal',
        label: 'Journal reminder',
        description: "Only on days you haven't written in your journal.",
        timeKey: 'journal',
      },
      {
        key: 'personalizedTips',
        label: 'Tips for your stage',
        description: 'One tip a week for your current week.',
      },
    ],
  },
  {
    title: 'AI companion',
    items: [
      {
        key: 'weeklySummary',
        label: 'Weekly summary',
        description: 'Your week in one note: baby, progress and plans.',
      },
    ],
  },
];

// Times offered for water reminders (at most MAX_WATER_TIMES).
export const WATER_TIME_OPTIONS = [
  '08:00 AM',
  '10:00 AM',
  '12:00 PM',
  '02:00 PM',
  '04:00 PM',
  '06:00 PM',
  '08:00 PM',
];
export const MAX_WATER_TIMES = 4;

export const createDefaultNotificationPreferences = () => ({
  enabled: true,
  categories: {
    weeklyUpdate: true,
    babyDevelopment: true,
    milestones: true,
    trimester: true,
    countdown: true,
    appointments: true,
    scans: true,
    medications: true,
    // Off until the user turns it on and confirms it was advised.
    kickCount: false,
    dailyTip: true,
    water: false,
    journal: false,
    personalizedTips: true,
    weeklySummary: true,
  },
  times: {
    // Pregnancy updates, milestones, countdown and the weekly summary.
    updates: '09:00 AM',
    dailyTip: '10:00 AM',
    journal: '08:30 PM',
    kickCount: '07:00 PM',
  },
  waterTimes: ['10:00 AM', '02:00 PM', '06:00 PM'],
  kickCountAdvised: false,
  updatedAt: null,
});

const TIME_PATTERN = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const isTime = value => typeof value === 'string' && TIME_PATTERN.test(value);
const isRecord = value =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const normalizeNotificationPreferences = value => {
  const defaults = createDefaultNotificationPreferences();
  const saved = isRecord(value) ? value : {};
  const categories = isRecord(saved.categories) ? saved.categories : {};
  const times = isRecord(saved.times) ? saved.times : {};
  const waterTimes = Array.isArray(saved.waterTimes)
    ? [...new Set(saved.waterTimes.filter(isTime))].slice(0, MAX_WATER_TIMES)
    : defaults.waterTimes;

  return {
    enabled:
      typeof saved.enabled === 'boolean' ? saved.enabled : defaults.enabled,
    categories: Object.fromEntries(
      Object.entries(defaults.categories).map(([key, fallback]) => [
        key,
        typeof categories[key] === 'boolean' ? categories[key] : fallback,
      ]),
    ),
    times: Object.fromEntries(
      Object.entries(defaults.times).map(([key, fallback]) => [
        key,
        isTime(times[key]) ? times[key] : fallback,
      ]),
    ),
    waterTimes,
    kickCountAdvised: saved.kickCountAdvised === true,
    updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : null,
  };
};

// Is this category switched on (and notifications on overall)?
export const isCategoryOn = (preferences, key) =>
  Boolean(preferences?.enabled && preferences.categories?.[key]);
