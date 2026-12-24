import React, {useContext, useEffect, useMemo, useState} from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {CalendarDays} from 'lucide-react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import WheelDatePicker from './WheelDatePicker';
import {useAppTheme} from '../state/ThemeContext';
import {
  defaultDateFor,
  formatLongDate,
  parseYmd,
  rangeError,
  resolveRange,
  toYmd,
  todayYmd,
} from '../utils/wheelDates';

const DateWheelField = ({
  accessibilityLabel,
  label,
  value,
  onChangeText,
  minDate,
  maxDate,
  variant = 'general',
  placeholder = 'Select a date',
  style,
  autoOpen = false,
}) => {
  const {colors: theme, isDark} = useAppTheme();
 
  const insets = useContext(SafeAreaInsetsContext) || {bottom: 0};
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState('');
  const today = useMemo(() => todayYmd(), []);
  const range = useMemo(
    () => resolveRange(variant, minDate, maxDate, today),
    [variant, minDate, maxDate, today],
  );
  const selected = parseYmd(value);
  const draftError = rangeError(variant, parseYmd(draft), range, today);
  const title = accessibilityLabel || label || 'Choose date';

  const open = () => {
    
    setDraft(
      selected ? toYmd(selected) : toYmd(defaultDateFor(variant, range, today)),
    );
    setVisible(true);
  };

  // Open the picker by itself, e.g. when another screen links straight to
  // this field. The short delay lets a parent modal finish sliding in.
  useEffect(() => {
    if (!autoOpen) {
      return undefined;
    }
    const timer = setTimeout(open, 350);
    return () => clearTimeout(timer);
    // Only when autoOpen turns on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen]);

  const done = () => {
    if (draftError) {
      return;
    }
    onChangeText?.(draft);
    setVisible(false);
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${title}${selected ? `, selected ${formatLongDate(selected)}` : ''}`}
        onPress={open}
        style={[
          styles.field,
          {backgroundColor: theme.surface, borderColor: theme.border},
          style,
        ]}>
        <Text
          style={[styles.fieldText, {color: selected ? theme.ink : theme.muted}]}>
          {selected ? formatLongDate(selected) : placeholder}
        </Text>
        <CalendarDays size={20} color={theme.pink} />
      </TouchableOpacity>
      <Modal
        animationType="slide"
        transparent
        statusBarTranslucent
        visible={visible}
        onRequestClose={() => setVisible(false)}>
        <View style={styles.backdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close date picker"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: isDark ? theme.background : '#FFF5FA',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}>
            <View style={[styles.handle, {backgroundColor: theme.border}]} />
            <Text style={[styles.sheetTitle, {color: theme.ink}]}>{title}</Text>
            {visible ? (
              <WheelDatePicker
                label={label || title}
                maximumDate={maxDate}
                minimumDate={minDate}
                onChange={setDraft}
                value={draft}
                variant={variant}
              />
            ) : null}
            <View style={styles.sheetActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setVisible(false)}
                style={[styles.secondaryButton, {borderColor: theme.border}]}>
                <Text style={[styles.secondaryText, {color: theme.muted}]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{disabled: Boolean(draftError)}}
                disabled={Boolean(draftError)}
                onPress={done}
                style={[
                  styles.primaryButton,
                  {backgroundColor: theme.pink},
                  draftError && styles.disabled,
                ]}>
                <Text style={styles.primaryText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  field: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldText: {flex: 1, fontSize: 15, paddingRight: 10},
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(16, 18, 37, 0.45)',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 14,
    textAlign: 'center',
  },
  sheetActions: {flexDirection: 'row', gap: 12, marginTop: 18},
  secondaryButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 25,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {fontSize: 15, fontWeight: '700'},
  primaryButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {color: '#FFFFFF', fontSize: 15, fontWeight: '800'},
  disabled: {opacity: 0.5},
});

export default DateWheelField;
