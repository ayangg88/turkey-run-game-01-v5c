// The Great Turkey Heist — game state, rules and the update loop.
// Screens: title, play, pause, win, caught. The turkey escapes the farm by
// solving it: rescue three friends, find the brass key, ring the dinner bell,
// pull the gate lever, and slip out while the farmer is looking elsewhere.
import {
  BELL_SCORE, COLS, FEATHERS_MAX, HUD_H, KERNEL_SCORE, LEVER_SCORE,
  OBJECTIVES, RESCUE_SCORE, ROWS, SACK_SCORE, TILE,
} from './config.js';
import { sfx } from './audio.js';
import { createFarmer, farmerInvestigate, farmerWatchingPen, updateFarmer } from './farmer.js';
import { addFollower, createFollowers, snapFollowersToPlayer, updateFollowers } from './followers.js';
import { createPlayer, updatePlayer } from './player.js';
import {
  DOORS, createWorld, doorAt, doorOpenForPlayer, heatZoneTiles, knifePosition,
  ovenFlare, setTile, tileCenter,
} from './world.js';

export function createGame(seed) {
  const game = {
    seed,
    screen: 'title',
    state: createWorld(seed),
    player: createPlayer(),
    farmer: createFarmer(),
    followers: createFollowers(),
    feathers: FEATHERS_MAX,
    hasKey: false,
    objectivesDone: new Set(),
    wipe: null,
    hint: '',
    prompt: null,
    bestScore: 0,
    bestTime: null,
    muted: false,
    startAt: 0,
  };
  return game;
}

export function resetGame(game) {
  game.state = createWorld(game.seed);
  game.player = createPlayer();
  game.player.caughtByFarmer = false;
  game.farmer = createFarmer();
  game.followers = createFollowers();
  game.feathers = FEATHERS_MAX;
  game.hasKey = false;
  game.objectivesDone = new Set();
  game.wipe = null;
  game.hint = '';
  game.prompt = null;
  game.screen = 'play';
}

function completeObjective(game, id) {
  if (game.objectivesDone.has(id)) return;
  game.objectivesDone.add(id);
  game.state.puzzlesSolved += 1;
}

function rescueTurkey(game, kind, col, row) {
  const state = game.state;
  if (kind === 'cage') {
    state.cageOpen = true;
    setTile(state, 'coop', col, row, '.');
    completeObjective(game, 'rescue1');
  } else if (kind === 'crate') {
    state.crateOpen = true;
    setTile(state, 'shed', col, row, '.');
    completeObjective(game, 'rescue2');
  } else if (kind === 'pen') {
    state.penOpen = true;
    setTile(state, 'gatehouse', col, row, '.');
    completeObjective(game, 'rescue3');
  }
  state.rescued += 1;
  state.score += RESCUE_SCORE;
  addFollower(game.followers, game.player, state.room);
  sfx.gobble();
  game.hint = 'A friend joins the escape line!';
}

function hurtPlayer(game, fromX, fromY) {
  const player = game.player;
  if (player.invuln > 0 || player.hurtCooldown > 0) return;
  game.feathers -= 1;
  player.invuln = 1.6;
  player.hurtCooldown = 1.0;
  sfx.hurt();
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  player.x = Math.max(24, Math.min(936, player.x + (dx / dist) * 46));
  player.y = Math.max(HUD_H + 24, Math.min(HUD_H + 456, player.y + (dy / dist) * 46));
  if (game.feathers <= 0) endCaught(game, 'feathers');
}

function endCaught(game, reason) {
  game.screen = 'caught';
  game.caughtReason = reason;
  sfx.caught();
}

function endWin(game) {
  game.screen = 'win';
  completeObjective(game, 'escape');
  const state = game.state;
  const timeBonus = Math.max(0, Math.round((600 - state.elapsed) * 2));
  state.score += timeBonus + game.feathers * 50;
  game.winTimeBonus = timeBonus;
  game.stars = 1 + (state.rescued >= 3 ? 1 : 0) + (state.elapsed <= 300 && game.feathers >= 2 ? 1 : 0);
  if (state.score > game.bestScore) game.bestScore = state.score;
  if (game.bestTime === null || state.elapsed < game.bestTime) game.bestTime = state.elapsed;
  sfx.win();
}

