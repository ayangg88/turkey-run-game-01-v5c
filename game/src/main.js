// The Great Turkey Heist — bootstrap and fixed-step loop.
// ?shot=start|play|end stages a screenshot scene; ?seed=N picks the seed.
import { H, STEP, W } from './config.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { createGame, nearestInteractable, updateGame } from './game.js';
import { attachInput, input } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot') || '';

const game = createGame(seed);
attachInput(canvas);
window.__game = game;
window.__stageShot = stageShot;

// Edge detection: pause, restart, start and mute fire once per press.
const prev = { pause: false, restart: false, start: false, mute: false };
function edge(name, current) {
  const fired = current && !prev[name];
  prev[name] = current;
  return fired;
}

function buildControls() {
  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const clicked = input.consumeClick();
  let interact = input.consumeInteract();
  let start = edge('start', input.start) || edge('start', clicked);
  const pause = edge('pause', input.pause);
  const restart = edge('restart', input.restart);
  if (edge('mute', input.mute)) {
    game.muted = toggleMute();
  }
  if (clicked && game.screen === 'play') {
    // Clicking a nearby interactable uses it, like pressing E.
    const prompt = nearestInteractable(game);
    if (prompt && Math.hypot(prompt.x - input.mouse.x, prompt.y - input.mouse.y) < 90) {
      interact = true;
    }
  }
  return { mx, my, sprint: input.sprint, interact, pause, restart, start };
}

if (shotName) {
  // Screenshot mode: stage the scene synchronously, draw one frozen frame.
  const note = document.getElementById('note');
  if (note) note.style.display = 'none';
  const staged = stageShot(shotName, game);
  const shotTime = shotName === 'start' ? 2 : game.state.elapsed;
  render(ctx, game, shotTime);
  document.title = `shot:${shotName} screen:${game.screen} staged:${JSON.stringify(staged)}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  let time = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      time += STEP;
      const controls = buildControls();
      if (controls.start || controls.restart || controls.interact || controls.pause) ensureAudio();
      updateGame(game, STEP, controls);
    }
    render(ctx, game, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
