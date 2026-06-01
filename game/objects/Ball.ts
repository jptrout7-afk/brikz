import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, BALL_RADIUS, BALL_SPEED_INIT, BALL_SPEED_MAX } from '../config';
import { Paddle } from './Paddle';

export class Ball extends Phaser.Physics.Arcade.Image {
  public isFireBall: boolean = false;
  private fireTimer: Phaser.Time.TimerEvent | null = null;
  private slowTimer: Phaser.Time.TimerEvent | null = null;
  private isSlowed: boolean = false;
  private baseSpeed: number = BALL_SPEED_INIT;
  private launched: boolean = false;
  private trailParticles: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'ball');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = false;
    body.setCircle(BALL_RADIUS);
    body.setBounce(1, 1);
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(BALL_SPEED_MAX, BALL_SPEED_MAX);

    // Enable world bounds event; bottom bound will be handled separately
    body.onWorldBounds = true;
  }

  launch(angle?: number): void {
    if (this.launched) return;
    this.launched = true;

    const rad = angle !== undefined ? Phaser.Math.DegToRad(angle) : Phaser.Math.DegToRad(-60 + Math.random() * 30);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(
      Math.sin(rad) * this.baseSpeed,
      -Math.cos(rad) * this.baseSpeed
    );
  }

  isLaunched(): boolean {
    return this.launched;
  }

  reflectFromPaddle(paddle: Paddle): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const paddleWidth = paddle.getPaddleWidth();
    const diff = (this.x - paddle.x) / (paddleWidth / 2); // -1 to 1
    const angle = diff * 70; // max 70 degrees from center
    const clampedAngle = Phaser.Math.Clamp(angle, -70, 70);
    const speed = this.getCurrentSpeed();

    body.setVelocity(
      Math.sin(Phaser.Math.DegToRad(clampedAngle)) * speed,
      -Math.abs(Math.cos(Phaser.Math.DegToRad(clampedAngle)) * speed)
    );
  }

  getCurrentSpeed(): number {
    const body = this.body as Phaser.Physics.Arcade.Body;
    return Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2) || this.baseSpeed;
  }

  activateFireBall(duration: number): void {
    if (this.fireTimer) this.fireTimer.remove();
    this.isFireBall = true;
    this.setTexture('ball_fire');

    this.fireTimer = this.scene.time.delayedCall(duration, () => {
      this.isFireBall = false;
      this.setTexture('ball');
      this.fireTimer = null;
    });
  }

  activateSlow(duration: number): void {
    if (this.slowTimer) this.slowTimer.remove();
    this.isSlowed = true;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const vx = body.velocity.x * 0.5;
    const vy = body.velocity.y * 0.5;
    body.setVelocity(vx, vy);
    this.baseSpeed = BALL_SPEED_INIT * 0.5;

    this.slowTimer = this.scene.time.delayedCall(duration, () => {
      this.deactivateSlow();
    });
  }

  deactivateSlow(): void {
    if (!this.isSlowed) return;
    this.isSlowed = false;
    this.baseSpeed = BALL_SPEED_INIT;

    const body = this.body as Phaser.Physics.Arcade.Body;
    // BUG-005: Unconditionally restore speed when SLOW_TIME expires
    const angle = Math.atan2(body.velocity.y, body.velocity.x);
    body.setVelocity(Math.cos(angle) * BALL_SPEED_INIT, Math.sin(angle) * BALL_SPEED_INIT);
    this.slowTimer = null;
  }

  followPaddle(paddle: Paddle): void {
    if (!this.launched) {
      this.x = paddle.x;
      this.y = paddle.y - BALL_RADIUS - 10;
    }
  }

  ensureMoving(): void {
    if (!this.launched) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const speed = this.getCurrentSpeed();
    const targetSpeed = this.isSlowed ? BALL_SPEED_INIT * 0.5 : BALL_SPEED_INIT;

    if (speed < 50) {
      // Ball got stuck, re-launch
      body.setVelocity(
        (Math.random() > 0.5 ? 1 : -1) * targetSpeed * 0.7,
        -targetSpeed * 0.7
      );
    }
  }

  cleanup(): void {
    if (this.fireTimer) this.fireTimer.remove();
    if (this.slowTimer) this.slowTimer.remove();
    if (this.trailParticles) this.trailParticles.destroy();
  }
}
