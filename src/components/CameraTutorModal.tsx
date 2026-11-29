import { useState, useRef, type ChangeEvent } from 'react';
import {
  X,
  Camera,
  ImagePlus,
  Send,
  AlertCircle,
  Settings,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { analyzeHomeworkImage, askTutorText } from '../services/gemini';
import { getStoredApiKey } from '../services/storage';

interface CameraTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

/**
 * Downscales captured photos to max 1280px JPEG so Android camera uploads
 * remain lightweight and fast.
 */
function resizeImageToBase64(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] ?? '';
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CameraTutorModal({
  isOpen,
  onClose,
  onOpenSettings,
}: CameraTutorModalProps) {
  const [mode, setMode] = useState<'camera' | 'question'>('camera');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [note, setNote] = useState('');
  const [textQuestion, setTextQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{ text: string; modelUsed: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const hasKey = Boolean(getStoredApiKey());

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setResponse(null);
    try {
      const processed = await resizeImageToBase64(file);
      setPreviewUrl(processed.previewUrl);
      setImagePayload({ base64: processed.base64, mimeType: processed.mimeType });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحميل الصورة.');
    }
    e.target.value = '';
  };

  const handleAnalyzePhoto = async () => {
    if (!imagePayload) return;
    setLoading(true);
    setErrorMsg(null);
    setResponse(null);
    try {
      const res = await analyzeHomeworkImage(imagePayload.base64, imagePayload.mimeType, note);
      setResponse(res);
    } catch (err) {
      if (err instanceof Error && err.message === 'NO_API_KEY') {
        setErrorMsg('يرجى إضافة مفتاح Gemini API في شاشة الإعدادات أولاً.');
      } else if (err instanceof Error && err.message === 'INVALID_API_KEY') {
        setErrorMsg('مفتاح Gemini API غير صالح. يرجى تحديثه في الإعدادات.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'تعذر تحليل الصفحة حالياً.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAskText = async () => {
    if (!textQuestion.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setResponse(null);
    try {
      const res = await askTutorText(textQuestion.trim());
      setResponse(res);
    } catch (err) {
      if (err instanceof Error && err.message === 'NO_API_KEY') {
        setErrorMsg('يرجى إضافة مفتاح Gemini API في شاشة الإعدادات أولاً.');
      } else if (err instanceof Error && err.message === 'INVALID_API_KEY') {
        setErrorMsg('مفتاح Gemini API غير صالح. يرجى تحديثه في الإعدادات.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'تعذر الحصول على رد حالياً.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="كاميرا الواجبات والمعلمة الذكية"
    >
      <div className="bg-white border border-[#E5E2DC] rounded-3xl w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1F2937]">كاميرا الواجبات والمعلمة الذكية</h2>
            <p className="text-xs text-[#6B7280]">
              شرح مختصر وهادئ خطوة بخطوة دون إعطاء الإجابة النهائية مباشرة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E5DF] text-[#374151] flex items-center justify-center shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Missing API key notice */}
        {!hasKey && (
          <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs font-semibold text-[#92400E]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>لتفعيل المعلمة الذكية، أضيفي مفتاح Gemini API في الإعدادات.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#92400E] text-white text-xs font-bold"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>الإعدادات</span>
            </button>
          </div>
        )}

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F3F1EC]">
          <button
            type="button"
            onClick={() => {
              setMode('camera');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'camera' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563]'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>تصوير واجب</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('question');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'question' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#4B5563]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>سؤال سريع</span>
          </button>
        </div>

        {mode === 'camera' ? (
          <div className="space-y-4">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="py-3.5 px-4 rounded-2xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#115E59] font-bold text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Camera className="w-4 h-4" />
                <span>التقاط بالكاميرا</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="py-3.5 px-4 rounded-2xl bg-[#FAF9F6] border border-[#D6D3CD] hover:bg-[#F3F1EC] text-[#374151] font-bold text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <ImagePlus className="w-4 h-4" />
                <span>اختيار صورة</span>
              </button>
            </div>

            {previewUrl && (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="معاينة صفحة الواجب"
                  className="w-full max-h-56 object-contain rounded-2xl border border-[#E5E2DC] bg-[#FAF9F6]"
                />
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ملاحظة اختيارية (مثلاً: التمرين رقم 3)"
                  className="w-full text-sm px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#D6D3CD] focus:border-[#0F766E]"
                />
                <button
                  type="button"
                  onClick={handleAnalyzePhoto}
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 transition"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جارٍ تحليل التمرين...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>اشرحي المطلوب في الصفحة</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <textarea
              rows={3}
              value={textQuestion}
              onChange={(e) => setTextQuestion(e.target.value)}
              placeholder="مثال: متى أستخدم an بدل a؟ أو كيف أنفي جملة She is a nurse؟"
              className="w-full text-sm px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#D6D3CD] focus:border-[#0F766E] resize-none"
            />
            <button
              type="button"
              onClick={handleAskText}
              disabled={loading || !textQuestion.trim()}
              className="w-full py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 transition"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جارٍ إعداد التوضيح...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>إرسال السؤال</span>
                </>
              )}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-[#FEF3C7] text-[#92400E] text-sm font-semibold flex items-start gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {response && (
          <div className="p-5 rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#0F766E]">
              <span>توجيه المعلمة</span>
              <span className="font-en text-[11px] opacity-75">{response.modelUsed}</span>
            </div>
            <p className="text-base text-[#1F2937] leading-relaxed whitespace-pre-line">
              {response.text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
