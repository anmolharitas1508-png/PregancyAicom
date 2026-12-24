import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {SvgXml} from 'react-native-svg';
import AppIcon from '../components/AppIcon';
import {featureIcons} from '../assets/icons/featureIcons';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';
import {
  acceptLegalDocument,
  getLegalAcceptances,
  getLegalDocument,
} from '../services/api/legalService';

const legalStatusLabel = acceptance => {
  if (!acceptance) {
    return 'Status unavailable';
  }
  if (acceptance.up_to_date) {
    return 'Up to date';
  }
  return acceptance.accepted_version
    ? 'A newer version is available'
    : 'Not accepted';
};

const acceptedAtLabel = value => {
  if (!value) {
    return 'Not accepted';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
};

const screenContent = {
  Cycle: {
    title: 'Cycle & Period',
    description: 'Review your cycle, period dates, and upcoming predictions.',
    icon: 'flower',
    detail: 'Cycle day 12',
    supportingText: 'Your next period estimate will appear here after you log a period.',
  },
  Medicines: {
    title: 'Medicines',
    description: 'Keep track of your daily medicines and reminders.',
    detail: '2 of 3 medicines logged',
    supportingText: 'Your medicine schedule will appear here.',
  },
  Mood: {
    title: 'Mood',
    description: 'Check in with how you are feeling today.',
    icon: 'moodHappy',
    detail: 'Feeling okay today',
    supportingText: 'Your mood history will appear here.',
  },
  Symptoms: {
    title: 'Symptoms',
    description: 'Record symptoms and follow changes over time.',
    icon: 'notes',
    detail: '1 symptom logged',
    supportingText: 'Your symptom history will appear here.',
  },
  Appointment: {
    title: 'Appointments',
    description: 'Keep upcoming health appointments in one place.',
    icon: 'calendar',
    detail: 'Thursday · 10:30 AM',
    supportingText: 'Your appointment details will appear here.',
  },
  LogPeriod: {
    title: 'Log Period',
    description: 'Record a period start or update your cycle dates.',
    detail: 'Period tracking',
    supportingText: 'Your period entries will appear here.',
  },
  Pregnancy: {
    title: 'Pregnancy',
    description: 'Follow your pregnancy journey and health updates.',
    detail: 'Week 18',
    supportingText: 'Pregnancy updates will appear here.',
  },
  Recovery: {
    title: 'Recovery',
    description: 'Follow recovery, mood, and postpartum health.',
    detail: 'Recovery day 24',
    supportingText: 'Your recovery updates will appear here.',
  },
  Timeline: {
    title: 'Timeline',
    description: 'See your health updates and milestones over time.',
    icon: 'calendar',
    detail: 'Your health timeline',
    supportingText: 'Cycle, mood, and symptom updates will appear here.',
  },
  Tools: {
    title: 'Tools',
    description: 'Find helpful tools for your health journey.',
    icon: 'tools',
    detail: 'Health tools',
    supportingText: 'Your available tools will appear here.',
  },
  Journal: {
    title: 'Journal',
    description: 'Write down notes and reflections about your health.',
    icon: 'book',
    detail: 'Your journal',
    supportingText: 'Your journal entries will appear here.',
  },
  Profile: {
    title: 'Profile',
    description: 'View and manage your profile and preferences.',
    icon: 'profile',
    detail: 'Your profile',
    supportingText: 'Your account details will appear here.',
  },
  Insight: {
    title: 'Today’s Insight',
    description: 'Understand patterns in your cycle and daily health.',
    icon: 'insight',
    detail: 'Keep tracking your health',
    supportingText: 'More personalized insights will appear here.',
  },
  PeriodEducation: {
    title: 'Periods: the basics',
    description: 'A gentle guide to menstrual cycles and period care.',
    icon: 'library',
    detail: 'Every cycle is different',
    supportingText:
      'A menstrual cycle is counted from the first day of one period to the first day of the next. Bleeding, cramps, and cycle timing can vary. Track dates and symptoms if it helps you; contact a trusted adult or clinician if you are worried.',
  },
  PubertyEducation: {
    title: 'Growing through puberty',
    description: 'Changes can happen at different times and in different ways.',
    icon: 'fertile',
    detail: 'Your body, your pace',
    supportingText:
      'Puberty may bring changes to periods, skin, body shape, mood, and growth. There is no single schedule that fits everyone. A trusted adult or healthcare professional can answer personal questions.',
  },
  HelpCenter: {
    title: 'Help Center',
    description: 'Helpful information for using PregnancyAico.',
    detail: 'Need help?',
    supportingText:
      'Your health logs and life-stage preference are saved on this device. Use Profile → Settings & life stage to switch between Teenager, Trying to Conceive, Pregnancy, and Postpartum without creating a new profile. For medical advice, contact a qualified healthcare professional. This demo does not have a connected support team or online account service.',
  },
  PrivacyPolicy: {
    title: 'Privacy Policy',
    description: 'How this demo app currently handles information.',
    detail: 'On-device storage',
    supportingText:
      'Health entries and preferences are stored locally on this device using app storage. They are not synced to a server by this demo. Deleting local account data removes the saved app health data from this device. Profile name, email, and photo fields are currently for the current screen session and are not saved as an online account. Avoid entering information on a shared or untrusted device.',
  },
  TermsOfService: {
    title: 'Terms of Service',
    description: 'Important information about using this demo app.',
    detail: 'Educational use only',
    supportingText:
      'PregnancyAico is a tracking and educational demo, not a medical provider. Cycle and pregnancy dates are estimates and must not replace professional advice, diagnosis, or treatment. Do not use fertility estimates as contraception. In an emergency, contact local emergency services or your healthcare team. Use of this demo is at your discretion.',
  },
};

// Screens without a featureIcons SVG keep their picture.
const pictureIcons = {
  Symptoms: {
    label: 'Symptom check-in',
    source: require('../assets/images/symptom-checkin.png'),
  },
  Mood: {label: 'Mood check-in', source: require('../assets/images/mood.png')},
  Appointment: {
    label: 'Doctor appointment',
    source: require('../assets/images/doctor-appointment.png'),
  },
  Medicines: {
    label: 'Medicine reminder',
    source: require('../assets/images/medicine-reminder.png'),
  },
};

const FeatureScreen = ({navigation, route}) => {
  const {colors} = useAppTheme();
  const {isAuthenticated} = useAuth();
  const legalDocument =
    route.name === 'PrivacyPolicy'
      ? 'privacy'
      : route.name === 'TermsOfService'
      ? 'terms'
      : null;
  const [legalContent, setLegalContent] = useState(null);
  const [legalContentLoading, setLegalContentLoading] = useState(false);
  const [legalContentError, setLegalContentError] = useState('');
  const [legalAcceptances, setLegalAcceptances] = useState([]);
  const [legalLoading, setLegalLoading] = useState(false);
  const [legalError, setLegalError] = useState('');
  const [legalAccepting, setLegalAccepting] = useState(false);
  const [legalAcceptError, setLegalAcceptError] = useState('');
  const loadLegalContent = useCallback(async docId => {
    setLegalContentLoading(true);
    setLegalContentError('');
    setLegalContent(null);
    try {
      const response = await getLegalDocument(docId);
      if (
        !response ||
        typeof response.title !== 'string' ||
        typeof response.version !== 'string' ||
        !Array.isArray(response.sections) ||
        !response.sections.every(
          section =>
            typeof section?.heading === 'string' &&
            typeof section?.body === 'string',
        )
      ) {
        throw new Error('The legal document is unavailable right now.');
      }
      setLegalContent(response);
    } catch (error) {
      setLegalContentError(
        error instanceof Error
          ? error.message
          : 'Could not load this document. Please try again.',
      );
    } finally {
      setLegalContentLoading(false);
    }
  }, []);

  useEffect(() => {
    if (legalDocument) {
      loadLegalContent(legalDocument);
    } else {
      setLegalContent(null);
      setLegalContentError('');
    }
  }, [legalDocument, loadLegalContent]);

  const loadLegalAcceptances = useCallback(async () => {
    setLegalLoading(true);
    setLegalError('');
    try {
      const response = await getLegalAcceptances();
      if (!Array.isArray(response)) {
        throw new Error('Legal acceptance status is unavailable.');
      }
      setLegalAcceptances(response);
    } catch (error) {
      setLegalError(
        error instanceof Error
          ? error.message
          : 'Could not load acceptance status. Please try again.',
      );
    } finally {
      setLegalLoading(false);
    }
  }, []);
  const acceptCurrentLegalDocument = useCallback(async () => {
    if (!legalDocument || typeof legalContent?.version !== 'string') {
      return;
    }
    setLegalAccepting(true);
    setLegalAcceptError('');
    try {
      const response = await acceptLegalDocument(
        legalDocument,
        legalContent.version,
      );
      if (!Array.isArray(response)) {
        throw new Error('Legal acceptance status is unavailable.');
      }
      setLegalAcceptances(response);
    } catch (error) {
      setLegalAcceptError(
        error instanceof Error
          ? error.message
          : 'Could not accept this document. Please try again.',
      );
    } finally {
      setLegalAccepting(false);
    }
  }, [legalContent, legalDocument]);
  useEffect(() => {
    if (legalDocument && isAuthenticated) {
      loadLegalAcceptances();
    }
  }, [isAuthenticated, legalDocument, loadLegalAcceptances]);

  const content = screenContent[route.name] || screenContent.Tools;
  const featureIcon = featureIcons[route.name];
  const pictureIcon = pictureIcons[route.name];
  const acceptance = isAuthenticated
    ? legalAcceptances.find(item => item.document === legalDocument)
    : null;
  const title = legalContent?.title || content.title;
  const description = legalDocument
    ? legalContent
      ? `Version ${legalContent.version}${
          legalContent.updated_at ? ` · Updated ${legalContent.updated_at}` : ''
        }`
      : legalContentLoading
      ? 'Loading document…'
      : ''
    : content.description;

  return (
    <SafeAreaView style={[styles.container, {backgroundColor: colors.background}]}>
      <ScrollView contentContainerStyle={styles.content}>
        {legalDocument && navigation?.canGoBack?.() ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to account registration"
            onPress={() => navigation.goBack()}
            style={styles.legalBack}>
            <Text style={[styles.legalBackText, {color: colors.pink}]}>
              Back
            </Text>
          </TouchableOpacity>
        ) : null}
        <View
          style={[
            styles.iconContainer,
            {backgroundColor: colors.iconTile},
          ]}>
          {featureIcon ? (
            <SvgXml
              accessibilityLabel={`${content.title} icon`}
              testID="feature-icon"
              xml={featureIcon}
              width={48}
              height={48}
            />
          ) : pictureIcon ? (
            <Image
              accessibilityLabel={pictureIcon.label}
              source={pictureIcon.source}
              style={styles.helpCenterIcon}
            />
          ) : (
            <AppIcon name={content.icon} size={34} color={colors.iconTileInk} />
          )}
        </View>

        <Text style={[styles.title, {color: colors.ink}]}>{title}</Text>
        <Text style={[styles.description, {color: colors.muted}]}>
          {description}
        </Text>

        {!legalDocument && route.name === 'PeriodEducation' && (
          <Image
            accessibilityLabel="Healthcare professional illustration"
            source={require('../assets/images/period-education.png')}
            style={styles.educationImage}
          />
        )}

        {legalDocument ? (
          legalContentLoading ? (
            <ActivityIndicator
              accessibilityLabel="Loading legal document"
              color={colors.pink}
              style={styles.legalDocumentLoading}
            />
          ) : legalContentError ? (
            <View style={[styles.detailCard, {backgroundColor: colors.surface}]}>
              <Text accessibilityRole="alert" style={[styles.detailText, {color: colors.error}]}>
                {legalContentError}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => loadLegalContent(legalDocument)}
                style={styles.legalRetry}>
                <Text style={{color: colors.pink, fontWeight: '700'}}>
                  Try again
                </Text>
              </TouchableOpacity>
            </View>
          ) : legalContent ? (
            <>
              {legalContent.sections.map((section, index) => (
                <View
                  key={section.id || `${legalDocument}-${index}`}
                  style={[
                    styles.detailCard,
                    {backgroundColor: colors.surface},
                  ]}>
                  <Text style={[styles.detailTitle, {color: colors.ink}]}>
                    {section.heading}
                  </Text>
                  <Text style={[styles.detailText, {color: colors.muted}]}>
                    {section.body}
                  </Text>
                </View>
              ))}
              {legalDocument === 'privacy' &&
              legalContent.grievance_contact ? (
                <View
                  style={[
                    styles.detailCard,
                    {backgroundColor: colors.surface},
                  ]}>
                  <Text style={[styles.detailTitle, {color: colors.ink}]}>
                    Grievance contact
                  </Text>
                  {legalContent.grievance_contact.name ? (
                    <Text style={[styles.detailText, {color: colors.muted}]}>
                      {legalContent.grievance_contact.name}
                    </Text>
                  ) : null}
                  {legalContent.grievance_contact.email ? (
                    <Text style={[styles.detailText, {color: colors.muted}]}>
                      {legalContent.grievance_contact.email}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </>
          ) : null
        ) : (
          <View style={[styles.detailCard, {backgroundColor: colors.surface}]}>
            <Text style={[styles.detailTitle, {color: colors.ink}]}>
              {content.detail}
            </Text>
            <Text style={[styles.detailText, {color: colors.muted}]}>
              {content.supportingText}
            </Text>
          </View>
        )}
        {isAuthenticated && legalDocument ? (
          <View
            accessibilityLabel="Document acceptance status"
            style={[
              styles.legalCard,
              {backgroundColor: colors.surface, borderColor: colors.border},
            ]}>
            <Text style={[styles.legalTitle, {color: colors.ink}]}>
              Document acceptance
            </Text>
            {legalLoading ? (
              <ActivityIndicator
                accessibilityLabel="Loading acceptance status"
                color={colors.pink}
                style={styles.legalLoading}
              />
            ) : legalError ? (
              <View>
                <Text accessibilityRole="alert" style={[styles.legalError, {color: colors.error}]}>
                  {legalError}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={loadLegalAcceptances}
                  style={styles.legalRetry}>
                  <Text style={{color: colors.pink, fontWeight: '700'}}>
                    Try again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : acceptance ? (
              <>
                <LegalStatusRow
                  label="Current version"
                  value={acceptance.current_version || 'Unavailable'}
                  colors={colors}
                />
                <LegalStatusRow
                  label="Accepted version"
                  value={acceptance.accepted_version || 'Not accepted'}
                  colors={colors}
                />
                <LegalStatusRow
                  label="Accepted on"
                  value={acceptedAtLabel(acceptance.accepted_at)}
                  colors={colors}
                />
                <LegalStatusRow
                  label="Status"
                  value={legalStatusLabel(acceptance)}
                  colors={colors}
                />
              </>
            ) : (
              <Text style={[styles.legalValue, {color: colors.muted}]}>
                No acceptance record was found for this document.
              </Text>
            )}
            {            !legalLoading &&
            legalContent &&
            !acceptance?.up_to_date ? (
              <>
                {legalAcceptError ? (
                  <Text
                    accessibilityRole="alert"
                    style={[styles.legalError, {color: colors.error}]}>
                    {legalAcceptError}
                  </Text>
                ) : null}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Accept current version"
                  accessibilityState={{disabled: legalAccepting}}
                  disabled={legalAccepting}
                  onPress={acceptCurrentLegalDocument}
                  style={styles.legalRetry}>
                  <Text style={{color: colors.pink, fontWeight: '700'}}>
                    {legalAccepting
                      ? 'Accepting…'
                      : 'Accept current version'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const LegalStatusRow = ({label, value, colors}) => (
  <View style={[styles.legalRow, {borderBottomColor: colors.border}]}>
    <Text style={[styles.legalLabel, {color: colors.muted}]}>{label}</Text>
    <Text style={[styles.legalValue, {color: colors.ink}]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8FC',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 32,
  },
  iconContainer: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#FDE3EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  helpCenterIcon: {
    width: 48,
    height: 48,
  },
  title: {
    color: '#17131A',
    fontSize: 28,
    fontWeight: '800',
  },
  description: {
    color: '#766D77',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },
  educationImage: {
    alignSelf: 'center',
    height: 190,
    marginTop: 20,
    resizeMode: 'contain',
    width: '100%',
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginTop: 30,
    elevation: 2,
  },
  detailTitle: {
    color: '#17131A',
    fontSize: 17,
    fontWeight: '700',
  },
  detailText: {
    color: '#8D8490',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  legalCard: {
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 16,
    paddingHorizontal: 20,
  },
  legalTitle: {
    fontSize: 17,
    fontWeight: '700',
    paddingTop: 18,
    paddingBottom: 4,
  },
  legalRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  legalLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 12,
  },
  legalValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  legalLoading: {
    paddingVertical: 20,
  },
  legalError: {
    fontSize: 14,
    paddingVertical: 12,
  },
  legalRetry: {
    alignSelf: 'flex-start',
    marginBottom: 16,
    marginTop: 2,
  },
  legalDocumentLoading: {
    paddingVertical: 28,
  },
  legalBack: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  legalBackText: {
    fontSize: 15,
    fontWeight: '700',
  },
});

export default FeatureScreen;
