import Phaser from 'phaser';
import { Paddle } from '../objects/Paddle';
import { Ball } from '../objects/Ball';
import { Brick, BrickDestroyResult } from '../objects/Brick';
import { Item, randomCommonItem, randomRareItem } from '../objects/Item';
import { ItemType, GameMode } from '../../lib/types';
import { StageData } from '../../lib/types';
import {
  GAME_WIDTH, GAME_HEIGHT,
  BRICK_COLS, BRICK_WIDTH, BRICK_HEIGHT, BRICK_GAP, BRICK_OFFSET_X, BRICK_OFFSET_Y,
  BALL_RADIUS, BALL_SPEED_INIT,
  BEAT_INTERVAL,
  getComboMultiplier,
} from '../config';
import { getStageData } from '../../lib/gameData';

interface MainSceneConfig {
  mode: GameMode;
  stageId?: number;
}

export class MainScene extends Phaser.Scene {
  // Game objects
  private paddle!: Paddle;
  private balls: Ball[] = [];
  private bricks!: Phaser.Physics.Arcade.StaticGroup;
  private brickObjects: Brick[] = [];
  private items: Item[] = [];

  // Game state
  private score: number = 0;
  private lives: number = 3;
  private combo: number = 0;
  private level: number = 1;
  private gameMode: GameMode = 'story';
  private stageId: number = 1;
  private stageData: StageData | null = null;
  private gameOver: boolean = false;
  private stageCleared: boolean = false;

  // Rhythm
  private beatInterval: number = BEAT_INTERVAL;
  private lastBeatTime: number = 0;
  private onBeat: boolean = false;
  private beatPulse: Phaser.GameObjects.Rectangle | null = null;

  // Endless mode
  private endlessLevel: number = 1;
  private endlessDropTimer: Phaser.Time.TimerEvent | null = null;

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private pointer!: Phaser.Input.Pointer;

  // UI scene reference
  private comboText: Phaser.GameObjects.Text | null = null;
  private comboTimer: Phaser.Time.TimerEvent | null = null;

