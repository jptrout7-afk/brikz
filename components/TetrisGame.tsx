'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  TetrisEngine,
  COLS,
  ROWS,
  COLORS,
  COLOR_OF,
  SHAPES,
  type PieceType,
  type TetrisStatus,
} from '@/lib/tetris';
import { getTetrisBest, saveTetrisBest } from '@/lib/storage';

const CELL = 30;

// ---- drawing helpers ---------------------------------------------------

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r + r * amt)));
  g = Math.max(0, Math.min(255, Math.round(g + g * amt)));
  b = Math.max(0, Math.min(255, Math.round(b + b * amt)));
  return `rgb(${r},${g},${b})`;
}

function roundRect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function drawCell(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colorIdx: number,
  alpha: number,
): void {
  const color = COLORS[colorIdx];
  c.globalAlpha = alpha;
  const g = c.createLinearGradient(x, y, x, y + size);
  g.addColorStop(0, color);
  g.addColorStop(1, shade(color, -0.35));
  c.fillStyle = g;
  c.shadowColor = color;
  c.shadowBlur = alpha >= 1 ? 8 : 0;
  roundRect(c, x + 1, y + 1, size - 2, size - 2, 4);
  c.fill();
  c.shadowBlur = 0;
  c.globalAlpha = alpha * 0.5;
  c.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(c, x + 3, y + 3, size - 6, (size - 6) * 0.4, 3);
  c.fill();
  c.globalAlpha = 1;
}

function drawMini(
  c: CanvasRenderingContext2D,
  type: PieceType | null,
  w: number,
  h: number,
  cellSize: number,
): void {
  c.clearRect(0, 0, w, h);
  if (!type) return;
  const cells = SHAPES[type][0].filter(([r]) => r >= 0);
  let minC = 9;
  let maxC = -9;
  let minR = 9;
  let maxR = -9;
  for (const [r, cc] of cells) {
    minC = Math.min(minC, cc);
    maxC = Math.max(maxC, cc);
    minR = Math.min(minR, r);
    maxR = Math.max(maxR, r);
  }
  const bw = maxC - minC + 1;
  const bh = maxR - minR + 1;
  const ox = (w - bw * cellSize) / 2;
  const oy = (h - bh * cellSize) / 2;
  for (const [r, cc] of cells) {
    drawCell(c, ox + (cc - minC) * cellSize, oy + (r - minR) * cellSize, cellSize, COLOR_OF[type], 1);
  }
}

// ---- touch pad button ---------------------------------------------------

interface PadButtonProps {
  label: string;
  aria: string;
  onPress: () => void;
  repeat?: boolean;
  cls?: string;
  onPressStart?: () => void;
  onRelease?: () => void;
}

/** Press-and-hold capable arcade button. Owns its own repeat interval so
 * the parent only supplies the action to run. */
function PadButton({ label, aria, onPress, repeat, cls, onPressStart, onRelease }: PadButtonProps) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    onRelease?.();
  }, [onRelease]);

  const start = useCallback(() => {
    onPressStart?.();
    onPress();
    if (repeat) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(onPress, 90);
    }
  }, [onPress, onPressStart, repeat]);

  useEffect(() => () => stop(), [stop]);

  return (
    <button
      type="button"
      aria-label={aria}
      className={`tetris-pad-btn ${cls ?? ''}`}
      onContextMenu={(e) => e.preventDefault()}
      onTouchStart={(e) => {
        e.preventDefault();
        start();
      }}
      onTouchEnd={stop}
      onTouchCancel={stop}
      onMouseDown={start}
      onMouseUp={stop}
      onMouseLeave={stop}
    >
      {label}
    </button>
  );
}

// ---- component ---------------------------------------------------------

