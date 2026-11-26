import {getWeeklyHealthSummary} from './healthSummaryService';

describe('weekly health summary', () => {
  const today = new Date(2026, 3, 10, 12);

  test('summarizes saved readings without inventing values', () => {
    const summary = getWeeklyHealthSummary(
      {
        weightLogs: [
          {date: '2026-04-10', weightKg: 65},
          {date: '2026-04-06', weightKg: 64.5},
        ],
        bloodPressureLogs: [
          {date: '2026-04-10', systolic: 140, diastolic: 90},
        ],
        bloodSugarLogs: [{date: '2026-04-09', value: 5.3}],
        symptomLogs: [
          {date: '2026-04-10', symptoms: ['Nausea', 'Fatigue']},
          {date: '2026-04-09', symptoms: ['Nausea']},
        ],
        moodLogs: [
          {date: '2026-04-08', mood: 'calm'},
          {date: '2026-04-10', mood: 'calm'},
        ],
        waterEntries: [
          {date: '2026-04-10', amountMl: 500},
          {date: '2026-04-10', amountMl: 250},
        ],
        sleepLogs: [
          {date: '2026-04-09', durationMinutes: 420},
          {date: '2026-04-10', durationMinutes: 480},
        ],
      },
      today,
    );

    expect(summary).toMatchObject({
      weightTrendKg: 0.5,
      bloodPressureReadings: 1,
      bloodPressureReadingsRequiringFollowUp: 1,
      bloodSugarReadings: 1,
      mostFrequentSymptom: {value: 'Nausea', count: 2},
      moodOverview: {value: 'calm', label: 'Calm', count: 2},
      averageWaterMl: 750,
      waterLoggedDays: 1,
      averageSleepMinutes: 450,
      sleepEntries: 2,
      waterTodayMl: 750,
    });
  });

  test('returns empty summary fields when there are no saved entries', () => {
    const summary = getWeeklyHealthSummary({}, today);

    expect(summary.weightTrendKg).toBeNull();
    expect(summary.bloodPressureReadings).toBe(0);
    expect(summary.bloodSugarReadings).toBe(0);
    expect(summary.mostFrequentSymptom).toBeNull();
    expect(summary.moodOverview).toBeNull();
    expect(summary.averageWaterMl).toBeNull();
    expect(summary.averageSleepMinutes).toBeNull();
    expect(summary.waterTodayMl).toBe(0);
  });
});