// What can the turkey do right here? Returns {kind, x, y, prompt, locked}.
export function nearestInteractable(game) {
  const state = game.state;
  const player = game.player;
  const room = state.room;
  const spots = [];
  const add = (kind, col, row, prompt, locked) => {
    const c = tileCenter(col, row);
    spots.push({ kind, x: c.x, y: c.y, prompt, locked: !!locked });
  };
  if (room === 'coop' && !state.cageOpen) add('cage', 3, 2, 'Rescue the caged turkey [E]');
  if (room === 'coop' && !state.sackSpilled) add('sack', 3, 6, 'Knock over the corn sack [E]');
  if (room === 'kitchen' && !state.bellRung) add('bell', 2, 4, 'Ring the dinner bell [E]');
  if (room === 'shed' && !state.crateOpen) {
    add('crate', 3, 2, game.hasKey ? 'Unlock the crate [E]' : 'Padlocked — the brass key must open it', !game.hasKey);
  }
  if (room === 'gatehouse' && !state.penOpen) {
    const watched = farmerWatchingPen(state, game.farmer);
    add('pen', 3, 2, watched ? 'The farmer is watching the pen!' : 'Free the penned turkey [E]', watched);
  }
  if (room === 'gatehouse' && !state.leverPulled) add('lever', 7, 6, 'Pull the gate lever [E]');
  let best = null;
  let bestDist = 78;
  for (const spot of spots) {
    const dist = Math.hypot(spot.x - player.x, spot.y - player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = spot;
    }
  }
  return best;
}

function doInteract(game, spot) {
  const state = game.state;
  if (spot.locked) {
    sfx.thud();
    game.hint = spot.prompt;
    return;
  }
  if (spot.kind === 'cage') rescueTurkey(game, 'cage', 3, 2);
  else if (spot.kind === 'crate') rescueTurkey(game, 'crate', 3, 2);
  else if (spot.kind === 'pen') rescueTurkey(game, 'pen', 3, 2);
  else if (spot.kind === 'sack') {
    state.sackSpilled = true;
    state.score += SACK_SCORE;
    sfx.thud();
    game.hint = 'Corn everywhere! The farmer cannot resist it.';
    farmerInvestigate(game.farmer, state, 'coop', 3, 6, 'eat');
  } else if (spot.kind === 'bell') {
    state.bellRung = true;
    state.score += BELL_SCORE;
    completeObjective(game, 'bell');
    sfx.bell();
    game.hint = 'Dinner bell! The farmer hurries to the kitchen.';
    farmerInvestigate(game.farmer, state, 'kitchen', 2, 4, 'investigate');
  } else if (spot.kind === 'lever') {
    state.leverPulled = true;
    state.score += LEVER_SCORE;
    completeObjective(game, 'lever');
    sfx.lever();
    game.hint = 'The main gate clanks open — run for it!';
  }
}

function checkDoor(game) {
  const state = game.state;
  const player = game.player;
  const col = Math.floor(player.x / TILE);
  const row = Math.floor((player.y - HUD_H) / TILE);
  const door = doorAt(state, state.room, col, row);
  if (!door) return;
  const c = tileCenter(col, row);
  if (Math.abs(player.x - c.x) > 14 || Math.abs(player.y - c.y) > 14) return;
  if (door.gate) {
    if (state.leverPulled) {
      endWin(game);
    }
    return;
  }
  if (!doorOpenForPlayer(state, door)) {
    game.hint = door.rope
      ? 'Roped shut — the shed turkey knows this knot.'
      : 'Locked tight.';
    return;
  }
  const dest = tileCenter(door.toCol, door.toRow);
  game.wipe = { t: 0, dur: 0.45, room: door.to, x: dest.x, y: dest.y };
  sfx.creak();
}

function checkPickups(game) {
  const state = game.state;
  const player = game.player;
  for (const kernel of state.kernels) {
    if (kernel.taken || kernel.room !== state.room) continue;
    if (Math.hypot(kernel.x - player.x, kernel.y - player.y) < 26) {
      kernel.taken = true;
      state.score += KERNEL_SCORE;
      sfx.pickup();
    }
  }
  // The brass key sits on the kitchen table's edge, under the knife's path.
  if (!state.keyTaken && state.room === 'kitchen') {
    const key = tileCenter(11, 2);
    if (Math.hypot(key.x - player.x, key.y - player.y) < 28) {
      state.keyTaken = true;
      game.hasKey = true;
      completeObjective(game, 'key');
      sfx.key();
      game.hint = 'Brass key! It fits the shed crate’s padlock.';
    }
  }
}

