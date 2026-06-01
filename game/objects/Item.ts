import Phaser from 'phaser';
import { ItemType } from '../../lib/types';
import { ITEM_RADIUS, ITEM_FALL_SPEED, COLORS } from '../config';

const ITEM_TEXTURES: Record<ItemType, string> = {
  WIDE_PAD: 'item_wide',
  MULTI_BALL: 'item_multi',
  FIRE_BALL: 'item_fire',
  SLOW_TIME: 'item_slow',
  SHIELD: 'item_shield',
};

const ITEM_LABELS: Record<ItemType, string> = {
  WIDE_PAD: 'WIDE',
  MULTI_BALL: 'MULTI',
  FIRE_BALL: 'FIRE',
  SLOW_TIME: 'SLOW',
  SHIELD: 'SHIELD',
};

const COMMON_ITEMS: ItemType[] = ['WIDE_PAD', 'MULTI_BALL', 'FIRE_BALL', 'SLOW_TIME', 'SHIELD'];
const RARE_ITEMS: ItemType[] = ['MULTI_BALL', 'FIRE_BALL', 'SHIELD'];

export function randomCommonItem(): ItemType {
  return COMMON_ITEMS[Math.floor(Math.random() * COMMON_ITEMS.length)];
}

export function randomRareItem(): ItemType {
  return RARE_ITEMS[Math.floor(Math.random() * RARE_ITEMS.length)];
}

export class Item extends Phaser.Physics.Arcade.Image {
  public readonly itemType: ItemType;
  private label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, type: ItemType) {
    super(scene, x, y, ITEM_TEXTURES[type]);

    this.itemType = type;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDisplaySize(ITEM_RADIUS * 2, ITEM_RADIUS * 2);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = false;
    body.setVelocityY(ITEM_FALL_SPEED);
    body.setCircle(ITEM_RADIUS);

    // Label text
    this.label = scene.add.text(x, y, ITEM_LABELS[type], {
      fontSize: '8px',
      color: '#000000',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // BUG-011: Include label in tween targets so it stays synced during oscillation
    scene.tweens.add({
      targets: [this, this.label],
      x: x + 8,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  update(): void {
    // BUG-011: Label position is now handled by the tween directly; no manual sync needed
  }

  collect(): void {
    // Collect animation
    this.scene.tweens.add({
      targets: [this, this.label],
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 200,
      onComplete: () => {
        this.label.destroy();
        this.destroy();
      }
    });
  }

  isOutOfBounds(height: number): boolean {
    return this.y > height + 20;
  }

  destroyWithLabel(): void {
    this.label.destroy();
    this.destroy();
  }
}
