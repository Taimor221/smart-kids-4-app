import { useState, useEffect, useMemo } from 'react';
import { Volume2, ArrowLeft, RotateCcw, Lightbulb, Check, BookOpen } from 'lucide-react';
import type { GrammarRuleCard, GrammarBuilderTask } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  titleEn: string;
  titleAr: string;
  rules: GrammarRuleCard[];
  tasks: GrammarBuilderTask[];
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onComplete: () => void;
  onExit: () => void;
}

interface TileItem {
  uid: string;
  word: string;
}

function makeShuffledTiles(task: GrammarBuilderTask): TileItem[] {
  const all = [...task.targetWords, ...(task.distractorWords ?? [])];
  const items = all.map((word, idx) => ({ uid: `${task.id}-${idx}-${word}`, word }));
  return [...items].sort((a, b) => {
    const hashA = (a.word.charCodeAt(0) * 13 + a.word.length * 7) % 19;
    const hashB = (b.word.charCodeAt(0) * 13 + b.word.length * 7) % 19;
    return hashA - hashB;
  });
}

export function GrammarLabStation({
  titleEn,
  titleAr,
  rules,
  tasks,
  speechRate,
  onToggleRate,
  onComplete,
  onExit,
}: Props) {
  const totalSteps = tasks.length + 1;
  const [step, setStep] = useState(0);
  const [placed, setPlaced] = useState<TileItem[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [solved, setSolved] = useState(false);
  const [feedbackAr, setFeedbackAr] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [popCount, setPopCount] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const taskIndex = step - 1;
  const currentTask = taskIndex >= 0 ? tasks[taskIndex] : null;

  const allTiles = useMemo(
    () => (currentTask ? makeShuffledTiles(currentTask) : []),
    [currentTask]
  );

  const availableTiles = allTiles.filter((t) => !placed.some((p) => p.uid === t.uid));

  const resetTaskState = () => {
    setPlaced([]);
    setAttempts(0);
    setIsShaking(false);
    setSolved(false);
    setFeedbackAr(null);
    setIsDragOver(false);
  };

  const addTile = (tile: TileItem) => {
    if (solved) return;
    if (placed.some((p) => p.uid === tile.uid)) return;
    speakText(tile.word, { rate: speechRate });
    setPlaced((prev) => [...prev, tile]);
  };

  const removeTile = (uid: string) => {
    if (solved) return;
    setPlaced((prev) => prev.filter((p) => p.uid !== uid));
  };

  const checkSentence = () => {
    if (!currentTask || solved) return;
    const built = placed.map((p) => p.word);
    const target = currentTask.targetWords;

    const isExact =
      built.length === target.length && built.every((word, idx) => word === target[idx]);

    if (isExact) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr('تركيب الجملة صحيح.');
      speakText(target.join(' '), { rate: speechRate });
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 400);

    if (nextAttempts >= 2) {
      setFeedbackAr(`تلميح: ${currentTask.hintAr} (الكلمة المفتاحية مميّزة باللون الأصفر).`);
    } else {
      setFeedbackAr('راجعي ترتيب الكلمات وقاعدة الدرس ثم حاولي مجدداً.');
    }
  };

  if (finished) {
    return (
      <StationShell
        titleAr="مختبر القواعد"
        stepIndex={totalSteps}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="مختبر القواعد"
          summaryAr={`أكملتِ تدريبات قاعدة (${titleAr}) وتركيب الجمل بنجاح.`}
          onContinue={onExit}
        />
      </StationShell>
    );
  }

  if (step === 0) {
    return (
      <StationShell
        titleAr="مختبر القواعد"
        stepIndex={0}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>ملخص القاعدة قبل التركيب</span>
            </span>
            <span className="font-en text-xs font-bold text-[#6B7280]">{titleEn}</span>
          </div>

          <div className="space-y-3">
            {rules.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap" dir="ltr">
                  <span className="font-en text-base sm:text-lg font-bold text-[#1F2937]">
                    {r.pronoun} <span className="text-[#0F766E]">→ {r.beVerb}</span>
                  </span>
                  <span className="font-en text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-[#E5E2DC] text-[#4B5563]">
                    {r.negative}
                  </span>
                </div>
                <p className="text-xs text-[#4B5563]">{r.explanationAr}</p>
                <div className="flex flex-wrap gap-2 pt-1" dir="ltr">
                  <button
                    type="button"
                    onClick={() => speakText(r.exampleEn, { rate: speechRate })}
                    className="font-en text-sm font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#E5E2DC] hover:border-[#0F766E] inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>{r.exampleEn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(r.negativeExampleEn, { rate: speechRate })}
                    className="font-en text-sm font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#E5E2DC] hover:border-[#0F766E] inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>{r.negativeExampleEn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setStep(1);
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>ابدئي تركيب الجمل</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </StationShell>
    );
  }

  if (!currentTask) return null;
  const keyWord = currentTask.targetWords[currentTask.keyWordIndex];

  const modeLabel =
    currentTask.mode === 'negative'
      ? 'صيغة النفي'
      : currentTask.mode === 'question'
        ? 'تكوين سؤال'
        : 'تركيب جملة';

  return (
    <StationShell
      titleAr="مختبر القواعد"
      stepIndex={step}
      totalSteps={totalSteps}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            {modeLabel}
          </span>
          <span className="text-xs font-semibold text-[#6B7280]">
            {taskIndex + 1} / {tasks.length}
          </span>
        </div>

        <p className="text-base font-bold text-[#1F2937] text-center">{currentTask.promptAr}</p>

        {currentTask.questionEn && (
          <button
            type="button"
            onClick={() => {
              setPopCount((c) => c + 1);
              speakText(currentTask.questionEn!, { rate: speechRate });
            }}
            className="mx-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] transition"
            dir="ltr"
          >
            <Volume2 className="w-4 h-4 text-[#0F766E]" />
            <span className="font-en text-lg font-semibold text-[#1F2937]">
              {currentTask.questionEn}
            </span>
          </button>
        )}

        {currentTask.image && (
          <StoryImage
            src={currentTask.image}
            alt="task visual"
            popTrigger={popCount}
            className="w-36 h-36 mx-auto object-contain rounded-2xl"
          />
        )}

        <div
          dir="ltr"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            const uid = e.dataTransfer.getData('text/plain');
            const found = availableTiles.find((t) => t.uid === uid);
            if (found) addTile(found);
          }}
          className={`min-h-[76px] p-4 rounded-2xl border-2 border-dashed flex flex-wrap items-center justify-center gap-2.5 transition ${
            isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]/60' : ''
          } ${
            solved
              ? 'border-[#15803D] bg-[#DCFCE7]/50'
              : isDragOver
                ? 'border-[#0F766E] bg-[#CCFBF1]/30'
                : 'border-[#CBD5E1] bg-[#FAF9F6]'
          }`}
        >
          {placed.length === 0 ? (
            <span className="text-sm text-[#9CA3AF] font-ar">
              اسحبي الكلمات إلى هنا أو انقري عليها بالترتيب
            </span>
          ) : (
            placed.map((tile) => (
              <button
                key={tile.uid}
                type="button"
                disabled={solved}
                onClick={() => removeTile(tile.uid)}
                className={`font-en px-4 py-2.5 rounded-xl text-lg font-bold border transition ${
                  solved
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-[#0F766E] text-white border-[#0F766E] hover:bg-[#115E59]'
                }`}
              >
                {tile.word}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1" dir="ltr">
          {availableTiles.map((tile) => {
            const isHighlightedHint = attempts >= 2 && tile.word === keyWord;
            return (
              <button
                key={tile.uid}
                type="button"
                draggable={!solved}
                disabled={solved}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', tile.uid);
                  speakText(tile.word, { rate: speechRate });
                }}
                onClick={() => addTile(tile)}
                className={`font-en px-4 py-3 rounded-xl text-lg font-semibold border-2 cursor-grab active:cursor-grabbing transition active:scale-[0.97] ${
                  isHighlightedHint
                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                    : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                }`}
              >
                {tile.word}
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

        {!solved ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaced([])}
              disabled={placed.length === 0}
              className="py-3.5 px-4 rounded-2xl bg-white border border-[#E5E2DC] hover:bg-[#F3F1EC] text-[#4B5563] font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة</span>
            </button>
            <button
              type="button"
              onClick={checkSentence}
              disabled={placed.length === 0}
              className="flex-1 py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base disabled:opacity-50 transition"
            >
              تحقّقي من الجملة
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              resetTaskState();
              if (taskIndex + 1 >= tasks.length) {
                setFinished(true);
                onComplete();
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{taskIndex + 1 >= tasks.length ? 'إنهاء المحطة' : 'الجملة التالية'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </StationShell>
  );
}
