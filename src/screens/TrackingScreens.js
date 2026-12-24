import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Send,
  Sparkles,
} from 'lucide-react-native';
import DateWheelField from '../components/DateWheelField';
import {useHealthData} from '../state/HealthDataContext';
import AlertCard from '../components/safety/AlertCard';
import {ALERT_TEXT} from '../config/redFlags';
import {useSafetyEvents} from '../hooks/useSafetyEvents';
import {useAppTheme} from '../state/ThemeContext';
import {triageMessage} from '../utils/triage';
import {getChatReply} from '../utils/chatFaq';
import {
  addDays,
  daysBetween,
  formatDate,
  formatDisplayDate,
  formatUtcDate,
  getCyclePatternInsight,
  getCycleSummary,
  getBabySizeComparison,
  getExpectedPeriodDates,
  getFertilityEstimate,
  getPregnancyProgress,
  getTrimesterProgress,
  parseDate,
  toStorageDate,
} from '../utils/healthDates';
import {getTimeParts} from '../utils/reminders';
import {
  MAX_WATER_TIMES,
  normalizeNotificationPreferences,
} from '../notifications/notificationPreferences';
import {
  calculatePregnancyProgress,
  getPregnancyDueDate,
} from '../utils/pregnancyCalculator';
import AppointmentsScreen from './Medical/AppointmentsScreen';
import MedicineReminderScreen from './Medical/MedicineReminderScreen';

const colors = {
  background: '#FFF8FC',
  surface: '#FFFFFF',
  ink: '#17131A',
  muted: '#817783',
  pink: '#D85A7F',
  palePink: '#FDE3EC',
  border: '#F0E7ED',
  green: '#438C6A',
};

const healthChatIcon = require('../assets/images/health-chat.png');
const doctorAppointmentIcon = require('../assets/images/doctor-appointment.png');
const moodIcon = require('../assets/images/mood.png');
const symptomCheckinIcon = require('../assets/images/symptom-checkin.png');
const pregnancyTestIcon = require('../assets/images/pregnancy-test.png');
const ovulationFertileWindowIcon = require('../assets/images/ovulation-fertile-window.png');

const Page = ({
  title,
  subtitle,
  children,
  hideHeader = false,
  navigation,
  showBack = false,
  compactHeader = false,
  contentStyle,
  keyboardAware = false,
  footer,
  fixedHeader = false,
}) => {
  const {colors: theme} = useAppTheme();
  const header = (
    <>
      {showBack ? (
        <TouchableOpacity
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={[
            styles.pageBackButton,
            {backgroundColor: theme.surface},
          ]}>
          <ChevronLeft size={22} color={theme.ink} />
        </TouchableOpacity>
      ) : null}
      <Text
        style={[
          styles.pageTitle,
          {color: theme.ink},
          compactHeader && styles.logPeriodPageTitle,
        ]}>
        {title}
      </Text>
      <Text
        style={[
          styles.pageSubtitle,
          {color: theme.muted},
          compactHeader && styles.logPeriodPageSubtitle,
          fixedHeader && styles.fixedPageSubtitle,
        ]}>
        {subtitle}
      </Text>
    </>
  );
  const pageScroll = (
    <ScrollView
      style={[
        keyboardAware && styles.keyboardPageScroll,
        {backgroundColor: theme.background},
      ]}
      contentContainerStyle={[
        styles.pageContent,
        {backgroundColor: theme.background},
        fixedHeader && styles.pageContentBelowHeader,
        contentStyle,
      ]}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {!hideHeader && !fixedHeader ? header : null}
      {children}
    </ScrollView>
  );

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: theme.background}]}>
      {!hideHeader && fixedHeader ? (
        <View
          style={[
            styles.fixedPageHeader,
            {backgroundColor: theme.background, borderBottomColor: theme.border},
          ]}>
          {header}
        </View>
      ) : null}
      {keyboardAware ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
          style={styles.keyboardPage}>
          {pageScroll}
          {footer}
        </KeyboardAvoidingView>
      ) : (
        pageScroll
      )}
    </SafeAreaView>
  );
};

const SectionTitle = ({children}) => {
  const {colors: theme} = useAppTheme();
  return <Text style={[styles.sectionTitle, {color: theme.ink}]}>{children}</Text>;
};

const PrimaryButton = ({title, onPress, disabled = false}) => {
  const {colors: theme} = useAppTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.primaryButton,
        {backgroundColor: theme.pink},
        disabled && styles.disabledButton,
      ]}>
      <Text style={styles.primaryButtonText}>{title}</Text>
    </TouchableOpacity>
  );
};

