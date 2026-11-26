import {getDailyPregnancyTip} from './pregnancyTips';

describe('daily pregnancy tips', () => {
  test('returns a source-linked tip relevant to the pregnancy week', () => {
    const tip = getDailyPregnancyTip(30, new Date(2026, 2, 12));

    expect(tip.category).toBe('Prenatal care');
    expect(tip.text).toContain('birth plan');
    expect(tip.sourceUrl).toContain('nhs.uk');
  });

  test('rotates daily without repeating the preceding day for the same week', () => {
    const today = getDailyPregnancyTip(20, new Date(2026, 2, 12));
    const tomorrow = getDailyPregnancyTip(20, new Date(2026, 2, 13));

    expect(tomorrow.text).not.toBe(today.text);
  });
});