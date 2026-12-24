import React, {useEffect, useMemo, useRef} from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {ChevronLeft} from 'lucide-react-native';
import {useHealthStyles} from './healthStyles';
import {useKeyboardOverlap} from './HealthBottomSheet';
import {KeyboardScrollContext} from './keyboardScrollContext';
import {useAppTheme} from '../../state/ThemeContext';

const END_REACHED_THRESHOLD = 240;
// Space left between the field being typed in and the top of the keyboard.
const KEYBOARD_GAP = 24;
// Wait for the keyboard and layout to settle before measuring the field.
const REVEAL_DELAY = 80;

// `headerRight` (optional) renders an action, e.g. an "Add" button, at the
// top-right of the header row, aligned with the back button.
// `onEndReached` (optional) is called when the user scrolls near the end,
// e.g. to load the next page of a list.
const HealthTrackerLayout = ({
  navigation,
  title,
  subtitle,
  headerRight,
  centeredHeader = false,
  onEndReached,
  refreshControl,
  children,
}) => {
  const styles = useHealthStyles();
  const {colors: theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  // The app draws edge to edge, so Android does not resize the screen for the
  // keyboard. Pad the bottom by the keyboard's height instead, so a field near
  // the end of the page (e.g. "Add your own item") can scroll above it.
  const keyboardOverlap = useKeyboardOverlap(insets.bottom);
  const scrollRef = useRef(null);
  const scrollY = useRef(0);
  const overlapRef = useRef(keyboardOverlap);
  overlapRef.current = keyboardOverlap;
  const revealTimer = useRef(null);

  // Scroll the focused field up so it sits just above the keyboard.
  const keyboardScroll = useMemo(() => {
    const reveal = () => {
      const overlap = overlapRef.current;
      const input = TextInput.State.currentlyFocusedInput?.();
      if (!overlap || !input || !scrollRef.current) {
        return;
      }
      input.measureInWindow((_x, y, _width, height) => {
        const keyboardTop = Dimensions.get('screen').height - overlap;
        const hidden = y + height + KEYBOARD_GAP - keyboardTop;
        if (hidden > 0) {
          scrollRef.current?.scrollTo({
            y: scrollY.current + hidden,
            animated: true,
          });
        }
      });
    };
    return {
      reveal,
      revealFocused: () => {
        clearTimeout(revealTimer.current);
        revealTimer.current = setTimeout(reveal, REVEAL_DELAY);
      },
    };
  }, []);

  // When the keyboard opens, bring the focused field above it.
  useEffect(() => {
    if (keyboardOverlap) {
      keyboardScroll.revealFocused();
    }
  }, [keyboardOverlap, keyboardScroll]);

  useEffect(() => () => clearTimeout(revealTimer.current), []);

  const handleScroll = ({
    nativeEvent: {layoutMeasurement, contentOffset, contentSize},
  }) => {
    scrollY.current = contentOffset.y;
    if (
      onEndReached &&
      layoutMeasurement.height + contentOffset.y >=
        contentSize.height - END_REACHED_THRESHOLD
    ) {
      onEndReached();
    }
  };

  return (
  <KeyboardScrollContext.Provider value={keyboardScroll}>
  <SafeAreaView style={styles.screen}>
    <ScrollView
      ref={scrollRef}
      onScroll={handleScroll}
      refreshControl={refreshControl}
      scrollEventThrottle={onEndReached ? 200 : 16}
      contentContainerStyle={[
        styles.content,
        keyboardOverlap ? {paddingBottom: keyboardOverlap} : null,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View
        style={[
          styles.headerRow,
          centeredHeader && localStyles.centeredHeaderRow,
        ]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <ChevronLeft size={22} color={theme.ink} />
        </TouchableOpacity>
        {centeredHeader ? (
          <View style={localStyles.centeredHeaderTitle}>
            <Text
              numberOfLines={1}
              style={[styles.title, localStyles.centeredTitleText]}>
              {title}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.subtitle, localStyles.centeredSubtitleText]}>
              {subtitle}
            </Text>
          </View>
        ) : null}
        {headerRight}
      </View>
      {!centeredHeader ? (
        <>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </>
      ) : null}
      {children}
    </ScrollView>
  </SafeAreaView>
  </KeyboardScrollContext.Provider>
  );
};

const localStyles = StyleSheet.create({
  centeredHeaderRow: {
    minHeight: 48,
    position: 'relative',
    marginBottom: 16,
  },
  centeredHeaderTitle: {
    position: 'absolute',
    left: 52,
    right: 52,
    alignItems: 'center',
  },
  centeredTitleText: {
    fontSize: 18,
    lineHeight: 22,
    textAlign: 'center',
  },
  centeredSubtitleText: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
    marginBottom: 0,
    textAlign: 'center',
  },
});

export default HealthTrackerLayout;
