import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from 'react-native';
import DailyTipCard from './DailyTipCard';
import DueDateCard from './DueDateCard';
import PregnancyDateChoiceSheet from './PregnancyDateChoiceSheet';
import PregnancyProgressCard from './PregnancyProgressCard';
import TrimesterProgress from './TrimesterProgress';
import WelcomeHeader from './WelcomeHeader';
import {dashboardStyles as styles} from './dashboardStyles';
import {usePregnancyData} from '../../hooks/usePregnancyData';
import {useAppTheme} from '../../state/ThemeContext';

const PregnancyDashboard = ({navigation, onSelectTab, displayName}) => {
  const {colors} = useAppTheme();
  const [now, setNow] = useState(new Date());
  const [dateChoiceVisible, setDateChoiceVisible] = useState(false);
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
    let timer;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, 60 * 1000 - (Date.now() % (60 * 1000)) + 50);
    };
    timer = setTimeout(tick, 60 * 1000 - (Date.now() % (60 * 1000)) + 50);
    return () => clearTimeout(timer);
  }, []);


  
  const openDateChoice = () => setDateChoiceVisible(true);
  const choosePregnancyDate = field => {
    setDateChoiceVisible(false);
    navigation.navigate('Profile', {editPregnancyDate: field});
  }; 

  return (
    <View style={[styles.scroll, {backgroundColor: colors.background}]}>
    <View 
      style={[
        styles.fixedHeader,
        {backgroundColor: colors.background, borderBottomColor: colors.border},
      ]}>
      <WelcomeHeader
        date={now}
        displayName={displayName}
        onNotifications={() => navigation.navigate('Notifications')}
      />
    </View>
    <ScrollView
      style={[styles.scroll, {backgroundColor: colors.background}]}
      contentContainerStyle={[styles.content, styles.contentBelowHeader]}
      showsVerticalScrollIndicator={false}>
      {!hydrated ? (
        <View style={[styles.loadingCard, {backgroundColor: colors.surface}]}>
          <ActivityIndicator color={colors.pink} />
          <Text style={[styles.loadingText, {color: colors.ink}]}>
            Loading your pregnancy data…
          </Text>
        </View>
      ) : null}
      <PregnancyProgressCard
        progress={progress}
        progressPercent={progressPercent}
        daysUntilDue={daysUntilDue}
        babyDevelopment={babyDevelopment}
        onSetDate={openDateChoice}
      />
      <DueDateCard
        dueDate={dueDate}
        daysUntilDue={daysUntilDue}
        progressPercent={progressPercent}
        onSetDate={openDateChoice}
      />
      <TrimesterProgress progress={progress} />
      <Text style={[styles.sectionHeader, {color: colors.ink}]}>
        Today’s pregnancy tip
      </Text>
      <DailyTipCard tip={dailyTip} />
      <Text style={[styles.medicalNote, {color: colors.muted}]}>
        Pregnancy dates and growth estimates are approximate. This dashboard is
        for tracking and education, not diagnosis or medical advice.
      </Text>
    </ScrollView>
    <PregnancyDateChoiceSheet
      visible={dateChoiceVisible}
      onClose={() => setDateChoiceVisible(false)}
      onChoose={choosePregnancyDate}
    />
    </View>
  );
};

export default PregnancyDashboard;
