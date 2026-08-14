import { StageRecord, GameSettings, StorageData } from './types';

const KEYS = {
  STAGES: 'brikz_stages',
  STARS: 'brikz_stars',
  ENDLESS_BEST: 'brikz_endless_best',
  TETRIS_BEST: 'brikz_tetris_best',
  SETTINGS: 'brikz_settings',
} as const;

const DEFAULT_SETTINGS: GameSettings = {
  bgmVolume: 0.7,
  sfxVolume: 0.8,
  vibration: true,
};

function safeGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

// Stage records
export function getStageRecord(stageId: number): StageRecord | null {
  const all = safeGet<Record<number, StageRecord>>(KEYS.STAGES, {});
  return all[stageId] ?? null;
}

export function saveStageRecord(record: StageRecord): void {
  const all = safeGet<Record<number, StageRecord>>(KEYS.STAGES, {});
  const existing = all[record.stageId];
  all[record.stageId] = {
    ...record,
    stars: Math.max(record.stars, existing?.stars ?? 0),
    bestScore: Math.max(record.bestScore, existing?.bestScore ?? 0),
  };
  safeSet(KEYS.STAGES, all);
  // Update total stars
  const totalStars = Object.values(all).reduce((sum, r) => sum + r.stars, 0);
  safeSet(KEYS.STARS, totalStars);
}

export function getAllStageRecords(): Record<number, StageRecord> {
  return safeGet<Record<number, StageRecord>>(KEYS.STAGES, {});
}

export function getTotalStars(): number {
  return safeGet<number>(KEYS.STARS, 0);
}

// Endless mode best score
export function getEndlessBest(): number {
  return safeGet<number>(KEYS.ENDLESS_BEST, 0);
}

export function saveEndlessBest(score: number): boolean {
  const current = getEndlessBest();
  if (score > current) {
    safeSet(KEYS.ENDLESS_BEST, score);
    return true;
  }
  return false;
}

// Tetris mode best score
export function getTetrisBest(): number {
  return safeGet<number>(KEYS.TETRIS_BEST, 0);
}

export function saveTetrisBest(score: number): boolean {
  const current = getTetrisBest();
  if (score > current) {
    safeSet(KEYS.TETRIS_BEST, score);
    return true;
  }
  return false;
}

// Settings
export function getSettings(): GameSettings {
  return safeGet<GameSettings>(KEYS.SETTINGS, DEFAULT_SETTINGS);
}

export function saveSettings(settings: Partial<GameSettings>): void {
  const current = getSettings();
  safeSet(KEYS.SETTINGS, { ...current, ...settings });
}

// Full data export
export function getAllData(): StorageData {
  return {
    stages: getAllStageRecords(),
    endlessBest: getEndlessBest(),
    totalStars: getTotalStars(),
    settings: getSettings(),
  };
}

// Reset
export function resetAllData(): void {
  if (typeof window === 'undefined') return;
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
}
