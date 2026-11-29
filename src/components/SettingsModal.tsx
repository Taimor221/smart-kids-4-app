import { useState } from 'react';
import { X, KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle, RotateCcw, Gauge } from 'lucide-react';
import {
  getStoredApiKey,
  setStoredApiKey,
  type SpeechRate,
} from '../services/storage';
import { testGeminiApiKey } from '../services/gemini';

interface SettingsModalProps {
  isOpen: boolean;
  speechRate: SpeechRate;
  onChangeSpeechRate: (rate: SpeechRate) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  speechRate,
  onChangeSpeechRate,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState(() => getStoredApiKey());
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState<{ type: 'idle' | 'ok' | 'err'; msg: string }>({
    type: 'idle',
    msg: '',
  });
  const [testing, setTesting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    setStoredApiKey(apiKey);
    setStatus({
      type: 'ok',
      msg: apiKey.trim()
        ? 'تم حفظ مفتاح Gemini API محلياً على هذا الجهاز فقط.'
        : 'تم مسح مفتاح API من الجهاز.',
    });
  };

  const handleTest = async () => {
    const cleaned = apiKey.trim();
    if (!cleaned) {
      setStatus({ type: 'err', msg: 'أدخلي مفتاح Gemini API أولاً قبل الاختبار.' });
      return;
    }
    setTesting(true);
    setStatus({ type: 'idle', msg: '' });
    try {
      setStoredApiKey(cleaned);
      const res = await testGeminiApiKey(cleaned);
      setStatus({
        type: 'ok',
        msg: `الاتصال ناجح (${res.modelUsed}): ${res.text}`,
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message === 'INVALID_API_KEY'
          ? 'المفتاح غير صالح أو لا يملك صلاحية الوصول. يرجى مراجعة المفتاح.'
          : err instanceof Error
            ? err.message
            : 'تعذر الاتصال بالخادم.';
      setStatus({ type: 'err', msg });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="الإعدادات"
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl w-full max-w-lg p-6 sm:p-7 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1F2937]">إعدادات التطبيق</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E5DF] text-[#374151] flex items-center justify-center"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Gemini API Key Section */}
        <div className="space-y-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF]">
          <div className="flex items-center gap-2 text-[#0F766E] font-bold text-sm">
            <KeyRound className="w-4 h-4" />
            <span>مفتاح Gemini API (للمعلمة الذكية وكاميرا الواجبات)</span>
          </div>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            يُحفظ المفتاح محلياً داخل متصفح الجهاز (localStorage) فقط، ويُرسل عبر الترويسة الآمنة{' '}
            <span className="font-en font-semibold">x-goog-api-key</span> باستخدام{' '}
            <span className="font-en font-semibold">gemini-2.5-flash</span> مع تبديل تلقائي عند الضغط.
          </p>

          <div className="relative" dir="ltr">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full font-en text-sm px-4 py-3 pr-11 rounded-xl bg-white border border-[#D6D3CD] focus:border-[#0F766E] text-[#1F2937]"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]"
              aria-label={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-sm transition"
            >
              حفظ المفتاح
            </button>
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              className="py-2.5 px-4 rounded-xl bg-white border border-[#D6D3CD] hover:bg-[#F3F1EC] text-[#374151] font-bold text-sm disabled:opacity-60 transition"
            >
              {testing ? 'جارٍ الاختبار...' : 'اختبار الاتصال'}
            </button>
          </div>

          {status.type !== 'idle' && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                status.type === 'ok'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              {status.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{status.msg}</span>
            </div>
          )}
        </div>

        {/* Speech Speed Preference */}
        <div className="space-y-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5DF]">
          <div className="flex items-center gap-2 text-[#1F2937] font-bold text-sm">
            <Gauge className="w-4 h-4 text-[#0F766E]" />
            <span>سرعة النطق الصوتي الافتراضية</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeSpeechRate(1.0)}
              className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition ${
                speechRate === 1.0
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#374151] border-[#D6D3CD]'
              }`}
            >
              عادية (1.0x)
            </button>
            <button
              type="button"
              onClick={() => onChangeSpeechRate(0.75)}
              className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition ${
                speechRate === 0.75
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#374151] border-[#D6D3CD]'
              }`}
            >
              بطيئة وواضحة (0.75x)
            </button>
          </div>
        </div>

        {/* Progress Reset */}
        <div className="pt-2 border-t border-[#E7E5DF] flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#6B7280]">تصفير تقدم المحطات المكتملة</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-[#F3F1EC] text-[#374151] hover:bg-[#E7E5DF]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة التقدم</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-[#92400E] text-white"
              >
                تأكيد المسح
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-[#F3F1EC] text-[#374151]"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
