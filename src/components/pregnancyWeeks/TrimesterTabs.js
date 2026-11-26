import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { weekStyles } from './pregnancyWeekStyles';

const trimesters = [
  { number: 1, title: '1st trimester', firstWeek: 1 },
  { number: 2, title: '2nd trimester', firstWeek: 14 },
  { number: 3, title: '3rd trimester', firstWeek: 28 },
];

const TrimesterTabs = ({ week, onSelectWeek }) => {
  const activeTrimester = week <= 13 ? 1 : week <= 27 ? 2 : 3;

  return (
    <View style={weekStyles.trimesterRow}>
      {trimesters.map(trimester => {
        const selected = trimester.number === activeTrimester;
        return (
          <TouchableOpacity
            key={trimester.number}
            accessibilityLabel={trimester.title}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onSelectWeek(trimester.firstWeek)}
            style={[
              weekStyles.trimesterTab,
              selected && weekStyles.trimesterTabActive,
            ]}
          >
            <Text
              style={[
                weekStyles.trimesterText,
                selected && weekStyles.trimesterTextActive,
              ]}
            >
              {trimester.title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default TrimesterTabs;
