import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AuthCard, authColors as c, TabSwitcher} from '../components/auth/AuthUI';
import LoginForm from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';
import {useAppTheme} from '../state/ThemeContext';

const TABS = [
  {value: 'login', label: 'Login'},
  {value: 'register', label: 'Register'},
];

const useFadeSlideIn = trigger => {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, trigger]);
  return {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [12, 0],
        }),
      },
    ],
  };
};


const BrandHeader = ({colors}) => {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress]);
  return (
    <Animated.View
      style={[
        styles.brand,
        {
          opacity: progress,
          transform: [
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0.9, 1],
              }),
            },
          ],
        },
      ]}>
      <View
        style={[
          styles.logoFrame,
          {
            backgroundColor: colors.surface,
            borderColor: colors.surface,
            shadowColor: colors.pink,
          },
        ]}>
        <Animated.Image
          accessibilityIgnoresInvertColors
          accessible={false}
          resizeMode="cover"
          source={require('../assets/images/logo.png')}
          style={styles.logo}
        />
      </View>
      <Text
        accessibilityRole="header"
        style={[styles.appName, {color: colors.pink}]}>
        Pregnancy AI Companion
      </Text>
    </Animated.View>
  );
};

const AuthScreen = ({navigation, route, initialTab = 'login'}) => {
  const {colors, isDark} = useAppTheme();
  const [tab, setTab] = useState(initialTab);
  const cardAnimation = useFadeSlideIn('mount');
  const formAnimation = useFadeSlideIn(tab);
  const scrollRef = useRef(null);

  const switchTab = next => {
    if (next === tab) {
      return;
    }
    Keyboard.dismiss();
    setTab(next);
    scrollRef.current?.scrollTo({y: 0, animated: true});
  };

  const isLogin = tab === 'login';

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: colors.background}]}>
      <StatusBar
        backgroundColor={colors.background}
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <BrandHeader colors={colors} />
          <Animated.View style={[styles.cardWrap, cardAnimation]}>
            <AuthCard>
              <TabSwitcher tabs={TABS} value={tab} onChange={switchTab} />

              <Animated.View style={formAnimation}>
                <Text
                  accessibilityRole="header"
                  style={[styles.heading, {color: colors.pink}]}>
                  {isLogin ? 'Welcome Back!' : 'Create Your Account'}
                </Text>
                <Text style={[styles.subtext, {color: colors.muted}]}>
                  Your pregnancy journey, all in one place.
                </Text>



                <Animated.View style={!isLogin && styles.hidden}>
                  <LoginForm
                    navigation={navigation}
                    route={route}
                    onSwitchToRegister={() => switchTab('register')}
                  />
                </Animated.View>
                <Animated.View style={isLogin && styles.hidden}>
                  <RegisterForm
                    navigation={navigation}
                    onSwitchToLogin={() => switchTab('login')}
                  />
                </Animated.View>
              </Animated.View>
            </AuthCard>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: c.background},
  flex: {flex: 1},
  
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
  },
  brand: {alignItems: 'center', marginBottom: 16},
  
  
  logoFrame: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    borderColor: c.card,
    backgroundColor: c.card,
    shadowColor: c.pink,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 4},
    elevation: 4,
  },
  logo: {width: 80, height: 80, borderRadius: 40},
  appName: {
    color: c.pink,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
  },
  cardWrap: {width: '100%', alignItems: 'center'},
  heading: {
    color: c.pink,
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 28,
  },
  subtext: {
    color: c.muted,
    fontSize: 15,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 28,
  },
  hidden: {display: 'none'},
});

export default AuthScreen;
