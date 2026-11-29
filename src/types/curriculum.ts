export type UnitStatus = 'active' | 'coming_soon';

export type StationId =
  | 'foundations'
  | 'conversation'
  | 'vocabs'
  | 'phonics'
  | 'grammar'
  | 'reading'
  | 'review';

export interface FoundationCard {
  id: string;
  titleAr: string;
  ruleEn: string;
  explanationAr: string;
  examples: {
    en: string;
    ar: string;
    highlight: string;
  }[];
  quickCheck: {
    promptAr: string;
    sentenceBefore: string;
    sentenceAfter: string;
    options: string[];
    correctAnswer: string;
    hintAr: string;
    speakFull: string;
  };
}

export interface ConversationLine {
  id: string;
  speaker: string;
  speakerAr: string;
  role: 'learner' | 'partner';
  textEn: string;
  meaningAr: string;
}

export interface VocabItem {
  id: string;
  category: 'occupation' | 'vocab' | 'action';
  wordEn: string;
  article?: 'a' | 'an' | '';
  pluralEn?: string;
  meaningAr: string;
  exampleEn: string;
  image: string;
}

export interface PhonicsWord {
  id: string;
  blend: string;
  onset: string;
  rime: string;
  position?: 'start' | 'end';
  wordEn: string;
  meaningAr: string;
  image: string;
}

export interface GrammarRuleCard {
  id: string;
  pronoun: string;
  beVerb: string;
  contraction: string;
  negative: string;
  exampleEn: string;
  negativeExampleEn: string;
  explanationAr: string;
}

export interface GrammarBuilderTask {
  id: string;
  mode: 'build' | 'negative' | 'question';
  promptAr: string;
  questionEn?: string;
  image?: string;
  targetWords: string[];
  distractorWords?: string[];
  hintAr: string;
  keyWordIndex: number;
}

export interface ReadingSentence {
  id: string;
  textEn: string;
  image: string;
  speakerNoteAr?: string;
}

export interface ReviewQuestion {
  id: string;
  type: 'vocab' | 'action' | 'grammar' | 'negative' | 'conversation';
  promptAr: string;
  promptEn?: string;
  audioText?: string;
  image?: string;
  options: string[];
  correctAnswer: string;
  hintAr: string;
}

export interface UnitData {
  id: string;
  number: number;
  titleEn: string;
  titleAr: string;
  subtitleAr: string;
  status: UnitStatus;
  syllabusPreview: {
    vocabs: string[];
    grammar: string;
    reading: string;
  };
  foundationsDescAr?: string;
  foundations?: FoundationCard[];
  conversation?: {
    titleEn: string;
    sceneImage: string;
    lines: ConversationLine[];
  };
  vocabs?: {
    vocabLabelAr?: string;
    languagePatterns: { questionEn: string; answerEn: string; noteAr: string }[];
    items: VocabItem[];
  };
  phonics?: {
    titleAr: string;
    blends: { blend: string; soundHintAr: string; position?: 'start' | 'end' }[];
    words: PhonicsWord[];
  };
  grammar?: {
    titleEn: string;
    titleAr: string;
    rules: GrammarRuleCard[];
    tasks: GrammarBuilderTask[];
  };
  reading?: {
    titleEn: string;
    titleAr: string;
    moralEn: string;
    moralAr: string;
    sentences: ReadingSentence[];
    glossary: Record<string, string>;
  };
  review?: {
    questions: ReviewQuestion[];
  };
}
