import { useState, useEffect, useMemo } from 'react';
import { Volume2, ArrowLeft, Lightbulb, Check, Hand } from 'lucide-react';
import type { VocabItem } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  items: VocabItem[];
  vocabLabelAr?: string;
  languagePatterns: { questionEn: string; answerEn: string; noteAr: string }[];
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onComplete: () => void;
  onExit: () => void;
}

type StageKind =
  | 'cards_vocab'
  | 'patterns'
  | 'quiz_audio_vocab'
  | 'cards_act'
  | 'match_drag_act';

const STAGE_ORDER: StageKind[] = [
  'cards_vocab',
  'patterns',
  'quiz_audio_vocab',
  'cards_act',
  'match_drag_act',
];

function buildQuizTriplets(source: VocabItem[]): { target: VocabItem; options: VocabItem[] }[] {
  if (source.length === 0) return [];
  const pickIndices = [1, 3, 5].filter((idx) => idx < source.length);
  const targets = pickIndices.length ? pickIndices.map((i) => source[i]) : source.slice(0, 3);

  return targets.map((target, tIdx) => {
    const others = source.filter((o) => o.id !== target.id);
    const distractors = [
      others[tIdx % others.length],
      others[(tIdx + 2) % others.length],
    ].filter((x, i, arr): x is VocabItem => Boolean(x) && arr.findIndex((y) => y?.id === x.id) === i);

    const options = [target, ...distractors].sort((a, b) => a.wordEn.localeCompare(b.wordEn));
    return { target, options };
  });
}

