import { useState, useEffect, useMemo, type FormEvent } from 'react';
import {
  Volume2,
  ArrowLeft,
  Check,
  Lightbulb,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Grid2x2,
  Keyboard,
  RefreshCw,
} from 'lucide-react';
import {
  EXAM_ROUNDS,
  MIDTERM_QUESTIONS,
  type ExamQuestion,
  type MatchQuestion,
  type SpellQuestion,
  type ChoiceQuestion,
  type NegativeQuestion,
} from '../../data/examPrep';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onExit: () => void;
}

interface TileItem {
  uid: string;
  text: string;
}

function deterministicShuffle<T>(items: T[], keyFn: (item: T) => string): T[] {
  const arr = [...items].sort((a, b) => {
    const ka = keyFn(a);
    const kb = keyFn(b);
    const ha = ka.split('').reduce((acc, ch, i) => (acc + ch.charCodeAt(0) * (i + 7)) % 97, 0);
    const hb = kb.split('').reduce((acc, ch, i) => (acc + ch.charCodeAt(0) * (i + 7)) % 97, 0);
    return ha - hb;
  });
  if (arr.length > 1 && arr.every((v, i) => v === items[i])) {
    const first = arr.shift()!;
    arr.push(first);
  }
  return arr;
}

function buildMaskHint(word: string, tries: number): string {
  const chars = word.split('');
  const reveal = Math.min(chars.length - 1, tries >= 3 ? 3 : 2);
  return chars
    .map((c, i) => (i < reveal || (tries >= 3 && i === chars.length - 1) ? c : '_'))
    .join(' ');
}

function getCorrectSummaryEn(q: ExamQuestion): string {
  switch (q.kind) {
    case 'match':
      return q.summaryAnswerEn;
    case 'spell':
      return q.wordEn;
    case 'choice':
      return q.speakFull;
    case 'negative':
      return q.correctDisplayEn;
    case 'unscramble':
      return q.correctDisplayEn;
  }
}

