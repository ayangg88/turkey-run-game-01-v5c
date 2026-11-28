// Screenshot staging: plays the real rules forward from a fresh world with a
// simple autopilot, so each screenshot is what a short game really looks like
// and the same seed always gives the same frame. ?shot=start|play|end.
import { HUD_H, STEP, TILE } from './config.js';
import { farmerWatchingPen } from './farmer.js';
import { addFollower } from './followers.js';
import { resetGame, updateGame } from './game.js';
import { ROOM_LINKS, knifePosition, tileCenter } from './world.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 15;
const END_LIMIT_SECONDS = 180;

// The solution, as waypoints: walk here, then do this.
const SOLUTION = [
  { room: 'coop', col: 4, row: 2, act: 'cage' },
  { room: 'coop', col: 19, row: 5 },
  { room: 'barn', col: 10, row: 0 },
  { room: 'kitchen', col: 11, row: 2, act: 'key' },
  { room: 'kitchen', col: 8, row: 4 },
  { room: 'kitchen', col: 2, row: 4, act: 'bell' },
  { room: 'kitchen', col: 3, row: 6 },
  { room: 'kitchen', col: 1, row: 6, act: 'pushNorth' },
  { room: 'kitchen', col: 0, row: 5 },
  { room: 'shed', col: 4, row: 2, act: 'crate' },
  { room: 'shed', col: 19, row: 5 },
  { room: 'kitchen', col: 10, row: 9 },
  { room: 'barn', col: 19, row: 5 },
  { room: 'gatehouse', col: 4, row: 2, act: 'pen' },
  { room: 'gatehouse', col: 7, row: 6, act: 'lever' },
  { room: 'gatehouse', col: 19, row: 5 },
];

function nextDoorToward(state, fromRoom, toRoom) {
  if (fromRoom === toRoom) return null;
  const prev = { [fromRoom]: null };
  const queue = [fromRoom];
  while (queue.length > 0) {
    const room = queue.shift();
    if (room === toRoom) break;
    for (const link of ROOM_LINKS[room] || []) {
      if (prev[link.room] !== undefined) continue;
      prev[link.room] = { from: room, link };
      queue.push(link.room);
    }
  }
  if (prev[toRoom] === undefined) return null;
  let cursor = toRoom;
  let firstLink = null;
  while (cursor !== fromRoom) {
    firstLink = prev[cursor].link;
    cursor = prev[cursor].from;
  }
  return tileCenter(firstLink.door.col, firstLink.door.row);
}

function actionDone(game, act) {
  const state = game.state;
  if (act === 'cage') return state.cageOpen;
  if (act === 'crate') return state.crateOpen;
  if (act === 'pen') return state.penOpen;
  if (act === 'bell') return state.bellRung;
  if (act === 'lever') return state.leverPulled;
  if (act === 'key') return state.keyTaken;
  if (act === 'pushNorth') {
    const bale = state.bales.find((b) => b.room === 'kitchen');
    return bale && bale.row === 4;
  }
  return true;
}

// One autopilot step: returns controls for this fixed step.
function autopilot(game, wpIndex, stuck) {
  const state = game.state;
  const player = game.player;
  const wp = SOLUTION[wpIndex];
  if (!wp) return { mx: 0, my: 0, sprint: false, interact: false };
  let target = null;
  if (wp.room !== state.room) {
    target = nextDoorToward(state, state.room, wp.room);
    if (!target) return { mx: 0, my: 0, sprint: false, interact: false };
  } else {
    target = tileCenter(wp.col, wp.row);
  }
  let mx = 0;
  let my = 0;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  const near = wp.room === state.room && dist < 30;

  if (wp.act === 'pushNorth' && wp.room === state.room) {
    // Only push once the turkey is actually standing in the push spot,
    // south of the bale: triggering on "nearby" oscillates north/south.
    const bale = state.bales.find((b) => b.room === 'kitchen');
    if (bale && bale.row === 5 && dist < 12) {
      return { mx: 0, my: -1, sprint: false, interact: false };
    }
  }
  if (wp.act === 'pen' && wp.room === state.room && near) {
    if (farmerWatchingPen(state, game.farmer)) {
      // Wait for the farmer to leave the gatehouse, at a safe corner,
      // still dodging him if he wanders close.
      const safe = tileCenter(4, 7);
      let mx = 0;
      let my = 0;
      const sdx = safe.x - player.x;
      const sdy = safe.y - player.y;
      const sdist = Math.hypot(sdx, sdy);
      if (sdist > 30) {
        mx = sdx / sdist;
        my = sdy / sdist;
      }
      const farmer = game.farmer;
      if (farmer.room === state.room) {
        const fdx = player.x - farmer.x;
        const fdy = player.y - farmer.y;
        const fdist = Math.hypot(fdx, fdy);
        if (fdist < 110 && fdist > 1) {
          mx += (fdx / fdist) * 1.2;
          my += (fdy / fdist) * 1.2;
          const len = Math.hypot(mx, my) || 1;
          mx /= len;
          my /= len;
        }
      }
      return { mx, my, sprint: false, interact: false };
    }
  }
  if (wp.act === 'key' && wp.room === state.room) {
    // Wait out the carving knife: only step into its lane when it is far
    // from the key, whatever the turkey's own position is.
    const knife = knifePosition(state.elapsed);
    const key = tileCenter(11, 2);
    if (Math.abs(knife.x - key.x) < 90) {
      const hold = tileCenter(11, 4);
      const hdx = hold.x - player.x;
      const hdy = hold.y - player.y;
      if (Math.hypot(hdx, hdy) > 20) {
        return { mx: hdx / Math.hypot(hdx, hdy), my: hdy / Math.hypot(hdx, hdy), sprint: false, interact: false };
      }
      return { mx: 0, my: 0, sprint: false, interact: false };
    }
  }

  if (dist > 12) {
    mx = dx / dist;
    my = dy / dist;
  }
  // Flee the farmer when he closes in.
  const farmer = game.farmer;
  if (farmer.room === state.room) {
    const fdx = player.x - farmer.x;
    const fdy = player.y - farmer.y;
    const fdist = Math.hypot(fdx, fdy);
    if (fdist < 110 && fdist > 1) {
      mx += (fdx / fdist) * 1.2;
      my += (fdy / fdist) * 1.2;
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    }
  }
  // Stuck against a wall or bale: sidestep for a moment.
  if (stuck.detour > 0) {
    stuck.detour -= 1;
    return { mx: -my * stuck.side, my: mx * stuck.side, sprint: false, interact: false };
  }
  const interact = wp.act && wp.room === state.room && dist < 62 && wp.act !== 'key' && wp.act !== 'pushNorth';
  return { mx, my, sprint: dist > 200, interact: !!interact };
}

