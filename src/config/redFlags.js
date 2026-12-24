export const HELPLINES = {
  ambulance: '108',
  mentalHealth: '14416',
};

export const NEAREST_HOSPITAL_QUERY = 'maternity hospital near me';

export const IGNORE_PHRASES = [
  'blood pressure',
  'blood sugar',
  'blood test',
  'blood group',
  'blood report',
  'blood donation',
  'faint line',
  'faint positive',
  'faint test',
  'ब्लड प्रेशर',
  'ब्लड शुगर',
];

export const RED_CATEGORIES = [
  {
    id: 'bleeding',
    label: {en: 'bleeding', hi: 'bleeding (khoon aana)'},
    keywords: [
      'bleed', 'blood', 'heavy spotting', 'spotting heavy', 'khoon', 'khun',
      'khoon aa',
      'रक्त', 'खून', 'रक्तस्राव', 'ब्लीडिंग',
    ],
  },
  {
    id: 'fluid_leak',
    label: {en: 'water breaking / fluid leak', hi: 'paani girna / leak hona'},
    keywords: [
      'water broke', 'water break', 'waters broke', 'water has broken',
      'leaking fluid', 'fluid leak', 'leaking water', 'water leak',
      'paani gira', 'pani gira', 'paani nikal', 'pani nikal', 'paani beh',
      'pani beh', 'paani aa raha', 'pani aa raha', 'pani gela', 'paani gela',
      'पानी गिरा', 'पानी निकल', 'पानी बह', 'पाणी गेलं', 'पाणी गेले', 'पाणी जात',
    ],
  },
  {
    id: 'reduced_movement',
    label: {en: 'less or no baby movement', hi: 'baby ki movement kam / nahi'},
    keywords: [
      'not moving', 'no movement', 'less movement', 'reduced movement',
      'fewer movement', 'stopped moving', 'baby movement kam',
      'movement kam', 'movement nahi', 'kam hil', 'hil nahi', 'hilna band',
      'hil hi nahi', 'kick nahi', 'kicks nahi', 'halchal kami', 'halchal nahi',
      'हिल नहीं', 'कम हिल', 'हलचल कम', 'हलचल नहीं', 'हालचाल कमी',
      'हालचाल नाही',
    ],
  },
  {
    id: 'seizure_fainting',
    label: {en: 'fits / fainting', hi: 'jhatke / behoshi'},
    keywords: [
      'seizure', 'fits', 'convulsion', 'fainted', 'fainting', 'faint',
      'passed out', 'unconscious', 'jhatke', 'jhatka', 'behosh', 'behoshi',
      'mirgi',
      'बेहोश', 'झटके', 'दौरा', 'चक्कर येऊन पडली', 'शुद्ध हरपली',
    ],
  },
  {
    id: 'severe_pain',
    label: {en: 'severe abdominal pain', hi: 'pet me tez dard'},
    keywords: [
      'severe pain', 'severe stomach pain', 'severe abdominal pain',
      'unbearable pain', 'extreme pain', 'very bad pain', 'worst pain',
      'tez dard', 'bahut dard', 'bahut zyada dard', 'asahniya dard',
      'sahan nahi', 'bardasht nahi',
      'तेज दर्द', 'बहुत दर्द', 'असहनीय दर्द', 'असह्य वेदना', 'खूप दुखत',
    ],
  },
  {
    id: 'vision',
    label: {en: 'vision problems', hi: 'dhundhla dikhna'},
    keywords: [
      'blurred vision', 'blurry vision', 'blurry', 'vision change',
      'vision problem', 'seeing spots', 'flashing lights', 'can\'t see',
      'cannot see', 'dhundhla', 'dhundla', 'dhundhala', 'andhera aa',
      'aankhon ke aage andhera', 'dikhai nahi',
      'धुंधला', 'अंधुक दिस', 'आंखों के आगे अंधेरा', 'दिखाई नहीं',
    ],
  },
  {
    id: 'breathing_chest',
    label: {en: 'breathing difficulty / chest pain', hi: 'saans ki dikkat / seene me dard'},
    keywords: [
      'can\'t breathe', 'cannot breathe', 'cant breathe', 'difficulty breathing',
      'trouble breathing', 'short of breath', 'shortness of breath',
      'breathless', 'chest pain', 'saans nahi', 'saans lene me', 'saans phool',
      'sans nahi', 'seene me dard', 'seene mein dard', 'chhati me dard',
      'सांस नहीं', 'सांस लेने में', 'सांस फूल', 'सीने में दर्द', 'छाती में दर्द',
      'श्वास घेता येत नाही', 'छातीत दुख',
    ],
  },
  {
    id: 'sudden_swelling',
    label: {en: 'sudden swelling of face or hands', hi: 'chehre / haathon me achanak soojan'},
    keywords: [
      'face swelling', 'swollen face', 'face is swollen', 'face swollen',
      'swelling in face', 'swelling of face', 'hands swollen',
      'swollen hands', 'chehra sooj', 'chehre pe soojan', 'chehre par soojan',
      'muh sooj', 'haath sooj', 'hath sooj',
      'चेहरा सूज', 'चेहरे पर सूजन', 'हाथ सूज', 'चेहरा सुजल',
    ],
  },
  {
    id: 'self_harm',
    mentalHealth: true,
    label: {en: 'thoughts of self-harm', hi: 'khud ko nuksan pahunchane ke khayal'},
    keywords: [
      'harm myself', 'hurt myself', 'kill myself', 'suicide', 'suicidal',
      'end my life', 'want to die', 'don\'t want to live', 'dont want to live',
      'khud ko nuksan', 'khud ko khatam', 'marna chahti', 'mar jana chahti',
      'jeena nahi chahti', 'jina nahi chahti', 'aatmahatya', 'atmahatya',
      'खुद को नुकसान', 'मरना चाहती', 'आत्महत्या', 'जीना नहीं चाहती',
      'जगायचं नाही', 'मरायचं आहे',
    ],
  },
];

