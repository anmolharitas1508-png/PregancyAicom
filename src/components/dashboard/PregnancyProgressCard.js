// Home screen hero card: this week of pregnancy, a progress ring, time left
// and the baby's development for the week. Dark purple so it leads the page.
import React from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {Baby, CalendarHeart, Hourglass} from 'lucide-react-native';
import {useAppTheme} from '../../state/ThemeContext';
import {weekPhotoFor} from '../pregnancyWeeks/weekPhotos';

const RING_SIZE = 96;
const STROKE = 9;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const PregnancyProgressCard = ({
  progress,
  progressPercent,
  daysUntilDue,
  babyDevelopment,
  onSetDate,
}) => {
  const {colors, isDark} = useAppTheme();
  const hero = isDark ? '#2A1F5C' : '#21164D';
  const soft = '#D9D3F0';
  const tile = 'rgba(255,255,255,0.09)';
  const ringPink = '#F46BB5';

  const percent = Math.min(100, Math.max(0, progressPercent || 0));
  const remainingDays =
    daysUntilDue == null ? null : Math.max(0, daysUntilDue);
  const remainingWeeks =
    remainingDays == null ? null : Math.floor(remainingDays / 7);
  const remainingDayPart =
    remainingDays == null ? null : remainingDays % 7;
  const photoWeek = babyDevelopment?.week || progress?.week;
  const babyPhoto = photoWeek ? weekPhotoFor(photoWeek) : null;

  if (!progress) {
    return (
      <View style={[styles.card, {backgroundColor: hero}]}>
        <View style={[styles.emptyIcon, {backgroundColor: tile}]}>
          <CalendarHeart size={28} color={ringPink} />
        </View>
        <Text style={styles.emptyTitle}>Your pregnancy journey</Text>
        <Text style={[styles.emptyText, {color: soft}]}>
          Add your last menstrual period or confirmed due date to see your
          progress.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.8}
          onPress={onSetDate}
          style={[styles.button, {backgroundColor: colors.pink}]}>
          <Text style={styles.buttonText}>Set pregnancy dates</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.card, {backgroundColor: hero}]}>

      <View style={styles.topRow}>
        <View style={styles.topText}>
          <View style={[styles.chip, {backgroundColor: tile}]}>
            <Text style={styles.chipText}>{progress.trimester} Trimester</Text>
          </View>
          <Text style={styles.week}>Week {progress.week}</Text>
          <Text style={[styles.gestation, {color: soft}]}>
            {plural(progress.week, 'Week')} {plural(progress.day, 'Day')}
          </Text>
        </View>

        <View
          accessibilityLabel={`Circular pregnancy completion ${percent}%`}
          accessibilityRole="progressbar"
          accessibilityValue={{min: 0, max: 100, now: percent}}
          style={styles.ring}>
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth={STROKE}
            />
            {percent > 0 ? (
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={ringPink}
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={`${(CIRCUMFERENCE * percent) / 100} ${CIRCUMFERENCE}`}
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            ) : null}
          </Svg>
          <View style={styles.ringCenter} pointerEvents="none">
            <Text style={styles.ringPercent}>{percent}%</Text>
            <Text style={[styles.ringCaption, {color: soft}]}>complete</Text>
          </View>
        </View>
      </View>

      <View style={[styles.remaining, {backgroundColor: tile}]}>
        <Hourglass size={18} color={ringPink} />
        <Text style={[styles.remainingLabel, {color: soft}]}>
          Remaining Pregnancy
        </Text>
        <Text style={styles.remainingValue}>
          {plural(remainingWeeks, 'Week')} {plural(remainingDayPart, 'Day')}
        </Text>
      </View>
      {daysUntilDue < 0 ? (
        <Text style={styles.overdue}>Estimated due date has passed</Text>
      ) : null}

      <View style={[styles.baby, {backgroundColor: tile}]}>
        <View style={styles.babyHeader}>
          <Baby size={17} color={ringPink} />
          <Text style={styles.babyTitle}>
            Baby Development
            {babyDevelopment?.week ? ` · Week ${babyDevelopment.week}` : ''}
          </Text>
        </View>
        <View style={styles.babyBody}>
          {babyPhoto ? (
            <View style={styles.photoRing}>
              <Image
                accessibilityLabel={`Baby at week ${photoWeek}`}
                accessibilityIgnoresInvertColors
                resizeMode="cover"
                source={babyPhoto}
                style={styles.photo}
              />
            </View>
          ) : null}
          <Text
            numberOfLines={babyPhoto ? 5 : 3}
            style={[styles.babyText, {color: '#EDE9F8'}]}>
            {babyDevelopment?.growth ||
              'Add pregnancy dates to see this week’s development.'}
          </Text>
        </View>
      </View>

      <Text style={styles.meta}>
        Estimates use standard pregnancy dating; actual delivery timing can
        vary.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 12,
  },
  topRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  topText: {flex: 1},
  chip: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipText: {color: '#FFFFFF', fontSize: 12, fontWeight: '700'},
  week: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 8,
  },
  gestation: {fontSize: 14, fontWeight: '600', marginTop: 2},
  ring: {width: RING_SIZE, height: RING_SIZE},
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPercent: {color: '#FFFFFF', fontSize: 22, fontWeight: '800'},
  ringCaption: {fontSize: 11, fontWeight: '600'},
  remaining: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 16,
  },
  remainingLabel: {flex: 1, fontSize: 13, fontWeight: '600'},
  remainingValue: {color: '#FFFFFF', fontSize: 14, fontWeight: '800'},
  overdue: {color: '#FFB4C8', fontSize: 12, fontWeight: '700', marginTop: 8},
  baby: {borderRadius: 18, padding: 12, marginTop: 10},
  babyHeader: {flexDirection: 'row', alignItems: 'center', gap: 8},
  babyTitle: {color: '#FFFFFF', fontSize: 14, fontWeight: '800'},
  babyBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
  },
  photoRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: 'rgba(244,107,181,0.6)',
    overflow: 'hidden',
  },
  photo: {width: '100%', height: '100%'},
  babyText: {flex: 1, fontSize: 13, lineHeight: 19},
  meta: {color: '#B9B1D9', fontSize: 11, lineHeight: 15, marginTop: 12},
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 12},
  emptyText: {fontSize: 14, lineHeight: 20, marginTop: 6},
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: 999,
    marginTop: 16,
  },
  buttonText: {color: '#FFFFFF', fontSize: 15, fontWeight: '800'},
});

export default PregnancyProgressCard;
