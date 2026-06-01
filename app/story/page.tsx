'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getAllStageRecords } from '@/lib/storage';
import { WORLD1_STAGES } from '@/lib/gameData';
import { StageRecord } from '@/lib/types';

export default function StoryPage() {
  const [records, setRecords] = useState<Record<number, StageRecord>>({});

  useEffect(() => {
    setRecords(getAllStageRecords());
  }, []);

  const isUnlocked = (stageId: number): boolean => {
    if (stageId === 1) return true;
    const prev = records[stageId - 1];
    return prev?.cleared === true;
  };

  const getStars = (stageId: number): number => {
    return records[stageId]?.stars ?? 0;
  };

  return (
    <main className="min-h-screen cyber-grid p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/"
          className="font-mono text-sm text-gray-400 hover:text-[#4FFFB0] transition-colors"
        >
          ← BACK
        </Link>
        <h1
          className="font-mono font-bold text-2xl tracking-widest"
          style={{ color: '#4FFFB0', textShadow: '0 0 10px #4FFFB0' }}
        >
          WORLD 1
        </h1>
      </div>

      {/* Stage grid */}
      <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
        {WORLD1_STAGES.map((stage) => {
          const unlocked = isUnlocked(stage.id);
          const stars = getStars(stage.id);
          const cleared = records[stage.id]?.cleared;
          const bestScore = records[stage.id]?.bestScore ?? 0;

          return (
            <div
              key={stage.id}
              className="relative"
            >
              {unlocked ? (
                <Link href={`/game?mode=story&stageId=${stage.id}`}>
                  <div
                    className="p-4 font-mono cursor-pointer transition-all hover:scale-105"
                    style={{
                      border: cleared
                        ? '1px solid #4FFFB0'
                        : '1px solid #333',
                      background: cleared
                        ? 'rgba(79, 255, 176, 0.05)'
                        : 'rgba(255, 255, 255, 0.02)',
                      boxShadow: cleared
                        ? '0 0 10px rgba(79, 255, 176, 0.2)'
                        : 'none',
                    }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-2xl font-black text-gray-500">
                        {String(stage.id).padStart(2, '0')}
                      </span>
                      <div className="text-right">
                        {[1, 2, 3].map(i => (
                          <span
                            key={i}
                            style={{ color: i <= stars ? '#FFA502' : '#333' }}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                    <p
                      className="text-sm font-bold truncate"
                      style={{ color: cleared ? '#4FFFB0' : '#888' }}
                    >
                      {stage.name}
                    </p>
                    {bestScore > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        BEST: {bestScore.toLocaleString()}
                      </p>
                    )}
                  </div>
                </Link>
              ) : (
                <div
                  className="p-4 font-mono opacity-40"
                  style={{ border: '1px solid #222' }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-2xl font-black text-gray-700">
                      {String(stage.id).padStart(2, '0')}
                    </span>
                    <span className="text-gray-600 text-lg">🔒</span>
                  </div>
                  <p className="text-sm text-gray-600">LOCKED</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Info */}
      <p className="text-center font-mono text-xs text-gray-600 mt-8">
        Clear each stage to unlock the next
      </p>
    </main>
  );
}
