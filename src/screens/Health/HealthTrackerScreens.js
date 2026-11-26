import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Plus} from 'lucide-react-native';
import HealthBottomSheet from '../../components/health/HealthBottomSheet';
import HealthDateTimeFields from '../../components/health/HealthDateTimeFields';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthEntryCard from '../../components/health/HealthEntryCard';
import HealthInput from '../../components/health/HealthInput';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import HealthTrendChart from '../../components/health/HealthTrendChart';
import {useHealthData} from '../../state/HealthDataContext';
import {
  addDays,
  formatDate,
  formatDisplayDate,
  formatUtcDate,
  parseDate,
  toStorageDate,
} from '../../utils/healthDates';
import {
  classifyBloodPressure,
  getBloodPressureMessage,
  removeBloodPressureRecord,
  saveBloodPressureRecord,
  validateBloodPressureRecord,
} from '../../services/health/bloodPressureService';
import {
  BLOOD_SUGAR_READING_TYPES,
  BLOOD_SUGAR_UNITS,
  removeBloodSugarRecord,
  saveBloodSugarRecord,
  validateBloodSugarRecord,
} from '../../services/health/bloodSugarService';
import {
  PREGNANCY_MOODS,
  containsImmediateSelfHarmConcern,
  removeMoodRecord,
  saveMoodRecord,
  validateMoodRecord,
} from '../../services/health/moodService';
import {
  createRecordId,
  getRecordsForLastDays,
  isValidTime,
  sortRecordsNewestFirst,
} from '../../services/health/recordService';
import {
  PREGNANCY_SYMPTOMS,
  getUrgentSymptoms,
  removeSymptomRecord,
  saveSymptomRecord,
  shouldEscalateSevereHeadache,
  validateSymptomRecord,
} from '../../services/health/symptomsService';
import {
  getWeightGainKg,
  removeWeightRecord,
  saveWeightRecord,
  validateWeightKg,
} from '../../services/health/weightService';
import {
  getWaterTotal,
  removeWaterRecord,
  saveWaterRecord,
  validateWaterAmount,
  validateWaterGoal,
} from '../../services/health/waterService';
import {
  formatSleepDuration,
  removeSleepRecord,
  saveSleepRecord,
  SLEEP_QUALITIES,
  validateSleepRecord,
} from '../../services/health/sleepService';
import {healthStyles as styles} from '../../components/health/healthStyles';

const todayDisplayDate = () =>
  formatDisplayDate(parseDate(formatDate(new Date())));
const currentTime = () =>
  `${`${new Date().getHours()}`.padStart(2, '0')}:${`${new Date().getMinutes()}`.padStart(2, '0')}`;
const dateTimeLabel = record =>
  `${formatDisplayDate(parseDate(record.date))}${record.time ? ` · ${record.time}` : ''}`;

const useTrackerRecords = key => {
  const context = useHealthData();
  return {
    ...context,
    records: sortRecordsNewestFirst(context.healthData[key]),
  };
};

