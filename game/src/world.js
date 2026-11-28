// The farm: five rooms drawn as tile grids, the doors between them, and the
// tile rules (what is solid, what hurts, what can be opened).
// Legend: # wall  . floor  D door  H hay bale  O oven  = table
//         C cage  T crate  G pen  B bell  L lever  S corn sack
//         * brass key  , corn kernel  X main gate
import { COLS, HUD_H, ROWS, TILE } from './config.js';

export const GRIDS = {
  coop: [
    '####################',
    '#..................#',
    '#..C......,,,......#',
    '#..................#',
    '#..................#',
    '#..................D',
    '#..S......,,,......#',
    '#..................#',
    '#..................#',
    '####################',
  ],
  barn: [
    '#.........D........#',
    '#..................#',
    '#..................#',
    '#..H......,,,......#',
    '#..................#',
    'D..................D',
    '#......H...........#',
    '#.....,,,..........#',
    '#..................#',
    '####################',
  ],
  kitchen: [
    '####################',
    '#...OO...====......#',
    '#...OO.....*.......#',
    '#..................#',
    '#.B................#',
    'DH.................#',
    '#..................#',
    '#.....,,,..........#',
    '#..................#',
    '#.........D........#',
    '####################',
  ],
  shed: [
    '####################',
    '#..................#',
    '#..T......==.......#',
    '#..................#',
    '#..................#',
    '#..................D',
    '#..................#',
    '#......,,,.........#',
    '#..................#',
    '####################',
  ],
  gatehouse: [
    '####################',
    '#..................#',
    '#..G...............#',
    '#..................#',
    '#..................#',
    'D..................X',
    '#......L...........#',
    '#.....,,,..........#',
    '#..................#',
    '####################',
  ],
};

// Doors: each edge tile knows the room it leads to and the tile to arrive on.
export const DOORS = {
  coop: [{ col: 19, row: 5, to: 'barn', toCol: 1, toRow: 5 }],
  barn: [
    { col: 10, row: 0, to: 'kitchen', toCol: 10, toRow: 8 },
    { col: 0, row: 5, to: 'coop', toCol: 18, toRow: 5 },
    { col: 19, row: 5, to: 'gatehouse', toCol: 1, toRow: 5, rope: true },
  ],
  kitchen: [
    { col: 0, row: 5, to: 'shed', toCol: 18, toRow: 5 },
    { col: 10, row: 9, to: 'barn', toCol: 10, toRow: 1 },
  ],
  shed: [{ col: 19, row: 5, to: 'kitchen', toCol: 1, toRow: 5 }],
  gatehouse: [
    { col: 0, row: 5, to: 'barn', toCol: 18, toRow: 5 },
    { col: 19, row: 5, to: 'outside', toCol: 0, toRow: 0, gate: true },
  ],
};

// Room graph for the farmer's route planning (door tiles included).
export const ROOM_LINKS = {
  coop: [{ room: 'barn', door: { col: 19, row: 5 }, from: { col: 18, row: 5 }, to: { col: 1, row: 5 } }],
  barn: [
    { room: 'coop', door: { col: 0, row: 5 }, from: { col: 1, row: 5 }, to: { col: 18, row: 5 } },
    { room: 'kitchen', door: { col: 10, row: 0 }, from: { col: 10, row: 1 }, to: { col: 10, row: 8 } },
    { room: 'gatehouse', door: { col: 19, row: 5 }, from: { col: 18, row: 5 }, to: { col: 1, row: 5 } },
  ],
  kitchen: [
    { room: 'barn', door: { col: 10, row: 9 }, from: { col: 10, row: 8 }, to: { col: 10, row: 1 } },
    { room: 'shed', door: { col: 0, row: 5 }, from: { col: 1, row: 5 }, to: { col: 18, row: 5 } },
  ],
  shed: [{ room: 'kitchen', door: { col: 19, row: 5 }, from: { col: 18, row: 5 }, to: { col: 1, row: 5 } }],
  gatehouse: [{ room: 'barn', door: { col: 0, row: 5 }, from: { col: 1, row: 5 }, to: { col: 18, row: 5 } }],
};

export function tileCenter(col, row) {
  return { x: col * TILE + TILE / 2, y: HUD_H + row * TILE + TILE / 2 };
}

