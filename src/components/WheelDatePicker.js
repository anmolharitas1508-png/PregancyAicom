import React, {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useAppTheme} from '../state/ThemeContext';
import {
  MONTH_NAMES,
  badgeFor,
  chipTarget,
  chipsFor,
  clampDay,
  defaultDateFor,
  daysInMonth,
  formatLongDate,
  isChipActive,
  parseYmd,
  rangeError,
  resolveRange,
  sameYmd,
  toYmd,
  todayYmd,
} from '../utils/wheelDates';

const ITEM_HEIGHT = 40;
const VISIBLE_ROWS = 5;
const SIDE_ROWS = (VISIBLE_ROWS - 1) / 2;
const COLUMN_WIDTH = 86;
const SERIF = Platform.select({ios: 'Georgia', default: 'serif'});

const paletteFor = (theme, isDark) =>
  isDark
    ? {
        card: theme.surface,
        cardBorder: theme.border,
        label: theme.muted,
        date: theme.ink,
        badge: theme.palePink,
        badgeValue: theme.pink,
        badgeCaption: theme.muted,
        pill: theme.surface,
        pillBorder: theme.pink,
        selected: theme.pink,
        near: theme.muted,
        far: theme.border,
        chipBorder: theme.border,
        chipText: theme.ink,
        chipActive: theme.pink,
        error: theme.error,
      }
    : {
        card: '#FFFFFF',
        cardBorder: '#F6DCE8',
        label: '#8E87A8',
        date: theme.ink,
        badge: '#FDE7F1',
        badgeValue: '#EE2A8C',
        badgeCaption: '#8A3A63',
        pill: '#FFFFFF',
        pillBorder: '#EE2A8C',
        selected: '#EE2A8C',
        near: '#8E87A8',
        far: '#B9B3CF',
        chipBorder: '#F1C6DA',
        chipText: '#8A3A63',
        chipActive: '#EE2A8C',
        error: '#A32D2D',
      };

const clampIndex = (index, length) => Math.min(Math.max(index, 0), length - 1);

const getItemLayout = (_data, index) => ({
  length: ITEM_HEIGHT,
  offset: ITEM_HEIGHT * index,
  index,
});

