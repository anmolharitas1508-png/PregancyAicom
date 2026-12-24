import React from 'react';
import { Baby, Heart, Ruler, Scale, Sparkles } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { weekStyles } from './pregnancyWeekStyles';
import {useAppTheme} from '../../state/ThemeContext';

const Point = ({icon: Icon, text, color, theme}) => (
  <View style={weekStyles.listRow}>
    <Icon color={color || theme.pink} size={17} style={weekStyles.listIcon} />
    <Text style={[weekStyles.listText, {color: theme.ink}]}>{text}</Text>
  </View>
);

const WeekDetailCard = ({details}) => {
  const {colors: theme} = useAppTheme();
  return (
  <>
    <View
      style={[
        weekStyles.sectionCard,
        {backgroundColor: theme.surface, borderColor: theme.border},
      ]}>
      <Text style={[weekStyles.sectionTitle, {color: theme.ink}]}>
        Week {details.week}: {details.title}
      </Text>
      <Text style={[weekStyles.sectionSubtitle, {color: theme.muted}]}>
        {details.size === 'not measurable yet'
          ? 'Size comparison is not available yet'
          : `Around the size of ${details.size}`}
      </Text>
      <View style={weekStyles.metricRow}>
        <View
          style={[
            weekStyles.metric,
            {backgroundColor: theme.background},
          ]}>
          <View style={weekStyles.metricInlineHeading}>
            <Ruler color={theme.pink} size={16} />
            <Text
              style={[
                weekStyles.metricLabel,
                weekStyles.metricHeadingLabel,
                {color: theme.pink},
              ]}
            >
              Length
            </Text>
          </View>
          <Text style={[weekStyles.metricValue, {color: theme.ink}]}>
            {details.length}
          </Text>
        </View>
        <View
          style={[
            weekStyles.metric,
            weekStyles.metricLast,
            {backgroundColor: theme.background},
          ]}>
          <View style={weekStyles.metricInlineHeading}>
            <Scale color={theme.pink} size={16} />
            <Text
              style={[
                weekStyles.metricLabel,
                weekStyles.metricHeadingLabel,
                {color: theme.pink},
              ]}
            >
              Weight
            </Text>
          </View>
          <Text style={[weekStyles.metricValue, {color: theme.ink}]}>
            {details.weight}
          </Text>
        </View>
      </View>
      <Text
        style={[
          weekStyles.disclaimer,
          weekStyles.metricDisclaimer,
          {color: theme.muted},
        ]}>
        These are general estimates. Every pregnancy develops differently.
      </Text>
    </View>

    <View
      style={[
        weekStyles.sectionCard,
        {backgroundColor: theme.surface, borderColor: theme.border},
      ]}>
      <Text style={[weekStyles.sectionTitle, {color: theme.ink}]}>
        Baby development
      </Text>
      {details.development.map(point => (
        <Point key={point} icon={Baby} text={point} theme={theme} />
      ))}
    </View>

    <View
      style={[
        weekStyles.sectionCard,
        {backgroundColor: theme.surface, borderColor: theme.border},
      ]}>
      <Text style={[weekStyles.sectionTitle, {color: theme.ink}]}>
        Tips for mother
      </Text>
      {details.tips.map(point => (
        <Point
          key={point}
          icon={Heart}
          text={point}
          color={theme.green}
          theme={theme}
        />
      ))}
      <Point
        icon={Sparkles}
        text="For urgent or severe symptoms, seek local medical care."
        color={theme.pink}
        theme={theme}
      />
    </View>
  </>
  );
};

export default WeekDetailCard;
