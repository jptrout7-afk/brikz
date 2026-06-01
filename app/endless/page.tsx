'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getEndlessBest } from '@/lib/storage';

export default function EndlessPage() {
  const [best, setBest] = useState(0);

  useEffect(() => {
    setBest(getEndlessBest());
  }, []);

  return (
    <main className="min-h-screen cyber-grid flex flex-col items-center justify-center p-6">
      <div className="max-w-sm w-full font-mono text-center">
        {/* Header */}
        <Link
          href="/"
          className="block text-sm text-gray-400 hover:text-[#6C63FF] transition-colors mb-8"
        >
          ← BACK
        </Link>

        <h1
          className="font-black text-4xl tracking-widest mb-2"
          style={{ color: '#6C63FF', textShadow: '0 0 20px #6C63FF' }}
        >
          ENDLESS
        </h1>
        <p className="text-gray-400 text-sm tracking-widest mb-10">
          HOW FAR CAN YOU GO?
        </p>

        {/* Best score */}
        <div
          className="mb-10 p-6"
          style={{
            border: '1px solid #6C63FF',
            boxShadow: '0 0 15px rgba(108, 99, 255, 0.3)',
          }}
        >
          <p className="text-xs text-gray-500 mb-2 tracking-widest">BEST SCORE</p>
          <p
            className="text-5xl font-black"
            style={{ color: '#FFA502', textShadow: '0 0 15px #FFA502' }}
          >
            {best > 0 ? best.toLocaleString() : '---'}
          </p>
        </div>

        {/* Rules */}
        <div className="text-left mb-10 space-y-2 text-xs text-gray-400">
          <p>▷ Clear all bricks to advance to the next level</p>
          <p>▷ Clear rows to gain speed bonuses</p>
          <p>▷ Combo multipliers increase your score</p>
          <p>▷ Game ends when you lose all lives</p>
          <p style={{ color: '#FF4757' }}>▷ Explosive bricks chain — use them!</p>
        </div>

        {/* Start button */}
        <Link
          href="/game?mode=endless"
          className="btn-neon btn-neon-purple block w-full text-center text-lg py-4"
        >
          START ENDLESS
        </Link>
      </div>
    </main>
  );
}
