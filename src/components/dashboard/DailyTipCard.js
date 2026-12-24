// Home screen "Today's tip" card. Each tip category has its own round icon and
// soft colour, so the card changes a little from day to day.
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {
  Armchair,
  Baby,
  Droplet,
  Footprints,
  Lightbulb,
  Moon,
  Salad,
  Smile,
  Stethoscope,
} from 'lucide-react-native';
import {useAppTheme} from '../../state/ThemeContext';

// light: tile + ink on a white card; dark: tile + ink on the dark card.
const CATEGORY_STYLES = {
  Nutrition: {Icon: Salad, light: ['#E6F4EA', '#2F7A4B'], dark: ['#21392C', '#8FD4A8']},
  Hydration: {Icon: Droplet, light: ['#DCF0FB', '#1D6FA3'], dark: ['#1C3447', '#8CCBF0']},
  Activity: {Icon: Footprints, light: ['#FFF1D6', '#A3540A'], dark: ['#3F3020', '#F5C07A']},
  Rest: {Icon: Moon, light: ['#EDE1FF', '#5B3FA8'], dark: ['#2E2850', '#C4B1F7']},
  'Prenatal care': {Icon: Stethoscope, light: ['#FFE5F2', '#C2186F'], dark: ['#3E2236', '#F7A1CB']},
  'Baby movement': {Icon: Baby, light: ['#FFE5F2', '#C2186F'], dark: ['#3E2236', '#F7A1CB']},
  Comfort: {Icon: Armchair, light: ['#E0F2F1', '#1F6F68'], dark: ['#1E3836', '#8FD6CF']},
  Mood: {Icon: Smile, light: ['#FCE7F3', '#A3195B'], dark: ['#3E2236', '#F7A1CB']},
};
const FALLBACK = {Icon: Lightbulb, light: ['#FFF1D6', '#A3540A'], dark: ['#3F3020', '#F5C07A']};

const DailyTipCard = ({tip}) => {
  const {colors, isDark} = useAppTheme();
  const style = CATEGORY_STYLES[tip.category] || FALLBACK;
  const [tile, ink] = isDark ? style.dark : style.light;
  const {Icon} = style;

  return (
    <View
      style={[
        styles.card,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={styles.header}>
        <View style={[styles.iconCircle, {backgroundColor: tile}]}>
          <Icon size={20} color={ink} strokeWidth={2} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, {color: ink}]}>{tip.category}</Text>
        </View>
      </View>

      <Text style={[styles.text, {color: colors.ink}]}>{tip.text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {flex: 1},
  // Category name: bigger and heavier than the tip, so the two stand apart.
  title: {fontSize: 17, fontWeight: '800', letterSpacing: 0.2},
  text: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 21,
    marginTop: 12,
  },
});

export default DailyTipCard;
