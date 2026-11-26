const CLINICAL_MILESTONES = {
  1: {
    growth: 'Gestational age is counted from the first day of the last menstrual period (LMP); conception usually has not happened yet.',
  },
  2: {
    growth: 'Ovulation may happen around this time. The exact timing of ovulation and conception varies.',
  },
  3: {
    growth: 'Fertilization may occur and the fertilized egg begins dividing as it travels toward the uterus.',
  },
  4: {
    growth: 'The blastocyst may implant in the uterine lining; early structures that will support the pregnancy begin forming.',
    organs: 'The amniotic sac and early placental structures begin to form.',
  },
  5: {
    growth: 'Early embryo development includes formation of the neural tube and the heart tube.',
    brain: 'The neural tube, which develops into the brain and spinal cord, forms.',
    heart: 'The heart tube can pulse; the Cleveland Clinic guide describes about 110 beats per minute by the end of this week.',
  },
  6: {
    growth: 'Limb buds, early circulation, and structures that will form the eyes, ears, and mouth develop.',
    heart: 'The early heart-cell cluster may show a pulse on a vaginal ultrasound; this is an imaging finding, not something to assess at home.',
    organs: 'Early limb and facial structures take shape as circulation begins.',
  },
  7: {
    growth: 'The head remains large in proportion to the body while early cartilage begins to be replaced by bone.',
    organs: 'Early bones begin replacing soft cartilage, and external genital structures start forming.',
  },
  8: {
    growth: 'The embryo has web-like hands and feet; major organ systems are developing and the umbilical cord is formed.',
    organs: 'Major organs and body systems continue developing; the umbilical cord helps transport blood and oxygen.',
  },
  9: {
    growth: 'The embryo is now referred to as a fetus. Muscles and facial features continue developing.',
    brain: 'The head is still large relative to the body during this period of rapid development.',
    organs: 'Early teeth and taste-bud structures begin forming.',
  },
  10: {
    growth: 'Arms, hands, fingers, legs, feet, and toes are formed; nails and external ears continue developing.',
    organs: 'Fingernails, toenails, and external ear structures begin to form.',
    movement: 'The limbs are formed, but movement is generally too subtle for a pregnant person to feel.',
  },
  11: {
    growth: 'The fetus can make small movements such as opening and closing its fists and mouth.',
    movement: 'Joints including knees, elbows, and ankles can move; these movements are usually not felt yet.',
  },
  12: {
    growth: 'Organs, limbs, bones, and muscles are present and continue maturing.',
    organs: 'Circulatory, digestive, and urinary systems are working; the liver produces bile.',
    movement: 'The fetus drinks and passes amniotic fluid.',
  },
  13: {
    growth: 'Vocal cords form and the head begins becoming more proportionate to the body.',
    brain: 'Head and brain growth continue as body proportions change.',
    organs: 'Vocal cords begin forming.',
  },
  14: {
    growth: 'Skin thickens, fine hair begins to grow, and fingerprints start forming.',
    organs: 'External genital structures are developed, though ultrasound visibility depends on timing and clinical factors.',
  },
  15: {
    growth: 'Some structures, including the intestines and ears, move toward their later positions.',
    organs: 'The lungs continue developing; the fetus moves amniotic fluid in and out of the airways as practice.',
    movement: 'More purposeful movements may occur, although they may not be felt.',
  },
  16: {
    growth: 'The lips and ears are developed enough for responses to sound; the fetus can react to light.',
    brain: 'Responses to light are possible even while the eyelids are closed.',
    movement: 'The fetus may turn away from light.',
  },
  17: {
    growth: 'The fetus begins adding fat beneath the skin, which is still thin.',
    organs: 'Vernix, a protective coating, covers the skin.',
  },
  18: {
    growth: 'Lanugo, fine hair, covers the fetus and may help protect the skin.',
    organs: 'A sleep-wake pattern may be developing; loud sounds may wake the fetus.',
    movement: 'Movement continues, but when it is first felt varies.',
  },
  19: {
    growth: 'The fetus grows stronger and may hiccup; fingerprints are unique.',
    movement: 'Many people begin feeling movement around this stage, but timing varies.',
  },
  20: {
    growth: 'Fingernails continue growing and the brain areas associated with the senses begin developing.',
    brain: 'Brain regions associated with the five senses begin developing.',
  },
  21: {
    growth: 'Limb movements become more coordinated and frequent.',
    organs: 'Bone marrow contributes to blood-cell production.',
    movement: 'The fetus moves its limbs frequently.',
  },
  22: {
    growth: 'The fetus can grasp and touch nearby structures, including its ears or umbilical cord.',
    movement: 'The fetus can hear internal sounds such as the pregnant person’s heartbeat and breathing.',
  },
  23: {
    growth: 'The fetus begins adding body fat more rapidly.',
    organs: 'Body fat continues accumulating as development proceeds.',
  },
  24: {
    growth: 'Lung development continues; the cited guide notes the lungs are not yet mature enough to function outside the uterus.',
    organs: 'The lungs continue maturing.',
  },
  25: {
    growth: 'Additional body fat makes the skin appear less wrinkled.',
    brain: 'The nervous system is rapidly maturing.',
  },
  26: {
    growth: 'Pigment production begins and the lungs start producing surfactant.',
    organs: 'Lung surfactant production begins; surfactant helps the lungs function after birth.',
  },
  27: {
    growth: 'The fetus can open and blink its eyes; eyelashes are present.',
    movement: 'Eye opening and blinking are new visible movement milestones.',
  },
  28: {
    growth: 'The fetus may begin turning head-down, though position varies.',
    movement: 'Position changes may occur as space becomes more limited.',
  },
  29: {
    growth: 'As the fetus grows and has less room, movements may feel more like pokes.',
    movement: 'The character of movement may feel different as available space decreases.',
  },
  30: {
    growth: 'The brain continues growing and the fetus can regulate body temperature.',
    brain: 'Brain growth and maturation accelerate.',
    organs: 'The fetus increasingly regulates its own body heat.',
  },
  31: {
    growth: 'The fetus processes more information and stimuli; sleep and awake periods may become more distinct.',
    brain: 'The brain continues maturing and processing stimuli.',
    movement: 'Sleep-wake patterns may become more noticeable.',
  },
  32: {
    growth: 'The skin is no longer translucent; most organs are well formed, while the brain and lungs continue maturing.',
    brain: 'Brain development continues.',
    organs: 'Most organs are well formed; lungs continue maturing.',
  },
  33: {
    growth: 'Bones continue hardening while the skull remains more flexible.',
    organs: 'The skull bones remain flexible to support birth through the birth canal.',
  },
  34: {
    growth: 'The protective vernix coating on the skin becomes thicker.',
    organs: 'Vernix continues protecting the skin.',
  },
  35: {
    growth: 'The brain continues growing as the fetus prepares for birth.',
    brain: 'Brain growth continues through late pregnancy.',
  },
  36: {
    growth: 'Lanugo is shed and hair may be present on the head.',
    organs: 'The fetus continues final growth and maturation.',
  },
  37: {
    growth: 'Toenails reach the ends of the toes; the fetus may descend into the pelvis.',
    movement: 'The fetus may move lower into the pelvis as birth approaches.',
  },
  38: {
    growth: 'The fetus continues gaining weight as it approaches birth; the cited guide describes rapid late-pregnancy weight gain.',
  },
  39: {
    growth: 'This is within the full-term period described by the Cleveland Clinic guide.',
    organs: 'Growth and maturation continue; timing of labor varies.',
  },
  40: {
    growth: 'This is the estimated due-date week for a 40-week pregnancy; the due date is an estimate.',
    organs: 'Development continues while awaiting labor.',
  },
  41: {
    growth: 'The Cleveland Clinic classifies 41 weeks as late-term. Follow your care team’s monitoring and follow-up plan.',
  },
  42: {
    growth: 'The Cleveland Clinic classifies 42 weeks and later as post-term. Contact your care team for individualized monitoring and next steps.',
  },
};

