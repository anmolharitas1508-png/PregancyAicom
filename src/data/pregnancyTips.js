// Short pregnancy tips for the Home "Today's tip" card and the daily tip
// notification. General education only: no doses, no diagnosis.
const NHS_PREGNANCY_GUIDE =
  'https://www.nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy/';

const ALL = {minWeek: 1, maxWeek: 42};
const FIRST = {minWeek: 1, maxWeek: 13};
const SECOND = {minWeek: 14, maxWeek: 27};
const THIRD = {minWeek: 28, maxWeek: 42};

const tip = (category, weeks, text) => ({category, ...weeks, text});

const pregnancyTips = [
  // Nutrition
  tip('Nutrition', ALL, 'Ask your midwife or doctor about food safety, supplements, and nutrition questions specific to your pregnancy.'),
  tip('Nutrition', ALL, 'Fill half your plate with vegetables and fruit, and add a protein such as dal, paneer, eggs or beans.'),
  tip('Nutrition', ALL, 'Pair iron-rich foods like spinach, dal or jaggery with vitamin C from lemon, amla or oranges to help your body absorb the iron.'),
  tip('Nutrition', ALL, 'Small, frequent meals can be easier on your stomach than three large ones.'),
  tip('Nutrition', ALL, 'Keep caffeine under about 200 mg a day – roughly 2 mugs of instant coffee or 2–3 cups of tea.'),
  tip('Nutrition', ALL, 'Wash fruit and vegetables well and choose freshly cooked food when you eat out.'),
  tip('Nutrition', ALL, 'Avoid raw or undercooked eggs, meat and seafood, and unpasteurised milk or cheese.'),
  tip('Nutrition', ALL, 'Keep healthy snacks handy – nuts, fruit, roasted chana or yoghurt – for when hunger hits.'),
  tip('Nutrition', FIRST, 'If nausea makes meals hard, try dry snacks like toast or crackers first thing in the morning.'),
  tip('Nutrition', THIRD, 'Heartburn is common later on: eat smaller meals and wait 2–3 hours before lying down.'),

  // Hydration
  tip('Hydration', ALL, 'Keep water within reach and follow any fluid guidance your healthcare professional has given you.'),
  tip('Hydration', ALL, 'Carry a water bottle when you go out, and sip through the day rather than all at once.'),
  tip('Hydration', ALL, 'Pale yellow urine is a simple sign that you are drinking enough.'),
  tip('Hydration', ALL, 'Coconut water, buttermilk and soups count towards your fluids too.'),
  tip('Hydration', ALL, 'Drink a little more on hot days and after activity.'),

  // Activity
  tip('Activity', ALL, 'Check with your care team about activities that are appropriate for your health and pregnancy.'),
  tip('Activity', ALL, 'A daily walk is one of the easiest ways to stay active – you should still be able to talk while walking.'),
  tip('Activity', ALL, 'Gentle stretching or prenatal yoga can ease stiffness. Stop if anything hurts.'),
  tip('Activity', ALL, 'Avoid activities with a risk of falling or of being hit in the tummy.'),
  tip('Activity', SECOND, 'Pelvic floor exercises help support your bladder now and after birth. Ask your midwife how to do them.'),
  tip('Activity', THIRD, 'From the second half of pregnancy, avoid lying flat on your back for long while exercising.'),

  // Rest
  tip('Rest', ALL, 'Make time to rest when you need it, and bring ongoing sleep concerns to a prenatal visit.'),
  tip('Rest', ALL, 'A short nap or putting your feet up for 15 minutes can help with tiredness.'),
  tip('Rest', ALL, 'Keep a regular bedtime and put your phone away a little before sleep.'),
  tip('Rest', SECOND, 'Try sleeping on your side with a pillow between your knees to ease back strain.'),
  tip('Rest', THIRD, 'Going to sleep on your side is advised in the third trimester.'),

  // Comfort
  tip('Comfort', ALL, 'Wear flat, supportive footwear to help with back pain and balance.'),
  tip('Comfort', ALL, 'Bend your knees and keep your back straight when you lift or pick something up.'),
  tip('Comfort', SECOND, 'If your feet swell in the evening, rest with them raised for a while.'),
  tip('Comfort', THIRD, 'Leg cramps at night? Gently stretch your calves before bed.'),

  // Mood
  tip('Mood', ALL, 'Mood changes are common in pregnancy. Talking to someone you trust can help.'),
  tip('Mood', ALL, 'A few slow, deep breaths can calm you when you feel anxious.'),
  tip('Mood', ALL, 'If you feel low or anxious most days for two weeks or more, tell your doctor or midwife.'),
  tip('Mood', ALL, 'Fresh air and a short walk outside can lift your mood.'),

  // Prenatal care
  tip('Prenatal care', FIRST, 'Use an early prenatal visit to ask which tests, supplements, and care steps are right for you.'),
  tip('Prenatal care', FIRST, 'Write down your questions before each appointment so you do not forget them.'),
  tip('Prenatal care', SECOND, 'Bring questions about screening, vaccinations, and your changing symptoms to your next prenatal visit.'),
  tip('Prenatal care', SECOND, 'The detailed anomaly scan usually happens around 18–22 weeks. Ask when yours is due.'),
  tip('Prenatal care', THIRD, 'Review your birth plan and when to contact your care team as your estimated due date approaches.'),
  tip('Prenatal care', THIRD, 'Keep your hospital bag and pregnancy records ready from about 35–36 weeks.'),
  tip('Prenatal care', ALL, 'Keep your doctor’s and hospital’s phone numbers saved and easy to find.'),

  // Baby movement
  tip('Baby movement', {minWeek: 18, maxWeek: 42}, 'Ask your care team how they recommend monitoring movement and what changes should prompt a call.'),
  tip('Baby movement', {minWeek: 24, maxWeek: 42}, 'Get to know your baby’s usual pattern of movements. You can log them in the Kick Counter.'),
  tip('Baby movement', {minWeek: 24, maxWeek: 42}, 'If movements slow down, stop or change, contact your maternity unit the same day.'),
];

