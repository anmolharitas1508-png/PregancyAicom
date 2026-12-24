import React, {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useAppTheme} from '../state/ThemeContext';
import {
  HEIGHT_UNITS,
  WEIGHT_UNITS,
  convertMeasurement,
  formatMeasurement,
  parseMeasurement,
  roundTo,
  snapToUnit,
} from '../utils/measurement';

const TICK = 10;
const TICKS_PER_SEGMENT = 10;
const HALF = TICKS_PER_SEGMENT / 2;
const SEGMENT = TICK * TICKS_PER_SEGMENT;
const RULER_HEIGHT = 96;

const tickCountOf = unit =>
  Math.round((unit.max - unit.min) / unit.step) + 1;

const indexOfValue = (number, unit) =>
  Math.round((snapToUnit(number, unit) - unit.min) / unit.step);

const valueOfIndex = (index, unit) =>
  snapToUnit(unit.min + index * unit.step, unit);

// Labels show whole numbers where the step allows (70, 71 … / 180, 190 …).
const labelOf = (number, unit) => {
  const whole = Math.abs(number - Math.round(number)) < 1e-9;
  return whole ? String(Math.round(number)) : formatMeasurement(number, unit.decimals);
};

const Segment = memo(({segment, unit, count, colors}) => {
  const ticks = [];
  for (let offset = -HALF; offset < HALF; offset += 1) {
    const index = segment * TICKS_PER_SEGMENT + offset;
    const inRange = index >= 0 && index < count;
    const major = offset === 0;
    const middle = Math.abs(offset) === HALF;
    ticks.push(
      <View key={offset} style={styles.tickSlot}>
        {inRange ? (
          <View
            style={[
              styles.tick,
              major ? styles.majorTick : middle ? styles.middleTick : null,
              major ? styles.strongTick : styles.faintTick,
              {backgroundColor: colors.muted},
            ]}
          />
        ) : null}
      </View>,
    );
  }
  const majorIndex = segment * TICKS_PER_SEGMENT;
  return (
    <View style={styles.segment}>
      <View style={styles.ticksRow}>{ticks}</View>
      {majorIndex < count ? (
        <Text numberOfLines={1} style={[styles.tickLabel, {color: colors.muted}]}>
          {labelOf(valueOfIndex(majorIndex, unit), unit)}
        </Text>
      ) : null}
    </View>
  );
});

