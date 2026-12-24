import {apiRequest} from './apiClient';

export const getOnboardingSteps = () =>
  apiRequest('/onboarding/steps', {private: true});

export const getOnboardingStatus = () =>
  apiRequest('/onboarding/status', {private: true});

// `value: null` skips an optional step. With `dryRun` nothing is saved: the
// response only says which saved answers (`removed_step_ids`) the change
// would delete, so the user can be warned first.
export const saveOnboardingAnswer = (stepId, value, {dryRun = false} = {}) =>
  apiRequest(
    `/onboarding/answers/${encodeURIComponent(stepId)}${
      dryRun ? '?dry_run=true' : ''
    }`,
    {
      method: 'PUT',
      body: {value},
      private: true,
    },
  );
