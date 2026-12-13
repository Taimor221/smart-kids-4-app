import { useState, useEffect, useMemo, type FormEvent } from 'react';
import {
  Volume2,
  ArrowLeft,
  Check,
  Lightbulb,
  RotateCcw,
  Headphones,
  Grid2x2,
  Keyboard,
} from 'lucide-react';
import { SPRINT_WORDS, type SprintWord } from '../../data/examPrep';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onExit: () => void;
}

type SprintStep = 1 | 2 | 3;

interface LetterTile {
  uid: string;
  char: string;
}

function makeShuffledLetters(word: SprintWord): LetterTile[] {
  const chars = word.wordEn.split('');
  const tiles = chars.map((char, idx) => ({
    uid: `${word.id}-${idx}-${char}`,
    char,
  }));

  // Deterministic permutation that never equals the original word order
  const sorted = [...tiles].sort((a, b) => {
    const scoreA = (a.char.charCodeAt(0) * 17 + a.uid.length * 11) % 29;
    const scoreB = (b.char.charCodeAt(0) * 17 + b.uid.length * 11) % 29;
    return scoreA - scoreB;
  });

  if (sorted.map((t) => t.char).join('') === word.wordEn && sorted.length > 1) {
    const first = sorted.shift()!;
    sorted.push(first);
  }
  return sorted;
}

function buildMaskHint(word: string, wrongTries: number): string {
  const chars = word.split('');
  if (chars.length <= 3) {
    return chars.map((c, i) => (i === 0 ? c : '_')).join(' ');
  }
  const revealCount = Math.min(chars.length - 1, wrongTries >= 3 ? 3 : 2);
  return chars
    .map((c, i) => (i < revealCount || (wrongTries >= 3 && i === chars.length - 1) ? c : '_'))
    .join(' ');
}

