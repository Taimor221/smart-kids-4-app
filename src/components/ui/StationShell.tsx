import type { ReactNode } from 'react';
import { ArrowRight, Gauge } from 'lucide-react';
import type { SpeechRate } from '../../services/storage';
import { ProgressDots } from './ProgressDots';

interface StationShellProps {
  titleAr: string;
  stepIndex: number;
  totalSteps: number;
  speechRate: SpeechRate;
  onToggleRate: () => void;
  onExit: () => void;
  children: ReactNode;
}

export function StationShell({
  titleAr,
  stepIndex,
  totalSteps,
  speechRate,
  onToggleRate,
  onExit,
  children,
}: StationShellProps) {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2937] flex flex-col">
      {/* Minimal single-focus top bar */}
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E7E5DF] safe-top">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#374151] bg-white border border-[#E5E2DC] hover:bg-[#F3F1EC] active:scale-[0.98] transition"
            aria-label="العودة للوحدة"
          >
            <ArrowRight className="w-4 h-4" />
            <span>خروج</span>
          </button>

          <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
            <span className="text-xs font-bold text-[#4B5563] truncate">{titleAr}</span>
            <ProgressDots total={totalSteps} current={stepIndex} />
          </div>

          <button
            type="button"
            onClick={onToggleRate}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition active:scale-[0.98] ${
              speechRate === 0.75
                ? 'bg-[#CCFBF1] text-[#115E59] border-[#5EEAD4]'
                : 'bg-white text-[#374151] border-[#E5E2DC] hover:bg-[#F3F1EC]'
            }`}
            title="تبديل سرعة النطق"
            aria-label="تبديل سرعة النطق"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span className="font-en">{speechRate === 0.75 ? '0.75x' : '1.0x'}</span>
          </button>
        </div>
      </header>

      {/* Single-focus canvas */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 sm:py-8 flex flex-col justify-center safe-bottom">
        {children}
      </main>
    </div>
  );
}