export function tileAt(state, room, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return '#';
  return state.grids[room][row][col];
}

export function setTile(state, room, col, row, ch) {
  const line = state.grids[room][row];
  state.grids[room][row] = line.slice(0, col) + ch + line.slice(col + 1);
}

// A tile is walkable floor when nothing solid sits on it.
export function isSolidTile(state, room, col, row) {
  const ch = tileAt(state, room, col, row);
  if (ch === '#' || ch === '=' || ch === 'O' || ch === 'C' || ch === 'T' || ch === 'G') return true;
  if (ch === 'X') return !state.leverPulled;
  if (ch === 'S') return true;
  return false;
}

// The farmer treats the rope door as open (he owns the farm); the player
// needs the shed turkey to untie it.
export function doorOpenForPlayer(state, door) {
  if (door.gate) return state.leverPulled;
  if (door.rope) return state.rescued >= 2;
  return true;
}

export function doorAt(state, room, col, row) {
  return (DOORS[room] || []).find((d) => d.col === col && d.row === row) || null;
}

// Build the mutable per-run state: grids, bales, pickups, interactables.
export function createWorld(seed) {
  const grids = {};
  for (const room of Object.keys(GRIDS)) grids[room] = [...GRIDS[room]];
  const state = {
    seed,
    grids,
    room: 'coop',
    // Hay bales are entities so they can be pushed tile by tile.
    bales: [
      { room: 'barn', col: 3, row: 3, x: 3 * TILE + 24, y: HUD_H + 3 * TILE + 24, tx: 3 * TILE + 24, ty: HUD_H + 3 * TILE + 24 },
      { room: 'barn', col: 7, row: 6, x: 7 * TILE + 24, y: HUD_H + 6 * TILE + 24, tx: 7 * TILE + 24, ty: HUD_H + 6 * TILE + 24 },
      { room: 'kitchen', col: 1, row: 5, x: 1 * TILE + 24, y: HUD_H + 5 * TILE + 24, tx: 1 * TILE + 24, ty: HUD_H + 5 * TILE + 24 },
    ],
    kernels: [],
    keyTaken: false,
    leverPulled: false,
    bellRung: false,
    sackSpilled: false,
    rescued: 0,
    cageOpen: false,
    crateOpen: false,
    penOpen: false,
    ropeCut: false,
    score: 0,
    elapsed: 0,
    puzzlesSolved: 0,
  };
  // Corn kernels: every ',' tile becomes a pickup.
  for (const room of Object.keys(GRIDS)) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        if (GRIDS[room][row][col] === ',') {
          const c = tileCenter(col, row);
          state.kernels.push({ room, col, row, x: c.x, y: c.y, taken: false });
        }
      }
    }
  }
  return state;
}

// The bale sitting in front of the barn's gatehouse door blocks the farmer:
// he patrols the barn and kitchen only until it is pushed aside again.
export function gatehouseDoorBlocked(state) {
  return state.bales.some((b) => b.room === 'barn' && b.col === 18 && b.row === 5);
}

export function baleAt(state, room, col, row) {
  return state.bales.find((b) => b.room === room && b.col === col && b.row === row) || null;
}

// The carving knife slides along the kitchen table; its position is a pure
// function of time, so replays and screenshots are deterministic.
export function knifePosition(elapsed) {
  const x0 = 8 * TILE + 10;
  const x1 = 13 * TILE + 38;
  const period = 3.4;
  const t = (elapsed % period) / period;
  const tri = t < 0.5 ? t * 2 : 2 - t * 2;
  return { x: x0 + (x1 - x0) * tri, y: HUD_H + 2 * TILE + TILE / 2, w: 44, h: 26 };
}

export function ovenTiles() {
  return [{ col: 4, row: 1 }, { col: 5, row: 1 }, { col: 4, row: 2 }, { col: 5, row: 2 }];
}

// The oven's heat spills onto the floor in front of it (row 3) in flares:
// about 1.5 seconds of heat in every 4. Crossing between flares is safe.
export function heatZoneTiles() {
  return [{ col: 4, row: 3 }, { col: 5, row: 3 }];
}

export function ovenFlare(elapsed) {
  return (elapsed % 4) < 1.5;
}
