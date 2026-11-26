import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthSummaryCard from '../../components/health/HealthSummaryCard';
import HealthTrackerCard from '../../components/health/HealthTrackerCard';
import {healthStyles as styles} from '../../components/health/healthStyles';
import {useHealthData} from '../../state/HealthDataContext';
import {formatDate, formatDisplayDate, parseDate} from '../../utils/healthDates';
import {classifyBloodPressure} from '../../services/health/bloodPressureService';
import {PREGNANCY_MOODS} from '../../services/health/moodService';
import {sortRecordsNewestFirst} from '../../services/health/recordService';
import {formatSleepDuration} from '../../services/health/sleepService';
import {getWaterTotal} from '../../services/health/waterService';
import {getWeeklyHealthSummary} from '../../services/health/healthSummaryService';

const trackerCards = [
  {key: 'weight', title: 'Weight', icon: 'heartPulse', route: 'WeightTracker'},
  {
    key: 'bloodPressure',
    title: 'Blood pressure',
    icon: 'heartPulse',
    route: 'BloodPressure',
  },
  {key: 'bloodSugar', title: 'Blood sugar', icon: 'activity', route: 'BloodSugar'},
  {key: 'symptoms', title: 'Symptoms', icon: 'notes', route: 'Symptoms'},
  {key: 'mood', title: 'Mood', icon: 'moodHappy', route: 'Mood'},
  {key: 'water', title: 'Water intake', icon: 'droplets', route: 'WaterIntake'},
  {key: 'sleep', title: 'Sleep', icon: 'moon', route: 'SleepTracker'},
];

const getLatestDate = entry =>
  entry?.date ? `Last entry · ${formatDisplayDate(parseDate(entry.date))}` : 'No entries yet';

const getCardData = (key, healthData, today) => {
  const records = sortRecordsNewestFirst(healthData[`${key}Logs`]);
  if (key === 'weight') {
    const latest = records[0];
    const value = latest
      ? `${latest.weightKg} kg`
      : Number.isFinite(healthData.weightKg)
      ? `${healthData.weightKg} kg · profile`
      : 'No reading yet';
    return {value, updatedAt: getLatestDate(latest)};
  }
  if (key === 'bloodPressure') {
    const latest = records[0];
    const status = latest && classifyBloodPressure(latest);
    return {
      value: latest
        ? `${latest.systolic}/${latest.diastolic} mmHg`
        : 'No reading yet',
      updatedAt: getLatestDate(latest),
      status:
        status === 'urgent'
          ? 'Urgent assessment advised'
          : status === 'prompt'
          ? 'Contact care provider promptly'
          : null,
    };
  }
  if (key === 'bloodSugar') {
    const latest = records[0];
    return {
      value: latest
        ? `${latest.value} ${latest.unit} · ${latest.readingType}`
        : 'No reading yet',
      updatedAt: getLatestDate(latest),
    };
  }
  if (key === 'symptoms') {
    const latest = sortRecordsNewestFirst(healthData.symptomLogs)[0];
    return {
      value: latest ? latest.symptoms.join(', ') : 'No symptoms logged',
      updatedAt: getLatestDate(latest),
    };
  }
  if (key === 'mood') {
    const latest = sortRecordsNewestFirst(healthData.moodLogs)[0];
    const mood = PREGNANCY_MOODS.find(option => option.id === latest?.mood);
    return {
      value: latest ? `${mood?.emoji || ''} ${mood?.label || latest.mood}` : 'No mood check-in',
      updatedAt: getLatestDate(latest),
    };
  }
  if (key === 'water') {
    const total = getWaterTotal(healthData.waterEntries, formatDate(today));
    return {
      value: healthData.waterGoalMl
        ? `${total} / ${healthData.waterGoalMl} ml today`
        : `${total} ml today`,
      updatedAt: getLatestDate(
        sortRecordsNewestFirst(healthData.waterEntries)[0],
      ),
    };
  }
  const latest = sortRecordsNewestFirst(healthData.sleepLogs)[0];
  return {
    value: latest
      ? formatSleepDuration(latest.durationMinutes)
      : 'No sleep logged',
    updatedAt: getLatestDate(latest),
  };
};

const HealthDashboardScreen = ({navigation}) => {
  const {healthData, hydrated} = useHealthData();
  const [today, setToday] = useState(new Date());
  const summary = getWeeklyHealthSummary(healthData, today);

  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  if (!hydrated) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#D85A7F" />
        <Text style={styles.infoText}>Loading your health records…</Text>
      </View>
    );
  }

  const summaryItems = [
    {
      title: 'Weight trend',
      value:
        summary.weightTrendKg == null
          ? 'Not enough entries'
          : `${summary.weightTrendKg >= 0 ? '+' : ''}${summary.weightTrendKg} kg · 7 days`,
    },
    {
      title: 'Blood pressure',
      value: `${summary.bloodPressureReadings} readings · ${summary.bloodPressureReadingsRequiringFollowUp} flagged for follow-up`,
    },
    {
      title: 'Blood sugar',
      value: `${summary.bloodSugarReadings} readings · no universal target applied`,
    },
    {
      title: 'Symptoms',
      value: summary.mostFrequentSymptom
        ? `${summary.mostFrequentSymptom.value} · ${summary.mostFrequentSymptom.count} logs`
        : 'No symptom logs this week',
    },
    {
      title: 'Mood',
      value: summary.moodOverview
        ? `${summary.moodOverview.label} · ${summary.moodOverview.count} check-ins`
        : 'No mood check-ins this week',
    },
    {
      title: 'Water intake',
      value:
        summary.averageWaterMl == null
          ? 'No ml entries this week'
          : `${summary.averageWaterMl} ml per logged day`,
    },
    {
      title: 'Sleep',
      value:
        summary.averageSleepMinutes == null
          ? 'No sleep entries this week'
          : `${formatSleepDuration(summary.averageSleepMinutes)} average`,
    },
  ];

  return (
    <View>
      <Text style={styles.title}>Mother’s health dashboard</Text>
      <Text style={styles.subtitle}>
        Your tracker records are saved to this pregnancy profile on this device.
      </Text>
      <View style={[styles.row, {flexWrap: 'wrap'}]}>
        {trackerCards.map(card => {
          const content = getCardData(card.key, healthData, today);
          return (
            <HealthTrackerCard
              key={card.key}
              title={card.title}
              value={content.value}
              updatedAt={content.updatedAt}
              status={content.status}
              icon={card.icon}
              onPress={() => navigation.navigate(card.route)}
            />
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Weekly health summary</Text>
      <View style={[styles.row, {flexWrap: 'wrap'}]}>
        {summaryItems.map(item => (
          <HealthSummaryCard
            key={item.title}
            title={item.title}
            value={item.value}
          />
        ))}
      </View>

      <HealthEmptyState
        title="Your records stay yours"
        message="Tracker entries are stored with your pregnancy profile on this device. These summaries help organize entries and do not diagnose or replace care from your maternity team."
      />
    </View>
  );
};

export default HealthDashboardScreen;