function checkHazards(game) {
  const state = game.state;
  const player = game.player;
  if (player.hurtCooldown > 0 || player.invuln > 0) return;
  if (state.room === 'kitchen') {
    // The oven flares in bursts: its heat zone (the floor in front of it)
    // only burns while a flare is up — cross between flares.
    if (ovenFlare(state.elapsed)) {
      for (const tile of heatZoneTiles()) {
        const c = tileCenter(tile.col, tile.row);
        if (Math.abs(player.x - c.x) < 36 && Math.abs(player.y - c.y) < 36) {
          hurtPlayer(game, c.x, c.y - 40);
          game.hint = 'The oven flared! Cross in front of it only between bursts.';
          return;
        }
      }
    }
    const knife = knifePosition(state.elapsed);
    if (Math.abs(player.x - knife.x) < knife.w / 2 + 12 && Math.abs(player.y - knife.y) < knife.h / 2 + 12) {
      hurtPlayer(game, knife.x, knife.y);
      game.hint = 'The carving knife! Time your grab between its slides.';
    }
  }
}

function updateHint(game) {
  if (game.prompt) {
    game.hint = game.prompt.prompt;
    return;
  }
  const state = game.state;
  if (state.room === 'coop' && !state.cageOpen) {
    game.hint = 'Thanksgiving is coming — free your friend in the cage first.';
  } else if (state.room === 'barn' && state.rescued < 2) {
    game.hint = 'The farmer patrols here. The kitchen yard is north.';
  } else if (state.room === 'kitchen' && !state.keyTaken) {
    game.hint = 'Something brass glints by the table — mind the knife.';
  } else if (state.room === 'shed' && !state.crateOpen) {
    game.hint = game.hasKey ? 'Unlock the crate!' : 'Padlocked crate — find the brass key.';
  } else if (state.room === 'gatehouse' && !state.leverPulled) {
    game.hint = 'Pull the lever, then slip out the main gate.';
  } else {
    game.hint = '';
  }
}

// controls: {mx, my, sprint, interact, pause, restart, start}
export function updateGame(game, dt, controls) {
  if (game.screen === 'title') {
    if (controls.start) {
      resetGame(game);
    }
    return;
  }
  if (game.screen === 'win' || game.screen === 'caught') {
    if (controls.restart || controls.start) resetGame(game);
    return;
  }
  if (game.screen === 'pause') {
    if (controls.pause) game.screen = 'play';
    if (controls.restart) resetGame(game);
    return;
  }

  // Playing.
  if (controls.pause) {
    game.screen = 'pause';
    return;
  }
  const state = game.state;
  state.elapsed += dt;

  if (game.wipe) {
    game.wipe.t += dt;
    if (game.wipe.t >= game.wipe.dur / 2 && !game.wipe.switched) {
      game.wipe.switched = true;
      state.room = game.wipe.room;
      game.player.x = game.wipe.x;
      game.player.y = game.wipe.y;
      snapFollowersToPlayer(game.followers, game.player, state.room);
    }
    if (game.wipe.t >= game.wipe.dur) game.wipe = null;
    return;
  }

  updatePlayer(state, game.player, dt, controls.mx, controls.my, controls.sprint);
  updateFarmer(state, game.farmer, game.player, dt);
  updateFollowers(game.followers, game.player, state.room, dt);

  if (game.player.caughtByFarmer) {
    game.player.caughtByFarmer = false;
    game.feathers -= 1;
    game.player.invuln = 1.6;
    game.player.hurtCooldown = 1.0;
    sfx.hurt();
    game.hint = 'Caught by the farmer! He tosses you back — run!';
    const dx = game.player.x - game.farmer.x;
    const dy = game.player.y - game.farmer.y;
    const dist = Math.hypot(dx, dy) || 1;
    game.player.x = Math.max(24, Math.min(936, game.player.x + (dx / dist) * 60));
    game.player.y = Math.max(HUD_H + 24, Math.min(HUD_H + 456, game.player.y + (dy / dist) * 60));
    if (game.feathers <= 0) {
      endCaught(game, 'farmer');
      return;
    }
  }

  checkPickups(game);
  checkHazards(game);
  if (game.screen !== 'play') return;

  game.prompt = nearestInteractable(game);
  if (controls.interact && game.prompt) doInteract(game, game.prompt);
  updateHint(game);
  checkDoor(game);
}

export function objectivesList(game) {
  return OBJECTIVES.map((o) => ({ ...o, done: game.objectivesDone.has(o.id) }));
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
