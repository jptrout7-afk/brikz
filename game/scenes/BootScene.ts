import Phaser from 'phaser';
import {
  COLORS,
  BRICK_WIDTH, BRICK_HEIGHT,
  BALL_RADIUS,
  PADDLE_WIDTH, PADDLE_HEIGHT,
  ITEM_RADIUS,
  GAME_WIDTH,
} from '../config';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.createBrickTextures();
    this.createBallTextures();
    this.createPaddleTextures();
    this.createItemTextures();
    this.createParticleTexture();

    const mode = this.game.registry.get('mode') || 'story';
    const stageId = this.game.registry.get('stageId') || 1;
    this.scene.start('MainScene', { mode, stageId });
  }

  private createBrickTextures(): void {
    const brickDefs: Array<{ key: string; color: number; label?: string }> = [
      { key: 'brick_normal', color: COLORS.NORMAL, label: '' },
      { key: 'brick_reinforced', color: COLORS.REINFORCED, label: '■' },
      { key: 'brick_iron', color: COLORS.IRON, label: '▣' },
      { key: 'brick_explosive', color: COLORS.EXPLOSIVE, label: '💥' },
      { key: 'brick_golden', color: COLORS.GOLDEN, label: '★' },
    ];

    brickDefs.forEach(({ key, color }) => {
      const g = this.add.graphics();

      // Shadow / glow
      g.fillStyle(color, 0.2);
      g.fillRoundedRect(-2, -2, BRICK_WIDTH + 4, BRICK_HEIGHT + 4, 4);

      // Main body
      g.fillStyle(color, 0.85);
      g.fillRoundedRect(0, 0, BRICK_WIDTH, BRICK_HEIGHT, 3);

      // Highlight top
      g.fillStyle(0xffffff, 0.25);
      g.fillRoundedRect(2, 2, BRICK_WIDTH - 4, 5, 2);

      // Border
      g.lineStyle(1.5, color, 1);
      g.strokeRoundedRect(0, 0, BRICK_WIDTH, BRICK_HEIGHT, 3);

      g.generateTexture(key, BRICK_WIDTH, BRICK_HEIGHT);
      g.destroy();
    });
  }

  private createBallTextures(): void {
    // Normal ball
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(BALL_RADIUS, BALL_RADIUS, BALL_RADIUS);
    g.fillStyle(0xCCEEFF, 0.6);
    g.fillCircle(BALL_RADIUS - 3, BALL_RADIUS - 3, 4);
    g.generateTexture('ball', BALL_RADIUS * 2, BALL_RADIUS * 2);
    g.destroy();

    // Fire ball
    const gf = this.add.graphics();
    gf.fillStyle(0xFF4757, 1);
    gf.fillCircle(BALL_RADIUS, BALL_RADIUS, BALL_RADIUS);
    gf.fillStyle(0xFFD700, 0.8);
    gf.fillCircle(BALL_RADIUS, BALL_RADIUS, BALL_RADIUS - 3);
    gf.fillStyle(0xFFFFFF, 0.5);
    gf.fillCircle(BALL_RADIUS - 3, BALL_RADIUS - 3, 3);
    gf.generateTexture('ball_fire', BALL_RADIUS * 2, BALL_RADIUS * 2);
    gf.destroy();
  }

  private createPaddleTextures(): void {
    // Normal paddle
    const g = this.add.graphics();
    const pw = PADDLE_WIDTH;
    const ph = PADDLE_HEIGHT;

    // Glow outline
    g.lineStyle(3, COLORS.PADDLE, 0.4);
    g.strokeRoundedRect(-2, -2, pw + 4, ph + 4, 8);

    // Body
    g.fillStyle(COLORS.PADDLE, 0.9);
    g.fillRoundedRect(0, 0, pw, ph, 7);

    // Shine
    g.fillStyle(0xffffff, 0.3);
    g.fillRoundedRect(4, 2, pw - 8, 5, 3);

    g.generateTexture('paddle', pw, ph);
    g.destroy();

    // Wide paddle
    const gw = this.add.graphics();
    const wpw = PADDLE_WIDTH * 1.5;

    gw.lineStyle(3, COLORS.NEON_GREEN, 0.4);
    gw.strokeRoundedRect(-2, -2, wpw + 4, ph + 4, 8);

    gw.fillStyle(COLORS.NEON_GREEN, 0.9);
    gw.fillRoundedRect(0, 0, wpw, ph, 7);

    gw.fillStyle(0xffffff, 0.3);
    gw.fillRoundedRect(4, 2, wpw - 8, 5, 3);

    gw.generateTexture('paddle_wide', wpw, ph);
    gw.destroy();
  }

  private createItemTextures(): void {
    const items: Array<{ key: string; color: number; symbol: string }> = [
      { key: 'item_wide', color: COLORS.ITEM_WIDE, symbol: '—' },
      { key: 'item_multi', color: COLORS.ITEM_MULTI, symbol: '●' },
      { key: 'item_fire', color: COLORS.ITEM_FIRE, symbol: 'F' },
      { key: 'item_slow', color: COLORS.ITEM_SLOW, symbol: 'S' },
      { key: 'item_shield', color: COLORS.ITEM_SHIELD, symbol: '⚡' },
    ];

    const r = ITEM_RADIUS;

    items.forEach(({ key, color }) => {
      const g = this.add.graphics();

      // Outer glow
      g.fillStyle(color, 0.2);
      g.fillCircle(r, r, r + 2);

      // Main circle
      g.fillStyle(color, 1);
      g.fillCircle(r, r, r);

      // Inner
      g.fillStyle(0x000000, 0.3);
      g.fillCircle(r, r, r - 4);

      // Shine
      g.fillStyle(0xffffff, 0.4);
      g.fillCircle(r - 4, r - 4, 4);

      g.generateTexture(key, r * 2, r * 2);
      g.destroy();
    });
  }

  private createParticleTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture('particle', 8, 8);
    g.destroy();
  }
}
