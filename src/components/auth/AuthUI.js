// Reusable pieces of the Login / Register screen: AuthCard, TabSwitcher,
// InputField, PrimaryButton, GoogleButton, OrDivider, Checkbox, FormError.
import React, {forwardRef, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Check, Eye, EyeOff} from 'lucide-react-native';
import Svg, {Defs, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import {colors} from '../../theme/colors';
import {useAppTheme} from '../../state/ThemeContext';

const makeAuthColors = palette => ({
  background: palette.background,
  card: palette.surface,
  cardBorder: palette.border,
  border: palette.border,
  pink: palette.pink,
  pinkGlow: palette.palePink,
  primary: palette.pink,
  onPrimary: palette.surface,
  text: palette.ink,
  muted: palette.muted,
  placeholder: palette.muted,
  subtle: palette.muted,
  error: palette.error,
  tabBackground: palette.lavender,
  tabActive: palette.surface,
  tabActiveText: palette.ink,
  pressed: palette.lavender,
});

export const authColors = makeAuthColors(colors);
const c = authColors;

// Same shapes as the app's other cards, inputs and buttons.
const radius = {card: 20, input: 12, button: 14};

export const AuthCard = ({children, style}) => {
  const {colors: palette} = useAppTheme();
  const authPalette = makeAuthColors(palette);
  return (
    <View
      style={[
        styles.card,
        {backgroundColor: authPalette.card, borderColor: authPalette.cardBorder},
        style,
      ]}>
      {children}
    </View>
  );
};

// Pill segmented control with a sliding white indicator (250ms ease).
export const TabSwitcher = ({tabs, value, onChange}) => {
  const {colors: palette} = useAppTheme();
  const authPalette = makeAuthColors(palette);
  const [width, setWidth] = useState(0);
  const index = Math.max(
    tabs.findIndex(tab => tab.value === value),
    0,
  );
  const position = useRef(new Animated.Value(index)).current;
  const tabWidth = width > 0 ? (width - 8) / tabs.length : 0;

  useEffect(() => {
    Animated.timing(position, {
      toValue: index,
      duration: 250,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [index, position]);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[
        styles.tabs,
        {backgroundColor: authPalette.tabBackground},
      ]}>
      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tabIndicator,
            {
              backgroundColor: authPalette.tabActive,
              shadowColor: authPalette.text,
              width: tabWidth,
              transform: [
                {
                  translateX: position.interpolate({
                    inputRange: [0, Math.max(tabs.length - 1, 1)],
                    outputRange: [0, tabWidth * Math.max(tabs.length - 1, 1)],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {tabs.map(tab => {
        const selected = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => onChange(tab.value)}
            style={styles.tab}>
            <Text
              style={[
                styles.tabText,
                {color: authPalette.subtle},
                selected && [
                  styles.tabTextActive,
                  {color: authPalette.tabActiveText},
                ],
              ]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

// Pill input with a left icon, pink focus ring, optional show/hide toggle
// (`passwordToggle`) and an inline error below.
export const InputField = forwardRef(
  (
    {icon: Icon, label, error, passwordToggle, style, onFocus, onBlur, ...inputProps},
    ref,
  ) => {
    const {colors: palette, isDark} = useAppTheme();
    const authPalette = makeAuthColors(palette);
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);
    return (
      <View style={style}>
        <View
          style={[
            styles.ring,
            focused && [
              styles.ringFocused,
              {backgroundColor: authPalette.pinkGlow},
            ],
          ]}>
          <View
            style={[
              styles.field,
              {
                backgroundColor: authPalette.card,
                borderColor: authPalette.border,
              },
              error && [
                styles.fieldError,
                {borderColor: authPalette.error},
              ],
              focused && [
                styles.fieldFocused,
                {borderColor: authPalette.pink},
              ],
            ]}>
            {Icon ? (
              <Icon
                size={18}
                color={focused ? authPalette.pink : authPalette.placeholder}
              />
            ) : null}
            <TextInput
              placeholderTextColor={authPalette.placeholder}
              selectionColor={authPalette.pink}
              {...inputProps}
              ref={ref}
              accessibilityLabel={label}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              secureTextEntry={passwordToggle ? hidden : inputProps.secureTextEntry}
              onFocus={event => {
                setFocused(true);
                onFocus?.(event);
              }}
              onBlur={event => {
                setFocused(false);
                onBlur?.(event);
              }}
              style={[styles.input, {color: authPalette.text}]}
            />
            {passwordToggle ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
                hitSlop={10}
                onPress={() => setHidden(current => !current)}>
                {hidden ? (
                  <Eye size={18} color={authPalette.placeholder} />
                ) : (
                  <EyeOff size={18} color={authPalette.placeholder} />
                )}
              </Pressable>
            ) : null}
          </View>
        </View>
        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.fieldErrorText, {color: authPalette.error}]}>
            {error}
          </Text>
        ) : null}
      </View>
    );
  },
);

// `gradient` paints a soft pink gradient (used on the password recovery
// screens); without it the button is the plain theme pink.
export const PrimaryButton = ({
  title,
  loading,
  disabled,
  onPress,
  style,
  gradient = false,
  icon: Icon,
}) => {
  const {colors: palette} = useAppTheme();
  const authPalette = makeAuthColors(palette);
  const inactive = disabled || loading;
  const gradientId = useRef(
    `primaryGradient${Math.random().toString(36).slice(2, 8)}`,
  ).current;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{disabled: inactive, busy: Boolean(loading)}}
      disabled={inactive}
      onPress={onPress}
      style={({pressed}) => [
        styles.primary,
        {backgroundColor: authPalette.primary},
        gradient && styles.primaryGradient,
        pressed && styles.primaryPressed,
        inactive && styles.primaryDisabled,
        style,
      ]}>
      {gradient ? (
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={authPalette.pink} />
              <Stop offset="1" stopColor="#F59AC8" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
        </Svg>
      ) : null}
      {loading ? (
        <ActivityIndicator color={gradient ? '#FFFFFF' : authPalette.onPrimary} />
      ) : (
        <View style={styles.primaryContent}>
          <Text
            style={[
              styles.primaryText,
              {color: gradient ? '#FFFFFF' : authPalette.onPrimary},
            ]}>
            {title}
          </Text>
          {Icon ? (
            <Icon
              size={18}
              color={gradient ? '#FFFFFF' : authPalette.onPrimary}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
};

const GoogleLogo = ({size = 18}) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    <Path
      fill="#FFC107"
      d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
    />
    <Path
      fill="#FF3D00"
      d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
    />
    <Path
      fill="#4CAF50"
      d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0124 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
    />
    <Path
      fill="#1976D2"
      d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 01-4.087 5.571l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
    />
  </Svg>
);

export const GoogleButton = ({loading, disabled, onPress}) => {
  const {colors: palette} = useAppTheme();
  const authPalette = makeAuthColors(palette);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{disabled: disabled || loading, busy: Boolean(loading)}}
      disabled={disabled || loading}
      onPress={onPress}
      style={({pressed}) => [
        styles.google,
        {
          backgroundColor: authPalette.card,
          borderColor: authPalette.border,
        },
        pressed && [
          styles.googlePressed,
          {backgroundColor: authPalette.pressed},
        ],
      ]}>
      {loading ? (
        <ActivityIndicator color={authPalette.pink} size="small" />
      ) : (
        <GoogleLogo />
      )}
      <Text style={[styles.googleText, {color: authPalette.text}]}>
        {loading ? 'Signing in with Google…' : 'Continue with Google'}
      </Text>
    </Pressable>
  );
};

export const OrDivider = () => {
  const {colors: palette} = useAppTheme();
  const authPalette = makeAuthColors(palette);
  return (
    <View style={styles.divider}>
      <View
        style={[
          styles.dividerLine,
          {backgroundColor: authPalette.cardBorder},
        ]}
      />
      <Text style={[styles.dividerText, {color: authPalette.subtle}]}>
        OR CONTINUE WITH
      </Text>
      <View
        style={[
          styles.dividerLine,
          {backgroundColor: authPalette.cardBorder},
        ]}
      />
    </View>
  );
};

export const Checkbox = ({checked, onChange, children, accessibilityLabel}) => {
  const {colors: palette} = useAppTheme();
  const authPalette = makeAuthColors(palette);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked}}
      hitSlop={6}
      onPress={() => onChange(!checked)}
      style={styles.checkboxRow}>
      <View
        style={[
          styles.checkbox,
          {borderColor: authPalette.muted},
          checked && [
            styles.checkboxChecked,
            {
              backgroundColor: authPalette.primary,
              borderColor: authPalette.primary,
            },
          ],
        ]}>
        {checked ? (
          <Check size={14} color={authPalette.onPrimary} strokeWidth={3} />
        ) : null}
      </View>
      <Text style={[styles.checkboxLabel, {color: authPalette.muted}]}>
        {children}
      </Text>
    </Pressable>
  );
};

export const FormError = ({message}) => {
  const {colors: palette} = useAppTheme();
  return message ? (
    <Text
      accessibilityRole="alert"
      style={[styles.formError, {color: palette.error}]}>
      {message}
    </Text>
  ) : null;
};

// "Don't have an account? Sign Up"
export const SwitchPrompt = ({text, action, onPress}) => {
  const {colors: palette} = useAppTheme();
  return (
    <View style={styles.switchRow}>
      <Text style={[styles.switchText, {color: palette.muted}]}>
        {text}{' '}
      </Text>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress}>
        <Text style={[styles.link, {color: palette.pink}]}>{action}</Text>
      </Pressable>
    </View>
  );
};

export const authStyles = StyleSheet.create({
  link: {color: c.pink, fontSize: 13, fontWeight: '600'},
  gap: {marginTop: 14},
});

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 24,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.cardBorder,
    borderRadius: radius.card,
    elevation: 1,
  },
  tabs: {
    flexDirection: 'row',
    height: 52,
    padding: 4,
    borderRadius: radius.button,
    backgroundColor: c.tabBackground,
  },
  tabIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radius.input - 2,
    backgroundColor: c.tabActive,
    shadowColor: c.text,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 2},
    elevation: 2,
  },
  tab: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  tabText: {color: c.subtle, fontSize: 15, fontWeight: '500'},
  tabTextActive: {color: c.tabActiveText, fontWeight: '600'},
  // The ring sits 3px outside the field without shifting the layout.
  ring: {margin: -3, padding: 3, borderRadius: radius.input + 3},
  ringFocused: {backgroundColor: c.pinkGlow},
  field: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  fieldFocused: {borderColor: c.pink},
  fieldError: {borderColor: c.error},
  input: {
    flex: 1,
    height: '100%',
    color: c.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  fieldErrorText: {
    color: c.error,
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  primary: {
    height: 52,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary,
  },
  primaryGradient: {
    overflow: 'hidden',
    shadowColor: '#F02D91',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryPressed: {
    opacity: 0.85,
    transform: [{scale: 0.98}],
  },
  primaryDisabled: {opacity: 0.5},
  primaryText: {color: c.onPrimary, fontSize: 16, fontWeight: '700'},
  google: {
    height: 52,
    borderRadius: radius.button,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googlePressed: {backgroundColor: c.pressed},
  googleText: {color: c.text, fontSize: 15, fontWeight: '500'},
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 20,
  },
  dividerLine: {flex: 1, height: 1, backgroundColor: c.cardBorder},
  dividerText: {
    color: c.subtle,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  checkboxRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: c.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {backgroundColor: c.primary, borderColor: c.primary},
  checkboxLabel: {flex: 1, color: c.muted, fontSize: 13, lineHeight: 18},
  formError: {
    color: c.error,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  switchText: {color: c.muted, fontSize: 14},
  link: {color: c.pink, fontSize: 14, fontWeight: '600'},
});
