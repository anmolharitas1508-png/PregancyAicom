import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Baby, CalendarDays } from 'lucide-react-native';
import CalendarStrip from '../components/pregnancyWeeks/CalendarStrip';
import ProgressBar from '../components/pregnancyWeeks/ProgressBar';
import TrimesterTabs from '../components/pregnancyWeeks/TrimesterTabs';
import WeekDetailCard from '../components/pregnancyWeeks/WeekDetailCard';
import WeekImage from '../components/pregnancyWeeks/WeekImage';
import WeekSelector from '../components/pregnancyWeeks/WeekSelector';
import { getPregnancyWeek } from '../data/pregnancyWeeks';
import { useHealthData } from '../state/HealthDataContext';
import { colors } from '../theme/colors';
import {useAppTheme} from '../state/ThemeContext';
import { calculatePregnancyProgress } from '../utils/pregnancyCalculator';

const STORAGE_KEY = '@pregnancy_aico/last_pregnancy_week';
const clampWeek = week => Math.min(40, Math.max(1, Math.floor(week)));

const PregnancyWeekScreen = ({ navigation }) => {
  const {colors: theme} = useAppTheme();
  const { healthData, hydrated } = useHealthData();
  const progress = calculatePregnancyProgress(healthData);
  const currentWeek = progress ? clampWeek(progress.week) : 1;
  const pregnancyKey = JSON.stringify([
    healthData.pregnancyDatingMethod,
    healthData.pregnancyDueDate,
    healthData.pregnancyLmpDate,
  ]);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const progressForSelectedDate = calculatePregnancyProgress(
    healthData,
    selectedDate,
  );
  const [initialized, setInitialized] = useState(false);
  const [weekPickerVisible, setWeekPickerVisible] = useState(false);
  const didInitialize = useRef(false);
  const previousPregnancyKey = useRef(null);
  const saveErrorShown = useRef(false);
  const scrollRef = useRef(null);
  const { width } = useWindowDimensions();
  const details = getPregnancyWeek(selectedWeek);
  const imageSize = Math.min(width - 36, 340);

  // Changing the week (arrows, swipe, week picker) also moves the calendar by
  // whole weeks when a due date is known, so the date and image always match.
  const selectWeek = useCallback(
    week => {
      const nextWeek = clampWeek(week);
      if (progressForSelectedDate) {
        setSelectedDate(date => {
          const next = new Date(date);
          next.setDate(
            next.getDate() + (nextWeek - progressForSelectedDate.week) * 7,
          );
          return next;
        });
      }
      setSelectedWeek(nextWeek);
    },
    [progressForSelectedDate],
  );

  const swipeWeek = useCallback(
    change => selectWeek(selectedWeek + change),
    [selectWeek, selectedWeek],
  );

  const selectCalendarDate = useCallback(
    date => {
      setSelectedDate(date);
      const progressForDate = calculatePregnancyProgress(healthData, date);
      if (progressForDate) {
        setSelectedWeek(clampWeek(progressForDate.week));
      }
    },
    [healthData],
  );

  useEffect(() => {
    if (!hydrated) {
      return undefined;
    }

    if (didInitialize.current) {
      if (previousPregnancyKey.current !== pregnancyKey) {
        previousPregnancyKey.current = pregnancyKey;
        setSelectedDate(new Date());
        setSelectedWeek(currentWeek);
      }
      return undefined;
    }

    didInitialize.current = true;
    previousPregnancyKey.current = pregnancyKey;

    // With a due date, always open on today's week so the image matches today.
    if (progress) {
      setSelectedWeek(currentWeek);
      setInitialized(true);
      return undefined;
    }

    let active = true;
    const loadLastWeek = async () => {
      try {
        const savedWeek = Number(await AsyncStorage.getItem(STORAGE_KEY));
        if (active) {
          setSelectedWeek(
            Number.isInteger(savedWeek) && savedWeek >= 1 && savedWeek <= 40
              ? savedWeek
              : currentWeek,
          );
        }
      } catch (error) {
        Alert.alert(
          'Could not load your last week',
          error instanceof Error ? error.message : 'Please try again.',
        );
        if (active) {
          setSelectedWeek(currentWeek);
        }
      } finally {
        if (active) {
          setInitialized(true);
        }
      }
    };

    loadLastWeek();
    return () => {
      active = false;
    };
  }, [currentWeek, hydrated, pregnancyKey, progress]);

  useEffect(() => {
    if (!initialized) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEY, String(selectedWeek)).catch(error => {
      if (!saveErrorShown.current) {
        saveErrorShown.current = true;
        Alert.alert(
          'Could not save your selected week',
          error instanceof Error ? error.message : 'Please try again.',
        );
      }
    });
  }, [initialized, selectedWeek]);

  return (
    <View style={[styles.screen, {backgroundColor: theme.background}]}>
      <View
        style={[
          styles.topBar,
          styles.fixedTopBar,
          {backgroundColor: theme.background, borderBottomColor: theme.border},
        ]}>
        <TouchableOpacity
          accessibilityLabel="Open profile"
          accessibilityRole="button"
          onPress={() => navigation.navigate('Profile')}
          style={[styles.brandMark, {backgroundColor: theme.iconTile}]}
        >
          <Baby color={theme.iconTileInk} size={22} />
        </TouchableOpacity>
        <Text style={[styles.brandName, {color: theme.ink}]}>PregnancyAI</Text>
        <TouchableOpacity
          accessibilityLabel={
            weekPickerVisible ? 'Close week selector' : 'Open week selector'
          }
          accessibilityRole="button"
          onPress={() => setWeekPickerVisible(value => !value)}
          style={[
            styles.calendarButton,
            {backgroundColor: theme.palePink},
          ]}
        >
          <CalendarDays color={theme.ink} size={22} />
        </TouchableOpacity>
      </View>
    <ScrollView
      ref={scrollRef}
      style={[styles.screen, {backgroundColor: theme.background}]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >

      <Text style={[styles.dateHeading, {color: theme.ink}]}>
        {selectedDate.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
      </Text>
      <CalendarStrip
        selectedDate={selectedDate}
        onSelectDate={selectCalendarDate}
      />

      {weekPickerVisible ? (
        <View
          style={[
            styles.weekPicker,
            {backgroundColor: theme.surface, borderColor: theme.border},
          ]}>
          <TrimesterTabs week={selectedWeek} onSelectWeek={selectWeek} />
          <WeekSelector week={selectedWeek} onSelectWeek={selectWeek} />
          <ProgressBar week={selectedWeek} />
        </View>
      ) : null}

      <View style={styles.hero}>
        <WeekImage
          week={selectedWeek}
          onSwipe={swipeWeek}
          illustrationSize={imageSize}
        />
        <Text style={[styles.trimesterLabel, {color: theme.pink}]}>
          {details.trimester === 1
            ? 'FIRST TRIMESTER'
            : details.trimester === 2
            ? 'SECOND TRIMESTER'
            : 'THIRD TRIMESTER'}
        </Text>
        <Text style={[styles.weekHeading, {color: theme.ink}]}>
          {progressForSelectedDate &&
          selectedWeek === clampWeek(progressForSelectedDate.week)
            ? `${progressForSelectedDate.week} weeks, ${progressForSelectedDate.day} days`
            : `${selectedWeek} ${selectedWeek === 1 ? 'week' : 'weeks'}`}
        </Text>
        {!progressForSelectedDate ? (
          <Text style={[styles.dateHint, {color: theme.muted}]}>
            Add your due date to see your exact pregnancy day.
          </Text>
        ) : null}
      </View>

      <WeekDetailCard details={details} />
    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    paddingBottom: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 48,
    justifyContent: 'space-between',
  },
  fixedTopBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    height: 66,
    paddingBottom: 8,
    paddingHorizontal: 18,
    paddingTop: 10,
    zIndex: 1,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.palePink,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  brandName: {
    color: colors.pink,
    fontSize: 20,
    fontWeight: '800',
    left: 0,
    position: 'absolute',
    right: 0,
    textAlign: 'center',
  },
  calendarButton: {
    alignItems: 'center',
    backgroundColor: colors.palePink,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  dateHeading: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 8,
    textAlign: 'center',
  },
  weekPicker: {
    backgroundColor: colors.palePink,
    borderRadius: 20,
    marginBottom: 10,
    padding: 10,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
    paddingTop: 8,
  },
  trimesterLabel: {
    color: colors.pink,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 12,
  },
  weekHeading: {
    color: colors.pink,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 4,
    textAlign: 'center',
  },
  dateHint: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
});

export default PregnancyWeekScreen;