  // Border pulse effect
  private borderGraphics!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'MainScene' });
  }

  init(data: MainSceneConfig): void {
    this.gameMode = data.mode ?? 'story';
    this.stageId = data.stageId ?? 1;
    this.score = 0;
    this.lives = 3;
    this.combo = 0;
    this.level = 1;
    this.gameOver = false;
    this.stageCleared = false;
    this.balls = [];
    this.items = [];
    this.brickObjects = [];
    this.endlessLevel = 1;
    this.lastBeatTime = 0;
  }

  create(): void {
    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0A0A1A);

    // Grid lines (subtle)
    this.drawGrid();

    // Border pulse container
    this.borderGraphics = this.add.graphics();

    // Create paddle
    this.paddle = new Paddle(this);

    // Create bricks
    this.bricks = this.physics.add.staticGroup();
    this.setupLevel();

    // Create initial ball
    this.spawnBall(GAME_WIDTH / 2, this.paddle.y - BALL_RADIUS - 12);

    // Input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.pointer = this.input.activePointer;

    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      this.paddle.updatePosition(ptr.x);
    });

    this.input.on('pointerdown', () => {
      if (this.balls.length > 0 && !this.balls[0].isLaunched()) {
        this.balls[0].launch();
      }
    });

    // Spacebar to launch
    this.input.keyboard!.on('keydown-SPACE', () => {
      if (this.balls.length > 0 && !this.balls[0].isLaunched()) {
        this.balls[0].launch();
      }
    });

    // Setup collisions
    this.setupCollisions();

    // BUG-002: Handle ball falling out of bottom via worldbounds event
    // Left/right/top are handled by setCollideWorldBounds(true),
    // but we disable the bottom bound so the ball can fall through and be caught here.
    this.physics.world.setBoundsCollision(true, true, true, false);
    this.physics.world.on(
      'worldbounds',
      (body: Phaser.Physics.Arcade.Body, _up: boolean, _down: boolean, _left: boolean, _right: boolean) => {
        // worldbounds fires for left/right/top hits (bottom is disabled above)
        // No additional handling needed here; Phaser already reflects on those sides.
      }
    );

    // UIScene overlay
    this.scene.launch('UIScene', {
      score: this.score,
      lives: this.lives,
      combo: this.combo,
      mode: this.gameMode,
      stageId: this.stageId,
    });

    // Start rhythm system
    this.lastBeatTime = this.time.now;
  }

  private drawGrid(): void {
    const g = this.add.graphics();
    g.lineStyle(1, 0x1A1A3A, 0.4);

    for (let x = 0; x <= GAME_WIDTH; x += 40) {
      g.lineBetween(x, 0, x, GAME_HEIGHT);
    }
    for (let y = 0; y <= GAME_HEIGHT; y += 40) {
      g.lineBetween(0, y, GAME_WIDTH, y);
    }
  }

  private setupLevel(): void {
    // BUG-010: Destroy ALL bricks (including inactive ones) to prevent leaks
    this.brickObjects.forEach(b => b.destroy());
    this.bricks.clear(true, true);
    this.brickObjects = [];

    if (this.gameMode === 'story') {
      this.stageData = getStageData(this.stageId) ?? null;
      if (this.stageData) {
        this.stageData.bricks.forEach(bConfig => {
          this.spawnBrick(bConfig.col, bConfig.row, bConfig.type);
        });
      }
    } else {
      // Endless mode: generate random level
      this.generateEndlessLevel();
    }
  }

  private spawnBrick(col: number, row: number, type: Brick['brickType']): Brick {
    const x = BRICK_OFFSET_X + col * (BRICK_WIDTH + BRICK_GAP) + BRICK_WIDTH / 2;
    const y = BRICK_OFFSET_Y + row * (BRICK_HEIGHT + BRICK_GAP) + BRICK_HEIGHT / 2;

    const brick = new Brick(this, x, y, type, col, row);
    this.bricks.add(brick);
    this.brickObjects.push(brick);
    return brick;
  }

  private generateEndlessLevel(): void {
    const rows = Math.min(5 + this.endlessLevel, 10);
    const types: Brick['brickType'][] = ['normal', 'reinforced', 'iron', 'explosive', 'golden'];
    const weights = [50, 25, 15, 8, 2];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < BRICK_COLS; col++) {
        if (Math.random() < 0.8) {
          const type = this.weightedRandom(types, weights);
          this.spawnBrick(col, row, type);
        }
      }
    }
  }

  private weightedRandom<T>(items: T[], weights: number[]): T {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  private setupCollisions(): void {
    // BUG-010: Colliders are registered per-ball in spawnBall() to avoid
    // stale array references. This method is kept for future group-based approach.
  }

  private handleBallBrickCollision(ball: Ball, brick: Brick): void {
    if (!brick.isAlive) return;

    const result = brick.hit(ball.isFireBall);
    if (result) {
      this.onBrickDestroyed(result, ball.isFireBall);
    }
  }

  private onBrickDestroyed(result: BrickDestroyResult, wasPiercing: boolean): void {
    this.combo++;
    const multiplier = getComboMultiplier(this.combo);

    // Rhythm bonus
    const isOnBeat = this.checkBeat();
    let pts = result.score * multiplier;
    if (isOnBeat) {
      pts = Math.floor(pts * 1.5);
      this.showFloatingText(this.getBrickX(result.col), this.getBrickY(result.row), 'PERFECT!', '#FFD700');
    }

    this.score += pts;
    this.showFloatingText(this.getBrickX(result.col), this.getBrickY(result.row), `+${pts}`, '#4FFFB0');

    // Chain explosion
    if (result.explode) {
      this.triggerExplosion(result.col, result.row);
    }

    // Item drop
    if (result.dropRareItem) {
      const itemType = randomRareItem();
      this.spawnItem(this.getBrickX(result.col), this.getBrickY(result.row), itemType);
    } else if (result.dropItem) {
      const itemType = randomCommonItem();
      this.spawnItem(this.getBrickX(result.col), this.getBrickY(result.row), itemType);
    }

    // Emit to UI
    this.emitScoreUpdate();

    // Show combo
    if (this.combo >= 2) {
      this.showComboText();
    }

    // Check clear
    this.checkStageClear();
  }

  private getBrickX(col: number): number {
    return BRICK_OFFSET_X + col * (BRICK_WIDTH + BRICK_GAP) + BRICK_WIDTH / 2;
  }

  private getBrickY(row: number): number {
    return BRICK_OFFSET_Y + row * (BRICK_HEIGHT + BRICK_GAP) + BRICK_HEIGHT / 2;
  }

  private triggerExplosion(col: number, row: number): void {
    // Radial blast — affects 2-cell radius
    const affected = this.brickObjects.filter(b => {
      if (!b.isAlive) return false;
      const dc = Math.abs(b.gridCol - col);
      const dr = Math.abs(b.gridRow - row);
      return dc <= 2 && dr <= 2 && !(dc === 0 && dr === 0);
    });

    // Visual flash at explosion point
    const ex = this.getBrickX(col);
    const ey = this.getBrickY(row);
    const flash = this.add.circle(ex, ey, 60, 0xFF4757, 0.8);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scaleX: 2,
      scaleY: 2,
      duration: 300,
      onComplete: () => flash.destroy(),
    });

    // Destroy affected bricks with delay
    affected.forEach((brick, i) => {
      this.time.delayedCall(i * 50, () => {
        if (!brick.isAlive) return;
        const res = brick.destroyImmediate();
        if (res) {
          this.score += res.score;
          if (res.explode) {
            this.triggerExplosion(res.col, res.row);
          }
          if (res.dropItem) {
            this.spawnItem(this.getBrickX(res.col), this.getBrickY(res.row), randomCommonItem());
          }
          if (res.dropRareItem) {
            this.spawnItem(this.getBrickX(res.col), this.getBrickY(res.row), randomRareItem());
          }
        }
      });
    });

    this.time.delayedCall(affected.length * 50 + 100, () => {
      this.emitScoreUpdate();
      this.checkStageClear();
    });
  }

  private spawnBall(x: number, y: number, autoLaunch: boolean = false): Ball {
    const ball = new Ball(this, x, y);
    this.balls.push(ball);

    // Add to existing collision
    this.physics.add.collider(ball, this.bricks, (ballObj, brickObj) => {
      const b = ballObj as Ball;
      const brick = brickObj as Brick;
      this.handleBallBrickCollision(b, brick);
    });

    this.physics.add.collider(ball, this.paddle, (ballObj) => {
      const b = ballObj as Ball;
      if (b.isLaunched()) {
        b.reflectFromPaddle(this.paddle);
        this.combo = 0; // reset combo on paddle hit
      }
    });

    if (autoLaunch) {
      this.time.delayedCall(100, () => ball.launch());
    }

    return ball;
  }

  private spawnItem(x: number, y: number, type: ItemType): void {
    const item = new Item(this, x, y, type);
    this.items.push(item);

    // Overlap with paddle
    this.physics.add.overlap(item, this.paddle, () => {
      this.collectItem(item);
    });
  }

  private collectItem(item: Item): void {
    if (!item.active) return;

    const type = item.itemType;
    item.collect();
    this.items = this.items.filter(i => i !== item);

    switch (type) {
      case 'WIDE_PAD':
        this.paddle.activateWide(15000);
        this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'WIDE PAD!', '#4FFFB0');
        break;
      case 'MULTI_BALL':
        this.spawnExtraBalls();
        this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'MULTI BALL!', '#FF6B6B');
        break;
      case 'FIRE_BALL':
        this.balls.forEach(b => b.activateFireBall(10000));
        this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'FIRE BALL!', '#FF4757');
        break;
      case 'SLOW_TIME':
        this.balls.forEach(b => b.activateSlow(8000));
        this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'SLOW TIME!', '#6C63FF');
        break;
      case 'SHIELD':
        this.paddle.activateShield();
        this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'SHIELD!', '#FFA502');
        break;
    }

    this.emitScoreUpdate();
  }

  private spawnExtraBalls(): void {
    const activeBall = this.balls.find(b => b.active && b.isLaunched());
    if (!activeBall) return;

    for (let i = 0; i < 2; i++) {
      const newBall = this.spawnBall(activeBall.x, activeBall.y, true);
      const body = newBall.body as Phaser.Physics.Arcade.Body;
      const angle = (i === 0 ? -30 : 30) + (Math.random() * 20 - 10);
      const speed = BALL_SPEED_INIT;
      body.setVelocity(
        Math.sin(Phaser.Math.DegToRad(angle)) * speed,
        -Math.cos(Phaser.Math.DegToRad(angle)) * speed
      );
    }
  }

  private checkBeat(): boolean {
    const now = this.time.now;
    const timeSinceBeat = (now - this.lastBeatTime) % this.beatInterval;
    return timeSinceBeat < 100 || timeSinceBeat > this.beatInterval - 100;
  }

  private showFloatingText(x: number, y: number, text: string, color: string): void {
    const t = this.add.text(x, y, text, {
      fontSize: '16px',
      color,
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: t,
      y: y - 60,
      alpha: 0,
      duration: 900,
      ease: 'Power2',
      onComplete: () => t.destroy(),
    });
  }

  private showComboText(): void {
    if (this.comboText) {
      this.comboText.destroy();
      this.comboText = null;
    }
    if (this.comboTimer) {
      this.comboTimer.remove();
    }

    const mult = getComboMultiplier(this.combo);
    const x = GAME_WIDTH / 2;
    const y = GAME_HEIGHT - 160;

    this.comboText = this.add.text(x, y, `COMBO x${this.combo} (${mult}x)`, {
      fontSize: '18px',
      color: '#FFD700',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(10);

    this.comboTimer = this.time.delayedCall(1500, () => {
      if (this.comboText) {
        this.tweens.add({
          targets: this.comboText,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            this.comboText?.destroy();
            this.comboText = null;
          }
        });
      }
    });
  }

  private emitScoreUpdate(): void {
    this.events.emit('scoreUpdate', {
      score: this.score,
      combo: this.combo,
      lives: this.lives,
    });

    // Also update UIScene via registry
    this.registry.set('score', this.score);
    this.registry.set('combo', this.combo);
    this.registry.set('lives', this.lives);
  }

  private checkStageClear(): void {
    if (this.stageCleared || this.gameOver) return;

    const aliveBricks = this.brickObjects.filter(b => b.isAlive);

    if (this.gameMode === 'story' && aliveBricks.length === 0) {
      this.stageCleared = true;
      this.onStageCleared();
    } else if (this.gameMode === 'endless' && aliveBricks.length === 0) {
      this.endlessLevel++;
      this.time.delayedCall(500, () => {
        this.setupLevel();
      });
    }
  }

  private onStageCleared(): void {
    // Stop all balls
    this.balls.forEach(b => {
      const body = b.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
    });

    // Show clear message
    const panel = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 300, 150, 0x000000, 0.8).setDepth(20);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, 'STAGE CLEAR!', {
      fontSize: '28px',
      color: '#4FFFB0',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(21);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 10, `Score: ${this.score}`, {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(21);

    this.time.delayedCall(2000, () => {
      this.scene.stop('UIScene');
      // BUG-007: Removed scene.start('MainScene') which was resetting state
      // before the CustomEvent could be dispatched to React.
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('brikz:gameOver', {
          detail: {
            score: this.score,
            mode: this.gameMode,
            stageId: this.stageId,
            cleared: true,
          }
        }));
      }
    });
  }

  private onGameOver(): void {
    if (this.gameOver) return;
    this.gameOver = true;

    // Emit to React
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('brikz:gameOver', {
        detail: {
          score: this.score,
          mode: this.gameMode,
          stageId: this.stageId,
          cleared: false,
        }
      }));
    }
  }

  update(time: number): void {
    if (this.gameOver || this.stageCleared) return;

    // Rhythm beat
    this.updateBeat(time);

    // Update balls
    this.updateBalls();

    // Update items
    this.updateItems();

    // Keyboard paddle control
    if (this.cursors.left.isDown) {
      this.paddle.updatePosition(this.paddle.x - 6);
    } else if (this.cursors.right.isDown) {
      this.paddle.updatePosition(this.paddle.x + 6);
    }

    // Keep unlaunched ball on paddle
    this.balls.forEach(ball => {
      if (!ball.isLaunched()) {
        ball.followPaddle(this.paddle);
      }
      ball.ensureMoving();
    });
  }

  private updateBeat(time: number): void {
    if (time - this.lastBeatTime >= this.beatInterval) {
      this.lastBeatTime = time;
      this.pulseBorder();
    }
  }

  private pulseBorder(): void {
    this.borderGraphics.clear();
    this.borderGraphics.lineStyle(4, 0x4FFFB0, 0.8);
    this.borderGraphics.strokeRect(2, 2, GAME_WIDTH - 4, GAME_HEIGHT - 4);

    this.tweens.add({
      targets: this.borderGraphics,
      alpha: 0,
      duration: 300,
      onComplete: () => {
        this.borderGraphics.setAlpha(1);
        this.borderGraphics.clear();
      }
    });
  }

  private updateBalls(): void {
    const ballsToRemove: Ball[] = [];

    this.balls.forEach(ball => {
      if (!ball.active) {
        ballsToRemove.push(ball);
        return;
      }

      // BUG-002: Check if ball fell out of bottom (bottom bound is disabled in world)
      if (ball.y > GAME_HEIGHT + 20 && ball.isLaunched()) {
        ballsToRemove.push(ball);
      }
    });

    ballsToRemove.forEach(ball => {
      ball.cleanup();
      ball.destroy();
      this.balls = this.balls.filter(b => b !== ball);
    });

    // BUG-006: Shield and life-loss logic only triggers when ALL balls are gone
    if (this.balls.length === 0 && !this.gameOver) {
      if (this.paddle.hasShield) {
        // Shield saves the player by spawning a new ball
        this.paddle.consumeShield();
        const newBall = this.spawnBall(this.paddle.x, this.paddle.y - BALL_RADIUS - 12);
        this.time.delayedCall(100, () => newBall.launch());
      } else {
        this.lives--;
        this.combo = 0;

        if (this.lives <= 0) {
          this.lives = 0;
          this.emitScoreUpdate();
          this.time.delayedCall(500, () => this.onGameOver());
        } else {
          this.emitScoreUpdate();
          // Spawn new ball on paddle
          this.spawnBall(this.paddle.x, this.paddle.y - BALL_RADIUS - 12);
          // Reset paddle items
          this.paddle.deactivateWide();
        }
      }
    }
  }

  private updateItems(): void {
    const toRemove: Item[] = [];

    this.items.forEach(item => {
      item.update();
      if (item.isOutOfBounds(GAME_HEIGHT)) {
        toRemove.push(item);
      }
    });

    toRemove.forEach(item => {
      item.destroyWithLabel();
      this.items = this.items.filter(i => i !== item);
    });
  }

  shutdown(): void {
    this.balls.forEach(b => b.cleanup());
    this.paddle.cleanup();
    if (this.endlessDropTimer) this.endlessDropTimer.remove();
    if (this.comboTimer) this.comboTimer.remove();
    if (this.comboText) this.comboText.destroy();
  }
}
