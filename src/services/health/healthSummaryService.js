import {classifyBloodPressure} from './bloodPressureService';
import {PREGNANCY_MOODS} from './moodService';
import {
  getRecordsForLastDays,
  sortRecordsNewestFirst,
} from './recordService';
import {getWaterTotal} from './waterService';
import {formatDate} from '../../utils/healthDates';

const getMostFrequent = (values = []) => {
  const counts = values.reduce((result, value) => {
    if (value) {
      result[value] = (result[value] || 0) + 1;
    }
    return result;
  }, {});
  const [value, count] =
    Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
  return value ? {value, count} : null;
};

export const getWeeklyHealthSummary = (healthData, today = new Date()) => {
  const weights = getRecordsForLastDays(healthData.weightLogs, 7, today);
  const bloodPressure = getRecordsForLastDays(
    healthData.bloodPressureLogs,
    7,
    today,
  );
  const bloodSugar = getRecordsForLastDays(
    healthData.bloodSugarLogs,
    7,
    today,
  );
  const symptoms = getRecordsForLastDays(healthData.symptomLogs, 7, today);
  const moods = getRecordsForLastDays(healthData.moodLogs, 7, today);
  const water = getRecordsForLastDays(healthData.waterEntries, 7, today);
  const sleep = getRecordsForLastDays(healthData.sleepLogs, 7, today);
  const chronologicalWeights = sortRecordsNewestFirst(weights).reverse();
  const dailyWater = water.reduce((result, entry) => {
    result[entry.date] = (result[entry.date] || 0) + entry.amountMl;
    return result;
  }, {});
  const waterDays = Object.values(dailyWater);
  const moodTop = getMostFrequent(moods.map(entry => entry.mood));
  const symptomTop = getMostFrequent(
    symptoms.flatMap(entry => entry.symptoms || []),
  );
  const elevatedReadings = bloodPressure.filter(
    reading => classifyBloodPressure(reading) !== null,
  ).length;

  return {
    weightTrendKg:
      chronologicalWeights.length > 1
        ? Math.round(
            (chronologicalWeights[chronologicalWeights.length - 1].weightKg -
              chronologicalWeights[0].weightKg) *
              10,
          ) / 10
        : null,
    bloodPressureReadings: bloodPressure.length,
    bloodPressureReadingsRequiringFollowUp: elevatedReadings,
    bloodSugarReadings: bloodSugar.length,
    mostFrequentSymptom: symptomTop,
    moodOverview: moodTop
      ? {
          ...moodTop,
          label:
            PREGNANCY_MOODS.find(option => option.id === moodTop.value)
              ?.label || moodTop.value,
        }
      : null,
    averageWaterMl:
      waterDays.length > 0
        ? Math.round(
            waterDays.reduce((total, amount) => total + amount, 0) /
              waterDays.length,
          )
        : null,
    waterLoggedDays: waterDays.length,
    averageSleepMinutes:
      sleep.length > 0
        ? Math.round(
            sleep.reduce(
              (total, entry) => total + (entry.durationMinutes || 0),
              0,
            ) / sleep.length,
          )
        : null,
    sleepEntries: sleep.length,
    waterTodayMl: getWaterTotal(healthData.waterEntries, formatDate(today)),
  };
};
