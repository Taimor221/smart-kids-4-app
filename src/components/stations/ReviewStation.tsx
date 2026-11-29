import { useState, useEffect } from 'react';
import { Volume2, ArrowLeft, Check, Lightbulb, Camera } from 'lucide-react';
import type { ReviewQuestion } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  unitTitleEn: string;
  unitTitleAr: string;
  questions: ReviewQuestion[];
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onOpenCameraTutor: () => void;
  onComplete: () => void;
  onExit: () => void;
}

export function ReviewStation({
  unitTitleEn,
  unitTitleAr,
  questions,
  speechRate,
  onToggleRate,
  onOpenCameraTutor,
  onComplete,
  onExit,
}: Props) {
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [shakeOpt, setShakeOpt] = useState<string | null>(null);
  const [eliminatedOpt, setEliminatedOpt] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [feedbackAr, setFeedbackAr] = useState<string | null>(null);
  const [popCount, setPopCount] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const current = questions[index];

  const resetQ = () => {
    setAttempts(0);
    setShakeOpt(null);
    setEliminatedOpt(null);
    setSolved(false);
    setFeedbackAr(null);
  };

  const handleSelect = (opt: string) => {
    if (solved || !current) return;
    if (opt === current.correctAnswer) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr('إجابة صحيحة. التركيب والمعنى متطابقان.');
      speakText(opt, { rate: speechRate });
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeOpt(opt);
    window.setTimeout(() => setShakeOpt(null), 400);

    if (nextAttempts >= 2) {
      if (current.options.length >= 3 && !eliminatedOpt) {
        const toHide =
          current.options.find((o) => o !== current.correctAnswer && o !== opt) ?? opt;
        setEliminatedOpt(toHide);
      }
      setFeedbackAr(`تلميح: ${current.hintAr}`);
    } else {
      setFeedbackAr('حاولي مرة أخرى. اقرئي الخيارات بهدوء.');
    }
  };

  if (finished) {
    return (
      <StationShell
        titleAr="المراجعة والواجب"
        stepIndex={questions.length}
        totalSteps={questions.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="space-y-4 max-w-lg mx-auto w-full">
          <StationCompleteCard
            stationTitleAr="المراجعة والواجب"
            summaryAr={`أتممتِ جميع أسئلة مراجعة وحدة "${unitTitleAr}" (${unitTitleEn}).`}
            onContinue={onExit}
          />
          <button
            type="button"
            onClick={onOpenCameraTutor}
            className="w-full py-3.5 px-5 rounded-2xl bg-white border-2 border-[#0F766E] text-[#0F766E] hover:bg-[#F0FDFA] font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <Camera className="w-5 h-5" />
            <span>تصوير واجب الكتاب للشرح خطوة بخطوة</span>
          </button>
        </div>
      </StationShell>
    );
  }

  return (
    <StationShell
      titleAr="المراجعة والواجب"
      stepIndex={index}
      totalSteps={questions.length}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            مراجعة: {unitTitleAr}
          </span>
          <span className="text-xs font-semibold text-[#6B7280]">
            {index + 1} / {questions.length}
          </span>
        </div>

        <p className="text-base font-bold text-[#1F2937] text-center">{current.promptAr}</p>

        {current.promptEn && (
          <button
            type="button"
            onClick={() => {
              setPopCount((c) => c + 1);
              speakText(current.audioText ?? current.promptEn!, { rate: speechRate });
            }}
            className="mx-auto flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] transition"
            dir="ltr"
          >
            <Volume2 className="w-5 h-5 text-[#0F766E]" />
            <span className="font-en text-xl font-bold text-[#1F2937]">{current.promptEn}</span>
          </button>
        )}

        {current.image && (
          <StoryImage
            src={current.image}
            alt="review item"
            popTrigger={popCount}
            className="w-40 h-40 mx-auto object-contain rounded-2xl"
          />
        )}

        <div className="space-y-3" dir="ltr">
          {current.options
            .filter((o) => o !== eliminatedOpt)
            .map((opt) => {
              const isShaking = shakeOpt === opt;
              const isRight = solved && opt === current.correctAnswer;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={solved}
                  onClick={() => handleSelect(opt)}
                  className={`w-full font-en py-4 px-5 rounded-2xl text-lg font-semibold border-2 text-left flex items-center justify-between transition ${
                    isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                  } ${
                    isRight
                      ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                      : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                  }`}
                >
                  <span>{opt}</span>
                  {isRight && <Check className="w-5 h-5 shrink-0" />}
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
            {solved ? <Check className="w-5 h-5 shrink-0" /> : <Lightbulb className="w-5 h-5 shrink-0" />}
            <span>{feedbackAr}</span>
          </div>
        )}

        {solved && (
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              resetQ();
              if (index + 1 >= questions.length) {
                setFinished(true);
                onComplete();
              } else {
                setIndex((i) => i + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{index + 1 >= questions.length ? 'إنهاء المراجعة' : 'السؤال التالي'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </StationShell>
  );
}
