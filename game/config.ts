import type { Types } from 'phaser';

export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 854; // 9:16 ratio

export const COLORS = {
  BG: 0x0A0A1A,
  NORMAL: 0x4FFFB0,
  REINFORCED: 0xFF6B6B,
  IRON: 0x8892B0,
  EXPLOSIVE: 0xFF4757,
  GOLDEN: 0xFFA502,
  PADDLE: 0x6C63FF,
  BALL: 0xFFFFFF,
  ITEM_WIDE: 0x4FFFB0,
  ITEM_MULTI: 0xFF6B6B,
  ITEM_FIRE: 0xFF4757,
  ITEM_SLOW: 0x6C63FF,
  ITEM_SHIELD: 0xFFA502,
  NEON_GREEN: 0x4FFFB0,
  NEON_RED: 0xFF6B6B,
  NEON_PURPLE: 0x6C63FF,
  TEXT: 0xFFFFFF,
} as const;

export const GAME_CONFIG: Omit<Types.Core.GameConfig, 'scene'> = {
  type: 0, // Phaser.AUTO = 0 (WebGL with Canvas fallback)
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0A0A1A',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: 3, // Phaser.Scale.FIT = 3
    autoCenter: 1, // Phaser.Scale.CENTER_BOTH = 1
  },
};

// Grid layout
export const BRICK_COLS = 9;
export const BRICK_WIDTH = 46;
export const BRICK_HEIGHT = 22;
export const BRICK_GAP = 4;
export const BRICK_OFFSET_X = 18;
export const BRICK_OFFSET_Y = 80;

// Ball
export const BALL_RADIUS = 10;
export const BALL_SPEED_INIT = 320;
export const BALL_SPEED_MAX = 600;

// Paddle
export const PADDLE_WIDTH = 100;
export const PADDLE_HEIGHT = 16;
export const PADDLE_Y_OFFSET = 80; // from bottom

// Item
export const ITEM_RADIUS = 14;
export const ITEM_FALL_SPEED = 180;

// Rhythm
export const BPM = 120;
export const BEAT_INTERVAL = (60 / BPM) * 1000; // ms

// Combo multipliers
// BUG-015: Removed unused COMBO_MULTIPLIERS array; getComboMultiplier function is used instead
export function getComboMultiplier(combo: number): number {
  if (combo <= 0) return 1;
  if (combo === 1) return 1;
  if (combo === 2) return 2;
  if (combo === 3) return 3;
  return 5; // 4+
}
