import {
  deleteRecord,
  sortRecordsNewestFirst,
  upsertRecord,
} from '../health/recordService';
import {parseDate} from '../../utils/healthDates';

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$|^(?:0?[1-9]|1[0-2]):[0-5]\d\s?(?:AM|PM)$/i;

export const APPOINTMENT_REMINDER_OPTIONS = [
  {id: 'none', label: 'No reminder'},
  {id: '1day', label: '1 day before'},
  {id: '1hour', label: '1 hour before'},
  {id: 'both', label: '1 day + 1 hour before'},
];

export const getAppointmentDateTime = appointment => {
  if (!parseDate(appointment?.date)) {
    return null;
  }
  const [year, month, day] = appointment.date.split('-').map(Number);
  if (!appointment.time) {
    return new Date(year, month - 1, day, 12, 0);
  }
  if (!TIME_PATTERN.test(appointment.time)) {
    return null;
  }
  const time = appointment.time.trim();
  const match = time.match(/^(\d{1,2}):(\d{2})\s?(AM|PM)?$/i);
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (match[3]) {
    hours = (hours % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  }
  return new Date(year, month - 1, day, hours, minutes);
};

export const validateAppointment = (appointment, {allowPast = false} = {}) => {
  if (!appointment.doctorName?.trim()) {
    return {valid: false, error: 'Enter the doctor or provider name.'};
  }
  if (!parseDate(appointment.date)) {
    return {valid: false, error: 'Choose a valid appointment date.'};
  }
  if (!TIME_PATTERN.test(appointment.time || '')) {
    return {valid: false, error: 'Enter a valid appointment time.'};
  }
  if (
    !allowPast &&
    getAppointmentDateTime(appointment)?.getTime() < Date.now()
  ) {
    return {valid: false, error: 'Choose a future appointment date and time.'};
  }
  if (
    !APPOINTMENT_REMINDER_OPTIONS.some(
      option => option.id === (appointment.reminderTiming || 'none'),
    )
  ) {
    return {valid: false, error: 'Choose a valid reminder preference.'};
  }
  return {valid: true};
};

export const saveAppointmentRecord = (records, appointment) =>
  upsertRecord(records, appointment);

export const removeAppointmentRecord = (records, id) =>
  deleteRecord(records, id);

export const getUpcomingAppointments = (records, now = new Date()) =>
  sortRecordsNewestFirst(records)
    .filter(
      appointment =>
        appointment.status !== 'completed' &&
        getAppointmentDateTime(appointment)?.getTime() >= now.getTime(),
    )
    .sort(
      (a, b) =>
        getAppointmentDateTime(a).getTime() -
        getAppointmentDateTime(b).getTime(),
    );

export const getPastAppointments = (records, now = new Date()) =>
  sortRecordsNewestFirst(records).filter(
    appointment =>
      appointment.status === 'completed' ||
      getAppointmentDateTime(appointment)?.getTime() < now.getTime(),
  );

export const getAppointmentCountdown = (appointment, now = new Date()) => {
  const appointmentDate = getAppointmentDateTime(appointment);
  if (!appointmentDate) {
    return '';
  }
  const difference = appointmentDate.getTime() - now.getTime();
  if (difference < 0) {
    return 'Past appointment';
  }
  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);
  if (days > 0) {
    return `In ${days} day${days === 1 ? '' : 's'}${hours ? `, ${hours} hr` : ''}`;
  }
  const minutes = Math.floor((difference % 3600000) / 60000);
  return `In ${hours ? `${hours} hr` : ''}${hours && minutes ? ' ' : ''}${
    minutes ? `${minutes} min` : hours ? '' : 'less than a minute'
  }`;
};
