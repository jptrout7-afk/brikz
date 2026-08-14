// BRIK'Z Tetris — framework-agnostic game engine.
// Standard 10x20 board, SRS rotation with wall kicks, 7-bag randomizer,
// hold, ghost piece, lock delay, and guideline scoring.

export const COLS = 10;
export const ROWS = 20;

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type TetrisStatus = 'playing' | 'paused' | 'clearing' | 'over';

export const TYPES: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

// Color index (1-7) for each piece; 0 = empty cell.
export const COLOR_OF: Record<PieceType, number> = {
  I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7,
};

export const COLORS: Record<number, string> = {
  1: '#4FFFB0', // I - neon green
  2: '#FFA502', // O - orange
  3: '#6C63FF', // T - purple
  4: '#4FFF6B', // S - lime
  5: '#FF6B6B', // Z - red
  6: '#4F9BFF', // J - blue
  7: '#FF4FD8', // L - pink
};

// 4 rotation states per piece (0=spawn, 1=CW, 2=180, 3=CCW), each a list of [row, col].
export const SHAPES: Record<PieceType, [number, number][][]> = {
  I: [
    [[1, 0], [1, 1], [1, 2], [1, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 1], [1, 1], [2, 1], [3, 1]],
  ],
  O: [
    [[0, 1], [0, 2], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 1], [1, 2]],
  ],
  T: [
    [[0, 1], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 1]],
    [[0, 1], [1, 0], [1, 1], [2, 1]],
  ],
  S: [
    [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 1], [1, 2], [2, 0], [2, 1]],
    [[0, 0], [1, 0], [1, 1], [2, 1]],
  ],
  Z: [
    [[0, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 2], [1, 1], [1, 2], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[0, 1], [1, 0], [1, 1], [2, 0]],
  ],
  J: [
    [[0, 0], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 0], [2, 1]],
  ],
  L: [
    [[0, 2], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [1, 2], [2, 0]],
    [[0, 0], [0, 1], [1, 1], [2, 1]],
  ],
};

// SRS wall kicks in matrix coords [dCol, dRow], keyed "from>to".
type KickTable = Record<string, [number, number][]>;

const KICKS_JLSTZ: KickTable = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const KICKS_I: KickTable = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

// Gravity (ms per cell) indexed by level. Level 1 is index 1.
const GRAVITY = [
  0, 800, 720, 630, 550, 470, 380, 300, 220, 130, 100,
  80, 80, 70, 70, 70, 50, 50, 50, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 20,
];

export function gravityMs(level: number): number {
  return GRAVITY[Math.min(level, GRAVITY.length - 1)] || 20;
}

const LINE_SCORES = [0, 100, 300, 500, 800];
const LOCK_DELAY = 500;
const MAX_LOCK_RESETS = 15;
export const CLEAR_ANIM_MS = 160;

export type Board = number[][];

export interface Piece {
  type: PieceType;
  state: number; // 0-3
  row: number;
  col: number;
}

