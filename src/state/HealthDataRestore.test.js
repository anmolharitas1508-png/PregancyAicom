import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import HealthDataRestore, {
  missingHealthFields,
  pregnancyFieldsFrom,
} from './HealthDataRestore';

let mockAuth;
let mockHealth;
const mockUpdate = jest.fn();
jest.mock('./AuthContext', () => ({useAuth: () => mockAuth}));
jest.mock('./HealthDataContext', () => ({useHealthData: () => mockHealth}));
jest.mock('../services/api/onboardingService', () => ({
  getOnboardingSteps: jest.fn(),
}));
jest.mock('../services/api/pregnancyService', () => ({
  listPregnancies: jest.fn(),
}));
const {getOnboardingSteps} = require('../services/api/onboardingService');
const {listPregnancies} = require('../services/api/pregnancyService');

const render = async () => {
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(<HealthDataRestore />);
  });
};

beforeEach(() => {
  mockUpdate.mockClear();
  getOnboardingSteps.mockReset();
  listPregnancies.mockReset();
  mockAuth = {
    user: {uid: 'u1'},
    backendUser: {id: 'b1', date_of_birth: '1995-04-12'},
    onboardingStatus: {completed: true},
  };
  mockHealth = {healthData: {}, updateHealthData: mockUpdate, hydrated: true};
});

test('fills only empty fields; a date set on the phone is kept', () => {
  expect(
    missingHealthFields(
      {pregnancyDueDate: '2027-05-01', heightCm: null},
      {pregnancyDueDate: '2027-06-01', pregnancyDatingMethod: 'doctor', heightCm: 160},
    ),
  ).toEqual({heightCm: 160});
});

test('uses the newest pregnancy dates', () => {
  expect(
    pregnancyFieldsFrom([
      {due_date: '2026-01-01', created_at: '2025-01-01T00:00:00Z'},
      {due_date: '2027-06-08', created_at: '2026-10-01T00:00:00Z'},
    ]),
  ).toEqual({pregnancyDueDate: '2027-06-08', pregnancyDatingMethod: 'doctor'});
});

test('after sign-in, copies sign-up answers back to an empty phone', async () => {
  getOnboardingSteps.mockResolvedValue({
    steps: [
      {id: 'due_date', type: 'date_choice', value: {kind: 'due_date', date: '2027-06-08'}},
      {id: 'height', type: 'measurement', value: {unit: 'cm', value: 162}},
    ],
  });
  await render();

  const saved = Object.fromEntries(mockUpdate.mock.calls);
  expect(saved).toMatchObject({
    pregnancyDueDate: '2027-06-08',
    pregnancyDatingMethod: 'doctor',
    heightCm: 162,
    dateOfBirth: '1995-04-12',
  });
  expect(listPregnancies).not.toHaveBeenCalled();
});

test('falls back to GET /pregnancies when the answers have no date', async () => {
  getOnboardingSteps.mockRejectedValue(new Error('offline'));
  listPregnancies.mockResolvedValue([{due_date: '2027-06-08'}]);
  await render();

  expect(Object.fromEntries(mockUpdate.mock.calls)).toMatchObject({
    pregnancyDueDate: '2027-06-08',
  });
});

test('waits until onboarding is complete', async () => {
  mockAuth.onboardingStatus = {completed: false};
  await render();
  expect(getOnboardingSteps).not.toHaveBeenCalled();
});
