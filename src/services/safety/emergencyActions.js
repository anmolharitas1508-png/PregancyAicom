// Phone dialer, SMS and maps actions used by the red-flag alert cards and
// the SOS button. Numbers and texts come from src/config/redFlags.js.
import {Alert, Linking, Platform} from 'react-native';
import {
  ALERT_TEXT,
  HELPLINES,
  NEAREST_HOSPITAL_QUERY,
} from '../../config/redFlags';

const digitsOf = phone => String(phone || '').replace(/[^\d+]/g, '');

// A number the dialer can use: optional +, then 3–15 digits (108 counts).
export const isCallablePhone = phone => /^\+?\d{3,15}$/.test(digitsOf(phone));

const open = async (url, fallbackMessage) => {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    Alert.alert('Could not open', fallbackMessage);
    return false;
  }
};

export const dial = phone =>
  open(`tel:${digitsOf(phone)}`, `Please dial ${phone} from your phone app.`);

export const callAmbulance = () => dial(HELPLINES.ambulance);
export const callMentalHealthHelpline = () => dial(HELPLINES.mentalHealth);

export const openNearestHospital = () =>
  open(
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      NEAREST_HOSPITAL_QUERY,
    )}`,
    'Open Google Maps and search for a maternity hospital near you.',
  );

export const familyAlertMessage = ({userName, symptoms, language = 'en'}) =>
  (ALERT_TEXT.familySms[language] || ALERT_TEXT.familySms.en)
    .replace('{name}', userName || (language === 'hi' ? 'Aapki family member' : 'Your family member'))
    .replace(
      '{symptoms}',
      symptoms && symptoms.length
        ? symptoms.join(', ')
        : language === 'hi'
        ? 'emergency'
        : 'an emergency',
    );

// Opens the SMS app with every family contact as a recipient and the alert
// text filled in. She still taps Send (apps cannot send SMS silently).
export const sendFamilyAlert = ({contacts, userName, symptoms, language}) => {
  const numbers = (contacts || [])
    .map(contact => digitsOf(contact.phone))
    .filter(isCallablePhone);
  if (!numbers.length) {
    return Promise.resolve(false);
  }
  const body = encodeURIComponent(
    familyAlertMessage({userName, symptoms, language}),
  );
  const separator = Platform.OS === 'ios' ? '&' : '?';
  return open(
    `sms:${numbers.join(',')}${separator}body=${body}`,
    'Please message your family from your SMS app.',
  );
};
