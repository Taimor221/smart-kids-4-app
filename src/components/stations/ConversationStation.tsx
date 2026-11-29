import { useState, useEffect } from 'react';
import { Volume2, Users, ArrowLeft, Repeat, Eye, EyeOff } from 'lucide-react';
import type { ConversationLine } from '../../types/curriculum';
import type { SpeechRate } from '../../services/storage';
import { speakText, stopSpeaking } from '../../services/tts';
import { StationShell } from '../ui/StationShell';
import { KaraokeText } from '../ui/KaraokeText';
import { StationCompleteCard } from '../ui/StationCompleteCard';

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
  // Steps 0..lines.length-1 = Listen mode line-by-line
  // Step lines.length = Roleplay intro/practice through all lines
  const totalSteps = lines.length + 1;
  const [step, setStep] = useState(0);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);
  const [showArabic, setShowArabic] = useState(false);

  // Roleplay state
  const [roleplayIndex, setRoleplayIndex] = useState(0);
  const [userSpeaker, setUserSpeaker] = useState<'Daughter' | 'Mom'>('Daughter');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [finished, setFinished] = useState(false);

  const isRoleplay = step === lines.length;
  const activeLine = isRoleplay ? lines[roleplayIndex] : lines[step];

  useEffect(() => () => stopSpeaking(), []);

  const playLine = (text: string) => {
    setIsSpeaking(true);
    speakText(text, {
      rate: speechRate,
      onWordIndex: (idx) => setActiveWordIndex(idx),
      onEnd: () => {
        setIsSpeaking(false);
        setActiveWordIndex(-1);
      },
    });
  };

  // In roleplay mode, automatically speak the partner's line when entering it
  useEffect(() => {
    if (!isRoleplay || finished || !activeLine) return;
    if (activeLine.speaker !== userSpeaker) {
      const t = window.setTimeout(() => {
        playLine(activeLine.textEn);
      }, 300);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRoleplay, roleplayIndex, userSpeaker, finished]);

  const handleNextListen = () => {
    stopSpeaking();
    setActiveWordIndex(-1);
    setShowArabic(false);
    setStep((s) => s + 1);
  };

  const handleNextRoleplay = () => {
    stopSpeaking();
    setActiveWordIndex(-1);
    if (roleplayIndex + 1 >= lines.length) {
      setFinished(true);
      onComplete();
    } else {
      setRoleplayIndex((i) => i + 1);
    }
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
        {/* Mode header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
            {isRoleplay ? <Users className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isRoleplay ? 'وضع تبادل الأدوار' : 'الاستماع سطراً بسطر'}</span>
          </span>

          {isRoleplay && (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setUserSpeaker((prev) => (prev === 'Daughter' ? 'Mom' : 'Daughter'));
                setRoleplayIndex(0);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-[#F3F1EC] text-[#374151] hover:bg-[#E7E5DF] transition"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>دورك: {userSpeaker === 'Daughter' ? 'الابنة' : 'الأم'} (تبديل)</span>
            </button>
          )}
        </div>

        {/* Calm scene illustration */}
        <div className="flex justify-center">
          <img
            src={sceneImage}
            alt="Conversation scene"
            className="w-56 h-40 object-contain rounded-2xl"
          />
        </div>

        {/* Focused single sentence card */}
        <div
          className={`p-5 rounded-2xl border-2 space-y-4 transition ${
            isUserTurn
              ? 'bg-[#F0FDFA] border-[#0F766E]'
              : 'bg-[#FAF9F6] border-[#E7E5DF]'
          }`}
        >
          <div className="flex items-center justify-between">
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

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => playLine(activeLine.textEn)}
            disabled={isSpeaking}
            className="flex-1 min-w-[160px] py-3.5 px-5 rounded-2xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-70"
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
