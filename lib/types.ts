// Brick types
export type BrickType = 'normal' | 'reinforced' | 'iron' | 'explosive' | 'golden';

export interface BrickConfig {
  type: BrickType;
  col: number;
  row: number;
  durability?: number;
}

// Stage data
export interface StageData {
  id: number;
  world: number;
  name: string;
  bricks: BrickConfig[];
  targetScore: number;
  starThresholds: [number, number, number]; // 1star, 2star, 3star
}

// Item types
export type ItemType = 'WIDE_PAD' | 'MULTI_BALL' | 'FIRE_BALL' | 'SLOW_TIME' | 'SHIELD';

// Game modes
export type GameMode = 'story' | 'endless';

// Game state
export interface GameState {
  mode: GameMode;
  stageId?: number;
  score: number;
  lives: number;
  combo: number;
  level: number;
}

// Storage types
export interface StageRecord {
  stageId: number;
  cleared: boolean;
  stars: number;
  bestScore: number;
}

export interface GameSettings {
  bgmVolume: number;
  sfxVolume: number;
  vibration: boolean;
}

export interface StorageData {
  stages: Record<number, StageRecord>;
  endlessBest: number;
  totalStars: number;
  settings: GameSettings;
}

// Scene event types
export interface ScoreUpdateEvent {
  score: number;
  combo: number;
  lives: number;
}

export interface GameOverEvent {
  score: number;
  mode: GameMode;
  stageId?: number;
  cleared: boolean;
}
