import React, {useState} from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {CalendarDays, ChevronLeft, ChevronRight} from 'lucide-react-native';
import {
  formatDisplayDate,
  formatUtcDate,
  parseDate,
} from '../utils/healthDates';
import {useAppTheme} from '../state/ThemeContext';

const colors = {
  background: '#FFF8FC',
  surface: '#FFFFFF',
  ink: '#17131A',
  muted: '#817783',
  pink: '#D85A7F',
  border: '#F0E7ED',
};

const CalendarDatePicker = ({
  accessibilityLabel,
  minDate,
  maxDate,
  onChangeText,
  style,
  value,
}) => {
  const {colors: theme} = useAppTheme();
  const [visible, setVisible] = useState(false);
  const [yearPickerVisible, setYearPickerVisible] = useState(false);
  const [month, setMonth] = useState(() => parseDate(value) || new Date());
  const currentYear = new Date().getFullYear();
  const [yearPageStart, setYearPageStart] = useState(
    () => Math.floor(currentYear / 12) * 12,
  );
  const selectedDate = parseDate(value);
  const selectedDateIso = selectedDate ? formatUtcDate(selectedDate) : '';
  const minDateValue = minDate ? parseDate(minDate) : null;
  const maxDateValue = maxDate ? parseDate(maxDate) : null;
  const minDateIso = minDateValue ? formatUtcDate(minDateValue) : '';
  const maxDateIso = maxDateValue ? formatUtcDate(maxDateValue) : '';
  const monthStart = new Date(
    Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1),
  );
  const days = Array.from({length: 42}, (_, index) => {
    const date = new Date( 
      Date.UTC(
        monthStart.getUTCFullYear(),
        monthStart.getUTCMonth(),
        1 - monthStart.getUTCDay() + index,
      ),
    );
    return {
      date,
      dateIso: formatUtcDate(date),
      inMonth: date.getUTCMonth() === monthStart.getUTCMonth(),
    };
  });
  const monthLabel = `${[
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ][month.getUTCMonth()]} ${month.getUTCFullYear()}`;
  const canShowPreviousMonth =
    !minDateValue ||
    month.getUTCFullYear() > minDateValue.getUTCFullYear() ||
    (month.getUTCFullYear() === minDateValue.getUTCFullYear() &&
      month.getUTCMonth() > minDateValue.getUTCMonth());
  const canShowNextMonth =
    !maxDateValue ||
    month.getUTCFullYear() < maxDateValue.getUTCFullYear() ||
    (month.getUTCFullYear() === maxDateValue.getUTCFullYear() &&
      month.getUTCMonth() < maxDateValue.getUTCMonth());
  const minYear = minDateValue ? minDateValue.getUTCFullYear() : 1900;
  const maxYear = maxDateValue
    ? maxDateValue.getUTCFullYear()
    : currentYear + 100;
  const years = Array.from({length: 12}, (_, index) => yearPageStart + index);
  const canShowPreviousYears =
    yearPageStart > Math.floor(minYear / 12) * 12;
  const canShowNextYears = yearPageStart + 12 <= maxYear;

  const changeMonth = offset => {
    setMonth(
      new Date(
        Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1),
      ),
    );
  };

  const openPicker = () => {
    let initialDate = parseDate(value) || new Date();
    if (minDateValue && initialDate < minDateValue) {
      initialDate = minDateValue;
    }
    if (maxDateValue && initialDate > maxDateValue) {
      initialDate = maxDateValue;
    }
    setMonth(initialDate);
    setYearPageStart(Math.floor(initialDate.getUTCFullYear() / 12) * 12);
    setYearPickerVisible(false);
    setVisible(true);
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel || 'Choose date'}${value ? `, selected ${value}` : ''}`}
        onPress={openPicker}
        style={[
          styles.input,
          styles.datePickerButton,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
          style,
        ]}>
        <Text
          style={[
            styles.datePickerText,
            {color: value ? theme.ink : theme.muted},
            !value && styles.datePickerPlaceholder,
          ]}>
          {value || 'Select a date'}
        </Text>
        <CalendarDays size={20} color={theme.pink} />
      </TouchableOpacity>
      <Modal
        animationType="fade"
        transparent
        visible={visible}
        onRequestClose={() => setVisible(false)}>
        <View style={styles.datePickerBackdrop}>
          <View
            style={[
              styles.datePickerModal,
              {backgroundColor: theme.surface},
            ]}>
            <Text style={[styles.datePickerTitle, {color: theme.ink}]}>
              {accessibilityLabel || 'Choose date'}
            </Text>
            <View style={styles.datePickerMonthHeader}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  yearPickerVisible ? 'Previous years' : 'Previous month'
                }
                accessibilityState={{
                  disabled: yearPickerVisible
                    ? !canShowPreviousYears
                    : !canShowPreviousMonth,
                }}
                disabled={
                  yearPickerVisible
                    ? !canShowPreviousYears
                    : !canShowPreviousMonth
                }
                onPress={() =>
                  yearPickerVisible
                    ? setYearPageStart(pageStart => pageStart - 12)
                    : changeMonth(-1)
                }
                style={[
                  styles.datePickerArrow,
                  {backgroundColor: theme.background},
                  yearPickerVisible &&
                    !canShowPreviousYears &&
                    styles.datePickerArrowDisabled,
                  !yearPickerVisible &&
                    !canShowPreviousMonth &&
                    styles.datePickerArrowDisabled,
                ]}>
                <ChevronLeft size={22} color={theme.ink} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Choose year"
                onPress={() =>
                  setYearPickerVisible(isVisible => !isVisible)
                }>
                <Text style={[styles.datePickerMonth, {color: theme.ink}]}>
                  {monthLabel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  yearPickerVisible ? 'Next years' : 'Next month'
                }
                accessibilityState={{
                  disabled: yearPickerVisible
                    ? !canShowNextYears
                    : !canShowNextMonth,
                }}
                disabled={
                  yearPickerVisible ? !canShowNextYears : !canShowNextMonth
                }
                onPress={() =>
                  yearPickerVisible
                    ? setYearPageStart(pageStart => pageStart + 12)
                    : changeMonth(1)
                }
                style={[
                  styles.datePickerArrow,
                  {backgroundColor: theme.background},
                  yearPickerVisible
                    ? !canShowNextYears && styles.datePickerArrowDisabled
                    : !canShowNextMonth && styles.datePickerArrowDisabled,
                ]}>
                <ChevronRight
                  size={22}
                  color={
                    yearPickerVisible
                      ? canShowNextYears
                        ? theme.ink
                        : theme.border
                      : canShowNextMonth
                      ? theme.ink
                      : theme.border
                  }
                />
              </TouchableOpacity>
            </View>
            {yearPickerVisible ? (
              <View style={styles.datePickerGrid}>
                {years.map(year => {
                  const isDisabled = year < minYear || year > maxYear;
                  const yearTextColorStyle = {
                    color:
                      year === month.getUTCFullYear()
                        ? '#FFFFFF'
                        : theme.ink,
                  };
                  return (
                    <TouchableOpacity
                      key={year}
                      accessibilityRole="button"
                      accessibilityLabel={`${year}`}
                      accessibilityState={{
                        selected: year === month.getUTCFullYear(),
                        disabled: isDisabled,
                      }}
                      disabled={isDisabled}
                      onPress={() => {
                        setMonth(
                          new Date(
                            Date.UTC(year, month.getUTCMonth(), 1),
                          ),
                        );
                        setYearPickerVisible(false);
                      }}
                      style={[
                        styles.datePickerYear,
                        year === month.getUTCFullYear() && {
                          backgroundColor: theme.pink,
                        },
                        year === month.getUTCFullYear() &&
                          styles.datePickerDaySelected,
                        isDisabled && styles.datePickerYearDisabled,
                      ]}>
                      <Text
                        style={[
                          styles.datePickerDayText,
                          yearTextColorStyle,
                          year === month.getUTCFullYear() &&
                            styles.datePickerDayTextSelected,
                          isDisabled && styles.datePickerDayTextDisabled,
                        ]}>
                        {year}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.datePickerGrid}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <Text
                    key={day}
                    style={[
                      styles.datePickerWeekday,
                      {color: theme.muted},
                    ]}>
                    {day}
                  </Text>
                ))}
                {days.map(({date, dateIso, inMonth}) => {
                  const isDisabled =
                    (minDateIso && dateIso < minDateIso) ||
                    (maxDateIso && dateIso > maxDateIso);
                  const isSelected = dateIso === selectedDateIso;
                  const dayTextColorStyle = {
                    color: isSelected ? '#FFFFFF' : theme.ink,
                  };
                  return (
                    <TouchableOpacity
                      key={dateIso}
                      accessibilityRole="button"
                      accessibilityLabel={formatDisplayDate(date)}
                      accessibilityState={{
                        selected: isSelected,
                        disabled: Boolean(isDisabled),
                      }}
                      disabled={Boolean(isDisabled)}
                      onPress={() => {
                        onChangeText(formatDisplayDate(date));
                        setVisible(false);
                      }}
                      style={[
                        styles.datePickerDay,
                        isSelected && {backgroundColor: theme.pink},
                        isSelected && styles.datePickerDaySelected,
                        !inMonth && styles.datePickerDayOutsideMonth,
                      ]}>
                      <Text
                        style={[
                          styles.datePickerDayText,
                          dayTextColorStyle,
                          !inMonth && styles.datePickerDayTextOutsideMonth,
                          isSelected && styles.datePickerDayTextSelected,
                          isDisabled && styles.datePickerDayTextDisabled,
                        ]}>
                        {date.getUTCDate()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setVisible(false)}
              style={styles.datePickerCancel}>
              <Text style={[styles.datePickerCancelText, {color: theme.pink}]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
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
  datePickerButton: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  datePickerText: {
    color: colors.ink,
    fontSize: 14,
  },
  datePickerPlaceholder: {
    color: colors.muted,
  },
  datePickerBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(23, 19, 26, 0.4)',
  },
  datePickerModal: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    backgroundColor: colors.surface,
    padding: 18,
  },
  datePickerTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  datePickerMonthHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 8,
  },
  datePickerArrow: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  datePickerArrowDisabled: {
    opacity: 0.45,
  },
  datePickerMonth: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700',
  },
  datePickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  datePickerYear: {
    width: '25%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  datePickerYearDisabled: {
    opacity: 0.45,
  },
  datePickerWeekday: {
    width: '14.285%',
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
    paddingVertical: 8,
    textAlign: 'center',
  },
  datePickerDay: {
    width: '14.285%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  datePickerDayOutsideMonth: {
    opacity: 0.45,
  },
  datePickerDaySelected: {
    backgroundColor: colors.pink,
    opacity: 1,
  },
  datePickerDayText: {
    color: colors.ink,
    fontSize: 14,
  },
  datePickerDayTextOutsideMonth: {
    color: colors.muted,
  },
  datePickerDayTextSelected: {
    color: colors.surface,
    fontWeight: '700',
  },
  datePickerDayTextDisabled: {
    color: colors.border,
  },
  datePickerCancel: {
    alignSelf: 'flex-end',
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  datePickerCancelText: {
    color: colors.pink,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default CalendarDatePicker;
