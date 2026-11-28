// All canvas drawing: the farm rooms, the turkey and its rescued line, the
// farmer, the oven and the carving knife, the HUD, the thought bubbles, and
// the title, pause, win and caught screens. Warm autumn palette throughout.
import { COLS, H, HUD_H, OBJECTIVES, PALETTE, ROOM_NAMES, ROWS, TILE, W } from './config.js';
import { formatTime, objectivesList } from './game.js';
import { knifePosition, heatZoneTiles, ovenFlare, tileCenter } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';
export const SCREEN_CAUGHT = 'caught';

const FLOORS = {
  coop: PALETTE.floorCoop,
  barn: PALETTE.floorBarn,
  kitchen: PALETTE.floorKitchen,
  shed: PALETTE.floorShed,
  gatehouse: PALETTE.floorGate,
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFeather(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#e8a33d' : '#5a4632';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.5, size, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#b57a1e' : '#3d2f22';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(0, size);
  ctx.stroke();
  ctx.restore();
}

// A turkey, drawn facing `facing` (1 right, -1 left), mid-step `phase`.
export function drawTurkey(ctx, x, y, scale, phase, body, dark, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  const bob = Math.sin(phase) * 1.5;
  // Tail fan.
  ctx.fillStyle = dark;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(-14, -8 + bob * 0.4, 5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2.5;
  const step = Math.sin(phase) * 4;
  ctx.beginPath();
  ctx.moveTo(-4, 8);
  ctx.lineTo(-4 + step, 15);
  ctx.moveTo(5, 8);
  ctx.lineTo(5 - step, 15);
  ctx.stroke();
  // Body.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0 + bob, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-2, 4 + bob, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-2, -1 + bob, 9, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(12, -12 + bob, 6, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(15, -20 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Beak and wattle.
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(20, -21 + bob);
  ctx.lineTo(27, -18 + bob);
  ctx.lineTo(20, -16 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(18, -13 + bob, 2.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(17, -22 + bob, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, farmer, time) {
  const { x, y } = farmer;
  const phase = farmer.walkPhase;
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(phase) * 1.5;
  // Pitchfork.
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16 * farmer.facing, 10);
  ctx.lineTo(20 * farmer.facing, -26 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo((20 + i * 4) * farmer.facing, -26 + bob);
    ctx.lineTo((20 + i * 4) * farmer.facing, -34 + bob);
    ctx.stroke();
  }
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 5;
  const step = Math.sin(phase) * 5;
  ctx.beginPath();
  ctx.moveTo(-5, 6);
  ctx.lineTo(-5 + step, 16);
  ctx.moveTo(6, 6);
  ctx.lineTo(6 - step, 16);
  ctx.stroke();
  // Body: overalls over a checked shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, -4 + bob * 0.5, 15, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-11, -8 + bob * 0.5, 22, 16);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-7, -8 + bob * 0.5, 3, 8);
  ctx.fillRect(4, -8 + bob * 0.5, 3, 8);
  // Head, beard, straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -24 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.ellipse(0, -17 + bob, 9, 6, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath();
  ctx.ellipse(0, -31 + bob, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -33 + bob, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, narrowed at the turkey.
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(-3.5, -25 + bob, 1.4, 0, Math.PI * 2);
  ctx.arc(3.5, -25 + bob, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBale(ctx, bale) {
  ctx.save();
  ctx.translate(bale.x, bale.y);
  ctx.fillStyle = PALETTE.straw;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b08a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#a37c22';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(14, -8);
  ctx.moveTo(-14, 8);
  ctx.lineTo(14, 8);
  ctx.stroke();
  ctx.restore();
}

function drawOven(ctx, col, row, time) {
  const x = col * TILE;
  const y = HUD_H + row * TILE;
  ctx.fillStyle = PALETTE.oven;
  roundRect(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 6);
  ctx.fill();
  ctx.fillStyle = '#3d2716';
  roundRect(ctx, x + 10, y + 14, TILE - 20, TILE - 24, 4);
  ctx.fill();
  const flicker = 0.7 + Math.sin(time * 9 + col) * 0.3;
  ctx.fillStyle = `rgba(255, 122, 26, ${0.55 + flicker * 0.3})`;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 34);
  ctx.quadraticCurveTo(x + 20, y + 16 + flicker * 4, x + 26, y + 30);
  ctx.quadraticCurveTo(x + 30, y + 36, x + 34, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7ead1';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', x + TILE / 2, y + 12);
}

function drawTable(ctx, col, row) {
  const x = col * TILE;
  const y = HUD_H + row * TILE;
  ctx.fillStyle = PALETTE.wood;
  roundRect(ctx, x + 2, y + 10, TILE - 4, TILE - 22, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x + 6, y + 32, 5, 12);
  ctx.fillRect(x + TILE - 11, y + 32, 5, 12);
}

function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.fillStyle = '#8a6a3b';
  roundRect(ctx, -22, -4, 16, 8, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.knife;
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo(20, -9);
  ctx.lineTo(24, 0);
  ctx.lineTo(20, 9);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.lineTo(18, -6);
  ctx.stroke();
  ctx.restore();
}

function drawCage(ctx, col, row, opened) {
  const c = tileCenter(col, row);
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(c.x + i * 9, c.y - 20);
    ctx.lineTo(c.x + i * 9, c.y + 18);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(c.x - 22, c.y - 20);
  ctx.lineTo(c.x + 22, c.y - 20);
  ctx.moveTo(c.x - 22, c.y + 18);
  ctx.lineTo(c.x + 22, c.y + 18);
  ctx.stroke();
  if (!opened) {
    drawTurkey(ctx, c.x, c.y + 2, 0.8, 0, '#c9a06a', '#8a6a3b', 1);
    ctx.fillStyle = '#f7ead1';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HELP!', c.x, c.y - 26);
  }
}

function drawCrate(ctx, col, row, opened, hasKey) {
  const x = col * TILE;
  const y = HUD_H + row * TILE;
  ctx.fillStyle = '#a97a3f';
  roundRect(ctx, x + 5, y + 6, TILE - 10, TILE - 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#7a5220';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 24);
  ctx.lineTo(x + TILE - 5, y + 24);
  ctx.stroke();
  if (!opened) {
    ctx.fillStyle = '#3d2f22';
    ctx.fillRect(x + TILE / 2 - 5, y + 14, 10, 12);
    ctx.fillStyle = hasKey ? '#e8c33d' : '#8a8a8a';
    ctx.beginPath();
    ctx.arc(x + TILE / 2, y + 18, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7ead1';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PADLOCKED', x + TILE / 2, y + TILE - 2);
  } else {
    drawTurkey(ctx, x + TILE / 2, y + TILE / 2 + 4, 0.8, 0, '#3a3230', '#241f1d', -1);
  }
}

function drawPen(ctx, col, row, opened) {
  const x = col * TILE;
  const y = HUD_H + row * TILE;
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 8);
  ctx.lineTo(x + TILE - 4, y + 8);
  ctx.moveTo(x + 4, y + TILE - 6);
  ctx.lineTo(x + TILE - 4, y + TILE - 6);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (const px of [x + 8, x + TILE / 2, x + TILE - 8]) {
    ctx.beginPath();
    ctx.moveTo(px, y + 6);
    ctx.lineTo(px, y + TILE - 4);
    ctx.stroke();
  }
  if (!opened) {
    drawTurkey(ctx, x + TILE / 2, y + TILE / 2 + 6, 0.85, 0, '#b98a4a', '#96682f', 1);
    ctx.fillStyle = '#f7ead1';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHHH…', x + TILE / 2, y + 2);
  }
}

function drawBell(ctx, col, row, rung) {
  const c = tileCenter(col, row);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(c.x - 3, c.y - 20, 6, 40);
  ctx.fillStyle = rung ? '#f2c14e' : '#d9a441';
  ctx.beginPath();
  ctx.moveTo(c.x - 12, c.y - 8);
  ctx.quadraticCurveTo(c.x, c.y - 26, c.x + 12, c.y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6a3b';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawLever(ctx, col, row, pulled) {
  const c = tileCenter(col, row);
  ctx.fillStyle = '#5a4632';
  roundRect(ctx, c.x - 14, c.y + 8, 28, 10, 3);
  ctx.fill();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y + 10);
  ctx.lineTo(c.x + (pulled ? 14 : -12), c.y - 18);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(c.x + (pulled ? 14 : -12), c.y - 18, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawSack(ctx, col, row, spilled) {
  const c = tileCenter(col, row);
  if (spilled) {
    ctx.fillStyle = '#e8c33d';
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.7;
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(a) * 18, c.y + 10 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b09a6a';
    ctx.beginPath();
    ctx.ellipse(c.x - 8, c.y - 2, 12, 8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#b09a6a';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 4, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a7648';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - 12, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a7648';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c.x - 12, c.y + 2);
  ctx.lineTo(c.x + 12, c.y + 2);
  ctx.stroke();
}

function drawKey(ctx, col, row, time) {
  const c = tileCenter(col, row);
  const bobY = Math.sin(time * 3) * 3;
  ctx.save();
  ctx.translate(c.x, c.y + bobY);
  ctx.strokeStyle = '#e8c33d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-6, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(16, 0);
  ctx.moveTo(12, 0);
  ctx.lineTo(12, 6);
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 6);
  ctx.stroke();
  ctx.restore();
}

function drawGate(ctx, col, row, open) {
  const x = col * TILE;
  const y = HUD_H + row * TILE;
  ctx.fillStyle = '#3d2f22';
  ctx.fillRect(x + TILE - 6, y, 6, TILE);
  ctx.strokeStyle = open ? '#7a8a99' : '#4a4a4a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10 + i * 9, y + 2);
    ctx.lineTo(x + 10 + i * 9, y + TILE - 2);
    ctx.stroke();
  }
  if (!open) {
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 12);
    ctx.lineTo(x + 40, y + 36);
    ctx.moveTo(x + 40, y + 12);
    ctx.lineTo(x + 8, y + 36);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#8fce62';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OPEN!', x + TILE / 2, y + 12);
  }
}

function drawDoor(ctx, col, row) {
  const x = col * TILE;
  const y = HUD_H + row * TILE;
  ctx.fillStyle = '#241a10';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  const horizontal = row === 0 || row === ROWS - 1;
  ctx.fillText(horizontal ? '▲' : col === 0 ? '◀' : '▶', x + TILE / 2, y + TILE / 2 + 5);
}

function drawRoom(ctx, game, time) {
  const state = game.state;
  const room = state.room;
  ctx.fillStyle = FLOORS[room] || PALETTE.floorBarn;
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
  // Checker floor tint.
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if ((col + row) % 2 === 0) ctx.fillRect(col * TILE, HUD_H + row * TILE, TILE, TILE);
    }
  }
  const grid = state.grids[room];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const ch = grid[row][col];
      if (ch === '#') {
        ctx.fillStyle = PALETTE.wall;
        ctx.fillRect(col * TILE, HUD_H + row * TILE, TILE, TILE);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(col * TILE, HUD_H + row * TILE, TILE, 4);
      } else if (ch === 'D') {
        drawDoor(ctx, col, row);
      } else if (ch === 'O') {
        drawOven(ctx, col, row, time);
      } else if (ch === '=') {
        drawTable(ctx, col, row);
      } else if (ch === 'X') {
        drawGate(ctx, col, row, state.leverPulled);
      }
    }
  }
  // Interactable props drawn over the floor.
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const ch = grid[row][col];
      if (ch === 'C') drawCage(ctx, col, row, state.cageOpen);
      else if (ch === 'T') drawCrate(ctx, col, row, state.crateOpen, game.hasKey);
      else if (ch === 'G') drawPen(ctx, col, row, state.penOpen);
      else if (ch === 'B') drawBell(ctx, col, row, state.bellRung);
      else if (ch === 'L') drawLever(ctx, col, row, state.leverPulled);
      else if (ch === 'S') drawSack(ctx, col, row, state.sackSpilled);
      else if (ch === '*') {
        if (!state.keyTaken) drawKey(ctx, col, row, time);
      }
    }
  }
  // The oven's heat zone: it flares in bursts, glowing orange while it burns.
  if (room === 'kitchen') {
    const flaring = ovenFlare(state.elapsed);
    for (const tile of heatZoneTiles()) {
      const x = tile.col * TILE;
      const y = HUD_H + tile.row * TILE;
      ctx.fillStyle = flaring ? `rgba(255, 122, 26, ${0.35 + Math.sin(time * 10) * 0.12})` : 'rgba(255, 150, 60, 0.10)';
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      if (flaring) {
        ctx.fillStyle = '#ff7a1a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HOT!', x + TILE / 2, y + TILE / 2 + 4);
      }
    }
  }
  // Corn kernels.
  ctx.fillStyle = '#e8c33d';
  for (const kernel of state.kernels) {
    if (kernel.taken || kernel.room !== room) continue;
    ctx.beginPath();
    ctx.arc(kernel.x, kernel.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hay bales.
  for (const bale of state.bales) {
    if (bale.room === room) drawBale(ctx, bale);
  }
  // The carving knife over the kitchen table.
  if (room === 'kitchen') drawKnife(ctx, knifePosition(state.elapsed));
}

function drawThoughtBubble(ctx, game) {
  const player = game.player;
  const text = game.prompt ? game.prompt.prompt : game.hint;
  if (!text) return;
  ctx.font = 'bold 13px sans-serif';
  const width = Math.min(340, ctx.measureText(text).width + 24);
  const x = Math.max(8, Math.min(W - width - 8, player.x - width / 2));
  const y = Math.max(HUD_H + 4, player.y - 78);
  ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
  roundRect(ctx, x, y, width, 30, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + width / 2 - 6, y + 30);
  ctx.lineTo(player.x, player.y - 26);
  ctx.lineTo(x + width / 2 + 6, y + 30);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
  ctx.fill();
  ctx.fillStyle = '#2e1d0e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + 15);
  ctx.textBaseline = 'alphabetic';
}

function drawHud(ctx, game) {
  const state = game.state;
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(0, HUD_H - 3, W, 3);
  // Feathers (lives).
  for (let i = 0; i < 3; i += 1) drawFeather(ctx, 28 + i * 26, 22, 11, i < game.feathers);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FEATHERS', 14, 50);
  // Stamina bar.
  ctx.fillStyle = '#5a4632';
  roundRect(ctx, 110, 12, 130, 14, 7);
  ctx.fill();
  ctx.fillStyle = game.player.sprinting ? '#f2c14e' : '#8fce62';
  const staminaW = 130 * (game.player.stamina / 100);
  if (staminaW > 2) {
    roundRect(ctx, 110, 12, staminaW, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('SPRINT (Shift)', 110, 42);
  // Room name and timer, centred.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(ROOM_NAMES[state.room] || state.room, W / 2, 24);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`⏱ ${formatTime(state.elapsed)}`, W / 2, 46);
  // Score, rescued, key — right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`SCORE ${state.score}`, W - 16, 24);
  ctx.font = 'bold 13px sans-serif';
  const rescued = `🐔 ${state.rescued}/3 rescued`;
  ctx.fillText(rescued, W - 16, 46);
  if (game.hasKey) {
    ctx.fillStyle = '#e8c33d';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('🔑 brass key', W - 150, 46);
  }
  // Farmer alert indicator.
  if (game.farmer.room === state.room) {
    ctx.fillStyle = '#ff6b4a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    const label = game.farmer.state === 'patrol' ? '⚠ FARMER NEARBY' : game.farmer.state === 'investigate' ? '🔔 farmer is distracted…' : game.farmer.state === 'eat' ? '🌽 farmer is eating…' : '💤 farmer is confused';
    ctx.fillText(label, 260, 30);
  }
}

function drawObjectives(ctx, game) {
  const list = objectivesList(game);
  const done = list.filter((o) => o.done).length;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(46, 29, 14, 0.85)';
  roundRect(ctx, 10, HUD_H + 8, 218, 30 + list.length * 20, 10);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`THE PLAN  ${done}/${list.length}`, 22, HUD_H + 28);
  ctx.font = '12px sans-serif';
  list.forEach((o, i) => {
    ctx.fillStyle = o.done ? '#8fce62' : PALETTE.hudText;
    ctx.fillText(`${o.done ? '✓' : '○'} ${o.text}`, 22, HUD_H + 50 + i * 20);
  });
  ctx.restore();
}

function drawWipe(ctx, wipe) {
  const progress = wipe.t / wipe.dur;
  const cover = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
  const height = (H - HUD_H) * cover;
  ctx.fillStyle = '#2e1d0e';
  ctx.fillRect(0, HUD_H, W, height / 2);
  ctx.fillRect(0, H - height / 2, W, height / 2);
  if (progress < 0.5) {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('creeeak…', W / 2, H / 2);
  }
}

function drawTitle(ctx, game, time) {
  ctx.fillStyle = '#f7ead1';
  ctx.fillRect(0, 0, W, H);
  // Autumn sky band and farm silhouette.
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(0, 0, W, 150);
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.arc(830, 70, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, 380, W, 160);
  ctx.fillStyle = '#6b4423';
  for (let i = 0; i < 8; i += 1) {
    ctx.fillRect(60 + i * 120, 340, 90, 60);
    ctx.beginPath();
    ctx.moveTo(50 + i * 120, 342);
    ctx.lineTo(105 + i * 120, 300);
    ctx.lineTo(160 + i * 120, 342);
    ctx.closePath();
    ctx.fill();
  }
  // Hero turkey.
  drawTurkey(ctx, 180, 300, 2.4, Math.sin(time * 2) * 0.6, PALETTE.turkey, PALETTE.turkeyDark, 1);
  drawTurkey(ctx, 250, 330, 1.1, Math.sin(time * 2 + 1) * 0.6, '#f2ede4', '#cfc8b8', -1);
  drawTurkey(ctx, 120, 340, 0.9, Math.sin(time * 2 + 2) * 0.6, '#3a3230', '#241f1d', 1);
  // Title text.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e1d0e';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE GREAT', W / 2 + 60, 92);
  ctx.fillText('TURKEY HEIST', W / 2 + 60, 148);
  ctx.fillStyle = '#7a4a22';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('A puzzle escape from the farm — before Thanksgiving dinner.', W / 2 + 60, 182);
  // How to play card.
  ctx.fillStyle = 'rgba(46, 29, 14, 0.92)';
  roundRect(ctx, 420, 210, 500, 200, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOW TO ESCAPE', 444, 238);
  ctx.font = '13px sans-serif';
  const lines = [
    'Move: WASD / arrows — Sprint: Shift (watch stamina)',
    'Interact: E (or click) — Pause: P — Mute: M',
    'Rescue 3 turkeys, find the brass key, ring the dinner bell,',
    'pull the gate lever — and dodge the farmer, the hot oven',
    'and the carving knife. Lose all 3 feathers and you are caught!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 444, 264 + i * 20));
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) ctx.fillText('▶  PRESS ENTER OR CLICK TO PLAY  ◀', W / 2, 460);
  ctx.fillStyle = '#7a4a22';
  ctx.font = '13px sans-serif';
  ctx.fillText('A turkey escape game for make.fun — every room is a puzzle.', W / 2, 500);
  if (game.bestScore > 0) {
    ctx.fillStyle = '#2e1d0e';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`Best escape so far: ${game.bestScore} points`, W / 2, 525);
  }
}

function drawEndPanel(ctx, game, won, time) {
  const state = game.state;
  ctx.fillStyle = 'rgba(20, 12, 5, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f7ead1';
  roundRect(ctx, W / 2 - 280, 70, 560, 400, 16);
  ctx.fill();
  ctx.strokeStyle = won ? '#8fce62' : '#c0392b';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#3d7a1e' : '#c0392b';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', W / 2, 140);
  ctx.fillStyle = '#2e1d0e';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(
    won
      ? 'Giblet the turkey slipped out the main gate — Thanksgiving is cancelled!'
      : game.caughtReason === 'farmer'
        ? 'The farmer caught you mid-sneak. The oven was already warm…'
        : 'Too many burns and nicks — the farm wins this round.',
    W / 2, 175,
  );
  if (won) {
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#e8a33d';
    ctx.fillText('★'.repeat(game.stars) + '☆'.repeat(3 - game.stars), W / 2, 215);
  }
  const rows = [
    ['Time', formatTime(state.elapsed)],
    ['Turkeys rescued', `${state.rescued} / 3`],
    ['Puzzles solved', `${state.puzzlesSolved} / ${OBJECTIVES.length}`],
    ['Feathers left', `${game.feathers} / 3`],
    ['Score', `${state.score}`],
  ];
  if (won) rows.push(['Time bonus', `+${game.winTimeBonus || 0}`]);
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    const y = 250 + i * 28;
    ctx.fillStyle = '#2e1d0e';
    ctx.fillText(row[0], W / 2 - 200, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7a4a22';
    ctx.fillText(row[1], W / 2 + 200, y);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 16px sans-serif';
  // The restart line is always shown: the end screen must read as a restart.
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', W / 2, 445);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 5, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f7ead1';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.font = '15px sans-serif';
  ctx.fillText('P / Esc to resume — R to restart', W / 2, H / 2 + 26);
}

export function render(ctx, game, time) {
  ctx.clearRect(0, 0, W, H);
  if (game.screen === SCREEN_TITLE) {
    drawTitle(ctx, game, time);
    return;
  }
  drawRoom(ctx, game, time);
  // Rescued line, then the farmer, then the hero turkey.
  for (const follower of game.followers.list) {
    if (follower.room === game.state.room) {
      drawTurkey(ctx, follower.x, follower.y, 0.8, follower.stepPhase, follower.color.body, follower.color.dark, game.player.facing);
    }
  }
  if (game.farmer.room === game.state.room) drawFarmer(ctx, game.farmer, time);
  const player = game.player;
  if (player.invuln <= 0 || Math.floor(time * 10) % 2 === 0) {
    drawTurkey(ctx, player.x, player.y, 1, player.stepPhase, PALETTE.turkey, PALETTE.turkeyDark, player.facing);
  }
  drawThoughtBubble(ctx, game);
  drawHud(ctx, game);
  drawObjectives(ctx, game);
  if (game.wipe) drawWipe(ctx, game.wipe);
  if (game.screen === SCREEN_PAUSE) drawPause(ctx);
  if (game.screen === SCREEN_WIN) drawEndPanel(ctx, game, true, time);
  if (game.screen === SCREEN_CAUGHT) drawEndPanel(ctx, game, false, time);
}
