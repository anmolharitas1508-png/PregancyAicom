import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateWheelField from '../components/DateWheelField';
import BabyIllustration from '../components/baby/BabyIllustration';
import BabyProgressCard from '../components/baby/BabyProgressCard';
import BabySizeCard from '../components/baby/BabySizeCard';
import DevelopmentCard from '../components/baby/DevelopmentCard';
import WeekSelector from '../components/baby/WeekSelector';
import {
  BABY_DEVELOPMENT_SOURCES,
  getBabyDevelopmentForWeek,
} from '../data/babyDevelopmentData';
import {useHealthData} from '../state/HealthDataContext';
import {colors} from '../theme/colors';
import {
  formatDate,
  formatDisplayDate,
  formatUtcDate,
  parseDate,
  toStorageDate,
} from '../utils/healthDates';
import {
  calculatePregnancyProgress,
  getPregnancyDueDate,
} from '../utils/pregnancyCalculator';
import {styles} from '../components/baby/babyStyles';

const datingOptions = [
  {value: 'lmp', label: 'Last menstrual period'},
  {value: 'doctor', label: 'Doctor-confirmed due date'},
  {value: 'ultrasound', label: 'Ultrasound-confirmed due date'},
];

const developmentSections = [
  {
    key: 'growth',
    title: 'Growth and changes',
    note: 'The cited clinical guide does not list a separate growth milestone for this week.',
  },
  {
    key: 'brain',
    title: 'Brain development',
    note: 'No distinct brain milestone is listed for this week in the cited guide.',
  },
  {
    key: 'heart',
    title: 'Heart development',
    note: 'No distinct heart milestone is listed for this week in the cited guide.',
  },
  {
    key: 'organs',
    title: 'Organs and body systems',
    note: 'No distinct organ milestone is listed for this week in the cited guide.',
  },
  {
    key: 'movement',
    title: 'Movement milestones',
    note: 'No distinct movement milestone is listed for this week in the cited guide.',
  },
];