export const PREGNANCY_TIPS = pregnancyTips;

export const PREGNANCY_TIP_SOURCE = {
  name: 'NHS — Week-by-week guide to pregnancy',
  url: NHS_PREGNANCY_GUIDE,
};

// How often the Home card shows a new tip.
export const TIP_ROTATION_MINUTES = 1;

const tipsForWeek = week => {
  const validWeek =
    Number.isInteger(week) && week > 0 ? Math.min(42, week) : 1;
  return {
    validWeek,
    tips: pregnancyTips.filter(
      item => item.minWeek <= validWeek && item.maxWeek >= validWeek,
    ),
  };
};

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

// A step that jumps around the list (so the category changes) but still
// visits every tip once before any tip repeats.
const strideFor = length => {
  for (let step = 7; step < length + 7; step += 1) {
    if (gcd(step, length) === 1) {
      return step % length || 1;
    }
  }
  return 1;
};

const withSource = item => ({
  ...item,
  source: PREGNANCY_TIP_SOURCE.name,
  sourceUrl: PREGNANCY_TIP_SOURCE.url,
});

// Home card: a new tip every TIP_ROTATION_MINUTES. Every tip for the week is
// shown once before any repeats, and two slots in a row never show the same.
export const getRotatingPregnancyTip = (week, now = new Date()) => {
  const {validWeek, tips} = tipsForWeek(week);
  const localMinutes =
    Math.floor(now.getTime() / 60000) - now.getTimezoneOffset();
  const slot = Math.floor(localMinutes / TIP_ROTATION_MINUTES);
  const index = ((slot + validWeek) * strideFor(tips.length)) % tips.length;
  return withSource(tips[index]);
};

// Daily tip notification: one tip per calendar day.
export const getDailyPregnancyTip = (week, today = new Date()) => {
  const {validWeek, tips} = tipsForWeek(week);
  const normalizedDate = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const dayIndex = Math.floor(normalizedDate.getTime() / (24 * 60 * 60 * 1000));
  return withSource(tips[(dayIndex + validWeek) % tips.length]);
};
