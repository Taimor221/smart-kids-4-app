import { getStoredApiKey } from './storage';

const MODEL_CHAIN = [
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.5-flash-lite',
] as const;

const GEMINI_DEV_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const VERTEX_EXPRESS_ENDPOINT = 'https://aiplatform.googleapis.com/v1/publishers/google/models';

export const TUTOR_SYSTEM_PROMPT = `أنتِ زميلة دراسة ومعلمة لغة إنجليزية عملية وهادئة لمنهج Smart Kids 4 (الصف الرابع الابتدائي).
التعليمات الصارمة:
1. احترمي ذكاء الطالبة وتعاملي معها بأسلوب موضوعي وهادئ وواضح.
2. يُمنع منعاً باتاً استخدام أي عبارات تدليل مبالغ فيها مثل: (يا حلوتي، يا بطلتي، يا أميرة، يا شطورة، يا صغيرة، يا قمر، برافو عليكِ يا حبيبتي).
3. يُمنع استخدام الرموز التعبيرية (Emojis) تماماً.
4. يجب أن يكون الرد قصيراً جداً ومباشراً: من جملتين إلى ثلاث جمل قصيرة كحد أقصى في كل رد لتجنب التشتت.
5. التعزيز يجب أن يكون معرفياً وموضوعياً فقط (مثال: "تركيب الجملة صحيح." أو "لاحظي الضمير في بداية السؤال وحاولي مجدداً.").
6. عند تحليل صورة واجب أو تمرين: اشرحي المطلوب في التمرين خطوة بخطوة بوضوح، ووجّهي الطالبة نحو طريقة الحل، ولا تُعطي الإجابة النهائية الجاهزة مباشرة.`;

export interface GeminiResult {
  text: string;
  modelUsed: string;
}

interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

function buildRequestConfig(model: string, apiKey: string): {
  url: string;
  headers: Record<string, string>;
} {
  if (apiKey.startsWith('AQ.')) {
    return {
      url: `${VERTEX_EXPRESS_ENDPOINT}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      headers: {
        'Content-Type': 'application/json',
      },
    };
  }

  // Standard Gemini Developer API key (AIza... or default)
  return {
    url: `${GEMINI_DEV_ENDPOINT}/${model}:generateContent`,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
  };
}

async function extractServerError(response: Response): Promise<string> {
  const status = response.status;
  const rawText = await response.text().catch(() => '');
  let message = response.statusText || 'Unknown error';

  if (rawText) {
    try {
      const parsed = JSON.parse(rawText);
      const errMsg = parsed?.error?.message ?? parsed?.[0]?.error?.message;
      message = typeof errMsg === 'string' && errMsg.trim() ? errMsg.trim() : rawText.slice(0, 240);
    } catch {
      message = rawText.slice(0, 240);
    }
  }

  return `${status}: ${message}`;
}

async function callGeminiWithFallback(
  parts: GeminiPart[],
  apiKeyOverride?: string
): Promise<GeminiResult> {
  const apiKey = (apiKeyOverride ?? getStoredApiKey()).trim();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  let lastError = 'تعذر الاتصال بخدمة المساعد الذكي.';

  for (const model of MODEL_CHAIN) {
    const { url, headers } = buildRequestConfig(model, apiKey);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: TUTOR_SYSTEM_PROMPT }],
          },
          contents: [
            {
              role: 'user',
              parts,
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 280,
          },
        }),
      });

      if (!response.ok) {
        const serverErr = await extractServerError(response);
        lastError = `[${model}] ${serverErr}`;

        // Retry next model on availability / quota / not-found errors
        if (response.status === 503 || response.status === 404 || response.status === 429) {
          continue;
        }

        // Stop immediately on auth / client errors while preserving exact status + error.message
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          throw new Error(lastError);
        }

        continue;
      }

      const data = await response.json();
      const text: string | undefined =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? '')
          .join('\n')
          .trim();

      if (text) {
        return { text, modelUsed: model };
      }
      lastError = `[${model}] لم يرجع النموذج إجابة نصية واضحة.`;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith(`[${model}] `)) {
        throw err;
      }
      lastError = err instanceof Error ? err.message : 'تعذر الاتصال بالشبكة.';
    }
  }

  throw new Error(lastError);
}

export async function askTutorText(
  question: string,
  unitContext = 'Unit 1: Occupations 1 (am/is/are, a/an, occupations, actions)'
): Promise<GeminiResult> {
  const prompt = `سياق الوحدة الحالية: ${unitContext}\nسؤال الطالبة: ${question}`;
  return callGeminiWithFallback([{ text: prompt }]);
}

export async function analyzeHomeworkImage(
  base64Data: string,
  mimeType: string,
  studentNote?: string
): Promise<GeminiResult> {
  const instruction = studentNote?.trim()
    ? `ملاحظة الطالبة: ${studentNote}\nاشرحي المطلوب في هذه الصفحة من واجب اللغة الإنجليزية خطوة بخطوة وبأسلوب مختصر دون إعطاء الحل النهائي مباشرة.`
    : 'هذه صورة صفحة واجب من منهج اللغة الإنجليزية للصف الرابع (Smart Kids 4). اشرحي المطلوب في التمرين بوضوح واختصار مع تلميح لطريقة الحل دون إعطاء الإجابة النهائية مباشرة.';

  return callGeminiWithFallback([
    { text: instruction },
    {
      inlineData: {
        mimeType,
        data: base64Data,
      },
    },
  ]);
}

export async function testGeminiApiKey(apiKey: string): Promise<GeminiResult> {
  return callGeminiWithFallback(
    [{ text: 'ردّ بجملة عربية واحدة مختصرة تؤكد جاهزية المعلمة الذكية.' }],
    apiKey
  );
}