export function VocabsActionsStation({
  items,
  vocabLabelAr = 'بطاقات المفردات',
  languagePatterns,
  speechRate,
  onToggleRate,
  onComplete,
  onExit,
}: Props) {
  const vocabs = useMemo(
    () => items.filter((i) => i.category === 'vocab' || i.category === 'occupation'),
    [items]
  );
  const actions = useMemo(() => items.filter((i) => i.category === 'action'), [items]);

  const [stageIdx, setStageIdx] = useState(0);
  const [subIdx, setSubIdx] = useState(0);
  const [popCount, setPopCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const [attempts, setAttempts] = useState(0);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [eliminatedId, setEliminatedId] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [feedbackAr, setFeedbackAr] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const stage = STAGE_ORDER[stageIdx];

  useEffect(() => () => stopSpeaking(), []);

  const resetQuizState = () => {
    setAttempts(0);
    setShakeId(null);
    setEliminatedId(null);
    setSolved(false);
    setFeedbackAr(null);
    setIsDragOver(false);
  };

  const audioQuizItems = useMemo(() => buildQuizTriplets(vocabs), [vocabs]);
  const actionMatchItems = useMemo(() => buildQuizTriplets(actions), [actions]);

  const advanceStage = () => {
    stopSpeaking();
    resetQuizState();
    setSubIdx(0);
    if (stageIdx + 1 >= STAGE_ORDER.length) {
      setFinished(true);
      onComplete();
    } else {
      setStageIdx((s) => s + 1);
    }
  };

  const evaluateChoice = (chosenId: string, target: VocabItem, options: VocabItem[]) => {
    if (solved) return;
    if (chosenId === target.id) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr(`مطابقة صحيحة: ${target.wordEn} تعني "${target.meaningAr}".`);
      speakText(target.wordEn, { rate: speechRate });
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeId(chosenId);
    window.setTimeout(() => setShakeId(null), 400);

    if (nextAttempts >= 2) {
      if (options.length >= 3 && !eliminatedId) {
        const toHide = options.find((o) => o.id !== target.id && o.id !== chosenId)?.id ?? chosenId;
        setEliminatedId(toHide);
      }
      setFeedbackAr(`تلميح: الكلمة المطلوبة تعني "${target.meaningAr}". تم تقليص الخيارات إلى اثنين.`);
    } else {
      setFeedbackAr('حاولي مرة أخرى. استمعي للصوت وراقبي الصورة.');
    }
  };

  if (finished) {
    return (
      <StationShell
        titleAr="المفردات والأفعال"
        stepIndex={STAGE_ORDER.length}
        totalSteps={STAGE_ORDER.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="المفردات والأفعال"
          summaryAr="تعرفتِ على جميع مفردات وأفعال الوحدة وأتممتِ تمارين المطابقة الصوتية والسحب والإفلات."
          onContinue={onExit}
        />
      </StationShell>
    );
  }

  if (stage === 'cards_vocab' || stage === 'cards_act') {
    const list = stage === 'cards_vocab' ? vocabs : actions;
    const item = list[subIdx];
    return (
      <StationShell
        titleAr="المفردات والأفعال"
        stepIndex={stageIdx}
        totalSteps={STAGE_ORDER.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 text-center">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
              {stage === 'cards_vocab' ? vocabLabelAr : 'بطاقات الأفعال'}
            </span>
            <span className="text-xs font-semibold text-[#6B7280]">
              {subIdx + 1} / {list.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setPopCount((c) => c + 1);
              speakText(item.wordEn, { rate: speechRate });
            }}
            className="w-full p-5 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] transition space-y-4 active:scale-[0.99]"
          >
            <StoryImage
              src={item.image}
              alt={item.wordEn}
              popTrigger={popCount}
              className="w-48 h-48 mx-auto object-contain rounded-2xl"
            />
            <div className="space-y-1">
              <p className="font-en text-3xl font-bold text-[#1F2937]">{item.wordEn}</p>
              <p className="text-base font-semibold text-[#4B5563]">{item.meaningAr}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E]">
              <Volume2 className="w-4 h-4" />
              <span>انقري للاستماع</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPopCount((c) => c + 1);
              speakText(item.exampleEn, { rate: speechRate });
            }}
            className="w-full py-3 px-4 rounded-2xl bg-[#F3F1EC] hover:bg-[#E7E5DF] flex items-center justify-between gap-3 transition"
          >
            <span className="text-xs font-bold text-[#4B5563]">مثال:</span>
            <span className="font-en text-base font-semibold text-[#1F2937] flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#0F766E]" />
              {item.exampleEn}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              if (subIdx + 1 >= list.length) {
                advanceStage();
              } else {
                setSubIdx((i) => i + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{subIdx + 1 >= list.length ? 'الانتقال للتمرين' : 'البطاقة التالية'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </StationShell>
    );
  }

  if (stage === 'patterns') {
    const pattern = languagePatterns[subIdx];
    return (
      <StationShell
        titleAr="المفردات والأفعال"
        stepIndex={stageIdx}
        totalSteps={STAGE_ORDER.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
              تراكيب السؤال والجواب
            </span>
            <span className="text-xs font-semibold text-[#6B7280]">
              {subIdx + 1} / {languagePatterns.length}
            </span>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => speakText(pattern.questionEn, { rate: speechRate })}
              className="w-full p-5 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] flex items-center justify-between gap-3 transition"
            >
              <Volume2 className="w-5 h-5 text-[#0F766E] shrink-0" />
              <span className="font-en text-2xl font-bold text-[#1F2937]">{pattern.questionEn}</span>
            </button>

            <button
              type="button"
              onClick={() => speakText(pattern.answerEn, { rate: speechRate })}
              className="w-full p-5 rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] hover:border-[#0F766E] flex items-center justify-between gap-3 transition"
            >
              <Volume2 className="w-5 h-5 text-[#0F766E] shrink-0" />
              <span className="font-en text-xl sm:text-2xl font-bold text-[#0F766E]">
                {pattern.answerEn}
              </span>
            </button>
          </div>

          <p className="text-sm text-[#4B5563] text-center bg-[#F3F1EC] p-3.5 rounded-2xl font-semibold">
            {pattern.noteAr}
          </p>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              if (subIdx + 1 >= languagePatterns.length) {
                advanceStage();
              } else {
                setSubIdx((i) => i + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{subIdx + 1 >= languagePatterns.length ? 'بدء مطابقة الصوت' : 'التركيب التالي'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </StationShell>
    );
  }

  if (stage === 'quiz_audio_vocab') {
    const q = audioQuizItems[subIdx];
    return (
      <StationShell
        titleAr="المفردات والأفعال"
        stepIndex={stageIdx}
        totalSteps={STAGE_ORDER.length}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
              مطابقة الصوت بالصورة
            </span>
            <span className="text-xs font-semibold text-[#6B7280]">
              {subIdx + 1} / {audioQuizItems.length}
            </span>
          </div>

          <div className="text-center space-y-3">
            <p className="text-base font-bold text-[#374151]">استمعي للكلمة ثم اختاري الصورة المناسبة:</p>
            <button
              type="button"
              onClick={() => speakText(q.target.wordEn, { rate: speechRate })}
              className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-lg transition active:scale-[0.98]"
            >
              <Volume2 className="w-6 h-6" />
              <span>تشغيل الصوت</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {q.options
              .filter((o) => o.id !== eliminatedId)
              .map((opt) => {
                const isRight = solved && opt.id === q.target.id;
                const isShaking = shakeId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={solved}
                    onClick={() => evaluateChoice(opt.id, q.target, q.options)}
                    className={`p-4 rounded-2xl border-2 transition flex flex-col items-center gap-2 ${
                      isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                    } ${
                      isRight
                        ? 'border-[#15803D] bg-[#DCFCE7]'
                        : 'border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#0F766E]'
                    }`}
                  >
                    <StoryImage
                      src={opt.image}
                      alt="option"
                      popTrigger={isRight ? popCount : 0}
                      className="w-28 h-28 object-contain rounded-xl"
                    />
                    {solved && isRight && (
                      <span className="font-en text-sm font-bold text-[#15803D]">{opt.wordEn}</span>
                    )}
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
                resetQuizState();
                if (subIdx + 1 >= audioQuizItems.length) {
                  advanceStage();
                } else {
                  setSubIdx((i) => i + 1);
                }
              }}
              className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
            >
              <span>التالي</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </StationShell>
    );
  }

  const matchQ = actionMatchItems[subIdx];
  return (
    <StationShell
      titleAr="المفردات والأفعال"
      stepIndex={stageIdx}
      totalSteps={STAGE_ORDER.length}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            <Hand className="w-3.5 h-3.5" />
            <span>سحب وإفلات / نقر للمطابقة</span>
          </span>
          <span className="text-xs font-semibold text-[#6B7280]">
            {subIdx + 1} / {actionMatchItems.length}
          </span>
        </div>

        <p className="text-center text-base font-bold text-[#374151]">
          اسحبي الفعل الصحيح إلى مربع الصورة (أو انقري عليه مباشرة):
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            const droppedId = e.dataTransfer.getData('text/plain');
            if (droppedId) {
              evaluateChoice(droppedId, matchQ.target, matchQ.options);
            }
          }}
          className={`p-5 rounded-2xl border-2 border-dashed flex flex-col items-center gap-4 transition ${
            solved
              ? 'border-[#15803D] bg-[#DCFCE7]/50'
              : isDragOver
                ? 'border-[#0F766E] bg-[#CCFBF1]/40'
                : 'border-[#CBD5E1] bg-[#FAF9F6]'
          }`}
        >
          <StoryImage
            src={matchQ.target.image}
            alt="action"
            popTrigger={popCount}
            className="w-44 h-44 object-contain rounded-2xl"
          />
          <div
            className={`font-en px-6 py-2 rounded-xl text-xl font-bold ${
              solved
                ? 'bg-[#15803D] text-white'
                : 'bg-white border border-[#CBD5E1] text-[#9CA3AF]'
            }`}
          >
            {solved ? matchQ.target.wordEn : 'Drop word here'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" dir="ltr">
          {matchQ.options
            .filter((o) => o.id !== eliminatedId)
            .map((opt) => {
              const isShaking = shakeId === opt.id;
              const isRight = solved && opt.id === matchQ.target.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  draggable={!solved}
                  disabled={solved}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', opt.id);
                    speakText(opt.wordEn, { rate: speechRate });
                  }}
                  onClick={() => {
                    speakText(opt.wordEn, { rate: speechRate });
                    evaluateChoice(opt.id, matchQ.target, matchQ.options);
                  }}
                  className={`font-en py-4 px-4 rounded-2xl text-xl font-semibold border-2 cursor-grab active:cursor-grabbing transition ${
                    isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                  } ${
                    isRight
                      ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                      : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                  }`}
                >
                  {opt.wordEn}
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
              resetQuizState();
              if (subIdx + 1 >= actionMatchItems.length) {
                advanceStage();
              } else {
                setSubIdx((i) => i + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{subIdx + 1 >= actionMatchItems.length ? 'إنهاء المحطة' : 'التالي'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </StationShell>
  );
}
