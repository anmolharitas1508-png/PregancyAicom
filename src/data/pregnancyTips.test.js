import {
  PREGNANCY_TIPS,
  TIP_ROTATION_MINUTES,
  getDailyPregnancyTip,
  getRotatingPregnancyTip,
} from './pregnancyTips';

const tipsForWeek = week =>
  PREGNANCY_TIPS.filter(tip => tip.minWeek <= week && tip.maxWeek >= week);

const slotStart = new Date(2026, 11, 10, 9, 0);
const atSlot = n =>
  new Date(slotStart.getTime() + n * TIP_ROTATION_MINUTES * 60 * 1000);

describe('daily pregnancy tips', () => {
  test('returns a source-linked tip relevant to the pregnancy week', () => {
    const tip = getDailyPregnancyTip(30, new Date(2026, 2, 12));
    expect(tipsForWeek(30).map(item => item.text)).toContain(tip.text);
    expect(tip.sourceUrl).toContain('nhs.uk');
  });

  test('rotates daily without repeating the preceding day for the same week', () => {
    const today = getDailyPregnancyTip(20, new Date(2026, 2, 12));
    const tomorrow = getDailyPregnancyTip(20, new Date(2026, 2, 13));
    expect(tomorrow.text).not.toBe(today.text);
  });
});

describe('rotating Home tip', () => {
  test('stays the same within one minute', () => {
    const start = getRotatingPregnancyTip(15, slotStart);
    const later = getRotatingPregnancyTip(
      15,
      new Date(slotStart.getTime() + (TIP_ROTATION_MINUTES * 60 - 1) * 1000),
    );
    expect(later.text).toBe(start.text);
  });

  test('changes every minute', () => {
    expect(getRotatingPregnancyTip(15, atSlot(1)).text).not.toBe(
      getRotatingPregnancyTip(15, atSlot(0)).text,
    );
  });

  test.each([5, 15, 30])(
    'week %i: shows every tip once before any repeats',
    week => {
      const count = tipsForWeek(week).length;
      const shown = Array.from(
        {length: count},
        (_, n) => getRotatingPregnancyTip(week, atSlot(n)).text,
      );
      expect(new Set(shown).size).toBe(count);
    },
  );

  test('only shows tips for the current week', () => {
    const allowed = tipsForWeek(8).map(item => item.text);
    for (let n = 0; n < 50; n += 1) {
      expect(allowed).toContain(getRotatingPregnancyTip(8, atSlot(n)).text);
    }
  });

  test('works without a pregnancy week', () => {
    expect(getRotatingPregnancyTip(null, slotStart).text).toEqual(
      expect.any(String),
    );
  });
});
