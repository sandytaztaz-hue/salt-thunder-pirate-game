// input.js — keyboard helm, mouse aim, and the clickable bottom control bar.
// W/S raise and lower sail, A/D steer, mouse aims the cannons, click fires.

export const BAR_Y = 408;
export const BAR_H = 64;

// The seven controls of the bottom bar, laid out for the render module too.
export const BUTTONS = [
  { id: 'sail', label: 'SAIL', key: 'W/S', x: 16, w: 158 },
  { id: 'steer', label: 'STEER', key: 'A/D', x: 190, w: 158 },
  { id: 'aim', label: 'AIM', key: 'MOUSE', x: 364, w: 158 },
  { id: 'fire', label: 'FIRE', key: 'CLICK', x: 538, w: 158 },
  { id: 'repair', label: 'REPAIR', key: 'R', x: 712, w: 158 },
  { id: 'board', label: 'BOARD', key: 'E', x: 886, w: 158 },
  { id: 'pause', label: 'PAUSE', key: 'P', x: 1060, w: 158 },
].map((b) => ({ ...b, y: BAR_Y + 6, h: BAR_H - 12 }));

export function buttonAt(x, y) {
  for (const b of BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

export function attachInput(state, canvas, actions) {
  const keys = {};
  state.keys = keys;

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); actions.fire(); }
    if (e.code === 'KeyR') actions.repair();
    if (e.code === 'KeyE') actions.board();
    if (e.code === 'KeyP' || e.code === 'Escape') actions.togglePause();
    if (e.code === 'KeyM') actions.toggleMute();
    if (e.code === 'KeyW' || e.code === 'ArrowUp') actions.sailUp();
    if (e.code === 'KeyS' || e.code === 'ArrowDown') actions.sailDown();
    if (e.code === 'KeyA' || e.code === 'ArrowLeft' || e.code === 'KeyD' || e.code === 'ArrowRight') {
      state.helmTarget = null;
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    state.aim.x = p.x;
    state.aim.y = p.y;
    state.aim.active = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e);
    state.aim.x = p.x;
    state.aim.y = p.y;
    const b = buttonAt(p.x, p.y);
    if (b) {
      actions.pressButton(b.id);
      return;
    }
    actions.fire();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Helm input for one tick: -1 port, 0 steady, 1 starboard.
export function steerInput(state) {
  const k = state.keys || {};
  let s = 0;
  if (k.KeyA || k.ArrowLeft) s -= 1;
  if (k.KeyD || k.ArrowRight) s += 1;
  if (s !== 0) return s;
  if (state.helmTarget) {
    const p = state.player;
    const want = Math.atan2(state.helmTarget.y - p.y, state.helmTarget.x - p.x);
    let diff = ((want - p.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(diff) < 0.08) return 0;
    return diff > 0 ? 1 : -1;
  }
  return 0;
}
