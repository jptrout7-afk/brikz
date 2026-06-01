import Phaser from 'phaser';
import { BrickType } from '../../lib/types';
import { COLORS, BRICK_WIDTH, BRICK_HEIGHT } from '../config';

export interface BrickDestroyResult {
  score: number;
  dropItem: boolean;
  dropRareItem: boolean;
  explode: boolean;
  col: number;
  row: number;
}

const BRICK_BASE_SCORES: Record<BrickType, number> = {
  normal: 10,
  reinforced: 20,
  iron: 50,
  explosive: 10,
  golden: 300,
};

const BRICK_DURABILITY: Record<BrickType, number> = {
  normal: 1,
  reinforced: 2,
  iron: 3,
  explosive: 1,
  golden: 1,
};

const BRICK_TEXTURE: Record<BrickType, string> = {
  normal: 'brick_normal',
  reinforced: 'brick_reinforced',
  iron: 'brick_iron',
  explosive: 'brick_explosive',
  golden: 'brick_golden',
};

export class Brick extends Phaser.Physics.Arcade.Image {
  public readonly brickType: BrickType;
  public readonly gridCol: number;
  public readonly gridRow: number;
  private durability: number;
  private maxDurability: number;
  private damageIndicator: Phaser.GameObjects.Text | null = null;
  public isAlive: boolean = true;

  constructor(scene: Phaser.Scene, x: number, y: number, type: BrickType, col: number, row: number) {
    super(scene, x, y, BRICK_TEXTURE[type]);

    this.brickType = type;
    this.gridCol = col;
    this.gridRow = row;
    this.durability = BRICK_DURABILITY[type];
    this.maxDurability = this.durability;

    scene.add.existing(this);
    scene.physics.add.existing(this, true); // static body

    this.setDisplaySize(BRICK_WIDTH, BRICK_HEIGHT);

    // BUG-003 + BUG-004: Show HP indicator for iron AND reinforced bricks
    if ((type === 'iron' || type === 'reinforced') && this.maxDurability > 1) {
      this.damageIndicator = scene.add.text(x, y, `${this.durability}`, {
        fontSize: '10px',
        color: '#ffffff',
        fontFamily: 'monospace',
      }).setOrigin(0.5);
    }
  }

  hit(isPiercing: boolean = false): BrickDestroyResult | null {
    if (!this.isAlive) return null;

    const damage = isPiercing ? this.durability : 1; // fireball ignores durability
    this.durability -= damage;

    // Flash effect
    this.scene.tweens.add({
      targets: this,
      alpha: 0.3,
      duration: 60,
      yoyo: true,
    });

    if (this.durability <= 0) {
      return this.demolish();
    } else {
      // Update damage indicator
      if (this.damageIndicator) {
        this.damageIndicator.setText(`${this.durability}`);
      }
      // BUG-003: Flash tint and restore to show damage without permanently darkening
      this.setTint(0x888888);
      this.scene.time.delayedCall(120, () => {
        if (this.active) this.clearTint();
      });
      return null;
    }
  }

  private demolish(): BrickDestroyResult {
    this.isAlive = false;
    const result: BrickDestroyResult = {
      score: BRICK_BASE_SCORES[this.brickType],
      dropItem: false,
      dropRareItem: false,
      explode: this.brickType === 'explosive',
      col: this.gridCol,
      row: this.gridRow,
    };

    // Item drop logic
    if (this.brickType === 'reinforced') {
      result.dropItem = Math.random() < 0.3;
    } else if (this.brickType === 'golden') {
      result.dropRareItem = true;
    } else if (this.brickType === 'normal') {
      result.dropItem = Math.random() < 0.05;
    }

    // Destruction animation
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 150,
      onComplete: () => {
        if (this.damageIndicator) {
          this.damageIndicator.destroy();
        }
        this.setActive(false).setVisible(false);
        (this.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      }
    });

    return result;
  }

  destroyImmediate(): BrickDestroyResult | null {
    if (!this.isAlive) return null;
    this.durability = 0;
    this.isAlive = false;

    const result: BrickDestroyResult = {
      score: BRICK_BASE_SCORES[this.brickType],
      dropItem: false,
      dropRareItem: this.brickType === 'golden',
      explode: this.brickType === 'explosive',
      col: this.gridCol,
      row: this.gridRow,
    };

    if (this.brickType === 'reinforced') {
      result.dropItem = Math.random() < 0.3;
    }

    if (this.damageIndicator) {
      this.damageIndicator.destroy();
    }
    this.setActive(false).setVisible(false);
    (this.body as Phaser.Physics.Arcade.StaticBody).enable = false;

    return result;
  }

  getGridPosition(): { col: number; row: number } {
    return { col: this.gridCol, row: this.gridRow };
  }

  isDestructible(): boolean {
    return this.isAlive;
  }
}
