import { useState, useEffect } from 'react';
import { Volume2, Lightbulb, ArrowLeft, Check } from 'lucide-react';
import type { FoundationCard } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StationCompleteCard } from '../ui/StationCompleteCard';

interface Props {
  cards: FoundationCard[];
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onComplete: () => void;
  onExit: () => void;
}

export function FoundationsBridgeStation({
  cards,
  speechRate,
  onToggleRate,
  onComplete,
  onExit,
}: Props) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'learn' | 'check'>('learn');
  const [attempts, setAttempts] = useState(0);
  const [shakeOption, setShakeOption] = useState<string | null>(null);
  const [eliminatedOption, setEliminatedOption] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [feedbackAr, setFeedbackAr] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const current = cards[index];

  const resetQuestionState = () => {
    setAttempts(0);
    setShakeOption(null);
    setEliminatedOption(null);
    setSolved(false);
    setFeedbackAr(null);
  };

  const handleChoose = (opt: string) => {
    if (solved || !current) return;
    const { quickCheck } = current;

    if (opt === quickCheck.correctAnswer) {
      setSolved(true);
      setFeedbackAr('إجابة صحيحة. استمعي للجملة الكاملة.');
      speakText(quickCheck.speakFull, { rate: speechRate });
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeOption(opt);
    window.setTimeout(() => setShakeOption(null), 400);

    if (nextAttempts >= 2) {
      // Auto-hint: eliminate one wrong option when 3 options exist
      if (quickCheck.options.length >= 3 && !eliminatedOption) {
        const wrongToHide = quickCheck.options.find(
          (o) => o !== quickCheck.correctAnswer && o !== opt
        ) ?? opt;
        setEliminatedOption(wrongToHide);
      }
      setFeedbackAr(quickCheck.hintAr);
    } else {
      setFeedbackAr('حاولي مرة أخرى. لاحظي الفاعل في الجملة.');
    }
  };

  const handleNextStep = () => {
    stopSpeaking();
    if (index + 1 >= cards.length) {
      setFinished(true);
      onComplete();
    } else {
      setIndex((i) => i + 1);
      setPhase('learn');
      resetQuestionState();
    }
  };

  if (finished) {
    return (
      <StationShell
        titleAr="بطاقة التأسيس"
        stepIndex={cards.length}
        totalSteps={cards.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="بطاقة التأسيس"
          summaryAr="راجعتِ ضمائر الفاعل (I, He, She, They)، والفرق بين (a / an)، وصيغة الجمع بإضافة (s)."
          onContinue={onExit}
        />
      </StationShell>
    );
  }

  return (
    <StationShell
      titleAr="بطاقة التأسيس"
      stepIndex={index}
      totalSteps={cards.length}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            {phase === 'learn' ? 'شرح سريع' : 'تطبيق فوري'}
          </span>
          <span className="text-xs font-semibold text-[#6B7280]">
            {index + 1} / {cards.length}
          </span>
        </div>

        {phase === 'learn' ? (
          <>
            <div className="space-y-2 text-center">
              <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">{current.titleAr}</h1>
              <p className="font-en text-lg sm:text-xl font-semibold text-[#0F766E] py-1">
                {current.ruleEn}
              </p>
              <p className="text-base text-[#4B5563] leading-relaxed">{current.explanationAr}</p>
            </div>

            <div className="space-y-3">
              {current.examples.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => speakText(ex.en.replace('→', ' '), { rate: speechRate })}
                  className="w-full flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] active:scale-[0.99] transition text-right"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5" />
                    </span>
                    <span className="text-sm text-[#4B5563]">{ex.ar}</span>
                  </div>
                  <span className="font-en text-lg font-semibold text-[#1F2937]">{ex.en}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setPhase('check');
              }}
              className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
            >
              <span>جرّبي سؤالاً سريعاً</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <div className="space-y-4 text-center">
              <p className="text-base font-bold text-[#374151]">{current.quickCheck.promptAr}</p>

              <div
                className="font-en text-2xl sm:text-3xl font-semibold text-[#1F2937] py-5 px-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] flex flex-wrap items-center justify-center gap-2"
                dir="ltr"
              >
                {current.quickCheck.sentenceBefore && <span>{current.quickCheck.sentenceBefore}</span>}
                <span
                  className={`inline-block min-w-20 px-3 py-1 rounded-xl border-2 border-dashed ${
                    solved
                      ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                      : 'bg-white border-[#0F766E] text-[#0F766E]'
                  }`}
                >
                  {solved ? current.quickCheck.correctAnswer : '___'}
                </span>
                {current.quickCheck.sentenceAfter && <span>{current.quickCheck.sentenceAfter}</span>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" dir="ltr">
              {current.quickCheck.options
                .filter((opt) => opt !== eliminatedOption)
                .map((opt) => {
                  const isCorrectShown = solved && opt === current.quickCheck.correctAnswer;
                  const isShaking = shakeOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={solved}
                      onClick={() => handleChoose(opt)}
                      className={`font-en py-4 px-5 rounded-2xl text-xl font-semibold border-2 transition active:scale-[0.98] ${
                        isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                      } ${
                        isCorrectShown
                          ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                          : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
            </div>

            {feedbackAr && (
              <div
                className={`p-4 rounded-2xl text-sm font-semibold flex items-start gap-2.5 ${
                  solved
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : attempts >= 2
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#F3F1EC] text-[#374151]'
                }`}
              >
                {solved ? (
                  <Check className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <Lightbulb className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <span>{feedbackAr}</span>
              </div>
            )}

            {solved && (
              <button
                type="button"
                onClick={handleNextStep}
                className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
              >
                <span>{index + 1 >= cards.length ? 'إنهاء المحطة' : 'البطاقة التالية'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </>
        )}
      </div>
    </StationShell>
  );
}
