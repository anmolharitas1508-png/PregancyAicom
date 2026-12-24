import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import MedicalQuickAction from '../../components/medical/MedicalQuickAction';
import MedicalRecordCard from '../../components/medical/MedicalRecordCard';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDate, formatDisplayDate, parseDate} from '../../utils/healthDates';
import {
  getAppointmentCountdown,
  getUpcomingAppointments,
} from '../../services/medical/appointmentService';
import {sortRecordsNewestFirst} from '../../services/health/recordService';
import {careIcons} from '../../assets/icons/careIcons';

const QUICK_ACTIONS = [
  {
    title: 'Appointments',
    subtitle: 'Visits and questions',
    icon: 'appointment',
    svgIcon: careIcons.appointments,
    route: 'Appointment',
  },
  {
    title: 'Ultrasound history',
    subtitle: 'Scans and files',
    icon: 'baby',
    svgIcon: careIcons.ultrasound,
    route: 'UltrasoundHistory',
  },
  {
    title: 'Test reports',
    subtitle: 'PDF and image records',
    icon: 'document',
    svgIcon: careIcons.testReports,
    route: 'TestReports',
  },
  {
    title: 'Medicine reminders',
    subtitle: 'User-entered schedules',
    icon: 'tools',
    svgIcon: careIcons.medicineReminders,
    route: 'Medicines',
  },
  {
    title: 'Vaccination tracker',
    subtitle: 'Doctor-confirmed dates',
    icon: 'heart',
    svgIcon: careIcons.vaccination,
    route: 'Vaccinations',
  },
  {
    title: 'Medical notes',
    subtitle: 'Pinned instructions',
    icon: 'notes',
    svgIcon: careIcons.medicalNotes,
    route: 'MedicalNotes',
  },
  {
    title: 'Uploaded files',
    subtitle: 'Saved to your account',
    icon: 'document',
    svgIcon: careIcons.medicalRecords,
    route: 'UploadedFiles',
  },
];

const MedicalDashboardScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme} = useAppTheme();
  const {healthData, hydrated} = useHealthData();
  const [now, setNow] = useState(new Date());
  const today = formatDate(now);
  const nextAppointment = getUpcomingAppointments(
    healthData.appointments || [],
    now,
  )[0];
  const medicineReminders = (healthData.medicines || []).filter(
    medicine =>
      medicine.active !== false &&
      (!medicine.endDate || medicine.endDate >= today),
  );
  const nextVaccination = [...(healthData.vaccinationRecords || [])]
    .filter(
      record =>
        !record.actualDate &&
        record.recommendedDate &&
        record.recommendedDate >= today,
    )
    .sort((a, b) => a.recommendedDate.localeCompare(b.recommendedDate))[0];
  const latestUltrasound = sortRecordsNewestFirst(
    healthData.ultrasoundRecords,
  )[0];
  const latestReport = sortRecordsNewestFirst(healthData.testReports)[0];
  const pinnedNotes = useMemo(
    () =>
      sortRecordsNewestFirst(healthData.medicalNotes).filter(
        note => note.pinned,
      ),
    [healthData.medicalNotes],
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Medical dashboard"
        subtitle="Loading your saved records…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Medical dashboard"
      subtitle="Appointments, user-entered schedules, and medical records saved on this device.">
      <Text style={styles.sectionTitle}>Quick actions</Text>
      <View style={[styles.row, {flexWrap: 'wrap'}]}>
        {QUICK_ACTIONS.map(action => (
          <MedicalQuickAction
            key={action.route}
            title={action.title}
            subtitle={action.subtitle}
            icon={action.icon}
            svgIcon={action.svgIcon}
            onPress={() => navigation.navigate(action.route)}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>Next doctor appointment</Text>
      {nextAppointment ? (
        <MedicalRecordCard
          title={nextAppointment.doctorName || nextAppointment.doctor || 'Appointment'}
          subtitle={[
            formatDisplayDate(parseDate(nextAppointment.date)),
            nextAppointment.time,
            nextAppointment.clinic || nextAppointment.location,
          ]
            .filter(Boolean)
            .join(' · ')}
          details={[
            nextAppointment.specialization,
            nextAppointment.purpose || nextAppointment.reason,
          ]
            .filter(Boolean)
            .join(' · ')}
          status={getAppointmentCountdown(nextAppointment, now)}
          onEdit={() => navigation.navigate('Appointment')}
        />
      ) : (
        <HealthEmptyState
          title="No upcoming appointment"
          message="Add a doctor visit to see its date and countdown here."
        />
      )}

      <Text style={styles.sectionTitle}>Upcoming medicine reminders</Text>
      {medicineReminders.length ? (
        medicineReminders.slice(0, 3).map(medicine => (
          <MedicalRecordCard
            key={medicine.id}
            title={medicine.name}
            subtitle={[
              medicine.dosage,
              `${medicine.frequency || 'daily'} · ${medicine.time || 'No time'}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            status="User-entered schedule"
            onEdit={() => navigation.navigate('Medicines')}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No active medicine schedules"
          message="Only schedules entered by you or your healthcare professional appear here."
        />
      )}

      <Text style={styles.sectionTitle}>Upcoming vaccination reminders</Text>
      {nextVaccination ? (
        <MedicalRecordCard
          title={nextVaccination.name}
          subtitle={[
            formatDisplayDate(parseDate(nextVaccination.recommendedDate)),
            nextVaccination.doctorOrHospital,
          ]
            .filter(Boolean)
            .join(' · ')}
          status="Doctor-provided date · confirm eligibility and timing with your doctor"
          onEdit={() => navigation.navigate('Vaccinations')}
        />
      ) : (
        <HealthEmptyState
          title="No doctor-entered vaccine dates"
          message="This app does not recommend vaccines or generate a schedule."
        />
      )}

      <Text style={styles.sectionTitle}>Latest ultrasound</Text>
      {latestUltrasound ? (
        <MedicalRecordCard
          title={`${latestUltrasound.scanType} · Week ${latestUltrasound.pregnancyWeek}`}
          subtitle={formatDisplayDate(parseDate(latestUltrasound.date))}
          details={latestUltrasound.doctorFindings || latestUltrasound.notes}
          attachments={latestUltrasound.attachments}
          onEdit={() => navigation.navigate('UltrasoundHistory')}
        />
      ) : (
        <HealthEmptyState
          title="No ultrasound records"
          message="Your saved scan history will appear here."
        />
      )}

      <Text style={styles.sectionTitle}>Latest test report</Text>
      {latestReport ? (
        <MedicalRecordCard
          title={latestReport.title}
          subtitle={[
            formatDisplayDate(parseDate(latestReport.date)),
            latestReport.category,
          ]
            .filter(Boolean)
            .join(' · ')}
          details={latestReport.notes}
          attachments={latestReport.file ? [latestReport.file] : []}
          onEdit={() => navigation.navigate('TestReports')}
        />
      ) : (
        <HealthEmptyState
          title="No test reports"
          message="Your saved medical reports will appear here."
        />
      )}

      <Text style={styles.sectionTitle}>Pinned medical notes</Text>
      {pinnedNotes.length ? (
        pinnedNotes.slice(0, 3).map(note => (
          <MedicalRecordCard
            key={note.id}
            title={note.title}
            subtitle={`${formatDisplayDate(parseDate(note.date))} · ${note.category}`}
            details={note.content}
            onEdit={() => navigation.navigate('MedicalNotes')}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No pinned notes"
          message="Pin a medical note to keep it visible on this dashboard."
        />
      )}
      <View style={styles.warningCard}>
        <Text style={styles.warningTitle}>Privacy and medical use</Text>
        <Text style={styles.warningText}>
          Your records are stored in the app’s existing local profile storage.
          Medical documents are opened from the selected file provider; this
          dashboard does not diagnose or recommend treatment.
        </Text>
      </View>
    </HealthTrackerLayout>
  );
};

export default MedicalDashboardScreen;
