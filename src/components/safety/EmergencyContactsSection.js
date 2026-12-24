// Profile → "Emergency Contacts": doctor, hospital, and 1–3 family
// contacts. Used by the red alert card and the SOS button. Saved on the
// phone with the user's health data as she types.
import React from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {Plus, X} from 'lucide-react-native';
import {useHealthData} from '../../state/HealthDataContext';
import {MAX_FAMILY_CONTACTS} from '../../utils/profileHealthData';
import {isCallablePhone} from '../../services/safety/emergencyActions';
import {colors} from '../../theme/colors';

const phoneError = phone =>
  phone.trim() && !isCallablePhone(phone)
    ? 'Enter a valid phone number, e.g. +919876543210.'
    : '';

const Field = ({label, value, onChangeText, error, ...props}) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={colors.muted}
      style={[styles.input, error ? styles.inputError : null]}
      value={value}
      onChangeText={onChangeText}
      {...props}
    />
    {error ? <Text style={styles.error}>{error}</Text> : null}
  </View>
);

const EmergencyContactsSection = ({embedded = false}) => {
  const {healthData, updateHealthData} = useHealthData();
  const contacts = healthData.emergencyContacts || {
    doctorName: '',
    doctorPhone: '',
    hospitalName: '',
    family: [],
  };

  const update = changes =>
    updateHealthData('emergencyContacts', current => ({
      ...(current || contacts),
      ...changes,
    }));
  const updateFamily = (index, changes) =>
    update({
      family: contacts.family.map((contact, i) =>
        i === index ? {...contact, ...changes} : contact,
      ),
    });

  return (
    <View style={[styles.card, embedded && styles.embeddedCard]}>
      <Text style={styles.title}>Emergency Contacts</Text>
      <Text style={styles.subtitle}>
        Used by the SOS button and safety alerts. 108 always works, even
        without these.
      </Text>

      <Field
        label="Doctor name"
        placeholder="e.g. Dr. Mehta"
        value={contacts.doctorName}
        onChangeText={doctorName => update({doctorName})}
      />
      <Field
        label="Doctor phone"
        placeholder="+91…"
        keyboardType="phone-pad"
        value={contacts.doctorPhone}
        error={phoneError(contacts.doctorPhone)}
        onChangeText={doctorPhone => update({doctorPhone})}
      />
      <Field
        label="Hospital name (optional)"
        placeholder="Where you plan to deliver"
        value={contacts.hospitalName}
        onChangeText={hospitalName => update({hospitalName})}
      />

      <Text style={[styles.label, styles.familyHeading]}>
        Family contacts (up to {MAX_FAMILY_CONTACTS})
      </Text>
      {contacts.family.map((contact, index) => (
        <View key={index} style={styles.familyCard}>
          <View style={styles.familyHeader}>
            <Text style={styles.familyTitle}>Contact {index + 1}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove contact ${index + 1}`}
              hitSlop={8}
              onPress={() =>
                update({family: contacts.family.filter((_, i) => i !== index)})
              }>
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>
          <Field
            label="Name"
            placeholder="e.g. Rahul"
            value={contact.name}
            onChangeText={name => updateFamily(index, {name})}
          />
          <Field
            label="Phone"
            placeholder="+91…"
            keyboardType="phone-pad"
            value={contact.phone}
            error={phoneError(contact.phone)}
            onChangeText={phone => updateFamily(index, {phone})}
          />
          <Field
            label="Relation"
            placeholder="e.g. Husband, Mother"
            value={contact.relation}
            onChangeText={relation => updateFamily(index, {relation})}
          />
        </View>
      ))}
      {contacts.family.length < MAX_FAMILY_CONTACTS ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            update({
              family: [...contacts.family, {name: '', phone: '', relation: ''}],
            })
          }
          style={({pressed}) => [styles.addButton, pressed && styles.pressed]}>
          <Plus size={18} color={colors.pink} />
          <Text style={styles.addText}>Add family contact</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginTop: 16,
  },
  embeddedCard: {
    borderRadius: 14,
    marginTop: 10,
  },
  title: {color: colors.ink, fontSize: 18, fontWeight: '800'},
  subtitle: {color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 4, marginBottom: 8},
  field: {marginTop: 10},
  label: {color: colors.ink, fontSize: 14, fontWeight: '600', marginBottom: 6},
  input: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    color: colors.ink,
    fontSize: 14,
  },
  inputError: {borderColor: colors.error},
  error: {color: colors.error, fontSize: 12, marginTop: 4},
  familyHeading: {marginTop: 16},
  familyCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
    backgroundColor: colors.background,
  },
  familyHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  familyTitle: {color: colors.ink, fontWeight: '700'},
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.pink,
    marginTop: 12,
  },
  pressed: {backgroundColor: colors.palePink},
  addText: {color: colors.pink, fontWeight: '700'},
});

export default EmergencyContactsSection;