const MONTH_END_CHECKPOINTS = {
  4: {
    fruit: 'a poppy seed',
    length: '2 mm',
    sourceLength: '2 mm',
    weight: null,
    sourceWeight: null,
  },
  8: {
    fruit: 'a black bean',
    length: '1.3–2.5 cm',
    sourceLength: '0.5–1 in',
    weight: null,
    sourceWeight: null,
  },
  12: {
    fruit: 'a plum',
    length: '6.4–7.6 cm',
    sourceLength: '2.5–3 in',
    weight: null,
    sourceWeight: null,
  },
  16: {
    fruit: 'an avocado',
    length: '12.7 cm',
    sourceLength: '5 in',
    weight: 'about 113 g',
    sourceWeight: 'about 4 oz',
  },
  20: {
    fruit: null,
    length: '22.9–25.4 cm',
    sourceLength: '9–10 in',
    weight: 'about 454 g',
    sourceWeight: 'about 1 lb',
  },
  24: {
    fruit: null,
    length: 'about 30.5 cm',
    sourceLength: 'about 12 in',
    weight: 'about 0.9 kg',
    sourceWeight: 'about 2 lb',
  },
  28: {
    fruit: null,
    length: '35.6–38.1 cm',
    sourceLength: '14–15 in',
    weight: 'about 0.9–1.4 kg',
    sourceWeight: '2–3 lb',
  },
  32: {
    fruit: null,
    length: '43.2–45.7 cm',
    sourceLength: '17–18 in',
    weight: 'up to about 2.3 kg',
    sourceWeight: 'up to 5 lb',
  },
  36: {
    fruit: null,
    length: '43.2–48.3 cm',
    sourceLength: '17–19 in',
    weight: 'about 2.7–3.2 kg',
    sourceWeight: '6–7 lb',
  },
  40: {
    fruit: null,
    length: '45.7–50.8 cm',
    sourceLength: '18–20 in',
    weight: 'about 3.2–4.1 kg',
    sourceWeight: '7–9 lb',
  },
};

