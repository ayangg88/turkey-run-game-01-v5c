// The Great Turkey Heist — configuration and constants.
// A puzzle-platformer turkey escape: five rooms of one farm, one turkey,
// one farmer, three friends to rescue, and a main gate to slip through.
export const W = 960;
export const H = 540;
export const HUD_H = 60;
export const TILE = 48;
export const COLS = 20;
export const ROWS = 10;
export const FIELD_H = ROWS * TILE; // 480, sits under the HUD bar
export const STEP = 1 / 60;

export const PLAYER_WALK = 135;
export const PLAYER_SPRINT = 218;
export const PLAYER_RADIUS = 15;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 28;
export const STAMINA_REGEN = 16;

export const FARMER_PATROL = 74;
export const FARMER_CHASE = 118;
export const FARMER_CATCH_DIST = 30;

export const FEATHERS_MAX = 3;
export const KERNEL_SCORE = 10;
export const RESCUE_SCORE = 100;
export const LEVER_SCORE = 50;
export const BELL_SCORE = 25;
export const SACK_SCORE = 25;

export const PALETTE = {
  hud: '#2e1d0e',
  hudText: '#f7ead1',
  accent: '#e8a33d',
  cream: '#f7ead1',
  wood: '#8a5a2b',
  woodDark: '#6b4423',
  straw: '#d9b45b',
  floorCoop: '#e8d5a8',
  floorBarn: '#dcc491',
  floorKitchen: '#e3cfa5',
  floorShed: '#d2bd8a',
  floorGate: '#d8c193',
  wall: '#7a4a22',
  oven: '#5a3a28',
  fire: '#ff7a1a',
  knife: '#dfe6ee',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3d5a80',
  turkey: '#8b5a2b',
  turkeyDark: '#6e451f',
  beak: '#e8a33d',
  wattle: '#c0392b',
};

export const ROOM_NAMES = {
  coop: 'The Coop',
  barn: 'The Barn',
  kitchen: 'Kitchen Yard',
  shed: 'Tool Shed',
  gatehouse: 'Gatehouse',
};

export const OBJECTIVES = [
  { id: 'rescue1', text: 'Rescue the coop turkey' },
  { id: 'key', text: 'Find the brass key' },
  { id: 'rescue2', text: 'Free the shed turkey' },
  { id: 'bell', text: 'Ring the dinner bell' },
  { id: 'rescue3', text: 'Free the gatehouse turkey' },
  { id: 'lever', text: 'Pull the gate lever' },
  { id: 'escape', text: 'Escape through the main gate' },
];
