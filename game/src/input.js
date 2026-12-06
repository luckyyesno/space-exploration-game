// input.js — the keyboard and mouse, read as state. The game asks each frame
// "is thrust held?" and "was launch just pressed?" rather than reacting to
// events, which keeps the flight model in ship.js free of listeners. Keys the
// game uses are swallowed so the page never scrolls under the player.

const GAME_KEYS = new Set([
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ',
  'w', 'a', 's', 'd', 'e', 'q', 'shift', 'enter', 'r', 'm',
]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  const keyName = (event) => (event.key === ' ' ? ' ' : event.key.toLowerCase());

  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if (GAME_KEYS.has(name)) event.preventDefault();
    if (!event.repeat) pressed.add(name);
    held.add(name);
  });
  window.addEventListener('keyup', (event) => held.delete(keyName(event)));
  window.addEventListener('blur', () => held.clear());

  const trackMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    mouse,
    isHeld: (...names) => names.some((name) => held.has(name)),
    wasPressed: (...names) => names.some((name) => pressed.has(name)),
    // Called once at the end of each frame: a press lives for exactly one.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