export function MidtermExamStation({ speechRate, onToggleRate, onExit }: Props) {
  const [queue, setQueue] = useState<ExamQuestion[]>(MIDTERM_QUESTIONS);
  const [isMistakeMode, setIsMistakeMode] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Track which question IDs had any mistake during the current run
  const [mistakeIds, setMistakeIds] = useState<string[]>([]);
  // Keep full-exam baseline stats so per-round report stays clear
  const [fullExamMistakeIds, setFullExamMistakeIds] = useState<string[]>([]);
  const [currentHadMistake, setCurrentHadMistake] = useState(false);

  // Shared UI interaction state per question
  const [solved, setSolved] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [feedbackAr, setFeedbackAr] = useState<string | null>(null);
  const [popCount, setPopCount] = useState(0);

  // Round 1 (Match) state
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [selectedImgId, setSelectedImgId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchShakeId, setMatchShakeId] = useState<string | null>(null);
  const [pairWrongTries, setPairWrongTries] = useState(0);

  // Round 2 (Spell) & Round 4 (Negative) input mode toggle
  const [inputMode, setInputMode] = useState<'tiles' | 'type'>('tiles');
  const [placedTiles, setPlacedTiles] = useState<TileItem[]>([]);
  const [typedText, setTypedText] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);

  // Round 3 & 5 (Choice) state
  const [eliminatedOpt, setEliminatedOpt] = useState<string | null>(null);

  const currentQ = queue[qIndex];

  useEffect(() => () => stopSpeaking(), []);

  const resetQuestionUi = () => {
    setCurrentHadMistake(false);
    setSolved(false);
    setAttempts(0);
    setFeedbackAr(null);
    setSelectedWordId(null);
    setSelectedImgId(null);
    setMatchedIds([]);
    setMatchShakeId(null);
    setPairWrongTries(0);
    setPlacedTiles([]);
    setTypedText('');
    setShakeKey(null);
    setEliminatedOpt(null);
  };

  const recordMistake = () => {
    if (!currentQ) return;
    setCurrentHadMistake(true);
    setMistakeIds((prev) => (prev.includes(currentQ.id) ? prev : [...prev, currentQ.id]));
  };

  const handleAdvance = () => {
    stopSpeaking();
    if (qIndex + 1 >= queue.length) {
      if (!isMistakeMode) {
        setFullExamMistakeIds(mistakeIds);
      }
      setShowResults(true);
    } else {
      setQIndex((i) => i + 1);
      resetQuestionUi();
    }
  };

  const startMistakeReview = () => {
    const missedQuestions = MIDTERM_QUESTIONS.filter((q) => mistakeIds.includes(q.id));
    if (missedQuestions.length === 0) return;
    stopSpeaking();
    setQueue(missedQuestions);
    setIsMistakeMode(true);
    setMistakeIds([]);
    setQIndex(0);
    setShowResults(false);
    resetQuestionUi();
  };

  const restartFullExam = () => {
    stopSpeaking();
    setQueue(MIDTERM_QUESTIONS);
    setIsMistakeMode(false);
    setMistakeIds([]);
    setFullExamMistakeIds([]);
    setQIndex(0);
    setShowResults(false);
    resetQuestionUi();
  };

  // Precomputed shuffled items for current question
  const matchShuffledImages = useMemo(() => {
    if (!currentQ || currentQ.kind !== 'match') return [];
    return deterministicShuffle(currentQ.pairs, (p) => `${p.id}-img`);
  }, [currentQ]);

  const spellShuffledLetters = useMemo(() => {
    if (!currentQ || currentQ.kind !== 'spell') return [];
    const tiles: TileItem[] = currentQ.wordEn
      .split('')
      .map((ch, idx) => ({ uid: `${currentQ.id}-ch-${idx}-${ch}`, text: ch }));
    return deterministicShuffle(tiles, (t) => t.uid);
  }, [currentQ]);

  const wordBankTiles = useMemo(() => {
    if (!currentQ) return [];
    if (currentQ.kind === 'negative') {
      const all = [...currentQ.targetWords, ...currentQ.distractorWords];
      const tiles: TileItem[] = all.map((w, idx) => ({ uid: `${currentQ.id}-w-${idx}-${w}`, text: w }));
      return deterministicShuffle(tiles, (t) => t.uid);
    }
    if (currentQ.kind === 'unscramble') {
      const tiles: TileItem[] = currentQ.targetWords.map((w, idx) => ({
        uid: `${currentQ.id}-w-${idx}-${w}`,
        text: w,
      }));
      return deterministicShuffle(tiles, (t) => t.uid);
    }
    return [];
  }, [currentQ]);

  // Compute progress dots cleanly per current round (keeps bar compact: 4–8 dots)
  const { shellTitleAr, dotIndex, dotTotal, roundSubtitleAr } = useMemo(() => {
    if (showResults || !currentQ) {
      return {
        shellTitleAr: isMistakeMode ? 'تدريب على أخطائي فقط' : 'نتيجة الاختبار الشامل',
        dotIndex: 1,
        dotTotal: 1,
        roundSubtitleAr: '',
      };
    }

    if (isMistakeMode) {
      return {
        shellTitleAr: `تدرّبي على أخطائي (${qIndex + 1} / ${queue.length})`,
        dotIndex: qIndex,
        dotTotal: Math.min(queue.length, 10),
        roundSubtitleAr: 'إعادة طرح الأسئلة التي أخطأتِ فيها فقط حتى الإتقان',
      };
    }

    const roundMeta = EXAM_ROUNDS.find((r) => r.id === currentQ.round)!;
    // For Round 5 (14 items: 6 pronoun items + 8 sentence items), split dot bar cleanly into 5A & 5B
    if (currentQ.round === 5) {
      const isPartA = currentQ.id.startsWith('ex-r5-p');
      const partQuestions = queue.filter(
        (q) => q.round === 5 && q.id.startsWith(isPartA ? 'ex-r5-p' : 'ex-r5-s')
      );
      const localIdx = partQuestions.findIndex((q) => q.id === currentQ.id);
      return {
        shellTitleAr: `الجولة 5 من 6: ${roundMeta.titleAr} (${isPartA ? 'أ' : 'ب'})`,
        dotIndex: Math.max(0, localIdx),
        dotTotal: partQuestions.length,
        roundSubtitleAr: isPartA ? 'الجزء الأول: تحويل الضمير إلى صفة ملكية' : 'الجزء الثاني: إكمال الجمل حسب الصورة والسياق',
      };
    }

    const roundQuestions = queue.filter((q) => q.round === currentQ.round);
    const localIdx = roundQuestions.findIndex((q) => q.id === currentQ.id);
    return {
      shellTitleAr: `الجولة ${currentQ.round} من 6: ${roundMeta.titleAr}`,
      dotIndex: Math.max(0, localIdx),
      dotTotal: roundQuestions.length,
      roundSubtitleAr: roundMeta.subtitleAr,
    };
  }, [currentQ, isMistakeMode, qIndex, queue, showResults]);

  // ==================== RESULTS & SMART MISTAKE REVIEW SCREEN ====================
  if (showResults) {
    const remainingMistakes = MIDTERM_QUESTIONS.filter((q) => mistakeIds.includes(q.id));
    const reportMistakeSet = new Set(isMistakeMode ? mistakeIds : fullExamMistakeIds);

    const roundStats = EXAM_ROUNDS.map((r) => {
      const total = MIDTERM_QUESTIONS.filter((q) => q.round === r.id).length;
      const missed = MIDTERM_QUESTIONS.filter(
        (q) => q.round === r.id && reportMistakeSet.has(q.id)
      ).length;
      return { ...r, total, correct: total - missed, missed };
    });

    const totalAll = MIDTERM_QUESTIONS.length;
    const totalCorrect = totalAll - reportMistakeSet.size;
    const percent = Math.round((totalCorrect / totalAll) * 100);

    return (
      <StationShell
        titleAr={isMistakeMode ? 'تقرير مراجعة الأخطاء' : 'تقرير الاختبار الشامل (الوحدات 1–3)'}
        stepIndex={1}
        totalSteps={1}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          {/* Objective Header */}
          <div className="text-center space-y-2">
            <div
              className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
                remainingMistakes.length === 0
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#CCFBF1] text-[#0F766E]'
              }`}
            >
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h2 className="text-xl font-bold text-[#1F2937]">
              {isMistakeMode
                ? remainingMistakes.length === 0
                  ? 'تم إتقان جميع الأخطاء بنجاح'
                  : 'تقرير جولة مراجعة الأخطاء'
                : 'نتيجة الاختبار الشامل: الوحدات 1–3'}
            </h2>

            <p className="text-sm font-semibold text-[#4B5563]">
              {isMistakeMode
                ? remainingMistakes.length === 0
                  ? 'أجبتِ عن جميع الأسئلة التي أخطأتِ فيها سابقاً دون أخطاء.'
                  : `تبقّى ${remainingMistakes.length} سؤال يحتاج مراجعة إضافية.`
                : `الإجابات الصحيحة من المحاولة الأولى: ${totalCorrect} من ${totalAll} (${percent}%)`}
            </p>
          </div>

          {/* Per-Round Objective Breakdown */}
          {!isMistakeMode && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-[#374151]">النتيجة لكل جولة:</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {roundStats.map((rs) => (
                  <div
                    key={rs.id}
                    className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#6B7280]">الجولة {rs.id}</p>
                      <p className="text-sm font-bold text-[#1F2937] truncate">{rs.titleAr}</p>
                    </div>
                    <span
                      className={`shrink-0 font-en text-xs font-bold px-2.5 py-1 rounded-lg ${
                        rs.missed === 0
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {rs.correct} / {rs.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missed Items List */}
          {remainingMistakes.length > 0 && (
            <div className="space-y-3 p-4 rounded-2xl bg-[#FEF3C7]/45 border border-[#F59E0B]/35">
              <div className="flex items-center gap-2 text-sm font-bold text-[#92400E]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>الكلمات والقواعد التي تحتاج مراجعة ({remainingMistakes.length}):</span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pl-1">
                {remainingMistakes.map((mq) => {
                  const ans = getCorrectSummaryEn(mq);
                  return (
                    <button
                      key={mq.id}
                      type="button"
                      onClick={() => void speakText(ans, { rate: speechRate })}
                      className="w-full p-3 rounded-xl bg-white border border-[#E7E5DF] hover:border-[#0F766E] flex items-center justify-between gap-3 text-right transition"
                    >
                      <span className="text-xs font-bold text-[#374151]">{mq.labelAr}</span>
                      <span className="font-en text-xs font-bold text-[#0F766E] inline-flex items-center gap-1 shrink-0">
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{ans}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-1">
            {remainingMistakes.length > 0 && (
              <button
                type="button"
                onClick={startMistakeReview}
                className="w-full py-4 px-5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
              >
                <RefreshCw className="w-5 h-5" />
                <span>تدرّبي على أخطائي فقط ({remainingMistakes.length})</span>
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={restartFullExam}
                className="py-3.5 px-4 rounded-2xl bg-white border border-[#D6D3CD] hover:bg-[#F3F1EC] text-[#374151] font-bold text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة الاختبار الشامل</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className={`py-3.5 px-4 rounded-2xl font-bold text-sm inline-flex items-center justify-center gap-2 transition ${
                  remainingMistakes.length === 0
                    ? 'bg-[#0F766E] hover:bg-[#115E59] text-white'
                    : 'bg-[#F3F1EC] hover:bg-[#E7E5DF] text-[#374151]'
                }`}
              >
                <span>العودة للشاشة الرئيسية</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </StationShell>
    );
  }

  if (!currentQ) return null;

  // ==================== ROUND 1 HANDLER: MATCH ====================
  const evaluateMatchPair = (wordId: string, imgId: string, q: MatchQuestion) => {
    if (wordId === imgId) {
      const nextMatched = [...matchedIds, wordId];
      setMatchedIds(nextMatched);
      setSelectedWordId(null);
      setSelectedImgId(null);
      setPairWrongTries(0);
      setPopCount((c) => c + 1);

      const pair = q.pairs.find((p) => p.id === wordId);
      if (pair) {
        void speakText(pair.wordEn, { rate: speechRate });
      }

      if (nextMatched.length === q.pairs.length) {
        setSolved(true);
        setFeedbackAr('تم توصيل جميع الكلمات بالصور المطابقة.');
      } else {
        setFeedbackAr(null);
      }
      return;
    }

    recordMistake();
    const nextTries = pairWrongTries + 1;
    setPairWrongTries(nextTries);
    setMatchShakeId(imgId);
    window.setTimeout(() => setMatchShakeId(null), 400);
    setSelectedImgId(null);

    if (nextTries >= 2) {
      setFeedbackAr('تلميح تلقائي: الصورة المطابقة للكلمة المختارة مميّزة بإطار أصفر.');
    } else {
      setFeedbackAr('الصورة لا تطابق الكلمة المختارة. استمعي للكلمة وحاولي مجدداً.');
    }
  };

  const handleMatchWordClick = (pairId: string, wordEn: string, q: MatchQuestion) => {
    if (matchedIds.includes(pairId) || solved) return;
    void speakText(wordEn, { rate: speechRate });
    setSelectedWordId(pairId);
    setPairWrongTries(0);
    if (selectedImgId) {
      evaluateMatchPair(pairId, selectedImgId, q);
    }
  };

  const handleMatchImageClick = (pairId: string, q: MatchQuestion) => {
    if (matchedIds.includes(pairId) || solved) return;
    if (selectedWordId) {
      evaluateMatchPair(selectedWordId, pairId, q);
    } else {
      setSelectedImgId(pairId);
    }
  };

  // ==================== ROUND 2 HANDLERS: SPELL ====================
  const handleSpellTileTap = (tile: TileItem, q: SpellQuestion) => {
    if (solved || placedTiles.some((p) => p.uid === tile.uid)) return;
    const expectedChar = q.wordEn[placedTiles.length];
    if (!expectedChar) return;

    if (tile.text.toLowerCase() === expectedChar.toLowerCase()) {
      const next = [...placedTiles, tile];
      setPlacedTiles(next);
      setAttempts(0);
      setFeedbackAr(null);
      if (next.length === q.wordEn.length) {
        setSolved(true);
        setPopCount((c) => c + 1);
        setFeedbackAr(`كتابة صحيحة: ${q.wordEn}`);
        void speakText(q.wordEn, { rate: speechRate });
      }
      return;
    }

    recordMistake();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeKey(tile.uid);
    window.setTimeout(() => setShakeKey(null), 400);
    setFeedbackAr(
      nextAttempts >= 2
        ? 'تلميح تلقائي: الحرف التالي الصحيح مميّز باللون الأصفر.'
        : 'حرف غير مطابق لهذا الموضع. استمعي للصوت وحاولي مجدداً.'
    );
  };

  const handleSpellTypedSubmit = (e: FormEvent, q: SpellQuestion) => {
    e.preventDefault();
    if (solved || !typedText.trim()) return;
    if (typedText.trim().toLowerCase() === q.wordEn.toLowerCase()) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr(`كتابة صحيحة: ${q.wordEn}`);
      void speakText(q.wordEn, { rate: speechRate });
      return;
    }

    recordMistake();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeKey('typed');
    window.setTimeout(() => setShakeKey(null), 400);
    setFeedbackAr(
      nextAttempts >= 2
        ? `تلميح: ${q.hintAr} — ${buildMaskHint(q.wordEn, nextAttempts)}`
        : `حاولي مجدداً. ${q.hintAr}`
    );
  };

  // ==================== ROUND 3 & 5 HANDLER: CHOICE ====================
  const handleChoiceSelect = (opt: string, q: ChoiceQuestion) => {
    if (solved) return;
    if (opt === q.correctAnswer) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr('إجابة صحيحة.');
      void speakText(q.speakFull, { rate: speechRate });
      return;
    }

    recordMistake();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeKey(opt);
    window.setTimeout(() => setShakeKey(null), 400);

    if (nextAttempts >= 2) {
      if (q.options.length >= 3 && !eliminatedOpt) {
        const toHide = q.options.find((o) => o !== q.correctAnswer && o !== opt) ?? opt;
        setEliminatedOpt(toHide);
      }
      setFeedbackAr(`تلميح: ${q.hintAr}`);
    } else {
      setFeedbackAr('حاولي مرة أخرى. لاحظي الضمير أو الصيغة في السؤال.');
    }
  };

  // ==================== ROUND 4 & 6 HANDLERS: NEGATIVE / UNSCRAMBLE ====================
  const handleWordTileAdd = (tile: TileItem) => {
    if (solved || placedTiles.some((p) => p.uid === tile.uid)) return;
    void speakText(tile.text, { rate: speechRate });
    setPlacedTiles((prev) => [...prev, tile]);
  };

  const handleWordTileRemove = (uid: string) => {
    if (solved) return;
    setPlacedTiles((prev) => prev.filter((p) => p.uid !== uid));
  };

  const handleCheckWordOrder = (targetWords: string[], hintAr: string, speakFinal: string) => {
    if (solved) return;
    const built = placedTiles.map((t) => t.text);
    const isExact =
      built.length === targetWords.length && built.every((w, i) => w === targetWords[i]);

    if (isExact) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr('تركيب الجملة صحيح.');
      void speakText(speakFinal, { rate: speechRate });
      return;
    }

    recordMistake();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeKey('tray');
    window.setTimeout(() => setShakeKey(null), 400);
    setFeedbackAr(
      nextAttempts >= 2
        ? `تلميح: ${hintAr} (الكلمة التالية الصحيحة مميّزة باللون الأصفر).`
        : 'راجعي ترتيب الكلمات ثم حاولي مجدداً.'
    );
  };

  const handleCheckNegativeTyped = (e: FormEvent, q: NegativeQuestion) => {
    e.preventDefault();
    if (solved || !typedText.trim()) return;
    const normalized = typedText.trim().toLowerCase().replace(/\s+/g, ' ');
    if (q.acceptedTyped.includes(normalized)) {
      setSolved(true);
      setPopCount((c) => c + 1);
      setFeedbackAr(`تحويل صحيح: ${q.correctDisplayEn}`);
      void speakText(q.correctDisplayEn, { rate: speechRate });
      return;
    }

    recordMistake();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeKey('typed');
    window.setTimeout(() => setShakeKey(null), 400);
    setFeedbackAr(
      nextAttempts >= 2
        ? `تلميح: ${q.hintAr} (مثال: ${q.targetWords.slice(0, 2).join(' ')} ...)`
        : `راجعي صيغة النفي. ${q.hintAr}`
    );
  };

  // ==================== RENDER ACTIVE QUESTION ====================
  return (
    <StationShell
      titleAr={shellTitleAr}
      stepIndex={dotIndex}
      totalSteps={dotTotal}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-5 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            {isMistakeMode ? 'مراجعة أخطائي' : `الجولة ${currentQ.round} من 6`}
          </span>
          <span className="text-xs font-semibold text-[#6B7280]">{roundSubtitleAr}</span>
        </div>

        {/* ---------- KIND 1: MATCH WORDS & PICTURES ---------- */}
        {currentQ.kind === 'match' && (
          <div className="space-y-5">
            <p className="text-base font-bold text-[#1F2937] text-center">
              انقري على الكلمة لسماعها ثم انقري على الصورة المطابقة لها:
            </p>

            {/* 3 Words */}
            <div className="grid grid-cols-3 gap-2.5" dir="ltr">
              {currentQ.pairs.map((p) => {
                const isMatched = matchedIds.includes(p.id);
                const isSelected = selectedWordId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleMatchWordClick(p.id, p.wordEn, currentQ)}
                    className={`font-en py-3.5 px-2 rounded-2xl text-base sm:text-lg font-bold border-2 inline-flex items-center justify-center gap-1.5 transition ${
                      isMatched
                        ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                        : isSelected
                          ? 'bg-[#0F766E] border-[#0F766E] text-white'
                          : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                    }`}
                  >
                    {isMatched ? (
                      <Check className="w-4 h-4 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0 opacity-80" />
                    )}
                    <span className="truncate">{p.wordEn}</span>
                  </button>
                );
              })}
            </div>

            {/* 3 Pictures */}
            <div className="grid grid-cols-3 gap-3">
              {matchShuffledImages.map((p) => {
                const isMatched = matchedIds.includes(p.id);
                const isSelected = selectedImgId === p.id;
                const isHintTarget =
                  pairWrongTries >= 2 && selectedWordId === p.id && !isMatched;
                const isShaking = matchShakeId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleMatchImageClick(p.id, currentQ)}
                    className={`p-2.5 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition ${
                      isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                    } ${
                      isMatched
                        ? 'bg-[#DCFCE7]/60 border-[#15803D]'
                        : isHintTarget
                          ? 'bg-[#FEF3C7]/60 border-[#D97706]'
                          : isSelected
                            ? 'bg-[#F0FDFA] border-[#0F766E]'
                            : 'bg-[#FAF9F6] border-[#E5E2DC] hover:border-[#0F766E]'
                    }`}
                  >
                    <StoryImage
                      src={p.image}
                      alt={p.meaningAr}
                      popTrigger={isMatched ? popCount : 0}
                      className="w-24 h-24 sm:w-28 sm:h-28 object-contain rounded-xl"
                    />
                    {isMatched && (
                      <span className="font-en text-xs font-bold text-[#15803D]">{p.wordEn}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ---------- KIND 2: LOOK AND WRITE (TILES OR TYPING) ---------- */}
        {currentQ.kind === 'spell' && (
          <div className="space-y-5 text-center">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F3F1EC] max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => {
                  setInputMode('tiles');
                  setFeedbackAr(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  inputMode === 'tiles' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563]'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>لوحة الحروف</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('type');
                  setFeedbackAr(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  inputMode === 'type' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563]'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>كتابة مباشرة</span>
              </button>
            </div>

            <div className="space-y-2">
              <StoryImage
                src={currentQ.image}
                alt={currentQ.meaningAr}
                popTrigger={popCount}
                onClick={() => {
                  setPopCount((c) => c + 1);
                  void speakText(currentQ.wordEn, { rate: speechRate });
                }}
                className="w-40 h-40 mx-auto object-contain rounded-2xl"
              />
              <p className="text-base font-bold text-[#1F2937]">
                {currentQ.meaningAr}{' '}
                <span className="text-xs font-semibold text-[#0F766E]">({currentQ.categoryAr})</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setPopCount((c) => c + 1);
                  void speakText(currentQ.wordEn, { rate: speechRate });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] text-sm font-bold transition"
              >
                <Volume2 className="w-4 h-4" />
                <span>اسمعي الكلمة</span>
              </button>
            </div>

            {inputMode === 'tiles' ? (
              <div className="space-y-4">
                <div
                  className="flex flex-wrap items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF]"
                  dir="ltr"
                >
                  {currentQ.wordEn.split('').map((_, idx) => {
                    const filled = placedTiles[idx];
                    return (
                      <span
                        key={idx}
                        className={`font-en w-10 h-12 rounded-xl text-2xl font-bold flex items-center justify-center border-2 ${
                          filled
                            ? solved
                              ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                              : 'bg-[#0F766E] border-[#0F766E] text-white'
                            : idx === placedTiles.length
                              ? 'bg-white border-[#0F766E] border-dashed'
                              : 'bg-white border-[#E5E2DC]'
                        }`}
                      >
                        {filled ? filled.text : ''}
                      </span>
                    );
                  })}
                </div>

                {!solved && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5" dir="ltr">
                    {spellShuffledLetters
                      .filter((t) => !placedTiles.some((p) => p.uid === t.uid))
                      .map((tile) => {
                        const expected = currentQ.wordEn[placedTiles.length]?.toLowerCase() ?? '';
                        const isHint = attempts >= 2 && tile.text.toLowerCase() === expected;
                        return (
                          <button
                            key={tile.uid}
                            type="button"
                            onClick={() => handleSpellTileTap(tile, currentQ)}
                            className={`font-en w-12 h-13 rounded-2xl text-2xl font-bold border-2 transition active:scale-[0.95] ${
                              shakeKey === tile.uid
                                ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]'
                                : ''
                            } ${
                              isHint
                                ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                                : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                            }`}
                          >
                            {tile.text}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={(e) => handleSpellTypedSubmit(e, currentQ)} className="space-y-4">
                <div dir="ltr">
                  <input
                    type="text"
                    value={typedText}
                    disabled={solved}
                    onChange={(e) => setTypedText(e.target.value)}
                    placeholder="Type the word..."
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    className={`w-full font-en text-center text-2xl font-bold py-4 px-5 rounded-2xl border-2 transition ${
                      shakeKey === 'typed'
                        ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]'
                        : ''
                    } ${
                      solved
                        ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                        : 'bg-[#FAF9F6] border-[#D6D3CD] focus:border-[#0F766E] text-[#1F2937]'
                    }`}
                  />
                </div>
                {!solved && (
                  <button
                    type="submit"
                    disabled={!typedText.trim()}
                    className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base disabled:opacity-50 transition"
                  >
                    تحقّقي من الإجابة
                  </button>
                )}
              </form>
            )}
          </div>
        )}

        {/* ---------- KIND 3: CHOICE (CONTRACTIONS & POSSESSIVE ADJECTIVES) ---------- */}
        {currentQ.kind === 'choice' && (
          <div className="space-y-5 text-center">
            <p className="text-base font-bold text-[#1F2937]">{currentQ.promptAr}</p>

            {currentQ.image && (
              <StoryImage
                src={currentQ.image}
                alt="question visual"
                popTrigger={popCount}
                onClick={() => void speakText(currentQ.speakFull, { rate: speechRate })}
                className="w-40 h-40 mx-auto object-contain rounded-2xl"
              />
            )}

            {currentQ.contextNoteAr && (
              <p className="text-xs font-bold px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#E7E5DF] text-[#4B5563] inline-block">
                {currentQ.contextNoteAr}
              </p>
            )}

            {currentQ.promptEn && (
              <div
                className="font-en text-3xl font-bold text-[#1F2937] py-4 px-5 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF]"
                dir="ltr"
              >
                {currentQ.promptEn}
              </div>
            )}

            {(currentQ.sentenceBefore || currentQ.sentenceAfter) && (
              <div
                className="font-en text-2xl sm:text-3xl font-semibold text-[#1F2937] py-4 px-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] flex flex-wrap items-center justify-center gap-2"
                dir="ltr"
              >
                {currentQ.sentenceBefore && <span>{currentQ.sentenceBefore}</span>}
                <span
                  className={`inline-block min-w-20 px-3 py-1 rounded-xl border-2 border-dashed ${
                    solved
                      ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                      : 'bg-white border-[#0F766E] text-[#0F766E]'
                  }`}
                >
                  {solved ? currentQ.correctAnswer : '___'}
                </span>
                {currentQ.sentenceAfter && <span>{currentQ.sentenceAfter}</span>}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" dir="ltr">
              {currentQ.options
                .filter((o) => o !== eliminatedOpt)
                .map((opt) => {
                  const isRight = solved && opt === currentQ.correctAnswer;
                  const isShaking = shakeKey === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={solved}
                      onClick={() => handleChoiceSelect(opt, currentQ)}
                      className={`font-en py-4 px-5 rounded-2xl text-xl font-bold border-2 transition active:scale-[0.98] ${
                        isShaking ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]' : ''
                      } ${
                        isRight
                          ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                          : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* ---------- KIND 4: MAKE IT NEGATIVE ---------- */}
        {currentQ.kind === 'negative' && (
          <div className="space-y-5 text-center">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F3F1EC] max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => {
                  setInputMode('tiles');
                  setFeedbackAr(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  inputMode === 'tiles' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563]'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>تركيب الكلمات</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('type');
                  setFeedbackAr(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  inputMode === 'type' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563]'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>كتابة مباشرة</span>
              </button>
            </div>

            <p className="text-base font-bold text-[#1F2937]">حوّلي الجملة المثبتة التالية إلى النفي:</p>

            <button
              type="button"
              onClick={() => void speakText(currentQ.positiveEn, { rate: speechRate })}
              className="mx-auto flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF] hover:border-[#0F766E] transition"
              dir="ltr"
            >
              <Volume2 className="w-5 h-5 text-[#0F766E]" />
              <span className="font-en text-xl font-bold text-[#1F2937]">
                {currentQ.positiveEn}
              </span>
            </button>

            <StoryImage
              src={currentQ.image}
              alt="negative sentence visual"
              popTrigger={popCount}
              className="w-36 h-36 mx-auto object-contain rounded-2xl"
            />

            {inputMode === 'tiles' ? (
              <div className="space-y-4">
                <div
                  dir="ltr"
                  className={`min-h-[72px] p-4 rounded-2xl border-2 border-dashed flex flex-wrap items-center justify-center gap-2 transition ${
                    shakeKey === 'tray' ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]/60' : ''
                  } ${
                    solved
                      ? 'border-[#15803D] bg-[#DCFCE7]/50'
                      : 'border-[#CBD5E1] bg-[#FAF9F6]'
                  }`}
                >
                  {placedTiles.length === 0 ? (
                    <span className="text-sm text-[#9CA3AF] font-ar">
                      انقري على الكلمات بالترتيب لتكوين الجملة المنفية
                    </span>
                  ) : (
                    placedTiles.map((tile) => (
                      <button
                        key={tile.uid}
                        type="button"
                        disabled={solved}
                        onClick={() => handleWordTileRemove(tile.uid)}
                        className={`font-en px-4 py-2.5 rounded-xl text-lg font-bold border transition ${
                          solved
                            ? 'bg-[#15803D] text-white border-[#15803D]'
                            : 'bg-[#0F766E] text-white border-[#0F766E]'
                        }`}
                      >
                        {tile.text}
                      </button>
                    ))
                  )}
                </div>

                {!solved && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5" dir="ltr">
                    {wordBankTiles
                      .filter((t) => !placedTiles.some((p) => p.uid === t.uid))
                      .map((tile) => {
                        const nextExpected = currentQ.targetWords[placedTiles.length];
                        const isHint = attempts >= 2 && tile.text === nextExpected;
                        return (
                          <button
                            key={tile.uid}
                            type="button"
                            onClick={() => handleWordTileAdd(tile)}
                            className={`font-en px-4 py-3 rounded-xl text-lg font-semibold border-2 transition active:scale-[0.97] ${
                              isHint
                                ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                                : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                            }`}
                          >
                            {tile.text}
                          </button>
                        );
                      })}
                  </div>
                )}

                {!solved && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPlacedTiles([])}
                      disabled={placedTiles.length === 0}
                      className="py-3.5 px-4 rounded-2xl bg-white border border-[#E5E2DC] text-[#4B5563] font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>إعادة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCheckWordOrder(
                          currentQ.targetWords,
                          currentQ.hintAr,
                          currentQ.correctDisplayEn
                        )
                      }
                      disabled={placedTiles.length === 0}
                      className="flex-1 py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base disabled:opacity-50 transition"
                    >
                      تحقّقي من النفي
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => handleCheckNegativeTyped(e, currentQ)}
                className="space-y-4"
              >
                <div dir="ltr">
                  <input
                    type="text"
                    value={typedText}
                    disabled={solved}
                    onChange={(e) => setTypedText(e.target.value)}
                    placeholder="Write the negative sentence..."
                    autoCapitalize="sentences"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    className={`w-full font-en text-center text-xl font-bold py-4 px-5 rounded-2xl border-2 transition ${
                      shakeKey === 'typed'
                        ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]'
                        : ''
                    } ${
                      solved
                        ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                        : 'bg-[#FAF9F6] border-[#D6D3CD] focus:border-[#0F766E] text-[#1F2937]'
                    }`}
                  />
                </div>
                {!solved && (
                  <button
                    type="submit"
                    disabled={!typedText.trim()}
                    className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base disabled:opacity-50 transition"
                  >
                    تحقّقي من الكتابة
                  </button>
                )}
              </form>
            )}
          </div>
        )}

        {/* ---------- KIND 5: UNSCRAMBLE SENTENCES ---------- */}
        {currentQ.kind === 'unscramble' && (
          <div className="space-y-5 text-center">
            <p className="text-base font-bold text-[#1F2937]">{currentQ.promptAr}</p>

            {currentQ.image && (
              <StoryImage
                src={currentQ.image}
                alt="sentence visual"
                popTrigger={popCount}
                className="w-36 h-36 mx-auto object-contain rounded-2xl"
              />
            )}

            <div
              dir="ltr"
              className={`min-h-[72px] p-4 rounded-2xl border-2 border-dashed flex flex-wrap items-center justify-center gap-2 transition ${
                shakeKey === 'tray' ? 'animate-gentle-shake border-[#D97706] bg-[#FEF3C7]/60' : ''
              } ${
                solved
                  ? 'border-[#15803D] bg-[#DCFCE7]/50'
                  : 'border-[#CBD5E1] bg-[#FAF9F6]'
              }`}
            >
              {placedTiles.length === 0 ? (
                <span className="text-sm text-[#9CA3AF] font-ar">
                  انقري على البطاقات بالترتيب الصحيح
                </span>
              ) : (
                placedTiles.map((tile) => (
                  <button
                    key={tile.uid}
                    type="button"
                    disabled={solved}
                    onClick={() => handleWordTileRemove(tile.uid)}
                    className={`font-en px-4 py-2.5 rounded-xl text-lg font-bold border transition ${
                      solved
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#0F766E] text-white border-[#0F766E]'
                    }`}
                  >
                    {tile.text}
                  </button>
                ))
              )}
            </div>

            {!solved && (
              <div className="flex flex-wrap items-center justify-center gap-2.5" dir="ltr">
                {wordBankTiles
                  .filter((t) => !placedTiles.some((p) => p.uid === t.uid))
                  .map((tile) => {
                    const nextExpected = currentQ.targetWords[placedTiles.length];
                    const isHint = attempts >= 2 && tile.text === nextExpected;
                    return (
                      <button
                        key={tile.uid}
                        type="button"
                        onClick={() => handleWordTileAdd(tile)}
                        className={`font-en px-4 py-3 rounded-xl text-lg font-semibold border-2 transition active:scale-[0.97] ${
                          isHint
                            ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                            : 'bg-white border-[#E5E2DC] hover:border-[#0F766E] text-[#1F2937]'
                        }`}
                      >
                        {tile.text}
                      </button>
                    );
                  })}
              </div>
            )}

            {!solved && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPlacedTiles([])}
                  disabled={placedTiles.length === 0}
                  className="py-3.5 px-4 rounded-2xl bg-white border border-[#E5E2DC] text-[#4B5563] font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCheckWordOrder(
                      currentQ.targetWords,
                      currentQ.hintAr,
                      currentQ.correctDisplayEn
                    )
                  }
                  disabled={placedTiles.length === 0}
                  className="flex-1 py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base disabled:opacity-50 transition"
                >
                  تحقّقي من الترتيب
                </button>
              </div>
            )}
          </div>
        )}

        {/* Shared Feedback Box */}
        {feedbackAr && (
          <div
            className={`p-4 rounded-2xl text-sm font-semibold flex items-start gap-2.5 ${
              solved
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : attempts >= 2 || pairWrongTries >= 2
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-[#F3F1EC] text-[#374151]'
            }`}
          >
            {solved ? (
              <Check className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <Lightbulb className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <span>
              {feedbackAr}
              {solved && currentHadMistake && !isMistakeMode
                ? ' (سُجّلت في قائمة المراجعة لتثبيتها لاحقاً).'
                : ''}
            </span>
          </div>
        )}

        {solved && (
          <button
            type="button"
            onClick={handleAdvance}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
          >
            <span>{qIndex + 1 >= queue.length ? 'عرض النتيجة والتقرير' : 'السؤال التالي'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </StationShell>
  );
}
