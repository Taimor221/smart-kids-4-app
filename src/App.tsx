import { useState, useMemo } from 'react';
import {
  Settings,
  Camera,
  Gauge,
  BookOpen,
  MessageCircle,
  Briefcase,
  Layers,
  Puzzle,
  BookOpenText,
  ClipboardCheck,
  CheckCircle2,
  ArrowRight,
  Lock,
  ArrowLeft,
  Target,
  FileCheck2,
} from 'lucide-react';
import { ALL_UNITS, getUnitById } from './data/units';
import type { StationId, UnitData } from './types/curriculum';
import {
  getProgressMap,
  getStoredSpeechRate,
  markStationComplete,
  resetAllProgress,
  setStoredSpeechRate,
  type ProgressMap,
  type SpeechRate,
} from './services/storage';
import { stopSpeaking } from './services/tts';
import { FoundationsBridgeStation } from './components/stations/FoundationsBridgeStation';
import { ConversationStation } from './components/stations/ConversationStation';
import { VocabsActionsStation } from './components/stations/VocabsActionsStation';
import { PhonicsStation } from './components/stations/PhonicsStation';
import { GrammarLabStation } from './components/stations/GrammarLabStation';
import { ReadingStation } from './components/stations/ReadingStation';
import { ReviewStation } from './components/stations/ReviewStation';
import { SettingsModal } from './components/SettingsModal';
import { CameraTutorModal } from './components/CameraTutorModal';
import { WordSprintStation } from './components/exam/WordSprintStation';
import { MidtermExamStation } from './components/exam/MidtermExamStation';

interface StationMeta {
  id: StationId;
  number: number;
  titleAr: string;
  titleEn: string;
  durationAr: string;
  descAr: string;
  icon: typeof BookOpen;
}

function buildStationsForUnit(unit: UnitData): StationMeta[] {
  const blendsLabel = unit.phonics
    ? unit.phonics.blends
        .map((b) => (b.position === 'end' ? `-${b.blend}` : b.blend))
        .join(' / ')
    : 'Phonics';

  return [
    {
      id: 'foundations',
      number: 1,
      titleAr: 'بطاقة التأسيس',
      titleEn: 'Foundations Bridge',
      durationAr: '3 دقائق',
      descAr:
        unit.foundationsDescAr ??
        'تمهيد بصري سريع وسؤال تطبيقي لربط أساسيات الوحدة.',
      icon: BookOpen,
    },
    {
      id: 'conversation',
      number: 2,
      titleAr: 'المحادثة التفاعلية',
      titleEn: 'Conversation',
      durationAr: '4 دقائق',
      descAr: 'حوار الوحدة سطراً بسطر مع تظليل الكلمات ووضع تبادل الأدوار.',
      icon: MessageCircle,
    },
    {
      id: 'vocabs',
      number: 3,
      titleAr: 'المفردات والأفعال',
      titleEn: 'Vocabs & Actions',
      durationAr: '5 دقائق',
      descAr: `${unit.vocabs?.vocabLabelAr ?? 'بطاقات المفردات'} والأفعال بمطابقة صوتية وسحب وإفلات.`,
      icon: Briefcase,
    },
    {
      id: 'phonics',
      number: 4,
      titleAr: 'الصوتيات',
      titleEn: `Phonics (${blendsLabel})`,
      durationAr: '4 دقائق',
      descAr: unit.phonics?.titleAr ?? 'بطاقات دمج الأصوات وقراءة الكلمات مقطعياً باللمس.',
      icon: Layers,
    },
    {
      id: 'grammar',
      number: 5,
      titleAr: 'مختبر القواعد',
      titleEn: unit.grammar?.titleEn ?? 'Grammar Lab',
      durationAr: '5 دقائق',
      descAr: unit.grammar?.titleAr ?? 'تركيب الجمل بالسحب والإفلات مع نطق كل كلمة.',
      icon: Puzzle,
    },
    {
      id: 'reading',
      number: 6,
      titleAr: 'القصة المصورة',
      titleEn: unit.reading?.titleEn ?? 'Reading',
      durationAr: '4 دقائق',
      descAr: `قراءة قصة «${unit.reading?.titleAr ?? 'القصة'}» جملة تلو الأخرى مع مسطرة قراءة ومعنى فوري لكل كلمة.`,
      icon: BookOpenText,
    },
    {
      id: 'review',
      number: 7,
      titleAr: 'المراجعة والواجب',
      titleEn: 'Link & Review',
      durationAr: '4 دقائق',
      descAr: `5 أسئلة مراجعة شاملة لوحدة «${unit.titleAr}» مع كاميرا الواجبات.`,
      icon: ClipboardCheck,
    },
  ];
}