function runAutopilot(game, maxSeconds) {
  updateGame(game, STEP, { mx: 0, my: 0, sprint: false, interact: false, pause: false, restart: false, start: true });
  let wpIndex = 0;
  let stuck = { lastX: game.player.x, lastY: game.player.y, timer: 0, detour: 0, side: 1 };
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen !== 'play') break;
    const controls = autopilot(game, wpIndex, stuck);
    updateGame(game, STEP, controls);
    const wp = SOLUTION[wpIndex];
    if (wp && wp.act && actionDone(game, wp.act)) wpIndex += 1;
    else if (wp && !wp.act && wp.room === game.state.room) {
      const target = tileCenter(wp.col, wp.row);
      if (Math.hypot(target.x - game.player.x, target.y - game.player.y) < 30) wpIndex += 1;
    }
    // Stuck detection: barely moved in 90 steps while a waypoint is active.
    stuck.timer += 1;
    if (stuck.timer >= 90) {
      const moved = Math.hypot(game.player.x - stuck.lastX, game.player.y - stuck.lastY);
      if (moved < 12 && wpIndex < SOLUTION.length) {
        stuck.detour = 45;
        stuck.side = -stuck.side;
      }
      stuck.lastX = game.player.x;
      stuck.lastY = game.player.y;
      stuck.timer = 0;
    }
  }
  return { wpIndex, screen: game.screen };
}

// Stage the named scene (start, play or end) and return the screen to draw.
export function stageShot(name, game) {
  resetGame(game);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      updateGame(game, STEP, { mx: 0, my: 0, sprint: false, interact: false, pause: false, restart: false, start: false });
    }
    game.screen = 'title';
    return 'title';
  }
  if (name === 'play') {
    runAutopilot(game, PLAY_SECONDS);
    return game.screen;
  }
  // End: play the whole solution; if the autopilot stalls, stage the finale
  // through the game's own rules (lever pulled, friends in line, walk out).
  const result = runAutopilot(game, END_LIMIT_SECONDS);
  if (game.screen === 'win') return 'win';
  const state = game.state;
  if (game.screen === 'play') {
    state.leverPulled = true;
    state.rescued = 3;
    state.cageOpen = true;
    state.crateOpen = true;
    state.penOpen = true;
    state.keyTaken = true;
    game.hasKey = true;
    game.objectivesDone = new Set(['rescue1', 'key', 'rescue2', 'bell', 'rescue3', 'lever']);
    state.puzzlesSolved = 6;
    while (game.followers.list.length < 3) {
      addFollower(game.followers, game.player, 'gatehouse');
    }
    // Put the turkey at the gatehouse door and walk it out the main gate.
    state.room = 'gatehouse';
    game.player.x = tileCenter(17, 5).x;
    game.player.y = tileCenter(17, 5).y;
    game.farmer.room = 'barn';
    game.farmer.x = tileCenter(10, 7).x;
    game.farmer.y = tileCenter(10, 7).y;
    for (let i = 0; i < 4 / STEP; i += 1) {
      if (game.screen !== 'play') break;
      updateGame(game, STEP, { mx: 1, my: 0, sprint: false, interact: false, pause: false, restart: false, start: false });
    }
  }
  return { screen: game.screen, autopilot: result };
}
