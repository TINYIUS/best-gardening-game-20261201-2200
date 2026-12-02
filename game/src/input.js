// Keyboard and mouse input, translated into game actions. The mouse position
// is kept in canvas coordinates so the renderer can draw the tool in hand.
export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const input = {
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    clicked: false,
    actions: ACTION_NONE,
    keys: new Set(),
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const at = toCanvas(event);
    input.mouseX = at.x;
    input.mouseY = at.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const at = toCanvas(event);
    input.mouseX = at.x;
    input.mouseY = at.y;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.key.toLowerCase());
    if (event.key === 'Enter' || event.key === ' ') {
      input.actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key.toLowerCase() === 'p' || event.key === 'Escape') {
      input.actions |= ACTION_PAUSE;
    } else if (event.key.toLowerCase() === 'm') {
      input.actions |= ACTION_MUTE;
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  return input;
}

/** Actions raised since the last call, then cleared. */
export function takeActions(input) {
  const actions = input.actions;
  input.actions = ACTION_NONE;
  return actions;
}

/** A mouse click since the last call, then cleared. Returns canvas coords or null. */
export function takeClick(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  return { x: input.mouseX, y: input.mouseY };
}

/** A key pressed since the last call, then cleared. */
export function takeKey(input, key) {
  if (!input.keys.has(key)) return false;
  input.keys.delete(key);
  return true;
}