const Choice = ({label, selected, onPress}) => {
  const {colors: theme} = useAppTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{selected}}
      onPress={onPress}
      style={[
        styles.choice,
        {
          backgroundColor: selected ? theme.palePink : theme.surface,
          borderColor: selected ? theme.pink : theme.border,
        },
      ]}>
      <Text
        style={[
          styles.choiceText,
          {color: selected ? theme.pink : theme.ink},
        ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const CycleScreenContent = ({navigation, route, calendarOnly = false}) => {
  const {colors: theme, isDark} = useAppTheme();
  const {healthData, updateHealthData} = useHealthData();
  const isTtcTracker = healthData.userType === 'ttc';
  const isCalendarOnly = calendarOnly || route?.name === 'LogPeriod';
  const useCycleCalendar = isTtcTracker || isCalendarOnly;
  const showFertility = isTtcTracker && !isCalendarOnly;
  const summary = getCycleSummary(healthData.periods, healthData.cycleLength);
  const cycleInsight = getCyclePatternInsight(
    healthData.periods,
    healthData.cycleLength,
  );
  const fertilityEstimate = getFertilityEstimate(
    healthData.periods,
    healthData.cycleLength,
  );
  const sortedPeriods = [...healthData.periods]
    .filter(period => parseDate(period.startDate))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const latestPeriod = sortedPeriods[sortedPeriods.length - 1];
  const ongoingPeriod = [...sortedPeriods].reverse().find(period => !period.endDate);
  const [lastPeriodDate, setLastPeriodDate] = useState(
    formatDisplayDate(parseDate(latestPeriod?.startDate)),
  );
  const [cycleLength, setCycleLength] = useState(
    `${healthData.cycleLength || 28}`,
  );
  const [periodDurationDays, setPeriodDurationDays] = useState(
    `${healthData.periodDurationDays || 5}`,
  );
  useEffect(() => {
    const sortedLatest = [...healthData.periods]
      .filter(period => parseDate(period.startDate))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    setLastPeriodDate(
      formatDisplayDate(parseDate(sortedLatest[sortedLatest.length - 1]?.startDate)),
    );
    setCycleLength(`${healthData.cycleLength || 28}`);
    setPeriodDurationDays(`${healthData.periodDurationDays || 5}`);
  }, [
    healthData.cycleLength,
    healthData.periodDurationDays,
    healthData.periods,
  ]);
  const [month, setMonth] = useState(() => {
    const initialDate = parseDate(route?.params?.startDate) || new Date();
    return new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() =>
    formatDate(parseDate(route?.params?.startDate) || new Date()),
  );
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const calendarStart = new Date(
    month.getFullYear(),
    month.getMonth(),
    1 - monthStart.getDay(),
  );
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarCellCount = useCycleCalendar
    ? 42
    : Math.ceil((monthStart.getDay() + dayCount) / 7) * 7;
  const calendar = Array.from({length: calendarCellCount}, (_, index) => {
    const date = new Date(
      calendarStart.getFullYear(),
      calendarStart.getMonth(),
      calendarStart.getDate() + index,
    );
    const inMonth = date.getMonth() === month.getMonth();
    return {
      date,
      day: useCycleCalendar || inMonth ? date.getDate() : null,
      dateKey: useCycleCalendar || inMonth ? formatDate(date) : '',
      inMonth,
    };
  });
  const periodDates = new Set();
  const fertileDates = new Set();
  const expectedPeriodDates = new Set();
  const ovulationDate = showFertility && fertilityEstimate
    ? formatUtcDate(fertilityEstimate.ovulation)
    : '';
  const selectedDateValue = parseDate(selectedCalendarDate);
  const selectedCycleDay =
    selectedDateValue && latestPeriod
      ? daysBetween(parseDate(latestPeriod.startDate), selectedDateValue) + 1
      : null;
  const calendarToday = parseDate(formatDate(new Date()));
  const defaultPeriodDuration =
    Number.isInteger(healthData.periodDurationDays) &&
    healthData.periodDurationDays >= 1 &&
    healthData.periodDurationDays <= 10
      ? healthData.periodDurationDays
      : 5;
  getExpectedPeriodDates(
    healthData.periods,
    healthData.cycleLength,
    defaultPeriodDuration,
    parseDate(formatDate(calendar[0].date)),
    parseDate(formatDate(calendar[calendar.length - 1].date)),
  ).forEach(date => expectedPeriodDates.add(date));
  healthData.periods.forEach(period => {
    const start = parseDate(period.startDate);
    const savedEnd = parseDate(period.endDate);
    if (!start) {
      return;
    }

    const estimatedEnd = addDays(start, defaultPeriodDuration - 1);
    const end = savedEnd && savedEnd >= start ? savedEnd : estimatedEnd;
    const visibleEnd =
      !savedEnd && calendarToday && end > calendarToday
        ? calendarToday
        : end;
    for (
      let offset = 0;
      offset <= Math.min(daysBetween(start, visibleEnd), 14);
      offset += 1
    ) {
      periodDates.add(formatUtcDate(addDays(start, offset)));
    }
  });
  if (showFertility && fertilityEstimate) {
    const fertileDays = daysBetween(
      fertilityEstimate.fertileStart,
      fertilityEstimate.fertileEnd,
    );
    for (let offset = 0; offset <= fertileDays; offset += 1) {
      fertileDates.add(
        formatUtcDate(addDays(fertilityEstimate.fertileStart, offset)),
      );
    }
  }
  const selectedDateDescription = periodDates.has(selectedCalendarDate)
    ? 'Logged period'
    : selectedCalendarDate === ovulationDate
    ? 'Estimated ovulation day'
    : fertileDates.has(selectedCalendarDate)
    ? 'Estimated fertile window'
    : expectedPeriodDates.has(selectedCalendarDate)
    ? 'Expected period'
    : 'No cycle event estimated';
  const selectedPeriod = healthData.periods.find(
    period => period.startDate === selectedCalendarDate,
  );
  const canLogSelectedDate =
    selectedCalendarDate <= formatDate(new Date());
  const changeCalendarMonth = offset => {
    const nextMonth = new Date(
      month.getFullYear(),
      month.getMonth() + offset,
      1,
    );
    setMonth(nextMonth);
    setSelectedCalendarDate(formatDate(nextMonth));
  };

  const saveCycleSetup = () => {
    const cycleDays = Number(cycleLength);
    const bleedingDays = Number(periodDurationDays);
    const today = formatDate(new Date());
    const lastPeriodIso = toStorageDate(lastPeriodDate);
    if (
      !Number.isInteger(cycleDays) ||
      cycleDays < 15 ||
      cycleDays > 60 ||
      !Number.isInteger(bleedingDays) ||
      bleedingDays < 1 ||
      bleedingDays > 10
    ) {
      Alert.alert(
        'Check cycle details',
        'Enter a cycle length from 15 to 60 days and a bleeding duration from 1 to 10 days.',
      );
      return;
    }
    if (lastPeriodDate && (!lastPeriodIso || lastPeriodIso > today)) {
      Alert.alert(
        'Check last period date',
        'Enter a valid date in YYYY-MM-DD format that is not in the future.',
      );
      return;
    }

    updateHealthData('cycleLength', cycleDays);
    updateHealthData('periodDurationDays', bleedingDays);
    if (lastPeriodIso) {
      updateHealthData('periods', periods => {
        const setupPeriodId = 'cycle-setup-last-period';
        const existingPeriod = periods.find(
          period =>
            period.id !== setupPeriodId &&
            period.startDate === lastPeriodIso,
        );
        const otherPeriods = periods.filter(period => period.id !== setupPeriodId);
        if (existingPeriod) {
          return otherPeriods;
        }
        return [
          ...otherPeriods,
          {
            id: setupPeriodId,
            startDate: lastPeriodIso,
            endDate: formatUtcDate(
              addDays(parseDate(lastPeriodIso), bleedingDays - 1),
            ),
            flow: '',
            symptoms: [],
          },
        ];
      });
    }
    Alert.alert('Cycle setup saved', 'Your cycle estimates have been updated.');
  };

  const cycleSummaryCard = (
    <View
      style={[
        styles.cycleCard,
        {backgroundColor: theme.surface, borderColor: theme.border},
      ]}>
      <Text style={[styles.cardEyebrow, {color: theme.pink}]}>
        CURRENT CYCLE
      </Text>
      <Text style={[styles.cycleDay, {color: theme.ink}]}>
        {summary.cycleDay ? `Day ${summary.cycleDay}` : 'No period logged yet'}
      </Text>
      <Text style={[styles.cardSupporting, {color: theme.muted}]}>
        {summary.nextPeriod
          ? `Estimated next period: ${formatDisplayDate(summary.nextPeriod)}`
          : 'Log a period to start seeing cycle estimates.'}
      </Text>
      {summary.nextPeriod ? (
        <Text style={[styles.cardSupporting, {color: theme.muted}]}>
          {summary.delayedDays
            ? `${summary.delayedDays} days past estimate`
            : summary.daysUntilPeriod
            ? `Estimated in ${summary.daysUntilPeriod} days`
            : 'Estimated today'}
        </Text>
      ) : null}
      {summary.cycleDay && !isTtcTracker ? (
        <Text style={[styles.cardSupporting, {color: theme.muted}]}>
          Current cycle day: {summary.cycleDay}
        </Text>
      ) : null}
      <Text style={[styles.estimateNote, {color: theme.muted}]}>
        Predictions are estimates, not guaranteed dates.
      </Text>
    </View>
  );
  const cycleSetupForm = (
    <>
      <SectionTitle>Cycle setup</SectionTitle>
      <Text style={[styles.inputLabel, {color: theme.ink}]}>
        Last period start date
      </Text>
      <DateWheelField
        variant="past_recent"
        accessibilityLabel="Last period start date"
        onChangeText={setLastPeriodDate}
        style={[
          styles.input,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
        value={lastPeriodDate}
        maxDate={formatDate(new Date())}
      />
      <View style={styles.inputRow}>
        <View style={styles.inputColumn}>
          <Text style={[styles.inputLabel, {color: theme.ink}]}>
            Cycle length (days)
          </Text>
          <TextInput
            keyboardType="number-pad"
            keyboardAppearance={isDark ? 'dark' : 'light'}
            onChangeText={setCycleLength}
            placeholder="28"
            placeholderTextColor={theme.muted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.ink,
              },
            ]}
            value={cycleLength}
          />
        </View>
        <View style={styles.inputColumn}>
          <Text style={[styles.inputLabel, {color: theme.ink}]}>
            Bleeding (days)
          </Text>
          <TextInput
            keyboardType="number-pad"
            keyboardAppearance={isDark ? 'dark' : 'light'}
            onChangeText={setPeriodDurationDays}
            placeholder="5"
            placeholderTextColor={theme.muted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.ink,
              },
            ]}
            value={periodDurationDays}
          />
        </View>
      </View>
      <PrimaryButton title="Save cycle setup" onPress={saveCycleSetup} />
    </>
  );

  return (
    <Page
      navigation={navigation}
      title={
        isCalendarOnly
          ? 'Log period'
          : isTtcTracker
            ? 'Your TTC calendar'
            : 'Your cycle'
      }
      subtitle={
        isCalendarOnly
          ? 'View your logged and estimated period days month by month.'
          : isTtcTracker
          ? 'See your period, fertile window and estimated ovulation.'
          : 'Your period and cycle estimates at a glance.'
      }
      showBack={isCalendarOnly}
      compactHeader={isCalendarOnly}
      contentStyle={isCalendarOnly ? styles.logPeriodPageContent : null}>
      {!isCalendarOnly && !isTtcTracker ? cycleSummaryCard : null}
      {!isCalendarOnly && !isTtcTracker ? cycleSetupForm : null}
      <View
        style={[
          styles.calendarCard,
          {backgroundColor: theme.surface, borderColor: theme.border},
          isCalendarOnly
            ? styles.logPeriodCalendarCard
            : useCycleCalendar
              ? styles.calendarCardTtc
              : null,
        ]}>
        <View
          style={[
            styles.calendarHeader,
            isCalendarOnly
              ? styles.logPeriodCalendarHeader
              : useCycleCalendar
                ? styles.calendarHeaderTtc
                : null,
          ]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => changeCalendarMonth(-1)}>
            {isCalendarOnly ? (
              <View style={styles.logPeriodCalendarArrow}>
                <ChevronLeft size={19} color={colors.pink} />
              </View>
            ) : (
              <Text
                style={[
                  styles.calendarArrow,
                  useCycleCalendar ? styles.calendarArrowTtc : null,
                ]}>
                ‹
              </Text>
            )}
          </TouchableOpacity>
          <Text
            style={[
              styles.calendarMonth,
              {color: theme.ink},
              isCalendarOnly
                ? styles.logPeriodCalendarMonth
                : useCycleCalendar
                  ? styles.calendarMonthTtc
                  : null,
            ]}>
            {month.toLocaleDateString(undefined, {month: 'long', year: 'numeric'})}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => changeCalendarMonth(1)}>
            {isCalendarOnly ? (
              <View style={styles.logPeriodCalendarArrow}>
                <ChevronRight size={19} color={colors.pink} />
              </View>
            ) : (
              <Text
                style={[
                  styles.calendarArrow,
                  useCycleCalendar ? styles.calendarArrowTtc : null,
                ]}>
                ›
              </Text>
            )}
          </TouchableOpacity>
        </View>
        <View
          style={[
            styles.calendarWeek,
            isCalendarOnly
              ? styles.logPeriodCalendarWeek
              : useCycleCalendar
                ? styles.calendarWeekTtc
                : null,
          ]}>
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
            <Text
              key={day}
              style={[
                styles.calendarWeekday,
                {color: theme.muted},
                isCalendarOnly
                  ? styles.logPeriodCalendarWeekday
                  : useCycleCalendar
                    ? styles.calendarWeekdayTtc
                    : null,
              ]}>
              {day}
            </Text>
          ))}
        </View>
        {Array.from({length: calendar.length / 7}, (_, row) => (
          <View
            key={row}
            style={[
              styles.calendarWeek,
              isCalendarOnly
                ? styles.logPeriodCalendarWeek
                : useCycleCalendar
                  ? styles.calendarWeekTtc
                  : null,
            ]}>
            {calendar.slice(row * 7, row * 7 + 7).map((item, column) => {
                const {date, day, dateKey, inMonth} = item;
                const isPeriodDay = periodDates.has(dateKey);
                const isFertileDay = fertileDates.has(dateKey);
                const isExpectedPeriodDay = expectedPeriodDates.has(dateKey);
                const periodContinuesLeft =
                  column > 0 &&
                  date &&
                  periodDates.has(formatUtcDate(addDays(date, -1)));
                const periodContinuesRight =
                  column < 6 &&
                  date &&
                  periodDates.has(formatUtcDate(addDays(date, 1)));
                const fertileContinuesLeft =
                  column > 0 &&
                  date &&
                  fertileDates.has(formatUtcDate(addDays(date, -1)));
                const fertileContinuesRight =
                  column < 6 &&
                  date &&
                  fertileDates.has(formatUtcDate(addDays(date, 1)));
                const expectedPeriodContinuesLeft =
                  column > 0 &&
                  date &&
                  expectedPeriodDates.has(formatUtcDate(addDays(date, -1)));
                const expectedPeriodContinuesRight =
                  column < 6 &&
                  date &&
                  expectedPeriodDates.has(formatUtcDate(addDays(date, 1)));
                return (
                  <TouchableOpacity
                    activeOpacity={useCycleCalendar ? 0.75 : 1}
                    accessibilityRole="button"
                    accessibilityLabel={
                      date
                        ? `${formatDisplayDate(parseDate(dateKey))}${isPeriodDay ? ', period' : ''}${isFertileDay ? ', estimated fertile window' : ''}${dateKey === ovulationDate ? ', estimated ovulation' : ''}${isExpectedPeriodDay ? ', expected period' : ''}`
                        : 'Outside calendar'
                    }
                    accessibilityState={{
                      selected:
                        useCycleCalendar && selectedCalendarDate === dateKey,
                    }}
                    disabled={!date}
                    onPress={() => date && setSelectedCalendarDate(dateKey)}
                    key={`${row}-${column}`}
                    style={[
                      useCycleCalendar
                        ? styles.calendarDayTtc
                        : styles.calendarDay,
                      isCalendarOnly && styles.logPeriodCalendarDay,
                      useCycleCalendar &&
                        !inMonth &&
                        styles.calendarAdjacentDayTtc,
                      isCalendarOnly &&
                        !inMonth &&
                        styles.logPeriodAdjacentDay,
                      isPeriodDay &&
                        (useCycleCalendar
                          ? styles.periodCalendarDayTtc
                          : styles.periodCalendarDay),
                      isCalendarOnly &&
                        isPeriodDay &&
                        styles.logPeriodLoggedDay,
                      useCycleCalendar &&
                        isPeriodDay &&
                        (periodContinuesLeft && periodContinuesRight
                          ? styles.calendarRangeMiddleTtc
                          : periodContinuesLeft
                          ? styles.calendarRangeEndTtc
                          : periodContinuesRight
                          ? styles.calendarRangeStartTtc
                          : null),
                      isTtcTracker &&
                        isFertileDay &&
                        styles.fertileCalendarDayTtc,
                      isTtcTracker &&
                        isFertileDay &&
                        (fertileContinuesLeft && fertileContinuesRight
                          ? styles.calendarRangeMiddleTtc
                          : fertileContinuesLeft
                          ? styles.calendarRangeEndTtc
                          : fertileContinuesRight
                          ? styles.calendarRangeStartTtc
                          : null),
                      useCycleCalendar &&
                        isExpectedPeriodDay &&
                        (isCalendarOnly
                          ? styles.logPeriodEstimatedDay
                          : styles.expectedPeriodCalendarDayTtc),
                      useCycleCalendar &&
                        isExpectedPeriodDay &&
                        (expectedPeriodContinuesLeft &&
                        expectedPeriodContinuesRight
                          ? styles.calendarRangeMiddleTtc
                          : expectedPeriodContinuesLeft
                          ? styles.expectedPeriodRangeEndTtc
                          : expectedPeriodContinuesRight
                          ? styles.expectedPeriodRangeStartTtc
                          : styles.expectedPeriodSingleTtc),
                      !useCycleCalendar &&
                        isExpectedPeriodDay &&
                        styles.predictedCalendarDay,
                      isTtcTracker &&
                        dateKey === ovulationDate &&
                        styles.ovulationCalendarDayTtc,
                      isTtcTracker &&
                        !isCalendarOnly &&
                        dateKey === selectedCalendarDate &&
                        dateKey !== ovulationDate &&
                        styles.selectedCalendarDayTtc,
                    ]}>
                    {day ? (
                      useCycleCalendar ? (
                        dateKey === ovulationDate ? (
                          <View
                            accessibilityLabel={`Estimated ovulation, ${day}`}
                            style={styles.ovulationMarkerTtc}>
                            <Text style={styles.ovulationMarkerLabelTtc}>
                              OVULATION
                            </Text>
                            <View style={styles.ovulationMarkerDateTtc}>
                              <Text style={styles.ovulationMarkerDateTextTtc}>
                                {day}
                              </Text>
                            </View>
                          </View>
                        ) : (
                          <Text
                            style={[
                              styles.calendarDayTextTtc,
                              {color: theme.ink},
                              !inMonth && styles.calendarAdjacentDayTextTtc,
                              isFertileDay && styles.fertileCalendarDayTextTtc,
                              isExpectedPeriodDay &&
                                styles.predictedCalendarDayTextTtc,
                              isCalendarOnly &&
                                isPeriodDay &&
                                styles.logPeriodLoggedText,
                            ]}>
                            {day}
                          </Text>
                        )
                      ) : isPeriodDay ? (
                        <>
                          <Text style={styles.periodCalendarEmoji}>🩸</Text>
                          <Text
                            style={[
                              styles.calendarDayText,
                              {color: theme.ink},
                              styles.periodCalendarDayText,
                            ]}>
                            {day}
                          </Text>
                        </>
                      ) : (
                        <Text
                          style={[
                            styles.calendarDayText,
                            {color: theme.ink},
                            isExpectedPeriodDay &&
                              styles.predictedCalendarDayText,
                          ]}>
                          {day}
                        </Text>
                      )
                    ) : null}
                  </TouchableOpacity>
                );
            })}
          </View>
        ))}
        {isCalendarOnly ? (
          <View style={styles.logPeriodLegend}>
            <View style={styles.logPeriodLegendItem}>
              <View
                style={[
                  styles.logPeriodLegendSwatch,
                  styles.logPeriodLoggedSwatch,
                ]}
              />
              <Text style={styles.logPeriodLegendText}>Logged</Text>
            </View>
            <View style={styles.logPeriodLegendItem}>
              <View
                style={[
                  styles.logPeriodLegendSwatch,
                  styles.logPeriodEstimatedSwatch,
                ]}
              />
              <Text style={styles.logPeriodLegendText}>Estimated</Text>
            </View>
          </View>
        ) : isTtcTracker ? (
          <View style={styles.calendarLegendTtc}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendPeriodTtc]} />
              <Text style={styles.legendLabel}>Period</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendFertileTtc]} />
              <Text style={styles.legendLabel}>Fertile</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendOvulationTtc]} />
              <Text style={styles.legendLabel}>Ovulation</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendExpectedTtc]} />
              <Text style={styles.legendLabel}>Expected period</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.calendarLegend}>
            🩸 Logged period days · outlined dates: estimated periods
          </Text>
        )}
      </View>

      {useCycleCalendar ? (
        <View style={styles.selectedDateCardTtc}>
          <View style={styles.selectedDateCopyTtc}>
            <Text style={styles.selectedDateLabelTtc}>SELECTED DAY</Text>
            <Text style={styles.selectedDateValueTtc}>
              {selectedDateValue
                ? formatDisplayDate(selectedDateValue)
                : 'Choose a date'}
            </Text>
          </View>
          <View style={styles.selectedDateStatusTtc}>
            <Text
              style={[
                styles.selectedDateStatusTextTtc,
                isCalendarOnly && styles.logPeriodSelectedStatusText,
              ]}>
              {selectedDateDescription}
            </Text>
            {selectedCycleDay > 0 ? (
              <Text style={styles.selectedDateCycleTextTtc}>
                Cycle day {selectedCycleDay}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {isCalendarOnly ? null : isTtcTracker ? (
      <View style={styles.fertilityCard}>
        <Image
          accessibilityLabel="Ovulation and fertile window"
          source={ovulationFertileWindowIcon}
          style={styles.fertilityIcon}
        />
        <Text style={styles.fertilityTitle}>Fertile-window timing</Text>
        <Text style={styles.fertilitySubtitle}>
          Relative estimate across the days around ovulation
        </Text>
        {fertilityEstimate ? (
          <>
            <View style={styles.chartLabels}>
              <Text style={styles.chartAxisLabel}>Relative timing</Text>
              <Text style={styles.chartAxisLabel}>Higher near ovulation</Text>
            </View>
            <View style={styles.fertilityChart}>
              {[
                {label: '−5', height: 24},
                {label: '−4', height: 38},
                {label: '−3', height: 56},
                {label: '−2', height: 78},
                {label: '−1', height: 96},
                {label: 'Ov.', height: 112},
                {label: '+1', height: 64},
              ].map((day, index) => (
                <View key={day.label} style={styles.chartColumn}>
                  <View
                    style={[
                      styles.chartBar,
                      {height: day.height},
                      index === 5 && styles.chartOvulationBar,
                    ]}
                  />
                  <Text
                    style={[
                      styles.chartDayLabel,
                      index === 5 && styles.chartOvulationLabel,
                    ]}>
                    {day.label}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.fertilityDate}>
              Estimated fertile window:{' '}
              {formatDisplayDate(fertilityEstimate.fertileStart)} –{' '}
              {formatDisplayDate(fertilityEstimate.fertileEnd)}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.infoText}>
              Log a recent period to see a calendar-based fertile-window estimate.
            </Text>
            <PrimaryButton
              title="Log a period"
              onPress={() => navigation.navigate('LogPeriod')}
            />
          </>
        )}
        <Text style={styles.estimateNote}>
          This is a relative calendar estimate, not a personal chance of
          pregnancy or a confirmation of ovulation.
        </Text>
      </View>
      ) : (
        <View style={styles.ovulationCard}>
          <View style={styles.ovulationBadge}>
            <Text style={styles.ovulationBadgeLabel}>OVULATION</Text>
            <Text style={styles.ovulationBadgeDate}>
              {fertilityEstimate
                ? fertilityEstimate.ovulation.getUTCDate()
                : '—'}
            </Text>
          </View>
          <View style={styles.ovulationCopy}>
            <Text style={styles.infoTitle}>Estimated fertile window</Text>
            <Text style={styles.infoText}>
              {fertilityEstimate
                ? `${formatDisplayDate(fertilityEstimate.fertileStart)} – ${formatDisplayDate(fertilityEstimate.fertileEnd)}`
                : 'Log a recent period to see an estimate for this cycle.'}
            </Text>
            {fertilityEstimate ? (
              <Text style={styles.estimateNote}>
                Estimated ovulation: {formatDisplayDate(fertilityEstimate.ovulation)}
              </Text>
            ) : null}
          </View>
        </View>
      )}

      {!isCalendarOnly && isTtcTracker ? cycleSummaryCard : null}
      {!isCalendarOnly && isTtcTracker ? cycleSetupForm : null}

      {!isCalendarOnly ? (
      <>
      <SectionTitle>Cycle details</SectionTitle>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summary.averageLength} days</Text>
          <Text style={styles.statLabel}>Average cycle length</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {summary.delayedDays ? `${summary.delayedDays} days` : '0 days'}
          </Text>
          <Text style={styles.statLabel}>Period delay</Text>
        </View>
      </View>
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>{cycleInsight.title}</Text>
        <Text style={styles.infoText}>{cycleInsight.message}</Text>
        {cycleInsight.cycleLengths.length ? (
          <Text style={styles.infoText}>
            Logged cycle lengths: {cycleInsight.cycleLengths.join(', ')} days
          </Text>
        ) : null}
      </View>
      {summary.irregular && (
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Consider checking in with a clinician</Text>
          <Text style={styles.infoText}>
            Your logged cycle lengths vary or fall outside common ranges. This tracker cannot diagnose a cause; contact a healthcare professional if you are concerned.
          </Text>
        </View>
      )}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Estimates are not contraception</Text>
        <Text style={styles.infoText}>
          Cycle predictions can be inaccurate, especially when cycles vary. They should not be used to prevent pregnancy.
        </Text>
      </View>
      <SectionTitle>Period history</SectionTitle>
      {sortedPeriods.length ? (
        [...sortedPeriods].reverse().map(period => (
          <View key={period.id} style={styles.listCard}>
            <Text style={styles.listTitle}>
              {formatDisplayDate(parseDate(period.startDate))}{period.endDate ? ` – ${formatDisplayDate(parseDate(period.endDate))}` : ' · Ongoing'}
            </Text>
            <Text style={styles.listSubtitle}>
              {[
                period.flow,
                period.mood ? `Mood: ${period.mood}` : '',
                ...(period.symptoms || []),
              ]
                .filter(Boolean)
                .join(' · ') || 'Period recorded'}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('PeriodEntry', {periodId: period.id})
              }>
              <Text style={styles.updatePeriodText}>Edit period log</Text>
            </TouchableOpacity>
          </View>
        ))
      ) : (
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>Your saved periods will appear here.</Text>
        </View>
      )}
      <PrimaryButton
        title={ongoingPeriod ? 'Update ongoing period' : 'Log period'}
        onPress={() =>
          navigation.navigate(
            ongoingPeriod ? 'PeriodEntry' : 'LogPeriod',
            ongoingPeriod ? {periodId: ongoingPeriod.id} : undefined,
          )
        }
      />
      </>
      ) : (
        <View style={styles.logPeriodAction}>
          <PrimaryButton
            title={
              selectedPeriod ? 'Edit period details' : 'Log period on this date'
            }
            disabled={!canLogSelectedDate}
            onPress={() =>
              navigation.navigate(
                'PeriodEntry',
                selectedPeriod
                  ? {periodId: selectedPeriod.id}
                  : {startDate: selectedCalendarDate},
              )
            }
          />
        </View>
      )}
    </Page>
  );
};

export const CycleScreen = props => <CycleScreenContent {...props} />;

export const LogPeriodScreen = props => (
  <CycleScreenContent {...props} calendarOnly />
);

export const FertilityScreen = ({navigation}) => {
  const {healthData} = useHealthData();
  if (healthData.userType === 'ttc') {
    return <CycleScreen navigation={navigation} />;
  }

  const cycle = getCycleSummary(healthData.periods, healthData.cycleLength);
  const fertilityEstimate = getFertilityEstimate(
    healthData.periods,
    healthData.cycleLength,
  );

  return (
    <Page
      navigation={navigation}
      title="Fertility planning"
      subtitle="Learn about an estimated fertile window based on your logged cycle.">
      <Image
        accessibilityLabel="Ovulation and fertile window"
        source={ovulationFertileWindowIcon}
        style={styles.screenIllustration}
      />
      <View style={styles.cycleCard}>
        <Text style={styles.cardEyebrow}>ESTIMATED FERTILE WINDOW</Text>
        <Text style={styles.cycleDay}>
          {fertilityEstimate
            ? `${formatDisplayDate(fertilityEstimate.fertileStart)} – ${formatDisplayDate(fertilityEstimate.fertileEnd)}`
            : 'Log a period first'}
        </Text>
        <Text style={styles.cardSupporting}>
          {fertilityEstimate
            ? `Estimated ovulation: ${formatDisplayDate(fertilityEstimate.ovulation)}`
            : cycle.delayedDays
            ? 'Log your next period to estimate the following fertile window.'
            : 'Cycle history is needed to make an estimate.'}
        </Text>
      </View>
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>These dates are only estimates</Text>
        <Text style={styles.infoText}>
          Ovulation timing varies, and calendar estimates can be inaccurate, especially with irregular cycles. This tool cannot confirm ovulation and must not be used as contraception. Ask a healthcare professional about fertility or pregnancy planning.
        </Text>
      </View>
      <PrimaryButton
        title="Review cycle history"
        onPress={() => navigation.navigate('Cycle')}
      />
    </Page>
  );
};

export const PregnancyTestScreen = ({navigation}) => {
  const {healthData, updateHealthData} = useHealthData();
  const [testDate, setTestDate] = useState(
    formatDisplayDate(parseDate(formatDate(new Date()))),
  );
  const [result, setResult] = useState('');
  const [note, setNote] = useState('');

  const saveTest = () => {
    const date = parseDate(testDate);
    if (!date || !result) {
      Alert.alert('Complete test details', 'Enter a valid date and choose a result.');
      return;
    }
    updateHealthData('pregnancyTests', current => [
      ...current,
      {
        id: `${Date.now()}`,
        date: toStorageDate(testDate),
        result,
        note: note.trim(),
      },
    ]);
    setResult('');
    setNote('');
  };

  return (
    <Page
      navigation={navigation}
      title="Pregnancy test history"
      subtitle="Keep a private record of test dates and results on this device.">
      <Image
        accessibilityLabel="Pregnancy test"
        source={pregnancyTestIcon}
        style={styles.screenIllustration}
      />
      <SectionTitle>Log a test</SectionTitle>
      <Text style={styles.inputLabel}>Test date</Text>
      <DateWheelField
        variant="general"
        accessibilityLabel="Pregnancy test date"
        onChangeText={setTestDate}
        style={styles.input}
        value={testDate}
        maxDate={null}
      />
      <Text style={styles.inputLabel}>Result</Text>
      <View style={styles.choiceWrap}>
        {['Positive', 'Negative', 'Unclear'].map(option => (
          <Choice
            key={option}
            label={option}
            selected={result === option}
            onPress={() => setResult(option)}
          />
        ))}
      </View>
      <Text style={styles.inputLabel}>Note (optional)</Text>
      <TextInput
        onChangeText={setNote}
        placeholder="Add a note"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={note}
      />
      <PrimaryButton title="Save test result" onPress={saveTest} />
      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          Home tests can be uncertain. Follow the test instructions and contact a
          qualified healthcare professional to discuss results or next steps.
        </Text>
      </View>
      <SectionTitle>Test history</SectionTitle>
      {[...healthData.pregnancyTests].reverse().length ? (
        [...healthData.pregnancyTests].reverse().map(test => (
          <View key={test.id} style={styles.listCard}>
            <Text style={styles.listTitle}>
              {formatDisplayDate(parseDate(test.date))} · {test.result}
            </Text>
            {test.note ? (
              <Text style={styles.listSubtitle}>{test.note}</Text>
            ) : null}
          </View>
        ))
      ) : (
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>Your test records will appear here.</Text>
        </View>
      )}
    </Page>
  );
};

const moods = [
  {label: 'Happy', icon: '😊'},
  {label: 'Calm', icon: '😌'},
  {label: 'Okay', icon: '🙂'},
  {label: 'Low', icon: '😔'},
  {label: 'Anxious', icon: '😟'},
  {label: 'Irritable', icon: '😣'},
];

export const MoodScreen = ({navigation}) => {
  const {healthData, updateHealthData} = useHealthData();
  const today = formatDate(new Date());
  const todayLog = healthData.dailyLogs[today] || {};
  const [selectedMood, setSelectedMood] = useState(todayLog.mood || '');
  const [note, setNote] = useState(todayLog.moodNote || '');
  const [saved, setSaved] = useState(false);

  return (
    <Page
      navigation={navigation}
      title="Mood check-in"
      subtitle="Take a moment to notice how you are feeling today.">
      <Image
        accessibilityLabel="Mood check-in"
        source={moodIcon}
        style={styles.screenIllustration}
      />
      <SectionTitle>Choose a mood</SectionTitle>
      <View style={styles.moodGrid}>
        {moods.map(mood => {
          const selected = selectedMood === mood.label;
          return (
            <TouchableOpacity
              key={mood.label}
              accessibilityRole="button"
              accessibilityState={{selected}}
              onPress={() => {
                setSelectedMood(mood.label);
                setSaved(false);
              }}
              style={[styles.moodOption, selected && styles.selectedMoodOption]}>
              <Text style={styles.moodEmoji}>{mood.icon}</Text>
              <Text style={styles.moodLabel}>{mood.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionTitle>Add a note</SectionTitle>
      <TextInput
        multiline
        onChangeText={text => {
          setNote(text);
          setSaved(false);
        }}
        placeholder="Anything you want to remember about today?"
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.multilineInput]}
        textAlignVertical="top"
        value={note}
      />
      {saved && <Text style={styles.successText}>Mood check-in saved on this device.</Text>}
      <PrimaryButton
        title="Save mood"
        disabled={!selectedMood}
        onPress={() => {
          updateHealthData('dailyLogs', current => ({
            ...current,
            [today]: {...(current[today] || {}), mood: selectedMood, moodNote: note},
          }));
          setSaved(true);
        }}
      />
    </Page>
  );
};

const symptomOptions = ['Cramps', 'Headache', 'Nausea', 'Fatigue', 'Bloating', 'Tenderness'];
const severityOptions = ['Mild', 'Moderate', 'Severe'];

export const SymptomsScreen = ({navigation}) => {
  const {healthData, updateHealthData} = useHealthData();
  const today = formatDate(new Date());
  const todayLog = healthData.dailyLogs[today] || {};
  const [selectedSymptoms, setSelectedSymptoms] = useState(todayLog.symptoms || []);
  const [severity, setSeverity] = useState(todayLog.symptomSeverity || '');
  const [note, setNote] = useState(todayLog.symptomNote || '');
  const [saved, setSaved] = useState(false);

  const toggleSymptom = symptom => {
    setSelectedSymptoms(current =>
      current.includes(symptom)
        ? current.filter(item => item !== symptom)
        : [...current, symptom],
    );
    setSaved(false);
  };

  return (
    <Page
      navigation={navigation}
      title="Symptom log"
      subtitle="Track symptoms to notice patterns over time.">
      <Image
        accessibilityLabel="Symptom check-in"
        source={symptomCheckinIcon}
        style={styles.screenIllustration}
      />
      <SectionTitle>What are you experiencing?</SectionTitle>
      <View style={styles.choiceWrap}>
        {symptomOptions.map(symptom => (
          <Choice
            key={symptom}
            label={symptom}
            selected={selectedSymptoms.includes(symptom)}
            onPress={() => toggleSymptom(symptom)}
          />
        ))}
      </View>

      <SectionTitle>How strong is it?</SectionTitle>
      <View style={styles.choiceWrap}>
        {severityOptions.map(option => (
          <Choice
            key={option}
            label={option}
            selected={severity === option}
            onPress={() => {
              setSeverity(option);
              setSaved(false);
            }}
          />
        ))}
      </View>

      <SectionTitle>Notes</SectionTitle>
      <TextInput
        multiline
        onChangeText={text => {
          setNote(text);
          setSaved(false);
        }}
        placeholder="Add details, if helpful"
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.multilineInput]}
        textAlignVertical="top"
        value={note}
      />
      {saved && <Text style={styles.successText}>Symptom entry saved.</Text>}
      <PrimaryButton
        title="Save symptoms"
        disabled={!selectedSymptoms.length || !severity}
        onPress={() => {
          updateHealthData('dailyLogs', current => ({
            ...current,
            [today]: {
              ...(current[today] || {}),
              symptoms: selectedSymptoms,
              symptomSeverity: severity,
              symptomNote: note,
            },
          }));
          setSaved(true);
        }}
      />
    </Page>
  );
};

export const AppointmentScreen = props => <AppointmentsScreen {...props} />;

export const PeriodEntryScreen = ({navigation, route}) => {
  const {healthData, updateHealthData} = useHealthData();
  const editingPeriod = healthData.periods.find(
    period => period.id === route.params?.periodId,
  );
  const [flow, setFlow] = useState(editingPeriod?.flow || '');
  const [mood, setMood] = useState(editingPeriod?.mood || '');
  const [periodStarted, setPeriodStarted] = useState(Boolean(editingPeriod));
  const [saved, setSaved] = useState(false);
  const [startDate, setStartDate] = useState(
    formatDisplayDate(
      parseDate(
        editingPeriod?.startDate ||
          route.params?.startDate ||
          formatDate(new Date()),
      ),
    ),
  );
  const [endDate, setEndDate] = useState(
    formatDisplayDate(parseDate(editingPeriod?.endDate)),
  );
  const [symptoms, setSymptoms] = useState(editingPeriod?.symptoms || []);

  useEffect(() => {
    if (!editingPeriod) {
      return;
    }
    setFlow(editingPeriod.flow || '');
    setMood(editingPeriod.mood || '');
    setPeriodStarted(true);
    setStartDate(formatDisplayDate(parseDate(editingPeriod.startDate)));
    setEndDate(formatDisplayDate(parseDate(editingPeriod.endDate)));
    setSymptoms(editingPeriod.symptoms || []);
  }, [editingPeriod]);

  const toggleSymptom = symptom => {
    setSymptoms(current =>
      current.includes(symptom)
        ? current.filter(item => item !== symptom)
        : [...current, symptom],
    );
    setSaved(false);
  };

  const savePeriod = () => {
    const startDateValue = parseDate(startDate);
    const endDateValue = parseDate(endDate);
    const startDateIso = startDateValue ? toStorageDate(startDate) : '';
    const endDateIso = endDateValue ? toStorageDate(endDate) : '';
    const todayIso = formatDate(new Date());
    if (
      !periodStarted ||
      !flow ||
      !startDateIso ||
      startDateIso > todayIso
    ) {
      Alert.alert(
        'Complete period details',
        'Choose a flow and enter a valid start date that is not in the future.',
      );
      return;
    }
    if (
      endDate &&
      (!endDateIso ||
        endDateIso < startDateIso ||
        endDateIso > todayIso)
    ) {
      Alert.alert(
        'Check the end date',
        'Enter a valid end date between the start date and today.',
      );
      return;
    }
    updateHealthData('periods', current => {
      const existingPeriod =
        current.find(period => period.id === editingPeriod?.id) ||
        current.find(period => period.startDate === startDateIso);
      const otherPeriods = current.filter(
        period =>
          period.id !== existingPeriod?.id &&
          period.startDate !== startDateIso,
      );
      return [
        ...otherPeriods,
        {
          ...existingPeriod,
          id: existingPeriod?.id || `${Date.now()}`,
          startDate: startDateIso,
          endDate: endDateIso,
          flow,
          mood,
          symptoms,
        },
      ];
    });
    setSaved(true);
  };

  return (
    <Page
      navigation={navigation}
      title="Log period"
      subtitle={
        editingPeriod
          ? 'Update your period dates and check-in details.'
          : 'Record your period to keep your cycle history up to date.'
      }>
      <View style={styles.dateCard}>
        <Text style={styles.cardEyebrow}>PERIOD START DATE</Text>
        <DateWheelField
          variant="general"
          accessibilityLabel="Period start date"
          onChangeText={value => {
            setStartDate(value);
            setSaved(false);
          }}
          style={[styles.input, styles.dateInput]}
          value={startDate}
          maxDate={formatDate(new Date())}
        />
      </View>

      <Text style={styles.inputLabel}>End date (optional)</Text>
      <DateWheelField
        variant="general"
        accessibilityLabel="Period end date"
        onChangeText={value => {
          setEndDate(value);
          setSaved(false);
        }}
        style={styles.input}
        value={endDate}
        maxDate={formatDate(new Date())}
      />

      <SectionTitle>Flow</SectionTitle>
      <View style={styles.choiceWrap}>
        {['Light', 'Medium', 'Heavy'].map(option => (
          <Choice
            key={option}
            label={option}
            selected={flow === option}
            onPress={() => {
              setFlow(option);
              setSaved(false);
            }}
          />
        ))}
      </View>

      <SectionTitle>Mood (optional)</SectionTitle>
      <View style={styles.choiceWrap}>
        {moods.map(option => (
          <Choice
            key={option.label}
            label={`${option.icon} ${option.label}`}
            selected={mood === option.label}
            onPress={() => {
              setMood(option.label);
              setSaved(false);
            }}
          />
        ))}
      </View>

      <SectionTitle>Cramps and other symptoms (optional)</SectionTitle>
      <View style={styles.choiceWrap}>
        {['Cramps', 'Headache', 'Bloating', 'Fatigue', 'Mood changes'].map(item => (
          <Choice
            key={item}
            label={item}
            selected={symptoms.includes(item)}
            onPress={() => toggleSymptom(item)}
          />
        ))}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{selected: periodStarted}}
        onPress={() => {
          setPeriodStarted(value => !value);
          setSaved(false);
        }}
        style={styles.checkRow}>
        <View style={[styles.checkbox, periodStarted && styles.checkboxSelected]}>
          {periodStarted && <Check size={14} color={colors.surface} strokeWidth={3} />}
        </View>
        <Text style={styles.checkLabel}>My period has started</Text>
      </TouchableOpacity>
      {saved && <Text style={styles.successText}>Period entry saved on this device.</Text>}
      <PrimaryButton
        title="Save period"
        disabled={!periodStarted || !flow}
        onPress={savePeriod}
      />
    </Page>
  );
};

export const MedicinesScreen = props => <MedicineReminderScreen {...props} />;

const pregnancyTasks = [
  {id: 'care', title: 'Review prenatal care plan'},
  {id: 'tests', title: 'Ask about recommended tests'},
  {id: 'appointment', title: 'Check upcoming appointment'},
];

const weeklyTips = [
  'Your care team can help answer questions about changes you notice. Bring a note of anything you want to discuss.',
  'Keep appointments and questions together so they are easy to review with your clinician.',
  'Every pregnancy is different; use your clinician’s advice for care decisions that are specific to you.',
];

const hospitalBagItems = [
  'Comfortable clothes for the hospital',
  'Phone charger and personal essentials',
  'Important documents and care notes',
  'Baby clothes for going home',
  'Newborn diapers and wipes',
  'Infant car seat, if travelling by car',
];

export const PregnancyScreen = ({navigation}) => {
  const {colors: theme} = useAppTheme();
  const {healthData, updateHealthData} = useHealthData();
  const savedDueDate = formatDisplayDate(getPregnancyDueDate(healthData));
  const [dueDate, setDueDate] = useState(savedDueDate);
  const [contractionStartedAt, setContractionStartedAt] = useState(null);
  const [contractionElapsed, setContractionElapsed] = useState(0);
  const contractionStartRef = useRef(null);
  const progress = calculatePregnancyProgress(healthData);
  const currentDate = new Date();
  const today = formatDate(currentDate);
  const todayUtc = new Date(
    Date.UTC(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      currentDate.getDate(),
    ),
  );
  const daysUntilDue = progress
    ? daysBetween(todayUtc, progress.dueDate)
    : null;
  const babySize = progress ? getBabySizeComparison(progress.week) : null;
  const trimesterProgress = progress
    ? getTrimesterProgress(progress.week, progress.day)
    : null;
  const kicks = healthData.dailyLogs[today]?.kickCount || 0;
  const checkedTasks = healthData.dailyTasks[today]?.pregnancy || [];
  const packedItems = healthData.dailyTasks.hospitalBag || [];

  useEffect(() => {
    setDueDate(savedDueDate);
  }, [savedDueDate]);

  useEffect(() => {
    if (!contractionStartedAt) {
      return undefined;
    }
    const timer = setInterval(() => {
      setContractionElapsed(
        Math.floor((Date.now() - contractionStartedAt) / 1000),
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [contractionStartedAt]);

  const saveDueDate = () => {
    const dueDateIso = toStorageDate(dueDate);
    if (!dueDateIso || !getPregnancyProgress(dueDateIso)) {
      Alert.alert(
        'Check the due date',
        'Enter a valid estimated due date in YYYY-MM-DD format.',
      );
      return;
    }
    updateHealthData('pregnancyDueDate', dueDateIso);
  };

  const toggleTask = id => {
    updateHealthData('dailyTasks', current => {
      const tasks = current[today]?.pregnancy || [];
      const nextTasks = tasks.includes(id)
        ? tasks.filter(task => task !== id)
        : [...tasks, id];
      return {...current, [today]: {...(current[today] || {}), pregnancy: nextTasks}};
    });
  };

  const addKick = () => {
    updateHealthData('dailyLogs', current => ({
      ...current,
      [today]: {
        ...(current[today] || {}),
        kickCount: (current[today]?.kickCount || 0) + 1,
      },
    }));
  };

  const toggleHospitalBagItem = item => {
    updateHealthData('dailyTasks', current => {
      const items = current.hospitalBag || [];
      const hospitalBag = items.includes(item)
        ? items.filter(savedItem => savedItem !== item)
        : [...items, item];
      return {...current, hospitalBag};
    });
  };

  const toggleContractionTimer = () => {
    if (!contractionStartedAt) {
      const startedAt = Date.now();
      contractionStartRef.current = startedAt;
      setContractionElapsed(0);
      setContractionStartedAt(startedAt);
      return;
    }

    const endedAt = Date.now();
    const startedAt = contractionStartRef.current;
    const previous = healthData.dailyLogs[today]?.contractions || [];
    const previousStart = previous[previous.length - 1]?.startedAt;
    const intervalMinutes = previousStart
      ? Math.round((startedAt - previousStart) / 60000)
      : null;
    updateHealthData('dailyLogs', current => ({
      ...current,
      [today]: {
        ...(current[today] || {}),
        contractions: [
          ...(current[today]?.contractions || []),
          {
            startedAt,
            durationSeconds: Math.round((endedAt - startedAt) / 1000),
            intervalMinutes,
          },
        ],
      },
    }));
    setContractionStartedAt(null);
    setContractionElapsed(0);
    contractionStartRef.current = null;
  };

  return (
    <Page
      navigation={navigation}
      title="Baby development"
      subtitle="Follow weekly baby growth and pregnancy care tasks.">
      <View style={[styles.cycleCard, {backgroundColor: theme.palePink}]}>
        <Text style={[styles.cardEyebrow, {color: theme.pink}]}>
          YOUR PREGNANCY
        </Text>
        <Text style={[styles.cycleDay, {color: theme.ink}]}>
          {progress ? `Week ${progress.week} · Day ${progress.day}` : 'Add your due date'}
        </Text>
        <Text style={[styles.cardSupporting, {color: theme.muted}]}>
          {progress
            ? `${progress.trimester} trimester · Estimated due date ${formatDisplayDate(progress.dueDate)}`
            : 'Your due date helps estimate pregnancy week and trimester.'}
        </Text>
        {progress ? (
          <>
            <Text style={[styles.cardSupporting, {color: theme.muted}]}>
              Baby size: about the size of {babySize}. Comparison is approximate.
            </Text>
            <Text style={[styles.cardSupporting, {color: theme.muted}]}>
              {daysUntilDue >= 0
                ? `${daysUntilDue} days until your due date`
                : `${Math.abs(daysUntilDue)} days past your estimated due date`}
            </Text>
            <View
              accessibilityLabel={`${Math.round(trimesterProgress * 100)} percent through the ${progress.trimester} trimester`}
              accessibilityRole="progressbar"
              style={[
                styles.trimesterProgressTrack,
                {backgroundColor: theme.border},
              ]}>
              <View
                style={[
                  styles.trimesterProgressFill,
                  {
                    width: `${trimesterProgress * 100}%`,
                    backgroundColor: theme.pink,
                  },
                ]}
              />
            </View>
          </>
        ) : null}
      </View>

      <SectionTitle>Estimated due date</SectionTitle>
      <DateWheelField
        variant="future"
        accessibilityLabel="Estimated pregnancy due date"
        onChangeText={setDueDate}
        style={[
          styles.input,
          {backgroundColor: theme.surface, borderColor: theme.border},
        ]}
        value={dueDate}
        maxDate={null}
      />
      <PrimaryButton title="Save due date" onPress={saveDueDate} />
      <View style={[styles.infoCard, {backgroundColor: theme.surface}]}>
        <Text style={[styles.infoText, {color: theme.muted}]}>
          Pregnancy dates are estimates. Confirm your dates and care plan with your healthcare professional.
        </Text>
      </View>

      <SectionTitle>This week</SectionTitle>
      <View style={[styles.listCard, {backgroundColor: theme.surface}]}>
        <Text style={[styles.listTitle, {color: theme.ink}]}>
          {progress
            ? `Week ${progress.week} · ${progress.trimester} trimester`
            : 'Your weekly update will appear here'}
        </Text>
        <Text style={[styles.listSubtitle, {color: theme.muted}]}>
          {progress
            ? weeklyTips[Math.floor((progress.week - 1) / 4) % weeklyTips.length]
            : 'Add a due date to see your week and trimester.'}
        </Text>
      </View>
      <PrimaryButton
        title="View appointments and tests"
        onPress={() => navigation.navigate('Appointment')}
      />

      <SectionTitle>Pregnancy checklist</SectionTitle>
      {pregnancyTasks.map(task => {
        const checked = checkedTasks.includes(task.id);
        return (
          <TouchableOpacity
            key={task.id}
            accessibilityRole="checkbox"
            accessibilityState={{checked}}
            onPress={() => toggleTask(task.id)}
            style={styles.checkRow}>
            <View
              style={[
                styles.checkbox,
                {borderColor: theme.border},
                checked && {
                  backgroundColor: theme.green,
                  borderColor: theme.green,
                },
              ]}>
              {checked && <Check size={14} color={colors.surface} strokeWidth={3} />}
            </View>
            <Text style={[styles.checkLabel, {color: theme.ink}]}>
              {task.title}
            </Text>
          </TouchableOpacity>
        );
      })}

      <SectionTitle>Hospital bag checklist</SectionTitle>
      <Text style={[styles.cardSupporting, {color: theme.muted}]}>
        A preparation checklist only; choose items that suit your care plan.
      </Text>
      {hospitalBagItems.map(item => {
        const checked = packedItems.includes(item);
        return (
          <TouchableOpacity
            key={item}
            accessibilityRole="checkbox"
            accessibilityState={{checked}}
            onPress={() => toggleHospitalBagItem(item)}
            style={styles.checkRow}>
            <View
              style={[
                styles.checkbox,
                {borderColor: theme.border},
                checked && {
                  backgroundColor: theme.green,
                  borderColor: theme.green,
                },
              ]}>
              {checked && <Check size={14} color={colors.surface} strokeWidth={3} />}
            </View>
            <Text style={[styles.checkLabel, {color: theme.ink}]}>
              {item}
            </Text>
          </TouchableOpacity>
        );
      })}

      <SectionTitle>Contraction timer</SectionTitle>
      <View style={[styles.infoCard, {backgroundColor: theme.surface}]}>
        <Text style={[styles.infoText, {color: theme.muted}]}>
          This is a personal timing log, not a way to assess labour or decide
          when to seek care. Follow your clinician’s guidance and contact them
          with concerns.
        </Text>
      </View>
      <View style={styles.statsRow}>
        <View style={[styles.statCard, {backgroundColor: theme.surface}]}>
          <Text style={[styles.statValue, {color: theme.ink}]}>
            {Math.floor(contractionElapsed / 60)
              .toString()
              .padStart(2, '0')}
            :{(contractionElapsed % 60).toString().padStart(2, '0')}
          </Text>
          <Text style={[styles.statLabel, {color: theme.muted}]}>
            {contractionStartedAt ? 'Current duration' : 'Timer stopped'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.statCard, {backgroundColor: theme.surface}]}
          onPress={toggleContractionTimer}>
          <Text style={[styles.statValue, {color: theme.ink}]}>
            {contractionStartedAt ? '■ Stop' : '▶ Start'}
          </Text>
          <Text style={[styles.statLabel, {color: theme.muted}]}>
            Contraction timer
          </Text>
        </TouchableOpacity>
      </View>
      {(healthData.dailyLogs[today]?.contractions || []).slice(-5).reverse().map(
        (contraction, index) => (
          <View
            key={`${contraction.startedAt}-${index}`}
            style={[styles.listCard, {backgroundColor: theme.surface}]}>
            <Text style={[styles.listTitle, {color: theme.ink}]}>
              {formatDisplayDate(parseDate(today))} · {contraction.durationSeconds}s
            </Text>
            <Text style={[styles.listSubtitle, {color: theme.muted}]}>
              {contraction.intervalMinutes
                ? `${contraction.intervalMinutes} min since previous start`
                : 'First contraction logged today'}
            </Text>
          </View>
        ),
      )}

      <SectionTitle>Baby movement</SectionTitle>
      {progress?.week >= 28 ? (
        <>
          <View style={[styles.infoCard, {backgroundColor: theme.surface}]}>
            <Text style={[styles.infoText, {color: theme.muted}]}>
              Ask your clinician whether movement tracking is right for you and what method to use. This counter is only a personal log and does not assess your baby’s health.
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={[styles.statCard, {backgroundColor: theme.surface}]}>
              <Text style={[styles.statValue, {color: theme.ink}]}>
                {kicks}
              </Text>
              <Text style={[styles.statLabel, {color: theme.muted}]}>
                Movements logged today
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.statCard, {backgroundColor: theme.surface}]}
              onPress={addKick}>
              <Text style={[styles.statValue, {color: theme.ink}]}>＋ Add</Text>
              <Text style={[styles.statLabel, {color: theme.muted}]}>
                Log movement
              </Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={[styles.infoCard, {backgroundColor: theme.surface}]}>
          <Text style={[styles.infoText, {color: theme.muted}]}>
            Movement logging is not enabled yet. Ask your clinician when tracking is appropriate for your pregnancy.
          </Text>
        </View>
      )}
    </Page>
  );
};

const postpartumLogTypes = [
  'Feeding',
  'Pumping',
  'Wet diaper',
  'Dirty diaper',
  'Mood check-in',
  'Recovery note',
];

export const RecoveryScreen = ({navigation}) => {
  const {healthData, updateHealthData} = useHealthData();
  const [deliveryDate, setDeliveryDate] = useState(
    formatDisplayDate(parseDate(healthData.postpartumStartDate)),
  );
  const [selectedType, setSelectedType] = useState(postpartumLogTypes[0]);
  const [details, setDetails] = useState('');
  const today = formatDate(new Date());
  const deliveryDateValue = parseDate(healthData.postpartumStartDate);
  const todayValue = new Date(
    Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()),
  );
  const recoveryDay = deliveryDateValue
    ? Math.max(1, daysBetween(deliveryDateValue, todayValue) + 1)
    : null;
  const todayLogs = healthData.postpartumLogs.filter(log => log.date === today);

  const saveDeliveryDate = () => {
    const deliveryDateIso = toStorageDate(deliveryDate);
    if (!deliveryDateIso || deliveryDateIso > today) {
      Alert.alert(
        'Check the delivery date',
        'Enter a valid date in YYYY-MM-DD format that is today or earlier.',
      );
      return;
    }
    updateHealthData('postpartumStartDate', deliveryDateIso);
  };

  const saveLog = () => {
    updateHealthData('postpartumLogs', current => [
      ...current,
      {
        id: `${Date.now()}`,
        type: selectedType,
        details: details.trim(),
        date: today,
        createdAt: new Date().toISOString(),
      },
    ]);
    setDetails('');
  };

  return (
    <Page
      navigation={navigation}
      title="Postpartum & baby care"
      subtitle="Keep recovery notes and baby-care logs together on this device.">
      <View style={styles.cycleCard}>
        <Text style={styles.cardEyebrow}>TODAY’S CHECK-INS</Text>
        <Text style={styles.cycleDay}>
          {recoveryDay ? `Recovery day ${recoveryDay}` : `${todayLogs.length} logs`}
        </Text>
        <Text style={styles.cardSupporting}>
          A simple place to record feeding, diapers, mood, and recovery notes.
        </Text>
      </View>

      <SectionTitle>Delivery date</SectionTitle>
      <DateWheelField
        variant="general"
        accessibilityLabel="Delivery date"
        onChangeText={setDeliveryDate}
        style={styles.input}
        value={deliveryDate}
        maxDate={formatDate(new Date())}
      />
      <PrimaryButton title="Save delivery date" onPress={saveDeliveryDate} />

      <SectionTitle>Log an update</SectionTitle>
      <View style={styles.choiceWrap}>
        {postpartumLogTypes.map(type => (
          <Choice
            key={type}
            label={type}
            selected={selectedType === type}
            onPress={() => setSelectedType(type)}
          />
        ))}
      </View>
      <TextInput
        multiline
        onChangeText={setDetails}
        placeholder="Optional details, such as duration or a note"
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.multilineInput, styles.stackedInput]}
        textAlignVertical="top"
        value={details}
      />
      <PrimaryButton title="Save log" onPress={saveLog} />

      <View style={styles.inputRow}>
        <View style={styles.inputColumn}>
          <PrimaryButton
            title="Postpartum checkup"
            onPress={() => navigation.navigate('Appointment')}
          />
        </View>
        <View style={styles.inputColumn}>
          <PrimaryButton
            title="Mood check-in"
            onPress={() => navigation.navigate('Mood')}
          />
        </View>
      </View>

      <SectionTitle>Recent logs</SectionTitle>
      {[...healthData.postpartumLogs].reverse().slice(0, 30).length ? (
        [...healthData.postpartumLogs].reverse().slice(0, 30).map(log => (
          <View key={log.id} style={styles.listCard}>
            <Text style={styles.listTitle}>{log.type}</Text>
            <Text style={styles.listSubtitle}>
              {formatDisplayDate(parseDate(log.date))}{log.details ? ` · ${log.details}` : ''}
            </Text>
          </View>
        ))
      ) : (
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>Your saved logs will appear here.</Text>
        </View>
      )}
      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          If you feel unsafe, have severe symptoms, or are worried about yourself or your baby, contact your healthcare team or local emergency services.
        </Text>
      </View>
    </Page>
  );
};