export default function TetrisGame() {
  const boardRef = useRef<HTMLCanvasElement>(null);
  const holdRef = useRef<HTMLCanvasElement>(null);
  const nextRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const engineRef = useRef<TetrisEngine | null>(null);
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);
  const flashRef = useRef<number>(0);

  const [hud, setHud] = useState({ score: 0, level: 1, lines: 0 });
  const [status, setStatus] = useState<TetrisStatus>('playing');
  // Client-only component (ssr:false), so reading localStorage in the
  // initializer is safe and avoids a setState-in-effect round trip.
  const [best, setBest] = useState<number>(() => getTetrisBest());

  // Push best score to storage whenever a game ends.
  const finalizeBest = useCallback((score: number) => {
    saveTetrisBest(score);
    setBest((b) => Math.max(b, score));
  }, []);

  const restart = useCallback(() => {
    engineRef.current?.reset();
    lastRef.current = 0;
  }, []);

  const togglePause = useCallback(() => {
    engineRef.current?.togglePause();
    lastRef.current = 0;
  }, []);

  useEffect(() => {
    const engine = new TetrisEngine();
    engineRef.current = engine;

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    const board = boardRef.current!;
    const bctx = board.getContext('2d')!;
    board.width = COLS * CELL * dpr;
    board.height = ROWS * CELL * dpr;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const holdCanvas = holdRef.current!;
    const hctx = holdCanvas.getContext('2d')!;
    holdCanvas.width = 96 * dpr;
    holdCanvas.height = 64 * dpr;
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nctxs = nextRefs.current.map((cv) => {
      if (!cv) return null;
      const cx = cv.getContext('2d')!;
      cv.width = 90 * dpr;
      cv.height = 46 * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return cx;
    });

    let lastStatus: TetrisStatus = 'playing';
    let lastHoldKey = '';
    let lastNextKey = '';

    const W = COLS * CELL;
    const H = ROWS * CELL;

    const render = () => {
      const e = engineRef.current!;
      bctx.clearRect(0, 0, W, H);
      bctx.fillStyle = '#06060f';
      bctx.fillRect(0, 0, W, H);

      bctx.strokeStyle = 'rgba(79,255,176,0.06)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      for (let c = 1; c < COLS; c++) {
        bctx.moveTo(c * CELL, 0);
        bctx.lineTo(c * CELL, H);
      }
      for (let r = 1; r < ROWS; r++) {
        bctx.moveTo(0, r * CELL);
        bctx.lineTo(W, r * CELL);
      }
      bctx.stroke();

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (e.board[r][c]) drawCell(bctx, c * CELL, r * CELL, CELL, e.board[r][c], 1);
        }
      }

      if (e.status === 'clearing' && flashRef.current > 0) {
        const a = 0.85 * (1 - Math.abs(flashRef.current * 2 - 1));
        bctx.globalAlpha = Math.max(0, a);
        bctx.fillStyle = '#ffffff';
        for (const r of e.clearRows) bctx.fillRect(0, r * CELL, W, CELL);
        bctx.globalAlpha = 1;
      }

      if (e.piece) {
        const gr = e.ghostRow;
        for (const [r, c] of SHAPES[e.piece.type][e.piece.state]) {
          const rr = gr + r;
          const cc = e.piece.col + c;
          if (rr >= 0) drawCell(bctx, cc * CELL, rr * CELL, CELL, COLOR_OF[e.piece.type], 0.16);
        }
        for (const [r, c] of SHAPES[e.piece.type][e.piece.state]) {
          const rr = e.piece.row + r;
          const cc = e.piece.col + c;
          if (rr >= 0) drawCell(bctx, cc * CELL, rr * CELL, CELL, COLOR_OF[e.piece.type], 1);
        }
      }

      const holdKey = e.holdType ?? '_';
      if (holdKey !== lastHoldKey) {
        drawMini(hctx, e.holdType, 96, 64, 15);
        lastHoldKey = holdKey;
      }

      const nextKey = e.nextQueue.slice(0, 5).join('');
      if (nextKey !== lastNextKey) {
        for (let i = 0; i < 5; i++) {
          const cx = nctxs[i];
          if (cx) drawMini(cx, e.nextQueue[i] ?? null, 90, 46, 14);
        }
        lastNextKey = nextKey;
      }
    };

    const loop = (now: number) => {
      rafRef.current = requestAnimationFrame(loop);
      const e = engineRef.current!;
      if (!lastRef.current) lastRef.current = now;
      const dt = Math.min(now - lastRef.current, 100);
      lastRef.current = now;

      flashRef.current = e.update(dt);
      render();

      if (e.status !== lastStatus) {
        lastStatus = e.status;
        setStatus(e.status);
        if (e.status === 'over') finalizeBest(e.score);
      }
      setHud((prev) =>
        prev.score === e.score && prev.level === e.level && prev.lines === e.lines
          ? prev
          : { score: e.score, level: e.level, lines: e.lines },
      );
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [finalizeBest]);

  // keyboard
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const e = engineRef.current;
      if (!e) return;
      const softRepeatSafe =
        ev.repeat && (ev.code === 'Space' || ev.code === 'KeyP' || ev.code === 'KeyC');
      if (softRepeatSafe) {
        ev.preventDefault();
        return;
      }
      switch (ev.code) {
        case 'ArrowLeft':
          e.move(-1);
          break;
        case 'ArrowRight':
          e.move(1);
          break;
        case 'ArrowDown':
          e.setSoftDrop(true);
          e.softDrop();
          break;
        case 'ArrowUp':
        case 'KeyX':
          e.rotate(1);
          break;
        case 'KeyZ':
          e.rotate(-1);
          break;
        case 'Space':
          e.hardDrop();
          break;
        case 'KeyC':
        case 'ShiftLeft':
          e.hold();
          break;
        case 'KeyP':
        case 'Escape':
          togglePause();
          break;
        default:
          return;
      }
      ev.preventDefault();
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.code === 'ArrowDown') engineRef.current?.setSoftDrop(false);
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [togglePause]);

  // Stable action handlers — reading engineRef inside the callback body
  // (never during render) keeps the pad wiring simple.
  const moveLeft = useCallback(() => engineRef.current?.move(-1), []);
  const moveRight = useCallback(() => engineRef.current?.move(1), []);
  const rotateCW = useCallback(() => engineRef.current?.rotate(1), []);
  const rotateCCW = useCallback(() => engineRef.current?.rotate(-1), []);
  const doHold = useCallback(() => engineRef.current?.hold(), []);
  const doSoft = useCallback(() => engineRef.current?.softDrop(), []);
  const doHard = useCallback(() => engineRef.current?.hardDrop(), []);
  const softOn = useCallback(() => engineRef.current?.setSoftDrop(true), []);
  const softOff = useCallback(() => engineRef.current?.setSoftDrop(false), []);

  const overlayVisible = status === 'paused' || status === 'over';

  return (
    <div className="tetris-root">
      <div className="tetris-stage">
        <div className="tetris-board-wrap">
          <canvas ref={boardRef} className="tetris-board" aria-label="Tetris playfield" />
          {overlayVisible && (
            <div className="tetris-overlay">
              <div
                className="tetris-ov-title"
                style={{
                  color: status === 'over' ? '#FF6B6B' : '#6C63FF',
                  textShadow: `0 0 16px ${status === 'over' ? '#FF6B6B' : '#6C63FF'}`,
                }}
              >
                {status === 'over' ? 'GAME OVER' : 'PAUSED'}
              </div>
              {status === 'over' && (
                <div className="tetris-ov-msg">Score {hud.score.toLocaleString()}</div>
              )}
              <button
                type="button"
                className="tetris-ov-btn"
                onClick={() => (status === 'over' ? restart() : togglePause())}
              >
                {status === 'over' ? 'PLAY AGAIN' : 'RESUME'}
              </button>
            </div>
          )}
        </div>

        <div className="tetris-side">
          <div className="tetris-panel">
            <h2>SCORE</h2>
            <div className="tetris-stat tetris-score">{hud.score.toLocaleString()}</div>
          </div>
          <div className="tetris-panel tetris-row">
            <div style={{ flex: 1 }}>
              <h2>LEVEL</h2>
              <div className="tetris-stat tetris-stat-sm">{hud.level}</div>
            </div>
            <div style={{ flex: 1 }}>
              <h2>LINES</h2>
              <div className="tetris-stat tetris-stat-sm">{hud.lines}</div>
            </div>
          </div>
          <div className="tetris-panel">
            <h2>HOLD</h2>
            <canvas ref={holdRef} className="tetris-mini" />
          </div>
          <div className="tetris-panel">
            <h2>NEXT</h2>
            <div className="tetris-next">
              {Array.from({ length: 5 }, (_, i) => (
                <canvas
                  key={i}
                  ref={(el) => {
                    nextRefs.current[i] = el;
                  }}
                  className="tetris-mini"
                />
              ))}
            </div>
          </div>
          <div className="tetris-panel">
            <h2>BEST</h2>
            <div className="tetris-stat tetris-stat-sm tetris-best">{best.toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div className="tetris-pad">
        <PadButton label="◀" onPress={moveLeft} repeat aria="Move left" />
        <PadButton label="↺" onPress={rotateCCW} cls="alt" aria="Rotate counter-clockwise" />
        <PadButton label="↻" onPress={rotateCW} cls="alt" aria="Rotate clockwise" />
        <PadButton label="▶" onPress={moveRight} repeat aria="Move right" />
        <PadButton label="HOLD" onPress={doHold} cls="alt" aria="Hold piece" />
        <PadButton
          label="▼ SOFT"
          onPress={doSoft}
          repeat
          onPressStart={softOn}
          onRelease={softOff}
          aria="Soft drop"
        />
        <PadButton label="⭳ DROP" onPress={doHard} cls="danger wide" aria="Hard drop" />
      </div>

      <p className="tetris-hint">
        <b>← →</b> move · <b>↑ / X</b> rotate · <b>Z</b> rotate ccw · <b>↓</b> soft · <b>SPACE</b>{' '}
        hard drop · <b>C</b> hold · <b>P</b> pause
      </p>
    </div>
  );
}
