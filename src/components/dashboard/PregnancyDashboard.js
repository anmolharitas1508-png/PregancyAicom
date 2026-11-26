import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Text,
  View,
} from 'react-native';
import BabySizeCard from './BabySizeCard';
import DailyTipCard from './DailyTipCard';
import DueDateCard from './DueDateCard';
import HomeDateStrip from './HomeDateStrip';
import PregnancyProgressCard from './PregnancyProgressCard';
import QuickActionGrid from './QuickActionGrid';
import TrimesterProgress from './TrimesterProgress';
import WelcomeHeader from './WelcomeHeader';
import {dashboardStyles as styles} from './dashboardStyles';
import {usePregnancyData} from '../../hooks/usePregnancyData';

const PregnancyDashboard = ({navigation, onSelectTab, displayName}) => {
  const [now, setNow] = useState(new Date());
  const {
    progress,
    dueDate,
    daysUntilDue,
    progressPercent,
    babyDevelopment,
    dailyTip,
    hydrated,
  } = usePregnancyData(now);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const openAction = action => {
    if (action === 'baby') {
      onSelectTab('Baby');
    } else if (action === 'assistant' || action === 'nutrition') {
      onSelectTab('AI Chat');
    } else if (action === 'symptoms') {
      navigation.navigate('Symptoms');
    } else if (action === 'kicks') {
      navigation.navigate('Pregnancy');
    } else if (action === 'weight') {
      navigation.navigate('WeightTracker');
    } else if (action === 'appointments') {
      navigation.navigate('Appointment');
    } else if (action === 'journal') {
      navigation.navigate('PregnancyJournal');
    } else if (action === 'medical') {
      navigation.navigate('MedicalDashboard');
    }
  };

  const openTipSource = async url => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert(
        'Could not open source',
        error instanceof Error ? error.message : 'Please try again later.',
      );
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <WelcomeHeader
        date={now}
        displayName={displayName}
        onNotifications={() => navigation.navigate('Reminders')}
      />
      <HomeDateStrip />
      {!hydrated ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color="#D85A7F" />
          <Text style={styles.loadingText}>Loading your pregnancy data…</Text>
        </View>
      ) : null}
      <PregnancyProgressCard
        progress={progress}
        progressPercent={progressPercent}
        onSetDate={() => onSelectTab('Baby')}
      />
      <Text style={styles.sectionHeader}>Your baby this week</Text>
      <BabySizeCard development={babyDevelopment} />
      <Text style={styles.sectionHeader}>Due date countdown</Text>
      <DueDateCard
        dueDate={dueDate}
        daysUntilDue={daysUntilDue}
        onSetDate={() => onSelectTab('Baby')}
      />
      <Text style={styles.sectionHeader}>Trimester progress</Text>
      <TrimesterProgress progress={progress} />
      <Text style={styles.sectionHeader}>Today’s pregnancy tip</Text>
      <DailyTipCard tip={dailyTip} onOpenSource={openTipSource} />
      <Text style={styles.sectionHeader}>Quick actions</Text>
      <QuickActionGrid onPress={openAction} />
      <Text style={styles.medicalNote}>
        Pregnancy dates and growth estimates are approximate. This dashboard is
        for tracking and education, not diagnosis or medical advice.
      </Text>
    </ScrollView>
  );
};

export default PregnancyDashboard;
