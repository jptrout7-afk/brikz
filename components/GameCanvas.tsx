'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { GameMode } from '@/lib/types';
import { saveStageRecord, saveEndlessBest } from '@/lib/storage';
import { getStageData } from '@/lib/gameData';

interface GameCanvasProps {
  mode: GameMode;
  stageId?: number;
}

interface GameOverDetail {
  score: number;
  mode: GameMode;
  stageId?: number;
  cleared: boolean;
}

export default function GameCanvas({ mode, stageId = 1 }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<import('phaser').Game | null>(null);
  const router = useRouter();

  const handleGameOver = useCallback((e: CustomEvent<GameOverDetail>) => {
    const { score, mode: gMode, stageId: sid, cleared } = e.detail;

    if (gMode === 'story' && sid) {
      const stageData = getStageData(sid);
      let stars = 0;
      if (cleared && stageData) {
        const [s1, s2, s3] = stageData.starThresholds;
        if (score >= s3) stars = 3;
        else if (score >= s2) stars = 2;
        else if (score >= s1) stars = 1;
      }

      saveStageRecord({
        stageId: sid,
        cleared,
        stars,
        bestScore: score,
      });

      router.push(`/result?score=${score}&mode=story&stageId=${sid}&cleared=${cleared}&stars=${stars}`);
    } else if (gMode === 'endless') {
      saveEndlessBest(score);
      router.push(`/result?score=${score}&mode=endless&cleared=false`);
    }
  }, [router]);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    let game: import('phaser').Game | null = null;

    const initPhaser = async () => {
      const Phaser = (await import('phaser')).default;
      const { BootScene } = await import('@/game/scenes/BootScene');
      const { MainScene } = await import('@/game/scenes/MainScene');
      const { UIScene } = await import('@/game/scenes/UIScene');
      const { GAME_CONFIG, GAME_WIDTH, GAME_HEIGHT } = await import('@/game/config');

      if (!containerRef.current) return;

      const config: import('phaser').Types.Core.GameConfig = {
        ...GAME_CONFIG,
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
        parent: containerRef.current,
        scene: [BootScene, MainScene, UIScene],
        // BUG-001: Use preBoot callback to set registry values before BootScene.create() runs
        callbacks: {
          preBoot: (g: import('phaser').Game) => {
            g.registry.set('mode', mode);
            g.registry.set('stageId', stageId);
          },
        },
      };

      game = new Phaser.Game(config);
      // registry.set calls moved to preBoot above to fix timing issue
      gameRef.current = game;
    };

    initPhaser();

    // Listen for game over events
    window.addEventListener('brikz:gameOver', handleGameOver as EventListener);

    return () => {
      window.removeEventListener('brikz:gameOver', handleGameOver as EventListener);
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [mode, stageId, handleGameOver]);

  return (
    <div className="flex items-center justify-center w-full h-full bg-[#0A0A1A]">
      <div
        ref={containerRef}
        className="relative"
        style={{
          width: '480px',
          height: '854px',
          maxWidth: '100vw',
          maxHeight: '100vh',
        }}
      />
    </div>
  );
}
