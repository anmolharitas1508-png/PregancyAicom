import React, {useState} from 'react';
import {Alert, Text, TouchableOpacity} from 'react-native';
import HealthDateTimeFields from '../../components/health/HealthDateTimeFields';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthEntryCard from '../../components/health/HealthEntryCard';
import HealthInput from '../../components/health/HealthInput';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useHealthData} from '../../state/HealthDataContext';
import {
  formatDate,
  formatDisplayDate,
  parseDate,
  toStorageDate,
} from '../../utils/healthDates';
import {
  createRecordId,
  sortRecordsNewestFirst,
} from '../../services/health/recordService';

const todayDisplayDate = () =>
  formatDisplayDate(parseDate(formatDate(new Date())));

const PregnancyJournalScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const records = sortRecordsNewestFirst(healthData.pregnancyJournalEntries);
  const [date, setDate] = useState(todayDisplayDate);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);

  const resetForm = () => {
    setDate(todayDisplayDate());
    setText('');
    setEditingId(null);
  };

  const editRecord = record => {
    setEditingId(record.id);
    setDate(formatDisplayDate(parseDate(record.date)));
    setText(record.text || '');
  };

  const saveEntry = () => {
    const dateIso = toStorageDate(date);
    const content = text.trim();
    if (!dateIso || !content) {
      Alert.alert('Complete your note', 'Choose a date and enter a journal note.');
      return;
    }

    const record = {
      id: editingId || createRecordId(),
      date: dateIso,
      text: content,
      createdAt: new Date().toISOString(),
    };
    updateHealthData('pregnancyJournalEntries', current => {
      const entries = Array.isArray(current) ? current : [];
      return editingId
        ? entries.map(entry => (entry.id === editingId ? record : entry))
        : [record, ...entries];
    });
    resetForm();
  };

  const deleteEntry = id =>
    Alert.alert('Delete this journal note?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          updateHealthData('pregnancyJournalEntries', current =>
            current.filter(entry => entry.id !== id),
          ),
      },
    ]);

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Pregnancy journal"
        subtitle="Loading saved notes…">
        <Text style={styles.infoText}>Please wait.</Text>
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Pregnancy journal"
      subtitle="Keep personal notes alongside your pregnancy profile.">
      <HealthDateTimeFields date={date} setDate={setDate} includeTime={false} />
      <HealthInput
        label="Journal note"
        multiline
        maxLength={5000}
        onChangeText={setText}
        placeholder="Write a note for yourself"
        value={text}
      />
      <TouchableOpacity
        accessibilityRole="button"
        onPress={saveEntry}
        style={styles.button}>
        <Text style={styles.buttonText}>
          {editingId ? 'Update note' : 'Save note'}
        </Text>
      </TouchableOpacity>
      {editingId ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={resetForm}
          style={[styles.secondaryButton, {marginBottom: 16}]}>
          <Text style={styles.secondaryButtonText}>Cancel edit</Text>
        </TouchableOpacity>
      ) : null}
      <Text style={styles.sectionTitle}>Saved notes</Text>
      {records.length ? (
        records.map(record => (
          <HealthEntryCard
            key={record.id}
            title={formatDisplayDate(parseDate(record.date))}
            details={record.text}
            onEdit={() => editRecord(record)}
            onDelete={() => deleteEntry(record.id)}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No journal notes yet"
          message="Your saved pregnancy notes will appear here."
        />
      )}
    </HealthTrackerLayout>
  );
};

export default PregnancyJournalScreen;
