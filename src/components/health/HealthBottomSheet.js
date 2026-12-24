import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {X} from 'lucide-react-native';
import {colors} from '../../theme/colors';
import {useAppTheme} from '../../state/ThemeContext';

const OPEN_DURATION = 280;
const CLOSE_DURATION = 220;
const IS_IOS = Platform.OS === 'ios';

// How far the keyboard covers the bottom of this full-screen modal. The app
// draws edge to edge, so Android does not resize the modal for the keyboard
// (adjustResize has no effect here) and its keyboard height leaves out the
// navigation bar, which the modal also draws under.
export const useKeyboardOverlap = bottomInset => {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    const animate = event => {
      if (IS_IOS) {
        LayoutAnimation.configureNext({
          duration: event?.duration || 250,
          update: {type: LayoutAnimation.Types.keyboard},
        });
      }
    };
    const show = Keyboard.addListener(
      IS_IOS ? 'keyboardWillShow' : 'keyboardDidShow',
      event => {
        animate(event);
        const keyboard = event?.endCoordinates?.height || 0;
        setOverlap(IS_IOS ? keyboard : keyboard + bottomInset);
      },
    );
    const hide = Keyboard.addListener(
      IS_IOS ? 'keyboardWillHide' : 'keyboardDidHide',
      event => {
        animate(event);
        setOverlap(0);
      },
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [bottomInset]);
  return overlap;
};

// Animated bottom sheet: the backdrop fades in while the sheet slides up, and
// both animate out before the modal unmounts. Tapping the backdrop, the X
// button or the Android back button calls `onClose`.
const HealthBottomSheet = ({visible, title, subtitle, onClose, children}) => {
  const {colors: theme} = useAppTheme();
  const {height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const backdrop = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(height)).current;
  const keyboardOverlap = useKeyboardOverlap(insets.bottom);
  const scrollRef = useRef(null);
  const contentRef = useRef(null);

  // Keep the field being typed in visible above the keyboard.
  useEffect(() => {
    if (!keyboardOverlap) {
      return undefined;
    }
    const timer = setTimeout(() => {
      const input = TextInput.State.currentlyFocusedInput?.();
      if (!input || !contentRef.current || !scrollRef.current) {
        return;
      }
      try {
        input.measureLayout(contentRef.current, (_x, y, _w, inputHeight) => {
          scrollRef.current?.scrollTo({
            y: Math.max(0, y + inputHeight - 160),
            animated: true,
          });
        });
      } catch {
        scrollRef.current?.scrollToEnd({animated: true});
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [keyboardOverlap]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.setValue(height);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: OPEN_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: OPEN_DURATION,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }
    Animated.parallel([
      Animated.timing(backdrop, {
        toValue: 0,
        duration: CLOSE_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: height,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({finished}) => {
      if (finished) {
        setMounted(false);
      }
    });
  }, [backdrop, height, translateY, visible]);

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, {opacity: backdrop}]}>
          <Pressable
            accessibilityLabel="Close"
            accessibilityRole="button"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: keyboardOverlap
                ? height - keyboardOverlap - insets.top - 24
                : height * 0.9,
              marginBottom: keyboardOverlap,
              paddingBottom: keyboardOverlap ? 12 : Math.max(insets.bottom, 16),
              transform: [{translateY}],
              backgroundColor: theme.surface,
            },
          ]}>
          <View style={[styles.handle, {backgroundColor: theme.border}]} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, {color: theme.ink}]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.subtitle, {color: theme.muted}]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              accessibilityLabel="Close"
              accessibilityRole="button"
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              onPress={onClose}
              style={[styles.closeButton, {backgroundColor: theme.palePink}]}>
              <X color={theme.pink} size={20} />
            </TouchableOpacity>
          </View>
          <ScrollView
            ref={scrollRef}
            bounces={false}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View ref={contentRef} collapsable={false}>
              {children}
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(23, 19, 26, 0.45)',
  },
  sheet: {
    alignSelf: 'center',
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    elevation: 16,
    maxWidth: 560,
    paddingHorizontal: 18,
    paddingTop: 10,
    shadowColor: '#4C2936',
    shadowOffset: {width: 0, height: -6},
    shadowOpacity: 0.15,
    shadowRadius: 16,
    width: '100%',
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: colors.border,
    borderRadius: 3,
    height: 5,
    marginBottom: 12,
    width: 44,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    marginBottom: 14,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: colors.palePink,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
});

export default HealthBottomSheet;
