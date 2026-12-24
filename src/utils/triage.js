// Red-flag safety triage. Runs on the phone, instantly and offline, BEFORE
// any chat reply. Keywords and texts live in src/config/redFlags.js.
//
// When a backend AI triage is added later, merge both with combineTriage():
// the higher level always wins.
import {
  AMBER_CATEGORIES,
  FIRST_TRIMESTER_LAST_WEEK,
  HEADACHE_KEYWORDS,
  IGNORE_PHRASES,
  LABOUR,
  PRETERM_WEEK,
  RED_CATEGORIES,
  RED_SYMPTOM_LOG_OPTIONS,
  SPOTTING,
  SWELLING_KEYWORDS,
  ALERT_TEXT,
} from '../config/redFlags';

export const LEVELS = ['green', 'amber', 'red'];
const rank = level => Math.max(LEVELS.indexOf(level), 0);
export const higherLevel = (a, b) => (rank(a) >= rank(b) ? a : b);

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isLatin = keyword => /[a-z]/.test(keyword);

// Lower-case, straight apostrophes, single spaces.
const normalize = text =>
  String(text || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[^\S\r\n]+|\n+/g, ' ')
    .trim();

// Latin keywords match at the start of a word ("bleed" → "bleeding");
// Devanagari keywords match anywhere.
const keywordPattern = keyword =>
  isLatin(keyword)
    ? new RegExp(`(^|[^a-z0-9'])${escapeRegExp(keyword)}`, 'g')
    : new RegExp(escapeRegExp(keyword), 'g');

const patternCache = new Map();
const patternFor = keyword => {
  if (!patternCache.has(keyword)) {
    patternCache.set(keyword, keywordPattern(keyword));
  }
  const pattern = patternCache.get(keyword);
  pattern.lastIndex = 0;
  return pattern;
};

const matchesAny = (text, keywords) =>
  keywords.some(keyword => patternFor(keyword).test(text));

const removeAll = (text, keywords) =>
  keywords.reduce((result, keyword) => result.replace(patternFor(keyword), ' '), text);

const labelOf = (category, language) =>
  category.label[language] || category.label.en;

const validWeek = week =>
  Number.isFinite(week) && week >= 1 && week <= 45 ? week : null;

const buildResult = (level, found, language, mentalHealth = false) => {
  const matchedSymptoms = found.map(category => labelOf(category, language));
  const texts = level === 'amber' ? ALERT_TEXT.amber : ALERT_TEXT.red;
  return {
    level,
    reason:
      level === 'green'
        ? ''
        : `${texts.reasonPrefix[language] || texts.reasonPrefix.en}${matchedSymptoms.join(', ')}.`,
    matchedSymptoms,
    categoryIds: found.map(category => category.id),
    mentalHealth,
  };
};

// Classifies a chat message.
//   message        what she typed (English, Hindi, Marathi or Hinglish)
//   pregnancyWeek  current week, or null if unknown (unknown → escalate)
//   language       'en' | 'hi' for the reason text
// Returns {level: 'red'|'amber'|'green', reason, matchedSymptoms,
//          categoryIds, mentalHealth}.
export const triageMessage = ({message, pregnancyWeek = null, language = 'en'}) => {
  const week = validWeek(pregnancyWeek);
  let text = ` ${removeAll(normalize(message), IGNORE_PHRASES)} `;

  const red = [];
  const amber = [];

  // Light spotting: amber in the first trimester, red later / unknown week.
  // Removed from the text first so "halka khoon" is not also read as
  // "khoon" (bleeding).
  if (matchesAny(text, SPOTTING.keywords)) {
    (week !== null && week <= FIRST_TRIMESTER_LAST_WEEK ? amber : red).push(SPOTTING);
    text = removeAll(text, SPOTTING.keywords);
  }

  RED_CATEGORIES.forEach(category => {
    if (matchesAny(text, category.keywords)) {
      red.push(category);
    }
  });

  // Contractions / labour pain: red before 37 weeks or if the week is
  // unknown; amber at term (she should still contact the hospital).
  if (matchesAny(text, LABOUR.keywords)) {
    (week !== null && week >= PRETERM_WEEK ? amber : red).push(LABOUR);
  }

  if (red.length) {
    return buildResult(
      'red',
      red,
      language,
      red.some(category => category.mentalHealth),
    );
  }

  AMBER_CATEGORIES.forEach(category => {
    if (matchesAny(text, category.keywords)) {
      amber.push(category);
    }
  });
  // Headache with swelling (vision problems are already red above).
  if (matchesAny(text, HEADACHE_KEYWORDS) && matchesAny(text, SWELLING_KEYWORDS)) {
    amber.push({
      id: 'headache_swelling',
      label: {en: 'headache with swelling', hi: 'sir dard ke saath soojan'},
    });
  }

  if (amber.length) {
    return buildResult('amber', amber, language);
  }
  return buildResult('green', [], language);
};

// Symptoms ticked in the symptom logger → same result shape.
export const triageSymptomLog = ({symptoms = [], language = 'en'}) => {
  const ids = new Set(
    symptoms.map(symptom => RED_SYMPTOM_LOG_OPTIONS[symptom]).filter(Boolean),
  );
  const found = RED_CATEGORIES.filter(category => ids.has(category.id));
  return found.length
    ? buildResult('red', found, language)
    : buildResult('green', [], language);
};

// Final decision when a second (AI / backend) result is available:
// the HIGHER level wins; if the AI failed (null), the keyword result stands.
export const combineTriage = (keywordResult, aiResult) => {
  const valid = aiResult && LEVELS.includes(aiResult.level);
  if (!valid) {
    return keywordResult;
  }
  const level = higherLevel(keywordResult.level, aiResult.level);
  const primary = rank(keywordResult.level) >= rank(aiResult.level) ? keywordResult : aiResult;
  return {
    ...primary,
    level,
    matchedSymptoms: [
      ...new Set([
        ...(keywordResult.matchedSymptoms || []),
        ...(aiResult.matchedSymptoms || []),
      ]),
    ],
    mentalHealth: Boolean(keywordResult.mentalHealth || aiResult.mentalHealth),
  };
};
