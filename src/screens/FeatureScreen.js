import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const screenContent = {
  Cycle: {
    title: 'Cycle & Period',
    description: 'Review your cycle, period dates, and upcoming predictions.',
    icon: '🌸',
    detail: 'Cycle day 12',
    supportingText: 'Your next period is expected on Oct 14.',
  },
  Medicines: {
    title: 'Medicines',
    description: 'Keep track of your daily medicines and reminders.',
    icon: '💊',
    detail: '2 of 3 medicines logged',
    supportingText: 'Your medicine schedule will appear here.',
  },
  Mood: {
    title: 'Mood',
    description: 'Check in with how you are feeling today.',
    icon: '😊',
    detail: 'Feeling okay today',
    supportingText: 'Your mood history will appear here.',
  },
  Symptoms: {
    title: 'Symptoms',
    description: 'Record symptoms and follow changes over time.',
    icon: '📝',
    detail: '1 symptom logged',
    supportingText: 'Your symptom history will appear here.',
  },
  Appointment: {
    title: 'Appointments',
    description: 'Keep upcoming health appointments in one place.',
    icon: '📅',
    detail: 'Thursday · 10:30 AM',
    supportingText: 'Your appointment details will appear here.',
  },
  LogPeriod: {
    title: 'Log Period',
    description: 'Record a period start or update your cycle dates.',
    icon: '🩸',
    detail: 'Period tracking',
    supportingText: 'Your period entries will appear here.',
  },
  Pregnancy: {
    title: 'Pregnancy',
    description: 'Follow your pregnancy journey and health updates.',
    icon: '🤰',
    detail: 'Week 18',
    supportingText: 'Pregnancy updates will appear here.',
  },
  Recovery: {
    title: 'Recovery',
    description: 'Follow recovery, mood, and postpartum health.',
    icon: '🍼',
    detail: 'Recovery day 24',
    supportingText: 'Your recovery updates will appear here.',
  },
  Timeline: {
    title: 'Timeline',
    description: 'See your health updates and milestones over time.',
    icon: '📅',
    detail: 'Your health timeline',
    supportingText: 'Cycle, mood, and symptom updates will appear here.',
  },
  Tools: {
    title: 'Tools',
    description: 'Find helpful tools for your health journey.',
    icon: '🧰',
    detail: 'Health tools',
    supportingText: 'Your available tools will appear here.',
  },
  Journal: {
    title: 'Journal',
    description: 'Write down notes and reflections about your health.',
    icon: '📖',
    detail: 'Your journal',
    supportingText: 'Your journal entries will appear here.',
  },
  Profile: {
    title: 'Profile',
    description: 'View and manage your profile and preferences.',
    icon: '👤',
    detail: 'Your profile',
    supportingText: 'Your account details will appear here.',
  },
  Insight: {
    title: 'Today’s Insight',
    description: 'Understand patterns in your cycle and daily health.',
    icon: '✨',
    detail: 'Keep tracking your health',
    supportingText: 'More personalized insights will appear here.',
  },
};

const FeatureScreen = ({navigation, route}) => {
  const content = screenContent[route.name] || screenContent.Tools;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Text style={styles.backText}>‹  Back</Text>
        </TouchableOpacity>

        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{content.icon}</Text>
        </View>

        <Text style={styles.title}>{content.title}</Text>
        <Text style={styles.description}>{content.description}</Text>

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
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingRight: 16,
  },
  backText: {
    color: '#D85A7F',
    fontSize: 16,
    fontWeight: '700',
  },
  iconContainer: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#FDE3EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
    marginBottom: 20,
  },
  icon: {
    fontSize: 34,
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
