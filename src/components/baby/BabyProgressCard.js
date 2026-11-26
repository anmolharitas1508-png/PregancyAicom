import React from 'react';
import {Text, View} from 'react-native';
import {colors} from '../../theme/colors';
import {daysBetween, formatDate, formatDisplayDate} from '../../utils/healthDates';
import {getTrimesterProgress} from '../../utils/healthDates';
import {styles} from './babyStyles';

const BabyProgressCard = ({progress, selectedWeek, onCareTools}) => {
  if (!progress) {
    return (
      <View style={styles.progressCard}>
        <Text style={styles.eyebrow}>YOUR PREGNANCY</Text>
        <Text style={styles.cardTitle}>Add a pregnancy date</Text>
        <Text style={styles.bodyText}>
          Save your last menstrual period or a clinician-confirmed due date to
          calculate your current week and day.
        </Text>
      </View>
    );
  }

  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const daysUntilDue = daysBetween(todayUtc, progress.dueDate);
  const trimesterProgress = getTrimesterProgress(progress.week, progress.day);
  const isExploringAnotherWeek = selectedWeek !== progress.week;

  return (
    <View style={styles.progressCard}>
      <View style={styles.progressHeader}>
        <View>
          <Text style={styles.eyebrow}>YOUR PREGNANCY</Text>
          <Text style={styles.cardTitle}>
            Week {progress.week}, day {progress.day}
          </Text>
        </View>
        <View style={styles.trimesterPill}>
          <Text style={styles.trimesterPillText}>
            {progress.trimester} trimester
          </Text>
        </View>
      </View>
      <Text style={styles.bodyText}>
        Estimated due date: {formatDisplayDate(progress.dueDate)}
      </Text>
      <Text style={styles.dueDateText}>
        {daysUntilDue >= 0
          ? `${daysUntilDue} days until your estimated due date`
          : `${Math.abs(daysUntilDue)} days past your estimated due date`}
      </Text>
      <View
        accessibilityLabel={`${Math.round(trimesterProgress * 100)} percent through the ${progress.trimester} trimester`}
        accessibilityRole="progressbar"
        style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {width: `${trimesterProgress * 100}%`},
          ]}
        />
      </View>
      {isExploringAnotherWeek ? (
        <Text style={styles.exploringText}>
          Exploring week {selectedWeek}; this does not change your saved
          pregnancy dates.
        </Text>
      ) : null}
      <Text style={styles.methodNote}>
        Week and day are estimates based on your saved dating information.
      </Text>
      <Text style={styles.hiddenDateValue} accessibilityElementsHidden>
        {formatDate(progress.dueDate)}
      </Text>
    </View>
  );
};

export default BabyProgressCard;
