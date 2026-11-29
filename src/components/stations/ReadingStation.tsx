import { useState, useEffect } from 'react';
import { Volume2, ArrowLeft, BookOpenText, Sparkles } from 'lucide-react';
import type { ReadingSentence } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { KaraokeText } from '../ui/KaraokeText';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  titleEn: string;
  titleAr: string;
  moralEn: string;
  moralAr: string;
  sentences: ReadingSentence[];
  glossary: Record<string, string>;
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onComplete: () => void;
  onExit: () => void;
}

export function ReadingStation({
  titleEn,
  titleAr,
  moralEn,
  moralAr,
  sentences,
  glossary,
  speechRate,
  onToggleRate,
  onComplete,
  onExit,
}: Props) {
  const totalSteps = sentences.length + 1;
  const [step, setStep] = useState(0);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [popCount, setPopCount] = useState(0);
  const [selectedWord, setSelectedWord] = useState<{
    clean: string;
    raw: string;
    meaningAr: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const isMoralStep = step === sentences.length;
  const currentSentence = !isMoralStep ? sentences[step] : null;

  const handlePlaySentence = async (text: string) => {
    setIsSpeaking(true);
    setPopCount((c) => c + 1);
    try {
      await speakText(text, {
        rate: speechRate,
        onWordIndex: (idx) => setActiveWordIndex(idx),
        onEnd: () => {
          setIsSpeaking(false);
          setActiveWordIndex(-1);
        },
      });
    } finally {
      setIsSpeaking(false);
      setActiveWordIndex(-1);
    }
  };

  const handleWordTap = (clean: string, raw: string) => {
    if (!clean) return;
    const rawKey = raw.toLowerCase().replace(/^[^a-z'-]+|[^a-z'-]+$/gi, '');
    const meaning = glossary[rawKey] ?? glossary[clean] ?? 'كلمة من القصة';
    setSelectedWord({ clean, raw: raw.replace(/[^a-zA-Z'-]/g, ''), meaningAr: meaning });
    speakText(rawKey || clean, { rate: speechRate });
  };

  if (finished) {
    return (
      <StationShell
        titleAr="القصة المصورة"
        stepIndex={totalSteps}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="القصة المصورة"
          summaryAr={`أتممتِ قراءة قصة "${titleEn}" جملة تلو الأخرى وتعرّفتِ على معاني كلماتها.`}
          onContinue={onExit}
        />
      </StationShell>
    );
  }

  if (isMoralStep) {
    return (
      <StationShell
        titleAr="القصة المصورة"
        stepIndex={step}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#CCFBF1] text-[#0F766E] mx-auto flex items-center justify-center">
            <Sparkles className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-[#0F766E]">العِبرة من القصة (Moral)</span>
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF]">
              <KaraokeText
                text={moralEn}
                activeWordIndex={activeWordIndex}
                selectedWord={selectedWord?.clean}
                onWordClick={handleWordTap}
                className="text-2xl font-bold justify-center"
              />
            </div>
            <p className="text-base font-semibold text-[#4B5563] pt-2">{moralAr}</p>
          </div>

          <button
            type="button"
            onClick={() => void handlePlaySentence(moralEn)}
            className="w-full py-3.5 rounded-2xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] font-bold text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>استمعي للعِبرة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setFinished(true);
              onComplete();
            }}
            className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>إنهاء محطة القراءة</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </StationShell>
    );
  }

  if (!currentSentence) return null;

  return (
    <StationShell
      titleAr="القصة المصورة"
      stepIndex={step}
      totalSteps={totalSteps}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            <BookOpenText className="w-3.5 h-3.5" />
            <span>{titleAr}</span>
          </span>
          <span className="font-en text-xs font-bold text-[#6B7280]">{titleEn}</span>
        </div>

        <div className="flex justify-center">
          <StoryImage
            src={currentSentence.image}
            alt={titleEn}
            popTrigger={popCount}
            onClick={() => handlePlaySentence(currentSentence.textEn)}
            className="w-56 h-56 object-contain rounded-2xl"
          />
        </div>

        <div className="relative p-5 rounded-2xl bg-[#FAF9F6] border-2 border-[#0F766E]/35 shadow-inner space-y-3">
          {currentSentence.speakerNoteAr && (
            <p className="text-xs font-bold text-[#6B7280]">{currentSentence.speakerNoteAr}</p>
          )}
          <KaraokeText
            text={currentSentence.textEn}
            activeWordIndex={activeWordIndex}
            selectedWord={selectedWord?.clean}
            onWordClick={handleWordTap}
            className="text-2xl sm:text-[26px] font-semibold justify-start"
          />
          <div className="h-1 w-full rounded-full bg-[#0F766E]/25" aria-hidden="true" />
        </div>

        <div className="min-h-[54px] flex items-center justify-center">
          {selectedWord ? (
            <div className="w-full px-4 py-3 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-[#92400E]">
                المعنى: {selectedWord.meaningAr}
              </span>
              <span className="font-en text-base font-bold text-[#78350F]">
                {selectedWord.raw}
              </span>
            </div>
          ) : (
            <p className="text-xs font-semibold text-[#6B7280]">
              انقري على أي كلمة إنجليزية لسماع نطقها ومعرفة معناها الفوري.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handlePlaySentence(currentSentence.textEn)}
            className={`flex-1 py-3.5 px-4 rounded-2xl font-bold text-base inline-flex items-center justify-center gap-2 transition cursor-pointer ${
              isSpeaking
                ? 'bg-[#99F6E4] text-[#0F766E]'
                : 'bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59]'
            }`}
          >
            <Volume2 className="w-5 h-5" />
            <span>قراءة الجملة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setIsSpeaking(false);
              setActiveWordIndex(-1);
              setSelectedWord(null);
              setStep((s) => s + 1);
            }}
            className="flex-1 py-3.5 px-4 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
          >
            <span>{step + 1 === sentences.length ? 'العِبرة من القصة' : 'الجملة التالية'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </StationShell>
  );
}
