import {apiRequest} from './apiClient';
import {
  createPregnancy,
  findMatchingPregnancy,
  listPregnancies,
  pregnancyRequestFor,
} from './pregnancyService';

jest.mock('./apiClient', () => ({
  apiRequest: jest.fn(),
}));

describe('listPregnancies', () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  test('returns the items of GET /pregnancies', async () => {
    const items = [{id: 'p1', due_date: '2027-06-08'}];
    apiRequest.mockResolvedValue({items});

    await expect(listPregnancies()).resolves.toEqual(items);
    expect(apiRequest).toHaveBeenCalledWith('/pregnancies');
  });

  test('returns an empty array when the response has no items', async () => {
    apiRequest.mockResolvedValue(null);
    await expect(listPregnancies()).resolves.toEqual([]);
  });
});

describe('findMatchingPregnancy', () => {
  const items = [
    {id: 'p1', due_date: '2027-06-08', last_menstrual_period: null},
    {id: 'p2', due_date: '2027-07-01', last_menstrual_period: '2026-09-24'},
  ];

  test('matches by due date', () => {
    expect(findMatchingPregnancy(items, {dueDate: '2027-06-08'})?.id).toBe(
      'p1',
    );
  });

  test('matches by last period when the request is dated by LMP', () => {
    expect(
      findMatchingPregnancy(items, {lastMenstrualPeriod: '2026-09-24'})?.id,
    ).toBe('p2');
  });

  test('returns null when nothing matches', () => {
    expect(findMatchingPregnancy(items, {dueDate: '2027-01-01'})).toBeNull();
    expect(findMatchingPregnancy(null, {dueDate: '2027-06-08'})).toBeNull();
  });
});

describe('pregnancyRequestFor', () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  test('creates a pregnancy with its selected date and returns the backend id', async () => {
    const pregnancy = {id: 'pregnancy-123', due_date: '2026-12-01'};
    apiRequest.mockResolvedValue(pregnancy);

    await expect(createPregnancy({dueDate: '2026-12-01'})).resolves.toBe(
      pregnancy,
    );
    expect(apiRequest).toHaveBeenCalledWith('/pregnancies', {
      method: 'POST',
      body: {due_date: '2026-12-01'},
    });
  });

  test('sends the LMP when the pregnancy is dated by last period', () => {
    expect(
      pregnancyRequestFor({
        pregnancyDatingMethod: 'lmp',
        pregnancyLmpDate: '2026-09-01',
        pregnancyDueDate: '2027-06-08',
      }),
    ).toEqual({lastMenstrualPeriod: '2026-09-01'});
  });

  test('sends the due date otherwise, converting old DD/MM/YYYY values', () => {
    expect(
      pregnancyRequestFor({
        pregnancyDatingMethod: 'doctor',
        pregnancyDueDate: '08/06/2027',
      }),
    ).toEqual({dueDate: '2027-06-08'});
  });

  test('returns null when no valid date is saved', () => {
    expect(pregnancyRequestFor({pregnancyDueDate: ''})).toBeNull();
    expect(pregnancyRequestFor({pregnancyDueDate: 'not-a-date'})).toBeNull();
  });
});
