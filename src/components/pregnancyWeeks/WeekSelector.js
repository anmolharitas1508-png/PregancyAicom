import React, { useEffect, useRef } from 'react';
import {
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { weekStyles } from './pregnancyWeekStyles';
import {useAppTheme} from '../../state/ThemeContext';

const CHIP_WIDTH = 48;
const CHIP_STEP = 56;

const WeekSelector = ({ week, onSelectWeek }) => {
  const {colors} = useAppTheme();
  const scrollRef = useRef(null);
  const { width } = useWindowDimensions();
  const sidePadding = Math.max(12, (width - CHIP_WIDTH) / 2);

  useEffect(() => {
    const scrollX = Math.max(
      0,
      sidePadding + (week - 1) * CHIP_STEP - (width - CHIP_WIDTH) / 2,
    );
    scrollRef.current?.scrollTo({ x: scrollX, animated: true });
  }, [sidePadding, week, width]);

  return (
    <ScrollView
      ref={scrollRef}
      accessibilityLabel="Choose a pregnancy week"
      contentContainerStyle={{ paddingHorizontal: sidePadding }}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={weekStyles.weekSelector}
    >
      {Array.from({ length: 40 }, (_, index) => {
        const chipWeek = index + 1;
        const selected = chipWeek === week;
        return (
          <TouchableOpacity
            key={chipWeek}
            accessibilityLabel={`Week ${chipWeek}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelectWeek(chipWeek)}
            style={[
              weekStyles.chip,
              {
                backgroundColor: selected
                  ? colors.pink
                  : colors.surface,
                borderColor: colors.border,
              },
              selected && weekStyles.chipActive,
            ]}
          >
            <Text
              style={[
                weekStyles.chipText,
                {color: selected ? colors.surface : colors.muted},
                selected && weekStyles.chipTextActive,
              ]}
            >
              {chipWeek}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

export default WeekSelector;
