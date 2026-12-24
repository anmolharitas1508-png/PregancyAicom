import {
  createProfileStore,
  migrateStoredHealthData,
  normalizeProfileData,
  normalizeUserType,
  updateProfileStore,
} from './profileHealthData';

describe('profile health data', () => {
  test('normalizes the legacy woman category to TTC', () => {
    expect(normalizeUserType('woman')).toBe('ttc');
  });

  test('migrates existing records only into their saved life stage', () => {
    const stored = migrateStoredHealthData(
      JSON.stringify({
        userType: 'teenager',
        periods: [{startDate: '2026-04-01'}],
        cycleLength: 30,
        appointments: [{title: 'Checkup'}],
      }),
    );

    expect(stored.activeUserType).toBe('teenager');
    expect(stored.profiles.teenager.periods).toEqual([
      {startDate: '2026-04-01'},
    ]);
    expect(stored.profiles.teenager.appointments).toEqual([
      {title: 'Checkup'},
    ]);
    expect(stored.profiles.ttc.periods).toEqual([]);
    expect(stored.profiles.ttc.appointments).toEqual([]);
  });

  test('updates one life-stage profile without changing another', () => {
    const profiles = createProfileStore();
    const teenagerData = updateProfileStore(
      profiles,
      'teenager',
      'periods',
      [{startDate: '2026-04-01'}],
    );
    const ttcData = updateProfileStore(
      teenagerData,
      'ttc',
      'periods',
      [{startDate: '2026-05-01'}],
    );

    expect(ttcData.teenager.periods).toEqual([
      {startDate: '2026-04-01'},
    ]);
    expect(ttcData.ttc.periods).toEqual([{startDate: '2026-05-01'}]);
  });

  test('loads saved category profiles independently', () => {
    const stored = migrateStoredHealthData(
      JSON.stringify({
        activeUserType: 'pregnant',
        profiles: {
          pregnant: {
            pregnancyDueDate: '2026-12-01',
            appointments: [{title: 'Scan'}],
          },
          postpartum: {
            postpartumLogs: [{type: 'feeding'}],
          },
        },
      }),
    );

    expect(stored.activeUserType).toBe('pregnant');
    expect(stored.profiles.pregnant.appointments).toEqual([
      {title: 'Scan'},
    ]);
    expect(stored.profiles.postpartum.postpartumLogs).toEqual([
      {type: 'feeding'},
    ]);
    expect(stored.profiles.pregnant.postpartumLogs).toEqual([]);
    expect(stored.profiles.postpartum.appointments).toEqual([]);
  });

  test('preserves valid weight and height and clears invalid measurements', () => {
    const profiles = createProfileStore({
      ttc: {weightKg: 62.5, heightCm: 168},
      pregnant: {weightKg: -1, heightCm: 300},
    });

    expect(profiles.ttc.weightKg).toBe(62.5);
    expect(profiles.ttc.heightCm).toBe(168);
    expect(profiles.pregnant.weightKg).toBeNull();
    expect(profiles.pregnant.heightCm).toBeNull();
  });

  test('preserves pregnancy dating and dashboard journal records', () => {
    const profiles = createProfileStore({
      pregnant: {
        pregnancyDueDate: '2026-12-01',
        pregnancyLmpDate: '2026-03-01',
        pregnancyDatingMethod: 'lmp',
        weightLogs: [{id: '1', weightKg: 64}],
        pregnancyJournalEntries: [{id: 'note-1', text: 'Feeling well'}],
      },
    });

    expect(profiles.pregnant).toMatchObject({
      pregnancyDueDate: '2026-12-01',
      pregnancyLmpDate: '2026-03-01',
      pregnancyDatingMethod: 'lmp',
      weightLogs: [{id: '1', weightKg: 64}],
      pregnancyJournalEntries: [{id: 'note-1', text: 'Feeling well'}],
    });
  });

  test('preserves health tracker records and validates optional targets', () => {
    const trackerProfiles = createProfileStore({
      pregnant: {
        prePregnancyWeightKg: 61.5,
        bloodPressureLogs: [{id: 'bp-1', systolic: 120, diastolic: 80}],
        bloodSugarLogs: [{id: 'glucose-1', value: 5.2, unit: 'mmol/L'}],
        bloodSugarTargets: 'As advised by my clinician',
        symptomLogs: [{id: 'symptom-1', symptoms: ['Nausea']}],
        moodLogs: [{id: 'mood-1', mood: 'calm'}],
        waterEntries: [{id: 'water-1', amountMl: 250}],
        waterGoalMl: 1800,
        sleepLogs: [{id: 'sleep-1', durationMinutes: 420}],
      },
      postpartum: {
        waterGoalMl: 0,
        prePregnancyWeightKg: 999,
      },
    });

    expect(trackerProfiles.pregnant).toMatchObject({
      prePregnancyWeightKg: 61.5,
      bloodPressureLogs: [{id: 'bp-1'}],
      bloodSugarLogs: [{id: 'glucose-1'}],
      bloodSugarTargets: 'As advised by my clinician',
      symptomLogs: [{id: 'symptom-1'}],
      moodLogs: [{id: 'mood-1'}],
      waterEntries: [{id: 'water-1'}],
      waterGoalMl: 1800,
      sleepLogs: [{id: 'sleep-1'}],
    });
    expect(trackerProfiles.postpartum.waterGoalMl).toBeNull();
    expect(trackerProfiles.postpartum.prePregnancyWeightKg).toBeNull();
  });

  test('adds medical record collections without affecting legacy records', () => {
    const profiles = createProfileStore({
      pregnant: {
        appointments: [{id: 'appt-1'}],
        medicines: [{id: 'med-1'}],
        ultrasoundRecords: [{id: 'scan-1'}],
        testReports: [{id: 'report-1'}],
        vaccinationRecords: [{id: 'vaccine-1'}],
        medicalNotes: [{id: 'note-1'}],
      },
    });

    expect(profiles.pregnant).toMatchObject({
      appointments: [{id: 'appt-1'}],
      medicines: [{id: 'med-1'}],
      ultrasoundRecords: [{id: 'scan-1'}],
      testReports: [{id: 'report-1'}],
      vaccinationRecords: [{id: 'vaccine-1'}],
      medicalNotes: [{id: 'note-1'}],
    });
    expect(profiles.ttc.ultrasoundRecords).toEqual([]);
    expect(profiles.ttc.testReports).toEqual([]);
    expect(profiles.ttc.vaccinationRecords).toEqual([]);
    expect(profiles.ttc.medicalNotes).toEqual([]);
  });

  test('preserves a valid period regularity answer', () => {
    const profiles = createProfileStore({
      teenager: {
        periodRegularity: 'irregular',
        cycleFeeling: 'before',
        termsAccepted: true,
        healthDataConsent: false,
      },
      pregnant: {periodRegularity: 'unknown'},
    });

    expect(profiles.teenager.periodRegularity).toBe('irregular');
    expect(profiles.teenager.cycleFeeling).toBe('before');
    expect(profiles.teenager.termsAccepted).toBe(true);
    expect(profiles.teenager.healthDataConsent).toBe(false);
    expect(profiles.pregnant.periodRegularity).toBe('');
  });

  test('reports invalid saved data instead of silently replacing it', () => {
    expect(() => migrateStoredHealthData('{invalid')).toThrow(
      'Saved health data has an invalid format.',
    );
  });
});

describe('date recovery from the questionnaire draft', () => {
  test('fills a missing date of birth and due date from the draft', () => {
    const profile = normalizeProfileData({
      dateOfBirth: '',
      pregnancyDueDate: '',
      pregnancyQuestionnaireDraft: {
        answers: {dateOfBirth: '15/04/1996', dueDate: '2027-06-08'},
        questionIndex: 5,
      },
    });
    expect(profile.dateOfBirth).toBe('1996-04-15');
    expect(profile.pregnancyDueDate).toBe('2027-06-08');
  });

  test('keeps dates that are already saved', () => {
    const profile = normalizeProfileData({
      dateOfBirth: '1990-01-02',
      pregnancyDueDate: '2027-01-01',
      pregnancyQuestionnaireDraft: {
        answers: {dateOfBirth: '1996-04-15', dueDate: '2027-06-08'},
      },
    });
    expect(profile.dateOfBirth).toBe('1990-01-02');
    expect(profile.pregnancyDueDate).toBe('2027-01-01');
  });
});
