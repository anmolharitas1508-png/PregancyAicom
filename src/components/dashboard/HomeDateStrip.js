import React, {useMemo, useState} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {ChevronLeft, ChevronRight} from 'lucide-react-native';
import {formatDate} from '../../utils/healthDates';
import {dashboardStyles as styles} from './dashboardStyles';
import {useAppTheme} from '../../state/ThemeContext';

const startOfWeek = date => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
};

const shiftDate = (date, days) => {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return shifted;
};

const getWeekLabel = (start, end) => {
  const startMonth = start.toLocaleDateString(undefined, {month: 'short'});
  const endMonth = end.toLocaleDateString(undefined, {month: 'short'});
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();

  if (startYear !== endYear) {
    return `${startMonth} ${start.getDate()}, ${startYear} – ${endMonth} ${end.getDate()}, ${endYear}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${endYear}`;
  }
  return `${startMonth} ${start.getDate()} – ${end.getDate()}, ${endYear}`;
};

const HomeDateStrip = () => {
  const {colors} = useAppTheme();
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const todayKey = formatDate(new Date());
  const dates = useMemo(
    () => Array.from({length: 7}, (_, index) => shiftDate(weekStart, index)),
    [weekStart],
  );
  const weekLabel = getWeekLabel(dates[0], dates[6]);

  const moveWeek = direction => {
    setWeekStart(current => shiftDate(current, direction * 7));
    setSelectedDate(current => shiftDate(current, direction * 7));
  };

  const selectToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setWeekStart(startOfWeek(today));
  };

  return (
    <View
      style={[
        styles.dateStripCard,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={styles.dateStripHeader}>
        <View>
          <Text style={[styles.dateStripTitle, {color: colors.ink}]}>
            Your calendar
          </Text>
          <Text style={[styles.dateStripRange, {color: colors.muted}]}>
            {weekLabel}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={selectToday}
          style={[
            styles.dateStripTodayButton,
            {backgroundColor: colors.palePink},
          ]}>
          <Text style={[styles.dateStripTodayText, {color: colors.pink}]}>
            Today
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.dateStripDays}>
        {dates.map(date => {
          const dateKey = formatDate(date);
          const selected = dateKey === formatDate(selectedDate);
          const isToday = dateKey === todayKey;
          return (
            <TouchableOpacity
              key={dateKey}
              accessibilityRole="button"
              accessibilityLabel={date.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
              accessibilityState={{selected}}
              onPress={() => setSelectedDate(date)}
              style={[
                styles.dateStripDay,
                {backgroundColor: selected ? colors.pink : colors.background},
                selected && styles.dateStripDaySelected,
              ]}>
              <Text
                style={[
                  styles.dateStripWeekday,
                  {color: selected ? colors.surface : colors.muted},
                  selected && styles.dateStripDayTextSelected,
                ]}>
                {date.toLocaleDateString(undefined, {weekday: 'short'})}
              </Text>
              <Text
                style={[
                  styles.dateStripNumber,
                  {color: selected ? colors.surface : colors.ink},
                  selected && styles.dateStripDayTextSelected,
                ]}>
                {date.getDate()}
              </Text>
              <View
                style={[
                  styles.dateStripDot,
                  isToday && !selected && styles.dateStripTodayDot,
                ]}
              />
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.dateStripControls}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={() => moveWeek(-1)}
          style={[styles.dateStripArrow, {backgroundColor: colors.palePink}]}>
          <ChevronLeft size={17} color={colors.pink} />
        </TouchableOpacity>
        <Text style={[styles.dateStripSelectedLabel, {color: colors.ink}]}>
          {selectedDate.toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
          {formatDate(selectedDate) === todayKey ? ' · Today' : ''}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={() => moveWeek(1)}
          style={[styles.dateStripArrow, {backgroundColor: colors.palePink}]}>
          <ChevronRight size={17} color={colors.pink} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default HomeDateStrip;