const Section = ({title, children}) => (
  <View style={styles.card}>
    {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
    {children}
  </View>
);

const PrimaryButton = ({title, onPress}) => (
  <TouchableOpacity
    accessibilityRole="button"
    onPress={onPress}
    style={styles.button}>
    <Text style={styles.buttonText}>{title}</Text>
  </TouchableOpacity>
);

const ChoiceChips = ({options, selected, onSelect, getLabel}) => (
  <View style={styles.chipWrap}>
    {options.map(option => {
      const isSelected = selected === option;
      return (
        <TouchableOpacity
          key={option}
          accessibilityRole="button"
          accessibilityState={{selected: isSelected}}
          onPress={() => onSelect(option)}
          style={[styles.chip, isSelected && styles.selectedChip]}>
          <Text
            style={[
              styles.chipText,
              isSelected && styles.selectedChipText,
            ]}>
            {getLabel ? getLabel(option) : option}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

const WarningBox = ({title, children, urgent = false}) => (
  <View style={[styles.warningCard, urgent && styles.urgentCard]}>
    <Text style={[styles.warningTitle, urgent && styles.urgentTitle]}>
      {title}
    </Text>
    <Text style={[styles.warningText, urgent && styles.urgentText]}>
      {children}
    </Text>
  </View>
);

const EmptyHistory = ({message}) => (
  <HealthEmptyState title="No entries yet" message={message} />
);

const confirmDelete = (onConfirm, title = 'Delete this entry?') =>
  Alert.alert(title, 'This cannot be undone.', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Delete', style: 'destructive', onPress: onConfirm},
  ]);

const WeightTrackerScreen = ({navigation}) => {
  const {healthData, updateHealthData, hydrated, records} =
    useTrackerRecords('weightLogs');
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(todayDisplayDate);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [entrySheetVisible, setEntrySheetVisible] = useState(false);
  const [baseline, setBaseline] = useState(
    healthData.prePregnancyWeightKg == null
      ? ''
      : String(healthData.prePregnancyWeightKg),
  );
  const currentWeight = records[0]?.weightKg ?? healthData.weightKg;
  const weightGain = getWeightGainKg(
    healthData.prePregnancyWeightKg,
    currentWeight,
  );
  const weeklyRecords = getRecordsForLastDays(records, 7);
  const monthlyRecords = getRecordsForLastDays(records, 30);

  useEffect(() => {
    setBaseline(
      healthData.prePregnancyWeightKg == null
        ? ''
        : String(healthData.prePregnancyWeightKg),
    );
  }, [healthData.prePregnancyWeightKg]);

  const resetForm = () => {
    setWeight('');
    setDate(todayDisplayDate());
    setNotes('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setWeight(String(record.weightKg));
    setDate(formatDisplayDate(parseDate(record.date)));
    setNotes(record.notes || '');
    setEntrySheetVisible(true);
  };

  const openAddSheet = () => {
    resetForm();
    setEntrySheetVisible(true);
  };

  const closeEntrySheet = () => setEntrySheetVisible(false);

  const saveBaseline = () => {
    const result = validateWeightKg(baseline);
    if (!result.valid) {
      Alert.alert('Check the weight', 'Enter a pre-pregnancy weight in kg.');
      return;
    }
    updateHealthData('prePregnancyWeightKg', result.value);
  };

  const saveEntry = () => {
    const result = validateWeightKg(weight);
    const dateIso = toStorageDate(date);
    if (!result.valid || !dateIso) {
      Alert.alert('Check the entry', 'Enter a valid weight in kg and date.');
      return;
    }
    const duplicate = records.some(
      record =>
        record.id !== editingId &&
        record.date === dateIso &&
        record.weightKg === result.value,
    );
    if (duplicate) {
      Alert.alert(
        'Entry already recorded',
        'An identical weight is already saved for this date.',
      );
      return;
    }
    const record = {
      id: editingId || createRecordId(),
      weightKg: result.value,
      date: dateIso,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('weightLogs', current =>
      saveWeightRecord(current, record),
    );
    updateHealthData('weightKg', result.value);
    resetForm();
    setEntrySheetVisible(false);
  };

  const deleteEntry = id => {
    confirmDelete(() => {
      const remaining = removeWeightRecord(records, id);
      updateHealthData('weightLogs', remaining);
      updateHealthData('weightKg', remaining[0]?.weightKg ?? null);
      if (editingId === id) {
        resetForm();
      }
    });
  };

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Weight tracker"
        subtitle="Loading saved entries…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  const chartPoints = list =>
    list
      .slice()
      .reverse()
      .map(record => ({
        label: record.date.slice(5),
        value: record.weightKg,
        displayValue: `${record.weightKg}`,
      }));

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Weight tracker"
      subtitle="Record your weight and review changes over time."
      headerRight={
        <TouchableOpacity
          accessibilityLabel="Add weight"
          accessibilityRole="button"
          activeOpacity={0.85}
          onPress={openAddSheet}
          style={styles.headerActionButton}>
          <Plus color="#FFFFFF" size={18} strokeWidth={2.6} />
          <Text style={styles.headerActionText}>Add Weight</Text>
        </TouchableOpacity>
      }>
      <Section title="Current weight">
        <Text style={styles.summaryValue}>
          {Number.isFinite(currentWeight) ? `${currentWeight} kg` : 'Not recorded'}
        </Text>
        <Text style={styles.infoText}>
          {records[1]
            ? `Previous entry: ${records[1].weightKg} kg`
            : 'A previous weight will appear after another entry.'}
        </Text>
        <Text style={styles.infoText}>
          {weightGain == null
            ? 'Add your pre-pregnancy weight to calculate change from that baseline.'
            : `Change from your saved pre-pregnancy weight: ${weightGain >= 0 ? '+' : ''}${weightGain} kg`}
        </Text>
      </Section>

      <Section title="Pre-pregnancy baseline (optional)">
        <HealthInput
          label="Weight in kg"
          keyboardType="decimal-pad"
          onChangeText={setBaseline}
          placeholder="For example, 62.5"
          value={baseline}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveBaseline}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Save baseline</Text>
        </TouchableOpacity>
      </Section>

      <HealthBottomSheet
        visible={entrySheetVisible}
        onClose={closeEntrySheet}
        title={editingId ? 'Edit weight entry' : 'Add weight entry'}
        subtitle="Your entry updates your current weight and history.">
        <View style={styles.card}>
          <HealthInput
            label="Current weight (kg)"
            keyboardType="decimal-pad"
            onChangeText={setWeight}
            placeholder="Enter weight in kg"
            value={weight}
          />
          <HealthDateTimeFields
            date={date}
            setDate={setDate}
            includeTime={false}
          />
          <HealthInput
            label="Notes (optional)"
            onChangeText={setNotes}
            placeholder="Add a note"
            value={notes}
          />
        </View>
        <PrimaryButton
          title={editingId ? 'Update entry' : 'Save weight'}
          onPress={saveEntry}
        />
      </HealthBottomSheet>

      <Text style={styles.sectionTitle}>Weekly trend</Text>
      <HealthTrendChart
        title="Weight entries · last 7 days (kg)"
        points={chartPoints(weeklyRecords)}
        suffix=" kg"
      />
      <Text style={styles.sectionTitle}>Monthly trend</Text>
      <HealthTrendChart
        title="Weight entries · last 30 days (kg)"
        points={chartPoints(monthlyRecords)}
        suffix=" kg"
      />

      <Text style={styles.sectionTitle}>Weight history</Text>
      {records.length ? (
        records.map(record => (
          <HealthEntryCard
            key={record.id}
            title={`${record.weightKg} kg`}
            details={record.notes}
            dateLabel={formatDisplayDate(parseDate(record.date))}
            onEdit={() => editRecord(record)}
            onDelete={() => deleteEntry(record.id)}
          />
        ))
      ) : (
        <EmptyHistory message="Your saved weight measurements will appear here." />
      )}
      <Section>
        <Text style={styles.infoText}>
          Healthy weight change during pregnancy varies with pre-pregnancy BMI
          and individual health. This tracker does not set a target or assess
          whether weight change is appropriate; follow your clinician’s advice.
        </Text>
      </Section>
    </HealthTrackerLayout>
  );
};

const BloodPressureScreen = ({navigation}) => {
  const {updateHealthData, hydrated, records} =
    useTrackerRecords('bloodPressureLogs');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [pulse, setPulse] = useState('');
  const [date, setDate] = useState(todayDisplayDate);
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);

  const resetForm = () => {
    setSystolic('');
    setDiastolic('');
    setPulse('');
    setDate(todayDisplayDate());
    setTime(currentTime());
    setNotes('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setSystolic(String(record.systolic));
    setDiastolic(String(record.diastolic));
    setPulse(record.pulse == null ? '' : String(record.pulse));
    setDate(formatDisplayDate(parseDate(record.date)));
    setTime(record.time || '');
    setNotes(record.notes || '');
  };

  const saveEntry = () => {
    const validation = validateBloodPressureRecord({
      systolic,
      diastolic,
      pulse,
    });
    const dateIso = toStorageDate(date);
    if (!validation.valid || !dateIso || !isValidTime(time)) {
      Alert.alert(
        'Check the reading',
        validation.error || 'Enter a valid date and time in HH:MM format.',
      );
      return;
    }
    if (
      records.some(
        record =>
          record.id !== editingId &&
          record.date === dateIso &&
          record.time === time &&
          record.systolic === validation.value.systolic &&
          record.diastolic === validation.value.diastolic,
      )
    ) {
      Alert.alert(
        'Reading already recorded',
        'This blood pressure reading is already saved for that date and time.',
      );
      return;
    }

    const record = {
      id: editingId || createRecordId(),
      ...validation.value,
      date: dateIso,
      time,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('bloodPressureLogs', current =>
      saveBloodPressureRecord(current, record),
    );
    const classification = classifyBloodPressure(record);
    const message = getBloodPressureMessage(classification);
    resetForm();
    if (message) {
      Alert.alert(
        classification === 'urgent' ? 'Urgent medical assessment' : 'Contact your care provider',
        message,
      );
    }
  };

  const deleteEntry = id =>
    confirmDelete(() =>
      updateHealthData('bloodPressureLogs', current =>
        removeBloodPressureRecord(current, id),
      ),
    );

  const points = getRecordsForLastDays(records, 30)
    .slice()
    .reverse()
    .map(record => ({
      label: record.date.slice(5),
      value: record.systolic,
      displayValue: `${record.systolic}`,
    }));

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Blood pressure"
        subtitle="Loading saved readings…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Blood pressure log"
      subtitle="Record readings to discuss with your maternity care provider.">
      <WarningBox title="When to seek care">
        A reading at or above 140/90 mmHg: contact your maternity care provider
        promptly. At or above 160/110 mmHg: seek immediate medical assessment.
        Severe headache, vision changes, upper abdominal pain, chest pain,
        breathing difficulty, or other serious symptoms need urgent care
        regardless of the reading. This log does not diagnose a condition.
      </WarningBox>

      <Section title={editingId ? 'Edit reading' : 'Add a reading'}>
        <View style={styles.row}>
          <View style={styles.column}>
            <HealthInput
              label="Systolic (mmHg)"
              keyboardType="number-pad"
              onChangeText={setSystolic}
              placeholder="Top number"
              value={systolic}
            />
          </View>
          <View style={[styles.column, styles.lastColumn]}>
            <HealthInput
              label="Diastolic (mmHg)"
              keyboardType="number-pad"
              onChangeText={setDiastolic}
              placeholder="Bottom number"
              value={diastolic}
            />
          </View>
        </View>
        <HealthInput
          label="Pulse rate (optional)"
          keyboardType="number-pad"
          onChangeText={setPulse}
          placeholder="Beats per minute"
          value={pulse}
        />
        <HealthDateTimeFields
          date={date}
          setDate={setDate}
          time={time}
          setTime={setTime}
        />
        <HealthInput
          label="Notes (optional)"
          multiline
          onChangeText={setNotes}
          placeholder="Add context for your care team"
          value={notes}
        />
        <PrimaryButton
          title={editingId ? 'Update reading' : 'Save blood pressure'}
          onPress={saveEntry}
        />
        {editingId ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel edit</Text>
          </TouchableOpacity>
        ) : null}
      </Section>

      <HealthTrendChart title="Systolic trend · last 30 days (mmHg)" points={points} />
      <Text style={styles.sectionTitle}>Reading history</Text>
      {records.length ? (
        records.map(record => {
          const classification = classifyBloodPressure(record);
          return (
            <HealthEntryCard
              key={record.id}
              title={`${record.systolic}/${record.diastolic} mmHg`}
              details={[
                record.pulse == null ? null : `Pulse ${record.pulse} bpm`,
                record.notes,
              ].filter(Boolean).join(' · ')}
              dateLabel={dateTimeLabel(record)}
              warning={getBloodPressureMessage(classification)}
              onEdit={() => editRecord(record)}
              onDelete={() => deleteEntry(record.id)}
            />
          );
        })
      ) : (
        <EmptyHistory message="Saved blood pressure readings will appear here." />
      )}
      <Section>
        <Text style={styles.infoText}>
          Blood pressure values can change for many reasons. This app does not
          diagnose, rule out, or treat hypertension or preeclampsia.
        </Text>
      </Section>
    </HealthTrackerLayout>
  );
};

const BloodSugarScreen = ({navigation}) => {
  const {healthData, updateHealthData, hydrated, records} =
    useTrackerRecords('bloodSugarLogs');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState(BLOOD_SUGAR_UNITS[0]);
  const [readingType, setReadingType] = useState(BLOOD_SUGAR_READING_TYPES[0]);
  const [date, setDate] = useState(todayDisplayDate);
  const [time, setTime] = useState(currentTime);
  const [mealDetails, setMealDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [targetText, setTargetText] = useState(
    healthData.bloodSugarTargets || '',
  );
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    setTargetText(healthData.bloodSugarTargets || '');
  }, [healthData.bloodSugarTargets]);

  const resetForm = () => {
    setValue('');
    setUnit(BLOOD_SUGAR_UNITS[0]);
    setReadingType(BLOOD_SUGAR_READING_TYPES[0]);
    setDate(todayDisplayDate());
    setTime(currentTime());
    setMealDetails('');
    setNotes('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setValue(String(record.value));
    setUnit(record.unit);
    setReadingType(record.readingType);
    setDate(formatDisplayDate(parseDate(record.date)));
    setTime(record.time || '');
    setMealDetails(record.mealDetails || '');
    setNotes(record.notes || '');
  };

  const saveEntry = () => {
    const validation = validateBloodSugarRecord({value, unit, readingType});
    const dateIso = toStorageDate(date);
    if (!validation.valid || !dateIso || !isValidTime(time)) {
      Alert.alert(
        'Check the reading',
        validation.error || 'Enter a valid date and time in HH:MM format.',
      );
      return;
    }
    const record = {
      id: editingId || createRecordId(),
      ...validation.value,
      date: dateIso,
      time,
      mealDetails: mealDetails.trim(),
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('bloodSugarLogs', current =>
      saveBloodSugarRecord(current, record),
    );
    resetForm();
  };

  const saveTarget = () => {
    updateHealthData('bloodSugarTargets', targetText.trim());
    Alert.alert(
      'Target saved',
      'Your clinician-provided target is saved as a note and is not used to diagnose or interpret readings.',
    );
  };

  const deleteEntry = id =>
    confirmDelete(() =>
      updateHealthData('bloodSugarLogs', current =>
        removeBloodSugarRecord(current, id),
      ),
    );

  const points = getRecordsForLastDays(records, 7)
    .slice()
    .reverse()
    .map(record => ({
      label: record.date.slice(5),
      value: record.valueMmolL,
      displayValue: `${record.value} ${record.unit}`,
    }));

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Blood sugar"
        subtitle="Loading saved readings…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Blood sugar log"
      subtitle="Save readings and follow the targets set by your clinician.">
      <WarningBox title="Targets depend on your care plan">
        Do not use a general target from this app. Glucose goals vary by
        person, reading type, and clinician instructions. This log does not
        diagnose gestational diabetes.
      </WarningBox>

      <Section title="Clinician-prescribed target (optional)">
        <HealthInput
          label="Target instructions"
          multiline
          onChangeText={setTargetText}
          placeholder="Enter the target your clinician gave you"
          value={targetText}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveTarget}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Save target note</Text>
        </TouchableOpacity>
      </Section>

      <Section title={editingId ? 'Edit reading' : 'Add a reading'}>
        <HealthInput
          label="Blood glucose"
          keyboardType="decimal-pad"
          onChangeText={setValue}
          placeholder="Enter meter value"
          value={value}
        />
        <Text style={styles.label}>Unit</Text>
        <ChoiceChips
          options={BLOOD_SUGAR_UNITS}
          selected={unit}
          onSelect={setUnit}
        />
        <Text style={styles.label}>Reading type</Text>
        <ChoiceChips
          options={BLOOD_SUGAR_READING_TYPES}
          selected={readingType}
          onSelect={setReadingType}
        />
        <HealthDateTimeFields
          date={date}
          setDate={setDate}
          time={time}
          setTime={setTime}
        />
        <HealthInput
          label="Meal details (optional)"
          onChangeText={setMealDetails}
          placeholder="For example, meal or snack"
          value={mealDetails}
        />
        <HealthInput
          label="Notes (optional)"
          multiline
          onChangeText={setNotes}
          placeholder="Add a note for your care team"
          value={notes}
        />
        <PrimaryButton
          title={editingId ? 'Update reading' : 'Save blood sugar'}
          onPress={saveEntry}
        />
        {editingId ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel edit</Text>
          </TouchableOpacity>
        ) : null}
      </Section>

      <HealthTrendChart title="Recent readings · last 7 days" points={points} />
      <Text style={styles.sectionTitle}>Reading history</Text>
      {records.length ? (
        records.map(record => (
          <HealthEntryCard
            key={record.id}
            title={`${record.value} ${record.unit} · ${record.readingType}`}
            details={[
              record.mealDetails,
              record.notes,
            ].filter(Boolean).join(' · ')}
            dateLabel={dateTimeLabel(record)}
            onEdit={() => editRecord(record)}
            onDelete={() => deleteEntry(record.id)}
          />
        ))
      ) : (
        <EmptyHistory message="Saved glucose readings will appear here." />
      )}
    </HealthTrackerLayout>
  );
};

const SymptomsTrackerScreen = ({navigation}) => {
  const {updateHealthData, hydrated, records} =
    useTrackerRecords('symptomLogs');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [customSymptom, setCustomSymptom] = useState('');
  const [severity, setSeverity] = useState('Mild');
  const [date, setDate] = useState(todayDisplayDate);
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);

  const toggleSymptom = symptom =>
    setSelectedSymptoms(current =>
      current.includes(symptom)
        ? current.filter(item => item !== symptom)
        : [...current, symptom],
    );

  const resetForm = () => {
    setSelectedSymptoms([]);
    setCustomSymptom('');
    setSeverity('Mild');
    setDate(todayDisplayDate());
    setTime(currentTime());
    setNotes('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setSelectedSymptoms(
      record.symptoms.filter(
        item => PREGNANCY_SYMPTOMS.includes(item) && item !== 'Other',
      ),
    );
    setCustomSymptom(
      record.symptoms.find(
        symptom => !PREGNANCY_SYMPTOMS.includes(symptom),
      ) || '',
    );
    setSeverity(record.severity);
    setDate(formatDisplayDate(parseDate(record.date)));
    setTime(record.time || '');
    setNotes(record.notes || '');
  };

  const saveEntry = () => {
    const symptoms = selectedSymptoms.filter(item => item !== 'Other');
    if (customSymptom.trim()) {
      symptoms.push(customSymptom.trim());
    }
    const validation = validateSymptomRecord({symptoms, severity});
    const dateIso = toStorageDate(date);
    if (!validation.valid || !dateIso || !isValidTime(time)) {
      Alert.alert(
        'Check the symptom entry',
        validation.error || 'Enter a valid date and time in HH:MM format.',
      );
      return;
    }
    const duplicate = records.some(
      record =>
        record.id !== editingId &&
        record.date === dateIso &&
        record.time === time &&
        record.severity === severity &&
        [...record.symptoms].sort().join('|') === [...symptoms].sort().join('|'),
    );
    if (duplicate) {
      Alert.alert(
        'Entry already recorded',
        'The same symptoms and severity are already saved for that date and time.',
      );
      return;
    }
    const record = {
      id: editingId || createRecordId(),
      symptoms,
      severity,
      date: dateIso,
      time,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('symptomLogs', current =>
      saveSymptomRecord(current, record),
    );
    const urgentSymptoms = getUrgentSymptoms(symptoms);
    const urgent =
      urgentSymptoms.length > 0 ||
      shouldEscalateSevereHeadache(symptoms, severity);
    resetForm();
    if (urgent) {
      Alert.alert(
        'Please contact maternity care urgently',
        'Some symptoms in this entry can need urgent medical assessment. Contact your maternity care team now; use local emergency services for severe or rapidly worsening symptoms. Reduced baby movements after movements are established should also be discussed urgently.',
      );
    }
  };

  const deleteEntry = id =>
    confirmDelete(() =>
      updateHealthData('symptomLogs', current =>
        removeSymptomRecord(current, id),
      ),
    );

  const weekRecords = getRecordsForLastDays(records, 7);
  const symptomCounts = weekRecords
    .flatMap(record => record.symptoms || [])
    .reduce((counts, symptom) => {
      counts[symptom] = (counts[symptom] || 0) + 1;
      return counts;
    }, {});
  const mostFrequent = Object.entries(symptomCounts).sort(
    (a, b) => b[1] - a[1],
  )[0];

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Pregnancy symptoms"
        subtitle="Loading saved entries…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Pregnancy symptoms"
      subtitle="Track what you notice without assuming a symptom is harmless.">
      <WarningBox title="Symptoms that need urgent attention" urgent>
        Seek urgent maternity care for bleeding, severe abdominal pain, severe
        headache, vision changes, chest pain, difficulty breathing, fainting,
        fluid leakage, or reduced baby movements after movements are
        established. Contact your care team urgently; use local emergency
        services for severe or rapidly worsening symptoms.
      </WarningBox>

      <Section title={editingId ? 'Edit symptom entry' : 'Add symptoms'}>
        <Text style={styles.label}>Select all that apply</Text>
        <View style={styles.chipWrap}>
          {PREGNANCY_SYMPTOMS.map(symptom => {
            const isSelected = selectedSymptoms.includes(symptom);
            return (
              <TouchableOpacity
                key={symptom}
                accessibilityRole="checkbox"
                accessibilityState={{checked: isSelected}}
                onPress={() => toggleSymptom(symptom)}
                style={[styles.chip, isSelected && styles.selectedChip]}>
                <Text
                  style={[
                    styles.chipText,
                    isSelected && styles.selectedChipText,
                  ]}>
                  {symptom}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <HealthInput
          label="Other symptom (optional)"
          onChangeText={setCustomSymptom}
          placeholder="Describe another symptom"
          value={customSymptom}
        />
        <Text style={styles.label}>Severity</Text>
        <ChoiceChips
          options={['Mild', 'Moderate', 'Severe']}
          selected={severity}
          onSelect={setSeverity}
        />
        <HealthDateTimeFields
          date={date}
          setDate={setDate}
          time={time}
          setTime={setTime}
        />
        <HealthInput
          label="Notes (optional)"
          multiline
          onChangeText={setNotes}
          placeholder="Add details to discuss with your care team"
          value={notes}
        />
        <PrimaryButton
          title={editingId ? 'Update symptoms' : 'Save symptoms'}
          onPress={saveEntry}
        />
        {editingId ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel edit</Text>
          </TouchableOpacity>
        ) : null}
      </Section>

      <Section title="Symptom trend · last 7 days">
        <Text style={styles.infoText}>
          {mostFrequent
            ? `Most recorded: ${mostFrequent[0]} (${mostFrequent[1]} ${mostFrequent[1] === 1 ? 'time' : 'times'}).`
            : 'No symptoms recorded in the last 7 days.'}
        </Text>
      </Section>
      <Text style={styles.sectionTitle}>Symptom history</Text>
      {records.length ? (
        records.map(record => {
          const urgentSymptoms = getUrgentSymptoms(record.symptoms);
          const urgent =
            urgentSymptoms.length > 0 ||
            shouldEscalateSevereHeadache(record.symptoms, record.severity);
          return (
            <HealthEntryCard
              key={record.id}
              title={`${record.symptoms.join(', ')} · ${record.severity}`}
              details={record.notes}
              dateLabel={dateTimeLabel(record)}
              warning={
                urgent
                  ? 'This entry includes a symptom that can require urgent medical attention. Contact maternity care.'
                  : null
              }
              onEdit={() => editRecord(record)}
              onDelete={() => deleteEntry(record.id)}
            />
          );
        })
      ) : (
        <EmptyHistory message="Your saved symptom entries will appear here." />
      )}
    </HealthTrackerLayout>
  );
};

const MoodTrackerScreen = ({navigation}) => {
  const {updateHealthData, hydrated, records} = useTrackerRecords('moodLogs');
  const [mood, setMood] = useState('');
  const [date, setDate] = useState(todayDisplayDate);
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);
  const weekRecords = getRecordsForLastDays(records, 7);
  const monthRecords = getRecordsForLastDays(records, 30);

  const resetForm = () => {
    setMood('');
    setDate(todayDisplayDate());
    setTime(currentTime());
    setNotes('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setMood(record.mood);
    setDate(formatDisplayDate(parseDate(record.date)));
    setTime(record.time || '');
    setNotes(record.notes || '');
  };

  const saveEntry = () => {
    const dateIso = toStorageDate(date);
    if (!validateMoodRecord(mood) || !dateIso || !isValidTime(time)) {
      Alert.alert(
        'Complete the mood entry',
        'Choose a mood and a valid date and time.',
      );
      return;
    }
    const duplicate = records.some(
      record =>
        record.id !== editingId &&
        record.date === dateIso &&
        record.time === time &&
        record.mood === mood,
    );
    if (duplicate) {
      Alert.alert(
        'Entry already recorded',
        'The same mood is already saved for that date and time.',
      );
      return;
    }
    const record = {
      id: editingId || createRecordId(),
      mood,
      date: dateIso,
      time,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('moodLogs', current => saveMoodRecord(current, record));
    const hasImmediateConcern = containsImmediateSelfHarmConcern(notes);
    resetForm();
    if (hasImmediateConcern) {
      Alert.alert(
        'Please seek immediate support',
        'If you may hurt yourself or are in immediate danger, contact local emergency services or go to the nearest emergency department now. If you can, reach out to someone you trust and your maternity care provider.',
      );
    }
  };

  const deleteEntry = id =>
    confirmDelete(() =>
      updateHealthData('moodLogs', current => removeMoodRecord(current, id)),
    );

  const moodSummary = list => {
    const counts = list.reduce((result, record) => {
      result[record.mood] = (result[record.mood] || 0) + 1;
      return result;
    }, {});
    const topMood = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return topMood
      ? `${PREGNANCY_MOODS.find(option => option.id === topMood[0])?.label || topMood[0]} is your most recorded mood (${topMood[1]}).`
      : 'No mood entries in this period.';
  };

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Mood tracker"
        subtitle="Loading saved entries…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Pregnancy mood"
      subtitle="Check in with yourself. Every entry is personal, and moods can change.">
      <Section title={editingId ? 'Edit mood entry' : 'How are you feeling?'}>
        <View style={styles.chipWrap}>
          {PREGNANCY_MOODS.map(option => {
            const isSelected = mood === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{selected: isSelected}}
                onPress={() => setMood(option.id)}
                style={[styles.chip, isSelected && styles.selectedChip]}>
                <Text
                  style={[
                    styles.chipText,
                    isSelected && styles.selectedChipText,
                  ]}>
                  {option.emoji} {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <HealthDateTimeFields
          date={date}
          setDate={setDate}
          time={time}
          setTime={setTime}
        />
        <HealthInput
          label="Notes (optional)"
          multiline
          onChangeText={setNotes}
          placeholder="Write a little about today"
          value={notes}
        />
        <PrimaryButton
          title={editingId ? 'Update mood' : 'Save mood'}
          onPress={saveEntry}
        />
        {editingId ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel edit</Text>
          </TouchableOpacity>
        ) : null}
      </Section>

      <Section title="Weekly pattern">
        <Text style={styles.infoText}>{moodSummary(weekRecords)}</Text>
        <Text style={[styles.infoText, {marginTop: 8}]}>
          Monthly pattern: {moodSummary(monthRecords)}
        </Text>
      </Section>
      <WarningBox title="A gentle reminder">
        This tracker does not diagnose a mental health condition. Consider
        speaking with someone you trust or your healthcare professional if you
        would like support. If you feel unsafe or may harm yourself, contact
        local emergency services or urgent support now.
      </WarningBox>
      <Text style={styles.sectionTitle}>Mood history</Text>
      {records.length ? (
        records.map(record => {
          const option = PREGNANCY_MOODS.find(item => item.id === record.mood);
          return (
            <HealthEntryCard
              key={record.id}
              title={`${option?.emoji || ''} ${option?.label || record.mood}`}
              details={record.notes}
              dateLabel={dateTimeLabel(record)}
              onEdit={() => editRecord(record)}
              onDelete={() => deleteEntry(record.id)}
            />
          );
        })
      ) : (
        <EmptyHistory message="Your mood check-ins will appear here." />
      )}
    </HealthTrackerLayout>
  );
};

const WaterIntakeScreen = ({navigation}) => {
  const {healthData, updateHealthData, hydrated, records} =
    useTrackerRecords('waterEntries');
  const [now, setNow] = useState(new Date());
  const [amount, setAmount] = useState('');
  const [goal, setGoal] = useState(
    healthData.waterGoalMl == null ? '' : String(healthData.waterGoalMl),
  );
  const currentDate = formatDate(now);
  const totalToday = getWaterTotal(records, currentDate);
  const dailyGoal = healthData.waterGoalMl;
  const progressPercent =
    Number.isFinite(dailyGoal) && dailyGoal > 0
      ? Math.min(100, Math.round((totalToday / dailyGoal) * 100))
      : null;
  const todayEntries = records.filter(record => record.date === currentDate);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setGoal(
      healthData.waterGoalMl == null ? '' : String(healthData.waterGoalMl),
    );
  }, [healthData.waterGoalMl]);

  const saveGoal = () => {
    const validation = validateWaterGoal(goal);
    if (!validation.valid) {
      Alert.alert('Check your goal', validation.error);
      return;
    }
    updateHealthData('waterGoalMl', validation.value);
  };

  const addWater = amountMl => {
    const validation = validateWaterAmount(amountMl);
    if (!validation.valid) {
      Alert.alert('Check the amount', validation.error);
      return;
    }
    const record = {
      id: createRecordId(),
      amountMl: validation.value,
      date: currentDate,
      time: currentTime(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('waterEntries', current =>
      saveWaterRecord(current, record),
    );
    setAmount('');
  };

  const deleteEntry = id =>
    confirmDelete(() =>
      updateHealthData('waterEntries', current =>
        removeWaterRecord(current, id),
      ),
      'Undo this water entry?',
    );

  const historyPoints = Array.from({length: 7}, (_, index) => {
    const day = addDays(now, index - 6);
    const dateIso = formatUtcDate(
      new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate())),
    );
    return {
      label: dateIso.slice(5),
      value: getWaterTotal(records, dateIso),
      displayValue: `${getWaterTotal(records, dateIso)}`,
    };
  });

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Water intake"
        subtitle="Loading saved entries…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Water intake"
      subtitle="Log your drinks and choose a personal goal if your care team recommends one.">
      <Section title="Today">
        <Text style={styles.summaryValue}>{totalToday} ml</Text>
        {dailyGoal ? (
          <>
            <Text style={styles.infoText}>
              {Math.max(0, dailyGoal - totalToday)} ml remaining of your
              personal {dailyGoal} ml goal
            </Text>
            <View
              accessibilityLabel={`${progressPercent} percent of personal water goal`}
              accessibilityRole="progressbar"
              style={{
                height: 8,
                borderRadius: 8,
                overflow: 'hidden',
                backgroundColor: '#FDE3EC',
                marginTop: 10,
              }}>
              <View
                style={{
                  width: `${progressPercent}%`,
                  height: '100%',
                  backgroundColor: '#D85A7F',
                }}
              />
            </View>
          </>
        ) : (
          <Text style={styles.infoText}>
            No daily goal set. You can log water without a goal.
          </Text>
        )}
      </Section>

      <Section title="Quick add">
        <View style={styles.chipWrap}>
          {[100, 200, 250, 500].map(amountMl => (
            <TouchableOpacity
              key={amountMl}
              accessibilityRole="button"
              onPress={() => addWater(amountMl)}
              style={styles.chip}>
              <Text style={styles.chipText}>+{amountMl} ml</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.row}>
          <View style={styles.column}>
            <HealthInput
              label="Custom amount (ml)"
              keyboardType="number-pad"
              onChangeText={setAmount}
              placeholder="Amount"
              value={amount}
            />
          </View>
          <View style={[styles.column, styles.lastColumn]}>
            <Text style={styles.label}>Add</Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => addWater(amount)}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Add water</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Section>

      <Section title="Personal daily goal (optional)">
        <HealthInput
          label="Goal in ml"
          keyboardType="number-pad"
          onChangeText={setGoal}
          placeholder="Set a goal recommended for you"
          value={goal}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveGoal}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Save personal goal</Text>
        </TouchableOpacity>
      </Section>

      <HealthTrendChart
        title="Daily intake · last 7 days (ml)"
        points={historyPoints}
        suffix=" ml"
      />
      <Text style={styles.sectionTitle}>Water history</Text>
      {records.length ? (
        records.map(record => (
          <HealthEntryCard
            key={record.id}
            title={`${record.amountMl} ml`}
            dateLabel={dateTimeLabel(record)}
            onDelete={() => deleteEntry(record.id)}
          />
        ))
      ) : (
        <EmptyHistory message="Water intake records will appear here." />
      )}
      {todayEntries.length ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => deleteEntry(todayEntries[0].id)}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Undo latest entry</Text>
        </TouchableOpacity>
      ) : null}
      <Section>
        <Text style={styles.infoText}>
          Hydration needs vary. Do not use a fixed target unless it is suitable
          for you; follow your clinician’s guidance, especially if you have
          fluid restrictions.
        </Text>
      </Section>
    </HealthTrackerLayout>
  );
};

const SleepTrackerScreen = ({navigation}) => {
  const {updateHealthData, hydrated, records} = useTrackerRecords('sleepLogs');
  const [date, setDate] = useState(todayDisplayDate);
  const [startTime, setStartTime] = useState('');
  const [wakeTime, setWakeTime] = useState('');
  const [quality, setQuality] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);
  const weeklyRecords = getRecordsForLastDays(records, 7);
  const monthlyRecords = getRecordsForLastDays(records, 30);
  const averageMinutes = list =>
    list.length
      ? Math.round(
          list.reduce(
            (total, record) => total + (record.durationMinutes || 0),
            0,
          ) / list.length,
        )
      : null;

  const resetForm = () => {
    setDate(todayDisplayDate());
    setStartTime('');
    setWakeTime('');
    setQuality('');
    setNotes('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setDate(formatDisplayDate(parseDate(record.date)));
    setStartTime(record.startTime);
    setWakeTime(record.wakeTime);
    setQuality(record.quality);
    setNotes(record.notes || '');
  };

  const saveEntry = () => {
    const validation = validateSleepRecord({startTime, wakeTime, quality});
    const dateIso = toStorageDate(date);
    if (!validation.valid || !dateIso) {
      Alert.alert(
        'Check the sleep entry',
        validation.error || 'Choose a valid date.',
      );
      return;
    }
    const duplicate = records.some(
      record =>
        record.id !== editingId &&
        record.date === dateIso &&
        record.startTime === startTime &&
        record.wakeTime === wakeTime,
    );
    if (duplicate) {
      Alert.alert(
        'Entry already recorded',
        'This sleep period is already saved.',
      );
      return;
    }
    const record = {
      id: editingId || createRecordId(),
      date: dateIso,
      startTime,
      wakeTime,
      quality,
      durationMinutes: validation.durationMinutes,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('sleepLogs', current => saveSleepRecord(current, record));
    resetForm();
  };

  const deleteEntry = id =>
    confirmDelete(() =>
      updateHealthData('sleepLogs', current => removeSleepRecord(current, id)),
    );

  const chartPoints = list =>
    list
      .slice()
      .reverse()
      .map(record => ({
        label: record.date.slice(5),
        value: record.durationMinutes / 60,
        displayValue: `${(record.durationMinutes / 60).toFixed(1)}h`,
      }));

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Sleep tracker"
        subtitle="Loading saved entries…">
        <ActivityIndicator color="#D85A7F" />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Sleep tracker"
      subtitle="Log sleep times and quality to notice patterns over time.">
      <Section title="Sleep averages">
        <Text style={styles.infoText}>
          Last 7 days:{' '}
          {averageMinutes(weeklyRecords) == null
            ? 'No entries'
            : formatSleepDuration(averageMinutes(weeklyRecords))}
        </Text>
        <Text style={[styles.infoText, {marginTop: 7}]}>
          Last 30 days:{' '}
          {averageMinutes(monthlyRecords) == null
            ? 'No entries'
            : formatSleepDuration(averageMinutes(monthlyRecords))}
        </Text>
      </Section>

      <Section title={editingId ? 'Edit sleep entry' : 'Add sleep entry'}>
        <HealthDateTimeFields
          date={date}
          setDate={setDate}
          includeTime={false}
        />
        <View style={styles.row}>
          <View style={styles.column}>
            <HealthInput
              label="Sleep start (24-hour)"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              onChangeText={setStartTime}
              placeholder="HH:MM"
              value={startTime}
            />
          </View>
          <View style={[styles.column, styles.lastColumn]}>
            <HealthInput
              label="Wake-up time (24-hour)"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              onChangeText={setWakeTime}
              placeholder="HH:MM"
              value={wakeTime}
            />
          </View>
        </View>
        <Text style={styles.label}>Sleep quality</Text>
        <ChoiceChips
          options={SLEEP_QUALITIES}
          selected={quality}
          onSelect={setQuality}
        />
        <HealthInput
          label="Notes about sleep (optional)"
          multiline
          onChangeText={setNotes}
          placeholder="Add any sleep concerns or notes"
          value={notes}
        />
        <PrimaryButton
          title={editingId ? 'Update sleep entry' : 'Save sleep'}
          onPress={saveEntry}
        />
        {editingId ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel edit</Text>
          </TouchableOpacity>
        ) : null}
      </Section>

      <HealthTrendChart
        title="Sleep duration · last 7 days"
        points={chartPoints(weeklyRecords)}
        suffix=" h"
      />
      <HealthTrendChart
        title="Sleep duration · last 30 days"
        points={chartPoints(monthlyRecords)}
        suffix=" h"
      />
      <Text style={styles.sectionTitle}>Sleep history</Text>
      {records.length ? (
        records.map(record => (
          <HealthEntryCard
            key={record.id}
            title={`${formatSleepDuration(record.durationMinutes)} · ${record.quality}`}
            details={`${record.startTime}–${record.wakeTime}${record.notes ? ` · ${record.notes}` : ''}`}
            dateLabel={formatDisplayDate(parseDate(record.date))}
            onEdit={() => editRecord(record)}
            onDelete={() => deleteEntry(record.id)}
          />
        ))
      ) : (
        <EmptyHistory message="Your saved sleep records will appear here." />
      )}
      <Section>
        <Text style={styles.infoText}>
          Sleep needs and comfort vary. Rest when you can and ask your care team
          about ongoing sleep difficulties or pregnancy-specific sleep advice.
        </Text>
      </Section>
    </HealthTrackerLayout>
  );
};

export {
  WeightTrackerScreen,
  BloodPressureScreen,
  BloodSugarScreen,
  SymptomsTrackerScreen,
  MoodTrackerScreen,
  WaterIntakeScreen,
  SleepTrackerScreen,
};
