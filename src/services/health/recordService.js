import {formatDate} from '../../utils/healthDates';

export const createRecordId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const upsertRecord = (records, record) => {
  const savedRecords = Array.isArray(records) ? records : [];
  const index = savedRecords.findIndex(item => item.id === record.id);

  if (index === -1) {
    return [record, ...savedRecords];
  }

  return savedRecords.map((item, itemIndex) =>
    itemIndex === index ? record : item,
  );
};

export const deleteRecord = (records, id) =>
  (Array.isArray(records) ? records : []).filter(record => record.id !== id);

export const sortRecordsNewestFirst = records =>
  [...(Array.isArray(records) ? records : [])].sort((a, b) => {
    const dateOrder = (b.date || '').localeCompare(a.date || '');
    if (dateOrder) {
      return dateOrder;
    }
    const timeOrder = (b.time || '').localeCompare(a.time || '');
    if (timeOrder) {
      return timeOrder;
    }
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });

export const getRecordsForLastDays = (
  records,
  days,
  today = new Date(),
) => {
  if (!Number.isInteger(days) || days < 1) {
    return [];
  }
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const cutoffUtc = new Date(todayUtc);
  cutoffUtc.setUTCDate(cutoffUtc.getUTCDate() - days + 1);
  const cutoff = formatDate(
    new Date(
      cutoffUtc.getUTCFullYear(),
      cutoffUtc.getUTCMonth(),
      cutoffUtc.getUTCDate(),
    ),
  );
  const endDate = formatDate(today);

  return sortRecordsNewestFirst(records).filter(
    record =>
      typeof record.date === 'string' &&
      record.date >= cutoff &&
      record.date <= endDate,
  );
};

export const isValidTime = value =>
  typeof value === 'string' &&
  /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export const getTimeMinutes = value => {
  if (!isValidTime(value)) {
    return null;
  }
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
};
