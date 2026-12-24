import React, {useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View} from 'react-native';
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
  filterTestReports,
  removeTestReport,
  saveTestReport,
  TEST_REPORT_CATEGORIES,
  validateTestReport,
} from '../../services/medical/testReportService';
import {
  MEDIA_CATEGORIES,
  uploadPendingAttachments,
} from '../../services/api/mediaService';

// Backend upload category for each report category on this screen.
const uploadCategoryFor = reportCategory => {
  switch (reportCategory) {
    case 'Blood tests':
    case 'Urine tests':
    case 'Glucose tests':
      return MEDIA_CATEGORIES.LAB_REPORT;
    case 'Ultrasound':
      return MEDIA_CATEGORIES.ULTRASOUND_SCAN;
    default:
      return MEDIA_CATEGORIES.MEDICAL_REPORT;
  }
};

const emptyForm = () => ({
  title: '',
  category: TEST_REPORT_CATEGORIES[0],
  date: formatDisplayDate(parseDate(formatDate(new Date()))),
  facility: '',
  notes: '',
  file: null,
});

const TestReportsScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme, isDark} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const reports = useMemo(
    () =>
      filterTestReports(
        healthData.testReports || [],
        searchText,
        selectedCategory,
      ),
    [healthData.testReports, searchText, selectedCategory],
  );

  const updateForm = (key, value) =>
    setForm(current => ({...current, [key]: value}));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  const editReport = report => {
    setEditingId(report.id);
    setForm({
      title: report.title,
      category: report.category,
      date: formatDisplayDate(parseDate(report.date)),
      facility: report.facility || '',
      notes: report.notes || '',
      file: report.file,
    });
  };

  const chooseFile = async () => {
    try {
      const [file] = await pickMedicalDocuments();
      if (file) {
        updateForm('file', file);
      }
    } catch (error) {
      if (!isMedicalDocumentPickerCancelled(error)) {
        Alert.alert(
          'Could not select report',
          error instanceof Error ? error.message : 'Please try again.',
        );
      }
    }
  };

  const saveReport = async () => {
    if (saving) {
      return;
    }
    const candidate = {
      ...form,
      date: toStorageDate(form.date),
    };
    const validation = validateTestReport(candidate);
    if (!candidate.date || !validation.valid) {
      Alert.alert(
        'Check the test report',
        validation.error || 'Choose a valid test date.',
      );
      return;
    }

    // Upload the file if it has not been uploaded yet. The report is saved
    // on the phone even if the upload fails; a file without a mediaId is
    // retried the next time the report is saved. A changed category does
    // not re-upload an already uploaded file.
    setSaving(true);
    let file = candidate.file;
    let failed = [];
    try {
      const result = await uploadPendingAttachments(
        [candidate.file],
        uploadCategoryFor(candidate.category),
        {pregnancyId: healthData.backendPregnancy?.id},
      );
      [file] = result.attachments;
      failed = result.failed;
    } finally {
      setSaving(false);
    }

    const report = {
      ...candidate,
      file,
      id: editingId || `${Date.now()}`,
      title: form.title.trim(),
      facility: form.facility.trim(),
      notes: form.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    updateHealthData('testReports', current =>
      saveTestReport(current, report),
    );
    resetForm();
    if (failed.length) {
      Alert.alert(
        'Saved on this phone only',
        `The file could not be uploaded. Edit and save the report again to retry.\n\n${failed.join('\n')}`,
      );
    }
  };

  const deleteReport = report =>
    Alert.alert(
      'Delete test report?',
      'This removes the saved record and file reference. It does not delete the original file from your device or provider.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            updateHealthData('testReports', current =>
              removeTestReport(current, report.id),
            ),
        },
      ],
    );

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Test reports"
        subtitle="Loading saved reports…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Medical test reports"
      subtitle="Save your own reports and open the original files when needed.">
      <View style={styles.warningCard}>
        <Text style={styles.warningTitle}>No automatic interpretation</Text>
        <Text style={styles.warningText}>
          Reports are stored for your reference only. The app does not analyze,
          diagnose, or replace a clinician’s explanation.
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {editingId ? 'Edit report details' : 'Add a report'}
        </Text>
        <HealthInput
          label="Report title"
          onChangeText={value => updateForm('title', value)}
          placeholder="e.g. Complete blood count"
          value={form.title}
        />
        <Text style={styles.label}>Category</Text>
        <View style={styles.chipWrap}>
          {TEST_REPORT_CATEGORIES.map(category => {
            const selected = form.category === category;
            return (
              <TouchableOpacity
                key={category}
                accessibilityRole="button"
                accessibilityState={{selected}}
                onPress={() => updateForm('category', category)}
                style={[styles.chip, selected && styles.selectedChip]}>
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.selectedChipText,
                  ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.label}>Test date</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Test report date"
          maxDate={null}
          onChangeText={value => updateForm('date', value)}
          value={form.date}
        />
        <HealthInput
          label="Laboratory or hospital (optional)"
          onChangeText={value => updateForm('facility', value)}
          placeholder="Facility name"
          value={form.facility}
        />
        <HealthInput
          label="Notes (optional)"
          multiline
          onChangeText={value => updateForm('notes', value)}
          placeholder="Add context for your clinician"
          value={form.notes}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={chooseFile}
          style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>
            {form.file
              ? `Selected: ${form.file.name}`
              : 'Choose PDF, JPG, PNG, or HEIC'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={saving}
          onPress={saveReport}
          style={[styles.button, saving && styles.buttonDisabled]}>
          <Text style={styles.buttonText}>
            {saving
              ? 'Uploading file…'
              : editingId
              ? 'Update report'
              : 'Save report'}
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

      <Text style={styles.sectionTitle}>Search and filter reports</Text>
      <TextInput
        accessibilityLabel="Search medical reports"
        onChangeText={setSearchText}
        placeholder="Search title, category, facility, or notes"
        keyboardAppearance={isDark ? 'dark' : 'light'}
        placeholderTextColor={theme.muted}
        style={styles.input}
        value={searchText}
      />
      <View style={styles.chipWrap}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{selected: !selectedCategory}}
          onPress={() => setSelectedCategory('')}
          style={[styles.chip, !selectedCategory && styles.selectedChip]}>
          <Text
            style={[
              styles.chipText,
              !selectedCategory && styles.selectedChipText,
            ]}>
            All categories
          </Text>
        </TouchableOpacity>
        {TEST_REPORT_CATEGORIES.map(category => {
          const selected = selectedCategory === category;
          return (
            <TouchableOpacity
              key={category}
              accessibilityRole="button"
              accessibilityState={{selected}}
              onPress={() => setSelectedCategory(selected ? '' : category)}
              style={[styles.chip, selected && styles.selectedChip]}>
              <Text
                style={[
                  styles.chipText,
                  selected && styles.selectedChipText,
                ]}>
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Saved reports</Text>
      {reports.length ? (
        reports.map(report => (
          <MedicalRecordCard
            key={report.id}
            title={report.title}
            subtitle={[
              formatDisplayDate(parseDate(report.date)),
              report.category,
              report.facility,
            ]
              .filter(Boolean)
              .join(' · ')}
            details={report.notes}
            attachments={report.file ? [report.file] : []}
            onEdit={() => editReport(report)}
            onDelete={() => deleteReport(report)}
          />
        ))
      ) : (
        <HealthEmptyState
          title={searchText || selectedCategory ? 'No matching reports' : 'No reports yet'}
          message="Your saved PDF and image report records will appear here."
        />
      )}
    </HealthTrackerLayout>
  );
};

export default TestReportsScreen;
