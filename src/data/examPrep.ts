export interface SprintWord {
  id: string;
  wordEn: string;
  meaningAr: string;
  categoryAr: string;
  image: string;
  hintAr: string;
}

export const SPRINT_WORDS: SprintWord[] = [
  {
    id: 'sw-work',
    wordEn: 'work',
    meaningAr: 'يعمل',
    categoryAr: 'فعل (الوحدة 1)',
    image: './assets/unit1/work.webp',
    hintAr: 'يبدأ بـ w وينتهي بـ k (أربعة حروف).',
  },
  {
    id: 'sw-mop',
    wordEn: 'mop',
    meaningAr: 'يمسح الأرضية',
    categoryAr: 'فعل (الوحدة 2)',
    image: './assets/unit2/mop.webp',
    hintAr: 'ثلاثة حروف قصيرة: m ثم o ثم p.',
  },
  {
    id: 'sw-care',
    wordEn: 'care',
    meaningAr: 'يعتني',
    categoryAr: 'فعل (الوحدة 1)',
    image: './assets/unit1/care.webp',
    hintAr: 'يبدأ بـ c وينتهي بـ e صامتة.',
  },
  {
    id: 'sw-brush',
    wordEn: 'brush',
    meaningAr: 'يفرّش أسنانه',
    categoryAr: 'فعل (الوحدة 2)',
    image: './assets/unit2/brush.webp',
    hintAr: 'يبدأ بالمقطع br وينتهي بصوت sh.',
  },
  {
    id: 'sw-feed',
    wordEn: 'feed',
    meaningAr: 'يُطعم',
    categoryAr: 'فعل (الوحدة 3)',
    image: './assets/unit3/feed.webp',
    hintAr: 'يحتوي على حرفَي ee في الوسط.',
  },
  {
    id: 'sw-sweep',
    wordEn: 'sweep',
    meaningAr: 'يكنس بالمكنسة',
    categoryAr: 'فعل (الوحدة 2)',
    image: './assets/unit2/sweep.webp',
    hintAr: 'يبدأ بـ sw ويحتوي على ee في الوسط.',
  },
  {
    id: 'sw-cook',
    wordEn: 'cook',
    meaningAr: 'يطبخ / طبّاخ',
    categoryAr: 'فعل ومهنة (الوحدة 2–3)',
    image: './assets/unit3/cook_action.webp',
    hintAr: 'يحتوي على حرفَي oo في الوسط وينتهي بـ k.',
  },
  {
    id: 'sw-doctors',
    wordEn: 'doctors',
    meaningAr: 'أطباء (جمع)',
    categoryAr: 'مهنة جمع (الوحدة 1)',
    image: './assets/unit1/doctor.webp',
    hintAr: 'كلمة doctor مع حرف s للجمع في النهاية.',
  },
  {
    id: 'sw-singers',
    wordEn: 'singers',
    meaningAr: 'مغنّون / مغنّيات (جمع)',
    categoryAr: 'مهنة جمع (الوحدة 2)',
    image: './assets/unit2/singer.webp',
    hintAr: 'كلمة singer مع حرف s للجمع في النهاية.',
  },
  {
    id: 'sw-policeman',
    wordEn: 'policeman',
    meaningAr: 'شرطي',
    categoryAr: 'مهنة مفرد (الوحدة 2)',
    image: './assets/unit2/policeman.webp',
    hintAr: 'مقسّمة إلى جزأين: police ثم man.',
  },
];

export type ExamRoundId = 1 | 2 | 3 | 4 | 5 | 6;

export interface ExamRoundMeta {
  id: ExamRoundId;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
}

export const EXAM_ROUNDS: ExamRoundMeta[] = [
  {
    id: 1,
    titleAr: 'توصيل الكلمات بالصور',
    titleEn: 'Match Words & Pictures',
    subtitleAr: '3 صور و3 كلمات في كل شاشة مع نطق فوري.',
  },
  {
    id: 2,
    titleAr: 'كتابة اسم الصورة',
    titleEn: 'Look and Write',
    subtitleAr: 'التركيز على الكلمات العشر بالاختيار بين الحروف أو الكتابة.',
  },
  {
    id: 3,
    titleAr: 'الاختصارات',
    titleEn: 'Contractions',
    subtitleAr: 'تحويل الصيغ الكاملة إلى اختصارات (I\'m / isn\'t / aren\'t).',
  },
  {
    id: 4,
    titleAr: 'نفي الجملة المثبتة',
    titleEn: 'Make it Negative',
    subtitleAr: 'تحويل جمل الوحدات 1–2 إلى الصيغة المنفية.',
  },
  {
    id: 5,
    titleAr: 'صفات الملكية',
    titleEn: 'Possessive Adjectives',
    subtitleAr: 'تحويل الضمائر وإكمال جمل الملكية (آخر درس بالوحدة 3).',
  },
  {
    id: 6,
    titleAr: 'ترتيب الجمل',
    titleEn: 'Unscramble Sentences',
    subtitleAr: 'ترتيب بطاقات الكلمات لتكوين جمل الاختبار الأساسية.',
  },
];

