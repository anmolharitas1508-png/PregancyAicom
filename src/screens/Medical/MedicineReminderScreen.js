import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Text, TouchableOpacity, View} from 'react-native';
import DateWheelField from '../../components/DateWheelField';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthInput from '../../components/health/HealthInput';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import MedicalRecordCard from '../../components/medical/MedicalRecordCard';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {addDays, formatDate, formatDisplayDate, parseDate, toStorageDate} from '../../utils/healthDates';
import {
  cancelMedicineReminders,
  scheduleMedicineReminders,
} from '../../utils/reminders';
import {
  getMedicineStatus,
  isMedicineScheduledOnDate,
  MEDICINE_FREQUENCIES,
  removeMedicineRecord,
  saveMedicineRecord,
  validateMedicineSchedule,
} from '../../services/medical/medicineService';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const todayIso = () => formatDate(new Date());
const todayDisplayDate = () =>
  formatDisplayDate(parseDate(todayIso()));
const defaultEndDate = () => {
  return formatDisplayDate(addDays(parseDate(todayIso()), 7));
};

const emptyForm = () => ({
  name: '',
  dosage: '',
  frequency: 'daily',
  startDate: todayDisplayDate(),
  endDate: defaultEndDate(),
  time: '09:00 AM',
  daysOfWeek: [],
  instructions: '',
});

const MedicineReminderScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const today = todayIso();
  const dailyLog = healthData.dailyLogs[today] || {};
  const medicines = healthData.medicines || [];
  const todaysMedicines = medicines.filter(medicine =>
    medicine.startDate && medicine.endDate
      ? isMedicineScheduledOnDate(medicine, today)
      : medicine.active !== false,
  );
  const upcomingMedicines = medicines.filter(
    medicine =>
      (!medicine.endDate || medicine.endDate >= today),
  );

  useEffect(() => {
    if (form.frequency === 'weekly' && form.daysOfWeek.length > 1) {
      setForm(current => ({
        ...current,
        daysOfWeek: current.daysOfWeek.slice(0, 1),
      }));
    }
  }, [form.daysOfWeek, form.frequency]);

  const updateForm = (key, value) =>
    setForm(current => ({...current, [key]: value}));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  const editMedicine = medicine => {
    setEditingId(medicine.id);
    setForm({
      name: medicine.name || '',
      dosage: medicine.dosage || '',
      frequency: medicine.frequency || 'daily',
      startDate: formatDisplayDate(parseDate(medicine.startDate)) || todayDisplayDate(),
      endDate:
        formatDisplayDate(parseDate(medicine.endDate)) || defaultEndDate(),
      time: medicine.time || '09:00 AM',
      daysOfWeek: medicine.daysOfWeek || [],
      instructions: medicine.instructions || '',
    });
  };

  const saveMedicine = async () => {
    const startDate = toStorageDate(form.startDate);
    const endDate = toStorageDate(form.endDate);
    const candidate = {
      ...form,
      startDate,
      endDate,
      active:
        medicines.find(medicine => medicine.id === editingId)?.active !== false,
    };
    const validation = validateMedicineSchedule(candidate);
    if (!startDate || !endDate || !validation.valid) {
      Alert.alert(
        'Check the medicine schedule',
        validation.error || 'Choose valid start and end dates.',
      );
      return;
    }
    const medicine = {
      ...validation.value,
      id: editingId || `${Date.now()}`,
      createdAt:
        medicines.find(item => item.id === editingId)?.createdAt ||
        new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    updateHealthData('medicines', current =>
      saveMedicineRecord(current, medicine),
    );
    resetForm();
    try {
      const notificationIds = await scheduleMedicineReminders(medicine);
      if (notificationIds.length) {
        updateHealthData('medicines', current =>
          saveMedicineRecord(current, {...medicine, notificationIds}),
        );
      }
    } catch (error) {
      Alert.alert(
        'Schedule saved; reminder unavailable',
        error instanceof Error ? error.message : 'Could not schedule reminders.',
      );
    }
  };

  const markStatus = (medicineId, status) => {
    updateHealthData('dailyLogs', current => {
      const log = current[today] || {};
      const statusMap = {
        ...(log.medicineStatusById || {}),
        [medicineId]: status,
      };
      const takenMedicineIds = (log.takenMedicineIds || []).filter(
        id => id !== medicineId,
      );
      const skippedMedicineIds = (log.skippedMedicineIds || []).filter(
        id => id !== medicineId,
      );
      if (status === 'taken') {
        takenMedicineIds.push(medicineId);
      }
      if (status === 'skipped') {
        skippedMedicineIds.push(medicineId);
      }
      return {
        ...current,
        [today]: {
          ...log,
          medicineStatusById: statusMap,
          takenMedicineIds,
          skippedMedicineIds,
        },
      };
    });
  };

  const deleteMedicine = medicine =>
    Alert.alert('Delete reminder?', 'This removes the saved schedule.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          updateHealthData('medicines', current =>
            removeMedicineRecord(current, medicine.id),
          );
          try {
            await cancelMedicineReminders(medicine.id);
          } catch (error) {
            Alert.alert(
              'Reminder deleted; notifications could not be canceled',
              error instanceof Error ? error.message : 'Check notification settings.',
            );
          }
        },
      },
    ]);

  const togglePaused = async medicine => {
    const updated = {...medicine, active: medicine.active === false};
    updateHealthData('medicines', current =>
      saveMedicineRecord(current, updated),
    );
    try {
      if (updated.active) {
        const notificationIds = await scheduleMedicineReminders(updated);
        updateHealthData('medicines', current =>
          saveMedicineRecord(current, {...updated, notificationIds}),
        );
      } else {
        await cancelMedicineReminders(medicine.id);
      }
    } catch (error) {
      Alert.alert(
        'Schedule updated; reminder unavailable',
        error instanceof Error ? error.message : 'Could not update reminders.',
      );
    }
  };

  const historyByMedicine = useMemo(() => {
    const history = {};
    for (const [date, log] of Object.entries(healthData.dailyLogs || {})) {
      const medicineIds = new Set([
        ...Object.keys(log.medicineStatusById || {}),
        ...(log.takenMedicineIds || []),
        ...(log.skippedMedicineIds || []),
      ]);
      for (const medicineId of medicineIds) {
        const status = getMedicineStatus(medicineId, log);
        if (status !== 'pending') {
          history[medicineId] = [
            ...(history[medicineId] || []),
            {date, status},
          ];
        }
      }
    }
    return history;
  }, [healthData.dailyLogs]);

  const toggleDay = day =>
    setForm(current => {
      const selected = current.daysOfWeek.includes(day);
      if (current.frequency === 'weekly') {
        return {...current, daysOfWeek: selected ? [] : [day]};
      }
      return {
        ...current,
        daysOfWeek: selected
          ? current.daysOfWeek.filter(value => value !== day)
          : [...current.daysOfWeek, day].sort((a, b) => a - b),
      };
    });

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Medicine reminders"
        subtitle="Loading saved schedules…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Medicine reminders"
      subtitle="Record only medicines and schedules provided by you or your healthcare professional.">
      <View style={styles.warningCard}>
        <Text style={styles.warningTitle}>User-entered schedule only</Text>
        <Text style={styles.warningText}>
          This app does not recommend medicines or dosages. Follow your
          clinician’s instructions and ask them before changing or stopping a
          prescribed medicine.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {editingId ? 'Edit medicine schedule' : 'Add medicine reminder'}
        </Text>
        <HealthInput
          label="Medicine name"
          onChangeText={value => updateForm('name', value)}
          placeholder="Enter the prescribed medicine name"
          value={form.name}
        />
        <HealthInput
          label="Dosage as prescribed"
          onChangeText={value => updateForm('dosage', value)}
          placeholder="Use the dose from your clinician"
          value={form.dosage}
        />
        <Text style={styles.label}>Frequency</Text>
        <View style={styles.chipWrap}>
          {MEDICINE_FREQUENCIES.map(option => {
            const selected = form.frequency === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{selected}}
                onPress={() => updateForm('frequency', option.id)}
                style={[styles.chip, selected && styles.selectedChip]}>
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.selectedChipText,
                  ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {form.frequency !== 'daily' ? (
          <>
            <Text style={styles.label}>
              {form.frequency === 'weekly'
                ? 'Day of the week'
                : 'Select reminder days'}
            </Text>
            <View style={styles.chipWrap}>
              {WEEKDAYS.map((day, index) => {
                const selected = form.daysOfWeek.includes(index);
                return (
                  <TouchableOpacity
                    key={day}
                    accessibilityRole="button"
                    accessibilityState={{selected}}
                    onPress={() => toggleDay(index)}
                    style={[styles.chip, selected && styles.selectedChip]}>
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.selectedChipText,
                      ]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : null}
        <Text style={styles.label}>Start date</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Medicine schedule start date"
          maxDate={null}
          onChangeText={value => updateForm('startDate', value)}
          value={form.startDate}
        />
        <Text style={[styles.label, {marginTop: 10}]}>End date</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Medicine schedule end date"
          maxDate={null}
          onChangeText={value => updateForm('endDate', value)}
          value={form.endDate}
        />
        <HealthInput
          label="Reminder time"
          onChangeText={value => updateForm('time', value)}
          placeholder="e.g. 08:30 AM"
          value={form.time}
        />
        <HealthInput
          label="Instructions (optional)"
          multiline
          onChangeText={value => updateForm('instructions', value)}
          placeholder="User-entered instructions from the care team"
          value={form.instructions}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveMedicine}
          style={styles.button}>
          <Text style={styles.buttonText}>
            {editingId ? 'Save medicine schedule' : 'Add medicine reminder'}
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

      <Text style={styles.sectionTitle}>Today’s medicine schedule</Text>
      {todaysMedicines.length ? (
        todaysMedicines.map(medicine => {
          const status = getMedicineStatus(medicine.id, dailyLog);
          const history = (historyByMedicine[medicine.id] || [])
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 5);
          return (
            <View key={medicine.id} style={styles.entry}>
              <Text style={styles.entryTitle}>{medicine.name}</Text>
              <Text style={styles.entryDetails}>
                {[medicine.dosage, medicine.time, medicine.instructions]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Text style={styles.infoText}>
                Status: {status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
              <View style={styles.chipWrap}>
                {['taken', 'skipped', 'pending'].map(option => {
                  const selected = status === option;
                  return (
                    <TouchableOpacity
                      key={option}
                      accessibilityRole="button"
                      accessibilityState={{selected}}
                      onPress={() => markStatus(medicine.id, option)}
                      style={[styles.chip, selected && styles.selectedChip]}>
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.selectedChipText,
                        ]}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {history.length ? (
                <Text style={styles.entryDetails}>
                  Recent history:{' '}
                  {history
                    .map(
                      item =>
                        `${formatDisplayDate(parseDate(item.date))}: ${item.status}`,
                    )
                    .join(' · ')}
                </Text>
              ) : null}
            </View>
          );
        })
      ) : (
        <HealthEmptyState
          title="No medicines scheduled today"
          message="Your saved active schedules will appear here on their selected days."
        />
      )}

      <Text style={styles.sectionTitle}>Saved reminder schedules</Text>
      {upcomingMedicines.length ? (
        upcomingMedicines.map(medicine => (
          <MedicalRecordCard
            key={medicine.id}
            title={medicine.name}
            subtitle={[
              medicine.dosage,
              `${medicine.frequency || 'daily'} · ${medicine.time || 'No time'}`,
              `${formatDisplayDate(parseDate(medicine.startDate))}–${formatDisplayDate(parseDate(medicine.endDate))}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            details={
              medicine.instructions
                ? `Instructions: ${medicine.instructions}`
                : 'User-entered schedule · follow clinician guidance'
            }
            status={medicine.active === false ? 'Paused' : 'Active'}
            onEdit={() => editMedicine(medicine)}
            onComplete={() => togglePaused(medicine)}
            completeLabel={medicine.active === false ? 'Resume' : 'Pause'}
            onDelete={() => deleteMedicine(medicine)}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No upcoming medicine reminders"
          message="Add a user-entered schedule to manage reminders and daily status."
        />
      )}
      <Text style={styles.infoText}>
        Reminder notifications are scheduled locally on this device. Notification
        permission must be allowed. These reminders do not replace clinical
        instructions.
      </Text>
    </HealthTrackerLayout>
  );
};

export default MedicineReminderScreen;
