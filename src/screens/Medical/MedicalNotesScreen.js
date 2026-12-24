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
  filterMedicalNotes,
  MEDICAL_NOTE_CATEGORIES,
  removeMedicalNote,
  saveMedicalNote,
  validateMedicalNote,
} from '../../services/medical/medicalNotesService';

const todayDisplayDate = () =>
  formatDisplayDate(parseDate(formatDate(new Date())));

const emptyForm = () => ({
  title: '',
  content: '',
  category: MEDICAL_NOTE_CATEGORIES[0],
  date: todayDisplayDate(),
  pinned: false,
});

const MedicalNotesScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors: theme, isDark} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState('');
  const notes = useMemo(
    () => filterMedicalNotes(healthData.medicalNotes || [], query),
    [healthData.medicalNotes, query],
  );

  const updateForm = (key, value) =>
    setForm(current => ({...current, [key]: value}));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  const editNote = note => {
    setEditingId(note.id);
    setForm({
      title: note.title,
      content: note.content,
      category: note.category,
      date: formatDisplayDate(parseDate(note.date)),
      pinned: Boolean(note.pinned),
    });
  };

  const saveNote = () => {
    const candidate = {...form, date: toStorageDate(form.date)};
    const validation = validateMedicalNote(candidate);
    if (!candidate.date || !validation.valid) {
      Alert.alert(
        'Check the medical note',
        validation.error || 'Choose a valid note date.',
      );
      return;
    }
    const note = {
      ...candidate,
      id: editingId || `${Date.now()}`,
      title: form.title.trim(),
      content: form.content.trim(),
      updatedAt: new Date().toISOString(),
    };
    updateHealthData('medicalNotes', current =>
      saveMedicalNote(current, note),
    );
    resetForm();
  };

  const togglePinned = note => {
    updateHealthData('medicalNotes', current =>
      saveMedicalNote(current, {...note, pinned: !note.pinned}),
    );
  };

  const deleteNote = note =>
    Alert.alert('Delete medical note?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          updateHealthData('medicalNotes', current =>
            removeMedicalNote(current, note.id),
          ),
      },
    ]);

  if (!hydrated) {
    return (
      <HealthTrackerLayout
        navigation={navigation}
        title="Medical notes"
        subtitle="Loading saved notes…">
        <ActivityIndicator color={theme.pink} />
      </HealthTrackerLayout>
    );
  }

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Medical notes"
      subtitle="Keep personal notes and clinician-provided instructions together.">
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {editingId ? 'Edit note' : 'Add a medical note'}
        </Text>
        <HealthInput
          label="Title"
          onChangeText={value => updateForm('title', value)}
          placeholder="e.g. Questions for next appointment"
          value={form.title}
        />
        <Text style={styles.label}>Category</Text>
        <View style={styles.chipWrap}>
          {MEDICAL_NOTE_CATEGORIES.map(category => {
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
        <Text style={styles.label}>Date</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Medical note date"
          maxDate={null}
          onChangeText={value => updateForm('date', value)}
          value={form.date}
        />
        <HealthInput
          label="Details"
          multiline
          maxLength={10000}
          onChangeText={value => updateForm('content', value)}
          placeholder="Record the information you want to keep"
          value={form.content}
        />
        <TouchableOpacity
          accessibilityRole="switch"
          accessibilityState={{checked: form.pinned}}
          onPress={() => updateForm('pinned', !form.pinned)}
          style={[styles.chip, form.pinned && styles.selectedChip]}>
          <Text
            style={[
              styles.chipText,
              form.pinned && styles.selectedChipText,
            ]}>
            {form.pinned ? 'Pinned to medical dashboard' : 'Pin important note'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={saveNote}
          style={styles.button}>
          <Text style={styles.buttonText}>
            {editingId ? 'Update note' : 'Save note'}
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

      <Text style={styles.sectionTitle}>Search notes</Text>
      <TextInput
        accessibilityLabel="Search medical notes"
        onChangeText={setQuery}
        placeholder="Search title, details, or category"
        keyboardAppearance={isDark ? 'dark' : 'light'}
        placeholderTextColor={theme.muted}
        style={styles.input}
        value={query}
      />
      <Text style={styles.sectionTitle}>Notes by date</Text>
      {notes.length ? (
        notes.map(note => (
          <MedicalRecordCard
            key={note.id}
            title={`${note.pinned ? '★ ' : ''}${note.title}`}
            subtitle={[
              formatDisplayDate(parseDate(note.date)),
              note.category,
            ].join(' · ')}
            details={note.content}
            onComplete={() => togglePinned(note)}
            completeLabel={note.pinned ? 'Unpin' : 'Pin'}
            onEdit={() => editNote(note)}
            onDelete={() => deleteNote(note)}
          />
        ))
      ) : (
        <HealthEmptyState
          title={query ? 'No matching notes' : 'No medical notes yet'}
          message="Your saved and pinned medical notes will appear here."
        />
      )}
    </HealthTrackerLayout>
  );
};

export default MedicalNotesScreen;
