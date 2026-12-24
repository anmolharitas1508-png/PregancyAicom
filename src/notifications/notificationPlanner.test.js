import {
  MAX_ENGAGEMENT_PER_DAY,
  getNotificationStage,
  planNotifications,
} from './notificationPlanner';
import {
  NOTIFICATION_TYPES as T,
  createDefaultNotificationPreferences,
} from './notificationPreferences';

const healthData = {
  pregnancyDatingMethod: 'doctor',
  pregnancyDueDate: '2027-06-01',
  appointments: [],
  ultrasoundRecords: [],
  pregnancyJournalEntries: [],
};
const now = new Date(2026, 11, 9, 12, 0); // 9 Dec 2026, 12:00 local
const prefs = (change = {}) => {
  const base = createDefaultNotificationPreferences();
  return {
    ...base,
    ...change,
    categories: {...base.categories, ...(change.categories || {})},
    times: {...base.times, ...(change.times || {})},
  };
};
const plan = (data = healthData, preferences = prefs(), at = now) =>
  planNotifications({healthData: data, preferences, now: at});
const ofType = (items, type) => items.filter(item => item.type === type);
const localDay = timestamp => new Date(timestamp).toDateString();

describe('notification planner', () => {
  test('works out the pregnancy week from the due date', () => {
    expect(getNotificationStage(healthData, now)).toMatchObject({
      stage: 'pregnant',
      week: 16,
    });
  });

  test('plans one weekly update per new week at the update time', () => {
    const weekly = ofType(plan(), T.weeklyUpdate);
    expect(weekly.map(item => item.id)).toEqual([
      'smart-weekly_update-w17',
      'smart-weekly_update-w18',
      'smart-weekly_update-w19',
      'smart-weekly_update-w20',
      'smart-weekly_update-w21',
      'smart-weekly_update-w22',
    ]);
  
    expect(weekly[0].timestamp).toBe(new Date(2026, 11, 15, 9, 0).getTime());
    expect(weekly[0].title).toBe('🎉 Welcome to week 17!');
    expect(weekly[0].body).toContain("You've completed week 16");
    expect(weekly[0].deepLink).toBe('PregnancyWeek');
  });

  test('sends the trimester change instead of the weekly update', () => {
    const items = plan(
      healthData,
      prefs(),
      new Date(2027, 2, 1, 12), // week 28 begins 2 Mar 2027
    );
    expect(ofType(items, T.trimester)[0]).toMatchObject({
      id: 'smart-trimester_change-w28',
      title: '🌸 Welcome to your 3rd trimester!',
    });
    expect(items.some(item => item.id === 'smart-weekly_update-w28')).toBe(
      false,
    );
  });

  test('plans the halfway milestone and countdown points, not daily', () => {
    const items = plan();
    expect(ofType(items, T.milestone).map(item => item.id)).toEqual([
      'smart-milestone-w20',
    ]);
    const countdown = ofType(items, T.countdown);
    expect(countdown.map(item => item.id)).toEqual([
      'smart-due_date_countdown-d150',
      'smart-due_date_countdown-d100',
      'smart-due_date_countdown-d50',
      'smart-due_date_countdown-d30',
      'smart-due_date_countdown-d14',
      'smart-due_date_countdown-d7',
      'smart-due_date_countdown-d1',
      'smart-due_date_countdown-d0',
    ]);
    expect(countdown[1].title).toBe('🗓️ Only 100 days to go!');
  });

  test('never plans more than the daily limit of engagement notifications', () => {
    const perDay = new Map();
    plan()
      .filter(item => item.type !== T.water && item.type !== T.journal)
      .forEach(item => {
        const key = localDay(item.timestamp);
        perDay.set(key, (perDay.get(key) || 0) + 1);
      });
    expect(Math.max(...perDay.values())).toBeLessThanOrEqual(
      MAX_ENGAGEMENT_PER_DAY,
    );
  });

  test('has no duplicate ids and nothing in the past', () => {
    const items = plan();
    expect(new Set(items.map(item => item.id)).size).toBe(items.length);
    expect(items.every(item => item.timestamp > now.getTime())).toBe(true);
  });

  test('a switched-off category is not planned', () => {
    const items = plan(
      healthData,
      prefs({categories: {weeklyUpdate: false, dailyTip: false}}),
    );
    expect(ofType(items, T.weeklyUpdate)).toEqual([]);
    expect(ofType(items, T.dailyTip)).toEqual([]);
    expect(ofType(items, T.babyDevelopment).length).toBeGreaterThan(0);
  });

  test('everything off plans nothing', () => {
    expect(plan(healthData, prefs({enabled: false}))).toEqual([]);
  });

  test('a new due date moves every pregnancy notification', () => {
    const before = ofType(plan(), T.weeklyUpdate)[0];
    const after = ofType(
      plan({...healthData, pregnancyDueDate: '2027-06-08'}),
      T.weeklyUpdate,
    )[0];
    expect(after.id).toBe('smart-weekly_update-w16');
    expect(after.timestamp).toBe(new Date(2026, 11, 15, 9, 0).getTime());
    expect(before.id).toBe('smart-weekly_update-w17');
  });

  test('journal reminder skips a day that already has an entry', () => {
    const data = {
      ...healthData,
      pregnancyJournalEntries: [{id: '1', date: '2026-12-09'}],
    };
    const journal = ofType(
      plan(data, prefs({categories: {journal: true}})),
      T.journal,
    );
    expect(journal[0].id).toBe('smart-journal_reminder-2026-12-10');
    expect(journal[0].deepLink).toBe('PregnancyJournal');
  });

  test('kick count needs both the switch and the doctor confirmation', () => {
    const on = prefs({categories: {kickCount: true}});
    expect(ofType(plan(healthData, on), T.kickCount)).toEqual([]);
    const advised = ofType(
      plan(healthData, {...on, kickCountAdvised: true}),
      T.kickCount,
    );
    expect(advised).toHaveLength(1);
    expect(advised[0]).toMatchObject({repeat: 'daily', deepLink: 'KickCounter'});
  });

  test('water reminders repeat daily at each chosen time', () => {
    const water = ofType(
      plan(
        healthData,
        prefs({categories: {water: true}, waterTimes: ['10:00 AM', '06:00 PM']}),
      ),
      T.water,
    );
    expect(water.map(item => new Date(item.timestamp).getHours())).toEqual([
      18, 10,
    ]);
    expect(water.every(item => item.repeat === 'daily')).toBe(true);
  });

  test('a scan saved for a future date is reminded the day before', () => {
    const data = {
      ...healthData,
      ultrasoundRecords: [{id: 'scan1', date: '2026-12-20'}],
    };
    expect(ofType(plan(data), T.scan)[0]).toMatchObject({
      id: 'smart-scan_reminder-scan1',
      timestamp: new Date(2026, 11, 19, 9, 0).getTime(),
      deepLink: 'UltrasoundHistory',
    });
  });

  test('weekly summary counts the coming appointments', () => {
    const data = {
      ...healthData,
      appointments: [{id: 'a', date: '2026-12-16', status: 'scheduled'}],
    };
    const summary = ofType(plan(data), T.weeklySummary)[0];
    expect(summary.id).toBe('smart-ai_weekly_summary-w16');
    expect(summary.body).toContain('1 appointment coming up next week.');
    expect(summary.deepLink).toBe('HealthChat');
  });

  test('two weeks past the due date it switches to postpartum check-ins', () => {
    const items = plan(healthData, prefs(), new Date(2027, 5, 20, 12));
    expect(getNotificationStage(healthData, new Date(2027, 5, 20))).toMatchObject(
      {stage: 'postpartum'},
    );
    expect(items.length).toBeGreaterThan(0);
    expect(items.every(item => item.type === T.postpartum)).toBe(true);
  });

  test('plans nothing for pregnancy without dates', () => {
    expect(plan({pregnancyDatingMethod: 'doctor', pregnancyDueDate: ''})).toEqual(
      [],
    );
  });
});
