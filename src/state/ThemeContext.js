import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import {themeColors} from '../theme/colors';

const STORAGE_KEY = '@pregnancy_aico/appearance';
const validPreferences = ['light', 'dark'];
const ThemeContext = createContext(null);

export const resolveThemeMode = preference =>
  preference === 'dark' ? 'dark' : 'light';

export const ThemeProvider = ({children}) => {
  const [preference, setPreference] = useState('light');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(savedPreference => {
        if (!active) {
          return;
        }
        if (validPreferences.includes(savedPreference)) {
          setPreference(savedPreference);
        } else if (savedPreference === 'system') {
          AsyncStorage.setItem(STORAGE_KEY, 'light').catch(error => {
            console.error('Unable to migrate appearance preference.', error);
          });
        }
      })
      .catch(error => {
        console.error('Unable to load appearance preference.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  const setThemePreference = useCallback(async nextPreference => {
    if (!validPreferences.includes(nextPreference)) {
      throw new Error(`Unsupported appearance preference: ${nextPreference}`);
    }

    await AsyncStorage.setItem(STORAGE_KEY, nextPreference);
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPreference(nextPreference);
  }, []);

  const mode = resolveThemeMode(preference);
  const value = useMemo(
    () => ({
      preference,
      setThemePreference,
      mode,
      isDark: mode === 'dark',
      colors: themeColors[mode],
    }),
    [mode, preference, setThemePreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useAppTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider.');
  }
  return context;
};
