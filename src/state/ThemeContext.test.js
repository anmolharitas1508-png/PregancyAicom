import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {act, create} from 'react-test-renderer';
import {ThemeProvider, useAppTheme, resolveThemeMode} from './ThemeContext';

jest.mock('@react-native-async-storage/async-storage', () => {
  const values = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async key => values[key] || null),
      setItem: jest.fn(async (key, value) => {
        values[key] = value;
      }),
    },
  };
});

describe('theme preference', () => {
  it('supports only explicit light and dark modes', () => {
    expect(resolveThemeMode('dark')).toBe('dark');
    expect(resolveThemeMode('light')).toBe('light');
    expect(resolveThemeMode('system')).toBe('light');
  });

  it('persists and restores the selected appearance', async () => {
    let theme;
    const Probe = () => {
      theme = useAppTheme();
      return null;
    };
    let renderer;

    await act(async () => {
      renderer = create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });
    expect(theme.preference).toBe('light');
    await act(async () => {
      await theme.setThemePreference('dark');
    });
    await expect(theme.setThemePreference('system')).rejects.toThrow(
      'Unsupported appearance preference: system',
    );

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@pregnancy_aico/appearance',
      'dark',
    );
    expect(theme.preference).toBe('dark');

    await act(async () => {
      renderer.unmount();
    });
    await act(async () => {
      renderer = create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    expect(theme.preference).toBe('dark');
    expect(theme.colors.background).toBe('#101225');
    await act(async () => {
      renderer.unmount();
    });
  });

  it('migrates a saved system preference to light mode', async () => {
    await AsyncStorage.setItem('@pregnancy_aico/appearance', 'system');
    let theme;
    let renderer;
    const Probe = () => {
      theme = useAppTheme();
      return null;
    };

    await act(async () => {
      renderer = create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    expect(theme.preference).toBe('light');
    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
      '@pregnancy_aico/appearance',
      'light',
    );
    await act(async () => {
      renderer.unmount();
    });
  });
});
