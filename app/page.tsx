'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getTotalStars, getEndlessBest } from '@/lib/storage';

export default function MainMenu() {
  const [totalStars, setTotalStars] = useState(0);
  const [endlessBest, setEndlessBest] = useState(0);
  const [tick, setTick] = useState(true);

  useEffect(() => {
    setTotalStars(getTotalStars());
    setEndlessBest(getEndlessBest());

    // Beat pulse
    const interval = setInterval(() => setTick(t => !t), 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center cyber-grid relative overflow-hidden">
      {/* Floating particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            className="absolute rounded-full opacity-20"
            style={{
              width: `${4 + (i % 4) * 3}px`,
              height: `${4 + (i % 4) * 3}px`,
              backgroundColor: ['#4FFFB0', '#FF6B6B', '#6C63FF', '#FFA502'][i % 4],
              left: `${(i * 8.3) % 100}%`,
              top: `${(i * 13.7) % 100}%`,
              animation: `float-${i % 3} ${3 + i}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>

      {/* Logo */}
      <div className="text-center mb-12 relative z-10">
        <div
          className="font-mono font-black tracking-widest leading-none select-none"
          style={{
            fontSize: 'clamp(56px, 12vw, 96px)',
            color: '#4FFFB0',
            textShadow: `
              0 0 20px #4FFFB0,
              0 0 40px #4FFFB0,
              0 0 80px rgba(79, 255, 176, 0.5)
            `,
          }}
        >
          BRIK&apos;Z
        </div>
        <p
          className="font-mono text-sm tracking-[0.4em] mt-2"
          style={{
            color: '#6C63FF',
            textShadow: '0 0 10px #6C63FF',
          }}
        >
          NEON BREAKOUT
        </p>

        {/* Beat indicator */}
        <div
          className="mx-auto mt-4 rounded-full transition-all duration-100"
          style={{
            width: tick ? '6px' : '4px',
            height: tick ? '6px' : '4px',
            backgroundColor: '#4FFFB0',
            boxShadow: tick ? '0 0 10px #4FFFB0' : 'none',
          }}
        />
      </div>

      {/* Stats */}
      <div className="flex gap-8 mb-10 font-mono text-center relative z-10">
        <div className="neon-border-green p-3 px-5">
          <p className="text-xs text-gray-400 mb-1">TOTAL STARS</p>
          <p className="text-2xl" style={{ color: '#FFA502', textShadow: '0 0 10px #FFA502' }}>
            {totalStars} ★
          </p>
        </div>
        <div className="neon-border-purple p-3 px-5">
          <p className="text-xs text-gray-400 mb-1">ENDLESS BEST</p>
          <p className="text-2xl" style={{ color: '#6C63FF', textShadow: '0 0 10px #6C63FF' }}>
            {endlessBest.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-4 items-center relative z-10 w-full max-w-xs">
        <Link href="/story" className="btn-neon w-full text-center">
          STORY MODE
        </Link>
        <Link href="/endless" className="btn-neon btn-neon-purple w-full text-center">
          ENDLESS MODE
        </Link>
        <Link
          href="/game?mode=story&stageId=1"
          className="btn-neon btn-neon-red w-full text-center text-sm"
        >
          QUICK START
        </Link>
        <Link href="/tetris" className="btn-neon w-full text-center">
          TETRIS
        </Link>
      </nav>

      {/* Version */}
      <p className="absolute bottom-4 font-mono text-xs text-gray-600">
        BRIK&apos;Z v1.0 — MVP
      </p>

      <style jsx>{`
        @keyframes float-0 {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes float-1 {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(10deg); }
        }
        @keyframes float-2 {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-25px) scale(1.2); }
        }
      `}</style>
    </main>
  );
}
