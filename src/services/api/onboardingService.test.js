import {apiRequest} from './apiClient';
import {saveOnboardingAnswer} from './onboardingService';

jest.mock('./apiClient', () => ({apiRequest: jest.fn()}));

test('saves an onboarding answer privately using the step id', async () => {
  apiRequest.mockResolvedValue({completed: true});

  await expect(
    saveOnboardingAnswer('pregnancy_date', {
      kind: 'due_date',
      date: '2027-06-08',
    }),
  ).resolves.toEqual({completed: true});
  expect(apiRequest).toHaveBeenCalledWith(
    '/onboarding/answers/pregnancy_date',
    {
      method: 'PUT',
      body: {value: {kind: 'due_date', date: '2027-06-08'}},
      private: true,
    },
  );
});