const Ruler = ({unit, number, onChange, colors, disabled}) => {
  const listRef = useRef(null);
  const [width, setWidth] = useState(0);
  const count = tickCountOf(unit);
  const segments = useMemo(
    () =>
      Array.from(
        {length: Math.floor((count - 1 + HALF) / TICKS_PER_SEGMENT) + 1},
        (_, segment) => segment,
      ),
    [count],
  );
  const targetIndex = indexOfValue(number, unit);
  // The index the ruler shows; set before onChange so the value coming back
  // from the parent does not scroll the ruler again.
  const shownIndex = useRef(targetIndex);

  // Tick `i` is centred under the pointer when the list is scrolled to
  // i * TICK: the left padding puts tick 0 at the middle.
  const leftPad = width / 2 - (HALF * TICK + TICK / 2);
  const rightPad = Math.max(
    0,
    (count - 1) * TICK + width - leftPad - segments.length * SEGMENT,
  );

  // A new unit or width builds a new list, which is placed on the value
  // once; afterwards only a value changed from outside (unit switch,
  // accessibility action) moves the ruler.
  const listKey = `${unit.value}-${width}`;
  const placedKey = useRef(null);
  useEffect(() => {
    if (!width) {
      return;
    }
    if (placedKey.current === listKey && targetIndex === shownIndex.current) {
      return;
    }
    placedKey.current = listKey;
    shownIndex.current = targetIndex;
    const frame = requestAnimationFrame(() =>
      listRef.current?.scrollToOffset({
        offset: targetIndex * TICK,
        animated: false,
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [listKey, targetIndex, width]);

  const handleScroll = useCallback(
    event => {
      const x = event.nativeEvent.contentOffset.x;
      const index = Math.min(Math.max(Math.round(x / TICK), 0), count - 1);
      if (index !== shownIndex.current) {
        shownIndex.current = index;
        onChange(valueOfIndex(index, unit));
      }
    },
    [count, onChange, unit],
  );

  return (
    <View
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={styles.ruler}>
      {width ? (
        <FlatList
          ref={listRef}
          key={listKey}
          data={segments}
          horizontal
          keyExtractor={segment => String(segment)}
          renderItem={({item}) => (
            <Segment segment={item} unit={unit} count={count} colors={colors} />
          )}
          getItemLayout={(_, index) => ({
            length: SEGMENT,
            offset: leftPad + SEGMENT * index,
            index,
          })}
          ListHeaderComponent={<View style={{width: leftPad}} />}
          ListFooterComponent={<View style={{width: rightPad}} />}
          initialScrollIndex={Math.min(
            Math.round(targetIndex / TICKS_PER_SEGMENT),
            segments.length - 1,
          )}
          decelerationRate="fast"
          initialNumToRender={Math.ceil(width / SEGMENT) + 2}
          maxToRenderPerBatch={8}
          windowSize={7}
          onScroll={handleScroll}
          scrollEnabled={!disabled}
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          snapToInterval={TICK}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[styles.pointer, {backgroundColor: colors.pink}]}
      />
    </View>
  );
};

// `units`: [{value, label, min, max, step, decimals}]. `value` is text (as
// typed or saved) and may be '' for "not set": the ruler then rests on
// `placeholderValue` (given in `placeholderUnit`) until it is moved.
const MeasurementPicker = ({
  units,
  unit,
  value,
  onChange,
  placeholderValue,
  placeholderUnit,
  accessibilityLabel,
  disabled = false,
}) => {
  const {colors} = useAppTheme();
  const current = units.find(item => item.value === unit) || units[0];
  const typed = parseMeasurement(value);
  const isSet = typed !== null;
  const fallback = convertMeasurement(
    placeholderValue ?? (current.min + current.max) / 2,
    placeholderUnit || current.value,
    current.value,
  );
  const number = snapToUnit(isSet ? typed : fallback, current);

  const emit = useCallback(
    next =>
      onChange({
        unit: current.value,
        value: formatMeasurement(next, current.decimals),
      }),
    [current, onChange],
  );

  const changeUnit = nextUnitValue => {
    if (disabled || nextUnitValue === current.value) {
      return;
    }
    const nextUnit = units.find(item => item.value === nextUnitValue);
    if (!nextUnit) {
      return;
    }
    onChange({
      unit: nextUnit.value,
      value: isSet
        ? formatMeasurement(
            snapToUnit(
              convertMeasurement(number, current.value, nextUnit.value),
              nextUnit,
            ),
            nextUnit.decimals,
          )
        : '',
    });
  };

  const stepBy = direction =>
    emit(snapToUnit(number + direction * current.step, current));

  const display = formatMeasurement(number, current.decimals);

  return (
    <View style={[styles.card, {backgroundColor: colors.surface, borderColor: colors.border}]}>
      {units.length > 1 ? (
        <View
          accessibilityRole="radiogroup"
          style={[styles.unitSwitch, {backgroundColor: colors.background}]}>
          {units.map(item => {
            const selected = item.value === current.value;
            return (
              <TouchableOpacity
                key={item.value}
                accessibilityLabel={item.label}
                accessibilityRole="radio"
                accessibilityState={{selected, disabled}}
                activeOpacity={0.8}
                disabled={disabled}
                onPress={() => changeUnit(item.value)}
                style={[
                  styles.unitOption,
                  selected && {backgroundColor: colors.palePink},
                ]}>
                <Text
                  style={[
                    styles.unitOptionText,
                    {color: selected ? colors.pink : colors.muted},
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      <View
        accessible
        accessibilityActions={[
          {name: 'increment', label: 'Increase'},
          {name: 'decrement', label: 'Decrease'},
        ]}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="adjustable"
        accessibilityValue={{
          text: isSet ? `${display} ${current.value}` : 'Not set',
        }}
        onAccessibilityAction={event =>
          stepBy(event.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        style={styles.valueRow}>
        <Text
          style={[
            styles.valueText,
            {color: colors.ink},
            !isSet && styles.unsetValue,
          ]}>
          {display}
        </Text>
        <Text style={[styles.valueUnit, {color: colors.muted}]}>
          {current.value}
        </Text>
      </View>
      {!isSet ? (
        <TouchableOpacity
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => emit(number)}>
          <Text style={[styles.hint, {color: colors.pink}]}>
            Not set · slide the ruler or tap to use {display} {current.value}
          </Text>
        </TouchableOpacity>
      ) : null}

      <Ruler
        unit={current}
        number={number}
        onChange={emit}
        colors={colors}
        disabled={disabled}
      />
    </View>
  );
};

// For values the app stores in kg / cm (profile, weight tracker): the user
// may pick lb or ft, and `onChange` still receives kg / cm as text ('' when
// not set).
const METRIC = {
  weight: {units: WEIGHT_UNITS, base: 'kg', placeholder: 60},
  height: {units: HEIGHT_UNITS, base: 'cm', placeholder: 160},
};

export const MetricMeasurementField = ({
  kind,
  value,
  onChange,
  placeholderValue,
  accessibilityLabel,
  disabled,
}) => {
  const {units, base, placeholder} = METRIC[kind];
  const [unit, setUnit] = useState(base);
  const current = units.find(item => item.value === unit) || units[0];
  // What the user picked last, so 154.4 lb (saved as 70 kg) still shows
  // 154.4 lb rather than the 154.3 lb that 70 kg converts back to.
  const lastPicked = useRef(null);
  const stored = parseMeasurement(value);
  const shown =
    stored === null
      ? ''
      : lastPicked.current?.stored === String(value) &&
        lastPicked.current?.unit === current.value
      ? lastPicked.current.shown
      : formatMeasurement(
          snapToUnit(convertMeasurement(stored, base, current.value), current),
          current.decimals,
        );

  const handleChange = next => {
    setUnit(next.unit);
    const number = parseMeasurement(next.value);
    const nextStored =
      number === null
        ? ''
        : String(roundTo(convertMeasurement(number, next.unit, base), 1));
    lastPicked.current = {stored: nextStored, unit: next.unit, shown: next.value};
    onChange(nextStored);
  };

  return (
    <MeasurementPicker
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onChange={handleChange}
      placeholderUnit={base}
      placeholderValue={placeholderValue ?? placeholder}
      unit={current.value}
      units={units}
      value={shown}
    />
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  unitSwitch: {
    borderRadius: 999,
    flexDirection: 'row',
    padding: 4,
  },
  unitOption: {
    alignItems: 'center',
    borderRadius: 999,
    flex: 1,
    paddingVertical: 10,
  },
  unitOptionText: {
    fontSize: 15,
    fontWeight: '700',
  },
  valueRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  valueText: {
    fontSize: 48,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  valueUnit: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 6,
  },
  hint: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  ruler: {
    height: RULER_HEIGHT,
    marginTop: 8,
  },
  segment: {
    height: RULER_HEIGHT,
    width: SEGMENT,
  },
  ticksRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    height: 56,
  },
  tickSlot: {
    alignItems: 'center',
    height: 56,
    justifyContent: 'flex-end',
    width: TICK,
  },
  tick: {
    borderRadius: 1,
    height: 18,
    width: 1.5,
  },
  strongTick: {
    opacity: 0.85,
  },
  faintTick: {
    opacity: 0.45,
  },
  unsetValue: {
    opacity: 0.35,
  },
  middleTick: {
    height: 28,
  },
  majorTick: {
    height: 40,
    width: 2,
  },
  // Centred on the major tick (the middle slot of the segment).
  tickLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: TICK / 2,
    marginTop: 8,
    textAlign: 'center',
    width: SEGMENT,
  },
  pointer: {
    borderRadius: 2,
    height: 52,
    left: '50%',
    marginLeft: -1.5,
    position: 'absolute',
    top: 0,
    width: 3,
  },
});

export default MeasurementPicker;
