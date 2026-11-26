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
import { Baby, CalendarDays, Heart, Plus, Scale } from 'lucide-react-native';
import CalendarStrip from '../components/pregnancyWeeks/CalendarStrip';
import ProgressBar from '../components/pregnancyWeeks/ProgressBar';
import TrimesterTabs from '../components/pregnancyWeeks/TrimesterTabs';
import WeekDetailCard from '../components/pregnancyWeeks/WeekDetailCard';
import WeekImage from '../components/pregnancyWeeks/WeekImage';
import WeekNavigation from '../components/pregnancyWeeks/WeekNavigation';
import WeekSelector from '../components/pregnancyWeeks/WeekSelector';
import { getPregnancyWeek } from '../data/pregnancyWeeks';
import { useHealthData } from '../state/HealthDataContext';
import { colors } from '../theme/colors';
import { calculatePregnancyProgress } from '../utils/pregnancyCalculator';

const STORAGE_KEY = '@pregnancy_aico/last_pregnancy_week';
const clampWeek = week => Math.min(40, Math.max(1, Math.floor(week)));

const quickActions = [
  { title: 'Details', icon: Baby },
  { title: 'Symptoms', icon: Plus, route: 'Symptoms' },
  { title: 'Care', icon: Heart, route: 'Appointment' },
  { title: 'Weight', icon: Scale, route: 'WeightTracker' },
];

const PregnancyWeekScreen = ({ navigation }) => {
  const { healthData, hydrated } = useHealthData();
  const progress = calculatePregnancyProgress(healthData);
  const currentWeek = progress ? clampWeek(progress.week) : 1;
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const progressForSelectedDate = calculatePregnancyProgress(
    healthData,
    selectedDate,
  );
  const [initialized, setInitialized] = useState(false);
  const [weekPickerVisible, setWeekPickerVisible] = useState(false);
  const [activeAction, setActiveAction] = useState('Details');
  const didInitialize = useRef(false);
  const saveErrorShown = useRef(false);
  const scrollRef = useRef(null);
  const detailsOffset = useRef(0);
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

  const openDetails = useCallback(() => {
    scrollRef.current?.scrollTo({
      y: detailsOffset.current,
      animated: true,
    });
  }, []);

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
    if (!hydrated || didInitialize.current) {
      return undefined;
    }

    didInitialize.current = true;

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
  }, [currentWeek, hydrated, progress]);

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
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <View style={styles.brandMark}>
          <Baby color={colors.pink} size={22} />
        </View>
        <Text style={styles.brandName}>PregnancyAI</Text>
        <TouchableOpacity
          accessibilityLabel={
            weekPickerVisible ? 'Close week selector' : 'Open week selector'
          }
          accessibilityRole="button"
          onPress={() => setWeekPickerVisible(value => !value)}
          style={styles.calendarButton}
        >
          <CalendarDays color={colors.ink} size={22} />
        </TouchableOpacity>
      </View>

      <Text style={styles.dateHeading}>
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
        <View style={styles.weekPicker}>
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
        <Text style={styles.trimesterLabel}>
          {details.trimester === 1
            ? 'FIRST TRIMESTER'
            : details.trimester === 2
            ? 'SECOND TRIMESTER'
            : 'THIRD TRIMESTER'}
        </Text>
        <Text style={styles.weekHeading}>
          {progressForSelectedDate &&
          selectedWeek === clampWeek(progressForSelectedDate.week)
            ? `${progressForSelectedDate.week} weeks, ${progressForSelectedDate.day} days`
            : `${selectedWeek} ${selectedWeek === 1 ? 'week' : 'weeks'}`}
        </Text>
        {!progressForSelectedDate ? (
          <Text style={styles.dateHint}>
            Add your due date to see your exact pregnancy day.
          </Text>
        ) : null}
        <WeekNavigation week={selectedWeek} onSelectWeek={selectWeek} compact />
      </View>

      <View style={styles.quickActions}>
        {quickActions.map(action => {
          const Icon = action.icon;
          const selected = activeAction === action.title;
          return (
            <TouchableOpacity
              key={action.title}
              accessibilityLabel={action.title}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setActiveAction(action.title);
                if (action.route) {
                  navigation.navigate(action.route);
                } else {
                  openDetails();
                }
              }}
              style={styles.quickAction}
            >
              <View
                style={[
                  styles.quickActionIcon,
                  selected && styles.quickActionIconActive,
                ]}
              >
                <Icon
                  color={selected ? colors.surface : colors.pink}
                  size={23}
                />
              </View>
              <Text
                style={[
                  styles.quickActionLabel,
                  selected && styles.quickActionLabelActive,
                ]}
              >
                {action.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        onLayout={event => {
          detailsOffset.current = event.nativeEvent.layout.y;
        }}
      >
        <WeekDetailCard details={details} />
      </View>
    </ScrollView>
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
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
    marginTop: 8,
  },
  quickAction: {
    alignItems: 'center',
    minHeight: 88,
    width: '23%',
  },
  quickActionIcon: {
    alignItems: 'center',
    backgroundColor: colors.palePink,
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  quickActionIconActive: {
    backgroundColor: colors.pink,
  },
  quickActionLabel: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 7,
  },
  quickActionLabelActive: {
    color: colors.ink,
    fontWeight: '700',
  },
});

export default PregnancyWeekScreen;
