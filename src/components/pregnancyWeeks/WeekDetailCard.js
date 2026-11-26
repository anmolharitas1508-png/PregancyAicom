import React from 'react';
import { Baby, Heart, Ruler, Scale, Sparkles } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { weekStyles } from './pregnancyWeekStyles';

const Point = ({ icon: Icon, text, color = colors.pink }) => (
  <View style={weekStyles.listRow}>
    <Icon color={color} size={17} style={weekStyles.listIcon} />
    <Text style={weekStyles.listText}>{text}</Text>
  </View>
);

const WeekDetailCard = ({ details }) => (
  <>
    <View style={weekStyles.sectionCard}>
      <Text style={weekStyles.sectionTitle}>
        Week {details.week}: {details.title}
      </Text>
      <Text style={weekStyles.sectionSubtitle}>
        {details.size === 'not measurable yet'
          ? 'Size comparison is not available yet'
          : `Around the size of ${details.size}`}
      </Text>
      <View style={weekStyles.metricRow}>
        <View style={weekStyles.metric}>
          <View style={weekStyles.metricInlineHeading}>
            <Ruler color={colors.pink} size={16} />
            <Text
              style={[weekStyles.metricLabel, weekStyles.metricHeadingLabel]}
            >
              Length
            </Text>
          </View>
          <Text style={weekStyles.metricValue}>{details.length}</Text>
        </View>
        <View style={[weekStyles.metric, weekStyles.metricLast]}>
          <View style={weekStyles.metricInlineHeading}>
            <Scale color={colors.pink} size={16} />
            <Text
              style={[weekStyles.metricLabel, weekStyles.metricHeadingLabel]}
            >
              Weight
            </Text>
          </View>
          <Text style={weekStyles.metricValue}>{details.weight}</Text>
        </View>
      </View>
      <Text style={[weekStyles.disclaimer, weekStyles.metricDisclaimer]}>
        These are general estimates. Every pregnancy develops differently.
      </Text>
    </View>

    <View style={weekStyles.sectionCard}>
      <Text style={weekStyles.sectionTitle}>Baby development</Text>
      {details.development.map(point => (
        <Point key={point} icon={Baby} text={point} />
      ))}
    </View>

    <View style={weekStyles.sectionCard}>
      <Text style={weekStyles.sectionTitle}>Tips for mother</Text>
      {details.tips.map(point => (
        <Point key={point} icon={Heart} text={point} color={colors.green} />
      ))}
      <Point
        icon={Sparkles}
        text="For urgent or severe symptoms, seek local medical care."
        color={colors.pink}
      />
    </View>
  </>
);

export default WeekDetailCard;
