import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getSignedInRoute} from '../navigation/rootstack';
import {
  healthDataKeyFor,
  HealthDataProvider,
  useHealthData,
} from './HealthDataContext';

jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    getItem: jest.fn(async key => (key in store ? store[key] : null)),
    setItem: jest.fn(async (key, value) => {
      store[key] = value;
    }),
    removeItem: jest.fn(async key => {
      delete store[key];
    }),
    __reset: () => {
      store = {};
    },
  };
});
jest.mock('../utils/reminders', () => ({
  cancelPeriodReminders: jest.fn(async () => {}),
  schedulePeriodReminders: jest.fn(async () => {}),
}));

let mockUser = null;
jest.mock('./AuthContext', () => ({useAuth: () => ({user: mockUser})}));

const completedStore = email =>
  JSON.stringify({
    activeUserType: 'pregnant',
    profiles: {
      pregnant: {
        accountEmail: email,
        pregnancyQuestionnaireCompleted: true,
      },
    },
  });

const loadFor = async user => {
  mockUser = user;
  let latest;
  const Probe = () => {
    latest = useHealthData();
    return null;
  };
  await act(async () => {
    ReactTestRenderer.create(
      <HealthDataProvider>
        <Probe />
      </HealthDataProvider>,
    );
  });
  return latest;
};

beforeEach(() => AsyncStorage.__reset());

describe('health data per account', () => {
  test('login opens Home even when the account has not completed the questionnaire', async () => {
    await AsyncStorage.setItem(healthDataKeyFor('user-a'), completedStore('a@x.com'));
    const context = await loadFor({uid: 'user-b', email: 'b@x.com'});
    expect(context.hydrated).toBe(true);
    expect(context.healthData.pregnancyQuestionnaireCompleted).toBe(false);
    expect(getSignedInRoute({uid: 'user-b'}, context.healthData)).toBe(
      'Home',
    );
    expect(
      getSignedInRoute({uid: 'user-b'}, context.healthData, true),
    ).toBe(
      'PregnancyQuestionnaire',
    );
  });

  test('the same account keeps its data and goes Home', async () => {
    await AsyncStorage.setItem(healthDataKeyFor('user-a'), completedStore('a@x.com'));
    const context = await loadFor({uid: 'user-a', email: 'a@x.com'});
    expect(getSignedInRoute({uid: 'user-a'}, context.healthData)).toBe('Home');
  });

  test('the backend onboarding status controls the signed-in route', () => {
    const user = {uid: 'user-a'};
    expect(
      getSignedInRoute(user, {}, false, {completed: false}),
    ).toBe('PregnancyQuestionnaire');
    expect(
      getSignedInRoute(user, {}, false, {completed: true}),
    ).toBe('Home');
    // POST /auth/session gave no first_name and the sign-in had none.
    expect(
      getSignedInRoute(user, {}, false, {completed: true}, true),
    ).toBe('PhoneProfileSetup');
    expect(
      getSignedInRoute(user, {}, false, {completed: true}, false),
    ).toBe('Home');
  });

  test('old shared data moves only to the account whose email matches', async () => {
    await AsyncStorage.setItem('@pregnancy_aico/health_data', completedStore('a@x.com'));
    const other = await loadFor({uid: 'user-b', email: 'b@x.com'});
    expect(other.healthData.pregnancyQuestionnaireCompleted).toBe(false);
    const owner = await loadFor({uid: 'user-a', email: 'A@x.com'});
    expect(owner.healthData.pregnancyQuestionnaireCompleted).toBe(true);
    expect(await AsyncStorage.getItem('@pregnancy_aico/health_data')).toBeNull();
  });
});