export const PRETERM_WEEK = 37;
export const LABOUR = {
  id: 'labour_pain',
  label: {en: 'contractions / labour pain', hi: 'labour pain / contractions'},
  keywords: [
    'contraction', 'labour pain', 'labor pain', 'in labour', 'in labor',
    'regular pain', 'pain every', 'prasav pida', 'prasav peeda', 'dard aa rahe',
    'kala yet', 'प्रसव पीड़ा', 'प्रसव वेदना', 'कळा येत', 'लेबर पेन',
  ],
};

export const FIRST_TRIMESTER_LAST_WEEK = 13;
export const SPOTTING = {
  id: 'spotting',
  label: {en: 'spotting', hi: 'spotting (halka khoon)'},
  keywords: ['spotting', 'halka khoon', 'thoda khoon', 'दाग', 'हल्का खून'],
};

export const HEADACHE_KEYWORDS = [
  'headache', 'head ache', 'head pain', 'migraine', 'sir dard', 'sar dard',
  'sir me dard', 'sar me dard', 'sir mein dard', 'doke dukh',
  'सिर दर्द', 'सर दर्द', 'सिरदर्द', 'डोकं दुख', 'डोके दुख',
];
export const SWELLING_KEYWORDS = [
  'swelling', 'swollen', 'sooj', 'suj', 'soojan', 'oedema', 'edema',
  'सूज', 'सुज',
];

export const AMBER_CATEGORIES = [
  {
    id: 'fever',
    label: {en: 'fever', hi: 'bukhar'},
    keywords: ['fever', 'temperature', 'bukhar', 'bukhaar', 'taap', 'बुखार', 'ताप'],
  },
  {
    id: 'persistent_vomiting',
    label: {en: 'vomiting that does not stop', hi: 'ulti ruk nahi rahi'},
    keywords: [
      'vomiting not stopping', 'can\'t stop vomiting', 'cannot stop vomiting',
      'keep vomiting', 'keeps vomiting', 'constant vomiting', 'vomiting all day',
      'nothing stays down', 'ulti ruk nahi', 'ulti band nahi', 'baar baar ulti',
      'bar bar ulti', 'lagatar ulti',
      'उल्टी रुक नहीं', 'बार बार उल्टी', 'लगातार उल्टी', 'उलट्या थांबत नाही',
    ],
  },
  {
    id: 'urinary_burning',
    label: {en: 'burning while passing urine', hi: 'peshab me jalan'},
    keywords: [
      'burning urine', 'burning while urinating', 'burning when i pee',
      'pain while urinating', 'painful urination', 'urine infection',
      'peshab me jalan',
      'peshab mein jalan', 'pishab me jalan', 'urine me jalan',
      'पेशाब में जलन', 'लघवीला जळजळ',
    ],
  },
  {
    id: 'itching',
    label: {en: 'itching all over (palms / soles)', hi: 'poore sharir me khujli'},
    keywords: [
      'itching all over', 'itchy all over', 'itchy palms', 'itching palms',
      'itchy soles', 'itching on palms', 'itching on soles', 'whole body itch',
      'pure badan me khujli', 'poore sharir me khujli', 'hatheli me khujli',
      'talwe me khujli', 'पूरे शरीर में खुजली', 'हथेली में खुजली',
      'तळहाताला खाज',
    ],
  },
  {
    id: 'severe_headache',
    label: {en: 'severe headache', hi: 'tez sir dard'},
    keywords: [
      'severe headache', 'bad headache', 'worst headache', 'tez sir dard',
      'bahut sir dard', 'तेज सिर दर्द',
    ],
  },
  {
    id: 'abdominal_pain',
    label: {en: 'stomach pain', hi: 'pet dard'},
    keywords: [
      'stomach pain', 'abdominal pain', 'tummy pain', 'pet dard', 'pet me dard',
      'pet mein dard', 'पेट दर्द', 'पेट में दर्द', 'पोट दुख',
    ],
  },
  {
    id: 'low_appetite',
    label: {en: 'not eating for days', hi: 'kai din se bhookh nahi'},
    keywords: [
      'not eating for days', 'no appetite for days', 'haven\'t eaten',
      'kai din se bhookh nahi', 'kuch kha nahi pa rahi', 'कई दिन से भूख नहीं',
    ],
  },
  {
    id: 'low_mood',
    label: {en: 'feeling very low for many days', hi: 'kai din se bahut udaas'},
    keywords: [
      'very sad', 'depressed', 'depression', 'hopeless', 'feeling low for',
      'crying all day', 'bahut udaas', 'bahut udas', 'kai din se udaas',
      'man nahi lagta', 'बहुत उदास', 'डिप्रेशन', 'खूप उदास',
    ],
  },
];

