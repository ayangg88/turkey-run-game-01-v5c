// Keyboard and mouse input. Keys are tracked by code; the game reads axes
// (left/right/up/down), sprint, interact, pause and restart from here.
const keys = new Set();
let mouse = { x: 0, y: 0, clicked: false };
let interactPressed = false;
let anyPressed = false;

export const input = {
  get left() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
  get right() { return keys.has('ArrowRight') || keys.has('KeyD'); },
  get up() { return keys.has('ArrowUp') || keys.has('KeyW'); },
  get down() { return keys.has('ArrowDown') || keys.has('KeyS'); },
  get sprint() { return keys.has('ShiftLeft') || keys.has('ShiftRight'); },
  get pause() { return keys.has('KeyP') || keys.has('Escape'); },
  get restart() { return keys.has('KeyR'); },
  get start() { return keys.has('Enter') || keys.has('Space'); },
  get mute() { return keys.has('KeyM'); },
  get mouse() { return mouse; },
  consumeInteract() {
    const value = interactPressed;
    interactPressed = false;
    return value;
  },
  consumeClick() {
    const value = mouse.clicked;
    mouse.clicked = false;
    return value;
  },
  consumeAny() {
    const value = anyPressed;
    anyPressed = false;
    return value;
  },
  clear() {
    keys.clear();
    interactPressed = false;
    anyPressed = false;
    mouse.clicked = false;
  },
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) interactPressed = true;
    if (!event.repeat) anyPressed = true;
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
      clicked: mouse.clicked,
    };
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
      clicked: true,
    };
    anyPressed = true;
    event.preventDefault();
  });
}
