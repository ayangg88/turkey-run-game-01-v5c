// The player turkey: movement, wall sliding, stamina sprinting, and
// pushing hay bales one tile at a time.
import { HUD_H, PLAYER_RADIUS, PLAYER_SPRINT, PLAYER_WALK, STAMINA_DRAIN, STAMINA_MAX, STAMINA_REGEN, TILE } from './config.js';
import { baleAt, isSolidTile, tileAt } from './world.js';

export function createPlayer() {
  return {
    x: 3 * TILE + 24,
    y: HUD_H + 7 * TILE + 24,
    vx: 0,
    vy: 0,
    facing: 1,
    moving: false,
    sprinting: false,
    stamina: STAMINA_MAX,
    stepPhase: 0,
    invuln: 0,
    hurtCooldown: 0,
  };
}

function rectHitsSolid(state, room, x, y) {
  const r = PLAYER_RADIUS - 2;
  const points = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
    [x, y - r], [x, y + r], [x - r, y], [x + r, y],
  ];
  for (const [px, py] of points) {
    const col = Math.floor(px / TILE);
    const row = Math.floor((py - HUD_H) / TILE);
    if (isSolidTile(state, room, col, row)) return true;
  }
  return false;
}

function baleHits(x, y, bale) {
  return Math.abs(x - bale.x) < TILE - 6 && Math.abs(y - bale.y) < TILE - 6;
}

// Try to push a bale one tile in the direction the player is moving.
// Returns true when the push is legal (the tile beyond is open floor).
export function tryPushBale(state, room, bale, dx, dy) {
  if (Math.abs(bale.x - bale.tx) > 1 || Math.abs(bale.y - bale.ty) > 1) return false;
  const stepX = dx > 0.4 ? 1 : dx < -0.4 ? -1 : 0;
  const stepY = dy > 0.4 ? 1 : dy < -0.4 ? -1 : 0;
  if (stepX !== 0 && stepY !== 0) return false;
  const nextCol = bale.col + stepX;
  const nextRow = bale.row + stepY;
  if (isSolidTile(state, room, nextCol, nextRow)) return false;
  // A bale must never be pushed onto a door or the main gate: there is no
  // room to stand behind it there, so it would wedge the door shut forever.
  const nextTile = tileAt(state, room, nextCol, nextRow);
  if (nextTile === 'D' || nextTile === 'X') return false;
  if (baleAt(state, room, nextCol, nextRow)) return false;
  bale.col = nextCol;
  bale.row = nextRow;
  bale.tx = nextCol * TILE + TILE / 2;
  bale.ty = HUD_H + nextRow * TILE + TILE / 2;
  return true;
}

export function updatePlayer(state, player, dt, moveX, moveY, wantSprint) {
  const speed = wantSprint && player.stamina > 1 ? PLAYER_SPRINT : PLAYER_WALK;
  player.sprinting = wantSprint && player.stamina > 1 && (moveX !== 0 || moveY !== 0);
  if (player.sprinting) {
    player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN * dt);
  } else {
    player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN * dt);
  }
  if (player.invuln > 0) player.invuln -= dt;
  if (player.hurtCooldown > 0) player.hurtCooldown -= dt;

  const len = Math.hypot(moveX, moveY);
  const nx = len > 0 ? moveX / len : 0;
  const ny = len > 0 ? moveY / len : 0;
  player.moving = len > 0;
  if (moveX !== 0) player.facing = moveX > 0 ? 1 : -1;
  const step = speed * dt;

  // Axis-separated movement so the turkey slides along walls.
  let nextX = player.x + nx * step;
  if (!rectHitsSolid(state, state.room, nextX, player.y)) {
    const bale = state.bales.find((b) => b.room === state.room && baleHits(nextX, player.y, b));
    if (!bale || tryPushBale(state, state.room, bale, nx, 0)) player.x = nextX;
  }
  let nextY = player.y + ny * step;
  if (!rectHitsSolid(state, state.room, player.x, nextY)) {
    const bale = state.bales.find((b) => b.room === state.room && baleHits(player.x, nextY, b));
    if (!bale || tryPushBale(state, state.room, bale, 0, ny)) player.y = nextY;
  }
  if (player.moving) player.stepPhase += dt * (player.sprinting ? 13 : 9);

  // Bales glide toward their target tile.
  for (const bale of state.bales) {
    const dx = bale.tx - bale.x;
    const dy = bale.ty - bale.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.5) {
      const glide = Math.min(dist, 150 * dt);
      bale.x += (dx / dist) * glide;
      bale.y += (dy / dist) * glide;
    }
  }
}
