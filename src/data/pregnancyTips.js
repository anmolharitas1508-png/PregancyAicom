const NHS_PREGNANCY_GUIDE =
  'https://www.nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy/';

const pregnancyTips = [
  {
    category: 'Nutrition',
    minWeek: 1,
    maxWeek: 42,
    text: 'Ask your midwife or doctor about food safety, supplements, and nutrition questions specific to your pregnancy.',
  },
  {
    category: 'Hydration',
    minWeek: 1,
    maxWeek: 42,
    text: 'Keep water within reach and follow any fluid guidance your healthcare professional has given you.',
  },
  {
    category: 'Activity',
    minWeek: 1,
    maxWeek: 42,
    text: 'Check with your care team about activities that are appropriate for your health and pregnancy.',
  },
  {
    category: 'Rest',
    minWeek: 1,
    maxWeek: 42,
    text: 'Make time to rest when you need it, and bring ongoing sleep concerns to a prenatal visit.',
  },
  {
    category: 'Prenatal care',
    minWeek: 1,
    maxWeek: 13,
    text: 'Use an early prenatal visit to ask which tests, supplements, and care steps are right for you.',
  },
  {
    category: 'Prenatal care',
    minWeek: 14,
    maxWeek: 27,
    text: 'Bring questions about screening, vaccinations, and your changing symptoms to your next prenatal visit.',
  },
  {
    category: 'Prenatal care',
    minWeek: 28,
    maxWeek: 42,
    text: 'Review your birth plan and when to contact your care team as your estimated due date approaches.',
  },
  {
    category: 'Baby movement',
    minWeek: 18,
    maxWeek: 42,
    text: 'Ask your care team how they recommend monitoring movement and what changes should prompt a call.',
  },
];

export const PREGNANCY_TIP_SOURCE = {
  name: 'NHS — Week-by-week guide to pregnancy',
  url: NHS_PREGNANCY_GUIDE,
};

export const getDailyPregnancyTip = (week, today = new Date()) => {
  const validWeek =
    Number.isInteger(week) && week > 0 ? Math.min(42, week) : 1;
  const applicableTips = pregnancyTips.filter(
    tip => tip.minWeek <= validWeek && tip.maxWeek >= validWeek,
  );
  const normalizedDate = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const dayIndex = Math.floor(normalizedDate.getTime() / (24 * 60 * 60 * 1000));
  const selectedTip =
    applicableTips[(dayIndex + validWeek) % applicableTips.length];

  return {
    ...selectedTip,
    source: PREGNANCY_TIP_SOURCE.name,
    sourceUrl: PREGNANCY_TIP_SOURCE.url,
  };
};