// Shows an AlertCard over the current screen, e.g. after a red symptom is
// ticked in the symptom logger.
import React from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import {useAppTheme} from '../../state/ThemeContext';
import AlertCard from './AlertCard';

const SafetyAlertModal = ({
  alert,
  language = 'en',
  onAction,
  onClose,
  onAddContacts,
}) => {
  const {colors, isDark} = useAppTheme();
  return (
  <Modal
    animationType="fade"
    transparent
    visible={Boolean(alert)}
    onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <BlurView
        style={StyleSheet.absoluteFill}
        blurType={isDark ? 'dark' : 'light'}
        blurAmount={18}
      />
      <View style={[styles.sheet, {backgroundColor: colors.surface}]}>
        <ScrollView bounces={false}>
          {alert ? (
            <AlertCard
              result={alert.result}
              language={language}
              vibrateOnShow
              onAction={onAction}
              onAddContacts={onAddContacts}
            />
          ) : null}
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onClose}
          style={styles.close}>
          <Text style={[styles.closeText, {color: colors.muted}]}>Close</Text>
        </Pressable>
      </View>
    </View>
  </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
  },
  close: {alignSelf: 'center', padding: 8},
  closeText: {color: '#817783', fontWeight: '700'},
});

export default SafetyAlertModal;
