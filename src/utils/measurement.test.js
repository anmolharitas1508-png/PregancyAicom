import {
  HEIGHT_UNITS,
  WEIGHT_UNITS,
  convertMeasurement,
  decimalsOfStep,
  parseMeasurement,
  snapToUnit,
} from './measurement';

const [kg, lb] = WEIGHT_UNITS;
const [cm, ft] = HEIGHT_UNITS;

test('converts weight and height between units', () => {
  expect(snapToUnit(convertMeasurement(70, 'kg', 'lb'), lb)).toBe(154.3);
  expect(snapToUnit(convertMeasurement(154.3, 'lb', 'kg'), kg)).toBe(70);
  expect(snapToUnit(convertMeasurement(170, 'cm', 'ft'), ft)).toBe(5.6);
  expect(snapToUnit(convertMeasurement(5.6, 'ft', 'cm'), cm)).toBe(171);
  // Different kinds are never mixed.
  expect(convertMeasurement(70, 'kg', 'cm')).toBe(70);
});

test('values snap to the ruler step and stay in range', () => {
  expect(snapToUnit(70.04, kg)).toBe(70);
  expect(snapToUnit(70.06, kg)).toBe(70.1);
  expect(snapToUnit(10, kg)).toBe(30);
  expect(snapToUnit(999, cm)).toBe(250);
  expect(snapToUnit(195.6, cm)).toBe(196);
});

test('helpers', () => {
  expect(decimalsOfStep(0.1)).toBe(1);
  expect(decimalsOfStep(1)).toBe(0);
  expect(parseMeasurement('')).toBeNull();
  expect(parseMeasurement('abc')).toBeNull();
  expect(parseMeasurement('62.5')).toBe(62.5);
});
