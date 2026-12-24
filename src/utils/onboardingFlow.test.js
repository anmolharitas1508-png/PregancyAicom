import {resolveNextStep} from './onboardingFlow';

// A server that behaves like GET /onboarding/steps + PUT /onboarding/answers
// on the dev API: `pregnancy_date` exists only for "currently pregnant",
// `completed` turns true once the required questions are answered, and
// `next_step_id` is the first unanswered question (null at the end).
const ALL_STEPS = [
  {id: 'parent_role', required: true},
  {id: 'name', required: true},
  {id: 'date_of_birth', required: true},
  {id: 'focus', required: true},
  {id: 'pregnancy_date', required: true, onlyWhenPregnant: true},
  {id: 'first_pregnancy', required: true},
  {id: 'pre_pregnancy_weight', required: false},
  {id: 'height', required: false},
  {id: 'mindful_of', required: false},
  {id: 'activity_level', required: false},
];

const createServer = () => {
  const answers = {};
  const steps = () =>
    ALL_STEPS.filter(
      item => !item.onlyWhenPregnant || answers.focus === 'currently_pregnant',
    ).map((item, index) => ({...item, order: index + 1}));
  const nextId = () => steps().find(item => !(item.id in answers))?.id || null;
  return {
    steps,
    status: () => ({
      completed: steps()
        .filter(item => item.required)
        .every(item => item.id in answers),
      next_step_id: nextId(),
    }),
    save(id, value) {
      answers[id] = value;
      return {...this.status(), removed_step_ids: []};
    },
  };
};

const walk = async (server, valueOf) => {
  let steps = server.steps();
  let index = 0;
  const shown = [];
  while (index >= 0 && shown.length < 20) {
    const current = steps[index];
    shown.push(current.id);
    const result = server.save(current.id, valueOf(current.id));
    const next = await resolveNextStep({
      steps,
      currentId: current.id,
      result,
      reloadSteps: async () => ({
        status: server.status(),
        steps: server.steps(),
      }),
    });
    steps = next.steps;
    index = next.index;
  }
  return shown;
};

test('currently pregnant: all 10 questions are shown, optional ones too', async () => {
  const server = createServer();
  const shown = await walk(server, id =>
    id === 'focus' ? 'currently_pregnant' : 'x',
  );
  expect(shown).toEqual([
    'parent_role',
    'name',
    'date_of_birth',
    'focus',
    'pregnancy_date',
    'first_pregnancy',
    'pre_pregnancy_weight',
    'height',
    'mindful_of',
    'activity_level',
  ]);
  expect(server.status().completed).toBe(true);
});

test('baby already here: no pregnancy date, every other question shown', async () => {
  const shown = await walk(createServer(), id =>
    id === 'focus' ? 'baby_here' : 'x',
  );
  expect(shown).toHaveLength(9);
  expect(shown).not.toContain('pregnancy_date');
  expect(shown.slice(-4)).toEqual([
    'pre_pregnancy_weight',
    'height',
    'mindful_of',
    'activity_level',
  ]);
});

test('"completed: true" with a next question does not end onboarding', async () => {
  const steps = ALL_STEPS.map((item, index) => ({...item, order: index + 1}));
  const reloadSteps = jest.fn();
  const next = await resolveNextStep({
    steps,
    currentId: 'first_pregnancy',
    result: {completed: true, next_step_id: 'pre_pregnancy_weight'},
    reloadSteps,
  });
  expect(steps[next.index].id).toBe('pre_pregnancy_weight');
  expect(reloadSteps).not.toHaveBeenCalled();
});

test('the server skipping a question (branching) is respected', async () => {
  const steps = ALL_STEPS.map((item, index) => ({...item, order: index + 1}));
  const next = await resolveNextStep({
    steps,
    currentId: 'focus',
    result: {completed: false, next_step_id: 'first_pregnancy'},
    reloadSteps: jest.fn(),
  });
  expect(steps[next.index].id).toBe('first_pregnancy');
});

test('after the last question there is nothing left', async () => {
  const steps = ALL_STEPS.map((item, index) => ({...item, order: index + 1}));
  const next = await resolveNextStep({
    steps,
    currentId: 'activity_level',
    result: {completed: true, next_step_id: null},
    reloadSteps: async () => ({status: {next_step_id: null}, steps}),
  });
  expect(next.index).toBe(-1);
});
