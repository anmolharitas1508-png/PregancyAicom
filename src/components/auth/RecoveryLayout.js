// Shared frame for the password recovery screens (Forgot Password, OTP,
// New Password): back button, glowing icon, title, subtitle and a card.
import React, {useEffect, useRef} from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ChevronLeft} from 'lucide-react-native';
import {AuthCard} from './AuthUI';
import {useAppTheme} from '../../state/ThemeContext';

// "+919876543210" → "+91 ••••••3210"
export const maskPhoneNumber = phoneNumber => {
  const value = String(phoneNumber || '');
  const match = /^(\+\d{1,3})(\d+)$/.exec(value);
  if (!match || match[2].length < 4) {
    return value;
  }
  const local = match[2];
  return `${match[1]} ${'•'.repeat(local.length - 4)}${local.slice(-4)}`;
};

const RecoveryLayout = ({
  icon: Icon,
  title,
  subtitle,
  onBack,
  backLabel = 'Go back',
  children,
  footer,
  // Changes when the content switches (e.g. form → success) to replay the
  // fade-in.
  contentKey,
}) => {
  const {colors, isDark} = useAppTheme();
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    appear.setValue(0);
    Animated.timing(appear, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [appear, contentKey]);

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: colors.background}]}>
      <StatusBar
        backgroundColor={colors.background}
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      {onBack ? (
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            hitSlop={8}
            onPress={onBack}
            style={({pressed}) => [
              styles.backButton,
              {backgroundColor: colors.surface, borderColor: colors.border},
              pressed && styles.pressed,
            ]}>
            <ChevronLeft color={colors.ink} size={22} />
          </Pressable>
        </View>
      ) : null}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Animated.View
            style={[
              styles.inner,
              {
                opacity: appear,
                transform: [
                  {
                    translateY: appear.interpolate({
                      inputRange: [0, 1],
                      outputRange: [14, 0],
                    }),
                  },
                ],
              },
            ]}>
            <View style={styles.hero}>
              <View style={[styles.halo, {backgroundColor: colors.palePink}]}>
                <View
                  style={[
                    styles.iconRing,
                    {borderColor: colors.pink, backgroundColor: colors.surface},
                  ]}>
                  <Icon color={colors.pink} size={30} strokeWidth={1.8} />
                </View>
              </View>
              <Text style={[styles.title, {color: colors.ink}]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.subtitle, {color: colors.muted}]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <AuthCard>{children}</AuthCard>
            {footer}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  container: {flex: 1},
  topBar: {paddingHorizontal: 20, paddingTop: 8},
  backButton: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  pressed: {opacity: 0.8},
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 32,
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  inner: {
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: 440,
    width: '100%',
  },
  hero: {alignItems: 'center', marginBottom: 22},
  halo: {
    alignItems: 'center',
    borderRadius: 50,
    height: 100,
    justifyContent: 'center',
    marginBottom: 18,
    width: 100,
  },
  iconRing: {
    alignItems: 'center',
    borderRadius: 36,
    borderWidth: 2,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  title: {fontSize: 26, fontWeight: '800', textAlign: 'center'},
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    paddingHorizontal: 6,
    textAlign: 'center',
  },
});

export default RecoveryLayout;
