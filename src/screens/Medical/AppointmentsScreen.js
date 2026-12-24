import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Text, TouchableOpacity, View} from 'react-native';
import HealthDateTimeFields from '../../components/health/HealthDateTimeFields';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthInput from '../../components/health/HealthInput';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import MedicalRecordCard from '../../components/medical/MedicalRecordCard';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDate, formatDisplayDate, parseDate, toStorageDate} from '../../utils/healthDates';
import {
  cancelAppointmentReminders,
  scheduleAppointmentReminders,
} from '../../utils/reminders';
import {
  APPOINTMENT_REMINDER_OPTIONS,
  getAppointmentCountdown,
  getPastAppointments,
  getUpcomingAppointments,
  removeAppointmentRecord,
  saveAppointmentRecord,
  validateAppointment,
} from '../../services/medical/appointmentService';

const todayDisplayDate = () =>
  formatDisplayDate(parseDate(formatDate(new Date())));

const emptyForm = () => ({
  doctorName: '',
  specialization: '',
  clinic: '',
  date: todayDisplayDate(),
  time: '',
  purpose: '',
  notes: '',
  questions: '',
  reminderTiming: '1day',
});

const AppointmentsScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const [now, setNow] = useState(new Date());
  // "Next" on the keyboard moves through the form without tapping each field.
  const specializationRef = useRef(null);
  const clinicRef = useRef(null);
  const notesRef = useRef(null);
  const appointments = healthData.appointments || [];
  const upcoming = getUpcomingAppointments(appointments, now);
  const past = getPastAppointments(appointments, now);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const updateForm = (key, value) =>
    setForm(current => ({...current, [key]: value}));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  const editAppointment = appointment => {
    setEditingId(appointment.id);
    setForm({
      doctorName: appointment.doctorName || appointment.doctor || '',
      specialization: appointment.specialization || '',
      clinic: appointment.clinic || appointment.location || '',
      date: formatDisplayDate(parseDate(appointment.date)),
      time: appointment.time || '',
      purpose: appointment.purpose || appointment.reason || '',
      notes: appointment.notes || '',
      questions: appointment.questions || '',
      reminderTiming: appointment.reminderTiming || '1day',
    });
  };

  const saveAppointment = async () => {
    const dateIso = toStorageDate(form.date);
    const value = {
      ...form,
      date: dateIso,
    };
    const existing = appointments.find(item => item.id === editingId);
    const validation = validateAppointment(value, {
      allowPast: Boolean(existing && existing.date === dateIso),
    });
    if (!dateIso || !validation.valid) {
      Alert.alert(
        'Check the appointment',
        validation.error || 'Choose a valid date.',
      );
      return;
    }

    const appointment = {
      ...existing,
      ...value,
      id: editingId || `${Date.now()}`,
      doctor: form.doctorName.trim(),
      doctorName: form.doctorName.trim(),
      reason: form.purpose.trim(),
      purpose: form.purpose.trim(),
      location: form.clinic.trim(),
      clinic: form.clinic.trim(),
      specialization: form.specialization.trim(),
      notes: form.notes.trim(),
      questions: form.questions.trim(),
      status:
        existing?.status === 'completed' && existing.date === dateIso
          ? 'completed'
          : 'scheduled',
      updatedAt: new Date().toISOString(),
    };

    updateHealthData('appointments', current =>
      saveAppointmentRecord(current, appointment),
    );
    resetForm();
    try {
      const scheduled = await scheduleAppointmentReminders(
        appointment.id,
        `${appointment.doctorName}${appointment.purpose ? ` · ${appointment.purpose}` : ''}`,
        appointment.date,
        appointment.time,
        appointment.reminderTiming,
      );
      if (appointment.reminderTiming !== 'none' && scheduled === 0) {
        Alert.alert(
          'Appointment saved',
          'The appointment is saved, but there is not enough time left for the selected advance reminder.',
        );
      }
    } catch (error) {
      Alert.alert(
        'Appointment saved; reminder unavailable',
        error instanceof Error ? error.message : 'Could not schedule the reminder.',
      );
    }
  };

  const deleteAppointment = appointment =>
    Alert.alert('Delete appointment?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          updateHealthData('appointments', current =>
            removeAppointmentRecord(current, appointment.id),
          );
          try {
            await cancelAppointmentReminders(appointment.id);
          } catch (error) {
            Alert.alert(
              'Appointment deleted; reminder could not be canceled',
              error instanceof Error ? error.message : 'Check notification settings.',
            );
          }
        },
      },
    ]);

  const completeAppointment = async appointment => {
    updateHealthData('appointments', current =>
      saveAppointmentRecord(current, {
        ...appointment,
        status: 'completed',
        completedAt: new Date().toISOString(),
      }),
    );
    try {
      await cancelAppointmentReminders(appointment.id);
    } catch (error) {
      Alert.alert(
        'Appointment completed; reminder could not be canceled',
        error instanceof Error ? error.message : 'Check notification settings.',
      );
    }
  };

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Doctor appointments"
        subtitle="Loading saved appointments…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  const visibleAppointments = showPast ? past : upcoming;

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Doctor appointments"
      subtitle="Manage care visits, appointment notes, and optional local reminders.">
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {editingId ? 'Edit or reschedule visit' : 'Add an appointment'}
        </Text>
        <HealthInput
          label="Doctor or provider"
          autoCapitalize="words"
          onChangeText={value => updateForm('doctorName', value)}
          onSubmitEditing={() => specializationRef.current?.focus()}
          placeholder="Doctor's name"
          returnKeyType="next"
          value={form.doctorName}
        />
        <HealthInput
          ref={specializationRef}
          label="Specialization (optional)"
          autoCapitalize="words"
          onChangeText={value => updateForm('specialization', value)}
          onSubmitEditing={() => clinicRef.current?.focus()}
          placeholder="e.g. Obstetrics"
          returnKeyType="next"
          value={form.specialization}
        />
        {/* Date and time come next and use pickers, so "Done" closes the
            keyboard here. */}
        <HealthInput
          ref={clinicRef}
          label="Hospital or clinic (optional)"
          autoCapitalize="words"
          onChangeText={value => updateForm('clinic', value)}
          placeholder="Clinic name"
          value={form.clinic}
        />
        <HealthDateTimeFields
          date={form.date}
          setDate={value => updateForm('date', value)}
          time={form.time}
          setTime={value => updateForm('time', value)}
        />
        <HealthInput
          label="Appointment purpose (optional)"
          autoCapitalize="sentences"
          onChangeText={value => updateForm('purpose', value)}
          onSubmitEditing={() => notesRef.current?.focus()}
          placeholder="Reason for visit"
          returnKeyType="next"
          value={form.purpose}
        />
        <HealthInput
          ref={notesRef}
          label="Notes (optional)"
          multiline
          onChangeText={value => updateForm('notes', value)}
          placeholder="Add notes for this visit"
          value={form.notes}
        />
        <HealthInput
          label="Questions to ask (optional)"
          multiline
          onChangeText={value => updateForm('questions', value)}
          placeholder="Keep questions for your provider"
          value={form.questions}
        />

        <Text style={styles.label}>Reminder</Text>
        <View style={styles.chipWrap}>
          {APPOINTMENT_REMINDER_OPTIONS.map(option => {
            const selected = form.reminderTiming === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{selected}}
                onPress={() => updateForm('reminderTiming', option.id)}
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
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveAppointment}
          style={styles.button}>
          <Text style={styles.buttonText}>
            {editingId ? 'Save rescheduled appointment' : 'Save appointment'}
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

      <View style={styles.chipWrap}>
        {[
          {value: false, label: `Upcoming (${upcoming.length})`},
          {value: true, label: `Past / completed (${past.length})`},
        ].map(option => (
          <TouchableOpacity
            key={option.label}
            accessibilityRole="button"
            accessibilityState={{selected: showPast === option.value}}
            onPress={() => setShowPast(option.value)}
            style={[styles.chip, showPast === option.value && styles.selectedChip]}>
            <Text
              style={[
                styles.chipText,
                showPast === option.value && styles.selectedChipText,
              ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {visibleAppointments.length ? (
        visibleAppointments.map(appointment => (
          <MedicalRecordCard
            key={appointment.id}
            title={appointment.doctorName || appointment.doctor || 'Appointment'}
            subtitle={[
              formatDisplayDate(parseDate(appointment.date)),
              appointment.time,
              appointment.clinic || appointment.location,
            ]
              .filter(Boolean)
              .join(' · ')}
            details={[
              appointment.specialization,
              appointment.purpose || appointment.reason,
              appointment.notes,
              appointment.questions
                ? `Questions: ${appointment.questions}`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
            status={
              appointment.status === 'completed'
                ? 'Completed'
                : showPast
                ? 'Past appointment'
                : getAppointmentCountdown(appointment, now)
            }
            onComplete={
              !showPast && appointment.status !== 'completed'
                ? () => completeAppointment(appointment)
                : null
            }
            onEdit={() => editAppointment(appointment)}
            onDelete={() => deleteAppointment(appointment)}
          />
        ))
      ) : (
        <HealthEmptyState
          title={showPast ? 'No past appointments' : 'No upcoming appointments'}
          message={
            showPast
              ? 'Completed and previous visits will appear here.'
              : 'Add a visit to keep its date, questions, and reminders together.'
          }
        />
      )}
    </HealthTrackerLayout>
  );
};

export default AppointmentsScreen;
