# Smart Kids 4 — تطبيق تعلّم الإنجليزية الهادئ (Android APK)

تطبيق تعليمي تفاعلي لمنهج الصف الرابع الابتدائي (**Smart Kids 4**) مبني بـ **React + Vite + Tailwind CSS + Capacitor**، ومصمم بواجهة منخفضة التحفيز (Low-Stimulation & Single-Focus UI) لتقليل تشتت الانتباه.

## المزايا الأساسية
- **حماية الملفات والأمان:** استثناء `book_source/` و `*.pdf` في `.gitignore`، وحفظ مفتاح Gemini API محلياً في `localStorage` فقط وإرساله عبر ترويسة `x-goog-api-key` مع تبديل تلقائي للنماذج (`gemini-2.5-flash` ← `gemini-2.5-pro` ← `gemini-2.0-flash`).
- **الوحدة الأولى (Unit 1: Occupations 1) كاملة:** 7 محطات قصيرة (بطاقة التأسيس، المحادثة التفاعلية، المفردات والأفعال، الصوتيات `fl / cl / bl`، مختبر القواعد، قصة *The Peacock and the Crane*، والمراجعة والواجب).
- **الوحدات (2–6):** مهيأة بقالب بيانات موحد داخل `src/data/units/` بحالة «قريباً».
- **كاميرا الواجبات والمعلمة الذكية:** تصوير أي صفحة واجب لشرح المطلوب خطوة بخطوة دون إعطاء الإجابة النهائية مباشرة.

## التشغيل المحلي
```bash
npm install
npm run dev
```

## بناء ملف Android APK تلقائياً عبر GitHub Actions
1. ارفع المشروع إلى مستودع GitHub على فرع `main` (تأكد أن `book_source/` مستثنى ولن يُرفع).
2. سيعمل سير العمل `.github/workflows/build-apk.yml` تلقائياً.
3. من تبويب **Actions** في GitHub، حمّل الملف `smart-kids-4-debug-apk` الذي يحتوي على `app-debug.apk`.
4. ثبّت الـ APK على هاتف Android، ثم افتح **الإعدادات** داخل التطبيق وأدخل مفتاح Gemini API الخاص بك.
