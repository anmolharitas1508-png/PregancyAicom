import React from 'react';
import { Image, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { styles } from './babyStyles';

const stageShape = {
  First: {
    head: { cx: 113, cy: 68, r: 12 },
    body: 'M113 81 C128 82 133 94 125 104 C119 111 108 105 110 96',
    limbs:
      'M119 88 C127 88 132 92 135 97 M114 98 C106 99 104 104 107 109 M120 104 C126 107 127 111 124 114',
  },
  Second: {
    head: { cx: 119, cy: 60, r: 17 },
    body: 'M119 78 C140 77 149 93 141 109 C134 124 116 122 109 111 C104 102 110 91 119 87',
    limbs:
      'M128 85 C139 84 146 89 148 96 M113 95 C104 92 98 97 100 104 M128 109 C137 114 137 121 132 125 M114 111 C108 118 109 124 115 127',
  },
  Third: {
    head: { cx: 123, cy: 56, r: 20 },
    body: 'M123 79 C147 77 159 96 150 116 C142 135 119 136 108 121 C100 109 107 94 119 88',
    limbs:
      'M135 86 C149 84 157 91 159 101 M112 98 C101 94 94 100 97 109 M137 117 C148 122 149 131 142 136 M116 120 C107 129 110 137 119 141',
  },
};

const BabyIllustration = ({ trimester }) => {
  const shape = stageShape[trimester] || stageShape.Third;

  return (
    <View
      accessibilityLabel={`${trimester} trimester baby development illustration`}
      accessibilityRole="image"
      style={styles.illustrationCard}
    >
      <Image
        source={require('../../assets/images/pregnancy-mother-onboarding.png')}
        resizeMode="contain"
        style={styles.illustrationBackdrop}
      />
      <Svg height="184" width="184" viewBox="0 0 220 180">
        <Circle cx="110" cy="90" r="77" fill={colors.palePink} />
        <Ellipse
          cx="111"
          cy="93"
          rx="49"
          ry="60"
          fill={colors.surface}
          opacity="0.9"
        />
        <Path
          d={shape.body}
          fill="none"
          stroke={colors.pink}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <Path
          d={shape.limbs}
          fill="none"
          stroke={colors.pink}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <Circle
          cx={shape.head.cx}
          cy={shape.head.cy}
          r={shape.head.r}
          fill="#F5B3C7"
        />
      </Svg>
      <View style={styles.illustrationCaption}>
        <Text style={styles.illustrationCaptionText}>
          {trimester.toUpperCase()} TRIMESTER
        </Text>
      </View>
    </View>
  );
};

export default BabyIllustration;
