// game.js — Salt & Thunder: Admiral Mara Voss and the sloop Kestrel hunt the
// treasure fleet before the storm closes in. The loop, the state, the win/lose.

import { drawSea, updateWind, updateStorm, updateWhirlpool } from './sea.js';
import { makeShip, updateShipPhysics, drawShip } from './ships.js';
import { drawAimArc, fireBroadside, updateProjectiles, drawProjectiles, aimAngle } from './cannons.js';
import { updateEnemyAI, updateGorm, drawGorm, spawnEnemy } from './ai.js';
import { repairShip, boardShip, checkWinLose, WIN_GOLD } from './crew.js';
import { attachInput, steerInput } from './input.js';
import { drawHUD, drawOverlay } from './render.js';
import { playSfx, toggleMute } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

export function newState() {
  return {
    time: 0,
    phase: 'play',
    shot: false,
    gold: 120,
    stormIn: 180,
    stormHere: false,
    stormDamage: 2,
    windDir: Math.PI / 4,
    windName: 'NW',
    windKt: 12,
    windTimer: 12,
    sail: 2,
    player: makeShip('kestrel', 150, 318, 0),
    enemies: [],
    scenery: [],
    gorm: { mode: 'hidden', timer: 18, x: 900, y: 300, hp: 3, tentacles: [], struck: false, done: false },
    balls: [],
    splashes: [],
    floats: [],
    whirlpool: { active: false, x: 640, y: 340 },
    rain: 0,
    aim: { x: 640, y: 280, active: false },
    aimMode: 'mouse',
    helmTarget: null,
    banner: 'PLUNDER 800 GOLD — THEN REACH TREASURE ISLE!',
    bannerTimer: 4,
    missions: { gorm: 'active', wreck: 'en route', isle: 'pending' },
    wreckLooted: false,
    tally: { broadside: 0, boarding: 0, wreck: 0, gorm: 0 },
    sunkCount: 0,
    boardedCount: 0,
    spawnTimer: 9,
    shake: 0,
    loseReason: '',
    stats: { shotsFired: 0, hits: 0 },
    keys: {},
  };
}

const state = newState();
window.__salt = state;

function resetGame() {
  const keys = state.keys;
  Object.assign(state, newState());
  state.keys = keys;
  state.enemies = [spawnEnemy(state, 'raider')];
}

state.enemies = [spawnEnemy(state, 'raider')];

const actions = {
  fire() {
    if (state.phase !== 'play') return;
    let tx = state.aim.x;
    let ty = state.aim.y;
    if (state.aimMode === 'auto') {
      const near = state.enemies.filter((e) => !e.crippled).sort((a, b) =>
        Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];
      if (near) { tx = near.x; ty = near.y; }
    }
    fireBroadside(state, state.player, tx, ty, playSfx);
  },
  repair() { repairShip(state, playSfx); },
  board() { boardShip(state, playSfx); },
  togglePause() {
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
  },
  toggleMute() { toggleMute(); },
  sailUp() { state.player.sail = Math.min(2, state.player.sail + 1); },
  sailDown() { state.player.sail = Math.max(0, state.player.sail - 1); },
  pressButton(id) {
    if (id === 'sail') state.player.sail = (state.player.sail + 1) % 3;
    else if (id === 'steer') state.helmTarget = { x: state.aim.x, y: state.aim.y };
    else if (id === 'aim') state.aimMode = state.aimMode === 'auto' ? 'mouse' : 'auto';
    else if (id === 'fire') actions.fire();
    else if (id === 'repair') actions.repair();
    else if (id === 'board') actions.board();
    else if (id === 'pause') actions.togglePause();
  },
};

attachInput(state, canvas, actions);

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && (state.phase === 'won' || state.phase === 'lost')) resetGame();
});

