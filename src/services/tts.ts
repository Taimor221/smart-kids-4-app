import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import type { SpeechRate } from './storage';

export interface SpeakOptions {
  rate?: SpeechRate;
  lang?: string;
  onWordIndex?: (wordIndex: number) => void;
  onEnd?: () => void;
}

let activeTimers: number[] = [];
let speechSeq = 0;

function clearTimers(): void {
  for (const id of activeTimers) {
    window.clearTimeout(id);
  }
  activeTimers = [];
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const id = window.setTimeout(resolve, ms);
    activeTimers.push(id);
  });
}

export function stopSpeaking(): void {
  speechSeq += 1;
  clearTimers();

  if (Capacitor.isNativePlatform()) {
    void (async () => {
      try {
        await TextToSpeech.stop();
      } catch {
        // Ignore if no speech is active on Android
      }
    })();
    return;
  }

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
 * so both Web Speech `onboundary` and native Android timed Karaoke highlighting stay in sync.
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

function scheduleFallbackKaraoke(
  tokens: { word: string; start: number; end: number }[],
  rate: number,
  seq: number,
  onWordIndex: (wordIndex: number) => void,
  shouldSkip?: () => boolean
): void {
  if (tokens.length === 0) return;
  let elapsedMs = 0;
  const baseMsPerChar = rate <= 0.8 ? 95 : 68;

  tokens.forEach((tok, idx) => {
    const timerId = window.setTimeout(() => {
      if (seq !== speechSeq || shouldSkip?.()) return;
      onWordIndex(idx);
    }, elapsedMs);
    activeTimers.push(timerId);
    const cleanLen = Math.max(2, tok.word.replace(/[^a-zA-Z0-9]/g, '').length);
    const pauseExtra = /[.,!?]$/.test(tok.word) ? 160 : 55;
    elapsedMs += cleanLen * baseMsPerChar + pauseExtra;
  });
}

async function speakNative(
  text: string,
  lang: string,
  rate: SpeechRate,
  tokens: { word: string; start: number; end: number }[],
  seq: number,
  options: SpeakOptions
): Promise<void> {
  try {
    // Safely stop any ongoing native utterance without blocking speak() if idle
    try {
      await TextToSpeech.stop();
    } catch {
      // Ignore Android stop errors when no utterance is currently playing
    }

    if (seq !== speechSeq) return;

    if (options.onWordIndex && tokens.length > 0) {
      options.onWordIndex(0);
      scheduleFallbackKaraoke(tokens, rate, seq, options.onWordIndex);
    }

    await TextToSpeech.speak({
      text,
      lang,
      rate,
      pitch: 1.0,
      volume: 1.0,
      category: 'ambient',
    });
  } catch {
    // Ignore native TTS playback/interruption errors gracefully
  } finally {
    if (seq === speechSeq) {
      clearTimers();
      options.onWordIndex?.(-1);
    }
    // Always invoke onEnd so callers can reliably clear loading/speaking flags
    options.onEnd?.();
  }
}

export function speakText(text: string, options: SpeakOptions = {}): Promise<void> {
  // Advance sequence & clear pending timers cleanly without firing a racing unawaited native stop
  speechSeq += 1;
  clearTimers();
  const seq = speechSeq;

  const rate: SpeechRate = options.rate ?? 1.0;
  const lang = options.lang ?? 'en-US';
  const tokens = tokenizeWords(text);

  if (Capacitor.isNativePlatform()) {
    return speakNative(text, lang, rate, tokens, seq, options);
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (seq === speechSeq) {
        clearTimers();
        options.onWordIndex?.(-1);
      }
      options.onEnd?.();
      resolve();
    };

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      finish();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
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

    utterance.onstart = () => {
      if (seq !== speechSeq) return;
      if (options.onWordIndex && tokens.length > 0) {
        options.onWordIndex(0);
        scheduleFallbackKaraoke(
          tokens,
          rate,
          seq,
          options.onWordIndex,
          () => nativeBoundaryFired
        );
      }
    };

    utterance.onboundary = (event) => {
      if (seq !== speechSeq || !options.onWordIndex || event.name !== 'word') return;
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

    utterance.onend = () => finish();
    utterance.onerror = () => finish();

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish();
    }
  });
}

async function speakPhonicsBlendNative(
  onset: string,
  rime: string,
  fullWord: string,
  rate: SpeechRate,
  seq: number,
  onStep?: (step: 'onset' | 'rime' | 'word' | 'idle') => void
): Promise<void> {
  try {
    try {
      await TextToSpeech.stop();
    } catch {
      // Ignore if idle
    }
    if (seq !== speechSeq) return;

    onStep?.('onset');
    await TextToSpeech.speak({
      text: onset,
      lang: 'en-US',
      rate: Math.max(0.65, rate - 0.15),
      pitch: 1.0,
      volume: 1.0,
      category: 'ambient',
    });
    if (seq !== speechSeq) return;

    await delay(220);
    if (seq !== speechSeq) return;

    onStep?.('rime');
    await TextToSpeech.speak({
      text: rime,
      lang: 'en-US',
      rate: Math.max(0.7, rate - 0.1),
      pitch: 1.0,
      volume: 1.0,
      category: 'ambient',
    });
    if (seq !== speechSeq) return;

    await delay(260);
    if (seq !== speechSeq) return;

    onStep?.('word');
    await TextToSpeech.speak({
      text: fullWord,
      lang: 'en-US',
      rate,
      pitch: 1.0,
      volume: 1.0,
      category: 'ambient',
    });
  } catch {
    // Ignore interruption errors
  } finally {
    if (seq === speechSeq) {
      onStep?.('idle');
    }
  }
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
  speechSeq += 1;
  clearTimers();
  const seq = speechSeq;

  if (Capacitor.isNativePlatform()) {
    void speakPhonicsBlendNative(onset, rime, fullWord, rate, seq, onStep);
    return;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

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

  uOnset.onstart = () => {
    if (seq === speechSeq) onStep?.('onset');
  };
  uOnset.onend = () => {
    if (seq !== speechSeq) return;
    const t = window.setTimeout(() => {
      if (seq === speechSeq) window.speechSynthesis.speak(uRime);
    }, 220);
    activeTimers.push(t);
  };

  uRime.onstart = () => {
    if (seq === speechSeq) onStep?.('rime');
  };
  uRime.onend = () => {
    if (seq !== speechSeq) return;
    const t = window.setTimeout(() => {
      if (seq === speechSeq) window.speechSynthesis.speak(uWord);
    }, 260);
    activeTimers.push(t);
  };

  uWord.onstart = () => {
    if (seq === speechSeq) onStep?.('word');
  };
  uWord.onend = () => {
    if (seq === speechSeq) onStep?.('idle');
  };
  uWord.onerror = () => {
    if (seq === speechSeq) onStep?.('idle');
  };

  window.speechSynthesis.speak(uOnset);
}