const dailyTasks = [
  {id: 'water', title: 'Drink water'},
  {id: 'rest', title: 'Take a rest break'},
  {id: 'movement', title: 'Gentle movement, if appropriate for you'},
  {id: 'mood', title: 'Check in with your mood'},
];

export const RemindersScreen = ({navigation}) => {
  const {colors: theme, isDark} = useAppTheme();
  const {healthData, updateHealthData} = useHealthData();
  const today = formatDate(new Date());
  const dailyLog = healthData.dailyLogs[today] || {};
  const checkedTasks = healthData.dailyTasks[today]?.checked || [];
  const [sleepHours, setSleepHours] = useState(`${dailyLog.sleepHours || ''}`);
  const [exerciseMinutes, setExerciseMinutes] = useState(
    `${dailyLog.exerciseMinutes || ''}`,
  );
  const [waterTime, setWaterTime] = useState('10:00 AM');
  const toggleTask = id => {
    updateHealthData('dailyTasks', current => {
      const checked = current[today]?.checked || [];
      const next = checked.includes(id)
        ? checked.filter(item => item !== id)
        : [...checked, id];
      return {...current, [today]: {...(current[today] || {}), checked: next}};
    });
  };

  const saveWellness = () => {
    const sleep = sleepHours ? Number(sleepHours) : '';
    const exercise = exerciseMinutes ? Number(exerciseMinutes) : '';
    if (
      (sleepHours && (!Number.isFinite(sleep) || sleep < 0 || sleep > 24)) ||
      (exerciseMinutes &&
        (!Number.isFinite(exercise) || exercise < 0 || exercise > 1440))
    ) {
      Alert.alert('Check your entry', 'Enter valid hours slept and exercise minutes.');
      return;
    }
    updateHealthData('dailyLogs', current => ({
      ...current,
      [today]: {...(current[today] || {}), sleepHours: sleep, exerciseMinutes: exercise},
    }));
    Alert.alert('Saved', 'Your daily wellness log has been saved on this device.');
  };

  const setWaterReminder = () => {
    const parts = getTimeParts(waterTime);
    if (!parts) {
      Alert.alert('Reminder unavailable', 'Enter a valid reminder time, such as 10:00 AM.');
      return;
    }
    const hours12 = parts.hours % 12 || 12;
    const time = `${`${hours12}`.padStart(2, '0')}:${`${parts.minutes}`.padStart(2, '0')} ${parts.hours < 12 ? 'AM' : 'PM'}`;
    const current = normalizeNotificationPreferences(healthData.notificationPreferences);
    if (!current.waterTimes.includes(time) && current.waterTimes.length >= MAX_WATER_TIMES) {
      Alert.alert('Up to four a day', 'Remove a water reminder time in Notification settings first.');
      return;
    }
    updateHealthData('notificationPreferences', saved => {
      const prefs = normalizeNotificationPreferences(saved);
      return {
        ...prefs,
        enabled: true,
        waterTimes: prefs.waterTimes.includes(time) ? prefs.waterTimes : [...prefs.waterTimes, time],
        categories: {...prefs.categories, water: true},
        updatedAt: new Date().toISOString(),
      };
    });
    Alert.alert('Reminder set', `A daily water reminder is set for ${time.replace(/^0/, '')}. Change it any time in Notification settings.`);
  };

  const addWater = () => {
    updateHealthData('dailyLogs', current => ({
      ...current,
      [today]: {
        ...(current[today] || {}),
        waterGlasses: (current[today]?.waterGlasses || 0) + 1,
      },
    }));
  };

  return (
    <Page
      navigation={navigation}
      title="Daily care & reminders"
      subtitle="Set gentle reminders and keep simple daily wellness notes.">
      <SectionTitle>Daily checklist</SectionTitle>
      {dailyTasks.map(task => {
        const checked = checkedTasks.includes(task.id);
        return (
          <TouchableOpacity
            key={task.id}
            accessibilityRole="checkbox"
            accessibilityState={{checked}}
            onPress={() => toggleTask(task.id)}
            style={styles.checkRow}>
            <View
              style={[
                styles.checkbox,
                {borderColor: theme.border},
                checked && {
                  backgroundColor: theme.green,
                  borderColor: theme.green,
                },
              ]}>
              {checked && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
            </View>
            <Text style={[styles.checkLabel, {color: theme.ink}]}>
              {task.title}
            </Text>
          </TouchableOpacity>
        );
      })}

      <SectionTitle>Water check-in</SectionTitle>
      <View
        testID="water-check-in-card"
        style={[
          styles.waterCheckInCard,
          {backgroundColor: theme.surface, borderColor: theme.border},
        ]}>
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
              },
              styles.waterCheckInStatCard,
            ]}>
            <Text style={[styles.statValue, {color: theme.ink}]}>
              {dailyLog.waterGlasses || 0}
            </Text>
            <Text style={[styles.statLabel, {color: theme.muted}]}>
              Glasses logged today
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Log a glass of water"
            style={[
              styles.statCard,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
              },
              styles.waterCheckInStatCard,
            ]}
            onPress={addWater}>
            <Text style={[styles.statValue, {color: theme.ink}]}>＋ Add</Text>
            <Text style={[styles.statLabel, {color: theme.muted}]}>
              Log a glass
            </Text>
          </TouchableOpacity>
        </View>
        <TextInput
          accessibilityLabel="Water reminder time"
          keyboardAppearance={isDark ? 'dark' : 'light'}
          onChangeText={setWaterTime}
          placeholder="Reminder time (e.g. 10:00 AM)"
          placeholderTextColor={theme.muted}
          style={[
            styles.input,
            styles.stackedInput,
            {
              backgroundColor: theme.background,
              borderColor: theme.border,
              color: theme.ink,
            },
          ]}
          value={waterTime}
        />
        <PrimaryButton
          title="Set daily water reminder"
          onPress={setWaterReminder}
        />
      </View>

      <SectionTitle>Sleep & movement</SectionTitle>
      <Text style={[styles.inputLabel, {color: theme.ink}]}>Hours slept</Text>
      <TextInput
        keyboardAppearance={isDark ? 'dark' : 'light'}
        keyboardType="decimal-pad"
        onChangeText={setSleepHours}
        placeholder="e.g. 7.5"
        placeholderTextColor={theme.muted}
        style={[
          styles.input,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.ink,
          },
        ]}
        value={sleepHours}
      />
      <Text
        style={[
          styles.inputLabel,
          styles.stackedLabel,
          {color: theme.ink},
        ]}>
        Movement minutes
      </Text>
      <TextInput
        keyboardAppearance={isDark ? 'dark' : 'light'}
        keyboardType="number-pad"
        onChangeText={setExerciseMinutes}
        placeholder="e.g. 20"
        placeholderTextColor={theme.muted}
        style={[
          styles.input,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.ink,
          },
        ]}
        value={exerciseMinutes}
      />
      <PrimaryButton title="Save daily log" onPress={saveWellness} />

      <SectionTitle>Care reminders</SectionTitle>
      <TouchableOpacity
        style={[
          styles.listCard,
          {backgroundColor: theme.surface, borderColor: theme.border},
        ]}
        onPress={() => navigation.navigate('Appointment')}>
        <Text style={[styles.listTitle, {color: theme.ink}]}>Appointments</Text>
        <Text style={[styles.listSubtitle, {color: theme.muted}]}>
          {healthData.appointments.length
            ? `${healthData.appointments.length} appointment(s) saved · reminders can be scheduled when adding a date and time`
            : 'Add an appointment to schedule a reminder'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.listCard,
          {backgroundColor: theme.surface, borderColor: theme.border},
        ]}
        onPress={() => navigation.navigate('Medicines')}>
        <Text style={[styles.listTitle, {color: theme.ink}]}>
          Doctor-approved supplements
        </Text>
        <Text style={[styles.listSubtitle, {color: theme.muted}]}>
          {healthData.medicines.length
            ? `${healthData.medicines.length} schedule(s) saved`
            : 'Add a supplement and time to set a daily reminder'}
        </Text>
      </TouchableOpacity>
      <View style={[styles.infoCard, {backgroundColor: theme.surface}]}>
        <Text style={[styles.infoText, {color: theme.muted}]}>
          Reminders are stored on this device. Follow your care team’s advice for supplements, exercise, and hydration.
        </Text>
      </View>
    </Page>
  );
};

