// Units and number rules for the height / weight ruler picker.

// Size of one unit in the base unit of its kind (kg for weight, cm for
// length). Units of different kinds are never converted into each other.
const UNIT_FACTORS = {
  weight: {kg: 1, g: 0.001, lb: 0.45359237},
  length: {cm: 1, m: 100, mm: 0.1, ft: 30.48, in: 2.54},
};

const kindOf = unit =>
  Object.keys(UNIT_FACTORS).find(kind => unit in UNIT_FACTORS[kind]);

// The ruler's range for each unit: the API's limits for onboarding, and the
// same limits for the profile and weight tracker.
export const WEIGHT_UNITS = [
  {value: 'kg', label: 'kg', min: 30, max: 300, step: 0.1, decimals: 1},
  {value: 'lb', label: 'lb', min: 66, max: 660, step: 0.1, decimals: 1},
];
export const HEIGHT_UNITS = [
  {value: 'cm', label: 'cm', min: 100, max: 250, step: 1, decimals: 0},
  {value: 'ft', label: 'ft', min: 3, max: 8.5, step: 0.1, decimals: 1},
];

export const decimalsOfStep = step => {
  const text = String(step);
  const dot = text.indexOf('.');
  return dot < 0 ? 0 : text.length - dot - 1;
};

export const roundTo = (number, decimals) =>
  Number(Number(number).toFixed(Math.max(0, decimals || 0)));

// Nearest value on the unit's ruler (inside its range, on a step).
export const snapToUnit = (number, unit) => {
  const steps = Math.round((Number(number) - unit.min) / unit.step);
  const count = Math.round((unit.max - unit.min) / unit.step);
  const index = Math.min(Math.max(steps, 0), count);
  return roundTo(unit.min + index * unit.step, unit.decimals);
};

// e.g. 70 kg -> 154.3 lb, 170 cm -> 5.6 ft. Unknown units are kept as is.
export const convertMeasurement = (number, fromUnit, toUnit) => {
  const kind = kindOf(fromUnit);
  if (fromUnit === toUnit || !kind || kindOf(toUnit) !== kind) {
    return Number(number);
  }
  const factors = UNIT_FACTORS[kind];
  return (Number(number) * factors[fromUnit]) / factors[toUnit];
};

export const formatMeasurement = (number, decimals) =>
  Number(number).toFixed(Math.max(0, decimals || 0));

// A number typed or saved as text: null when empty or not a number.
export const parseMeasurement = value => {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};
