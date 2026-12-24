import React, {useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Text, TouchableOpacity, View} from 'react-native';
import DateWheelField from '../../components/DateWheelField';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthInput from '../../components/health/HealthInput';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import MedicalRecordCard from '../../components/medical/MedicalRecordCard';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDate, formatDisplayDate, parseDate, toStorageDate} from '../../utils/healthDates';
import {
  cancelMedicalDateReminder,
  scheduleMedicalDateReminder,
} from '../../utils/reminders';
import {
  removeVaccinationRecord,
  saveVaccinationRecord,
  validateVaccinationRecord,
} from '../../services/medical/vaccinationService';

const todayDisplayDate = () =>
  formatDisplayDate(parseDate(formatDate(new Date())));

const emptyForm = () => ({
  name: '',
  recommendedDate: '',
  actualDate: '',
  doctorOrHospital: '',
  reminderTime: '09:00 AM',
  reminderEnabled: false,
  notes: '',
});

const VaccinationScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const records = useMemo(
    () =>
      [...(healthData.vaccinationRecords || [])].sort((a, b) =>
        (b.recommendedDate || b.actualDate || '').localeCompare(
          a.recommendedDate || a.actualDate || '',
        ),
      ),
    [healthData.vaccinationRecords],
  );
  const today = formatDate(new Date());
  const upcoming = records.filter(
    record =>
      !record.actualDate &&
      record.recommendedDate &&
      record.recommendedDate >= today,
  );
  const completed = records.filter(
    record =>
      Boolean(record.actualDate) ||
      (record.recommendedDate && record.recommendedDate < today),
  );

  const updateForm = (key, value) =>
    setForm(current => ({...current, [key]: value}));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setForm({
      name: record.name || '',
      recommendedDate: formatDisplayDate(parseDate(record.recommendedDate)),
      actualDate: formatDisplayDate(parseDate(record.actualDate)),
      doctorOrHospital: record.doctorOrHospital || '',
      reminderTime: record.reminderTime || '09:00 AM',
      reminderEnabled: Boolean(record.reminderEnabled),
      notes: record.notes || '',
    });
  };

  const saveRecord = async () => {
    const candidate = {
      ...form,
      recommendedDate: form.recommendedDate
        ? toStorageDate(form.recommendedDate)
        : '',
      actualDate: form.actualDate ? toStorageDate(form.actualDate) : '',
    };
    const validation = validateVaccinationRecord(candidate);
    if (!validation.valid) {
      Alert.alert('Check the vaccine record', validation.error);
      return;
    }
    const existing = records.find(item => item.id === editingId);
    const record = {
      ...candidate,
      id: editingId || `${Date.now()}`,
      name: form.name.trim(),
      doctorOrHospital: form.doctorOrHospital.trim(),
      notes: form.notes.trim(),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    updateHealthData('vaccinationRecords', current =>
      saveVaccinationRecord(current, record),
    );
    resetForm();
    try {
      if (record.reminderEnabled && record.recommendedDate && !record.actualDate) {
        await scheduleMedicalDateReminder({
          id: `vaccination-${record.id}`,
          title: 'Doctor-provided vaccination reminder',
          body: `${record.name} · Follow the date confirmed by your doctor.`,
          date: record.recommendedDate,
          time: record.reminderTime,
        });
      } else {
        await cancelMedicalDateReminder(`vaccination-${record.id}`);
      }
    } catch (error) {
      Alert.alert(
        'Record saved; reminder unavailable',
        error instanceof Error ? error.message : 'Could not schedule reminder.',
      );
    }
  };

  const markCompleted = record => {
    const actualDate = formatDate(new Date());
    updateHealthData('vaccinationRecords', current =>
      saveVaccinationRecord(current, {
        ...record,
        actualDate,
        reminderEnabled: false,
        completedAt: new Date().toISOString(),
      }),
    );
    cancelMedicalDateReminder(`vaccination-${record.id}`).catch(error => {
      Alert.alert(
        'Vaccination recorded; reminder could not be canceled',
        error instanceof Error ? error.message : 'Check notification settings.',
      );
    });
  };

  const deleteRecord = record =>
    Alert.alert('Delete vaccine record?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          updateHealthData('vaccinationRecords', current =>
            removeVaccinationRecord(current, record.id),
          );
          try {
            await cancelMedicalDateReminder(`vaccination-${record.id}`);
          } catch (error) {
            Alert.alert(
              'Record deleted; reminder could not be canceled',
              error instanceof Error ? error.message : 'Check notification settings.',
            );
          }
        },
      },
    ]);

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Vaccination tracker"
        subtitle="Loading saved entries…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Vaccination tracker"
      subtitle="Record dates confirmed by your healthcare professional.">
      <View style={styles.warningCard}>
        <Text style={styles.warningTitle}>Confirm with your doctor</Text>
        <Text style={styles.warningText}>
          Vaccine eligibility and timing vary. This screen does not recommend
          vaccines or generate a schedule; your doctor must confirm both.
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {editingId ? 'Edit vaccine record' : 'Add vaccine record'}
        </Text>
        <HealthInput
          label="Vaccine name (as provided by your doctor)"
          onChangeText={value => updateForm('name', value)}
          placeholder="Enter vaccine name"
          value={form.name}
        />
        <Text style={styles.label}>Recommended date (optional)</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Doctor-provided recommended vaccine date"
          maxDate={null}
          onChangeText={value => updateForm('recommendedDate', value)}
          value={form.recommendedDate}
        />
        <Text style={[styles.label, {marginTop: 10}]}>
          Actual vaccination date (optional)
        </Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Actual vaccination date"
          maxDate={todayDisplayDate()}
          onChangeText={value => updateForm('actualDate', value)}
          value={form.actualDate}
        />
        <HealthInput
          label="Doctor or hospital (optional)"
          onChangeText={value => updateForm('doctorOrHospital', value)}
          placeholder="Provider or facility"
          value={form.doctorOrHospital}
        />
        <TouchableOpacity
          accessibilityRole="switch"
          accessibilityState={{checked: form.reminderEnabled}}
          onPress={() =>
            updateForm('reminderEnabled', !form.reminderEnabled)
          }
          style={[styles.chip, form.reminderEnabled && styles.selectedChip]}>
          <Text
            style={[
              styles.chipText,
              form.reminderEnabled && styles.selectedChipText,
            ]}>
            {form.reminderEnabled
              ? 'Reminder enabled · 1 day before'
              : 'Enable reminder · 1 day before'}
          </Text>
        </TouchableOpacity>
        {form.reminderEnabled ? (
          <HealthInput
            label="Reminder time"
            onChangeText={value => updateForm('reminderTime', value)}
            placeholder="09:00 AM"
            value={form.reminderTime}
          />
        ) : null}
        <HealthInput
          label="Notes (optional)"
          multiline
          onChangeText={value => updateForm('notes', value)}
          placeholder="Add clinician-provided information"
          value={form.notes}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveRecord}
          style={styles.button}>
          <Text style={styles.buttonText}>
            {editingId ? 'Update vaccine record' : 'Save vaccine record'}
          </Text>
        </TouchableOpacity>
        {editingId ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel editing</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>Upcoming</Text>
      {upcoming.length ? (
        upcoming.map(record => (
          <MedicalRecordCard
            key={record.id}
            title={record.name}
            subtitle={[
              record.recommendedDate
                ? formatDisplayDate(parseDate(record.recommendedDate))
                : '',
              record.doctorOrHospital,
            ]
              .filter(Boolean)
              .join(' · ')}
            details={record.notes}
            onComplete={() => markCompleted(record)}
            completeLabel="Mark vaccinated"
            onEdit={() => editRecord(record)}
            onDelete={() => deleteRecord(record)}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No upcoming vaccinations"
          message="Only dates entered or confirmed by your doctor appear here."
        />
      )}
      <Text style={styles.sectionTitle}>Completed or past records</Text>
      {completed.length ? (
        completed.map(record => (
          <MedicalRecordCard
            key={record.id}
            title={record.name}
            subtitle={[
              record.actualDate
                ? `Completed ${formatDisplayDate(parseDate(record.actualDate))}`
                : `Recommended ${formatDisplayDate(parseDate(record.recommendedDate))}`,
              record.doctorOrHospital,
            ]
              .filter(Boolean)
              .join(' · ')}
            details={record.notes}
            onEdit={() => editRecord(record)}
            onDelete={() => deleteRecord(record)}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No completed records"
          message="Completed or past vaccine records will appear here."
        />
      )}
    </HealthTrackerLayout>
  );
};

export default VaccinationScreen;