const CHAT_COPY = {
  en: {
    title: 'AI Pregnancy Assistant',
    status: 'Online · Pregnancy education',
    statusWithWeek: week => `Online · Week ${week} guidance`,
    welcomeTitle: 'Hi! How can I help today?',
    welcomeText:
      'Ask about pregnancy, baby development, symptoms or nutrition. I share education, not diagnosis or prescriptions.',
    suggestionHeading: 'Try asking',
    suggestions: [
      'How is my baby developing this week?',
      'What foods are good during pregnancy?',
      'Is mild back pain normal in pregnancy?',
      'How can I sleep better while pregnant?',
    ],
    placeholder: 'Type your question…',
    send: 'Send question',
    disclaimer:
      'Educational only, not a medical service. For severe pain, heavy bleeding, trouble breathing, fainting or any emergency, get urgent local medical help.',
  },
  hi: {
    title: 'गर्भावस्था सहायक',
    status: 'Online · Pregnancy jaankari',
    statusWithWeek: week => `Online · Week ${week} ki jaankari`,
    welcomeTitle: 'Namaste! Aaj kya jaanna chahengi?',
    welcomeText:
      'Pregnancy, baby development, symptoms ya nutrition ke baare mein poochhein. Yeh sirf jaankari hai, diagnosis ya dawa nahi.',
    suggestionHeading: 'Yeh pooch sakti hain',
    suggestions: [
      'Is hafte baby ka vikas kaisa hota hai?',
      'Pregnancy mein kya khana accha hai?',
      'Kya pregnancy mein halka kamar dard normal hai?',
      'Pregnancy mein acchi neend kaise lein?',
    ],
    placeholder: 'Apna sawaal likhein…',
    send: 'Sawaal bhejein',
    disclaimer:
      'Yeh sirf jaankari ke liye hai, medical service nahi. Tez dard, bahut bleeding, saans ki dikkat, behoshi ya emergency mein turant local medical madad lein.',
  },
};

