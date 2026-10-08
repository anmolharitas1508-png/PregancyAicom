import React, {useState} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const colors = {
  background: '#FFF8FC',
  surface: '#FFFFFF',
  ink: '#17131A',
  muted: '#817783',
  pink: '#D85A7F',
  palePink: '#FDE3EC',
  border: '#F0E7ED',
  green: '#438C6A',
};

const Page = ({navigation, title, subtitle, children}) => (
  <SafeAreaView style={styles.container}>
    <ScrollView
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => navigation.goBack()}
        style={styles.backButton}>
        <Text style={styles.backText}>‹  Back</Text>
      </TouchableOpacity>
      <Text style={styles.pageTitle}>{title}</Text>
      <Text style={styles.pageSubtitle}>{subtitle}</Text>
      {children}
    </ScrollView>
  </SafeAreaView>
);

const SectionTitle = ({children}) => (
  <Text style={styles.sectionTitle}>{children}</Text>
);

const PrimaryButton = ({title, onPress, disabled = false}) => (
  <TouchableOpacity
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={[styles.primaryButton, disabled && styles.disabledButton]}>
    <Text style={styles.primaryButtonText}>{title}</Text>
  </TouchableOpacity>
);

const Choice = ({label, selected, onPress}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityState={{selected}}
    onPress={onPress}
    style={[styles.choice, selected && styles.selectedChoice]}>
    <Text style={[styles.choiceText, selected && styles.selectedChoiceText]}>
      {label}
    </Text>
  </TouchableOpacity>
);

export const CycleScreen = ({navigation}) => (
  <Page
    navigation={navigation}
    title="Your cycle"
    subtitle="A clear view of your cycle and what may be coming next.">
    <View style={styles.cycleCard}>
      <Text style={styles.cardEyebrow}>CURRENT CYCLE</Text>
      <Text style={styles.cycleDay}>Day 12</Text>
      <Text style={styles.cardSupporting}>Your cycle is in the follicular phase.</Text>
      <View style={styles.cycleTrack}>
        <View style={[styles.cycleSegment, styles.periodSegment]} />
        <View style={[styles.cycleSegment, styles.follicularSegment]} />
        <View style={[styles.cycleSegment, styles.ovulationSegment]} />
        <View style={[styles.cycleSegment, styles.lutealSegment]} />
      </View>
      <View style={styles.phaseLegend}>
        <Text style={styles.legendText}>Period</Text>
        <Text style={styles.legendText}>Follicular</Text>
        <Text style={styles.legendText}>Ovulation</Text>
        <Text style={styles.legendText}>Luteal</Text>
      </View>
    </View>

    <SectionTitle>Cycle details</SectionTitle>
    <View style={styles.statsRow}>
      <View style={styles.statCard}>
        <Text style={styles.statValue}>Oct 14</Text>
        <Text style={styles.statLabel}>Next period</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statValue}>28 days</Text>
        <Text style={styles.statLabel}>Average cycle</Text>
      </View>
    </View>
    <View style={styles.infoCard}>
      <Text style={styles.infoTitle}>Cycle predictions are estimates</Text>
      <Text style={styles.infoText}>
        Your cycle can vary. Keep logging period dates to make future estimates more useful.
      </Text>
    </View>
    <PrimaryButton
      title="Log period"
      onPress={() => navigation.navigate('LogPeriod')}
    />
  </Page>
);

const moods = [
  {label: 'Happy', icon: '😊'},
  {label: 'Calm', icon: '😌'},
  {label: 'Okay', icon: '🙂'},
  {label: 'Low', icon: '😔'},
  {label: 'Anxious', icon: '😟'},
  {label: 'Irritable', icon: '😣'},
];

