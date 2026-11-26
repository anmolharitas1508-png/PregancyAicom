import {
  getBabyIllustrationScale,
  getBabyIllustrationStage,
} from './Baby3DIllustration';

describe('week-specific baby illustrations', () => {
  test('shows an egg first, then cells, embryo, and baby stages', () => {
    expect(getBabyIllustrationStage(1)).toBe('egg');
    expect(getBabyIllustrationStage(2)).toBe('cells');
    expect(getBabyIllustrationStage(4)).toBe('embryo');
    expect(getBabyIllustrationStage(9)).toBe('baby');
    expect(getBabyIllustrationStage(40)).toBe('baby');
  });

  test('baby illustration grows from early to late pregnancy', () => {
    expect(getBabyIllustrationScale(9)).toBeLessThan(
      getBabyIllustrationScale(20),
    );
    expect(getBabyIllustrationScale(20)).toBeLessThan(
      getBabyIllustrationScale(40),
    );
  });
});
