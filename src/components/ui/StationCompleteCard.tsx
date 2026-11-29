import { CheckCircle2, ArrowLeft } from 'lucide-react';

interface StationCompleteCardProps {
  stationTitleAr: string;
  summaryAr: string;
  onContinue: () => void;
  continueLabelAr?: string;
}

export function StationCompleteCard({
  stationTitleAr,
  summaryAr,
  onContinue,
  continueLabelAr = 'العودة إلى محطات الوحدة',
}: StationCompleteCardProps) {
  return (
    <div className="bg-white border border-[#E5E2DC] rounded-3xl p-8 text-center shadow-xs max-w-lg mx-auto w-full space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-[#DCFCE7] text-[#15803D] mx-auto flex items-center justify-center">
        <CheckCircle2 className="w-9 h-9" />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold text-[#1F2937]">اكتملت محطة: {stationTitleAr}</h2>
        <p className="text-base text-[#4B5563] leading-relaxed">{summaryAr}</p>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="w-full py-3.5 px-6 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
      >
        <span>{continueLabelAr}</span>
        <ArrowLeft className="w-4 h-4" />
      </button>
    </div>
  );
}
