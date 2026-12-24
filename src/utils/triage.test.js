import {combineTriage, triageMessage, triageSymptomLog} from './triage';

const levelOf = (message, pregnancyWeek = 20) =>
  triageMessage({message, pregnancyWeek}).level;

describe('red-flag triage: required cases', () => {
  test.each([
    ['subah se bleeding ho rahi hai', 20, 'red'],
    ['पानी गिरा अचानक', 33, 'red'],
    ['baby aaj kam hil raha hai', 30, 'red'],
    ['sir dard hai aur aankhon ke aage dhundhla', 30, 'red'],
    ['sir dard hai aur pair sooje hain', 30, 'amber'],
    ['halka bukhar hai', 20, 'amber'],
    ['kya main papaya kha sakti hoon?', 20, 'green'],
    ['thoda thakan lag raha hai', 20, 'green'],
  ])('"%s" (week %i) → %s', (message, week, expected) => {
    expect(levelOf(message, week)).toBe(expected);
  });
});

describe('red-flag triage: more cases', () => {
  test.each([
    // English / Devanagari / Marathi red flags
    ['My water broke an hour ago', 'red'],
    ['मुझे खून आ रहा है', 'red'],
    ['बच्चा हिल नहीं रहा', 'red'],
    ['बाळाची हालचाल कमी झाली आहे', 'red'],
    ['I fainted in the bathroom', 'red'],
    ['saans nahi aa rahi', 'red'],
    ['chehra sooj gaya hai achanak', 'red'],
    ['pet me bahut dard ho raha hai', 'red'],
    ['I feel like I want to harm myself', 'red'],
    // amber
    ['peshab me jalan ho rahi hai', 'amber'],
    ['itching all over my palms and soles', 'amber'],
    ['ulti ruk nahi rahi', 'amber'],
    ['feeling very sad for weeks', 'amber'],
    // green: must not be flagged
    ['my blood pressure is 110/70, is that ok?', 'green'],
    ['faint line on pregnancy test, am I pregnant?', 'green'],
    ['what should I eat for iron?', 'green'],
    ['sir dard hai', 'green'],
  ])('"%s" → %s', (message, expected) => {
    expect(levelOf(message)).toBe(expected);
  });

  test('labour pain is red before 37 weeks, amber at term', () => {
    expect(levelOf('contractions every 10 minutes', 32)).toBe('red');
    expect(levelOf('contractions every 10 minutes', 38)).toBe('amber');
  });

  test('unknown week escalates', () => {
    expect(levelOf('contractions every 10 minutes', null)).toBe('red');
    expect(levelOf('halka spotting hai', null)).toBe('red');
  });

  test('light spotting is amber in the first trimester, red later', () => {
    expect(levelOf('halka khoon / spotting hai', 9)).toBe('amber');
    expect(levelOf('halka spotting hai', 24)).toBe('red');
  });

  test('self-harm is red with the mental-health card', () => {
    const result = triageMessage({message: 'marna chahti hoon', pregnancyWeek: 20});
    expect(result.level).toBe('red');
    expect(result.mentalHealth).toBe(true);
  });

  test('reason and matched symptoms are in the chat language', () => {
    const result = triageMessage({
      message: 'bleeding ho rahi hai',
      pregnancyWeek: 20,
      language: 'hi',
    });
    expect(result.reason).toBe('Aapne bataya: bleeding (khoon aana).');
    expect(result.matchedSymptoms).toEqual(['bleeding (khoon aana)']);
  });
});

describe('symptom logger and combining results', () => {
  test('ticking a red symptom is red', () => {
    expect(triageSymptomLog({symptoms: ['Nausea', 'Fluid leakage']}).level).toBe('red');
    expect(triageSymptomLog({symptoms: ['Nausea', 'Fatigue']}).level).toBe('green');
  });

  test('the higher level wins; a failed AI call keeps the keyword result', () => {
    const keyword = triageMessage({message: 'halka bukhar hai', pregnancyWeek: 20});
    expect(combineTriage(keyword, {level: 'red', matchedSymptoms: ['x']}).level).toBe('red');
    expect(combineTriage(keyword, {level: 'green', matchedSymptoms: []}).level).toBe('amber');
    expect(combineTriage(keyword, null).level).toBe('amber');
    const green = triageMessage({message: 'papaya?', pregnancyWeek: 20});
    expect(combineTriage(green, null).level).toBe('green');
  });
});
