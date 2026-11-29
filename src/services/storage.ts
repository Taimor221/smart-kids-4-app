import type { StationId } from '../types/curriculum';

const KEYS = {
  API_KEY: 'smartkids4_gemini_api_key',
  SPEECH_RATE: 'smartkids4_speech_rate',
  PROGRESS: 'smartkids4_progress_v1',
} as const;

export type SpeechRate = 1.0 | 0.75;

export interface UnitProgress {
  completedStations: StationId[];
}

export type ProgressMap = Record<string, UnitProgress>;

export function getStoredApiKey(): string {
  try {
    return localStorage.getItem(KEYS.API_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setStoredApiKey(key: string): void {
  try {
    const cleaned = key.trim();
    if (!cleaned) {
      localStorage.removeItem(KEYS.API_KEY);
    } else {
      localStorage.setItem(KEYS.API_KEY, cleaned);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredSpeechRate(): SpeechRate {
  try {
    const val = localStorage.getItem(KEYS.SPEECH_RATE);
    return val === '0.75' ? 0.75 : 1.0;
  } catch {
    return 1.0;
  }
}

export function setStoredSpeechRate(rate: SpeechRate): void {
  try {
    localStorage.setItem(KEYS.SPEECH_RATE, String(rate));
  } catch {
    // Ignore
  }
}

export function getProgressMap(): ProgressMap {
  try {
    const raw = localStorage.getItem(KEYS.PROGRESS);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return {};
  }
}

export function markStationComplete(unitId: string, stationId: StationId): ProgressMap {
  const current = getProgressMap();
  const unitProgress = current[unitId] ?? { completedStations: [] };
  if (!unitProgress.completedStations.includes(stationId)) {
    unitProgress.completedStations = [...unitProgress.completedStations, stationId];
  }
  const next: ProgressMap = {
    ...current,
    [unitId]: unitProgress,
  };
  try {
    localStorage.setItem(KEYS.PROGRESS, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function resetAllProgress(): ProgressMap {
  try {
    localStorage.removeItem(KEYS.PROGRESS);
  } catch {
    // Ignore
  }
  return {};
}
