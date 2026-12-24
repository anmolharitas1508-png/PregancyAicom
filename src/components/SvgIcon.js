import React from 'react';
import {SvgXml} from 'react-native-svg';
import {useAppTheme} from '../state/ThemeContext';
import {themeIconXml} from '../assets/icons/featureIcons';

const SvgIcon = ({xml, size = 28, onDark = false, testID, accessibilityLabel}) => {
  const {colors} = useAppTheme();
  return (
    <SvgXml
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      xml={themeIconXml(xml, {onDark, ink: colors.ink})}
      width={size}
      height={size}
    />
  );
};

export default SvgIcon;
