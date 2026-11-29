import type { SpeechRate } from './storage';

export interface SpeakOptions {
  rate?: SpeechRate;
  lang?: string;
  onWordIndex?: (wordIndex: number) => void;
  onEnd?: () => void;
}

let activeTimers: number[] = [];

function clearTimers(): void {
  for (const id of activeTimers) {
    window.clearTimeout(id);
  }
  activeTimers = [];
}

export function stopSpeaking(): void {
  clearTimers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function pickEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang === 'en-US' && /google|natural|samantha|aria/i.test(v.name)) ||
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang.startsWith('en')) ||
    null
  );
}

/**
 * Tokenizes a sentence into word tokens while keeping character start offsets
 * so both Web Speech `onboundary` and Android WebView fallback highlighting stay in sync.
 */
export function tokenizeWords(text: string): { word: string; start: number; end: number }[] {
  const regex = /\S+/g;
  const tokens: { word: string; start: number; end: number }[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    tokens.push({
      word: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return tokens;
}

export function speakText(text: string, options: SpeakOptions = {}): void {
  stopSpeaking();

  const rate = options.rate ?? 1.0;
  const lang = options.lang ?? 'en-US';
  const tokens = tokenizeWords(text);

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = 1.0;

  const voice = pickEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }

  let nativeBoundaryFired = false;

  // Fallback karaoke scheduler for Android WebView where `onboundary` may not fire
  const scheduleFallbackHighlight = () => {
    if (!options.onWordIndex || tokens.length === 0) return;
    let elapsedMs = 0;
    const baseMsPerChar = rate <= 0.8 ? 95 : 68;

    tokens.forEach((tok, idx) => {
      const timerId = window.setTimeout(() => {
        if (!nativeBoundaryFired) {
          options.onWordIndex?.(idx);
        }
      }, elapsedMs);
      activeTimers.push(timerId);
      const cleanLen = Math.max(2, tok.word.replace(/[^a-zA-Z0-9]/g, '').length);
      const pauseExtra = /[.,!?]$/.test(tok.word) ? 160 : 55;
      elapsedMs += cleanLen * baseMsPerChar + pauseExtra;
    });
  };

  utterance.onstart = () => {
    if (options.onWordIndex && tokens.length > 0) {
      options.onWordIndex(0);
      scheduleFallbackHighlight();
    }
  };

  utterance.onboundary = (event) => {
    if (!options.onWordIndex || event.name !== 'word') return;
    nativeBoundaryFired = true;
    clearTimers();
    const charIndex = event.charIndex;
    const foundIdx = tokens.findIndex(
      (tok) => charIndex >= tok.start && charIndex < tok.end + 1
    );
    if (foundIdx !== -1) {
      options.onWordIndex(foundIdx);
    }
  };

  utterance.onend = () => {
    clearTimers();
    options.onWordIndex?.(-1);
    options.onEnd?.();
  };

  utterance.onerror = () => {
    clearTimers();
    options.onWordIndex?.(-1);
    options.onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}

/**
 * Speaks phonics blending: onset -> pause -> rime -> pause -> full word.
 */
export function speakPhonicsBlend(
  onset: string,
  rime: string,
  fullWord: string,
  rate: SpeechRate,
  onStep?: (step: 'onset' | 'rime' | 'word' | 'idle') => void
): void {
  stopSpeaking();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const voice = pickEnglishVoice();

  const makeUtterance = (txt: string, customRate: number) => {
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = 'en-US';
    u.rate = customRate;
    if (voice) u.voice = voice;
    return u;
  };

  const uOnset = makeUtterance(onset, Math.max(0.65, rate - 0.15));
  const uRime = makeUtterance(rime, Math.max(0.7, rate - 0.1));
  const uWord = makeUtterance(fullWord, rate);

  uOnset.onstart = () => onStep?.('onset');
  uOnset.onend = () => {
    const t = window.setTimeout(() => {
      window.speechSynthesis.speak(uRime);
    }, 220);
    activeTimers.push(t);
  };

  uRime.onstart = () => onStep?.('rime');
  uRime.onend = () => {
    const t = window.setTimeout(() => {
      window.speechSynthesis.speak(uWord);
    }, 260);
    activeTimers.push(t);
  };

  uWord.onstart = () => onStep?.('word');
  uWord.onend = () => onStep?.('idle');
  uWord.onerror = () => onStep?.('idle');

  window.speechSynthesis.speak(uOnset);
}
