// Country code button ("🇮🇳 +91 ⌄") that opens a searchable country list.
// Used next to phone number fields on the Login and Register tabs.
import React, {useMemo, useState} from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {ChevronDown, Search} from 'lucide-react-native';
import {getCountryFlag, phoneCountries} from '../../utils/phoneNumbers';
import {authColors as c, authStyles, InputField} from './AuthUI';
import {useAppTheme} from '../../state/ThemeContext';

const CountryCodePicker = ({country, onChange}) => {
  const {colors} = useAppTheme();
  const {height} = useWindowDimensions();
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) {
      return phoneCountries;
    }
    const digits = text.replace(/\D/g, '');
    return phoneCountries.filter(
      option =>
        option.name.toLowerCase().includes(text) ||
        option.code.toLowerCase() === text ||
        (digits && option.dialCode.replace('+', '').startsWith(digits)),
    );
  }, [query]);

  const close = () => {
    setVisible(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Country code: ${country.name} ${country.dialCode}. Change country`}
        onPress={() => setVisible(true)}
        style={({pressed}) => [
          styles.button,
          {backgroundColor: colors.surface, borderColor: colors.border},
          pressed && [styles.pressed, {backgroundColor: colors.lavender}],
        ]}>
        <Text style={[styles.buttonText, {color: colors.ink}]}>
          {getCountryFlag(country.code)} {country.dialCode}
        </Text>
        <ChevronDown size={16} color={colors.muted} />
      </Pressable>

      <Modal
        animationType="fade"
        transparent
        visible={visible}
        onRequestClose={close}>
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modal,
              {backgroundColor: colors.surface, borderColor: colors.border},
            ]}>
            <Text style={[styles.title, {color: colors.ink}]}>
              Select country code
            </Text>
            <InputField
              icon={Search}
              label="Search country or code"
              placeholder="Search country or code"
              autoCorrect={false}
              value={query}
              onChangeText={setQuery}
            />
            <FlatList
              style={[styles.list, {maxHeight: height * 0.5}]}
              data={results}
              keyExtractor={option => option.code}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={20}
              ListEmptyComponent={
                <Text style={[styles.empty, {color: colors.muted}]}>
                  No country found.
                </Text>
              }
              renderItem={({item: option}) => {
                const selected = option.code === country.code;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{selected}}
                    onPress={() => {
                      onChange(option);
                      close();
                    }}
                    style={({pressed}) => [
                      styles.option,
                      {
                        backgroundColor: selected
                          ? colors.palePink
                          : colors.surface,
                      },
                      pressed && [styles.pressed, {backgroundColor: colors.lavender}],
                    ]}>
                    <Text style={[styles.optionText, {color: colors.ink}]}>
                      {getCountryFlag(option.code)}  {option.name}
                    </Text>
                    <Text style={[styles.optionCode, {color: colors.muted}]}>
                      {option.dialCode}
                    </Text>
                  </Pressable>
                );
              }}
            />
            <Pressable
              accessibilityRole="button"
              onPress={close}
              style={styles.cancel}>
              <Text style={[authStyles.link, {color: colors.pink}]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  buttonText: {color: c.text, fontSize: 15},
  pressed: {backgroundColor: c.pressed},
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    padding: 16,
  },
  modal: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 440,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.cardBorder,
    borderRadius: 16,
    padding: 20,
  },
  title: {color: c.text, fontSize: 17, fontWeight: '700', marginBottom: 12},
  list: {marginTop: 10},
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  optionText: {flex: 1, color: c.text, fontSize: 15},
  optionCode: {color: c.muted, fontSize: 14, marginLeft: 8},
  empty: {color: c.muted, textAlign: 'center', paddingVertical: 16},
  cancel: {alignSelf: 'center', marginTop: 12, padding: 6},
});

export default CountryCodePicker;
