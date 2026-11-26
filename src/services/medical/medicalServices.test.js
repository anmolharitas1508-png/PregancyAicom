import {
  getAppointmentCountdown,
  getPastAppointments,
  getUpcomingAppointments,
  validateAppointment,
} from './appointmentService';
import {
  getMedicineStatus,
  isMedicineScheduledOnDate,
  validateMedicineSchedule,
} from './medicineService';
import {filterMedicalNotes, validateMedicalNote} from './medicalNotesService';
import {
  filterTestReports,
  validateTestReport,
} from './testReportService';
import {validateVaccinationRecord} from './vaccinationService';
import {addDays, formatDate} from '../../utils/healthDates';

describe('medical appointment records', () => {
  const now = new Date(2026, 0, 5, 9);
  const futureDate = formatDate(addDays(new Date(), 2));

  it('validates new appointments and categorizes legacy entries without a time', () => {
    expect(
      validateAppointment({
        doctorName: 'Dr. Lee',
        date: futureDate,
        time: '10:30 AM',
        reminderTiming: '1day',
      }),
    ).toEqual({valid: true});
    expect(
      validateAppointment({
        doctorName: 'Dr. Lee',
        date: futureDate,
        time: '',
      }).valid,
    ).toBe(false);

    const records = [
      {id: 'legacy', doctor: 'Clinic', date: '2026-01-06'},
      {id: 'past', doctor: 'Clinic', date: '2026-01-04', time: '10:00'},
    ];
    expect(getUpcomingAppointments(records, now).map(item => item.id)).toEqual([
      'legacy',
    ]);
    expect(getPastAppointments(records, now).map(item => item.id)).toEqual([
      'past',
    ]);
  });

  it('shows a countdown for the next appointment', () => {
    expect(
      getAppointmentCountdown(
        {date: '2026-01-06', time: '09:00'},
        now,
      ),
    ).toBe('In 1 day');
  });
});

describe('medicine schedule records', () => {
  const dailyMedicine = {
    name: 'Prescribed medicine',
    dosage: 'As prescribed',
    frequency: 'daily',
    startDate: '2026-01-01',
    endDate: '2026-01-10',
    time: '08:00 AM',
    daysOfWeek: [],
  };

  it('validates schedules and limits weekday-based schedules to selected days', () => {
    expect(validateMedicineSchedule(dailyMedicine).valid).toBe(true);
    expect(
      validateMedicineSchedule({
        ...dailyMedicine,
        frequency: 'weekly',
        daysOfWeek: [],
      }).valid,
    ).toBe(false);
    expect(
      isMedicineScheduledOnDate(
        {...dailyMedicine, frequency: 'custom', daysOfWeek: [1]},
        '2026-01-05',
      ),
    ).toBe(true);
    expect(
      isMedicineScheduledOnDate(
        {...dailyMedicine, frequency: 'custom', daysOfWeek: [1]},
        '2026-01-06',
      ),
    ).toBe(false);
    expect(
      isMedicineScheduledOnDate(dailyMedicine, '2026-01-11'),
    ).toBe(false);
  });

  it('reads legacy taken and skipped logs', () => {
    expect(getMedicineStatus('a', {takenMedicineIds: ['a']})).toBe('taken');
    expect(getMedicineStatus('b', {skippedMedicineIds: ['b']})).toBe('skipped');
    expect(getMedicineStatus('c', {})).toBe('pending');
  });
});

describe('medical records', () => {
  it('requires an attached supported report and filters by category and query', () => {
    const report = {
      title: 'Blood count',
      category: 'Blood tests',
      date: '2026-01-05',
      file: {uri: 'content://report', name: 'report.pdf'},
    };
    expect(validateTestReport(report).valid).toBe(true);
    expect(
      validateTestReport({...report, file: {uri: 'content://report', name: 'report.gif'}})
        .valid,
    ).toBe(false);
    expect(
      filterTestReports(
        [
          report,
          {...report, id: 'urine', title: 'Urine culture', category: 'Urine tests'},
        ],
        'blood',
        'Blood tests',
      ).map(item => item.title),
    ).toEqual(['Blood count']);
  });

  it('requires entered vaccination dates and filters notes case-insensitively', () => {
    expect(validateVaccinationRecord({name: 'Vaccine'}).valid).toBe(false);
    expect(
      validateVaccinationRecord({
        name: 'Doctor-entered vaccine',
        recommendedDate: '2026-01-10',
      }).valid,
    ).toBe(true);
    expect(
      validateMedicalNote({
        title: 'Care notes',
        content: 'Ask about allergies',
        category: 'Doctor instructions',
        date: '2026-01-05',
      }).valid,
    ).toBe(true);
    expect(
      filterMedicalNotes(
        [
          {
            title: 'Allergy question',
            content: 'Ask the doctor',
            category: 'Questions for next appointment',
            date: '2026-01-05',
          },
          {
            title: 'Routine note',
            content: 'Nothing else',
            category: 'Other',
            date: '2026-01-04',
          },
        ],
        'ALLERGY',
      ),
    ).toHaveLength(1);
  });
});