export default function App() {
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [activeStation, setActiveStation] = useState<StationId | null>(null);
  const [examMode, setExamMode] = useState<'word_sprint' | 'midterm' | null>(null);
  const [speechRate, setSpeechRate] = useState<SpeechRate>(() => getStoredSpeechRate());
  const [progress, setProgress] = useState<ProgressMap>(() => getProgressMap());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cameraTutorOpen, setCameraTutorOpen] = useState(false);

  const selectedUnit = selectedUnitId ? getUnitById(selectedUnitId) : null;
  const stationsForUnit = useMemo(
    () => (selectedUnit ? buildStationsForUnit(selectedUnit) : []),
    [selectedUnit]
  );

  const toggleSpeechRate = () => {
    const next: SpeechRate = speechRate === 1.0 ? 0.75 : 1.0;
    setSpeechRate(next);
    setStoredSpeechRate(next);
  };

  const updateSpeechRate = (rate: SpeechRate) => {
    setSpeechRate(rate);
    setStoredSpeechRate(rate);
  };

  const handleCompleteStation = (unitId: string, stationId: StationId) => {
    setProgress(markStationComplete(unitId, stationId));
  };

  const exitStation = () => {
    stopSpeaking();
    setActiveStation(null);
    setExamMode(null);
  };

  // --- SINGLE-FOCUS EXAM PREP VIEW (all menus/sidebars hidden) ---
  if (examMode === 'word_sprint') {
    return (
      <WordSprintStation
        speechRate={speechRate}
        onToggleRate={toggleSpeechRate}
        onExit={exitStation}
      />
    );
  }

  if (examMode === 'midterm') {
    return (
      <MidtermExamStation
        speechRate={speechRate}
        onToggleRate={toggleSpeechRate}
        onExit={exitStation}
      />
    );
  }

  // --- SINGLE-FOCUS STATION VIEW (all menus/sidebars hidden) ---
  if (selectedUnit && activeStation) {
    return (
      <>
        {activeStation === 'foundations' && selectedUnit.foundations && (
          <FoundationsBridgeStation
            cards={selectedUnit.foundations}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'foundations')}
            onExit={exitStation}
          />
        )}

        {activeStation === 'conversation' && selectedUnit.conversation && (
          <ConversationStation
            sceneImage={selectedUnit.conversation.sceneImage}
            lines={selectedUnit.conversation.lines}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'conversation')}
            onExit={exitStation}
          />
        )}

        {activeStation === 'vocabs' && selectedUnit.vocabs && (
          <VocabsActionsStation
            items={selectedUnit.vocabs.items}
            vocabLabelAr={selectedUnit.vocabs.vocabLabelAr}
            languagePatterns={selectedUnit.vocabs.languagePatterns}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'vocabs')}
            onExit={exitStation}
          />
        )}

        {activeStation === 'phonics' && selectedUnit.phonics && (
          <PhonicsStation
            blends={selectedUnit.phonics.blends}
            words={selectedUnit.phonics.words}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'phonics')}
            onExit={exitStation}
          />
        )}

        {activeStation === 'grammar' && selectedUnit.grammar && (
          <GrammarLabStation
            titleEn={selectedUnit.grammar.titleEn}
            titleAr={selectedUnit.grammar.titleAr}
            rules={selectedUnit.grammar.rules}
            tasks={selectedUnit.grammar.tasks}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'grammar')}
            onExit={exitStation}
          />
        )}

        {activeStation === 'reading' && selectedUnit.reading && (
          <ReadingStation
            titleEn={selectedUnit.reading.titleEn}
            titleAr={selectedUnit.reading.titleAr}
            moralEn={selectedUnit.reading.moralEn}
            moralAr={selectedUnit.reading.moralAr}
            sentences={selectedUnit.reading.sentences}
            glossary={selectedUnit.reading.glossary}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'reading')}
            onExit={exitStation}
          />
        )}

        {activeStation === 'review' && selectedUnit.review && (
          <ReviewStation
            unitTitleEn={selectedUnit.titleEn}
            unitTitleAr={selectedUnit.titleAr}
            questions={selectedUnit.review.questions}
            speechRate={speechRate}
            onToggleRate={toggleSpeechRate}
            onOpenCameraTutor={() => setCameraTutorOpen(true)}
            onComplete={() => handleCompleteStation(selectedUnit.id, 'review')}
            onExit={exitStation}
          />
        )}

        <CameraTutorModal
          isOpen={cameraTutorOpen}
          onClose={() => setCameraTutorOpen(false)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <SettingsModal
          isOpen={settingsOpen}
          speechRate={speechRate}
          onChangeSpeechRate={updateSpeechRate}
          onResetProgress={() => setProgress(resetAllProgress())}
          onClose={() => setSettingsOpen(false)}
        />
      </>
    );
  }

  const completedInUnit = selectedUnit
    ? progress[selectedUnit.id]?.completedStations ?? []
    : [];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2937] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E7E5DF] safe-top">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          {selectedUnit ? (
            <button
              type="button"
              onClick={() => setSelectedUnitId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-[#374151] bg-white border border-[#E5E2DC] hover:bg-[#F3F1EC] transition"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الوحدات</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-white font-en font-bold text-sm flex items-center justify-center">
                SK4
              </div>
              <div>
                <h1 className="font-en text-base font-bold text-[#1F2937] leading-tight">
                  Smart Kids 4
                </h1>
                <p className="text-[11px] font-semibold text-[#6B7280]">
                  الصف الرابع الابتدائي — التعلّم الهادئ
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSpeechRate}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                speechRate === 0.75
                  ? 'bg-[#CCFBF1] text-[#115E59] border-[#5EEAD4]'
                  : 'bg-white text-[#374151] border-[#E5E2DC] hover:bg-[#F3F1EC]'
              }`}
              aria-label="تبديل سرعة النطق"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span className="font-en">{speechRate === 0.75 ? '0.75x' : '1.0x'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCameraTutorOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#0F766E] hover:bg-[#115E59] text-white transition"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="sm:hidden">الواجبات</span>
              <span className="hidden sm:inline">كاميرا الواجبات</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5E2DC] hover:bg-[#F3F1EC] text-[#374151] flex items-center justify-center transition"
              aria-label="الإعدادات"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 pb-20 space-y-6">
        {!selectedUnit ? (
          <>
            {/* Exam Prep Section: Units 1 to 3 (Pinned at top of Home screen) */}
            <section className="bg-white border-2 border-[#0F766E]/30 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="space-y-1">
                <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
                  الاستعداد للاختبار (الوحدات 1 إلى 3)
                </span>
                <h2 className="text-xl font-bold text-[#1F2937]">
                  تدريب مركّز للاختبار النصفي
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                  يغطي المنهج من بداية الوحدة الأولى حتى نهاية درس صفات الملكية (Possessive Adjectives) في الوحدة الثالثة، بهدوء ودون مؤقتات.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Word Sprint Card */}
                <button
                  type="button"
                  onClick={() => setExamMode('word_sprint')}
                  className="text-right p-5 rounded-2xl bg-[#F0FDFA] border-2 border-[#0F766E]/35 hover:border-[#0F766E] transition flex flex-col justify-between gap-4 active:scale-[0.99] cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-10 h-10 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                        <Target className="w-5 h-5" />
                      </span>
                      <span className="font-en text-xs font-bold px-2.5 py-1 rounded-lg bg-white text-[#0F766E] border border-[#99F6E4]">
                        Word Sprint
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1F2937]">
                        معسكر حفظ الكلمات الـ 10
                      </h3>
                      <p className="text-xs text-[#4B5563] leading-relaxed mt-1">
                        3 خطوات قصيرة (استماع ← تركيب حروف ← كتابة) للكلمات الأساسية:
                      </p>
                      <p className="font-en text-[11px] font-semibold text-[#0F766E] mt-1.5 leading-relaxed">
                        work, mop, care, brush, feed, sweep, cook, doctors, singers, policeman
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1 text-xs font-bold text-[#0F766E]">
                    <span>بدء المعسكر</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </div>
                </button>

                {/* Midterm Exam Simulator Card */}
                <button
                  type="button"
                  onClick={() => setExamMode('midterm')}
                  className="text-right p-5 rounded-2xl bg-[#FAF9F6] border-2 border-[#E5E2DC] hover:border-[#0F766E] transition flex flex-col justify-between gap-4 active:scale-[0.99] cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-10 h-10 rounded-xl bg-[#1F2937] text-white flex items-center justify-center shrink-0">
                        <FileCheck2 className="w-5 h-5" />
                      </span>
                      <span className="font-en text-xs font-bold px-2.5 py-1 rounded-lg bg-white text-[#374151] border border-[#E5E2DC]">
                        6 Rounds
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1F2937]">
                        الاختبار الشامل: الوحدات 1–3
                      </h3>
                      <p className="text-xs text-[#4B5563] leading-relaxed mt-1">
                        6 جولات قصيرة (توصيل، كتابة، اختصارات، نفي، صفات الملكية، ترتيب الجمل) مع تقرير ومراجعة الأخطاء فقط.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1 text-xs font-bold text-[#0F766E]">
                    <span>بدء الاختبار الشامل</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </div>
                </button>
              </div>
            </section>

            <section className="bg-white border border-[#E5E2DC] rounded-3xl p-6 space-y-2">
              <h2 className="text-xl font-bold text-[#1F2937]">خطة المنهج الدراسي الكاملة</h2>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                جميع الوحدات الست مفعّلة بالكامل. اختاري وحدة للبدء بتركيز هادئ لمدة 3 إلى 5 دقائق لكل محطة دون مؤقتات ضاغطة.
              </p>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ALL_UNITS.map((unit) => {
                const isActive = unit.status === 'active';
                const doneCount = progress[unit.id]?.completedStations.length ?? 0;

                return (
                  <button
                    key={unit.id}
                    type="button"
                    disabled={!isActive}
                    onClick={() => isActive && setSelectedUnitId(unit.id)}
                    className={`text-right p-5 rounded-3xl border transition flex flex-col justify-between gap-4 ${
                      isActive
                        ? 'bg-white border-[#0F766E]/40 hover:border-[#0F766E] shadow-xs cursor-pointer active:scale-[0.99]'
                        : 'bg-[#F5F4F0] border-[#E7E5DF] opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <div className="space-y-2 w-full">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-en text-xs font-bold px-2.5 py-1 rounded-lg ${
                            isActive
                              ? 'bg-[#CCFBF1] text-[#115E59]'
                              : 'bg-[#E7E5DF] text-[#6B7280]'
                          }`}
                        >
                          Unit {unit.number}
                        </span>

                        {isActive ? (
                          <span className="text-xs font-bold text-[#0F766E]">
                            {doneCount} / 7 محطات
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6B7280]">
                            <Lock className="w-3.5 h-3.5" />
                            <span>قريباً</span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-en text-lg font-bold text-[#1F2937]">
                          {unit.titleEn}
                        </h3>
                        <p className="text-sm font-bold text-[#0F766E]">{unit.titleAr}</p>
                      </div>

                      <p className="text-xs text-[#4B5563] leading-relaxed">{unit.subtitleAr}</p>
                    </div>

                    <div className="w-full pt-3 border-t border-[#E7E5DF] flex items-center justify-between text-xs">
                      <span className="font-en text-[#6B7280] truncate max-w-[70%]">
                        {unit.syllabusPreview.grammar}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 font-bold text-[#0F766E]">
                          <span>فتح الوحدة</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </section>
          </>
        ) : (
          <>
            <section className="bg-white border border-[#E5E2DC] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="font-en text-xs font-bold text-[#0F766E]">
                    Unit {selectedUnit.number}
                  </span>
                  <h2 className="font-en text-2xl font-bold text-[#1F2937]">
                    {selectedUnit.titleEn}{' '}
                    <span className="font-ar text-lg text-[#4B5563]">({selectedUnit.titleAr})</span>
                  </h2>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-[#CCFBF1] text-[#115E59] text-xs font-bold">
                  أُنجز {completedInUnit.length} من 7 محطات
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2" aria-label="تقدم الوحدة">
                {stationsForUnit.map((s) => {
                  const done = completedInUnit.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      className={`h-2 rounded-full transition-colors ${
                        done ? 'bg-[#0F766E]' : 'bg-[#E5E2DC]'
                      }`}
                    />
                  );
                })}
              </div>
            </section>

            <section className="space-y-3">
              {stationsForUnit.map((station) => {
                const Icon = station.icon;
                const isDone = completedInUnit.includes(station.id);

                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => setActiveStation(station.id)}
                    className="w-full text-right bg-white border border-[#E5E2DC] hover:border-[#0F766E] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 transition active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#CCFBF1] text-[#0F766E]'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-6 h-6" />
                        ) : (
                          <Icon className="w-6 h-6" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-[#6B7280]">
                            محطة {station.number}
                          </span>
                          <span className="text-xs text-[#9CA3AF]">•</span>
                          <span className="text-xs font-semibold text-[#0F766E]">
                            {station.durationAr}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#1F2937]">
                          {station.titleAr}{' '}
                          <span className="font-en text-xs font-semibold text-[#6B7280]">
                            ({station.titleEn})
                          </span>
                        </h3>
                        <p className="text-xs text-[#4B5563] leading-relaxed">{station.descAr}</p>
                      </div>
                    </div>

                    <ArrowLeft className="w-5 h-5 text-[#9CA3AF] shrink-0" />
                  </button>
                );
              })}
            </section>
          </>
        )}
      </main>

      <CameraTutorModal
        isOpen={cameraTutorOpen}
        onClose={() => setCameraTutorOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        speechRate={speechRate}
        onChangeSpeechRate={updateSpeechRate}
        onResetProgress={() => setProgress(resetAllProgress())}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