export const MoodScreen = ({navigation}) => {
  const [selectedMood, setSelectedMood] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  return (
    <Page
      navigation={navigation}
      title="Mood check-in"
      subtitle="Take a moment to notice how you are feeling today.">
      <SectionTitle>Choose a mood</SectionTitle>
      <View style={styles.moodGrid}>
        {moods.map(mood => {
          const selected = selectedMood === mood.label;
          return (
            <TouchableOpacity
              key={mood.label}
              accessibilityRole="button"
              accessibilityState={{selected}}
              onPress={() => {
                setSelectedMood(mood.label);
                setSaved(false);
              }}
              style={[styles.moodOption, selected && styles.selectedMoodOption]}>
              <Text style={styles.moodEmoji}>{mood.icon}</Text>
              <Text style={styles.moodLabel}>{mood.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionTitle>Add a note</SectionTitle>
      <TextInput
        multiline
        onChangeText={text => {
          setNote(text);
          setSaved(false);
        }}
        placeholder="Anything you want to remember about today?"
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.multilineInput]}
        textAlignVertical="top"
        value={note}
      />
      {saved && <Text style={styles.successText}>Mood check-in saved.</Text>}
      <PrimaryButton
        title="Save mood"
        disabled={!selectedMood}
        onPress={() => setSaved(true)}
      />
    </Page>
  );
};

const symptomOptions = ['Cramps', 'Headache', 'Nausea', 'Fatigue', 'Bloating', 'Tenderness'];
const severityOptions = ['Mild', 'Moderate', 'Severe'];

export const SymptomsScreen = ({navigation}) => {
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [severity, setSeverity] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  const toggleSymptom = symptom => {
    setSelectedSymptoms(current =>
      current.includes(symptom)
        ? current.filter(item => item !== symptom)
        : [...current, symptom],
    );
    setSaved(false);
  };

  return (
    <Page
      navigation={navigation}
      title="Symptom log"
      subtitle="Track symptoms to notice patterns over time.">
      <SectionTitle>What are you experiencing?</SectionTitle>
      <View style={styles.choiceWrap}>
        {symptomOptions.map(symptom => (
          <Choice
            key={symptom}
            label={symptom}
            selected={selectedSymptoms.includes(symptom)}
            onPress={() => toggleSymptom(symptom)}
          />
        ))}
      </View>

      <SectionTitle>How strong is it?</SectionTitle>
      <View style={styles.choiceWrap}>
        {severityOptions.map(option => (
          <Choice
            key={option}
            label={option}
            selected={severity === option}
            onPress={() => {
              setSeverity(option);
              setSaved(false);
            }}
          />
        ))}
      </View>

      <SectionTitle>Notes</SectionTitle>
      <TextInput
        multiline
        onChangeText={text => {
          setNote(text);
          setSaved(false);
        }}
        placeholder="Add details, if helpful"
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.multilineInput]}
        textAlignVertical="top"
        value={note}
      />
      {saved && <Text style={styles.successText}>Symptom entry saved.</Text>}
      <PrimaryButton
        title="Save symptoms"
        disabled={!selectedSymptoms.length || !severity}
        onPress={() => setSaved(true)}
      />
    </Page>
  );
};

export const AppointmentScreen = ({navigation}) => {
  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [appointments, setAppointments] = useState([]);

  const addAppointment = () => {
    setAppointments(current => [
      ...current,
      {id: `${Date.now()}`, doctor: doctor.trim() || 'Appointment', date, time, location},
    ]);
    setDoctor('');
    setDate('');
    setTime('');
    setLocation('');
  };

  return (
    <Page
      navigation={navigation}
      title="Appointments"
      subtitle="Keep your upcoming care visits together in one place.">
      <SectionTitle>Add an appointment</SectionTitle>
      <Text style={styles.inputLabel}>Provider or appointment</Text>
      <TextInput
        onChangeText={setDoctor}
        placeholder="e.g. Prenatal checkup"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={doctor}
      />
      <View style={styles.inputRow}>
        <View style={styles.inputColumn}>
          <Text style={styles.inputLabel}>Date</Text>
          <TextInput
            onChangeText={setDate}
            placeholder="MM/DD/YYYY"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={date}
          />
        </View>
        <View style={styles.inputColumn}>
          <Text style={styles.inputLabel}>Time</Text>
          <TextInput
            onChangeText={setTime}
            placeholder="10:30 AM"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={time}
          />
        </View>
      </View>
      <Text style={styles.inputLabel}>Location (optional)</Text>
      <TextInput
        onChangeText={setLocation}
        placeholder="Clinic or address"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={location}
      />
      <PrimaryButton title="Add appointment" onPress={addAppointment} />

      <SectionTitle>Upcoming</SectionTitle>
      {appointments.length === 0 ? (
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>No appointments added yet.</Text>
        </View>
      ) : (
        appointments.map(appointment => (
          <View key={appointment.id} style={styles.listCard}>
            <Text style={styles.listTitle}>{appointment.doctor}</Text>
            <Text style={styles.listSubtitle}>
              {[appointment.date, appointment.time, appointment.location]
                .filter(Boolean)
                .join(' · ') || 'Date and time not set'}
            </Text>
          </View>
        ))
      )}
    </Page>
  );
};

export const LogPeriodScreen = ({navigation}) => {
  const [flow, setFlow] = useState('');
  const [periodStarted, setPeriodStarted] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <Page
      navigation={navigation}
      title="Log period"
      subtitle="Record your period to keep your cycle history up to date.">
      <View style={styles.dateCard}>
        <Text style={styles.cardEyebrow}>PERIOD START DATE</Text>
        <Text style={styles.dateValue}>Today</Text>
        <Text style={styles.cardSupporting}>You can update the date later.</Text>
      </View>

      <SectionTitle>Flow today</SectionTitle>
      <View style={styles.choiceWrap}>
        {['Light', 'Medium', 'Heavy'].map(option => (
          <Choice
            key={option}
            label={option}
            selected={flow === option}
            onPress={() => {
              setFlow(option);
              setSaved(false);
            }}
          />
        ))}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{selected: periodStarted}}
        onPress={() => {
          setPeriodStarted(value => !value);
          setSaved(false);
        }}
        style={styles.checkRow}>
        <View style={[styles.checkbox, periodStarted && styles.checkboxSelected]}>
          {periodStarted && <Text style={styles.checkboxMark}>✓</Text>}
        </View>
        <Text style={styles.checkLabel}>My period has started</Text>
      </TouchableOpacity>
      {saved && <Text style={styles.successText}>Period entry saved.</Text>}
      <PrimaryButton
        title="Save period"
        disabled={!periodStarted || !flow}
        onPress={() => setSaved(true)}
      />
    </Page>
  );
};

