import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import AppIcon from '../AppIcon';
import SvgIcon from '../SvgIcon';
import {useAppTheme} from '../../state/ThemeContext';
import {useHealthStyles} from '../health/healthStyles';

// `svgIcon` (an SVG string) is drawn in place of the `icon` name when given.
const MedicalQuickAction = ({title, subtitle, icon, svgIcon, onPress}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={[styles.entry, {width: '48.5%'}]}>
      <View
        style={{
          width: 38,
          height: 38,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 13,
          backgroundColor: colors.iconTile,
          marginBottom: 8,
        }}>
        {svgIcon ? (
          <SvgIcon xml={svgIcon} size={28} />
        ) : (
          <AppIcon name={icon} size={19} color={colors.iconTileInk} />
        )}
      </View>
      <Text style={styles.entryTitle}>{title}</Text>
      <Text style={styles.entryDetails}>{subtitle}</Text>
    </TouchableOpacity>
  );
};

export default MedicalQuickAction;
