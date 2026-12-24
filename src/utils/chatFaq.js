// Offline pregnancy FAQ for the chat screen. No network, no AI: the question is
// matched against topic keywords (English, Hinglish and Hindi) and the topic
// with the most matches answers. Red-flag triage (src/utils/triage.js) still
// runs before this and handles emergencies.
//
// Replies are general education only: no diagnosis, no medicine doses.
import {getBabyDevelopmentForWeek} from '../data/babyDevelopmentData';

const normalize = text =>
  String(text || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Latin keywords match at the start of a word ("vomit" → "vomiting");
// Devanagari keywords match anywhere.
const matchesKeyword = (text, keyword) =>
  /[a-z]/.test(keyword)
    ? new RegExp(`(^|[^a-z0-9])${escapeRegExp(keyword)}`).test(text)
    : text.includes(keyword);

const DOCTOR_NOTE = {
  en: 'If something feels wrong or you are unsure, check with your doctor or midwife.',
  hi: 'Agar kuch theek na lage ya shak ho, to apne doctor se zaroor baat karein.',
};

// Order matters only for ties: more specific topics come first.
const TOPICS = [
  {
    id: 'foodsToAvoid',
    keywords: [
      'avoid', 'not eat', "shouldn't eat", 'should not eat', 'unsafe food',
      'raw', 'papaya', 'pineapple', 'alcohol', 'sharab', 'nahi khana',
      'nahi khani', 'parhez', 'mercury', 'sushi', 'परहेज', 'नहीं खाना', 'पपीता',
    ],
    en: 'Foods commonly advised against in pregnancy:\n• Alcohol – no amount is known to be safe\n• Raw or undercooked meat, eggs and seafood\n• Unpasteurised milk and cheese made from it\n• High-mercury fish such as shark, swordfish and king mackerel\n• Too much caffeine (see the caffeine tip)\n• Many doctors in India also advise avoiding unripe or semi-ripe papaya\n\nWash fruits and vegetables well and eat freshly cooked food.',
    hi: 'Pregnancy mein aam taur par in cheezon se bachne ki salah di jaati hai:\n• Sharab – koi bhi matra safe nahi maani jaati\n• Kachcha ya adhpaka meat, anda aur seafood\n• Bina ubla (unpasteurised) doodh aur usse bana paneer/cheese\n• Zyada mercury wali machhli jaise shark, swordfish\n• Bahut zyada caffeine (chai/coffee)\n• Kaccha ya adhpaka papita\n\nFal aur sabziyan achchhi tarah dhoyein aur taaza paka khana khayein.',
  },
  {
    id: 'caffeine',
    keywords: ['caffeine', 'coffee', 'tea', 'chai', 'cola', 'energy drink', 'कॉफी', 'चाय'],
    en: 'Caffeine is generally advised to stay under 200 mg a day in pregnancy. Roughly, that is about 2 mugs of instant coffee, or 1 mug of filter coffee, or 2–3 cups of tea. Remember cola, energy drinks and chocolate also contain caffeine. Energy drinks are best avoided.',
    hi: 'Pregnancy mein caffeine din mein 200 mg se kam rakhne ki salah di jaati hai. Yeh lagbhag 2 mug instant coffee, ya 1 mug filter coffee, ya 2–3 cup chai ke barabar hai. Cola, energy drink aur chocolate mein bhi caffeine hota hai. Energy drink se bachein.',
  },
  {
    id: 'nausea',
    keywords: [
      'nausea', 'vomit', 'morning sickness', 'sick', 'throw up', 'ulti',
      'ulati', 'jee machla', 'ji machla', 'ghabrahat', 'उल्टी', 'मतली', 'जी मचल',
    ],
    en: 'Nausea and vomiting are very common, especially in the first trimester, and often ease by weeks 16–20.\n• Eat small meals often; do not let your stomach get empty\n• Dry snacks like crackers or toast in the morning can help\n• Sip water through the day\n• Ginger, cold foods and avoiding strong smells help some people\n• Rest when you can\n\nContact your doctor if you cannot keep any food or fluids down, feel dizzy, pass very little urine, or are losing weight.',
    hi: 'Ulti aur jee machlana pregnancy mein bahut aam hai, khaaskar pehli trimester mein, aur aksar 16–20 hafte tak kam ho jaata hai.\n• Thoda-thoda khana baar-baar khayein, pet khaali na rakhein\n• Subah sookha snack jaise biscuit ya toast madad karta hai\n• Din bhar thoda-thoda paani piyein\n• Adrak, thanda khana aur tez gandh se door rehna kuch logon ko madad karta hai\n• Jitna ho sake aaram karein\n\nAgar khana ya paani bilkul na ruke, chakkar aaye, peshab bahut kam ho ya wazan ghat raha ho, to doctor se sampark karein.',
  },
  {
    id: 'heartburn',
    keywords: [
      'heartburn', 'acidity','indigestion', 'gas', 'bloat', 'jalan',
      'khatti dakar', 'dakar', 'एसिडिटी', 'जलन', 'गैस',
    ],
    en: 'Heartburn and acidity are common as pregnancy hormones relax the stomach valve and the baby presses upward.\n• Eat smaller meals and eat slowly\n• Avoid lying down for 2–3 hours after eating\n• Spicy, fried and fatty foods can make it worse\n• Raise the head end of your bed a little\n\nAsk your doctor before taking any antacid.',
    hi: 'Pregnancy mein acidity aur seene mein jalan aam hai, kyunki hormones aur badhta baby pet par dabaav daalte hain.\n• Chhote meal lein aur dheere khayein\n• Khane ke 2–3 ghante baad tak let-te nahi\n• Masaledaar, tala hua aur bhaari khana kam karein\n• Bistar ka sir wala hissa thoda ooncha rakhein\n\nKoi bhi antacid lene se pehle doctor se poochhein.',
  },
  {
    id: 'constipation',
    keywords: ['constipat', 'kabz', 'qabz', 'potty', 'motion', 'कब्ज'],
    en: 'Constipation is common in pregnancy.\n• Eat more fibre: fruits, vegetables, whole grains, dal\n• Drink plenty of water\n• Stay active, a daily walk helps\n• Iron tablets can cause it; do not stop them yourself, mention it to your doctor\n\nAsk your doctor before taking any laxative.',
    hi: 'Pregnancy mein kabz hona aam hai.\n• Fibre zyada lein: fal, sabzi, saabut anaaj, dal\n• Bharpoor paani piyein\n• Active rahein, roz thoda walk karein\n• Iron ki goli se bhi kabz ho sakti hai; khud se band na karein, doctor ko batayein\n\nKoi bhi laxative lene se pehle doctor se poochhein.',
  },
  {
    id: 'backPain',
    keywords: [
      'back pain', 'backache', 'back ache', 'lower back', 'kamar', 'peeth',
      'pith dard', 'कमर', 'पीठ',
    ],
    en: 'Mild back pain is common as your body changes and ligaments loosen.\n• Keep good posture and avoid standing for long periods\n• Bend your knees when lifting, and avoid heavy lifting\n• Wear flat, supportive footwear\n• Sleep on your side with a pillow between your knees\n• Gentle stretching, prenatal yoga or a warm (not hot) compress may help\n\nContact your doctor if the pain is severe, comes in waves, or comes with bleeding, fever or pain while passing urine.',
    hi: 'Halka kamar dard pregnancy mein aam hai kyunki sharir badal raha hota hai.\n• Seedha baithein aur der tak khade rehne se bachein\n• Kuch uthate waqt ghutne modein, bhaari saamaan na uthayein\n• Flat aur aaramdayak chappal/joote pehnein\n• Karwat lekar soyein, ghutno ke beech takiya rakhein\n• Halki stretching, prenatal yoga ya gungune sek se aaram mil sakta hai\n\nAgar dard bahut tez ho, lehron mein aaye, ya saath mein bleeding, bukhaar ya peshab mein jalan ho, to doctor se sampark karein.',
  },
  {
    id: 'legCramps',
    keywords: ['cramp', 'leg pain', 'calf', 'pair dard', 'pair mein dard', 'nas chadh', 'नस', 'ऐंठन'],
    en: 'Leg cramps, often at night, are common in the second half of pregnancy.\n• Stretch your calves gently before bed\n• Flex your foot (pull toes towards you) during a cramp\n• Stay active and drink enough water\n\nIf one leg is swollen, red, warm or painful, contact your doctor promptly.',
    hi: 'Pair mein cramp (nas chadhna), khaaskar raat ko, pregnancy ke doosre hisse mein aam hai.\n• Sone se pehle pindli (calf) ki halki stretching karein\n• Cramp ke waqt pair ki ungliyon ko apni taraf kheenchein\n• Active rahein aur paani poora piyein\n\nAgar ek pair suja hua, laal, garam ya dard wala ho, to turant doctor se sampark karein.',
  },
  {
    id: 'swelling',
    keywords: ['swell', 'swollen', 'edema', 'oedema', 'sujan', 'soojan', 'सूजन'],
    en: 'Mild swelling of the feet and ankles is common, especially later in the day and in hot weather.\n• Rest with your feet raised when you can\n• Avoid standing for long periods\n• Wear comfortable shoes and keep walking gently\n\nSudden swelling of the face, hands or feet, especially with headache or vision changes, needs urgent medical attention.',
    hi: 'Pairon aur takhnon mein halki soojan aam hai, khaaskar shaam ko aur garmi mein.\n• Mauka mile to pair ooncha karke aaram karein\n• Der tak khade na rahein\n• Aaramdayak joote pehnein aur halka chalti rahein\n\nAgar chehre, haath ya pairon mein achanak soojan aaye, khaaskar sir dard ya dhundhla dikhne ke saath, to turant doctor ko dikhayein.',
  },
  {
    id: 'sleep',
    keywords: ['sleep', 'insomnia', 'neend', 'nind', 'sona','नींद', 'सोने'],
    en: 'Sleep can get harder as pregnancy goes on.\n• From the second half of pregnancy, going to sleep on your side is advised\n• A pillow between your knees and under your bump can help\n• Keep a regular bedtime and limit screens before bed\n• Avoid caffeine later in the day\n• A light snack and less fluid just before bed may reduce night waking\n\nIf you often feel very low or anxious and cannot sleep, talk to your doctor.',
    hi: 'Pregnancy aage badhne par neend mushkil ho sakti hai.\n• Pregnancy ke doosre hisse se karwat lekar sona behtar maana jaata hai\n• Ghutno ke beech aur pet ke neeche takiya rakhne se aaram milta hai\n• Roz ek hi samay soyein, sone se pehle phone kam dekhein\n• Shaam ke baad chai/coffee na lein\n• Sone se theek pehle bahut paani na piyein\n\nAgar aap aksar bahut udaas ya pareshaan rehti hain aur neend nahi aati, to doctor se baat karein.',
  },
  {
    id: 'tiredness',
    keywords: ['tired', 'fatigue', 'exhaust', 'weak', 'thakan', 'thakaan', 'kamzori', 'थकान', 'कमजोरी'],
    en: 'Feeling tired is very common, especially in the first and third trimesters.\n• Rest or nap when you can and go to bed earlier\n• Eat regular, balanced meals, including iron-rich foods like green leafy vegetables, dal and jaggery\n• Gentle activity such as walking can boost energy\n\nIf you feel extremely weak, breathless or dizzy, tell your doctor; they may check you for anaemia.',
    hi: 'Thakan pregnancy mein bahut aam hai, khaaskar pehli aur teesri trimester mein.\n• Jab ho sake aaram ya jhapki lein, jaldi soyein\n• Samay par santulit khana khayein, iron wali cheezein jaise hari sabzi, dal, gud\n• Halki walk se energy badhti hai\n\nAgar bahut zyada kamzori, saans phoolna ya chakkar aaye, to doctor ko batayein; woh khoon ki kami (anaemia) check kar sakte hain.',
  },
  {
    id: 'exercise',
    keywords: [
      'exercise', 'workout', 'yoga', 'walk', 'gym', 'active', 'swim',
      'vyayam', 'kasrat', 'व्यायाम', 'योग',
    ],
    en: 'For most healthy pregnancies, staying active is good for you and your baby.\n• Aim for about 150 minutes a week of moderate activity, like brisk walking, swimming or prenatal yoga\n• You should still be able to talk while exercising\n• Avoid contact sports, activities with a fall risk, and lying flat on your back for long after about 16 weeks\n• Drink water and avoid overheating\n\nCheck with your doctor before starting, especially if you have any pregnancy complications. Stop and seek help if you feel pain, dizziness, bleeding or fluid leaking.',
    hi: 'Zyadatar swasth pregnancy mein active rehna aap aur baby dono ke liye achchha hai.\n• Hafte mein lagbhag 150 minute halki-madhyam activity, jaise tez walk, swimming ya prenatal yoga\n• Exercise karte waqt aap baat kar sakein, itni hi tezi rakhein\n• Girne ka khatra wali activity, contact sports, aur 16 hafte ke baad der tak peeth ke bal letne se bachein\n• Paani piti rahein aur zyada garmi se bachein\n\nShuru karne se pehle doctor se poochh lein. Dard, chakkar, bleeding ya paani nikalne par turant ruk jaayein aur madad lein.',
  },
  {
    id: 'weight',
    keywords: ['weight', 'wazan', 'vajan', 'वजन'],
    en: 'Healthy weight gain depends on your weight before pregnancy, so there is no single right number. Many people gain roughly 10–15 kg over the whole pregnancy. Focus on balanced meals rather than "eating for two" – extra energy needs are small, mainly in the later months. Your doctor will track your weight at check-ups; you can also log it in the Health tab.',
    hi: 'Sahi wazan badhna pregnancy se pehle ke wazan par nirbhar karta hai, isliye ek fixed number nahi hai. Kai logon ka poori pregnancy mein lagbhag 10–15 kg wazan badhta hai. "Do logon ke liye khana" zaroori nahi – extra zaroorat kam hoti hai, khaaskar aakhri mahinon mein. Doctor check-up par wazan dekhenge; aap Health tab mein bhi wazan log kar sakti hain.',
  },
  {
    id: 'movement',
    keywords: [
      'kick', 'movement', 'moving', 'move', 'flutter', 'harkat', 'hilna', 'hil rah',
      'lat mar', 'हलचल', 'किक',
    ],
    en: 'Most people first feel movements between about 16 and 24 weeks; at first they can feel like flutters. Later, every baby has its own pattern. Get to know your baby\'s usual pattern – you can use the Kick Counter in the Health tab.\n\nIf movements slow down, stop or change, contact your maternity unit or doctor the same day. Do not wait until the next day.',
    hi: 'Zyadatar logon ko baby ki harkat pehli baar lagbhag 16 se 24 hafte ke beech mehsoos hoti hai; shuru mein yeh halki phadphadahat jaisi lagti hai. Baad mein har baby ka apna pattern hota hai. Apne baby ka pattern pehchaanein – Health tab mein Kick Counter use kar sakti hain.\n\nAgar harkat kam ho jaaye, ruk jaaye ya badal jaaye, to usi din doctor ya hospital se sampark karein. Agle din ka intezaar na karein.',
  },
  {
    id: 'mood',
    keywords: [
      'stress', 'anxious', 'anxiety', 'worried', 'worry', 'sad', 'depress',
      'mood', 'cry', 'tension', 'dar lag', 'udaas', 'chinta', 'चिंता', 'तनाव', 'उदास',
    ],
    en: 'Mood changes, worry and feeling overwhelmed are common in pregnancy, and you are not alone.\n• Talk to your partner, family or a friend you trust\n• Gentle activity, fresh air and rest can help\n• Breathing exercises or relaxation before bed may ease anxiety\n\nIf you feel low or anxious most days for two weeks or more, or have thoughts of harming yourself, please contact your doctor or local helpline right away. Support is available.',
    hi: 'Pregnancy mein mood badalna, chinta aur bojh sa lagna aam hai – aap akeli nahi hain.\n• Apne partner, parivaar ya bharosemand dost se baat karein\n• Halki activity, taazi hawa aur aaram madad karte hain\n• Sone se pehle gehri saans ya relaxation se chinta kam ho sakti hai\n\nAgar do hafte ya usse zyada roz udaasi ya ghabrahat rahe, ya khud ko nuksaan pahunchane ke khayal aayein, to turant doctor ya helpline se sampark karein. Madad milti hai.',
  },
  {
    id: 'medicine',
    keywords: [
      'medicine', 'medication', 'tablet', 'pill', 'paracetamol', 'painkiller',
      'drug', 'dawa', 'dawai', 'goli', 'दवा', 'दवाई', 'गोली',
    ],
    en: 'I cannot recommend or prescribe medicines. Some medicines are not safe in pregnancy, so please ask your doctor or pharmacist before taking any medicine, supplement or herbal remedy – and tell them you are pregnant. Keep taking medicines your doctor has prescribed unless they tell you otherwise. You can set reminders in the Medicines section.',
    hi: 'Main koi dawa suggest ya prescribe nahi kar sakti. Pregnancy mein kuch dawayein safe nahi hoti, isliye koi bhi dawa, supplement ya jadi-booti lene se pehle doctor ya pharmacist se poochhein aur batayein ki aap pregnant hain. Doctor ki di hui dawa unke kahe bina band na karein. Medicines section mein reminder laga sakti hain.',
  },
  {
    id: 'scans',
    keywords: [
      'scan', 'ultrasound', 'sonography', 'checkup', 'check-up', 'test',
      'appointment', 'antenatal', 'jaanch', 'jaach', 'जांच', 'अल्ट्रासाउंड',
    ],
    en: 'Typical check-ups include:\n• An early dating scan (around 6–12 weeks)\n• A first-trimester screening around 11–14 weeks\n• A detailed anomaly scan around 18–22 weeks\n• Blood tests (such as haemoglobin and blood sugar) and blood pressure checks through pregnancy\n\nYour doctor will decide the exact schedule for you. You can save appointments and reminders in the Appointments section.',
    hi: 'Aam taur par yeh check-up hote hain:\n• Shuruaati dating scan (lagbhag 6–12 hafte)\n• Pehli trimester screening (lagbhag 11–14 hafte)\n• Detailed anomaly scan (lagbhag 18–22 hafte)\n• Khoon ki jaanch (jaise haemoglobin, sugar) aur BP check poori pregnancy mein\n\nAapke liye sahi schedule doctor tay karenge. Appointments section mein appointment aur reminder save kar sakti hain.',
  },
  {
    id: 'labour',
    keywords: [
      'labour', 'labor', 'contraction', 'delivery', 'hospital bag', 'water break',
      'prasav', 'dard shuru', 'प्रसव', 'डिलीवरी',
    ],
    en: 'Signs that labour may be starting include:\n• Regular tightenings (contractions) that get stronger and closer together\n• A "show" (mucus plug, may be pink or brownish)\n• Your waters breaking (a gush or trickle of fluid)\n• Strong lower back ache\n\nCall your maternity unit or doctor if your waters break, you have regular contractions, any bleeding, or reduced baby movements – and urgently if this happens before 37 weeks. Keep your hospital bag ready from about 35–36 weeks.',
    hi: 'Labour (prasav) shuru hone ke sanket ho sakte hain:\n• Niyamit dard/kasaav (contractions) jo tez aur paas-paas hote jaayein\n• "Show" – gulaabi ya bhoore rang ka chipchipa discharge\n• Paani ki thaili phatna (achanak ya thoda-thoda paani aana)\n• Kamar mein tez dard\n\nPaani aane, niyamit dard, kisi bhi bleeding ya baby ki harkat kam hone par hospital ya doctor ko call karein – aur 37 hafte se pehle aisa ho to turant. Lagbhag 35–36 hafte se hospital bag tayyar rakhein.',
  },
  {
    id: 'travel',
    keywords: ['travel', 'flight', 'fly', 'trip', 'journey', 'safar', 'yatra', 'यात्रा', 'सफर'],
    en: 'Many people find the second trimester the most comfortable time to travel.\n• On long journeys, walk around and drink water regularly to lower the risk of clots\n• Wear the seat belt with the lap strap under your bump\n• Airlines often have rules for travel late in pregnancy – check before booking\n• Carry your pregnancy records with you\n\nCheck with your doctor before travelling, especially late in pregnancy or if you have complications.',
    hi: 'Kai logon ke liye doosri trimester safar ke liye sabse aaramdayak samay hota hai.\n• Lambe safar mein beech-beech mein chalein aur paani piyein\n• Seat belt ka neeche wala hissa pet ke neeche rakhein\n• Aakhri mahinon mein airlines ke niyam hote hain – booking se pehle check karein\n• Apni pregnancy ki report saath rakhein\n\nSafar se pehle doctor se poochh lein, khaaskar aakhri mahinon mein ya koi complication ho to.',
  },
  {
    id: 'nutrition',
    keywords: [
      'nutrition', 'food', 'diet', 'eat', 'meal', 'vitamin', 'supplement',
      'protein', 'iron', 'calcium', 'folic', 'fruit', 'khana', 'khaana',
      'khaye', 'khayen', 'aahar', 'poshan', 'खाना', 'पोषण', 'विटामिन', 'आहार',
    ],
    en: 'A balanced pregnancy diet usually includes:\n• Plenty of fruits and vegetables\n• Whole grains like roti, brown rice, oats\n• Protein: dal, beans, paneer, eggs, well-cooked meat or fish\n• Dairy or other calcium sources\n• Iron-rich foods like green leafy vegetables, with vitamin C (lemon, amla) to help absorption\n• Plenty of water\n\nFolic acid, iron and calcium are commonly advised in pregnancy – your doctor will tell you what to take and how much. Ask me about "foods to avoid" for the list of foods to skip.',
    hi: 'Santulit pregnancy aahar mein aam taur par yeh shaamil hota hai:\n• Bharpoor fal aur sabziyan\n• Saabut anaaj jaise roti, brown rice, oats\n• Protein: dal, rajma/chana, paneer, anda, achchhi tarah paka meat ya machhli\n• Doodh-dahi ya calcium ke dusre srot\n• Iron wali cheezein jaise hari pattedar sabzi, saath mein vitamin C (nimbu, amla)\n• Bharpoor paani\n\nPregnancy mein folic acid, iron aur calcium aksar diye jaate hain – kya aur kitna lena hai, yeh doctor batayenge. Kya nahi khana chahiye, yeh jaanne ke liye "foods to avoid" poochhein.',
  },
];

const GREETING = /^(hi+|hello|hey|namaste|namaskar|hii+|helo|good (morning|evening|afternoon)|नमस्ते)\b/;
const THANKS = /\b(thanks|thank you|thank u|thx|dhanyavad|dhanyawad|shukriya)\b|धन्यवाद|शुक्रिया/;
const WEEK_INFO = /baby|develop|grow|size|week|hafte|hafta|saptah|vikas|बच्चे|बच्चा|विकास|सप्ताह|हफ्ते/;

const parseWeek = text => {
  const match =
    text.match(/(?:week|hafte|hafta|saptah)\s*(\d{1,2})/) ||
    text.match(/(\d{1,2})\s*(?:st|nd|rd|th)?\s*(?:week|hafte|hafta|saptah)/);
  if (!match) {
    return null;
  }
  const week = Number(match[1]);
  return week >= 1 && week <= 42 ? week : null;
};

const babyWeekReply = (week, language) => {
  const info = getBabyDevelopmentForWeek(week);
  if (!info) {
    return null;
  }
  const details = [info.growth, info.organs, info.movement]
    .filter(Boolean)
    .join(' ');
  const size = info.measurement;
  const sizeParts = size
    ? [size.fruit && `about the size of ${size.fruit}`, size.length, size.weight]
        .filter(Boolean)
        .join(', ')
    : '';
  const measurement = sizeParts ? `\n\nSize: ${sizeParts}.` : '';
  if (language === 'hi') {
    return `Week ${info.week} (${info.trimester} trimester):\n${details}${measurement}\n\nAapke sharir mein: ${info.motherMayNotice}\n\nPoori jaankari Baby tab mein dekh sakti hain.`;
  }
  return `Week ${info.week} (${info.trimester} trimester):\n${details}${measurement}\n\nFor you: ${info.motherMayNotice}\n\nSee the Baby tab for the full week-by-week guide.`;
};

const FALLBACK = {
  en: 'I am not sure I understood that one. I can help with things like:\n• Your baby\'s development this week\n• What to eat and foods to avoid\n• Nausea, acidity, back pain, cramps, swelling\n• Sleep, tiredness, exercise and stress\n• Baby movements, scans and signs of labour\n\nTry asking in a short sentence, for example "Is back pain normal?" For personal medical advice, please ask your doctor.',
  hi: 'Mujhe yeh sawaal theek se samajh nahi aaya. Main in cheezon mein madad kar sakti hoon:\n• Is hafte baby ka vikas\n• Kya khayein aur kya na khayein\n• Ulti, acidity, kamar dard, cramp, soojan\n• Neend, thakan, exercise aur tension\n• Baby ki harkat, scan aur labour ke sanket\n\nChhote sawaal mein poochhein, jaise "Kya kamar dard normal hai?" Personal medical salah ke liye doctor se poochhein.',
};

// Returns the topic id that best matches the question, or null.
export const getChatTopic = question => {
  const text = normalize(question);
  let best = null;
  let bestScore = 0;
  TOPICS.forEach(topic => {
    const score = topic.keywords.filter(keyword => matchesKeyword(text, keyword)).length;
    if (score > bestScore) {
      best = topic.id;
      bestScore = score;
    }
  });
  if (best) {
    return best;
  }
  if (parseWeek(text) || WEEK_INFO.test(text)) {
    return 'babyWeek';
  }
  if (THANKS.test(text)) {
    return 'thanks';
  }
  if (GREETING.test(text)) {
    return 'greeting';
  }
  return null;
};

// Builds the assistant's reply for a non-emergency question.
export const getChatReply = ({question, language = 'en', week = null}) => {
  const lang = language === 'hi' ? 'hi' : 'en';
  const text = normalize(question);
  const topic = getChatTopic(text);

  if (topic === 'babyWeek') {
    const askedWeek = parseWeek(text) ?? week;
    const reply = askedWeek ? babyWeekReply(askedWeek, lang) : null;
    if (reply) {
      return reply;
    }
    return lang === 'hi'
      ? 'Apni due date Profile mein daalein, phir main aapke hafte ke hisaab se baby ka vikas bata sakti hoon. Ya poochhein, jaise "week 20 baby".'
      : 'Add your due date in Profile and I can tell you about your baby\'s development for your current week. Or ask about a specific week, like "week 20 baby".';
  }
  if (topic === 'greeting') {
    const weekLine = week
      ? lang === 'hi'
        ? ` Aap abhi week ${week} mein hain.`
        : ` You are in week ${week}.`
      : '';
    return lang === 'hi'
      ? `Namaste!${weekLine} Pregnancy, baby ke vikas, khaane, ya kisi takleef ke baare mein poochhein.`
      : `Hello!${weekLine} Ask me about pregnancy, your baby's development, food, or any common discomfort.`;
  }
  if (topic === 'thanks') {
    return lang === 'hi'
      ? 'Aapka swagat hai! Aur kuch poochhna ho to zaroor poochhein. Apna khayal rakhein.'
      : 'You are welcome! Ask me anything else any time. Take care.';
  }
  if (!topic) {
    return FALLBACK[lang];
  }
  const entry = TOPICS.find(item => item.id === topic);
  return `${entry[lang]}\n\n${DOCTOR_NOTE[lang]}`;
};