export const HealthChatScreen = ({navigation}) => {
  const {colors: theme, isDark} = useAppTheme();
  const [language, setLanguage] = useState('en');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const chatScrollRef = useRef(null);
  const chatBodyRef = useRef(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, event => {
      const keyboardTop = event.endCoordinates.screenY;
      chatBodyRef.current?.measureInWindow((_x, y, _width, height) => {
        setKeyboardInset(Math.max(0, Math.round(y + height - keyboardTop)));
        requestAnimationFrame(() =>
          chatScrollRef.current?.scrollToEnd({animated: true}),
        );
      });
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardInset(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);
  const {healthData} = useHealthData();
  const {logSafetyEvent, recordAction} = useSafetyEvents();

  const pendingRedEvent = useRef(null);
  const week = getPregnancyProgress(healthData.pregnancyDueDate)?.week ?? null;

  const sendMessage = override => {
    const text = (typeof override === 'string' ? override : question).trim();
    if (!text) {
      return;
    }
    const stamp = Date.now();
    const result = triageMessage({message: text, pregnancyWeek: week, language});
    const added = [{id: `${stamp}-user`, sender: 'user', text}];

    if (result.level !== 'green') {
      const eventId = logSafetyEvent(result, {message: text, source: 'chat', week});
      added.push({id: `${stamp}-alert`, sender: 'alert', result, eventId});
      if (result.level === 'red') {
        pendingRedEvent.current = eventId;
      }
    }
    if (result.level !== 'red') {
      const reply =
        result.level === 'amber'
          ? ALERT_TEXT.amber.reply[language]
          : getChatReply({question: text, language, week});
      const reminder = pendingRedEvent.current
        ? `${ALERT_TEXT.red.reminder[language]}\n\n`
        : '';
      added.push({id: `${stamp}-faq`, sender: 'assistant', text: reminder + reply});
    }

    setMessages(current => [...current, ...added]);
    setQuestion('');
  };

  const handleAlertAction = (eventId, action) => {
    recordAction(eventId, action);
    if (pendingRedEvent.current === eventId) {
      pendingRedEvent.current = null;
    }
  };

  const copy = CHAT_COPY[language];

  return (
    <SafeAreaView style={[styles.container, {backgroundColor: theme.background}]}>
      <View
        style={[
          styles.chatHeader,
          {backgroundColor: theme.background, borderBottomColor: theme.border},
        ]}>
        <View style={[styles.chatAvatarLarge, {backgroundColor: theme.iconTile}]}>
          <Sparkles color={theme.iconTileInk} size={22} strokeWidth={2} />
        </View>
        <View style={styles.chatHeaderCopy}>
          <Text numberOfLines={1} style={[styles.chatHeaderTitle, {color: theme.ink}]}>
            {copy.title}
          </Text>
          <View style={styles.chatStatusRow}>
            <View style={[styles.chatStatusDot, {backgroundColor: theme.green}]} />
            <Text numberOfLines={1} style={[styles.chatHeaderSubtitle, {color: theme.muted}]}>
              {week ? copy.statusWithWeek(week) : copy.status}
            </Text>
          </View>
        </View>
        <View style={[styles.chatLanguageToggle, {backgroundColor: theme.surface, borderColor: theme.border}]}>
          {[
            {value: 'en', label: 'EN'},
            {value: 'hi', label: 'हि'},
          ].map(option => {
            const selected = language === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={option.value === 'en' ? 'English' : 'Hindi'}
                accessibilityState={{selected}}
                onPress={() => setLanguage(option.value)}
                style={[
                  styles.chatLanguageOption,
                  selected && {backgroundColor: theme.pink},
                ]}>
                <Text
                  style={[
                    styles.chatLanguageText,
                    {color: selected ? '#FFFFFF' : theme.muted},
                  ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View
        ref={chatBodyRef}
        style={[styles.keyboardPage, {paddingBottom: keyboardInset}]}>
        <ScrollView
          ref={chatScrollRef}
          style={styles.keyboardPageScroll}
          contentContainerStyle={styles.chatList}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (messages.length > 0) {
              chatScrollRef.current?.scrollToEnd({animated: true});
            }
          }}
          showsVerticalScrollIndicator={false}>
          {messages.length === 0 ? (
            <View style={styles.chatWelcome}>
              <Image
                accessibilityLabel="AI health assistant and chat illustration"
                source={healthChatIcon}
                style={styles.chatWelcomeImage}
              />
              <Text style={[styles.chatWelcomeTitle, {color: theme.ink}]}>
                {copy.welcomeTitle}
              </Text>
              <Text style={[styles.chatWelcomeText, {color: theme.muted}]}>
                {copy.welcomeText}
              </Text>
              <Text style={[styles.chatSuggestionHeading, {color: theme.ink}]}>
                {copy.suggestionHeading}
              </Text>
              <View style={styles.chatSuggestions}>
                {copy.suggestions.map(suggestion => (
                  <TouchableOpacity
                    key={suggestion}
                    accessibilityRole="button"
                    onPress={() => sendMessage(suggestion)}
                    style={[
                      styles.chatSuggestion,
                      {backgroundColor: theme.surface, borderColor: theme.border},
                    ]}>
                    <Text style={[styles.chatSuggestionText, {color: theme.ink}]}>
                      {suggestion}
                    </Text>
                    <ChevronRight color={theme.pink} size={16} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            messages.map(message => {
              if (message.sender === 'alert') {
                return (
                  <View key={message.id} style={styles.chatAlertWrap}>
                    <AlertCard
                      result={message.result}
                      language={language}
                      vibrateOnShow
                      onAction={action => handleAlertAction(message.eventId, action)}
                      onAddContacts={() => navigation.navigate('Profile')}
                      onLogBp={() => navigation.navigate('BloodPressure')}
                    />
                  </View>
                );
              }
              const fromUser = message.sender === 'user';
              return (
                <View
                  key={message.id}
                  style={[styles.chatMessageRow, fromUser && styles.chatMessageRowUser]}>
                  {!fromUser ? (
                    <View style={[styles.chatAvatarSmall, {backgroundColor: theme.iconTile}]}>
                      <Sparkles color={theme.iconTileInk} size={14} strokeWidth={2.2} />
                    </View>
                  ) : null}
                  <View
                    style={[
                      styles.chatMessageBubble,
                      fromUser
                        ? [styles.chatMessageBubbleUser, {backgroundColor: theme.pink}]
                        : [
                            styles.chatMessageBubbleAssistant,
                            {backgroundColor: theme.surface, borderColor: theme.border},
                          ],
                    ]}>
                    <Text
                      style={[
                        styles.chatMessageText,
                        {color: fromUser ? '#FFFFFF' : theme.ink},
                      ]}>
                      {message.text}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
          <View style={[styles.chatDisclaimer, {backgroundColor: theme.palePink}]}>
            <Info color={theme.pink} size={15} strokeWidth={2} />
            <Text style={[styles.chatDisclaimerText, {color: theme.muted}]}>
              {copy.disclaimer}
            </Text>
          </View>
        </ScrollView>

        <View
          style={[
            styles.chatComposerBar,
            {backgroundColor: theme.background, borderTopColor: theme.border},
          ]}>
          <View
            style={[
              styles.chatInputPill,
              {backgroundColor: theme.surface, borderColor: theme.border},
            ]}>
            <TextInput
              accessibilityLabel={copy.placeholder}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              multiline
              maxLength={1000}
              onChangeText={setQuestion}
              placeholder={copy.placeholder}
              placeholderTextColor={theme.muted}
              style={[styles.chatInputField, {color: theme.ink}]}
              value={question}
            />
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={copy.send}
            disabled={!question.trim()}
            onPress={() => sendMessage()}
            style={[
              styles.chatSendButton,
              {backgroundColor: question.trim() ? theme.pink : theme.border},
            ]}>
            <Send color="#FFFFFF" size={19} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardPage: {
    flex: 1,
  },
  keyboardPageScroll: {
    flex: 1,
  },
  pageContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 26,
    paddingBottom: 36,
  },
  pageContentBelowHeader: {
    paddingTop: 16,
  },
  fixedPageHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
    paddingHorizontal: 18,
    paddingTop: 16,
    zIndex: 1,
  },
  fixedPageSubtitle: {
    marginBottom: 0,
  },
  logPeriodPageContent: {
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  pageBackButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 19,
    marginBottom: 10,
  },
  pageTitle: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: '800',
  },
  logPeriodPageTitle: {
    fontSize: 25,
    fontWeight: '700',
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 24,
  },
  logPeriodPageSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 16,
  },
  screenIllustration: {
    alignSelf: 'center',
    height: 128,
    marginBottom: 16,
    marginTop: -12,
    resizeMode: 'contain',
    width: 128,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 12,
  },
  cycleCard: {
    backgroundColor: colors.palePink,
    borderRadius: 20,
    padding: 20,
  },
  trimesterProgressTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    marginTop: 12,
    overflow: 'hidden',
  },
  trimesterProgressFill: {
    height: '100%',
    backgroundColor: colors.pink,
    borderRadius: 4,
  },
  cardEyebrow: {
    color: colors.pink,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cycleDay: {
    color: colors.ink,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
  },
  cardSupporting: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  cycleTrack: {
    height: 9,
    borderRadius: 8,
    flexDirection: 'row',
    overflow: 'hidden',
    marginTop: 24,
  },
  cycleSegment: {
    flex: 1,
  },
  periodSegment: {
    backgroundColor: '#D87C91',
  },
  follicularSegment: {
    backgroundColor: '#EAB7C3',
  },
  ovulationSegment: {
    backgroundColor: '#83B99C',
  },
  lutealSegment: {
    backgroundColor: '#E8C98E',
  },
  phaseLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  legendText: {
    color: colors.muted,
    fontSize: 9,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  waterCheckInCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  waterCheckInStatCard: {
    borderWidth: 1,
  },
  statValue: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 18,
  },
  infoTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  infoText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  primaryButton: {
    minHeight: 50,
    backgroundColor: colors.pink,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  moodOption: {
    width: '31%',
    minHeight: 94,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
  },
  selectedMoodOption: {
    borderColor: colors.pink,
    backgroundColor: colors.palePink,
  },
  moodEmoji: {
    fontSize: 29,
  },
  moodLabel: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 48,
    maxHeight: 96,
    paddingBottom: 11,
    paddingTop: 11,
  },
  choiceWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selectedChoice: {
    backgroundColor: colors.palePink,
    borderColor: colors.pink,
  },
  choiceText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  selectedChoiceText: {
    color: colors.pink,
  },
  successText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 14,
  },
  inputLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 7,
  },
  appointmentFieldLabel: {
    marginTop: 16,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  inputColumn: {
    flex: 1,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  listTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  listSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  dateCard: {
    backgroundColor: colors.palePink,
    borderRadius: 18,
    padding: 19,
  },
  dateValue: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 8,
  },
  dateInput: {
    marginTop: 10,
  },
  calendarCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
  },
  logPeriodCalendarCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  logPeriodCalendarHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  logPeriodCalendarArrow: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF2F6',
    borderRadius: 17,
  },
  logPeriodCalendarMonth: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
  },
  calendarArrow: {
    color: colors.pink,
    fontSize: 28,
    paddingHorizontal: 8,
  },
  calendarMonth: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  calendarWeek: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  logPeriodCalendarWeek: {
    justifyContent: 'space-between',
  },
  calendarWeekday: {
    width: '13%',
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 8,
  },
  logPeriodCalendarWeekday: {
    color: colors.muted,
    fontSize: 12,
    paddingVertical: 9,
    width: '14.285%',
  },
  calendarLegend: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 12,
    textAlign: 'center',
  },
  logPeriodLegend: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 24,
  },
  logPeriodLegendItem: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  logPeriodLegendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 7,
  },
  logPeriodLoggedSwatch: {
    backgroundColor: colors.pink,
  },
  logPeriodEstimatedSwatch: {
    backgroundColor: '#FFF2F6',
    borderColor: '#F2AFC4',
    borderWidth: 1.5,
  },
  logPeriodLegendText: {
    color: colors.muted,
    fontSize: 12,
  },
  calendarDay: {
    width: '13%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    paddingVertical: 2,
  },
  calendarDayText: {
    color: colors.ink,
    fontSize: 14,
  },
  periodCalendarDay: {
    backgroundColor: colors.pink,
  },
  periodCalendarDayText: {
    color: colors.ink,
    fontWeight: '700',
  },
  periodCalendarEmoji: {
    fontSize: 18,
    lineHeight: 21,
  },
  predictedCalendarDay: {
    borderWidth: 1.5,
    borderColor: colors.pink,
  },
  predictedCalendarDayText: {
    color: colors.pink,
    fontWeight: '700',
  },
  calendarCardTtc: {
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingTop: 18,
    paddingBottom: 18,
  },
  calendarHeaderTtc: {
    marginBottom: 14,
    paddingHorizontal: 10,
  },
  calendarArrowTtc: {
    fontSize: 30,
    fontWeight: '300',
    paddingHorizontal: 10,
  },
  calendarMonthTtc: {
    color: '#B81755',
    fontSize: 24,
    fontWeight: '600',
  },
  calendarWeekTtc: {
    justifyContent: 'space-between',
  },
  calendarWeekdayTtc: {
    width: '14.285%',
    color: '#929096',
    fontSize: 12,
    fontWeight: '600',
    paddingVertical: 10,
  },
  calendarLegendTtc: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 18,
    paddingHorizontal: 4,
  },
  calendarDayTtc: {
    width: '14.285%',
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  logPeriodCalendarDay: {
    height: 44,
    borderRadius: 22,
  },
  logPeriodAdjacentDay: {
    opacity: 0.35,
  },
  calendarAdjacentDayTtc: {
    opacity: 0.55,
  },
  calendarAdjacentDayTextTtc: {
    color: '#96949A',
  },
  periodCalendarDayTtc: {
    backgroundColor: '#F9CAD7',
  },
  logPeriodLoggedDay: {
    backgroundColor: colors.pink,
  },
  logPeriodEstimatedDay: {
    backgroundColor: '#FFF2F6',
  },
  logPeriodLoggedText: {
    color: colors.surface,
    fontWeight: '700',
  },
  calendarRangeStartTtc: {
    borderBottomLeftRadius: 24,
    borderTopLeftRadius: 24,
  },
  calendarRangeMiddleTtc: {
    borderRadius: 0,
  },
  calendarRangeEndTtc: {
    borderBottomRightRadius: 24,
    borderTopRightRadius: 24,
  },
  fertileCalendarDayTtc: {
    backgroundColor: '#E7E6FF',
  },
  selectedCalendarDayTtc: {
    borderColor: '#B81755',
    borderWidth: 2,
  },
  expectedPeriodCalendarDayTtc: {
    borderBottomWidth: 1.5,
    borderColor: '#F2AFC4',
    borderTopWidth: 1.5,
  },
  expectedPeriodRangeStartTtc: {
    borderBottomLeftRadius: 24,
    borderLeftWidth: 1.5,
    borderTopLeftRadius: 24,
  },
  expectedPeriodRangeEndTtc: {
    borderBottomRightRadius: 24,
    borderRightWidth: 1.5,
    borderTopRightRadius: 24,
  },
  expectedPeriodSingleTtc: {
    borderLeftWidth: 1.5,
    borderRadius: 24,
    borderRightWidth: 1.5,
  },
  calendarDayTextTtc: {
    fontSize: 15,
  },
  selectedDateCardTtc: {
    alignItems: 'center',
    backgroundColor: '#FFF5F8',
    borderColor: '#F3D5DE',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectedDateCopyTtc: {
    flex: 1,
  },
  selectedDateLabelTtc: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  selectedDateValueTtc: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  selectedDateStatusTtc: {
    alignItems: 'flex-end',
    flex: 1,
    paddingLeft: 8,
  },
  selectedDateStatusTextTtc: {
    color: '#6559C7',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  logPeriodSelectedStatusText: {
    color: colors.ink,
  },
  selectedDateCycleTextTtc: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
  },
  logPeriodAction: {
    marginTop: 2,
  },
  fertileCalendarDayTextTtc: {
    color: colors.ink,
    fontWeight: '500',
  },
  ovulationCalendarDayTtc: {
    elevation: 8,
    zIndex: 10,
  },
  ovulationMarkerTtc: {
    alignItems: 'center',
    backgroundColor: '#A99DFF',
    borderColor: colors.surface,
    borderRadius: 68,
    borderWidth: 8,
    height: 136,
    justifyContent: 'center',
    left: -46,
    position: 'absolute',
    top: -43,
    width: 136,
  },
  ovulationMarkerLabelTtc: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 8,
  },
  ovulationMarkerDateTtc: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  ovulationMarkerDateTextTtc: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: '500',
  },
  predictedCalendarDayTextTtc: {
    color: colors.pink,
    fontWeight: '700',
  },
  legendItem: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 8,
    marginRight: 18,
    minWidth: '42%',
  },
  legendDot: {
    borderRadius: 6,
    height: 12,
    marginRight: 8,
    width: 12,
  },
  legendPeriodTtc: {
    backgroundColor: '#F9CAD7',
  },
  legendFertileTtc: {
    backgroundColor: '#C8C0FF',
  },
  legendOvulationTtc: {
    backgroundColor: '#A99DFF',
  },
  legendExpectedTtc: {
    backgroundColor: colors.surface,
    borderColor: '#F2AFC4',
    borderWidth: 1.5,
  },
  legendLabel: {
    color: colors.ink,
    fontSize: 12,
  },
  fertilityCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 20,
    padding: 18,
  },
  fertilityIcon: {
    alignSelf: 'center',
    height: 64,
    marginBottom: 10,
    resizeMode: 'contain',
    width: 64,
  },
  fertilityTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '600',
  },
  fertilitySubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  chartAxisLabel: {
    color: colors.muted,
    fontSize: 11,
  },
  fertilityChart: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    height: 148,
    justifyContent: 'space-around',
    marginTop: 6,
  },
  chartColumn: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
  },
  chartBar: {
    backgroundColor: '#DAD6FF',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    width: '52%',
  },
  chartOvulationBar: {
    backgroundColor: '#A99DFF',
  },
  chartDayLabel: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 7,
  },
  chartOvulationLabel: {
    color: '#6559C7',
    fontWeight: '700',
  },
  fertilityDate: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
  },
  estimateNote: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  ovulationCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 16,
    marginTop: 18,
    padding: 16,
  },
  ovulationBadge: {
    alignItems: 'center',
    backgroundColor: '#8174EA',
    borderColor: '#E9E7FF',
    borderRadius: 48,
    borderWidth: 7,
    height: 86,
    justifyContent: 'center',
    width: 86,
  },
  ovulationBadgeLabel: {
    color: colors.surface,
    fontSize: 7,
    fontWeight: '800',
  },
  ovulationBadgeDate: {
    color: colors.surface,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 2,
  },
  ovulationCopy: {
    flex: 1,
  },
  updatePeriodText: {
    color: colors.pink,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },
  stackedInput: {
    marginTop: 12,
  },
  stackedLabel: {
    marginTop: 16,
  },
  chatHeader: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 1,
  },
  chatAvatarLarge: {
    alignItems: 'center',
    borderRadius: 14,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  chatHeaderCopy: {
    flex: 1,
    marginHorizontal: 12,
  },
  chatHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  chatStatusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 3,
  },
  chatStatusDot: {
    borderRadius: 4,
    height: 8,
    marginRight: 6,
    width: 8,
  },
  chatHeaderSubtitle: {
    flexShrink: 1,
    fontSize: 12,
  },
  chatLanguageToggle: {
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 3,
  },
  chatLanguageOption: {
    alignItems: 'center',
    borderRadius: 15,
    justifyContent: 'center',
    minWidth: 36,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  chatLanguageText: {
    fontSize: 12,
    fontWeight: '800',
  },
  chatList: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 16,
  },
  chatWelcome: {
    alignItems: 'center',
    paddingTop: 4,
  },
  chatWelcomeImage: {
    borderRadius: 28,
    height: 110,
    overflow: 'hidden',
    resizeMode: 'contain',
    width: 110,
  },
  chatWelcomeTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 10,
    textAlign: 'center',
  },
  chatWelcomeText: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    paddingHorizontal: 12,
    textAlign: 'center',
  },
  chatSuggestionHeading: {
    alignSelf: 'flex-start',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
    marginTop: 22,
  },
  chatSuggestions: {
    alignSelf: 'stretch',
    gap: 10,
  },
  chatSuggestion: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  chatSuggestionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  chatAlertWrap: {
    alignSelf: 'stretch',
  },
  chatMessageRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    maxWidth: '88%',
  },
  chatMessageRowUser: {
    alignSelf: 'flex-end',
  },
  chatAvatarSmall: {
    alignItems: 'center',
    borderRadius: 9,
    height: 28,
    justifyContent: 'center',
    marginRight: 8,
    width: 28,
  },
  chatMessageBubble: {
    flexShrink: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chatMessageBubbleUser: {
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 6,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  chatMessageBubbleAssistant: {
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 18,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
  },
  chatMessageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  chatDisclaimer: {
    alignItems: 'flex-start',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    padding: 12,
  },
  chatDisclaimerText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 17,
  },
  chatComposerBar: {
    alignItems: 'flex-end',
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chatInputPill: {
    borderRadius: 24,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  chatInputField: {
    fontSize: 14,
    maxHeight: 110,
    paddingBottom: 12,
    paddingTop: 12,
  },
  chatSendButton: {
    alignItems: 'center',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#C9BEC8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: colors.green,
    backgroundColor: colors.green,
  },
  checkboxMark: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '800',
  },
  checkLabel: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
  },
  progressCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 17,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  progressCount: {
    color: colors.pink,
    fontSize: 14,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 6,
    backgroundColor: '#F2EAF0',
    marginTop: 13,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: colors.green,
  },
  medicineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 9,
  },
  medicineCopy: {
    flex: 1,
    marginLeft: 12,
  },
  takenLabel: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '700',
  },
  dueLabel: {
    color: colors.pink,
    fontSize: 12,
    fontWeight: '700',
  },
});
