import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import {useAppTheme} from '../../state/ThemeContext';

// ±60 weeks around today covers a full pregnancy in either direction.
const PAGE_COUNT = 121;
const CENTER_PAGE = 60;
const PAGES = Array.from({ length: PAGE_COUNT }, (_, index) => index);
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const makeDateKey = date =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

const startOfWeek = date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());

const clampPage = page => Math.max(0, Math.min(PAGE_COUNT - 1, page));

const CalendarStrip = ({ selectedDate, onSelectDate, horizontalPadding = 18 }) => {
  const {colors: theme} = useAppTheme();
  const listRef = useRef(null);
  const { width } = useWindowDimensions();
  const pageWidth = width - horizontalPadding * 2;
  const todayKey = makeDateKey(new Date());
  const anchorSunday = useMemo(() => startOfWeek(new Date()), []);

  const selectedPage = clampPage(
    CENTER_PAGE +
      Math.round(
        (startOfWeek(selectedDate).getTime() - anchorSunday.getTime()) /
          WEEK_MS,
      ),
  );
  const currentPageRef = useRef(selectedPage);

  const getPageDates = useCallback(
    pageIndex => {
      const offset = (pageIndex - CENTER_PAGE) * 7;
      return Array.from(
        { length: 7 },
        (_, index) =>
          new Date(
            anchorSunday.getFullYear(),
            anchorSunday.getMonth(),
            anchorSunday.getDate() + offset + index,
          ),
      );
    },
    [anchorSunday],
  );

  // Keep the strip on the week that holds the selected date, e.g. when the
  // week changes from the baby image or the week picker.
  useEffect(() => {
    if (selectedPage !== currentPageRef.current) {
      currentPageRef.current = selectedPage;
      listRef.current?.scrollToIndex({ index: selectedPage, animated: true });
    }
  }, [selectedPage]);

  const handlePageChange = useCallback(
    event => {
      const page = clampPage(
        Math.round(event.nativeEvent.contentOffset.x / pageWidth),
      );
      if (page === currentPageRef.current) {
        return;
      }
      currentPageRef.current = page;
      onSelectDate(getPageDates(page)[selectedDate.getDay()]);
    },
    [getPageDates, onSelectDate, pageWidth, selectedDate],
  );

  const renderPage = ({ item }) => (
    <View style={[styles.page, { width: pageWidth }]}>
      {getPageDates(item).map(day => {
        const key = makeDateKey(day);
        const selected = key === makeDateKey(selectedDate);
        const isToday = key === todayKey;
        return (
          <TouchableOpacity
            key={key}
            accessibilityLabel={day.toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelectDate(day)}
            style={styles.dateItem}
          >
            <Text
              style={[
                styles.dayName,
                {color: isToday ? theme.ink : theme.muted},
                isToday && styles.todayLabel,
              ]}>
              {isToday ? 'TODAY' : WEEKDAY_LETTERS[day.getDay()]}
            </Text>
            <View
              key={selected ? 'selected' : 'plain'}
              style={[
                styles.dateNumberCircle,
                selected && {backgroundColor: theme.surface},
                selected && styles.selectedDateCircle,
              ]}
            >
              <Text
                style={[
                  styles.dateNumber,
                  {color: selected ? theme.ink : theme.pink},
                  isToday && styles.todayNumber,
                  selected && styles.selectedDateNumber,
                ]}
              >
                {day.getDate()}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <FlatList
      ref={listRef}
      data={PAGES}
      extraData={selectedDate}
      getItemLayout={(_, index) => ({
        length: pageWidth,
        offset: pageWidth * index,
        index,
      })}
      horizontal
      initialNumToRender={3}
      initialScrollIndex={selectedPage}
      keyExtractor={item => String(item)}
      onMomentumScrollEnd={handlePageChange}
      onScrollEndDrag={handlePageChange}
      pagingEnabled
      renderItem={renderPage}
      showsHorizontalScrollIndicator={false}
      style={[styles.list, { width: pageWidth }]}
      windowSize={3}
    />
  );
};

const styles = StyleSheet.create({
  list: {
    flexGrow: 0,
    marginBottom: 4,
  },
  page: {
    flexDirection: 'row',
  },
  dateItem: {
    alignItems: 'center',
    flex: 1,
    minHeight: 76,
  },
  dayName: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  todayLabel: {
    color: colors.ink,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dateNumberCircle: {
    alignItems: 'center',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  selectedDateCircle: {
    backgroundColor: colors.surface,
    elevation: 4,
    shadowColor: colors.pink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  dateNumber: {
    color: colors.pink,
    fontSize: 18,
    fontWeight: '500',
  },
  todayNumber: {
    fontWeight: '800',
  },
  selectedDateNumber: {
    color: colors.ink,
    fontWeight: '700',
  },
});

export default CalendarStrip;
