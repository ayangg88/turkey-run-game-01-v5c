// The farmer: patrols the farm on a loop of waypoints, investigates noises
// (the dinner bell, a spilled corn sack), eats spilled corn, and catches the
// turkey when he gets close. He walks through doors like the player does.
import { FARMER_CATCH_DIST, FARMER_CHASE, FARMER_PATROL, HUD_H, TILE } from './config.js';
import { ROOM_LINKS, gatehouseDoorBlocked, tileCenter } from './world.js';

const PATROL = [
  { room: 'barn', col: 10, row: 7 },
  { room: 'barn', col: 4, row: 2 },
  { room: 'kitchen', col: 14, row: 6 },
  { room: 'kitchen', col: 6, row: 7 },
  { room: 'gatehouse', col: 10, row: 3 },
  { room: 'gatehouse', col: 14, row: 7 },
  { room: 'barn', col: 15, row: 2 },
];

export function createFarmer() {
  const start = tileCenter(10, 7);
  return {
    room: 'barn',
    x: start.x,
    y: start.y,
    facing: -1,
    state: 'patrol', // patrol | investigate | eat | pause | confused
    stateTime: 0,
    waypointIndex: 1,
    route: [],
    routeIndex: 0,
    target: null,
    walkPhase: 0,
  };
}

// Breadth-first route across rooms: a list of {room, x, y} points that leads
// from the farmer's room to the target, crossing doors on the way.
function buildRoute(state, fromRoom, toRoom, targetCol, targetRow) {
  if (fromRoom === toRoom) {
    const c = tileCenter(targetCol, targetRow);
    return [{ room: toRoom, x: c.x, y: c.y }];
  }
  const prev = { [fromRoom]: null };
  const queue = [fromRoom];
  while (queue.length > 0) {
    const room = queue.shift();
    if (room === toRoom) break;
    for (const link of ROOM_LINKS[room] || []) {
      if (prev[link.room] !== undefined) continue;
      // The farmer skips the gatehouse leg while a bale blocks its door.
      if (room === 'barn' && link.room === 'gatehouse' && gatehouseDoorBlocked(state)) continue;
      prev[link.room] = { from: room, link };
      queue.push(link.room);
    }
  }
  if (prev[toRoom] === undefined) return [];
  const rooms = [];
  let cursor = toRoom;
  while (cursor !== fromRoom) {
    rooms.unshift(cursor);
    cursor = prev[cursor].from;
  }
  const points = [];
  let current = fromRoom;
  for (const next of rooms) {
    const link = (ROOM_LINKS[current] || []).find((l) => l.room === next);
    if (!link) return [];
    const door = tileCenter(link.door.col, link.door.row);
    const beyond = tileCenter(link.to.col, link.to.row);
    points.push({ room: current, x: door.x, y: door.y });
    points.push({ room: next, x: beyond.x, y: beyond.y });
    current = next;
  }
  const end = tileCenter(targetCol, targetRow);
  points.push({ room: toRoom, x: end.x, y: end.y });
  return points;
}

export function farmerInvestigate(farmer, state, room, col, row, mode) {
  farmer.route = buildRoute(state, farmer.room, room, col, row);
  farmer.routeIndex = 0;
  farmer.state = mode; // 'investigate' or 'eat'
  farmer.stateTime = 0;
  farmer.target = { mode };
  // Eating spilled corn takes a while; a bell holds his attention a while too.
  farmer.dwell = mode === 'eat' ? 6 : 5;
}

function stepToward(farmer, state, point, speed, dt) {
  const dx = point.x - farmer.x;
  const dy = point.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  const move = Math.min(dist, speed * dt);
  farmer.x += (dx / dist) * move;
  farmer.y += (dy / dist) * move;
  if (Math.abs(dx) > 2) farmer.facing = dx > 0 ? 1 : -1;
  farmer.walkPhase += dt * 8;
  return false;
}

// Crossing a door tile moves the farmer into the next room, like the player.
function checkDoorCrossing(farmer, state) {
  const col = Math.floor(farmer.x / TILE);
  const row = Math.floor((farmer.y - HUD_H) / TILE);
  if (col < 0 || col >= 20 || row < 0 || row >= 10) return;
  const ch = state.grids[farmer.room][row][col];
  if (ch !== 'D') return;
  const cx = col * TILE + TILE / 2;
  const cy = HUD_H + row * TILE + TILE / 2;
  if (Math.abs(farmer.x - cx) < 10 && Math.abs(farmer.y - cy) < 10) {
    const links = ROOM_LINKS[farmer.room] || [];
    const link = links.find((l) => l.door.col === col && l.door.row === row);
    if (!link) return;
    farmer.room = link.room;
    const dest = tileCenter(link.to.col, link.to.row);
    farmer.x = dest.x;
    farmer.y = dest.y;
  }
}

export function updateFarmer(state, farmer, player, dt) {
  farmer.stateTime += dt;
  if (farmer.state === 'confused' || farmer.state === 'pause') {
    if (farmer.stateTime > (farmer.state === 'confused' ? 2.0 : 1.2)) {
      farmer.state = 'patrol';
      farmer.stateTime = 0;
    }
    return;
  }

  if (farmer.state === 'patrol') {
    // Skip gatehouse waypoints while a bale blocks the door.
    let target = PATROL[farmer.waypointIndex % PATROL.length];
    if (target.room === 'gatehouse' && gatehouseDoorBlocked(state)) {
      farmer.waypointIndex += 1;
      target = PATROL[farmer.waypointIndex % PATROL.length];
    }
    if (!farmer.route || farmer.routeIndex >= farmer.route.length) {
      farmer.route = buildRoute(state, farmer.room, target.room, target.col, target.row);
      farmer.routeIndex = 0;
    }
    const point = farmer.route[farmer.routeIndex];
    if (point && stepToward(farmer, state, point, FARMER_PATROL, dt)) {
      farmer.routeIndex += 1;
      if (farmer.routeIndex >= farmer.route.length) {
        farmer.waypointIndex += 1;
        farmer.route = [];
      }
    }
  } else if (farmer.state === 'investigate' || farmer.state === 'eat') {
    const point = farmer.route[farmer.routeIndex];
    if (point && stepToward(farmer, state, point, FARMER_CHASE, dt)) {
      farmer.routeIndex += 1;
      if (farmer.routeIndex >= farmer.route.length) {
        farmer.state = 'pause';
        farmer.stateTime = 0;
      }
    }
  }
  if (farmer.state === 'pause') {
    const dwell = farmer.dwell || 3;
    if (farmer.stateTime > dwell) {
      farmer.state = 'patrol';
      farmer.stateTime = 0;
      farmer.route = [];
      farmer.target = null;
    }
  }
  checkDoorCrossing(farmer, state);

  // Catching the turkey costs a feather and sends the farmer away, confused.
  if (player.invuln <= 0 && farmer.room === state.room) {
    const dist = Math.hypot(farmer.x - player.x, farmer.y - player.y);
    if (dist < FARMER_CATCH_DIST) {
      player.caughtByFarmer = true;
      farmer.state = 'confused';
      farmer.stateTime = 0;
      farmer.route = [];
    }
  }
}

// The farmer can see the pen only when he is in the gatehouse and alert.
export function farmerWatchingPen(state, farmer) {
  if (farmer.room !== 'gatehouse') return false;
  if (farmer.state === 'investigate' || farmer.state === 'eat' || farmer.state === 'confused' || farmer.state === 'pause') return false;
  return true;
}