const WheelColumn = memo(
  ({items, selectedIndex, onSelect, accessibilityLabel, palette}) => {
    const listRef = useRef(null);
    const safeIndex = clampIndex(selectedIndex, items.length);
    const initialIndexRef = useRef(safeIndex);
    const settledIndexRef = useRef(safeIndex);
    const scrollY = useRef(new Animated.Value(safeIndex * ITEM_HEIGHT)).current;

    useEffect(() => {
      if (settledIndexRef.current !== safeIndex) {
        settledIndexRef.current = safeIndex;
        listRef.current?.scrollToOffset({
          offset: safeIndex * ITEM_HEIGHT,
          animated: true,
        });
      }
    }, [safeIndex]);

    const settle = useCallback(
      offsetY => {
        const index = clampIndex(Math.round(offsetY / ITEM_HEIGHT), items.length);
        if (index !== settledIndexRef.current) {
          settledIndexRef.current = index;
          onSelect(index);
        }
      },
      [items.length, onSelect],
    );

    const selectRow = index => {
      settledIndexRef.current = index;
      listRef.current?.scrollToOffset({
        offset: index * ITEM_HEIGHT,
        animated: true,
      });
      onSelect(index);
    };

    const renderItem = ({item, index}) => {
      const inputRange = [-2, -1, 0, 1, 2].map(
        offset => (index + offset) * ITEM_HEIGHT,
      );
      const opacity = scrollY.interpolate({
        inputRange,
        outputRange: [0.45, 0.75, 1, 0.75, 0.45],
        extrapolate: 'clamp',
      });
      const scale = scrollY.interpolate({
        inputRange,
        outputRange: [0.86, 0.94, 1, 0.94, 0.86],
        extrapolate: 'clamp',
      });
      const rotateX = scrollY.interpolate({
        inputRange,
        outputRange: ['-48deg', '-24deg', '0deg', '24deg', '48deg'],
        extrapolate: 'clamp',
      });
      const distance = Math.abs(index - safeIndex);
      const textStyle =
        distance === 0
          ? [styles.rowTextSelected, {color: palette.selected}]
          : distance === 1
          ? [styles.rowTextNear, {color: palette.near}]
          : [styles.rowTextFar, {color: palette.far}];
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={() => selectRow(index)}
          style={styles.row}>
          <Animated.View
            style={{
              opacity,
              transform: [{perspective: 600}, {rotateX}, {scale}],
            }}>
            <Text numberOfLines={1} style={textStyle}>
              {item.label}
            </Text>
          </Animated.View>
        </Pressable>
      );
    };

    return (
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{text: items[safeIndex]?.label}}
        accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
        onAccessibilityAction={event => {
          const step = event.nativeEvent.actionName === 'increment' ? 1 : -1;
          const next = clampIndex(safeIndex + step, items.length);
          if (next !== safeIndex) {
            selectRow(next);
          }
        }}
        style={styles.column}>
        <View
          pointerEvents="none"
          style={[
            styles.selectionPill,
            {backgroundColor: palette.pill, borderColor: palette.pillBorder},
          ]}
        />
        <Animated.FlatList
          ref={listRef}
          contentContainerStyle={styles.columnContent}
          data={items}
          decelerationRate="fast"
          extraData={safeIndex}
          getItemLayout={getItemLayout}
          initialNumToRender={Math.min(items.length, 40)}
          initialScrollIndex={initialIndexRef.current}
          keyExtractor={item => item.key}
          nestedScrollEnabled
          onMomentumScrollEnd={event =>
            settle(event.nativeEvent.contentOffset.y)
          }
          onScroll={Animated.event(
            [{nativeEvent: {contentOffset: {y: scrollY}}}],
            {useNativeDriver: true},
          )}
          onScrollEndDrag={event => {

            if (Math.abs(event.nativeEvent.velocity?.y ?? 0) < 0.01) {
              settle(event.nativeEvent.contentOffset.y);
            }
          }}
          renderItem={renderItem}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          style={styles.columnList}
        />
      </View>
    );
  },
);

