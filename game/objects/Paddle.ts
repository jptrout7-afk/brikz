import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y_OFFSET, COLORS } from '../config';

export class Paddle extends Phaser.Physics.Arcade.Image {
  private currentWidth: number;
  private wideTimer: Phaser.Time.TimerEvent | null = null;
  public hasShield: boolean = false;
  private shieldGraphic: Phaser.GameObjects.Rectangle | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene, GAME_WIDTH / 2, GAME_HEIGHT - PADDLE_Y_OFFSET, 'paddle');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.currentWidth = PADDLE_WIDTH;
    this.setImmovable(true);
    this.setCollideWorldBounds(true);

    // Phaser body type
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = false;
  }

  updatePosition(x: number): void {
    const halfW = this.currentWidth / 2;
    const clampedX = Phaser.Math.Clamp(x, halfW, GAME_WIDTH - halfW);
    this.x = clampedX;

    // Update shield position
    if (this.shieldGraphic) {
      this.shieldGraphic.x = clampedX;
    }

    // Sync physics body
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.reset(clampedX, this.y);
    }
  }

  activateWide(duration: number): void {
    // Cancel existing timer
    if (this.wideTimer) {
      this.wideTimer.remove();
    }

    this.currentWidth = PADDLE_WIDTH * 1.5;
    this.setDisplaySize(this.currentWidth, PADDLE_HEIGHT);

    // Refresh texture to wide paddle
    this.setTexture('paddle_wide');

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.setSize(this.currentWidth, PADDLE_HEIGHT);
    }

    this.wideTimer = this.scene.time.delayedCall(duration, () => {
      this.deactivateWide();
    });
  }

  deactivateWide(): void {
    this.currentWidth = PADDLE_WIDTH;
    this.setTexture('paddle');
    this.setDisplaySize(this.currentWidth, PADDLE_HEIGHT);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.setSize(this.currentWidth, PADDLE_HEIGHT);
    }

    this.wideTimer = null;
  }

  activateShield(): void {
    this.hasShield = true;
    if (!this.shieldGraphic) {
      this.shieldGraphic = this.scene.add.rectangle(
        this.x,
        GAME_HEIGHT - 2,
        GAME_WIDTH,
        4,
        COLORS.ITEM_SHIELD,
        0.8
      );
    }
  }

  consumeShield(): void {
    this.hasShield = false;
    if (this.shieldGraphic) {
      // Flash and destroy
      this.scene.tweens.add({
        targets: this.shieldGraphic,
        alpha: 0,
        duration: 300,
        onComplete: () => {
          this.shieldGraphic?.destroy();
          this.shieldGraphic = null;
        }
      });
    }
  }

  getPaddleWidth(): number {
    return this.currentWidth;
  }

  cleanup(): void {
    if (this.wideTimer) this.wideTimer.remove();
    if (this.shieldGraphic) this.shieldGraphic.destroy();
  }
}
