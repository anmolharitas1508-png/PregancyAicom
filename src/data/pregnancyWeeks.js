// Medical content must be reviewed by a doctor before release.
const weekContent = [
  {
    title: 'Pregnancy dating begins',
    size: 'not measurable yet',
    length: 'Not measurable',
    weight: 'Not measurable',
    development: [
      'Pregnancy weeks are counted from the last period.',
      'Conception usually has not happened yet.',
    ],
    tips: [
      'Ask your care team which supplements are right for you.',
      'Keep a note of questions for your next visit.',
    ],
  },
  {
    title: 'Getting ready for ovulation',
    size: 'not measurable yet',
    length: 'Not measurable',
    weight: 'Not measurable',
    development: [
      'The body may be approaching ovulation.',
      'The timing of ovulation varies from person to person.',
    ],
    tips: [
      'Follow the health guidance that is right for you.',
      'Avoid smoking and ask for help to stop if needed.',
    ],
  },
  {
    title: 'Fertilization may happen',
    size: 'a poppy seed',
    length: 'Under 1 mm',
    weight: 'Under 1 g',
    development: [
      'Fertilization may occur around this time.',
      'The fertilized egg begins dividing as it travels.',
    ],
    tips: [
      'Drink water regularly throughout the day.',
      'Contact a clinician with questions about medicines.',
    ],
  },
  {
    title: 'Early cells settle in',
    size: 'a poppy seed',
    length: 'About 2 mm',
    weight: 'Under 1 g',
    development: [
      'The early cell group may attach to the uterus.',
      'Structures that support pregnancy begin forming.',
    ],
    tips: [
      'Arrange prenatal care when you are ready.',
      'Rest when you need to and keep up regular meals.',
    ],
  },
  {
    title: 'Early structures form',
    size: 'a sesame seed',
    length: 'About 2 mm',
    weight: 'Under 1 g',
    development: [
      'The neural tube begins to form.',
      'Early heart and brain structures are developing.',
    ],
    tips: [
      'Ask your clinician about folic acid and prenatal vitamins.',
      'Check before starting or stopping any medicine.',
    ],
  },
  {
    title: 'Small buds appear',
    size: 'a lentil',
    length: 'About 6 mm',
    weight: 'Under 1 g',
    development: [
      'Tiny limb buds begin to appear.',
      'Early facial and circulation structures develop.',
    ],
    tips: [
      'Keep your first prenatal appointment if scheduled.',
      'Seek urgent care for severe or worrying symptoms.',
    ],
  },
  {
    title: 'Early features develop',
    size: 'a blueberry',
    length: 'About 1 cm',
    weight: 'Under 1 g',
    development: [
      'The head is large compared with the body.',
      'Early arm and leg areas continue to grow.',
    ],
    tips: [
      'Choose nourishing foods that work for you.',
      'Ask your care team about symptoms that concern you.',
    ],
  },
  {
    title: 'Hands and feet take shape',
    size: 'a raspberry',
    length: 'About 1.6 cm',
    weight: 'About 1 g',
    development: [
      'Hands and feet continue to form.',
      'Major organs and body systems are developing.',
    ],
    tips: [
      'Take breaks and rest when you feel tired.',
      'Keep a list of medicines to discuss at your visit.',
    ],
  },
  {
    title: 'Movement begins',
    size: 'a cherry',
    length: 'About 2.3 cm',
    weight: 'About 2 g',
    development: [
      'The embryo is now called a fetus.',
      'Small movements may begin but are not usually felt.',
    ],
    tips: [
      'Book or keep routine prenatal care visits.',
      'Ask before using over-the-counter medicines.',
    ],
  },
  {
    title: 'Small details appear',
    size: 'a strawberry',
    length: 'About 3 cm',
    weight: 'About 4 g',
    development: [
      'Fingers, toes, and facial features are forming.',
      'Movement remains too small to feel.',
    ],
    tips: [
      'Try gentle movement if your clinician says it is suitable.',
      'Reach out for support if nausea affects eating or drinking.',
    ],
  },
  {
    title: 'Joints can move',
    size: 'a fig',
    length: 'About 4 cm',
    weight: 'About 7 g',
    development: [
      'Arms and legs can bend at developing joints.',
      'The head remains large as the body grows.',
    ],
    tips: [
      'Keep water nearby, especially if you feel unwell.',
      'Talk with your care team about any ongoing symptoms.',
    ],
  },
  {
    title: 'Reflexes develop',
    size: 'a lime',
    length: 'About 5.5 cm',
    weight: 'About 14 g',
    development: [
      'The fetus may open and close its hands.',
      'Organs and muscles continue to mature.',
    ],
    tips: [
      'Write down questions before prenatal appointments.',
      'Choose rest and activity that feel comfortable.',
    ],
  },
  {
    title: 'The first trimester ends',
    size: 'a peach',
    length: 'About 7.5 cm',
    weight: 'About 23 g',
    development: [
      'The head begins to look more proportionate.',
      'Vocal cord structures begin to form.',
    ],
    tips: [
      'Ask your care team what to expect at upcoming visits.',
      'Follow the nutrition advice given for your needs.',
    ],
  },
  {
    title: 'A new trimester begins',
    size: 'a lemon',
    length: 'About 8.5 cm',
    weight: 'About 43 g',
    development: [
      'Fine hair and skin features begin developing.',
      'The fetus continues to move, usually too subtly to feel.',
    ],
    tips: [
      'Keep attending scheduled prenatal checkups.',
      'Ask your clinician about safe activity for you.',
    ],
  },
  {
    title: 'More movement',
    size: 'an apple',
    length: 'About 10 cm',
    weight: 'About 70 g',
    development: [
      'The limbs move more purposefully.',
      'The lungs and other organs keep developing.',
    ],
    tips: [
      'Wear comfortable shoes and take breaks as needed.',
      'Bring new symptoms or concerns to your clinician.',
    ],
  },
  {
    title: 'Features become clearer',
    size: 'an avocado',
    length: 'About 12 cm',
    weight: 'About 100 g',
    development: [
      'Facial features continue to develop.',
      'The fetus may respond to light while eyelids stay closed.',
    ],
    tips: [
      'Ask your care team about upcoming screening tests.',
      'Keep a steady routine of meals and hydration.',
    ],
  },
  {
    title: 'Protective layers form',
    size: 'a pear',
    length: 'About 13 cm',
    weight: 'About 140 g',
    development: [
      'A protective coating begins covering the skin.',
      'Bones continue developing.',
    ],
    tips: [
      'Use gentle stretching only if it feels comfortable.',
      'Discuss sleep or comfort concerns at your visit.',
    ],
  },
  {
    title: 'Hearing develops',
    size: 'a bell pepper',
    length: 'About 14 cm',
    weight: 'About 190 g',
    development: [
      'Fine hair covers parts of the body.',
      'Hearing structures continue to develop.',
    ],
    tips: [
      'Rest in a comfortable position when possible.',
      'Ask your clinician about any new aches or pains.',
    ],
  },
  {
    title: 'Growing stronger',
    size: 'a mango',
    length: 'About 15 cm',
    weight: 'About 240 g',
    development: [
      'Movements become stronger over time.',
      'Unique fingerprints are forming.',
    ],
    tips: [
      'When movement becomes familiar, note what is usual for you.',
      'Contact your care team if you have concerns about movement.',
    ],
  },
  {
    title: 'Halfway milestone',
    size: 'a banana',
    length: 'About 26 cm',
    weight: 'About 300 g',
    development: [
      'The fetus may respond to familiar sounds.',
      'Brain areas linked with the senses continue to develop.',
    ],
    tips: [
      'Ask your care team about the mid-pregnancy scan.',
      'Take short breaks to change position during the day.',
    ],
  },
  {
    title: 'More coordinated movement',
    size: 'a carrot',
    length: 'About 27 cm',
    weight: 'About 360 g',
    development: [
      'Arm and leg movements become more coordinated.',
      'The fetus continues to grow and gain weight.',
    ],
    tips: [
      'Follow your clinician’s advice about movement tracking.',
      'Share any changes that worry you with your care team.',
    ],
  },
  {
    title: 'Senses keep developing',
    size: 'a coconut',
    length: 'About 28 cm',
    weight: 'About 430 g',
    development: [
      'The fetus may hear sounds from inside the body.',
      'The hands can touch nearby parts of the body.',
    ],
    tips: [
      'Keep water available throughout the day.',
      'Ask about support for back or pelvic discomfort.',
    ],
  },
  {
    title: 'Steady growth',
    size: 'a grapefruit',
    length: 'About 29 cm',
    weight: 'About 500 g',
    development: [
      'Body fat gradually begins to increase.',
      'Movement may feel stronger, though it varies.',
    ],
    tips: [
      'Take breaks and elevate your feet if comfortable.',
      'Keep your next prenatal visit on the calendar.',
    ],
  },
  {
    title: 'Lungs continue to mature',
    size: 'an ear of corn',
    length: 'About 30 cm',
    weight: 'About 600 g',
    development: [
      'Lung structures continue developing.',
      'The brain and nervous system keep maturing.',
    ],
    tips: [
      'Ask your clinician about symptoms that need prompt care.',
      'Choose comfortable, gentle activity when appropriate.',
    ],
  },
  {
    title: 'More body fat',
    size: 'a rutabaga',
    length: 'About 35 cm',
    weight: 'About 660 g',
    development: [
      'The skin becomes less wrinkled as fat develops.',
      'The fetus responds to sounds and movement.',
    ],
    tips: [
      'Plan regular breaks during long periods of standing.',
      'Discuss any sleep difficulties with your care team.',
    ],
  },
  {
    title: 'Practice breathing',
    size: 'a scallion',
    length: 'About 36 cm',
    weight: 'About 760 g',
    development: [
      'The lungs begin producing surfactant.',
      'The fetus practices breathing motions.',
    ],
    tips: [
      'Keep following your personalized prenatal plan.',
      'Ask for help if daily tasks become uncomfortable.',
    ],
  },
  {
    title: 'Eyes can open',
    size: 'a cauliflower',
    length: 'About 37 cm',
    weight: 'About 875 g',
    development: [
      'The eyelids may open and close.',
      'The brain continues rapid development.',
    ],
    tips: [
      'Notice your usual movement pattern and raise concerns.',
      'Keep snacks and water available if helpful.',
    ],
  },
  {
    title: 'Third trimester begins',
    size: 'an eggplant',
    length: 'About 38 cm',
    weight: 'About 1 kg',
    development: [
      'The fetus may begin turning head-down.',
      'The brain and lungs continue maturing.',
    ],
    tips: [
      'Ask your care team what to expect in this trimester.',
      'Discuss a birth and support plan at your visits.',
    ],
  },
  {
    title: 'Space gets snug',
    size: 'a butternut squash',
    length: 'About 39 cm',
    weight: 'About 1.15 kg',
    development: [
      'The fetus grows and has less room to move.',
      'Movements may feel more like rolls or pushes.',
    ],
    tips: [
      'Call your care team if movement changes concern you.',
      'Try pillows or position changes for comfort.',
    ],
  },
  {
    title: 'Brain grows quickly',
    size: 'a cabbage',
    length: 'About 40 cm',
    weight: 'About 1.3 kg',
    development: [
      'The brain continues growing and maturing.',
      'The fetus practices regulating body temperature.',
    ],
    tips: [
      'Keep prenatal appointments and ask your questions.',
      'Seek urgent care for severe or emergency symptoms.',
    ],
  },
  {
    title: 'Sleep and wake cycles',
    size: 'a coconut',
    length: 'About 41 cm',
    weight: 'About 1.5 kg',
    development: [
      'Sleep and awake periods may become clearer.',
      'The nervous system keeps processing sounds and touch.',
    ],
    tips: [
      'Rest when you can and accept help if offered.',
      'Talk to your care team about swelling or discomfort.',
    ],
  },
  {
    title: 'Organs keep maturing',
    size: 'a jicama',
    length: 'About 42 cm',
    weight: 'About 1.7 kg',
    development: [
      'Most organs are formed and continue maturing.',
      'The lungs and brain are still developing.',
    ],
    tips: [
      'Ask about your care team’s plan for upcoming visits.',
      'Keep a list of important phone numbers close by.',
    ],
  },
  {
    title: 'Bones continue to strengthen',
    size: 'a pineapple',
    length: 'About 44 cm',
    weight: 'About 1.9 kg',
    development: [
      'Bones continue to harden.',
      'The skull remains flexible for birth.',
    ],
    tips: [
      'Prepare questions about labor and birth options.',
      'Choose rest and activity that feel safe and comfortable.',
    ],
  },
  {
    title: 'Protective coating thickens',
    size: 'a cantaloupe',
    length: 'About 45 cm',
    weight: 'About 2.1 kg',
    development: [
      'A protective coating covers the skin.',
      'The fetus continues gaining weight.',
    ],
    tips: [
      'Review when to contact your care team.',
      'Keep your planned prenatal checkups.',
    ],
  },
  {
    title: 'Getting ready for birth',
    size: 'a honeydew melon',
    length: 'About 46 cm',
    weight: 'About 2.4 kg',
    development: [
      'The brain continues growing.',
      'The lungs and other systems keep maturing.',
    ],
    tips: [
      'Make a plan for getting to your birth location.',
      'Ask your clinician about signs of labor.',
    ],
  },
  {
    title: 'Final growth continues',
    size: 'a romaine lettuce',
    length: 'About 47 cm',
    weight: 'About 2.6 kg',
    development: [
      'Fine hair may begin to shed.',
      'The fetus continues final growth and maturation.',
    ],
    tips: [
      'Keep your care team’s contact details handy.',
      'Rest and ask for help with tasks when needed.',
    ],
  },
  {
    title: 'Full-term period begins',
    size: 'a bunch of Swiss chard',
    length: 'About 49 cm',
    weight: 'About 2.9 kg',
    development: [
      'The fetus may settle lower in the pelvis.',
      'Growth and organ maturation continue.',
    ],
    tips: [
      'Follow your clinician’s guidance about movement.',
      'Call your care team with questions about labor signs.',
    ],
  },
  {
    title: 'Almost there',
    size: 'a leek',
    length: 'About 50 cm',
    weight: 'About 3.1 kg',
    development: [
      'The fetus continues gaining weight.',
      'Labor timing differs for each pregnancy.',
    ],
    tips: [
      'Keep your birth plan flexible and supported.',
      'Seek care promptly if you have urgent concerns.',
    ],
  },
  {
    title: 'Due date is approaching',
    size: 'a small watermelon',
    length: 'About 51 cm',
    weight: 'About 3.3 kg',
    development: [
      'The fetus continues preparing for birth.',
      'A due date is an estimate, not a deadline.',
    ],
    tips: [
      'Keep following your care team’s monitoring plan.',
      'Ask who to call if labor begins.',
    ],
  },
  {
    title: 'Estimated due-date week',
    size: 'a small pumpkin',
    length: 'About 51 cm',
    weight: 'About 3.4 kg',
    development: [
      'The fetus is continuing to grow and mature.',
      'The timing of birth varies around the due date.',
    ],
    tips: [
      'Stay in touch with your care team for next steps.',
      'Seek urgent local care for severe symptoms or emergencies.',
    ],
  },
];

export const PREGNANCY_WEEKS = weekContent.map((content, index) => {
  const week = index + 1;
  return {
    week,
    trimester: week <= 13 ? 1 : week <= 27 ? 2 : 3,
    ...content,
  };
});

export const getPregnancyWeek = week =>
  PREGNANCY_WEEKS[Math.min(40, Math.max(1, Math.floor(week))) - 1];