const initialMedicines = [
  {id: 'prenatal', name: 'Prenatal vitamin', time: 'Morning', taken: true},
  {id: 'iron', name: 'Iron supplement', time: 'With lunch', taken: true},
  {id: 'folic-acid', name: 'Folic acid', time: 'Evening', taken: false},
];

export const MedicinesScreen = ({navigation}) => {
  const [medicines, setMedicines] = useState(initialMedicines);
  const [newMedicine, setNewMedicine] = useState('');

  const toggleMedicine = id => {
    setMedicines(current =>
      current.map(medicine =>
        medicine.id === id ? {...medicine, taken: !medicine.taken} : medicine,
      ),
    );
  };

  const addMedicine = () => {
    const name = newMedicine.trim();
    if (!name) {
      return;
    }
    setMedicines(current => [
      ...current,
      {id: `${Date.now()}`, name, time: 'No reminder set', taken: false},
    ]);
    setNewMedicine('');
  };

  const takenCount = medicines.filter(medicine => medicine.taken).length;

  return (
    <Page
      navigation={navigation}
      title="Medicines"
      subtitle="Track the medicines you take and your daily reminders.">
      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>Today's progress</Text>
          <Text style={styles.progressCount}>{takenCount}/{medicines.length}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {width: `${medicines.length ? (takenCount / medicines.length) * 100 : 0}%`},
            ]}
          />
        </View>
      </View>

      <SectionTitle>Daily schedule</SectionTitle>
      {medicines.map(medicine => (
        <TouchableOpacity
          key={medicine.id}
          accessibilityRole="checkbox"
          accessibilityState={{checked: medicine.taken}}
          onPress={() => toggleMedicine(medicine.id)}
          style={styles.medicineRow}>
          <View style={[styles.checkbox, medicine.taken && styles.checkboxSelected]}>
            {medicine.taken && <Text style={styles.checkboxMark}>✓</Text>}
          </View>
          <View style={styles.medicineCopy}>
            <Text style={styles.listTitle}>{medicine.name}</Text>
            <Text style={styles.listSubtitle}>{medicine.time}</Text>
          </View>
          <Text style={medicine.taken ? styles.takenLabel : styles.dueLabel}>
            {medicine.taken ? 'Taken' : 'Due'}
          </Text>
        </TouchableOpacity>
      ))}

      <SectionTitle>Add a medicine</SectionTitle>
      <TextInput
        onChangeText={setNewMedicine}
        onSubmitEditing={addMedicine}
        placeholder="Medicine name"
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        style={styles.input}
        value={newMedicine}
      />
      <PrimaryButton title="Add medicine" onPress={addMedicine} />
      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          Follow the instructions provided by your healthcare professional for each medicine.
        </Text>
      </View>
    </Page>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pageContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 36,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingRight: 16,
    marginBottom: 16,
  },
  backText: {
    color: colors.pink,
    fontSize: 16,
    fontWeight: '700',
  },
  pageTitle: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: '800',
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 24,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 12,
  },
  cycleCard: {
    backgroundColor: colors.palePink,
    borderRadius: 20,
    padding: 20,
  },
  cardEyebrow: {
    color: colors.pink,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cycleDay: {
    color: colors.ink,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
  },
  cardSupporting: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  cycleTrack: {
    height: 9,
    borderRadius: 8,
    flexDirection: 'row',
    overflow: 'hidden',
    marginTop: 24,
  },
  cycleSegment: {
    flex: 1,
  },
  periodSegment: {
    backgroundColor: '#D87C91',
  },
  follicularSegment: {
    backgroundColor: '#EAB7C3',
  },
  ovulationSegment: {
    backgroundColor: '#83B99C',
  },
  lutealSegment: {
    backgroundColor: '#E8C98E',
  },
  phaseLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  legendText: {
    color: colors.muted,
    fontSize: 9,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  statValue: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 18,
  },
  infoTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  infoText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  primaryButton: {
    minHeight: 50,
    backgroundColor: colors.pink,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  moodOption: {
    width: '31%',
    minHeight: 94,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
  },
  selectedMoodOption: {
    borderColor: colors.pink,
    backgroundColor: colors.palePink,
  },
  moodEmoji: {
    fontSize: 29,
  },
  moodLabel: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 104,
    paddingTop: 13,
  },
  choiceWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selectedChoice: {
    backgroundColor: colors.palePink,
    borderColor: colors.pink,
  },
  choiceText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  selectedChoiceText: {
    color: colors.pink,
  },
  successText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 14,
  },
  inputLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 7,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  inputColumn: {
    flex: 1,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  listTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  listSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  dateCard: {
    backgroundColor: colors.palePink,
    borderRadius: 18,
    padding: 19,
  },
  dateValue: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#C9BEC8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: colors.green,
    backgroundColor: colors.green,
  },
  checkboxMark: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '800',
  },
  checkLabel: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
  },
  progressCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 17,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  progressCount: {
    color: colors.pink,
    fontSize: 14,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 6,
    backgroundColor: '#F2EAF0',
    marginTop: 13,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: colors.green,
  },
  medicineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 9,
  },
  medicineCopy: {
    flex: 1,
    marginLeft: 12,
  },
  takenLabel: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '700',
  },
  dueLabel: {
    color: colors.pink,
    fontSize: 12,
    fontWeight: '700',
  },
});