const WheelDatePicker = ({
  value,
  onChange,
  minimumDate,
  maximumDate,
  variant = 'general',
  label = 'Selected date',
  error,
  messages,
  style,
}) => {
  const {colors: theme, isDark} = useAppTheme();
  const palette = useMemo(() => paletteFor(theme, isDark), [theme, isDark]);
  const today = useMemo(() => todayYmd(), []);
  const range = useMemo(
    () => resolveRange(variant, minimumDate, maximumDate, today),
    [variant, minimumDate, maximumDate, today],
  );
  const savedDate = parseYmd(value);
  const [draft, setDraft] = useState(
    () => savedDate || defaultDateFor(variant, range, today),
  );
  const draftRef = useRef(draft);


  useEffect(() => {
    const next = parseYmd(value);
    if (next && !sameYmd(next, draftRef.current)) {
      draftRef.current = next;
      setDraft(next);
    }
  }, [value]);

  const commit = useCallback(
    patch => {
      const next = clampDay({...draftRef.current, ...patch});
      draftRef.current = next;
      setDraft(next);
      onChange?.(toYmd(next));
    },
    [onChange],
  );

  const years = useMemo(() => {
    const list = [];
    for (let year = range.min.y; year <= range.max.y; year += 1) {
      list.push({key: String(year), label: String(year), value: year});
    }

    if (draft.y < range.min.y) {
      list.unshift({key: String(draft.y), label: String(draft.y), value: draft.y});
    } else if (draft.y > range.max.y) {
      list.push({key: String(draft.y), label: String(draft.y), value: draft.y});
    }
    return list;
  }, [draft.y, range]);
  const months = useMemo(
    () =>
      MONTH_NAMES.map((name, index) => ({
        key: name,
        label: name.slice(0, 3),
        value: index + 1,
      })),
    [],
  );
  const dayCount = daysInMonth(draft.y, draft.m);
  const days = useMemo(
    () =>
      Array.from({length: dayCount}, (_, index) => ({
        key: String(index + 1),
        label: String(index + 1),
        value: index + 1,
      })),
    [dayCount],
  );

  const selectDay = useCallback(index => commit({d: index + 1}), [commit]);
  const selectMonth = useCallback(index => commit({m: index + 1}), [commit]);
  const selectYear = useCallback(
    index => commit({y: years[index].value}),
    [commit, years],
  );

  const shownDate = savedDate ? draft : null;
  const badge = badgeFor(variant, shownDate, today);
  const chips = useMemo(
    () => chipsFor(variant, range, today),
    [variant, range, today],
  );
  const visibleError =
    error || rangeError(variant, shownDate, range, today, messages);

  return (
    <View style={style}>
      <View
        style={[
          styles.summaryCard,
          {backgroundColor: palette.card, borderColor: palette.cardBorder},
        ]}>
        <View style={styles.summaryText}>
          <Text style={[styles.summaryLabel, {color: palette.label}]}>
            {label}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={[
              styles.summaryDate,
              {color: shownDate ? palette.date : palette.label},
            ]}>
            {shownDate ? formatLongDate(shownDate) : 'Scroll to choose'}
          </Text>
        </View>
        {badge ? (
          <View style={[styles.badge, {backgroundColor: palette.badge}]}>
            <Text style={[styles.badgeValue, {color: palette.badgeValue}]}>
              {badge.value}
            </Text>
            <Text style={[styles.badgeCaption, {color: palette.badgeCaption}]}>
              {badge.caption}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.wheels}>
        <WheelColumn
          accessibilityLabel="Day"
          items={days}
          onSelect={selectDay}
          palette={palette}
          selectedIndex={draft.d - 1}
        />
        <WheelColumn
          accessibilityLabel="Month"
          items={months}
          onSelect={selectMonth}
          palette={palette}
          selectedIndex={draft.m - 1}
        />
        <WheelColumn
          accessibilityLabel="Year"
          items={years}
          onSelect={selectYear}
          palette={palette}
          selectedIndex={years.findIndex(item => item.value === draft.y)}
        />
      </View>

      {chips.length ? (
        <View style={styles.chips}>
          {chips.map(chip => {
            const active = isChipActive(chip, variant, shownDate);
            return (
              <TouchableOpacity
                key={chip.key}
                accessibilityRole="button"
                accessibilityState={{selected: active}}
                onPress={() => commit(chipTarget(chip, draftRef.current, range))}
                style={[
                  styles.chip,
                  {borderColor: active ? palette.chipActive : palette.chipBorder},
                  active && {backgroundColor: palette.chipActive},
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    {color: active ? '#FFFFFF' : palette.chipText},
                  ]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {visibleError ? (
        <Text
          accessibilityRole="alert"
          style={[styles.error, {color: palette.error}]}>
          {visibleError}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  summaryText: {flex: 1, paddingRight: 12},
  summaryLabel: {fontSize: 11},
  summaryDate: {fontFamily: SERIF, fontSize: 24, marginTop: 4},
  badge: {
    minWidth: 64,
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeValue: {fontSize: 22, fontWeight: '700'},
  badgeCaption: {fontSize: 10},
  wheels: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  column: {width: COLUMN_WIDTH, height: ITEM_HEIGHT * VISIBLE_ROWS},
  columnList: {flex: 1},
  columnContent: {paddingVertical: ITEM_HEIGHT * SIDE_ROWS},
  selectionPill: {
    position: 'absolute',
    top: ITEM_HEIGHT * SIDE_ROWS,
    left: 2,
    right: 2,
    height: ITEM_HEIGHT,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  row: {height: ITEM_HEIGHT, alignItems: 'center', justifyContent: 'center'},
  rowTextSelected: {fontSize: 18, fontWeight: '500'},
  rowTextNear: {fontSize: 15},
  rowTextFar: {fontSize: 14},
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  chip: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {fontSize: 12, fontWeight: '600'},
  error: {fontSize: 12, lineHeight: 17, marginTop: 10, textAlign: 'center'},
});

export default WheelDatePicker;
