import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {colors} from '../../theme/colors';
import {dashboardStyles as styles} from './dashboardStyles';

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const getMessage = trimester => {
  if (trimester === 'First') {
    return 'Early pregnancy brings many changes. Your care team can guide you through each step.';
  }
  if (trimester === 'Second') {
    return 'You are in the second trimester. Keep your prenatal visits and questions close.';
  }
  return 'You are in the third trimester. Your estimated due date is a guide; timing can vary.';
};

const PregnancyProgressCard = ({progress, progressPercent, onSetDate}) => (
  <View style={styles.progressCard}>
    <View style={styles.progressHeader}>
      <View style={styles.progressCopy}>
        <Text style={styles.eyebrow}>PREGNANCY PROGRESS</Text>
        {progress ? (
          <>
            <Text style={styles.progressTitle}>
              Week {progress.week} + Day {progress.day}
            </Text>
            <View style={styles.trimesterBadge}>
              <Text style={styles.trimesterBadgeText}>
                {progress.trimester} trimester
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.progressTitle}>Your pregnancy journey</Text>
        )}
      </View>
      {progress ? (
        <View
          accessibilityLabel={`${progressPercent} percent pregnancy progress`}
          accessibilityRole="progressbar"
          style={styles.ring}>
          <Svg width="82" height="82" viewBox="0 0 82 82">
            <Circle
              cx="41"
              cy="41"
              r={RADIUS}
              fill="none"
              stroke={colors.surface}
              strokeWidth="7"
            />
            <Circle
              cx="41"
              cy="41"
              r={RADIUS}
              fill="none"
              stroke={colors.pink}
              strokeWidth="7"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={
                CIRCUMFERENCE * (1 - (progressPercent || 0) / 100)
              }
              strokeLinecap="round"
              rotation="-90"
              origin="41, 41"
            />
          </Svg>
          <View style={styles.ringLabel}>
            <Text style={styles.ringPercent}>{progressPercent}%</Text>
            <Text style={styles.ringCaption}>of 280 days</Text>
          </View>
        </View>
      ) : null}
    </View>
    <Text style={styles.progressMessage}>
      {progress
        ? getMessage(progress.trimester)
        : 'Add your last menstrual period or confirmed due date to see your progress.'}
    </Text>
    {progress ? (
      <Text style={styles.progressMeta}>
        Progress is an estimate based on standard 280-day dating. It is not a
        prediction of your delivery date.
      </Text>
    ) : null}
    {!progress ? (
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onSetDate}
        style={styles.actionButton}>
        <Text style={styles.actionButtonText}>Set pregnancy dates</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

export default PregnancyProgressCard;