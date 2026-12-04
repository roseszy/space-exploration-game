// Keyboard and mouse input for EMBERFALL. One job: turn raw DOM events
// into a small, testable state the game loop reads each fixed step.
// `pressed` is edge-triggered and cleared by the loop after every step.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, clickedX: 0, clickedY: 0 },
  };

  const KEY_ALIASES = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    KeyM: 'map', KeyE: 'scan', KeyF: 'interact', KeyT: 'trade', KeyB: 'launch',
    KeyG: 'gate', KeyP: 'pause', KeyR: 'restart', Enter: 'confirm', Space: 'mine',
    Escape: 'escape',
    Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5', Digit6: '6', Digit7: '7',
    Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4', Numpad5: '5', Numpad6: '6', Numpad7: '7',
  };

  function onKeyDown(event) {
    const name = KEY_ALIASES[event.code] ?? KEY_ALIASES[event.key] ?? event.key.toLowerCase();
    if (name === 'up' || name === 'down' || name === 'left' || name === 'right' || name === 'mine') {
      event.preventDefault();
    }
    if (!input.keys.has(name)) input.pressed.add(name);
    input.keys.add(name);
  }
  function onKeyUp(event) {
    const name = KEY_ALIASES[event.code] ?? KEY_ALIASES[event.key] ?? event.key.toLowerCase();
    input.keys.delete(name);
  }
  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  function onMouseMove(event) {
    const p = canvasPos(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  }
  function onMouseDown(event) {
    const p = canvasPos(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.clickedX = p.x;
    input.mouse.clickedY = p.y;
  }
  function onMouseUp() {
    input.mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // The loop calls this after each fixed step so a press is seen exactly once.
  input.endStep = function endStep() {
    input.pressed.clear();
    input.mouse.clicked = false;
  };
  input.isDown = function isDown(name) {
    return input.keys.has(name);
  };
  input.wasPressed = function wasPressed(name) {
    return input.pressed.has(name);
  };
  return input;
}