function update(dt) {
  state.time += dt;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  updateWind(state, dt);
  updateStorm(state, dt);
  updateWhirlpool(state, dt);
  const steer = steerInput(state);
  updateShipPhysics(state.player, state, dt, steer);
  updateEnemyAI(state, dt, playSfx);
  updateGorm(state, dt, playSfx);
  updateProjectiles(state, dt, playSfx);
  checkWinLose(state);
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }
  drawSea(ctx, state);
  drawAimArc(ctx, state);
  for (const s of state.scenery) drawShip(ctx, s.ship, state, s.scale, false);
  for (const e of state.enemies) drawShip(ctx, e, state);
  drawShip(ctx, state.player, state);
  drawGorm(ctx, state);
  drawProjectiles(ctx, state);
  drawHUD(ctx, state);
  drawOverlay(ctx, state);
  ctx.restore();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (state.phase === 'play' && !state.shot) update(dt);
  render();
  requestAnimationFrame(loop);
}

const shotName = params.get('shot');
if (shotName) {
  setupShot(state, shotName);
  state.shot = true;
}
requestAnimationFrame(loop);

if (params.get('selftest') === '1') runSelfTest();

function runSelfTest() {
  const out = [];
  const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail: detail || '' });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const report = () => {
    const el = document.getElementById('selftest');
    el.hidden = false;
    el.textContent = JSON.stringify(out);
    document.title = 'SELFTEST DONE';
  };
  window.addEventListener('error', (e) => out.push({ name: 'window-error', ok: false, detail: String(e.message) }));
  (async () => {
    try {
      check('starts-in-play', state.phase === 'play', state.phase);
      check('starts-with-gold', state.gold === 120, `gold=${state.gold}`);
      check('starts-with-enemy', state.enemies.length >= 1, `enemies=${state.enemies.length}`);
      // Steering answers the helm.
      const a0 = state.player.angle;
      state.keys.KeyD = true;
      await sleep(600);
      state.keys.KeyD = false;
      check('steer-turns-ship', Math.abs(state.player.angle - a0) > 0.1, `dAngle=${(state.player.angle - a0).toFixed(2)}`);
      // Sailing builds speed with the wind.
      state.player.sail = 2;
      await sleep(900);
      check('sail-builds-speed', state.player.speed > 5, `speed=${state.player.speed.toFixed(1)}`);
      // Firing spends a ball and puts shot in the air.
      const balls0 = state.player.balls;
      state.aim = { x: state.enemies[0].x, y: state.enemies[0].y, active: true };
      actions.fire();
      check('fire-spends-ball', state.player.balls === balls0 - 1, `balls=${state.player.balls}`);
      check('fire-creates-shot', state.balls.length === 3, `projectiles=${state.balls.length}`);
      // The enemy closes in and fires back.
      const e = state.enemies[0];
      e.x = state.player.x + 180;
      e.y = state.player.y + 40;
      e.reload = 0;
      const before = state.balls.length;
      await sleep(1500);
      check('enemy-fires-back', state.balls.length > before || state.stats.shotsFired > 1, `projectiles=${state.balls.length}`);
      // A hit on the enemy hurts its hull.
      const hull0 = e.hull;
      state.balls.push({ x: e.x, y: e.y, vx: 0, vy: 0, from: 'kestrel', life: 1 });
      await sleep(300);
      check('hit-damages-enemy', e.hull < hull0, `hull ${hull0} -> ${e.hull}`);
      // Boarding a crippled ship pays out.
      e.hull = 0;
      e.crippled = true;
      e.x = state.player.x + 60;
      e.y = state.player.y + 20;
      const gold0 = state.gold;
      actions.board();
      check('boarding-pays-gold', state.gold > gold0, `gold ${gold0} -> ${state.gold}`);
      // The wreck pays out too.
      state.player.x = 782;
      state.player.y = 306;
      const gold1 = state.gold;
      actions.board();
      check('wreck-loot-pays', state.gold > gold1 && state.wreckLooted, `gold ${gold1} -> ${state.gold}`);
      // Win is reachable: 800 gold at Treasure Isle.
      state.gold = 820;
      state.player.x = 1152;
      state.player.y = 292;
      checkWinLose(state);
      check('win-reachable', state.phase === 'won', state.phase);
      // Lose is reachable: hull gone.
      resetGame();
      state.player.hull = 0;
      checkWinLose(state);
      check('lose-reachable', state.phase === 'lost', state.phase);
      resetGame();
      check('reset-works', state.phase === 'play' && state.gold === 120, state.phase);
    } catch (err) {
      out.push({ name: 'selftest-crash', ok: false, detail: String(err && err.message) });
    }
    report();
  })();
}