function newBoard(): Board {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function shuffledBag(): PieceType[] {
  const b = TYPES.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Absolute board cells occupied by a piece. */
export function cellsOf(p: Piece): [number, number][] {
  return SHAPES[p.type][p.state].map(([r, c]) => [p.row + r, p.col + c]);
}

function collides(board: Board, p: Piece): boolean {
  for (const [r, c] of cellsOf(p)) {
    if (c < 0 || c >= COLS || r >= ROWS) return true;
    if (r >= 0 && board[r][c]) return true;
  }
  return false;
}

/**
 * The Tetris engine. Holds all mutable state and exposes intent methods
 * (move / rotate / drop / hold) plus `update(dt)` for gravity + lock delay.
 * Rendering layers read `board`, `piece`, `ghostRow`, `nextQueue`, `holdType`.
 */
export class TetrisEngine {
  board: Board = newBoard();
  piece: Piece | null = null;
  holdType: PieceType | null = null;
  nextQueue: PieceType[] = [];
  score = 0;
  lines = 0;
  level = 1;
  status: TetrisStatus = 'playing';
  clearRows: number[] = [];

  private bag: PieceType[] = [];
  private holdUsed = false;
  private dropTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private clearElapsed = 0;
  private softDropping = false;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.board = newBoard();
    this.bag = shuffledBag();
    this.nextQueue = [];
    this.fillQueue();
    this.holdType = null;
    this.holdUsed = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.clearRows = [];
    this.status = 'playing';
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.softDropping = false;
    this.spawn();
  }

  private nextType(): PieceType {
    if (this.bag.length === 0) this.bag = shuffledBag();
    return this.bag.pop() as PieceType;
  }

  private fillQueue(): void {
    while (this.nextQueue.length < 5) this.nextQueue.push(this.nextType());
  }

  private spawn(type?: PieceType): void {
    const t = type ?? (this.nextQueue.shift() as PieceType);
    this.fillQueue();
    const p: Piece = { type: t, state: 0, row: t === 'I' ? -1 : 0, col: 3 };
    if (collides(this.board, p)) {
      this.piece = null;
      this.status = 'over';
      return;
    }
    this.piece = p;
    this.holdUsed = false;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.dropTimer = 0;
  }

  /** Distance the current piece would fall on a hard drop (for ghost render). */
  get ghostRow(): number {
    if (!this.piece) return 0;
    let r = this.piece.row;
    while (!collides(this.board, { ...this.piece, row: r + 1 })) r++;
    return r;
  }

  private onGround(): boolean {
    return !!this.piece && collides(this.board, { ...this.piece, row: this.piece.row + 1 });
  }

  private resetLock(): void {
    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private tryShift(dc: number, dr: number): boolean {
    if (!this.piece) return false;
    const p = { ...this.piece, row: this.piece.row + dr, col: this.piece.col + dc };
    if (!collides(this.board, p)) {
      this.piece = p;
      return true;
    }
    return false;
  }

  move(dir: -1 | 1): void {
    if (this.status !== 'playing') return;
    if (this.tryShift(dir, 0) && this.onGround()) this.resetLock();
  }

  rotate(dir: 1 | -1): void {
    if (this.status !== 'playing' || !this.piece) return;
    if (this.piece.type === 'O') return;
    const from = this.piece.state;
    const to = (from + (dir > 0 ? 1 : 3)) % 4;
    const table = this.piece.type === 'I' ? KICKS_I : KICKS_JLSTZ;
    const kicks = table[`${from}>${to}`];
    for (const [dc, dr] of kicks) {
      const p: Piece = {
        ...this.piece,
        state: to,
        row: this.piece.row + dr,
        col: this.piece.col + dc,
      };
      if (!collides(this.board, p)) {
        this.piece = p;
        if (this.onGround()) this.resetLock();
        return;
      }
    }
  }

  softDrop(): void {
    if (this.status !== 'playing') return;
    if (this.tryShift(0, 1)) {
      this.score += 1;
      this.dropTimer = 0;
    }
  }

  setSoftDrop(on: boolean): void {
    this.softDropping = on;
  }

  hardDrop(): void {
    if (this.status !== 'playing' || !this.piece) return;
    let dist = 0;
    while (!collides(this.board, { ...this.piece, row: this.piece.row + 1 })) {
      this.piece.row++;
      dist++;
    }
    this.score += dist * 2;
    this.lock();
  }

  hold(): void {
    if (this.status !== 'playing' || !this.piece || this.holdUsed) return;
    const cur = this.piece.type;
    if (this.holdType == null) {
      this.holdType = cur;
      this.spawn();
    } else {
      const swap = this.holdType;
      this.holdType = cur;
      this.spawn(swap);
    }
    this.holdUsed = true;
  }

  togglePause(): void {
    if (this.status === 'playing') this.status = 'paused';
    else if (this.status === 'paused') this.status = 'playing';
  }

  private lock(): void {
    if (!this.piece) return;
    for (const [r, c] of cellsOf(this.piece)) {
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
        this.board[r][c] = COLOR_OF[this.piece.type];
      }
    }
    const full: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      if (this.board[r].every((v) => v !== 0)) full.push(r);
    }
    if (full.length) {
      this.clearRows = full;
      this.clearElapsed = 0;
      this.status = 'clearing';
      this.piece = null;
    } else {
      this.spawn();
    }
  }

  private applyClears(): void {
    const n = this.clearRows.length;
    for (const r of this.clearRows) this.board.splice(r, 1);
    for (let i = 0; i < n; i++) this.board.unshift(new Array(COLS).fill(0));
    const levelAtClear = this.level;
    this.lines += n;
    this.level = Math.floor(this.lines / 10) + 1;
    this.score += LINE_SCORES[n] * levelAtClear;
    this.clearRows = [];
    this.spawn();
    if (this.status === 'clearing') this.status = 'playing';
  }

  /** Advance the simulation by `dt` milliseconds. Returns the clear-flash
   * progress (0-1) while lines are animating, else 0. */
  update(dt: number): number {
    if (this.status === 'clearing') {
      this.clearElapsed += dt;
      if (this.clearElapsed >= CLEAR_ANIM_MS) {
        this.applyClears();
        return 0;
      }
      return this.clearElapsed / CLEAR_ANIM_MS;
    }

    if (this.status !== 'playing' || !this.piece) return 0;

    const g = this.softDropping ? Math.min(gravityMs(this.level), 40) : gravityMs(this.level);
    this.dropTimer += dt;
    if (this.dropTimer >= g) {
      this.dropTimer = 0;
      if (!this.onGround()) {
        this.piece.row++;
        if (this.softDropping) this.score += 1;
      }
    }

    if (this.onGround()) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY) this.lock();
    } else {
      this.lockTimer = 0;
    }
    return 0;
  }
}
