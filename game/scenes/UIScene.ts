import Phaser from 'phaser';
import { GameMode } from '../../lib/types';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

interface UISceneConfig {
  score: number;
  lives: number;
  combo: number;
  mode: GameMode;
  stageId: number;
}

export class UIScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private livesIcons: Phaser.GameObjects.Text[] = [];
  private modeText!: Phaser.GameObjects.Text;
  private comboBar!: Phaser.GameObjects.Rectangle;
  private comboBarBg!: Phaser.GameObjects.Rectangle;

  private score: number = 0;
  private lives: number = 3;
  private combo: number = 0;
  private gameMode: GameMode = 'story';
  private stageId: number = 1;

  constructor() {
    super({ key: 'UIScene' });
  }

  init(data: UISceneConfig): void {
    this.score = data.score ?? 0;
    this.lives = data.lives ?? 3;
    this.combo = data.combo ?? 0;
    this.gameMode = data.mode ?? 'story';
    this.stageId = data.stageId ?? 1;
  }

  create(): void {
    // Semi-transparent top bar
    this.add.rectangle(GAME_WIDTH / 2, 22, GAME_WIDTH, 44, 0x000000, 0.7);

    // Score
    this.add.text(10, 8, 'SCORE', {
      fontSize: '9px',
      color: '#4FFFB0',
      fontFamily: 'monospace',
    });

    this.scoreText = this.add.text(10, 18, '0', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    });

    // Mode / Stage info
    const modeLabel = this.gameMode === 'story'
      ? `WORLD 1 - STAGE ${this.stageId}`
      : 'ENDLESS MODE';

    this.modeText = this.add.text(GAME_WIDTH / 2, 22, modeLabel, {
      fontSize: '10px',
      color: '#6C63FF',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Lives
    this.add.text(GAME_WIDTH - 10, 8, 'LIVES', {
      fontSize: '9px',
      color: '#FF6B6B',
      fontFamily: 'monospace',
    }).setOrigin(1, 0);

    this.updateLivesDisplay();

    // Combo indicator bar at bottom
    const barY = GAME_HEIGHT - 12;
    const barW = GAME_WIDTH - 20;

    this.comboBarBg = this.add.rectangle(GAME_WIDTH / 2, barY, barW, 6, 0x333333, 0.5);
    this.comboBar = this.add.rectangle(10, barY, 0, 6, 0x4FFFB0, 0.9).setOrigin(0, 0.5);

    // Listen to registry changes from MainScene
    this.registry.events.on('changedata', this.onRegistryChange, this);
  }

  private onRegistryChange(parent: unknown, key: string, value: unknown): void {
    if (key === 'score') {
      this.score = value as number;
      this.updateScore();
    } else if (key === 'lives') {
      this.lives = value as number;
      this.updateLivesDisplay();
    } else if (key === 'combo') {
      this.combo = value as number;
      this.updateComboBar();
    }
  }

  private updateScore(): void {
    this.scoreText.setText(this.score.toLocaleString());

    // Flash effect
    this.tweens.add({
      targets: this.scoreText,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 80,
      yoyo: true,
    });
  }

  private updateLivesDisplay(): void {
    // Clear existing icons
    this.livesIcons.forEach(icon => icon.destroy());
    this.livesIcons = [];

    const startX = GAME_WIDTH - 10;
    for (let i = 0; i < 3; i++) {
      const color = i < this.lives ? '#FF6B6B' : '#333333';
      const icon = this.add.text(startX - i * 18, 20, '♥', {
        fontSize: '14px',
        color,
        fontFamily: 'monospace',
      }).setOrigin(1, 0.5);
      this.livesIcons.push(icon);
    }
  }

  private updateComboBar(): void {
    const maxCombo = 10;
    const ratio = Math.min(this.combo / maxCombo, 1);
    const barW = (GAME_WIDTH - 20) * ratio;

    this.tweens.add({
      targets: this.comboBar,
      width: barW,
      duration: 100,
    });

    // Color based on multiplier
    if (this.combo >= 4) {
      this.comboBar.setFillStyle(0xFF4757);
    } else if (this.combo >= 3) {
      this.comboBar.setFillStyle(0xFFA502);
    } else if (this.combo >= 2) {
      this.comboBar.setFillStyle(0xFF6B6B);
    } else {
      this.comboBar.setFillStyle(0x4FFFB0);
    }
  }

  shutdown(): void {
    this.registry.events.off('changedata', this.onRegistryChange, this);
    this.livesIcons.forEach(icon => icon.destroy());
  }
}