export interface MatchPair {
  id: string;
  wordEn: string;
  meaningAr: string;
  image: string;
}

export interface MatchQuestion {
  kind: 'match';
  id: string;
  round: 1;
  labelAr: string;
  summaryAnswerEn: string;
  pairs: MatchPair[];
}

export interface SpellQuestion {
  kind: 'spell';
  id: string;
  round: 2;
  labelAr: string;
  wordEn: string;
  meaningAr: string;
  categoryAr: string;
  image: string;
  hintAr: string;
}

export interface ChoiceQuestion {
  kind: 'choice';
  id: string;
  round: 3 | 5;
  labelAr: string;
  promptAr: string;
  promptEn?: string;
  sentenceBefore?: string;
  sentenceAfter?: string;
  contextNoteAr?: string;
  image?: string;
  options: string[];
  correctAnswer: string;
  speakFull: string;
  hintAr: string;
}

export interface NegativeQuestion {
  kind: 'negative';
  id: string;
  round: 4;
  labelAr: string;
  positiveEn: string;
  image: string;
  targetWords: string[];
  distractorWords: string[];
  acceptedTyped: string[];
  correctDisplayEn: string;
  hintAr: string;
}

export interface UnscrambleQuestion {
  kind: 'unscramble';
  id: string;
  round: 6;
  labelAr: string;
  promptAr: string;
  image?: string;
  targetWords: string[];
  correctDisplayEn: string;
  hintAr: string;
}

export type ExamQuestion =
  | MatchQuestion
  | SpellQuestion
  | ChoiceQuestion
  | NegativeQuestion
  | UnscrambleQuestion;

