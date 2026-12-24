import {useMemo} from 'react';
import {getBabyDevelopmentForWeek} from '../data/babyDevelopmentData';
import {getRotatingPregnancyTip} from '../data/pregnancyTips';
import {useHealthData} from '../state/HealthDataContext';
import {daysBetween, getTrimesterProgress} from '../utils/healthDates';
import {
  calculatePregnancyProgress,
  getPregnancyDueDate,
} from '../utils/pregnancyCalculator';

export const getPregnancyDashboardData = (
  healthData,
  today = new Date(),
) => {
  const progress = calculatePregnancyProgress(healthData, today);
  const dueDate = getPregnancyDueDate(healthData);

  if (!progress || !dueDate) {
    return {
      progress: null,
      dueDate: null,
      daysUntilDue: null,
      progressPercent: null,
      trimesterProgress: null,
      babyDevelopment: null,
      dailyTip: getRotatingPregnancyTip(null, today),
    };
  }

  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const daysUntilDue = daysBetween(todayUtc, dueDate);
  const elapsedDays = (progress.week - 1) * 7 + progress.day;

  return {
    progress,
    dueDate,
    daysUntilDue,
    progressPercent: Math.min(
      100,
      Math.max(0, Math.round((elapsedDays / 280) * 100)),
    ),
    trimesterProgress: getTrimesterProgress(progress.week, progress.day),
    babyDevelopment: getBabyDevelopmentForWeek(progress.week),
    dailyTip: getRotatingPregnancyTip(progress.week, today),
  };
};

export const usePregnancyData = (today = new Date()) => {
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const todayTimestamp = today.getTime();
  const pregnancyData = useMemo(
    () => getPregnancyDashboardData(healthData, new Date(todayTimestamp)),
    [healthData, todayTimestamp],
  );

  return {
    ...pregnancyData,
    healthData,
    updateHealthData,
    hydrated,
  };
};
