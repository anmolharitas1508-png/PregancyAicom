import React, {useState} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import notifee from '@notifee/react-native';
import {
  BellOff,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
} from 'lucide-react-native';
import HealthBottomSheet from '../components/health/HealthBottomSheet';
import {useNotifications} from '../notifications/NotificationProvider';
import {
  MAX_WATER_TIMES,
  NOTIFICATION_GROUPS,
  WATER_TIME_OPTIONS,
} from '../notifications/notificationPreferences';
import {PERMISSION} from '../notifications/notificationScheduler';
import {useAppTheme} from '../state/ThemeContext';

// Every half hour from 6:00 AM to 10:30 PM.
export const TIME_CHOICES = Array.from({length: 34}, (_, index) => {
  const minutes = 6 * 60 + index * 30;
  const hours24 = Math.floor(minutes / 60);
  const hours12 = hours24 % 12 || 12;
  return `${`${hours12}`.padStart(2, '0')}:${minutes % 60 ? '30' : '00'} ${
    hours24 < 12 ? 'AM' : 'PM'
  }`;
});

const PERMISSION_TEXT = {
  [PERMISSION.granted]: {
    title: 'Notifications allowed',
    body: 'Your phone will show the notifications you turn on below.',
  },
  [PERMISSION.denied]: {
    title: 'Notifications are blocked',
    body: 'Turn on notifications for this app in your phone settings.',
  },
  [PERMISSION.notDetermined]: {
    title: 'Allow notifications',
    body: 'Let the app send your weekly updates and reminders.',
  },
};