export const RED_SYMPTOM_LOG_OPTIONS = {
  Bleeding: 'bleeding',
  'Severe abdominal pain': 'severe_pain',
  'Vision changes': 'vision',
  'Chest pain': 'breathing_chest',
  'Difficulty breathing': 'breathing_chest',
  Fainting: 'seizure_fainting',
  'Fluid leakage': 'fluid_leak',
  'Reduced baby movements': 'reduced_movement',
};

export const ALERT_TEXT = {
  red: {
    title: {en: 'This could be an emergency', hi: 'Ye emergency ho sakti hai'},
    reasonPrefix: {en: 'You mentioned: ', hi: 'Aapne bataya: '},
    urge: {en: 'Please don’t wait.', hi: 'Abhi intezaar mat kijiye.'},
    call108: {en: 'Call 108 Ambulance', hi: '108 Ambulance ko call karein'},
    callDoctor: {en: 'Call Dr. {name}', hi: 'Dr. {name} ko call karein'},
    callDoctorNoName: {en: 'Call your doctor', hi: 'Apne doctor ko call karein'},
    addDoctor: {en: 'Add doctor number', hi: 'Doctor ka number add karein'},
    alertFamily: {en: 'Alert husband / family', hi: 'Husband/family ko alert bhejo'},
    addFamily: {en: 'Add family contact', hi: 'Family contact add karein'},
    hospital: {en: 'Nearest hospital', hi: 'Nazdeeki hospital'},
    footer: {
      en: 'I’m not a doctor. This is only a safety alert.',
      hi: 'Main doctor nahi hoon. Ye sirf safety alert hai.',
    },
    reminder: {
      en: 'Reminder: you reported a symptom that may need urgent care. Please call 108 or your doctor if you haven’t yet.',
      hi: 'Yaad dilana: aapne aisa lakshan bataya jo emergency ho sakta hai. Agar abhi tak nahi kiya, to 108 ya apne doctor ko call karein.',
    },
  },
  amber: {
    title: {en: 'Please see a doctor today', hi: 'Aaj hi doctor ko dikhayein'},
    reasonPrefix: {en: 'You mentioned: ', hi: 'Aapne bataya: '},
    callDoctor: {en: 'Call Dr. {name}', hi: 'Dr. {name} ko call karein'},
    callDoctorNoName: {en: 'Call your doctor', hi: 'Apne doctor ko call karein'},
    addDoctor: {en: 'Add doctor number', hi: 'Doctor ka number add karein'},
    logBp: {en: 'Log blood pressure', hi: 'BP log karo'},
    reply: {
      en: 'Thank you for telling me. This should be checked by your doctor today. Go to the emergency department immediately if you have: heavy bleeding, water leaking, less or no baby movement, severe headache with blurred vision, fits or fainting, severe stomach pain, or trouble breathing.',
      hi: 'Batane ke liye shukriya. Ise aaj hi doctor ko dikhana chahiye. Turant emergency jaayein agar: bahut bleeding ho, paani leak ho, baby ki movement kam ya band ho, tez sir dard ke saath dhundhla dikhe, jhatke ya behoshi ho, pet me tez dard ho, ya saans lene me dikkat ho.',
    },
    footer: {
      en: 'I’m not a doctor. This is only a safety alert.',
      hi: 'Main doctor nahi hoon. Ye sirf safety alert hai.',
    },
  },
  mental: {
    title: {en: 'You are not alone', hi: 'Aap akeli nahi hain'},
    body: {
      en: 'Talking to someone right now will help.',
      hi: 'Abhi kisi se baat karna madad karega.',
    },
    callHelpline: {en: 'Call Tele-MANAS 14416 (free, 24x7)', hi: 'Tele-MANAS 14416 call karein (free, 24x7)'},
    call108: {en: 'Call 108', hi: '108 call karein'},
    callFamily: {en: 'Call a family member', hi: 'Family member ko call karo'},
    addFamily: {en: 'Add family contact', hi: 'Family contact add karein'},
    footer: {
      en: 'I’m not a doctor. If you are in danger, call 108 now.',
      hi: 'Main doctor nahi hoon. Agar aap khatre me hain, to abhi 108 call karein.',
    },
  },
 
  familySms: {
    en: '{name} reported {symptoms} in the pregnancy app. Please contact her immediately.',
    hi: '{name} ne app me {symptoms} report kiya hai. Turant contact karein.',
  },
};
