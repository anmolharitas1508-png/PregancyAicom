import React, {useState} from 'react';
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
  isMedicalDocumentPickerCancelled,
  pickMedicalDocuments,
} from '../../services/medical/medicalDocumentService';
import {
  removeUltrasoundRecord,
  saveUltrasoundRecord,
  validateUltrasoundRecord,
} from '../../services/medical/ultrasoundService';
import {
  MEDIA_CATEGORIES,
  uploadPendingAttachments,
} from '../../services/api/mediaService';

const todayDisplayDate = () =>
  formatDisplayDate(parseDate(formatDate(new Date())));

const emptyForm = () => ({
  date: todayDisplayDate(),
  pregnancyWeek: '',
  scanType: '',
  doctorOrHospital: '',
  measurements: '',
  doctorFindings: '',
  notes: '',
  attachments: [],
});

const UltrasoundHistoryScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const records = [...(healthData.ultrasoundRecords || [])].sort((a, b) =>
    b.date.localeCompare(a.date),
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
      date: formatDisplayDate(parseDate(record.date)),
      pregnancyWeek: String(record.pregnancyWeek),
      scanType: record.scanType || '',
      doctorOrHospital: record.doctorOrHospital || '',
      measurements: record.measurements || '',
      doctorFindings: record.doctorFindings || '',
      notes: record.notes || '',
      attachments: record.attachments || [],
    });
  };

  const addAttachments = async () => {
    try {
      const selected = await pickMedicalDocuments({multiple: true});
      setForm(current => ({
        ...current,
        attachments: [...current.attachments, ...selected],
      }));
    } catch (error) {
      if (!isMedicalDocumentPickerCancelled(error)) {
        Alert.alert(
          'Could not attach scan files',
          error instanceof Error ? error.message : 'Please try again.',
        );
      }
    }
  };

  const saveRecord = async () => {
    if (saving) {
      return;
    }
    const candidate = {
      ...form,
      date: toStorageDate(form.date),
    };
    const validation = validateUltrasoundRecord(candidate);
    if (!candidate.date || !validation.valid) {
      Alert.alert(
        'Check the scan entry',
        validation.error || 'Choose a valid scan date.',
      );
      return;
    }

    // Upload new files (images as ultrasound_scan, PDFs as medical_report).
    // The record is saved on the phone even if an upload fails; files
    // without a mediaId are retried the next time the record is saved.
    setSaving(true);
    let attachments = form.attachments;
    let failed = [];
    try {
      ({attachments, failed} = await uploadPendingAttachments(
        form.attachments,
        MEDIA_CATEGORIES.ULTRASOUND_SCAN,
        {pregnancyId: healthData.backendPregnancy?.id},
      ));
    } finally {
      setSaving(false);
    }

    const record = {
      ...validation.value,
      id: editingId || `${Date.now()}`,
      doctorOrHospital: form.doctorOrHospital.trim(),
      measurements: form.measurements.trim(),
      doctorFindings: form.doctorFindings.trim(),
      notes: form.notes.trim(),
      attachments,
      createdAt: new Date().toISOString(),
    };
    updateHealthData('ultrasoundRecords', current =>
      saveUltrasoundRecord(current, record),
    );
    resetForm();
    if (failed.length) {
      Alert.alert(
        'Saved on this phone only',
        `Some files could not be uploaded. Edit and save the record again to retry.\n\n${failed.join('\n')}`,
      );
    }
  };

  const deleteRecord = record =>
    Alert.alert('Delete ultrasound record?', 'This removes its saved details and file references.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          updateHealthData('ultrasoundRecords', current =>
            removeUltrasoundRecord(current, record.id),
          ),
      },
    ]);

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Ultrasound history"
        subtitle="Loading saved scans…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Ultrasound history"
      subtitle="Keep scan details and original user-selected files together.">
      <View style={styles.warningCard}>
        <Text style={styles.warningTitle}>Record keeping only</Text>
        <Text style={styles.warningText}>
          Measurements and findings are recorded as entered by you or your
          clinician. This app does not interpret images or diagnose conditions.
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {editingId ? 'Edit scan record' : 'Add ultrasound record'}
        </Text>
        <Text style={styles.label}>Scan date</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Ultrasound scan date"
          maxDate={null}
          onChangeText={value => updateForm('date', value)}
          value={form.date}
        />
        <HealthInput
          label="Pregnancy week"
          keyboardType="number-pad"
          onChangeText={value => updateForm('pregnancyWeek', value)}
          placeholder="Week 1–45"
          value={form.pregnancyWeek}
        />
        <HealthInput
          label="Scan type"
          onChangeText={value => updateForm('scanType', value)}
          placeholder="e.g. Anatomy scan"
          value={form.scanType}
        />
        <HealthInput
          label="Doctor or hospital (optional)"
          onChangeText={value => updateForm('doctorOrHospital', value)}
          placeholder="Provider or facility"
          value={form.doctorOrHospital}
        />
        <HealthInput
          label="Measurements (optional)"
          multiline
          onChangeText={value => updateForm('measurements', value)}
          placeholder="Enter measurements from the report; do not estimate missing values"
          value={form.measurements}
        />
        <HealthInput
          label="Doctor-reported findings (optional)"
          multiline
          onChangeText={value => updateForm('doctorFindings', value)}
          placeholder="Copy the findings provided by your clinician"
          value={form.doctorFindings}
        />
        <HealthInput
          label="Personal notes (optional)"
          multiline
          onChangeText={value => updateForm('notes', value)}
          placeholder="Add your own notes separately"
          value={form.notes}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={addAttachments}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Attach images or PDF</Text>
        </TouchableOpacity>
        {form.attachments.length ? (
          <View style={{marginTop: 8}}>
            {form.attachments.map((file, index) => (
              <View
                key={`${file.uri}-${index}`}
                style={[styles.row, {alignItems: 'center', marginBottom: 8}]}>
                <Text style={[styles.infoText, {flex: 1}]}>{file.name}</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${file.name}`}
                  onPress={() =>
                    setForm(current => ({
                      ...current,
                      attachments: current.attachments.filter(
                        (_, fileIndex) => fileIndex !== index,
                      ),
                    }))
                  }>
                  <Text style={styles.deleteActionText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}
        <TouchableOpacity
          accessibilityRole="button"
          disabled={saving}
          onPress={saveRecord}
          style={[styles.button, saving && styles.buttonDisabled]}>
          <Text style={styles.buttonText}>
            {saving
              ? 'Uploading files…'
              : editingId
              ? 'Update scan record'
              : 'Save scan record'}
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

      <Text style={styles.sectionTitle}>Scan timeline</Text>
      {records.length ? (
        records.map(record => (
          <MedicalRecordCard
            key={record.id}
            title={`${record.scanType} · Week ${record.pregnancyWeek}`}
            subtitle={[
              formatDisplayDate(parseDate(record.date)),
              record.doctorOrHospital,
            ]
              .filter(Boolean)
              .join(' · ')}
            details={[
              record.measurements
                ? `User-entered measurements: ${record.measurements}`
                : '',
              record.doctorFindings
                ? `Doctor-reported findings: ${record.doctorFindings}`
                : '',
              record.notes ? `Personal notes: ${record.notes}` : '',
            ]
              .filter(Boolean)
              .join('\n')}
            attachments={record.attachments}
            onEdit={() => editRecord(record)}
            onDelete={() => deleteRecord(record)}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No ultrasound records yet"
          message="Scans you add will appear here in date order."
        />
      )}
    </HealthTrackerLayout>
  );
};

export default UltrasoundHistoryScreen;
