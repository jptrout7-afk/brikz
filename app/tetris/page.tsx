'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';

// Canvas + rAF game loop must run client-side only.
const TetrisGame = dynamic(() => import('@/components/TetrisGame'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full min-h-screen bg-[#0A0A1A]">
      <p className="font-mono text-[#4FFFB0] animate-pulse tracking-widest">LOADING TETRIS...</p>
    </div>
  ),
});

export default function TetrisPage() {
  return (
    <div className="relative w-full min-h-screen bg-[#0A0A1A] overflow-x-hidden">
      <div className="absolute top-2 left-2 z-50">
        <Link
          href="/"
          className="font-mono text-xs text-gray-600 hover:text-[#4FFFB0] transition-colors px-2 py-1 border border-gray-800 hover:border-[#4FFFB0]"
        >
          ✕
        </Link>
      </div>
      <TetrisGame />
    </div>
  );
}
