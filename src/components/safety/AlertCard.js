// Red-flag alert cards shown in the AI chat (and from the symptom logger):
//   red     possible emergency: 108, doctor, family SMS, nearest hospital
//   amber   see a doctor today: doctor (+ BP log when relevant)
//   mental  self-harm related: Tele-MANAS 14416, 108, family
// Texts and numbers: src/config/redFlags.js.
import React, {useEffect} from 'react';
import {Pressable, StyleSheet, Text, Vibration, View} from 'react-native';
import {AlertCircle, AlertTriangle, HeartHandshake} from 'lucide-react-native';
import {ALERT_TEXT} from '../../config/redFlags';
import {useHealthData} from '../../state/HealthDataContext';
import {colors} from '../../theme/colors';
import {
  callAmbulance,
  callMentalHealthHelpline,
  dial,
  isCallablePhone,
  openNearestHospital,
  sendFamilyAlert,
} from '../../services/safety/emergencyActions';

// Alert colours are fixed safety colours, separate from the pink theme.
export const ALERT_COLORS = {
  red: {background: '#FFF1F1', border: '#E24B4A', solid: '#E24B4A', text: '#8A1F1E'},
  amber: {background: '#FFF8EC', border: '#EF9F27', solid: '#BA7517', text: '#7A4A0C'},
  mental: {background: colors.lavender, border: '#C58BC9', solid: colors.pink, text: '#5E2D62'},
};

const t = (entry, language) => (entry ? entry[language] || entry.en : '');

const ActionButton = ({label, onPress, tone, variant = 'outline'}) => {
  const palette = ALERT_COLORS[tone];
  const solid = variant === 'solid';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({pressed}) => [
        styles.button,
        solid
          ? {backgroundColor: palette.solid, borderColor: palette.solid}
          : {borderColor: palette.border, backgroundColor: colors.surface},
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.buttonText, {color: solid ? colors.surface : palette.text}]}>
        {label}
      </Text>
    </Pressable>
  );
};

// The 4 emergency actions (also used by the SOS sheet).
//   onAction(actionKey) is called after each tap (for the event log).
//   onAddContacts() opens the emergency-contacts setup.
export const EmergencyActions = ({
  language = 'en',
  symptoms = [],
  onAction = () => {},
  onAddContacts = () => {},
}) => {
  const {healthData} = useHealthData();
  const contacts = healthData.emergencyContacts || {};
  const text = ALERT_TEXT.red;
  const doctorReady = isCallablePhone(contacts.doctorPhone);
  const family = (contacts.family || []).filter(contact =>
    isCallablePhone(contact.phone),
  );

  return (
    <View style={styles.actions}>
      <ActionButton
        tone="red"
        variant="solid"
        label={t(text.call108, language)}
        onPress={() => {
          onAction('called108');
          callAmbulance();
        }}
      />
      {doctorReady ? (
        <ActionButton
          tone="red"
          label={
            contacts.doctorName
              ? t(text.callDoctor, language).replace('{name}', contacts.doctorName)
              : t(text.callDoctorNoName, language)
          }
          onPress={() => {
            onAction('calledDoctor');
            dial(contacts.doctorPhone);
          }}
        />
      ) : (
        <ActionButton
          tone="red"
          label={t(text.addDoctor, language)}
          onPress={() => onAddContacts('doctor')}
        />
      )}
      {family.length ? (
        <ActionButton
          tone="red"
          label={t(text.alertFamily, language)}
          onPress={() => {
            onAction('alertedFamily');
            sendFamilyAlert({
              contacts: family,
              userName: healthData.displayName || healthData.name,
              symptoms,
              language,
            });
          }}
        />
      ) : (
        <ActionButton
          tone="red"
          label={t(text.addFamily, language)}
          onPress={onAddContacts}
        />
      )}
      <ActionButton
        tone="red"
        label={t(text.hospital, language)}
        onPress={() => {
          onAction('openedHospital');
          openNearestHospital();
        }}
      />
    </View>
  );
};

