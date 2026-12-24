import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import React from 'react';
import RootStack from './rootstack';
import {useAppTheme} from '../state/ThemeContext';
import {
  navigationRef,
  openPendingNotification,
} from '../notifications/notificationNavigation';

const MainNavigation = () => {
  const {colors, isDark} = useAppTheme();
  const navigationTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    dark: isDark,
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.pink,
      background: colors.background,
      card: colors.surface,
      text: colors.ink,
      border: colors.border,
      notification: colors.pink,
    },
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onReady={openPendingNotification}
      onStateChange={openPendingNotification}>
      <RootStack />
    </NavigationContainer>
  );
};

export default MainNavigation;