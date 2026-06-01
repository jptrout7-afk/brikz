'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { GameMode } from '@/lib/types';

// Phaser must be loaded client-side only
const GameCanvas = dynamic(() => import('@/components/GameCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full h-screen bg-[#0A0A1A]">
      <div className="font-mono text-center">
        <p
          className="text-2xl font-bold animate-pulse"
          style={{ color: '#4FFFB0', textShadow: '0 0 15px #4FFFB0' }}
        >
          LOADING...
        </p>
        <p className="text-gray-500 text-sm mt-2">Initializing BRIK&apos;Z engine</p>
      </div>
    </div>
  ),
});

function GamePageInner() {
  const params = useSearchParams();
  const mode = (params.get('mode') ?? 'story') as GameMode;
  const stageId = parseInt(params.get('stageId') ?? '1', 10);

  return (
    <div className="relative w-full h-screen bg-[#0A0A1A] overflow-hidden">
      {/* Back button */}
      <div className="absolute top-2 left-2 z-50">
        <Link
          href={mode === 'story' ? '/story' : '/endless'}
          className="font-mono text-xs text-gray-600 hover:text-[#4FFFB0] transition-colors px-2 py-1 border border-gray-800 hover:border-[#4FFFB0]"
        >
          ✕
        </Link>
      </div>

      {/* Game canvas fills screen */}
      <GameCanvas mode={mode} stageId={stageId} />
    </div>
  );
}

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center w-full h-screen bg-[#0A0A1A]">
          <p className="font-mono text-[#4FFFB0] animate-pulse">LOADING...</p>
        </div>
      }
    >
      <GamePageInner />
    </Suspense>
  );
}