const AlertCard = ({
  result,
  language = 'en',
  vibrateOnShow = false,
  onAction = () => {},
  onAddContacts = () => {},
  onLogBp,
}) => {
  const {healthData} = useHealthData();
  const contacts = healthData.emergencyContacts || {};
  const tone =
    result.level === 'amber' ? 'amber' : result.mentalHealth ? 'mental' : 'red';
  const palette = ALERT_COLORS[tone];

  // One haptic buzz when a red card first appears.
  useEffect(() => {
    if (vibrateOnShow && result.level === 'red') {
      Vibration.vibrate(400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Icon =
    tone === 'amber' ? AlertCircle : tone === 'mental' ? HeartHandshake : AlertTriangle;

  let title;
  let body;
  let footer;
  let buttons;

  if (tone === 'mental') {
    const text = ALERT_TEXT.mental;
    const familyContact = (contacts.family || []).find(contact =>
      isCallablePhone(contact.phone),
    );
    title = t(text.title, language);
    body = t(text.body, language);
    footer = t(text.footer, language);
    buttons = (
      <View style={styles.actions}>
        <ActionButton
          tone="mental"
          variant="solid"
          label={t(text.callHelpline, language)}
          onPress={() => {
            onAction('calledHelpline');
            callMentalHealthHelpline();
          }}
        />
        <ActionButton
          tone="mental"
          label={t(text.call108, language)}
          onPress={() => {
            onAction('called108');
            callAmbulance();
          }}
        />
        <ActionButton
          tone="mental"
          label={
            familyContact
              ? `${t(text.callFamily, language)} (${familyContact.name || familyContact.relation || familyContact.phone})`
              : t(text.addFamily, language)
          }
          onPress={() => {
            if (familyContact) {
              onAction('calledFamily');
              dial(familyContact.phone);
            } else {
              onAddContacts('family');
            }
          }}
        />
      </View>
    );
  } else if (tone === 'amber') {
    const text = ALERT_TEXT.amber;
    const doctorReady = isCallablePhone(contacts.doctorPhone);
    const showBpLog =
      typeof onLogBp === 'function' &&
      (result.categoryIds || []).some(id =>
        ['headache_swelling', 'severe_headache'].includes(id),
      );
    title = t(text.title, language);
    body = result.reason;
    footer = t(text.footer, language);
    buttons = (
      <View style={styles.actions}>
        <ActionButton
          tone="amber"
          variant="solid"
          label={
            !doctorReady
              ? t(text.addDoctor, language)
              : contacts.doctorName
              ? t(text.callDoctor, language).replace('{name}', contacts.doctorName)
              : t(text.callDoctorNoName, language)
          }
          onPress={() => {
            if (doctorReady) {
              onAction('calledDoctor');
              dial(contacts.doctorPhone);
            } else {
              onAddContacts('doctor');
            }
          }}
        />
        {showBpLog ? (
          <ActionButton
            tone="amber"
            label={t(text.logBp, language)}
            onPress={() => {
              onAction('loggedBp');
              onLogBp();
            }}
          />
        ) : null}
      </View>
    );
  } else {
    const text = ALERT_TEXT.red;
    title = t(text.title, language);
    body = `${result.reason} ${t(text.urge, language)}`;
    footer = t(text.footer, language);
    buttons = (
      <EmergencyActions
        language={language}
        symptoms={result.matchedSymptoms}
        onAction={onAction}
        onAddContacts={onAddContacts}
      />
    );
  }

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.card,
        {backgroundColor: palette.background, borderColor: palette.border},
      ]}>
      <View style={styles.header}>
        <Icon size={22} color={palette.border} />
        <Text style={[styles.title, {color: palette.text}]}>{title}</Text>
      </View>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {buttons}
      <Text style={styles.footer}>{footer}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  header: {flexDirection: 'row', alignItems: 'center', gap: 8},
  title: {flex: 1, fontSize: 16, fontWeight: '800'},
  body: {color: colors.ink, fontSize: 14, lineHeight: 20, marginTop: 8},
  actions: {gap: 8, marginTop: 12},
  button: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  buttonText: {fontSize: 14, fontWeight: '700', textAlign: 'center'},
  pressed: {opacity: 0.85},
  footer: {color: colors.muted, fontSize: 11, marginTop: 10, textAlign: 'center'},
});

export default AlertCard;