export function WordSprintStation({ speechRate, onToggleRate, onExit }: Props) {
  const [stepMode, setStepMode] = useState<SprintStep>(1);
  const [wordIndex, setWordIndex] = useState(0);
  const [popCount, setPopCount] = useState(0);
  const [finished, setFinished] = useState(false);

  // Step 2: Letter Tiles state
  const [placedTiles, setPlacedTiles] = useState<LetterTile[]>([]);
  const [slotWrongTries, setSlotWrongTries] = useState(0);
  const [shakeUid, setShakeUid] = useState<string | null>(null);
  const [tileFeedbackAr, setTileFeedbackAr] = useState<string | null>(null);

  // Step 3: Typing state
  const [typedValue, setTypedValue] = useState('');
  const [typeWrongTries, setTypeWrongTries] = useState(0);
  const [typeShaking, setTypeShaking] = useState(false);
  const [typeSolved, setTypeSolved] = useState(false);
  const [typeFeedbackAr, setTypeFeedbackAr] = useState<string | null>(null);

  const currentWord = SPRINT_WORDS[wordIndex];
  const allLetters = useMemo(() => makeShuffledLetters(currentWord), [currentWord]);

  useEffect(() => () => stopSpeaking(), []);

  const resetWordInteraction = () => {
    setPlacedTiles([]);
    setSlotWrongTries(0);
    setShakeUid(null);
    setTileFeedbackAr(null);
    setTypedValue('');
    setTypeWrongTries(0);
    setTypeShaking(false);
    setTypeSolved(false);
    setTypeFeedbackAr(null);
  };

  const playCurrentWord = () => {
    setPopCount((c) => c + 1);
    void speakText(currentWord.wordEn, { rate: speechRate });
  };

  const switchStep = (nextStep: SprintStep) => {
    stopSpeaking();
    resetWordInteraction();
    setStepMode(nextStep);
    setWordIndex(0);
  };

  const advanceNext = () => {
    stopSpeaking();
    resetWordInteraction();
    if (wordIndex + 1 < SPRINT_WORDS.length) {
      setWordIndex((i) => i + 1);
    } else if (stepMode < 3) {
      setStepMode((s) => (s + 1) as SprintStep);
      setWordIndex(0);
    } else {
      setFinished(true);
    }
  };

  // Step 2 handler: tap a letter tile to fill the next slot
  const handleTapLetter = (tile: LetterTile) => {
    if (placedTiles.some((p) => p.uid === tile.uid)) return;
    const expectedChar = currentWord.wordEn[placedTiles.length];
    if (!expectedChar) return;

    if (tile.char.toLowerCase() === expectedChar.toLowerCase()) {
      const nextPlaced = [...placedTiles, tile];
      setPlacedTiles(nextPlaced);
      setSlotWrongTries(0);
      setTileFeedbackAr(null);

      if (nextPlaced.length === currentWord.wordEn.length) {
        setPopCount((c) => c + 1);
        setTileFeedbackAr(`تركيب صحيح: ${currentWord.wordEn}`);
        void speakText(currentWord.wordEn, { rate: speechRate });
      }
      return;
    }

    const nextWrong = slotWrongTries + 1;
    setSlotWrongTries(nextWrong);
    setShakeUid(tile.uid);
    window.setTimeout(() => setShakeUid(null), 400);

    if (nextWrong >= 2) {
      setTileFeedbackAr('تلميح تلقائي: الحرف التالي الصحيح مميّز باللون الأصفر.');
    } else {
      setTileFeedbackAr('حاولي حرفاً آخر. استمعي لصوت الكلمة لتحديد الحرف التالي.');
    }
  };

  // Step 3 handler: check typed spelling (case-insensitive)
  const handleCheckTyping = (e?: FormEvent) => {
    e?.preventDefault();
    if (typeSolved || !typedValue.trim()) return;

    const cleaned = typedValue.trim().toLowerCase();
    if (cleaned === currentWord.wordEn.toLowerCase()) {
      setTypeSolved(true);
      setPopCount((c) => c + 1);
      setTypeFeedbackAr(`كتابة صحيحة: ${currentWord.wordEn}`);
      void speakText(currentWord.wordEn, { rate: speechRate });
      return;
    }

    const nextTries = typeWrongTries + 1;
    setTypeWrongTries(nextTries);
    setTypeShaking(true);
    window.setTimeout(() => setTypeShaking(false), 400);

    if (nextTries >= 2) {
      const mask = buildMaskHint(currentWord.wordEn, nextTries);
      setTypeFeedbackAr(`تلميح: ${currentWord.hintAr} — شكل الكلمة: ${mask}`);
    } else {
      setTypeFeedbackAr(`حاولي مجدداً. ${currentWord.hintAr}`);
    }
  };

  if (finished) {
    return (
      <StationShell
        titleAr="معسكر حفظ الكلمات الـ 10"
        stepIndex={SPRINT_WORDS.length}
        totalSteps={SPRINT_WORDS.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="معسكر حفظ الكلمات الـ 10"
          summaryAr="أتممتِ الخطوات الثلاث (الاستماع، تركيب الحروف، والكتابة من الذاكرة) لجميع الكلمات العشر المطلوبة للاختبار."
          onContinue={onExit}
          continueLabelAr="العودة للشاشة الرئيسية"
        />
      </StationShell>
    );
  }

  const tilesSolved = placedTiles.length === currentWord.wordEn.length;
  const expectedNextChar = currentWord.wordEn[placedTiles.length]?.toLowerCase() ?? '';
  const availableTiles = allLetters.filter((t) => !placedTiles.some((p) => p.uid === t.uid));

  return (
    <StationShell
      titleAr="معسكر حفظ الكلمات الـ 10"
      stepIndex={wordIndex}
      totalSteps={SPRINT_WORDS.length}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
        {/* 3-Step Switcher */}
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#F3F1EC]">
          {[
            { id: 1 as SprintStep, label: '1. استماع', icon: Headphones },
            { id: 2 as SprintStep, label: '2. حروف', icon: Grid2x2 },
            { id: 3 as SprintStep, label: '3. كتابة', icon: Keyboard },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = stepMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchStep(tab.id)}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  active ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563] hover:text-[#1F2937]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Counter & Category */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            {currentWord.categoryAr}
          </span>
          <span className="text-xs font-semibold text-[#6B7280]">
            الكلمة {wordIndex + 1} من {SPRINT_WORDS.length}
          </span>
        </div>

        {/* STEP 1: Listen & Picture */}
        {stepMode === 1 && (
          <div className="space-y-5 text-center">
            <button
              type="button"
              onClick={playCurrentWord}
              className="w-full p-5 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] transition space-y-4 active:scale-[0.99]"
            >
              <StoryImage
                src={currentWord.image}
                alt={currentWord.wordEn}
                popTrigger={popCount}
                className="w-48 h-48 mx-auto object-contain rounded-2xl"
              />
              <div className="space-y-1">
                <p className="font-en text-4xl font-bold text-[#1F2937]">{currentWord.wordEn}</p>
                <p className="text-lg font-semibold text-[#4B5563]">{currentWord.meaningAr}</p>
              </div>
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0F766E]">
                <Volume2 className="w-4 h-4" />
                <span>انقري للاستماع وحفظ شكل الكلمة</span>
              </span>
            </button>

            <p className="text-xs font-semibold text-[#6B7280] bg-[#FAF9F6] px-4 py-2.5 rounded-xl">
              ملاحظة للحفظ: {currentWord.hintAr}
            </p>

            <button
              type="button"
              onClick={advanceNext}
              className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
            >
              <span>
                {wordIndex + 1 >= SPRINT_WORDS.length
                  ? 'انتقلي إلى الخطوة 2: تركيب الحروف'
                  : 'الكلمة التالية'}
              </span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: Letter Tiles */}
        {stepMode === 2 && (
          <div className="space-y-5 text-center">
            <div className="space-y-2">
              <StoryImage
                src={currentWord.image}
                alt={currentWord.meaningAr}
                popTrigger={popCount}
                onClick={playCurrentWord}
                className="w-40 h-40 mx-auto object-contain rounded-2xl"
              />
              <p className="text-base font-bold text-[#374151]">{currentWord.meaningAr}</p>
              <button
                type="button"
                onClick={playCurrentWord}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] text-sm font-bold transition"
              >
                <Volume2 className="w-4 h-4" />
                <span>اسمعي الكلمة</span>
              </button>
            </div>

            {/* Letter Slots */}
            <div className="flex flex-wrap items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF]" dir="ltr">
              {currentWord.wordEn.split('').map((_, idx) => {
                const filled = placedTiles[idx];
                const isNext = idx === placedTiles.length;
                return (
                  <span
                    key={idx}
                    className={`font-en w-10 h-12 sm:w-11 sm:h-13 rounded-xl text-2xl font-bold flex items-center justify-center border-2 transition ${
                      filled
                        ? tilesSolved
                          ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                          : 'bg-[#0F766E] border-[#0F766E] text-white'
                        : isNext
                          ? 'bg-white border-[#0F766E] border-dashed text-[#9CA3AF]'
                          : 'bg-white border-[#E5E2DC] text-[#D1D5DB]'
                    }`}
                  >
                    {filled ? filled.char : ''}
                  </span>
                );
              })}
            </div>

            {/* Shuffled Letter Bank */}
            {!tilesSolved && (
              <div className="flex flex-wrap items-center justify-center gap-2.5" dir="ltr">
                {availableTiles.map((tile) => {
                  const isHintHighlight =
                    slotWrongTries >= 2 && tile.char.toLowerCase() === expectedNextChar;
                  const isShaking = shakeUid === tile.uid;
                  return (
                    <button
                      key={tile.uid}
                      type="button"
                      onClick={() => handleTapLetter(tile)}
                      className={`font-en w-12 h-13 rounded-2xl text-2xl font-bold border-2 transition active:scale-[0.95] ${
                        isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                      } ${
                        isHintHighlight
                          ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                          : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                      }`}
                    >
                      {tile.char}
                    </button>
                  );
                })}
              </div>
            )}

            {tileFeedbackAr && (
              <div
                className={`p-3.5 rounded-2xl text-sm font-semibold flex items-start gap-2 text-right ${
                  tilesSolved
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : slotWrongTries >= 2
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#F3F1EC] text-[#374151]'
                }`}
              >
                {tilesSolved ? (
                  <Check className="w-5 h-5 shrink-0" />
                ) : (
                  <Lightbulb className="w-5 h-5 shrink-0" />
                )}
                <span>{tileFeedbackAr}</span>
              </div>
            )}

            {!tilesSolved && placedTiles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPlacedTiles([]);
                  setSlotWrongTries(0);
                  setTileFeedbackAr(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-[#F3F1EC] text-[#4B5563] hover:bg-[#E7E5DF]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة ترتيب الحروف</span>
              </button>
            )}

            {tilesSolved && (
              <button
                type="button"
                onClick={advanceNext}
                className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
              >
                <span>
                  {wordIndex + 1 >= SPRINT_WORDS.length
                    ? 'انتقلي إلى الخطوة 3: كتابة الكلمة'
                    : 'الكلمة التالية'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* STEP 3: Type Picture Name from Memory */}
        {stepMode === 3 && (
          <form onSubmit={handleCheckTyping} className="space-y-5 text-center">
            <div className="space-y-2">
              <StoryImage
                src={currentWord.image}
                alt={currentWord.meaningAr}
                popTrigger={popCount}
                onClick={playCurrentWord}
                className="w-40 h-40 mx-auto object-contain rounded-2xl"
              />
              <p className="text-base font-bold text-[#374151]">
                اكتبي اسم الصورة بالإنجليزية ({currentWord.meaningAr}):
              </p>
              <button
                type="button"
                onClick={playCurrentWord}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] text-sm font-bold transition"
              >
                <Volume2 className="w-4 h-4" />
                <span>اسمعي النطق</span>
              </button>
            </div>

            <div dir="ltr">
              <input
                type="text"
                value={typedValue}
                disabled={typeSolved}
                onChange={(e) => setTypedValue(e.target.value)}
                placeholder="Type the word..."
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                className={`w-full font-en text-center text-2xl font-bold py-4 px-5 rounded-2xl border-2 transition ${
                  typeShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                } ${
                  typeSolved
                    ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                    : 'bg-[#FAF9F6] border-[#D6D3CD] focus:border-[#0F766E] text-[#1F2937]'
                }`}
              />
            </div>

            {typeFeedbackAr && (
              <div
                className={`p-3.5 rounded-2xl text-sm font-semibold flex items-start gap-2 text-right ${
                  typeSolved
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : typeWrongTries >= 2
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#F3F1EC] text-[#374151]'
                }`}
              >
                {typeSolved ? (
                  <Check className="w-5 h-5 shrink-0" />
                ) : (
                  <Lightbulb className="w-5 h-5 shrink-0" />
                )}
                <span>{typeFeedbackAr}</span>
              </div>
            )}

            {!typeSolved ? (
              <button
                type="submit"
                disabled={!typedValue.trim()}
                className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base disabled:opacity-50 transition"
              >
                تحقّقي من الكتابة
              </button>
            ) : (
              <button
                type="button"
                onClick={advanceNext}
                className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
              >
                <span>
                  {wordIndex + 1 >= SPRINT_WORDS.length ? 'إنهاء المعسكر' : 'الكلمة التالية'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </form>
        )}
      </div>
    </StationShell>
  );
}
