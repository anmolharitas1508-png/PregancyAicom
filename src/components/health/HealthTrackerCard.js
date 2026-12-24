import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import AppIcon from '../AppIcon';
import {useHealthStyles} from './healthStyles';
import {useAppTheme} from '../../state/ThemeContext';
import SvgIcon from '../SvgIcon';

// `svgIcon` (an SVG string) is drawn in place of the `icon` name when given.
const HealthTrackerCard = ({
  title,
  value,
  updatedAt,
  icon,
  svgIcon,
  onPress,
  status,
}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  return (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${value}. ${updatedAt}`}
    onPress={onPress}
    style={[
      styles.entry,
      {
        width: '48.5%',
      },
    ]}>
    <View
      style={{
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        backgroundColor: colors.iconTile,
        marginBottom: 9,
      }}>
      {svgIcon ? (
        <SvgIcon testID="tracker-svg-icon" xml={svgIcon} size={28} />
      ) : (
        <AppIcon name={icon} size={19} color={colors.iconTileInk} />
      )}
    </View>
    <Text style={styles.entryTitle}>{title}</Text>
    <Text style={styles.entryDetails} numberOfLines={2}>
      {value}
    </Text>
    <Text style={styles.entryDetails} numberOfLines={1}>
      {updatedAt}
    </Text>
    {status ? <Text style={styles.entryWarning}>{status}</Text> : null}
    <Text style={[styles.entryActionText, {marginTop: 8}]}>Open tracker →</Text>
  </TouchableOpacity>
  );
};

export default HealthTrackerCard;
