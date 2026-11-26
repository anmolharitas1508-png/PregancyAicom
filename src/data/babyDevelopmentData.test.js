import {
  BABY_DEVELOPMENT_SOURCES,
  BABY_DEVELOPMENT_WEEKS,
  getBabyDevelopmentForWeek,
} from './babyDevelopmentData';

describe('baby development data', () => {
  test('provides week details for weeks 1 through 42', () => {
    expect(BABY_DEVELOPMENT_WEEKS).toHaveLength(42);
    expect(BABY_DEVELOPMENT_WEEKS[0].week).toBe(1);
    expect(BABY_DEVELOPMENT_WEEKS[41].week).toBe(42);
    expect(getBabyDevelopmentForWeek(43).week).toBe(42);
    expect(getBabyDevelopmentForWeek(0)).toBeNull();
  });

  test('only supplies numeric size estimates at source-supported checkpoints', () => {
    expect(getBabyDevelopmentForWeek(16).measurement).toMatchObject({
      length: '12.7 cm',
      weight: 'about 113 g',
      fruit: 'an avocado',
    });
    expect(getBabyDevelopmentForWeek(17).measurement).toBeNull();
  });

  test('includes citations for the medical development and measurement references', () => {
    expect(BABY_DEVELOPMENT_SOURCES.length).toBeGreaterThanOrEqual(2);
    expect(
      BABY_DEVELOPMENT_SOURCES.every(source =>
        source.url.startsWith('https://'),
      ),
    ).toBe(true);
  });
});
