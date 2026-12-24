// Home screen "Baby countdown" card: days left inside a round progress ring,
// with the due date beside it. Tapping it opens "Set pregnancy dates".
import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {CalendarHeart, ChevronRight} from 'lucide-react-native';
import {useAppTheme} from '../../state/ThemeContext';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// Due dates are stored as UTC midnight: "8 Jun 2027".
export const formatFriendlyDate = date =>
  `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;

const RING_SIZE = 104;
const STROKE = 10;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const DueDateCard = ({dueDate, daysUntilDue, progressPercent, onSetDate}) => {
  const {colors, isDark} = useAppTheme();
  const hasDueDate = dueDate != null && daysUntilDue != null;
  const overdue = hasDueDate && daysUntilDue < 0;
  const dueToday = hasDueDate && daysUntilDue === 0;
  const percent = hasDueDate
    ? Math.min(100, Math.max(0, progressPercent || 0))
    : 0;
  const weeksLeft = hasDueDate && daysUntilDue > 0
    ? Math.floor(daysUntilDue / 7)
    : 0;

  // Middle of the ring.
  const ringValue = !hasDueDate
    ? '–'
    : overdue || dueToday
    ? 'Due'
    : String(daysUntilDue);
  const ringCaption = !hasDueDate
    ? 'no date'
    : overdue
    ? 'date passed'
    : dueToday
    ? 'today'
    : daysUntilDue === 1
    ? 'day to go'
    : 'days to go';

  const summary = !hasDueDate
    ? 'Set your due date to start the countdown'
    : overdue
    ? 'Your estimated due date has passed'
    : dueToday
    ? 'Your due date is today'
    : weeksLeft > 0
    ? `About ${weeksLeft} ${weeksLeft === 1 ? 'week' : 'weeks'} to go · ${percent}% done`
    : `Almost there · ${percent}% done`;

  const tile = isDark ? colors.palePink : '#FFE5F2';
  const accentText = isDark ? colors.pink : '#C2186F';

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Baby countdown. ${
        hasDueDate && !overdue && !dueToday
          ? `${daysUntilDue} ${ringCaption}.`
          : ''
      } ${summary}. ${
        dueDate ? `Expected due date ${formatFriendlyDate(dueDate)}.` : ''
      } Tap to change pregnancy dates.`}
      activeOpacity={0.8}
      onPress={onSetDate}
      style={[
        styles.card,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={styles.ring}>
        <Svg
          width={RING_SIZE}
          height={RING_SIZE}
          accessibilityRole="progressbar"
          accessibilityLabel={`Pregnancy progress ${percent}%`}
          accessibilityValue={{min: 0, max: 100, now: percent}}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={tile}
            strokeWidth={STROKE}
            fill="none"
          />
          {percent > 0 ? (
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke={colors.pink}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${(CIRCUMFERENCE * percent) / 100} ${CIRCUMFERENCE}`}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          ) : null}
        </Svg>
        <View style={styles.ringCenter} pointerEvents="none">
          <Text
            style={[
              styles.ringValue,
              ringValue.length > 3 && styles.ringValueSmall,
              {color: colors.ink},
            ]}>
            {ringValue}
          </Text>
          <Text style={[styles.ringCaption, {color: colors.muted}]}>
            {ringCaption}
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, {color: colors.ink}]}>
            Baby countdown
          </Text>
          <ChevronRight size={18} color={colors.muted} />
        </View>

        <View style={[styles.datePill, {backgroundColor: tile}]}>
          <CalendarHeart size={18} color={accentText} />
          <View style={styles.dateText}>
            <Text style={[styles.dateLabel, {color: accentText}]}>
              Due date
            </Text>
            <Text style={[styles.dateValue, {color: colors.ink}]}>
              {dueDate ? formatFriendlyDate(dueDate) : 'Not set'}
            </Text>
          </View>
        </View>

        <Text style={[styles.summary, {color: colors.muted}]}>{summary}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {fontSize: 26, fontWeight: '800', lineHeight: 30},
  ringValueSmall: {fontSize: 20},
  ringCaption: {fontSize: 11, fontWeight: '600'},
  details: {flex: 1, minWidth: 0},
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {fontSize: 17, fontWeight: '800'},
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
  },
  dateText: {flexShrink: 1},
  dateLabel: {fontSize: 10, fontWeight: '700', letterSpacing: 0.3},
  dateValue: {fontSize: 15, fontWeight: '700'},
  summary: {fontSize: 12, lineHeight: 17, marginTop: 8},
});

export default DueDateCard;