const NotificationSettingsScreen = ({navigation}) => {
  const {colors} = useAppTheme();
  const {preferences, updatePreferences, permission, requestPermission} =
    useNotifications();
  // {title, value, onSelect} while the time sheet is open.
  const [timeSheet, setTimeSheet] = useState(null);

  const setCategory = (key, value) =>
    updatePreferences(current => ({
      ...current,
      categories: {...current.categories, [key]: value},
    }));

  const setTime = (key, value) =>
    updatePreferences(current => ({
      ...current,
      times: {...current.times, [key]: value},
    }));

  const toggleCategory = (key, value) => {
    if (key === 'kickCount' && value) {
      Alert.alert(
        'Kick count reminders',
        'Turn this on only if your doctor or midwife has advised you to count kicks daily. If you notice reduced movements, contact your maternity unit straight away.',
        [
          {text: 'Not now', style: 'cancel'},
          {
            text: 'Yes, it was advised',
            onPress: () =>
              updatePreferences(current => ({
                ...current,
                kickCountAdvised: true,
                categories: {...current.categories, kickCount: true},
              })),
          },
        ],
      );
      return;
    }
    setCategory(key, value);
  };

  const toggleWaterTime = time => {
    if (
      !preferences.waterTimes.includes(time) &&
      preferences.waterTimes.length >= MAX_WATER_TIMES
    ) {
      Alert.alert(
        'Up to four a day',
        'Choose at most four water reminders a day.',
      );
      return;
    }
    updatePreferences(current => {
      const selected = current.waterTimes.includes(time);
      const waterTimes = selected
        ? current.waterTimes.filter(item => item !== time)
        : [...current.waterTimes, time].sort(
            (a, b) => WATER_TIME_OPTIONS.indexOf(a) - WATER_TIME_OPTIONS.indexOf(b),
          );
      return {
        ...current,
        waterTimes,
        categories: {...current.categories, water: waterTimes.length > 0},
      };
    });
  };

  const allow = async () => {
    try {
      if (permission === PERMISSION.denied) {
        await notifee.openNotificationSettings();
        return;
      }
      const status = await requestPermission();
      if (status !== PERMISSION.granted) {
        await notifee.openNotificationSettings();
      }
    } catch {
      Alert.alert(
        'Could not open settings',
        'Open your phone settings and allow notifications for this app.',
      );
    }
  };

  const goBack = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate('Notifications');
    }
  };

  const enabled = preferences.enabled;
  const permissionText = PERMISSION_TEXT[permission];
  const granted = permission === PERMISSION.granted;
  const switchColors = {
    trackColor: {false: colors.border, true: colors.pink},
    thumbColor: '#FFFFFF',
    ios_backgroundColor: colors.border,
  };

  const timeRow = (label, value, onSelect) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      disabled={!enabled}
      onPress={() => setTimeSheet({title: label, value, onSelect})}
      style={[styles.timeRow, {backgroundColor: colors.background}]}>
      <Clock size={16} color={colors.pink} />
      <Text style={[styles.timeLabel, {color: colors.ink}]}>{label}</Text>
      <Text style={[styles.timeValue, {color: colors.pink}]}>{value}</Text>
      <ChevronRight size={16} color={colors.muted} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      style={[styles.screen, {backgroundColor: colors.background}]}
      edges={['top', 'left', 'right']}>
      <View style={[styles.header, {borderBottomColor: colors.border}]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          style={styles.iconButton}>
          <ChevronLeft size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, {color: colors.ink}]}>
          Notification settings
        </Text>
        <View style={styles.iconButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {permissionText ? (
          <View
            testID="permission-card"
            style={[
              styles.card,
              styles.permissionCard,
              {
                backgroundColor: granted ? colors.surface : colors.palePink,
                borderColor: colors.border,
              },
            ]}>
            <View style={[styles.iconTile, {backgroundColor: colors.iconTile}]}>
              {granted ? (
                <BellRing size={20} color={colors.iconTileInk} />
              ) : (
                <BellOff size={20} color={colors.iconTileInk} />
              )}
            </View>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, {color: colors.ink}]}>
                {permissionText.title}
              </Text>
              <Text style={[styles.rowBody, {color: colors.muted}]}>
                {permissionText.body}
              </Text>
            </View>
            {!granted ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={allow}
                style={[styles.pillButton, {backgroundColor: colors.pink}]}>
                <Text style={styles.pillButtonText}>
                  {permission === PERMISSION.denied ? 'Open settings' : 'Allow'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <View
          style={[
            styles.card,
            {backgroundColor: colors.surface, borderColor: colors.border},
          ]}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, {color: colors.ink}]}>
                All notifications
              </Text>
              <Text style={[styles.rowBody, {color: colors.muted}]}>
                Turn every notification from this app on or off.
              </Text>
            </View>
            <Switch
              accessibilityLabel="All notifications"
              value={enabled}
              onValueChange={value =>
                updatePreferences(current => ({...current, enabled: value}))
              }
              {...switchColors}
            />
          </View>
          {timeRow('Update time', preferences.times.updates, value =>
            setTime('updates', value),
          )}
          <Text style={[styles.hint, {color: colors.muted}]}>
            Weekly updates, milestones, countdown and your weekly summary
            arrive at this time.
          </Text>
        </View>

        {NOTIFICATION_GROUPS.map(group => (
          <View key={group.title}>
            <Text style={[styles.groupTitle, {color: colors.muted}]}>
              {group.title.toUpperCase()}
            </Text>
            <View
              style={[
                styles.card,
                styles.groupCard,
                {backgroundColor: colors.surface, borderColor: colors.border},
                !enabled && styles.disabled,
              ]}>
              {group.items.map((item, index) => {
                const on = preferences.categories[item.key];
                return (
                  <View
                    key={item.key}
                    style={[
                      styles.item,
                      index > 0 && {
                        borderTopColor: colors.border,
                        borderTopWidth: StyleSheet.hairlineWidth,
                      },
                    ]}>
                    <View style={styles.row}>
                      <View style={styles.flex}>
                        <Text style={[styles.rowTitle, {color: colors.ink}]}>
                          {item.label}
                        </Text>
                        <Text style={[styles.rowBody, {color: colors.muted}]}>
                          {item.description}
                        </Text>
                      </View>
                      <Switch
                        accessibilityLabel={item.label}
                        disabled={!enabled}
                        value={on}
                        onValueChange={value => toggleCategory(item.key, value)}
                        {...switchColors}
                      />
                    </View>
                    {on && item.timeKey
                      ? timeRow(
                          'Time',
                          preferences.times[item.timeKey],
                          value => setTime(item.timeKey, value),
                        )
                      : null}
                    {on && item.key === 'water' ? (
                      <View style={styles.chips}>
                        {WATER_TIME_OPTIONS.map(time => {
                          const selected =
                            preferences.waterTimes.includes(time);
                          return (
                            <TouchableOpacity
                              key={time}
                              accessibilityRole="checkbox"
                              accessibilityState={{checked: selected}}
                              disabled={!enabled}
                              onPress={() => toggleWaterTime(time)}
                              style={[
                                styles.chip,
                                {
                                  borderColor: selected
                                    ? colors.pink
                                    : colors.border,
                                  backgroundColor: selected
                                    ? colors.palePink
                                    : colors.background,
                                },
                              ]}>
                              <Text
                                style={[
                                  styles.chipText,
                                  {color: selected ? colors.pink : colors.ink},
                                ]}>
                                {time.replace(/^0/, '')}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        <View style={styles.note}>
          <ShieldCheck size={18} color={colors.muted} />
          <Text style={[styles.noteText, {color: colors.muted}]}>
            Details stay hidden on a locked screen. Notifications are for
            information and reminders only and do not replace advice from
            your doctor or midwife.
          </Text>
        </View>
      </ScrollView>

      <HealthBottomSheet
        visible={Boolean(timeSheet)}
        title={timeSheet?.title || 'Time'}
        subtitle="Choose a time"
        onClose={() => setTimeSheet(null)}>
        <View style={styles.chips}>
          {TIME_CHOICES.map(time => {
            const selected = timeSheet?.value === time;
            return (
              <TouchableOpacity
                key={time}
                accessibilityRole="button"
                accessibilityState={{selected}}
                onPress={() => {
                  timeSheet?.onSelect(time);
                  setTimeSheet(null);
                }}
                style={[
                  styles.chip,
                  styles.timeChip,
                  {
                    borderColor: selected ? colors.pink : colors.border,
                    backgroundColor: selected ? colors.pink : colors.surface,
                  },
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    {color: selected ? '#FFFFFF' : colors.ink},
                  ]}>
                  {time.replace(/^0/, '')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </HealthBottomSheet>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  flex: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {fontSize: 18, fontWeight: '700'},
  content: {padding: 16, paddingBottom: 48},
  card: {borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 12},
  permissionCard: {flexDirection: 'row', alignItems: 'center', gap: 12},
  groupCard: {paddingVertical: 4},
  disabled: {opacity: 0.5},
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  item: {paddingVertical: 12},
  rowTitle: {fontSize: 15, fontWeight: '700'},
  rowBody: {fontSize: 13, lineHeight: 18, marginTop: 2},
  groupTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 8,
    marginLeft: 4,
  },
  pillButton: {paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20},
  pillButtonText: {color: '#FFFFFF', fontWeight: '700', fontSize: 13},
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  timeLabel: {flex: 1, fontSize: 14, fontWeight: '600'},
  timeValue: {fontSize: 14, fontWeight: '700'},
  hint: {fontSize: 12, lineHeight: 17, marginTop: 8},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  chip: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  timeChip: {minWidth: 92, alignItems: 'center'},
  chipText: {fontSize: 13, fontWeight: '600'},
  note: {flexDirection: 'row', gap: 10, marginTop: 16, paddingHorizontal: 4},
  noteText: {flex: 1, fontSize: 12, lineHeight: 18},
});

export default NotificationSettingsScreen;
