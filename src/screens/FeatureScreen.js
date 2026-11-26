import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';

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

const FeatureScreen = ({route}) => {
  const content = screenContent[route.name] || screenContent.Tools;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.iconContainer}>
          {route.name === 'PubertyEducation' ? (
            <Image
              accessibilityLabel="Puberty information guide"
              source={require('../assets/images/puberty-guide.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Symptoms' ? (
            <Image
              accessibilityLabel="Symptom check-in"
              source={require('../assets/images/symptom-checkin.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Cycle' ? (
            <Image
              accessibilityLabel="Period tracker"
              source={require('../assets/images/period-tracker.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Mood' ? (
            <Image
              accessibilityLabel="Mood check-in"
              source={require('../assets/images/mood.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'LogPeriod' ? (
            <Image
              accessibilityLabel="Period tracking"
              source={require('../assets/images/log-period.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Appointment' ? (
            <Image
              accessibilityLabel="Doctor appointment"
              source={require('../assets/images/doctor-appointment.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Medicines' ? (
            <Image
              accessibilityLabel="Medicine reminder"
              source={require('../assets/images/medicine-reminder.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Pregnancy' ? (
            <Image
              accessibilityLabel="Baby and pregnancy"
              source={require('../assets/images/baby-pregnancy.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Recovery' ? (
            <Image
              accessibilityLabel="Postpartum mother and baby"
              source={require('../assets/images/baby-care.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'PrivacyPolicy' ? (
            <Image
              accessibilityLabel="Privacy Policy shield and lock"
              source={require('../assets/images/privacy-policy.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'TermsOfService' ? (
            <Image
              accessibilityLabel="Terms of Service document and check mark"
              source={require('../assets/images/terms-of-service.png')}
              style={styles.helpCenterIcon}
            />
          ) : route.name === 'Insight' ? (
            <Image
              accessibilityLabel="Learn more illustration"
              source={require('../assets/images/learn-more.jpg')}
              style={[styles.helpCenterIcon, styles.roundedIconImage]}
            />
          ) : route.name === 'HelpCenter' ? (
            <Image
              accessibilityLabel={`${content.title} icon`}
              source={require('../assets/images/help-center.png')}
              style={styles.helpCenterIcon}
            />
          ) : (
            <AppIcon name={content.icon} size={34} color="#D85A7F" />
          )}
        </View>

        <Text style={styles.title}>{content.title}</Text>
        <Text style={styles.description}>{content.description}</Text>

        {route.name === 'PeriodEducation' && (
          <Image
            accessibilityLabel="Healthcare professional illustration"
            source={require('../assets/images/period-education.png')}
            style={styles.educationImage}
          />
        )}

        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>{content.detail}</Text>
          <Text style={styles.detailText}>{content.supportingText}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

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
  roundedIconImage: {
    borderRadius: 10,
    overflow: 'hidden',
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
});

export default FeatureScreen;
