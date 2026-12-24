// Shared centred popup: a rounded card in the middle of the screen with a round
// icon badge floating over its top edge. Used by the pregnancy-date choice,
// the profile photo picker and the SOS popup so they all look the same.
import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import {ChevronRight} from 'lucide-react-native';
import {useAppTheme} from '../state/ThemeContext';

const BADGE_SIZE = 76;
const RING = 6;

export const CenteredDialog = ({
  visible,
  onClose,
  BadgeIcon,
  badgeColor,
  title,
  titleColor,
  subtitle,
  closeLabel = 'Not now',
  children,
}) => {
  const {colors, isDark} = useAppTheme();
  const cardColor = isDark ? colors.background : '#FFF5FA';

  return (
    <Modal
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType={isDark ? 'dark' : 'light'}
          blurAmount={18}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.scrim]}
        />
        <View
          accessibilityViewIsModal
          style={[styles.card, {backgroundColor: cardColor}]}>
          <View
            style={[
              styles.badgeRing,
              {backgroundColor: cardColor, borderColor: cardColor},
            ]}>
            <View
              style={[
                styles.badge,
                {backgroundColor: badgeColor || colors.pink},
              ]}>
              {BadgeIcon ? (
                <BadgeIcon size={34} color="#FFFFFF" strokeWidth={2} />
              ) : null}
            </View>
          </View>

          <Text style={[styles.title, {color: titleColor || colors.ink}]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, {color: colors.muted}]}>
              {subtitle}
            </Text>
          ) : null}

          {children}

          {closeLabel ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              onPress={onClose}
              style={styles.closeButton}>
              <Text style={[styles.closeText, {color: colors.muted}]}>
                {closeLabel}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

// One tappable row: round tinted icon, title + subtitle, round arrow.
export const DialogOption = ({
  Icon,
  title,
  subtitle,
  accent,
  tint,
  onPress,
  accessibilityLabel,
  showArrow = true,
}) => {
  const {colors} = useAppTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      activeOpacity={0.75}
      onPress={onPress}
      style={[styles.option, {backgroundColor: colors.surface, borderColor: tint}]}>
      <View style={[styles.optionIcon, {backgroundColor: tint}]}>
        <Icon size={24} color={accent} />
      </View>
      <View style={styles.optionText}>
        <Text style={[styles.optionTitle, {color: colors.ink}]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.optionSubtitle, {color: colors.muted}]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {showArrow ? (
        <View style={[styles.arrow, {backgroundColor: accent}]}>
          <ChevronRight size={18} color="#FFFFFF" strokeWidth={2.5} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

// Accent colours shared by the popups.
export const DIALOG_ACCENTS = {
  purple: {accent: '#8B5CF6', tint: 'rgba(139,92,246,0.14)'},
  pink: {accent: '#EC4899', tint: 'rgba(236,72,153,0.14)'},
  red: {accent: '#DC2626', tint: 'rgba(220,38,38,0.12)'},
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  scrim: {
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 32,
    paddingHorizontal: 20,
    // Room for the half of the badge that sits inside the card.
    paddingTop: BADGE_SIZE / 2 + 16,
    paddingBottom: 8,
    marginTop: BADGE_SIZE / 2,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 28,
    shadowOffset: {width: 0, height: 10},
    elevation: 14,
  },
  badgeRing: {
    position: 'absolute',
    top: -(BADGE_SIZE / 2 + RING),
    alignSelf: 'center',
    width: BADGE_SIZE + RING * 2,
    height: BADGE_SIZE + RING * 2,
    borderRadius: (BADGE_SIZE + RING * 2) / 2,
    borderWidth: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {fontSize: 20, fontWeight: '800', textAlign: 'center'},
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    paddingHorizontal: 8,
    textAlign: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 24,
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 12,
    marginTop: 12,
    minHeight: 72,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  optionText: {flex: 1},
  optionTitle: {fontSize: 15, fontWeight: '700'},
  optionSubtitle: {fontSize: 12, lineHeight: 17, marginTop: 3},
  arrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  closeButton: {
    alignSelf: 'center',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: 6,
    paddingHorizontal: 24,
  },
  closeText: {fontSize: 14, fontWeight: '600'},
});

export default CenteredDialog;
