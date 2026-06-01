'use client';

interface HUDProps {
  score: number;
  lives: number;
  combo: number;
}

export default function HUD({ score, lives, combo }: HUDProps) {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-2 bg-black/70">
      <div>
        <p className="text-[#4FFFB0] text-xs font-mono">SCORE</p>
        <p className="text-white text-xl font-mono font-bold">{score.toLocaleString()}</p>
      </div>
      {combo >= 2 && (
        <div className="text-center">
          <p className="text-yellow-400 text-sm font-mono font-bold animate-pulse">
            COMBO x{combo}
          </p>
        </div>
      )}
      <div className="text-right">
        <p className="text-[#FF6B6B] text-xs font-mono">LIVES</p>
        <p className="text-xl font-mono">
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} className={i < lives ? 'text-[#FF6B6B]' : 'text-gray-700'}>
              ♥
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
