import { useState, useEffect, useMemo, useRef } from 'react';
import { Volume2, Users, ArrowLeft, Repeat, Eye, EyeOff } from 'lucide-react';
import type { ConversationLine } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { KaraokeText } from '../ui/KaraokeText';
import { StationCompleteCard } from '../ui/StationCompleteCard';
import { StoryImage } from '../ui/StoryImage';

interface Props {
  sceneImage: string;
  lines: ConversationLine[];
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onComplete: () => void;
  onExit: () => void;
}

export function ConversationStation({
  sceneImage,
  lines,
  speechRate,
  onToggleRate,
  onComplete,
  onExit,
}: Props) {
  const speakers = useMemo(() => {
    const map = new Map<string, string>();
    for (const line of lines) {
      if (!map.has(line.speaker)) {
        map.set(line.speaker, line.speakerAr);
      }
    }
    return Array.from(map.entries()).map(([speaker, speakerAr]) => ({ speaker, speakerAr }));
  }, [lines]);

  const defaultLearner =
    lines.find((l) => l.role === 'learner')?.speaker ?? speakers[0]?.speaker ?? 'Speaker 1';

  const totalSteps = lines.length + 1;
  const [step, setStep] = useState(0);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);
  const [showArabic, setShowArabic] = useState(false);

  const [roleplayIndex, setRoleplayIndex] = useState(0);
  const [userSpeaker, setUserSpeaker] = useState<string>(defaultLearner);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [popCount, setPopCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const playSeqRef = useRef(0);

  const isRoleplay = step === lines.length;
  const activeLine = isRoleplay ? lines[roleplayIndex] : lines[step];

  useEffect(() => () => stopSpeaking(), []);

  const playLine = async (text: string) => {
    if (!text) return;
    const mySeq = ++playSeqRef.current;
    setIsSpeaking(true);
    setPopCount((c) => c + 1);
    try {
      await speakText(text, {
        rate: speechRate,
        onWordIndex: (idx) => {
          if (playSeqRef.current === mySeq) {
            setActiveWordIndex(idx);
          }
        },
        onEnd: () => {
          if (playSeqRef.current === mySeq) {
            setIsSpeaking(false);
            setActiveWordIndex(-1);
          }
        },
      });
    } finally {
      if (playSeqRef.current === mySeq) {
        setIsSpeaking(false);
        setActiveWordIndex(-1);
      }
    }
  };

  useEffect(() => {
    if (!isRoleplay || finished || !activeLine) return;
    if (activeLine.speaker !== userSpeaker) {
      const t = window.setTimeout(() => {
        void playLine(activeLine.textEn);
      }, 300);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRoleplay, roleplayIndex, userSpeaker, finished]);

  const handleNextListen = () => {
    playSeqRef.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
    setActiveWordIndex(-1);
    setShowArabic(false);
    setStep((s) => s + 1);
  };

  const handleNextRoleplay = () => {
    playSeqRef.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
    setActiveWordIndex(-1);
    if (roleplayIndex + 1 >= lines.length) {
      setFinished(true);
      onComplete();
    } else {
      setRoleplayIndex((i) => i + 1);
    }
  };

  const swapSpeaker = () => {
    if (speakers.length < 2) return;
    playSeqRef.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
    setActiveWordIndex(-1);
    const other = speakers.find((s) => s.speaker !== userSpeaker) ?? speakers[0];
    setUserSpeaker(other.speaker);
    setRoleplayIndex(0);
  };

  if (finished) {
    return (
      <StationShell
        titleAr="المحادثة التفاعلية"
        stepIndex={totalSteps}
        totalSteps={totalSteps}
        speechRate={speechRate}
        onToggleRate={onToggleRate}
        onExit={onExit}
      >
        <StationCompleteCard
          stationTitleAr="المحادثة التفاعلية"
          summaryAr="استمعتِ للحوار سطراً بسطر وتدرّبتِ على تبادل الأدوار."
          onContinue={onExit}
        />
      </StationShell>
    );
  }

  const isUserTurn = isRoleplay && activeLine.speaker === userSpeaker;
  const userSpeakerAr = speakers.find((s) => s.speaker === userSpeaker)?.speakerAr ?? userSpeaker;

  return (
    <StationShell
      titleAr="المحادثة التفاعلية"
      stepIndex={step}
      totalSteps={totalSteps}
      speechRate={speechRate}
      onToggleRate={onToggleRate}
      onExit={onExit}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            {isRoleplay ? <Users className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isRoleplay ? 'وضع تبادل الأدوار' : 'الاستماع سطراً بسطر'}</span>
          </span>

          {isRoleplay && speakers.length >= 2 && (
            <button
              type="button"
              onClick={swapSpeaker}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-[#F3F1EC] text-[#374151] hover:bg-[#E7E5DF] transition"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>دورك: {userSpeakerAr} (تبديل)</span>
            </button>
          )}
        </div>

        <div className="flex justify-center">
          <StoryImage
            src={sceneImage}
            alt="Conversation scene"
            popTrigger={popCount}
            onClick={() => playLine(activeLine.textEn)}
            className="w-52 h-52 object-contain rounded-2xl"
          />
        </div>

        <div
          className={`p-5 rounded-2xl border-2 space-y-4 transition ${
            isUserTurn
              ? 'bg-[#F0FDFA] border-[#0F766E]'
              : 'bg-[#FAF9F6] border-[#E7E5DF]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-sm font-bold text-[#0F766E]">
              {activeLine.speakerAr} ({activeLine.speaker})
            </span>
            {isRoleplay && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-[#E5E2DC] text-[#374151]">
                {isUserTurn ? 'دورك الآن: اقرئي الجملة بصوتك' : 'دور التطبيق: استمعي'}
              </span>
            )}
          </div>

          <KaraokeText
            text={activeLine.textEn}
            activeWordIndex={activeWordIndex}
            className="text-2xl sm:text-3xl font-semibold justify-start"
          />

          {showArabic && (
            <p className="text-sm text-[#4B5563] pt-2 border-t border-[#E7E5DF]">
              {activeLine.meaningAr}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <button
            type="button"
            onClick={() => void playLine(activeLine.textEn)}
            className={`flex-1 min-w-[160px] py-3.5 px-5 rounded-2xl font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer ${
              isSpeaking
                ? 'bg-[#99F6E4] text-[#0F766E]'
                : 'bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59]'
            }`}
          >
            <Volume2 className="w-5 h-5" />
            <span>{isUserTurn ? 'اسمعي النطق للمساعدة' : 'استمعي للجملة'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowArabic((s) => !s)}
            className="py-3.5 px-4 rounded-2xl bg-white border border-[#E5E2DC] hover:bg-[#F3F1EC] text-[#374151] font-semibold text-sm inline-flex items-center gap-1.5 transition"
          >
            {showArabic ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{showArabic ? 'إخفاء المعنى' : 'المعنى'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={isRoleplay ? handleNextRoleplay : handleNextListen}
          className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
        >
          <span>
            {!isRoleplay
              ? step + 1 === lines.length
                ? 'انتقلي إلى تبادل الأدوار'
                : 'الجملة التالية'
              : roleplayIndex + 1 >= lines.length
                ? 'إنهاء المحطة'
                : isUserTurn
                  ? 'قرأتُ دوري — التالي'
                  : 'السطر التالي'}
          </span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>
    </StationShell>
  );
}
