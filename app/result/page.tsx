'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getStageData } from '@/lib/gameData';
import { getStageRecord, getEndlessBest } from '@/lib/storage';

function ResultPageInner() {
  const params = useSearchParams();
  const score = parseInt(params.get('score') ?? '0', 10);
  const mode = params.get('mode') ?? 'story';
  const stageId = parseInt(params.get('stageId') ?? '1', 10);
  const cleared = params.get('cleared') === 'true';
  const stars = parseInt(params.get('stars') ?? '0', 10);

  const [animScore, setAnimScore] = useState(0);
  // BUG-008: Actual new record tracking
  const [isNewRecord, setIsNewRecord] = useState(false);
  // BUG-009: Verified cleared state from localStorage
  const [verifiedCleared, setVerifiedCleared] = useState(false);

  const stageData = mode === 'story' ? getStageData(stageId) : null;

  // Animate score counter
  useEffect(() => {
    if (score === 0) return;
    const step = Math.ceil(score / 40);
    const interval = setInterval(() => {
      setAnimScore(prev => {
        const next = Math.min(prev + step, score);
        if (next >= score) clearInterval(interval);
        return next;
      });
    }, 30);
    return () => clearInterval(interval);
  }, [score]);

  // BUG-008 + BUG-009: Verify cleared state and check new record from localStorage
  useEffect(() => {
    if (mode === 'story') {
      const record = getStageRecord(stageId);
      // BUG-009: Cross-validate cleared flag with actual stored record
      setVerifiedCleared(record?.cleared === true);
      // BUG-008: New record if no previous record or score exceeds previous best
      if (!record || score > record.bestScore) {
        setIsNewRecord(true);
      }
    } else {
      // Endless mode: no "cleared" state
      setVerifiedCleared(false);
      const prevBest = getEndlessBest();
      if (score > prevBest) {
        setIsNewRecord(true);
      }
    }
  }, [mode, stageId, score]);

  const nextStageId = stageId + 1;
  const hasNextStage = nextStageId <= 10;

  return (
    <main className="min-h-screen cyber-grid flex flex-col items-center justify-center p-6">
      <div className="max-w-sm w-full font-mono text-center">
        {/* Result header */}
        {verifiedCleared ? (
          <div className="mb-6">
            <h1
              className="text-4xl font-black tracking-widest mb-2"
              style={{ color: '#4FFFB0', textShadow: '0 0 20px #4FFFB0' }}
            >
              CLEAR!
            </h1>
            {isNewRecord && (
              <span
                className="text-sm font-bold tracking-widest"
                style={{ color: '#FFA502', textShadow: '0 0 10px #FFA502' }}
              >
                NEW RECORD!
              </span>
            )}
            {mode === 'story' && stageData && (
              <p className="text-gray-400 text-sm">
                WORLD 1 - STAGE {stageId}: {stageData.name}
              </p>
            )}
          </div>
        ) : (
          <div className="mb-6">
            <h1
              className="text-4xl font-black tracking-widest mb-2"
              style={{ color: '#FF6B6B', textShadow: '0 0 20px #FF6B6B' }}
            >
              {mode === 'endless' ? 'GAME OVER' : 'FAILED'}
            </h1>
            {isNewRecord && (
              <span
                className="text-sm font-bold tracking-widest"
                style={{ color: '#FFA502', textShadow: '0 0 10px #FFA502' }}
              >
                NEW RECORD!
              </span>
            )}
            <p className="text-gray-500 text-sm">
              {mode === 'endless' ? 'Endless mode ended' : `Stage ${stageId} not cleared`}
            </p>
          </div>
        )}

        {/* Score display */}
        <div
          className="mb-6 p-6"
          style={{
            border: verifiedCleared ? '1px solid #4FFFB0' : '1px solid #FF6B6B',
            boxShadow: verifiedCleared
              ? '0 0 20px rgba(79, 255, 176, 0.2)'
              : '0 0 20px rgba(255, 107, 107, 0.2)',
          }}
        >
          <p className="text-xs text-gray-500 mb-2 tracking-widest">SCORE</p>
          <p
            className="text-5xl font-black"
            style={{
              color: verifiedCleared ? '#4FFFB0' : '#FF6B6B',
              textShadow: `0 0 15px ${verifiedCleared ? '#4FFFB0' : '#FF6B6B'}`,
            }}
          >
            {animScore.toLocaleString()}
          </p>

          {/* Stars (story mode only) */}
          {mode === 'story' && verifiedCleared && (
            <div className="mt-4 text-3xl">
              {[1, 2, 3].map(i => (
                <span
                  key={i}
                  style={{
                    color: i <= stars ? '#FFA502' : '#333',
                    textShadow: i <= stars ? '0 0 10px #FFA502' : 'none',
                    marginRight: '4px',
                    transition: `opacity 0.3s ${i * 0.2}s`,
                  }}
                >
                  ★
                </span>
              ))}
            </div>
          )}

          {/* Star thresholds info */}
          {mode === 'story' && stageData && (
            <div className="mt-3 text-xs text-gray-600 space-y-1">
              {stageData.starThresholds.map((threshold, i) => (
                <div key={i} className="flex justify-between">
                  <span>{'★'.repeat(i + 1)}</span>
                  <span>{threshold.toLocaleString()} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-3">
          {/* Retry */}
          <Link
            href={mode === 'story' ? `/game?mode=story&stageId=${stageId}` : '/game?mode=endless'}
            className="btn-neon block w-full text-center"
          >
            RETRY
          </Link>

          {/* Next stage (story cleared) — BUG-009: uses verifiedCleared */}
          {mode === 'story' && verifiedCleared && hasNextStage && (
            <Link
              href={`/game?mode=story&stageId=${nextStageId}`}
              className="btn-neon btn-neon-purple block w-full text-center"
            >
              NEXT STAGE →
            </Link>
          )}

          {/* Back to menu */}
          <Link
            href={mode === 'story' ? '/story' : '/endless'}
            className="btn-neon btn-neon-red block w-full text-center"
          >
            STAGE SELECT
          </Link>

          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors py-2"
          >
            MAIN MENU
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ResultPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-[#0A0A1A]">
          <p className="font-mono text-[#4FFFB0] animate-pulse">LOADING...</p>
        </div>
      }
    >
      <ResultPageInner />
    </Suspense>
  );
}
