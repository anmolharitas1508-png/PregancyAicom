import React from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ChevronLeft} from 'lucide-react-native';
import {colors} from '../../theme/colors';
import {healthStyles as styles} from './healthStyles';

// `headerRight` (optional) renders an action, e.g. an "Add" button, at the
// top-right of the header row, aligned with the back button.
const HealthTrackerLayout = ({
  navigation,
  title,
  subtitle,
  headerRight,
  children,
}) => (
  <SafeAreaView style={styles.screen}>
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <ChevronLeft size={22} color={colors.ink} />
        </TouchableOpacity>
        {headerRight}
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {children}
    </ScrollView>
  </SafeAreaView>
);

export default HealthTrackerLayout;
