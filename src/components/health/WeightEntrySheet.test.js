import {checkWeightForm, weightErrorMessage} from './WeightEntrySheet';
import {ApiError, fieldErrorsOf} from '../../services/api/apiClient';

jest.mock('../../services/firebaseToken', () => ({getFirebaseToken: jest.fn()}));

// The 422 the backend returns for PATCH /weights/{id} with value 1.
const rangeError = new ApiError('Please check the highlighted fields.', {
  status: 422,
  code: 'VALIDATION_FAILED',
  details: [
    {field: 'value', reason: 'must be between 30 and 300 kg', rule: 'range'},
  ],
});

test('field reasons from the backend envelope are read', () => {
  expect(fieldErrorsOf(rangeError)).toEqual({
    value: 'must be between 30 and 300 kg',
  });
});

test('a 422 names the field instead of "check the highlighted fields"', () => {
  expect(weightErrorMessage(rangeError)).toBe(
    'Weight must be between 30 and 300 kg.',
  );
  const twoFields = new ApiError('Please check the highlighted fields.', {
    status: 422,
    details: [
      {field: 'value', reason: 'must be between 30 and 300 kg'},
      {field: 'date', reason: 'is before the pregnancy started.'},
    ],
  });
  expect(weightErrorMessage(twoFields)).toBe(
    'Weight must be between 30 and 300 kg.\nDate is before the pregnancy started.',
  );
});

test('the daily limit shows the rules message; other errors their own', () => {
  const limit = new ApiError('Limit.', {status: 409, code: 'WEIGHT_DAILY_LIMIT'});
  expect(weightErrorMessage(limit, {limit_message: 'Come back tomorrow.'})).toBe(
    'Come back tomorrow.',
  );
  expect(weightErrorMessage(new ApiError('Network error.', {status: 0}))).toBe(
    'Network error.',
  );
});

test('checkWeightForm catches what the backend would reject', () => {
  expect(checkWeightForm({weight: '1', date: '2026-12-01', note: ''}).error).toBe(
    'Enter a weight between 30 and 300 kg.',
  );
  expect(
    checkWeightForm({weight: '70', date: '2999-01-01', note: ''}).error,
  ).toBe('The date cannot be in the future.');
  expect(
    checkWeightForm({weight: '70', date: '2026-12-01', note: 'x'.repeat(281)})
      .error,
  ).toMatch(/280 characters/);
  expect(checkWeightForm({weight: '70.25', date: '2026-12-01', note: ''})).toEqual(
    {value: {kg: 70.3, date: '2026-12-01', note: ''}},
  );
});