const BabyDevelopmentScreen = ({navigation}) => {
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const progress = calculatePregnancyProgress(healthData);
  const currentWeek = progress ? Math.min(42, progress.week) : 1;
  const hasProgress = progress !== null;
  const pregnancyWeek = progress?.week ?? null;
  const pregnancyDay = progress?.day ?? null;
  const [selectedWeek, setSelectedWeek] = useState(currentWeek);
  const [selectedMethod, setSelectedMethod] = useState(
    healthData.pregnancyDatingMethod || 'doctor',
  );
  const [dateText, setDateText] = useState(() => {
    const savedDate =
      healthData.pregnancyDatingMethod === 'lmp'
        ? healthData.pregnancyLmpDate
        : healthData.pregnancyDueDate;
    return formatDisplayDate(parseDate(savedDate));
  });
  const [showDatingForm, setShowDatingForm] = useState(!progress);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (hasProgress) {
      setSelectedWeek(currentWeek);
    }
  }, [currentWeek, hasProgress]);

  useEffect(() => {
    if (hydrated && hasProgress) {
      setShowDatingForm(false);
    }
  }, [hydrated, hasProgress, pregnancyWeek, pregnancyDay]);

  useEffect(() => {
    const method = healthData.pregnancyDatingMethod || 'doctor';
    const savedDate =
      method === 'lmp'
        ? healthData.pregnancyLmpDate
        : healthData.pregnancyDueDate;
    setSelectedMethod(method);
    setDateText(formatDisplayDate(parseDate(savedDate)));
  }, [
    healthData.pregnancyDatingMethod,
    healthData.pregnancyDueDate,
    healthData.pregnancyLmpDate,
  ]);

  const development = getBabyDevelopmentForWeek(selectedWeek);

  const changeDatingMethod = method => {
    setSelectedMethod(method);
    const savedDate =
      method === 'lmp'
        ? healthData.pregnancyLmpDate
        : healthData.pregnancyDueDate;
    setDateText(formatDisplayDate(parseDate(savedDate)));
  };

  const savePregnancyDates = () => {
    const selectedDateIso = toStorageDate(dateText);
    if (!selectedDateIso) {
      Alert.alert('Choose a valid date', 'Select a date from the calendar.');
      return;
    }

    const candidate = {
      ...healthData,
      pregnancyDatingMethod: selectedMethod,
      pregnancyLmpDate: selectedMethod === 'lmp' ? selectedDateIso : '',
      pregnancyDueDate:
        selectedMethod === 'lmp' ? '' : selectedDateIso,
    };
    const dueDate = getPregnancyDueDate(candidate);
    if (dueDate) {
      candidate.pregnancyDueDate = formatUtcDate(dueDate);
    }

    if (!calculatePregnancyProgress(candidate)) {
      Alert.alert(
        'Check the pregnancy date',
        selectedMethod === 'lmp'
          ? 'Choose a last menstrual period date that gives a valid current pregnancy estimate.'
          : 'Choose a due date that gives a valid current pregnancy estimate.',
      );
      return;
    }

    setSaving(true);
    updateHealthData('pregnancyDatingMethod', selectedMethod);
    updateHealthData(
      'pregnancyLmpDate',
      selectedMethod === 'lmp' ? selectedDateIso : '',
    );
    updateHealthData('pregnancyDueDate', candidate.pregnancyDueDate);
    setShowDatingForm(false);
    setSaving(false);
  };

  const openSource = async url => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        throw new Error('This device cannot open the source link.');
      }
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert(
        'Could not open source',
        error instanceof Error ? error.message : 'Please try again later.',
      );
    }
  };

  if (!hydrated) {
    return (
      <View style={[styles.screen, {alignItems: 'center', justifyContent: 'center'}]}>
        <ActivityIndicator color={colors.pink} />
        <Text style={styles.bodyText}>Loading saved pregnancy information…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Baby development</Text>
        <Text style={styles.headerSubtitle}>
          Explore growth and pregnancy changes week by week.
        </Text>
      </View>

      <BabyIllustration trimester={development.trimester} />
      <BabyProgressCard
        progress={progress}
        selectedWeek={selectedWeek}
        onCareTools={() => navigation.navigate('Pregnancy')}
      />

      <WeekSelector
        week={selectedWeek}
        onPrevious={() => setSelectedWeek(week => Math.max(1, week - 1))}
        onNext={() => setSelectedWeek(week => Math.min(42, week + 1))}
      />

      <BabySizeCard development={development} />

      <Text style={styles.sectionHeading}>
        Week {development.week} development
      </Text>
      {developmentSections.map(section => (
        <DevelopmentCard
          key={section.key}
          title={section.title}
          detail={development[section.key]}
          noteIfMissing={section.note}
        />
      ))}
      <DevelopmentCard
        title="What you may notice"
        detail={development.motherMayNotice}
      />

      <View style={styles.contentCard}>
        <Text style={styles.cardTitle}>Pregnancy care tools</Text>
        <Text style={styles.bodyText}>
          Keep prenatal care tasks, movement logs, contraction timing, and your
          hospital bag checklist together.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate('Pregnancy')}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Open care tools</Text>
        </TouchableOpacity>
      </View>

      {showDatingForm ? (
        <View style={styles.datingCard}>
          <Text style={styles.cardTitle}>Pregnancy dating</Text>
          <Text style={styles.bodyText}>
            Choose the date source used by your care team. A last menstrual
            period estimates a 280-day pregnancy; a doctor or ultrasound option
            uses the due date provided to you.
          </Text>
          <View style={styles.methodChoices}>
            {datingOptions.map(option => {
              const isSelected = selectedMethod === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{selected: isSelected}}
                  onPress={() => changeDatingMethod(option.value)}
                  style={[
                    styles.methodChoice,
                    isSelected && styles.selectedMethodChoice,
                  ]}>
                  <Text
                    style={[
                      styles.methodChoiceText,
                      isSelected && styles.selectedMethodChoiceText,
                    ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <DateWheelField
            variant={selectedMethod === 'lmp' ? 'past_recent' : 'future'}
            accessibilityLabel={
              selectedMethod === 'lmp'
                ? 'Last menstrual period date'
                : 'Confirmed estimated due date'
            }
            maxDate={selectedMethod === 'lmp' ? formatDate(new Date()) : null}
            onChangeText={setDateText}
            value={dateText}
          />
          <TouchableOpacity
            accessibilityRole="button"
            disabled={saving || !dateText}
            onPress={savePregnancyDates}
            style={[
              styles.saveButton,
              (saving || !dateText) && styles.saveButtonDisabled,
            ]}>
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving…' : 'Save pregnancy dates'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setShowDatingForm(true)}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Update pregnancy dates</Text>
        </TouchableOpacity>
      )}

    </ScrollView>
  );
};

export default BabyDevelopmentScreen;
