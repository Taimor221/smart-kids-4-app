import { useState, useEffect, useMemo } from 'react';
import { Volume2, ArrowLeft, Layers, Check, Lightbulb } from 'lucide-react';
import type { PhonicsWord } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakPhonicsBlend, speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  blends: { blend: string; soundHintAr: string; position?: 'start' | 'end' }[];
  words: PhonicsWord[];
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onComplete: () => void;
  onExit: () => void;
}

export function PhonicsStation({
  blends,
  words,
  speechRate,
  onToggleRate,
  onComplete,
  onExit,
}: Props) {
  const quizTargets = useMemo(() => {
    return blends
      .map((b) => words.find((w) => w.blend === b.blend))
      .filter((w): w is PhonicsWord => Boolean(w));
  }, [blends, words]);

  const blendChoices = useMemo(() => blends.map((b) => b.blend), [blends]);
  const blendsLabel = useMemo(
    () => blends.map((b) => (b.position === 'end' ? `-${b.blend}` : b.blend)).join(' / '),
    [blends]
  );

  const totalSteps = blends.length + quizTargets.length;
  const [step, setStep] = useState(0);
  const [wordIdxInGroup, setWordIdxInGroup] = useState(0);
  const [highlightPart, setHighlightPart] = useState<'onset' | 'rime' | 'word' | 'idle'>('idle');
  const [popCount, setPopCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const [attempts, setAttempts] = useState(0);
  const [shakeVal, setShakeVal] = useState<string | null>(null);
  const [eliminatedVal, setEliminatedVal] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [feedbackAr, setFeedbackAr] = useState<string | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const isQuiz = step >= blends.length;
  const quizIdx = step - blends.length;

  const resetQuiz = () => {
    setAttempts(0);
    setShakeVal(null);
    setEliminatedVal(null);
    setSolved(false);
    setFeedbackAr(null);
  };

  if (finished) {
    return (
      <StationShell
        titleAr="الصوتيات (Phonics)"
        stepIndex={totalSteps}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="الصوتيات (Phonics)"
          summaryAr={`تدرّبتِ على دمج المقاطع الصوتية (${blendsLabel}) ونطق كلمات الوحدة مقطعياً.`}
          onContinue={onExit}
        />
      </StationShell>
    );
  }

  if (!isQuiz) {
    const activeBlend = blends[step];
    const groupWords = words.filter((w) => w.blend === activeBlend.blend);
    const currentWord = groupWords[wordIdxInGroup];
    const isEndBlend = activeBlend.position === 'end' || currentWord?.position === 'end';

    return (
      <StationShell
        titleAr="الصوتيات (Phonics)"
        stepIndex={step}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 text-center">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
              <Layers className="w-3.5 h-3.5" />
              <span>مجموعة الصوت: {isEndBlend ? `-${activeBlend.blend}` : activeBlend.blend}</span>
            </span>
            <span className="text-xs font-semibold text-[#6B7280]">
              {wordIdxInGroup + 1} / {groupWords.length}
            </span>
          </div>

          <p className="text-sm text-[#4B5563] font-semibold">{activeBlend.soundHintAr}</p>

          <StoryImage
            src={currentWord.image}
            alt={currentWord.wordEn}
            popTrigger={popCount}
            onClick={() => {
              setPopCount((c) => c + 1);
              speakPhonicsBlend(
                currentWord.onset,
                currentWord.rime,
                currentWord.wordEn,
                speechRate,
                (part) => setHighlightPart(part)
              );
            }}
            className="w-44 h-44 mx-auto object-contain rounded-2xl"
          />

          <div className="flex items-center justify-center gap-3" dir="ltr">
            <button
              type="button"
              onClick={() => {
                setHighlightPart('onset');
                setPopCount((c) => c + 1);
                speakText(currentWord.onset, {
                  rate: 0.75,
                  onEnd: () => setHighlightPart('idle'),
                });
              }}
              className={`font-en px-6 py-4 rounded-2xl text-3xl font-bold border-2 transition active:scale-[0.97] ${
                highlightPart === 'onset' || highlightPart === 'word'
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : !isEndBlend
                    ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                    : 'bg-[#FAF9F6] text-[#1F2937] border-[#E5E2DC]'
              }`}
            >
              {currentWord.onset}
            </button>

            <span className="font-en text-2xl font-bold text-[#9CA3AF]">+</span>

            <button
              type="button"
              onClick={() => {
                setHighlightPart('rime');
                setPopCount((c) => c + 1);
                speakText(currentWord.rime, {
                  rate: 0.75,
                  onEnd: () => setHighlightPart('idle'),
                });
              }}
              className={`font-en px-6 py-4 rounded-2xl text-3xl font-bold border-2 transition active:scale-[0.97] ${
                highlightPart === 'rime' || highlightPart === 'word'
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : isEndBlend
                    ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                    : 'bg-[#FAF9F6] text-[#1F2937] border-[#E5E2DC]'
              }`}
            >
              {currentWord.rime}
            </button>
          </div>

          <p className="text-sm text-[#6B7280] font-semibold">
            المعنى: <span className="text-[#1F2937]">{currentWord.meaningAr}</span>
          </p>

          <button
            type="button"
            onClick={() => {
              setPopCount((c) => c + 1);
              speakPhonicsBlend(
                currentWord.onset,
                currentWord.rime,
                currentWord.wordEn,
                speechRate,
                (part) => setHighlightPart(part)
              );
            }}
            className="w-full py-3.5 rounded-2xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <Volume2 className="w-5 h-5" />
            <span>دمج ونطق الكلمة كاملة ({currentWord.wordEn})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setHighlightPart('idle');
              if (wordIdxInGroup + 1 < groupWords.length) {
                setWordIdxInGroup((i) => i + 1);
              } else {
                setWordIdxInGroup(0);
                setStep((s) => s + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>
              {wordIdxInGroup + 1 < groupWords.length
                ? 'الكلمة التالية'
                : step + 1 === blends.length
                  ? 'ابدئي تمرين الدمج'
                  : 'المجموعة الصوتية التالية'}
            </span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </StationShell>
    );
  }

  const targetWord = quizTargets[quizIdx];
  const isEndTarget = targetWord.position === 'end';

  const handleChooseBlend = (choice: string) => {
    if (solved) return;
    if (choice === targetWord.blend) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr(`صحيح. ${targetWord.onset} + ${targetWord.rime} = ${targetWord.wordEn}.`);
      speakText(targetWord.wordEn, { rate: speechRate });
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeVal(choice);
    window.setTimeout(() => setShakeVal(null), 400);

    if (nextAttempts >= 2) {
      if (blendChoices.length >= 3 && !eliminatedVal) {
        const toHide = blendChoices.find((b) => b !== targetWord.blend && b !== choice) ?? choice;
        setEliminatedVal(toHide);
      }
      setFeedbackAr(
        `تلميح: استمعي للصوت المفقود في كلمة (${targetWord.meaningAr}). تم حذف أحد الخيارات.`
      );
    } else {
      setFeedbackAr('استمعي للصوت مرة أخرى وركّزي على المقطع المفقود.');
    }
  };

  return (
    <StationShell
      titleAr="الصوتيات (Phonics)"
      stepIndex={step}
      totalSteps={totalSteps}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 text-center">
        <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
          تمرين دمج الأصوات ({quizIdx + 1} / {quizTargets.length})
        </span>

        <p className="text-base font-bold text-[#374151]">
          {isEndTarget
            ? 'اختاري المقطع الصوتي الذي تنتهي به الكلمة:'
            : 'اختاري المقطع الصوتي الذي تبدأ به الكلمة:'}
        </p>

        <StoryImage
          src={targetWord.image}
          alt={targetWord.meaningAr}
          popTrigger={popCount}
          onClick={() => {
            setPopCount((c) => c + 1);
            speakText(targetWord.wordEn, { rate: speechRate });
          }}
          className="w-40 h-40 mx-auto object-contain rounded-2xl"
        />

        <div className="flex items-center justify-center gap-3" dir="ltr">
          {isEndTarget ? (
            <>
              <span className="font-en text-3xl font-bold text-[#1F2937]">{targetWord.onset}</span>
              <span
                className={`font-en px-5 py-2 rounded-xl text-3xl font-bold border-2 border-dashed ${
                  solved
                    ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                    : 'bg-[#FAF9F6] border-[#0F766E] text-[#0F766E]'
                }`}
              >
                {solved ? targetWord.rime : '__'}
              </span>
            </>
          ) : (
            <>
              <span
                className={`font-en px-5 py-2 rounded-xl text-3xl font-bold border-2 border-dashed ${
                  solved
                    ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                    : 'bg-[#FAF9F6] border-[#0F766E] text-[#0F766E]'
                }`}
              >
                {solved ? targetWord.onset : '__'}
              </span>
              <span className="font-en text-3xl font-bold text-[#1F2937]">{targetWord.rime}</span>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setPopCount((c) => c + 1);
              speakText(targetWord.wordEn, { rate: speechRate });
            }}
            className="w-11 h-11 rounded-xl bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center"
            aria-label="استماع للكلمة"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3" dir="ltr">
          {blendChoices
            .filter((b) => b !== eliminatedVal)
            .map((b) => {
              const isShaking = shakeVal === b;
              const isRight = solved && b === targetWord.blend;
              const blendMeta = blends.find((m) => m.blend === b);
              const label = blendMeta?.position === 'end' ? `-${b}` : b;
              return (
                <button
                  key={b}
                  type="button"
                  disabled={solved}
                  onClick={() => handleChooseBlend(b)}
                  className={`font-en py-4 rounded-2xl text-2xl font-bold border-2 transition ${
                    isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                  } ${
                    isRight
                      ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                      : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
        </div>

        {feedbackAr && (
          <div
            className={`p-4 rounded-2xl text-sm font-semibold flex items-start gap-2.5 text-right ${
              solved
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : attempts >= 2
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-[#F3F1EC] text-[#374151]'
            }`}
          >
            {solved ? <Check className="w-5 h-5 shrink-0" /> : <Lightbulb className="w-5 h-5 shrink-0" />}
            <span>{feedbackAr}</span>
          </div>
        )}

        {solved && (
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              resetQuiz();
              if (quizIdx + 1 >= quizTargets.length) {
                setFinished(true);
                onComplete();
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{quizIdx + 1 >= quizTargets.length ? 'إنهاء المحطة' : 'السؤال التالي'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </StationShell>
  );
}