export const MIDTERM_QUESTIONS: ExamQuestion[] = [
  // ==================== ROUND 1: Match Words & Pictures (4 screens x 3 pairs) ====================
  {
    kind: 'match',
    id: 'ex-r1-1',
    round: 1,
    labelAr: 'توصيل: work / mop / care',
    summaryAnswerEn: 'work, mop, care',
    pairs: [
      { id: 'm-work', wordEn: 'work', meaningAr: 'يعمل', image: './assets/unit1/work.webp' },
      { id: 'm-mop', wordEn: 'mop', meaningAr: 'يمسح الأرضية', image: './assets/unit2/mop.webp' },
      { id: 'm-care', wordEn: 'care', meaningAr: 'يعتني', image: './assets/unit1/care.webp' },
    ],
  },
  {
    kind: 'match',
    id: 'ex-r1-2',
    round: 1,
    labelAr: 'توصيل: brush / feed / sweep',
    summaryAnswerEn: 'brush, feed, sweep',
    pairs: [
      { id: 'm-brush', wordEn: 'brush', meaningAr: 'يفرّش أسنانه', image: './assets/unit2/brush.webp' },
      { id: 'm-feed', wordEn: 'feed', meaningAr: 'يُطعم', image: './assets/unit3/feed.webp' },
      { id: 'm-sweep', wordEn: 'sweep', meaningAr: 'يكنس بالمكنسة', image: './assets/unit2/sweep.webp' },
    ],
  },
  {
    kind: 'match',
    id: 'ex-r1-3',
    round: 1,
    labelAr: 'توصيل: cook / doctors / singers',
    summaryAnswerEn: 'cook, doctors, singers',
    pairs: [
      { id: 'm-cook', wordEn: 'cook', meaningAr: 'يطبخ', image: './assets/unit3/cook_action.webp' },
      { id: 'm-doctors', wordEn: 'doctors', meaningAr: 'أطباء', image: './assets/unit1/doctor.webp' },
      { id: 'm-singers', wordEn: 'singers', meaningAr: 'مغنّون', image: './assets/unit2/singer.webp' },
    ],
  },
  {
    kind: 'match',
    id: 'ex-r1-4',
    round: 1,
    labelAr: 'توصيل: policeman / camera / bicycle',
    summaryAnswerEn: 'policeman, camera, bicycle',
    pairs: [
      { id: 'm-policeman', wordEn: 'policeman', meaningAr: 'شرطي', image: './assets/unit2/policeman.webp' },
      { id: 'm-camera', wordEn: 'camera', meaningAr: 'كاميرا', image: './assets/unit3/camera.webp' },
      { id: 'm-bicycle', wordEn: 'bicycle', meaningAr: 'دراجة هوائية', image: './assets/unit3/bicycle.webp' },
    ],
  },

  // ==================== ROUND 2: Look and Write (5 core words from the 10) ====================
  {
    kind: 'spell',
    id: 'ex-r2-1',
    round: 2,
    labelAr: 'كتابة كلمة: brush',
    wordEn: 'brush',
    meaningAr: 'يفرّش أسنانه',
    categoryAr: 'فعل',
    image: './assets/unit2/brush.webp',
    hintAr: 'تبدأ بـ br وتنتهي بـ sh.',
  },
  {
    kind: 'spell',
    id: 'ex-r2-2',
    round: 2,
    labelAr: 'كتابة كلمة: sweep',
    wordEn: 'sweep',
    meaningAr: 'يكنس بالمكنسة',
    categoryAr: 'فعل',
    image: './assets/unit2/sweep.webp',
    hintAr: 'تبدأ بـ sw وفي وسطها حرفا ee.',
  },
  {
    kind: 'spell',
    id: 'ex-r2-3',
    round: 2,
    labelAr: 'كتابة كلمة: feed',
    wordEn: 'feed',
    meaningAr: 'يُطعم',
    categoryAr: 'فعل',
    image: './assets/unit3/feed.webp',
    hintAr: 'أربعة حروف مع ee في الوسط.',
  },
  {
    kind: 'spell',
    id: 'ex-r2-4',
    round: 2,
    labelAr: 'كتابة كلمة: doctors (جمع)',
    wordEn: 'doctors',
    meaningAr: 'أطباء (جمع)',
    categoryAr: 'مهنة جمع — لا تنسي حرف s',
    image: './assets/unit1/doctor.webp',
    hintAr: 'اكتبي doctor ثم أضيفي حرف s في النهاية.',
  },
  {
    kind: 'spell',
    id: 'ex-r2-5',
    round: 2,
    labelAr: 'كتابة كلمة: policeman',
    wordEn: 'policeman',
    meaningAr: 'شرطي',
    categoryAr: 'مهنة مفرد',
    image: './assets/unit2/policeman.webp',
    hintAr: 'قسّميها ذهنياً: police + man.',
  },

  // ==================== ROUND 3: Contractions (6 items) ====================
  {
    kind: 'choice',
    id: 'ex-r3-1',
    round: 3,
    labelAr: 'اختصار: I am → I\'m',
    promptAr: 'اختاري الاختصار الصحيح لصيغة:',
    promptEn: 'I am',
    options: ["I'm", "I's", "Im'"],
    correctAnswer: "I'm",
    speakFull: "I'm",
    hintAr: 'نحذف حرف a من am ونضع الفاصلة العليا قبل m لتصبح I\'m.',
  },
  {
    kind: 'choice',
    id: 'ex-r3-2',
    round: 3,
    labelAr: 'اختصار: She is → She\'s',
    promptAr: 'اختاري الاختصار الصحيح لصيغة:',
    promptEn: 'She is',
    options: ["She's", "She're", "Shes'"],
    correctAnswer: "She's",
    speakFull: "She's",
    hintAr: 'نحذف حرف i من is ونضع الفاصلة العليا قبل s لتصبح She\'s.',
  },
  {
    kind: 'choice',
    id: 'ex-r3-3',
    round: 3,
    labelAr: 'اختصار: They are → They\'re',
    promptAr: 'اختاري الاختصار الصحيح لصيغة:',
    promptEn: 'They are',
    options: ["They're", "They's", "They'm"],
    correctAnswer: "They're",
    speakFull: "They're",
    hintAr: 'نحذف حرف a من are ونضع الفاصلة العليا قبل re لتصبح They\'re.',
  },
  {
    kind: 'choice',
    id: 'ex-r3-4',
    round: 3,
    labelAr: 'اختصار: It is → It\'s',
    promptAr: 'اختاري الاختصار الصحيح لصيغة:',
    promptEn: 'It is',
    options: ["It's", "Its'", "It're"],
    correctAnswer: "It's",
    speakFull: "It's",
    hintAr: 'اختصار It is يحتوي على الفاصلة العليا قبل s هكذا: It\'s.',
  },
  {
    kind: 'choice',
    id: 'ex-r3-5',
    round: 3,
    labelAr: 'اختصار النفي: is not → isn\'t',
    promptAr: 'اختاري الاختصار الصحيح للنفي:',
    promptEn: 'is not',
    options: ["isn't", "is'nt", "aren't"],
    correctAnswer: "isn't",
    speakFull: "isn't",
    hintAr: 'نحذف حرف o من not ونضع الفاصلة العليا مكانه: isn\'t.',
  },
  {
    kind: 'choice',
    id: 'ex-r3-6',
    round: 3,
    labelAr: 'اختصار النفي: are not → aren\'t',
    promptAr: 'اختاري الاختصار الصحيح للنفي:',
    promptEn: 'are not',
    options: ["aren't", "are'nt", "isn't"],
    correctAnswer: "aren't",
    speakFull: "aren't",
    hintAr: 'نحذف حرف o من not ونضع الفاصلة العليا مكانه: aren\'t.',
  },

  // ==================== ROUND 4: Make it Negative (4 sentences) ====================
  {
    kind: 'negative',
    id: 'ex-r4-1',
    round: 4,
    labelAr: 'نفي الجملة: She is a nurse.',
    positiveEn: 'She is a nurse.',
    image: './assets/unit1/nurse.webp',
    targetWords: ['She', "isn't", 'a', 'nurse.'],
    distractorWords: ["aren't"],
    acceptedTyped: ["she isn't a nurse", "she isn't a nurse.", 'she is not a nurse', 'she is not a nurse.'],
    correctDisplayEn: "She isn't a nurse.",
    hintAr: 'للمفرد She نحول is إلى isn\'t (أو is not).',
  },
  {
    kind: 'negative',
    id: 'ex-r4-2',
    round: 4,
    labelAr: 'نفي الجملة: They are doctors.',
    positiveEn: 'They are doctors.',
    image: './assets/unit1/doctor.webp',
    targetWords: ['They', "aren't", 'doctors.'],
    distractorWords: ["isn't"],
    acceptedTyped: ["they aren't doctors", "they aren't doctors.", 'they are not doctors', 'they are not doctors.'],
    correctDisplayEn: "They aren't doctors.",
    hintAr: 'للجمع They نحول are إلى aren\'t (أو are not).',
  },
  {
    kind: 'negative',
    id: 'ex-r4-3',
    round: 4,
    labelAr: 'نفي الجملة: He is a policeman.',
    positiveEn: 'He is a policeman.',
    image: './assets/unit2/policeman.webp',
    targetWords: ['He', "isn't", 'a', 'policeman.'],
    distractorWords: ["aren't"],
    acceptedTyped: ["he isn't a policeman", "he isn't a policeman.", 'he is not a policeman', 'he is not a policeman.'],
    correctDisplayEn: "He isn't a policeman.",
    hintAr: 'مع He نستخدم isn\'t بدلاً من is.',
  },
  {
    kind: 'negative',
    id: 'ex-r4-4',
    round: 4,
    labelAr: 'نفي الجملة: I am a student.',
    positiveEn: 'I am a student.',
    image: './assets/unit1/student.webp',
    targetWords: ["I'm", 'not', 'a', 'student.'],
    distractorWords: ["isn't"],
    acceptedTyped: ["i'm not a student", "i'm not a student.", 'i am not a student', 'i am not a student.'],
    correctDisplayEn: "I'm not a student.",
    hintAr: 'مع الضمير I نضع not بعد I\'m (أو I am not).',
  },

  // ==================== ROUND 5: Possessive Adjectives (Pronouns + Textbook Sentences) ====================
  {
    kind: 'choice',
    id: 'ex-r5-p1',
    round: 5,
    labelAr: 'تحويل الضمير: We → our',
    promptAr: 'ما صفة الملكية المناسبة للضمير التالي؟',
    promptEn: 'We  →  ___',
    options: ['our', 'their', 'my'],
    correctAnswer: 'our',
    speakFull: 'We, our',
    hintAr: 'ضمير المتكلم الجمع We (نحن) يأخذ صفة الملكية our (لنا).',
  },
  {
    kind: 'choice',
    id: 'ex-r5-p2',
    round: 5,
    labelAr: 'تحويل الضمير: I → my',
    promptAr: 'ما صفة الملكية المناسبة للضمير التالي؟',
    promptEn: 'I  →  ___',
    options: ['my', 'our', 'his'],
    correctAnswer: 'my',
    speakFull: 'I, my',
    hintAr: 'الضمير I (أنا) يأخذ صفة الملكية my (خاصتي).',
  },
  {
    kind: 'choice',
    id: 'ex-r5-p3',
    round: 5,
    labelAr: 'تحويل الضمير: She → her',
    promptAr: 'ما صفة الملكية المناسبة للضمير التالي؟',
    promptEn: 'She  →  ___',
    options: ['her', 'his', 'its'],
    correctAnswer: 'her',
    speakFull: 'She, her',
    hintAr: 'الضمير She (هي) يأخذ صفة الملكية her.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-p4',
    round: 5,
    labelAr: 'تحويل الضمير: It → its',
    promptAr: 'ما صفة الملكية المناسبة للضمير التالي؟',
    promptEn: 'It  →  ___',
    options: ['its', 'their', 'his'],
    correctAnswer: 'its',
    speakFull: 'It, its',
    hintAr: 'ضمير غير العاقل It يأخذ its (بدون فاصلة عليا).',
  },
  {
    kind: 'choice',
    id: 'ex-r5-p5',
    round: 5,
    labelAr: 'تحويل الضمير: They → their',
    promptAr: 'ما صفة الملكية المناسبة للضمير التالي؟',
    promptEn: 'They  →  ___',
    options: ['their', 'our', 'her'],
    correctAnswer: 'their',
    speakFull: 'They, their',
    hintAr: 'الضمير They (هم) يأخذ صفة الملكية their.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-p6',
    round: 5,
    labelAr: 'تحويل الضمير: He → his',
    promptAr: 'ما صفة الملكية المناسبة للضمير التالي؟',
    promptEn: 'He  →  ___',
    options: ['his', 'her', 'my'],
    correctAnswer: 'his',
    speakFull: 'He, his',
    hintAr: 'الضمير He (هو) يأخذ صفة الملكية his.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s1',
    round: 5,
    labelAr: "إكمال: It's his camera.",
    promptAr: 'أكملي الجملة بصفة الملكية المناسبة (لولد يحمل الكاميرا — He):',
    sentenceBefore: "It's",
    sentenceAfter: 'camera.',
    image: './assets/unit3/camera.webp',
    options: ['his', 'her', 'its'],
    correctAnswer: 'his',
    speakFull: "It's his camera.",
    hintAr: 'المالك ولد (He)، لذلك نختار his.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s2',
    round: 5,
    labelAr: "إكمال: It's my watch.",
    promptAr: 'أكملي الجملة عن ساعتك الخاصة (أنا — I):',
    sentenceBefore: "It's",
    sentenceAfter: 'watch.',
    image: './assets/unit3/watch.webp',
    options: ['my', 'his', 'their'],
    correctAnswer: 'my',
    speakFull: "It's my watch.",
    hintAr: 'عندما أتحدث عن شيء أملكه (I) أستخدم my.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s3',
    round: 5,
    labelAr: "إكمال: It's our computer.",
    promptAr: 'أكملي الجملة عن حاسوب عائلتنا (نحن — We):',
    sentenceBefore: "It's",
    sentenceAfter: 'computer.',
    image: './assets/unit3/computer.webp',
    options: ['our', 'her', 'its'],
    correctAnswer: 'our',
    speakFull: "It's our computer.",
    hintAr: 'عند الحديث عن شيء نملكه نحن (We) نستخدم our.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s4',
    round: 5,
    labelAr: "إكمال: It's its house.",
    promptAr: 'أكملي الجملة عن بيت القطة أو الكلب (غير عاقل — It):',
    sentenceBefore: "It's",
    sentenceAfter: 'house.',
    contextNoteAr: 'السياق: بيت صغير مخصص لحيوان أليف (It).',
    options: ['its', 'his', 'our'],
    correctAnswer: 'its',
    speakFull: "It's its house.",
    hintAr: 'لغير العاقل المفرد (It) نستخدم صفة الملكية its.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s5',
    round: 5,
    labelAr: "إكمال: It's her cell phone.",
    promptAr: 'أكملي الجملة عن هاتف البنت (هي — She):',
    sentenceBefore: "It's",
    sentenceAfter: 'cell phone.',
    image: './assets/unit3/cell_phone.webp',
    options: ['her', 'his', 'our'],
    correctAnswer: 'her',
    speakFull: "It's her cell phone.",
    hintAr: 'المالكة بنت (She)، فنختار her.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s6',
    round: 5,
    labelAr: "إكمال: They're their bicycles.",
    promptAr: 'أكملي الجملة عن دراجات الأولاد (هم — They):',
    sentenceBefore: "They're",
    sentenceAfter: 'bicycles.',
    image: './assets/unit3/bicycle.webp',
    options: ['their', 'my', 'her'],
    correctAnswer: 'their',
    speakFull: "They're their bicycles.",
    hintAr: 'المالكون مجموعة (They)، فنختار their.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s7',
    round: 5,
    labelAr: 'إكمال: They are doctors. Their coats are white.',
    promptAr: 'اختاري صفة الملكية المطابقة للضمير في الجملة الأولى:',
    sentenceBefore: 'They are doctors.',
    sentenceAfter: 'coats are white.',
    image: './assets/unit1/doctor.webp',
    options: ['Their', 'Our', 'His'],
    correctAnswer: 'Their',
    speakFull: 'They are doctors. Their coats are white.',
    hintAr: 'الجملة الأولى تبدأ بـ They، وصفة الملكية لها هي Their.',
  },
  {
    kind: 'choice',
    id: 'ex-r5-s8',
    round: 5,
    labelAr: 'إكمال: He is a singer. His voice is good.',
    promptAr: 'اختاري صفة الملكية المطابقة للضمير في الجملة الأولى:',
    sentenceBefore: 'He is a singer.',
    sentenceAfter: 'voice is good.',
    image: './assets/unit2/singer.webp',
    options: ['His', 'Her', 'Their'],
    correctAnswer: 'His',
    speakFull: 'He is a singer. His voice is good.',
    hintAr: 'الجملة الأولى تبدأ بـ He، وصفة الملكية لها هي His.',
  },

  // ==================== ROUND 6: Unscramble Sentences (5 key sentences) ====================
  {
    kind: 'unscramble',
    id: 'ex-r6-1',
    round: 6,
    labelAr: 'ترتيب: What does she do?',
    promptAr: 'رتّبي البطاقات لتكوين سؤال عن مهنتها:',
    image: './assets/unit1/nurse.webp',
    targetWords: ['What', 'does', 'she', 'do?'],
    correctDisplayEn: 'What does she do?',
    hintAr: 'نبدأ بأداة الاستفهام What ثم does ثم الفاعل she.',
  },
  {
    kind: 'unscramble',
    id: 'ex-r6-2',
    round: 6,
    labelAr: 'ترتيب: Is she a student?',
    promptAr: 'رتّبي البطاقات لتكوين سؤال بـ (هل هي طالبة؟):',
    image: './assets/unit1/student.webp',
    targetWords: ['Is', 'she', 'a', 'student?'],
    correctDisplayEn: 'Is she a student?',
    hintAr: 'في سؤال نعم ولا نقلب الكلمتين الأوليين: نبدأ بـ Is ثم she.',
  },
  {
    kind: 'unscramble',
    id: 'ex-r6-3',
    round: 6,
    labelAr: 'ترتيب: Whose camera is this?',
    promptAr: 'رتّبي البطاقات للسؤال (لمن هذه الكاميرا؟):',
    image: './assets/unit3/camera.webp',
    targetWords: ['Whose', 'camera', 'is', 'this?'],
    correctDisplayEn: 'Whose camera is this?',
    hintAr: 'نبدأ بـ Whose ثم اسم الشيء (camera) ثم is this?.',
  },
  {
    kind: 'unscramble',
    id: 'ex-r6-4',
    round: 6,
    labelAr: "ترتيب: They're their bicycles.",
    promptAr: 'رتّبي البطاقات لتكوين جملة (إنها دراجاتهم):',
    image: './assets/unit3/bicycle.webp',
    targetWords: ["They're", 'their', 'bicycles.'],
    correctDisplayEn: "They're their bicycles.",
    hintAr: 'نبدأ بالاختصار They\'re ثم صفة الملكية their ثم الاسم bicycles.',
  },
  {
    kind: 'unscramble',
    id: 'ex-r6-5',
    round: 6,
    labelAr: 'ترتيب: She loves her mother.',
    promptAr: 'رتّبي البطاقات لتكوين جملة (هي تحب والدتها):',
    targetWords: ['She', 'loves', 'her', 'mother.'],
    correctDisplayEn: 'She loves her mother.',
    hintAr: 'نبدأ بالضمير She ثم الفعل loves ثم صفة الملكية her.',
  },
];
