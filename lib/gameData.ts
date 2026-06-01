import { StageData, BrickConfig } from './types';

// Helper to build brick rows
function row(rowIndex: number, cols: number[], type: BrickConfig['type']): BrickConfig[] {
  return cols.map(col => ({ type, col, row: rowIndex }));
}

function fullRow(rowIndex: number, type: BrickConfig['type'], count = 9): BrickConfig[] {
  return Array.from({ length: count }, (_, i) => ({ type, col: i, row: rowIndex }));
}

export const WORLD1_STAGES: StageData[] = [
  // Stage 1: Introduction - normal bricks only
  {
    id: 1,
    world: 1,
    name: 'First Steps',
    bricks: [
      ...fullRow(0, 'normal'),
      ...fullRow(1, 'normal'),
      ...fullRow(2, 'normal'),
      ...fullRow(3, 'normal'),
      ...fullRow(4, 'normal'),
    ],
    targetScore: 500,
    starThresholds: [500, 800, 1000],
  },
  // Stage 2: Reinforced bricks appear
  {
    id: 2,
    world: 1,
    name: 'Stronger Walls',
    bricks: [
      ...fullRow(0, 'normal'),
      ...fullRow(1, 'reinforced'),
      ...fullRow(2, 'normal'),
      ...fullRow(3, 'reinforced'),
      ...fullRow(4, 'normal'),
    ],
    targetScore: 800,
    starThresholds: [800, 1200, 1600],
  },
  // Stage 3: Mixed normal + reinforced
  {
    id: 3,
    world: 1,
    name: 'Mixed Tactics',
    bricks: [
      ...row(0, [0,2,4,6,8], 'normal'),
      ...row(0, [1,3,5,7], 'reinforced'),
      ...row(1, [0,2,4,6,8], 'reinforced'),
      ...row(1, [1,3,5,7], 'normal'),
      ...fullRow(2, 'reinforced'),
      ...fullRow(3, 'normal'),
      ...fullRow(4, 'normal'),
      ...row(5, [1,3,5,7], 'reinforced'),
    ],
    targetScore: 1000,
    starThresholds: [1000, 1500, 2000],
  },
  // Stage 4: Iron bricks introduced
  {
    id: 4,
    world: 1,
    name: 'Iron Curtain',
    bricks: [
      ...fullRow(0, 'iron'),
      ...fullRow(1, 'normal'),
      ...fullRow(2, 'reinforced'),
      ...fullRow(3, 'normal'),
      ...row(4, [2,3,4,5,6], 'iron'),
    ],
    targetScore: 1500,
    starThresholds: [1500, 2200, 3000],
  },
  // Stage 5: Iron fortress pattern
  {
    id: 5,
    world: 1,
    name: 'The Fortress',
    bricks: [
      ...row(0, [0,8], 'iron'),
      ...row(0, [1,2,3,4,5,6,7], 'normal'),
      ...row(1, [0,8], 'iron'),
      ...row(1, [1,7], 'reinforced'),
      ...row(1, [2,3,4,5,6], 'normal'),
      ...row(2, [0,8], 'iron'),
      ...row(2, [1,7], 'iron'),
      ...row(2, [2,6], 'reinforced'),
      ...row(2, [3,4,5], 'normal'),
      ...row(3, [0,1,2,6,7,8], 'iron'),
      ...row(3, [3,4,5], 'reinforced'),
      ...row(4, [0,1,2,3,4,5,6,7,8], 'normal'),
    ],
    targetScore: 2000,
    starThresholds: [2000, 3000, 4000],
  },
  // Stage 6: Explosive bricks!
  {
    id: 6,
    world: 1,
    name: 'Chain Reaction',
    bricks: [
      ...fullRow(0, 'normal'),
      ...row(1, [0,2,4,6,8], 'explosive'),
      ...row(1, [1,3,5,7], 'normal'),
      ...fullRow(2, 'reinforced'),
      ...row(3, [1,3,5,7], 'explosive'),
      ...row(3, [0,2,4,6,8], 'reinforced'),
      ...fullRow(4, 'normal'),
    ],
    targetScore: 2500,
    starThresholds: [2500, 3500, 5000],
  },
  // Stage 7: Explosive maze
  {
    id: 7,
    world: 1,
    name: 'Minefield',
    bricks: [
      ...row(0, [0,4,8], 'explosive'),
      ...row(0, [1,2,3,5,6,7], 'iron'),
      ...row(1, [2,4,6], 'explosive'),
      ...row(1, [0,1,3,5,7,8], 'reinforced'),
      ...row(2, [0,4,8], 'explosive'),
      ...row(2, [1,2,3,5,6,7], 'normal'),
      ...row(3, [2,6], 'explosive'),
      ...row(3, [0,1,3,4,5,7,8], 'reinforced'),
      ...fullRow(4, 'normal'),
      ...row(5, [0,8], 'explosive'),
      ...row(5, [1,2,3,4,5,6,7], 'iron'),
    ],
    targetScore: 3000,
    starThresholds: [3000, 4500, 6000],
  },
  // Stage 8: Complex mix
  {
    id: 8,
    world: 1,
    name: 'Chaos Order',
    bricks: [
      ...row(0, [0,2,4,6,8], 'iron'),
      ...row(0, [1,5], 'explosive'),
      ...row(0, [3,7], 'reinforced'),
      ...row(1, [1,3,5,7], 'iron'),
      ...row(1, [0,2,4,6,8], 'explosive'),
      ...fullRow(2, 'reinforced'),
      ...row(3, [0,4,8], 'iron'),
      ...row(3, [1,2,3,5,6,7], 'normal'),
      ...row(4, [2,4,6], 'explosive'),
      ...row(4, [0,1,3,5,7,8], 'reinforced'),
      ...fullRow(5, 'normal'),
      ...row(6, [1,3,5,7], 'iron'),
    ],
    targetScore: 4000,
    starThresholds: [4000, 6000, 8000],
  },
  // Stage 9: Extreme pattern
  {
    id: 9,
    world: 1,
    name: 'Diamond Hard',
    bricks: [
      ...fullRow(0, 'iron'),
      ...row(1, [0,8], 'iron'),
      ...row(1, [1,7], 'explosive'),
      ...row(1, [2,3,4,5,6], 'iron'),
      ...row(2, [0,8], 'iron'),
      ...row(2, [1,7], 'iron'),
      ...row(2, [2,6], 'explosive'),
      ...row(2, [3,4,5], 'reinforced'),
      ...row(3, [0,8], 'explosive'),
      ...row(3, [1,7], 'iron'),
      ...row(3, [2,6], 'iron'),
      ...row(3, [3,5], 'explosive'),
      ...row(3, [4], 'reinforced'),
      ...row(4, [0,8], 'iron'),
      ...row(4, [1,7], 'explosive'),
      ...row(4, [2,6], 'iron'),
      ...row(4, [3,5], 'iron'),
      ...row(4, [4], 'explosive'),
      ...fullRow(5, 'reinforced'),
      ...fullRow(6, 'normal'),
    ],
    targetScore: 6000,
    starThresholds: [6000, 9000, 12000],
  },
  // Stage 10: Boss stage with golden bricks
  {
    id: 10,
    world: 1,
    name: 'BOSS: The Vault',
    bricks: [
      // Golden crown
      ...row(0, [4], 'golden'),
      ...row(1, [3,5], 'golden'),
      ...row(2, [2,4,6], 'golden'),
      ...row(2, [0,1,7,8], 'iron'),
      // Iron walls
      ...row(3, [0,8], 'iron'),
      ...row(3, [1,7], 'explosive'),
      ...row(3, [2,6], 'iron'),
      ...row(3, [3,4,5], 'reinforced'),
      // Mixed middle
      ...row(4, [0,8], 'iron'),
      ...row(4, [1,7], 'iron'),
      ...row(4, [2,6], 'explosive'),
      ...row(4, [3,5], 'iron'),
      ...row(4, [4], 'golden'),
      // Dense bottom
      ...fullRow(5, 'iron'),
      ...fullRow(6, 'reinforced'),
      ...fullRow(7, 'normal'),
    ],
    targetScore: 10000,
    starThresholds: [10000, 15000, 20000],
  },
];

export function getStageData(stageId: number): StageData | undefined {
  return WORLD1_STAGES.find(s => s.id === stageId);
}

export const TOTAL_STAGES = WORLD1_STAGES.length;