export const BABY_DEVELOPMENT_SOURCES = [
  {
    name: 'Cleveland Clinic — Fetal Development',
    url: 'https://my.clevelandclinic.org/health/articles/7247-fetal-development-stages-of-growth',
    reviewed: 'Medically reviewed March 19, 2024',
  },
  {
    name: 'NHS — Week-by-week guide to pregnancy',
    url: 'https://www.nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy/',
  },
];

const maternalNotes = week => {
  if (week <= 2) {
    return 'Pregnancy dating starts at the first day of the last menstrual period; conception may not have happened yet.';
  }
  if (week <= 8) {
    return 'Early pregnancy symptoms such as nausea or fatigue can occur, but symptoms vary from person to person.';
  }
  if (week <= 12) {
    return 'Some people find early symptoms begin to ease; others continue to experience them.';
  }
  if (week <= 16) {
    return 'Some people begin showing during this stage. Body changes and timing vary.';
  }
  if (week <= 20) {
    return 'Some people begin noticing fetal movement in this stage. When movement is first felt varies.';
  }
  if (week <= 28) {
    return 'Movement and other sensations vary. Follow your care team’s advice for questions or concerns.';
  }
  if (week <= 36) {
    return 'As the fetus grows, movement may feel different. Contact your care team about concerns or changes.';
  }
  return 'Labor timing varies and the due date is an estimate. Follow your healthcare professional’s plan.';
};

const trimesterForWeek = week =>
  week <= 13 ? 'First' : week <= 27 ? 'Second' : 'Third';

export const getBabyDevelopmentForWeek = week => {
  if (!Number.isInteger(week) || week < 1) {
    return null;
  }

  const supportedWeek = Math.min(week, 42);
  return {
    week: supportedWeek,
    trimester: trimesterForWeek(supportedWeek),
    growth:
      CLINICAL_MILESTONES[supportedWeek]?.growth ||
      'The cited clinical guide does not list a separate milestone for this week.',
    brain: CLINICAL_MILESTONES[supportedWeek]?.brain || null,
    heart: CLINICAL_MILESTONES[supportedWeek]?.heart || null,
    organs: CLINICAL_MILESTONES[supportedWeek]?.organs || null,
    movement: CLINICAL_MILESTONES[supportedWeek]?.movement || null,
    motherMayNotice: maternalNotes(supportedWeek),
    measurement: MONTH_END_CHECKPOINTS[supportedWeek] || null,
  };
};

export const BABY_DEVELOPMENT_WEEKS = Array.from(
  {length: 42},
  (_, index) => getBabyDevelopmentForWeek(index + 1),
);
