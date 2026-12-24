import React, { useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Phone, Siren, Stethoscope, UsersRound } from 'lucide-react-native';
import { CenteredDialog } from '../CenteredDialog';
import { ALERT_TEXT } from '../../config/redFlags';
import { useSafetyEvents } from '../../hooks/useSafetyEvents';
import { useHealthData } from '../../state/HealthDataContext';
import { colors } from '../../theme/colors';
import { isCallablePhone } from '../../services/safety/emergencyActions';
import { MAX_FAMILY_CONTACTS } from '../../utils/profileHealthData';
import { ALERT_COLORS, EmergencyActions } from './AlertCard';

const SosButton = ({ language = 'en' }) => {
  const [open, setOpen] = useState(false);
  const [contactType, setContactType] = useState(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelation, setContactRelation] = useState('');
  const { healthData, updateHealthData } = useHealthData();
  const { logSafetyEvent, recordAction } = useSafetyEvents();
  const eventId = useRef(null);
  const isHindi = language === 'hi';
  const isDoctor = contactType === 'doctor';
  const contactTitle = isDoctor
    ? isHindi
      ? 'Doctor ka number add karein'
      : 'Add doctor number'
    : isHindi
    ? 'Family contact add karein'
    : 'Add family contact';

  const close = () => {
    setOpen(false);
    eventId.current = null;
  };

  const openContactForm = type => {
    const contacts = healthData.emergencyContacts || {};
    const incompleteFamilyContact = (contacts.family || []).find(
      contact => !isCallablePhone(contact.phone),
    );
    const existingContact =
      type === 'doctor'
        ? {
            name: contacts.doctorName,
            phone: contacts.doctorPhone,
            relation: '',
          }
        : incompleteFamilyContact || {};

    setContactName(existingContact.name || '');
    setContactPhone(existingContact.phone || '');
    setContactRelation(existingContact.relation || '');
    close();
    setContactType(type);
  };

  const closeContactForm = () => setContactType(null);

  const saveContact = () => {
    const phone = contactPhone.trim();
    if (!isCallablePhone(phone)) {
      Alert.alert(
        isHindi ? 'Valid number daalein' : 'Enter a valid phone number',
        isHindi
          ? 'Call kiya ja sakne wala phone number daalein.'
          : 'Please add a callable phone number.',
      );
      return;
    }

    const name = contactName.trim();
    const relation = contactRelation.trim();
    if (contactType === 'doctor') {
      updateHealthData('emergencyContacts', current => ({
        ...(current || {}),
        doctorName: name,
        doctorPhone: phone,
      }));
    } else {
      const family = healthData.emergencyContacts?.family || [];
      const hasIncompleteContact = family.some(
        contact => !isCallablePhone(contact.phone),
      );
      if (!hasIncompleteContact && family.length >= MAX_FAMILY_CONTACTS) {
        Alert.alert(
          isHindi ? 'Family contacts bhar chuke hain' : 'Family contacts full',
          isHindi
            ? `Aap ${MAX_FAMILY_CONTACTS} family contacts tak save kar sakte hain.`
            : `You can save up to ${MAX_FAMILY_CONTACTS} family contacts.`,
        );
        return;
      }

      updateHealthData('emergencyContacts', current => {
        const nextFamily = [...(current?.family || [])];
        const incompleteIndex = nextFamily.findIndex(
          contact => !isCallablePhone(contact.phone),
        );
        const contact = { name, phone, relation };
        if (incompleteIndex >= 0) {
          nextFamily[incompleteIndex] = {
            ...nextFamily[incompleteIndex],
            ...contact,
          };
        } else {
          nextFamily.push(contact);
        }
        return { ...(current || {}), family: nextFamily };
      });
    }

    closeContactForm();
  };

  const handleAction = action => {
    if (!eventId.current) {
      eventId.current = logSafetyEvent(
        { level: 'red', matchedSymptoms: ['SOS'], mentalHealth: false },
        { source: 'sos', message: 'SOS button' },
      );
    }
    recordAction(eventId.current, action);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="SOS emergency help"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      >
        <Text style={styles.fabText}>SOS</Text>
      </Pressable>

      <CenteredDialog
        visible={open}
        onClose={close}
        BadgeIcon={Siren}
        badgeColor={ALERT_COLORS.red.solid}
        title={language === 'hi' ? 'Emergency madad' : 'Emergency help'}
        titleColor={ALERT_COLORS.red.text}
        closeLabel={language === 'hi' ? 'Band karein' : 'Close'}
      >
        <View style={styles.actions}>
          <EmergencyActions
            language={language}
            onAction={handleAction}
            onAddContacts={openContactForm}
          />
        </View>
        <Text style={styles.footer}>
          {ALERT_TEXT.red.footer[language] || ALERT_TEXT.red.footer.en}
        </Text>
      </CenteredDialog>

      <CenteredDialog
        visible={Boolean(contactType)}
        onClose={closeContactForm}
        BadgeIcon={contactType === 'doctor' ? Stethoscope : UsersRound}
        badgeColor={ALERT_COLORS.red.solid}
        title={contactTitle}
        titleColor={ALERT_COLORS.red.text}
        closeLabel={language === 'hi' ? 'Band karein' : 'Cancel'}
      >
        <View style={styles.contactForm}>
          <TextInput
            accessibilityLabel={isDoctor ? 'Doctor name' : 'Name'}
            onChangeText={setContactName}
            placeholder={
              isDoctor
                ? isHindi
                  ? 'Doctor ka naam (optional)'
                  : 'Doctor name (optional)'
                : isHindi
                ? 'Naam'
                : 'Name'
            }
            placeholderTextColor={colors.muted}
            style={styles.contactInput}
            value={contactName}
          />
          <View style={styles.phoneInput}>
            <Phone size={18} color={colors.muted} />
            <TextInput
              accessibilityLabel="Phone number"
              keyboardType="phone-pad"
              onChangeText={setContactPhone}
              placeholder={isHindi ? 'Phone number daalein' : 'Phone number'}
              placeholderTextColor={colors.muted}
              style={styles.phoneField}
              value={contactPhone}
            />
          </View>
          {!isDoctor ? (
            <TextInput
              accessibilityLabel="Relation"
              onChangeText={setContactRelation}
              placeholder={
                isHindi ? 'Rishta (optional)' : 'Relation (optional)'
              }
              placeholderTextColor={colors.muted}
              style={styles.contactInput}
              value={contactRelation}
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isHindi ? 'Contact save karein' : 'Save contact'}
            onPress={saveContact}
            style={({ pressed }) => [
              styles.saveContactButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.saveContactText}>
              {isHindi ? 'Contact save karein' : 'Save contact'}
            </Text>
          </Pressable>
        </View>
      </CenteredDialog>
    </>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ALERT_COLORS.red.solid,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
    shadowColor: ALERT_COLORS.red.solid,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  pressed: { opacity: 0.85 },
  fabText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  actions: { marginTop: 8 },
  footer: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 12,
    textAlign: 'center',
  },
  contactForm: { gap: 10, marginTop: 16 },
  contactInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    color: colors.ink,
    fontSize: 15,
  },
  phoneInput: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  phoneField: { flex: 1, color: colors.ink, fontSize: 15 },
  saveContactButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: ALERT_COLORS.red.solid,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveContactText: { color: colors.surface, fontSize: 15, fontWeight: '700' },
});

export default SosButton;
