// cannons.js — the cannon arc on the water, broadsides, splashes and hull damage.
// Aim with the mouse: a dashed arc shows where the balls will fly.

import { addFloat } from './sea.js';

export const CANNON_RANGE = 280;
export const CANNON_SPREAD = 0.42;
export const RELOAD_TIME = 1.2;

export function aimAngle(state) {
  const p = state.player;
  return Math.atan2(state.aim.y - p.y, state.aim.x - p.x);
}

export function drawAimArc(ctx, state) {
  const p = state.player;
  if (state.phase !== 'play' || p.sail === 0) return;
  const a = aimAngle(state);
  const dist = Math.min(CANNON_RANGE, Math.hypot(state.aim.x - p.x, state.aim.y - p.y));
  ctx.save();
  ctx.translate(p.x, p.y);
  // Range sector on the water.
  ctx.fillStyle = 'rgba(244,197,66,0.13)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, CANNON_RANGE, a - CANNON_SPREAD, a + CANNON_SPREAD);
  ctx.closePath();
  ctx.fill();
  // Dashed arc edge + dotted centre line.
  ctx.strokeStyle = '#f4c542';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, CANNON_RANGE, a - CANNON_SPREAD, a + CANNON_SPREAD);
  ctx.stroke();
  ctx.setLineDash([2, 9]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(a) * dist, Math.sin(a) * dist);
  ctx.stroke();
  ctx.setLineDash([]);
  // Reticle where the mouse points.
  ctx.strokeStyle = '#ff5a3c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * dist - 20, Math.sin(a) * dist);
  ctx.lineTo(Math.cos(a) * dist + 20, Math.sin(a) * dist);
  ctx.moveTo(Math.cos(a) * dist, Math.sin(a) * dist - 20);
  ctx.lineTo(Math.cos(a) * dist, Math.sin(a) * dist + 20);
  ctx.stroke();
  ctx.restore();
  // Reload bar below the ship, under its health bar.
  if (p.reload > 0) {
    const w = 70;
    ctx.fillStyle = 'rgba(20,16,10,0.8)';
    ctx.fillRect(p.x - w / 2, p.y + 62, w, 7);
    ctx.fillStyle = '#f4c542';
    ctx.fillRect(p.x - w / 2, p.y + 62, w * (1 - p.reload / RELOAD_TIME), 7);
  }
}

export function fireBroadside(state, ship, tx, ty, sfx) {
  if (ship.reload > 0) return false;
  if (ship.kind === 'kestrel' && state.player.balls <= 0) {
    state.banner = 'OUT OF CANNONBALLS — BOARD A SHIP OR LOOT THE WRECK!';
    state.bannerTimer = 2.5;
    return false;
  }
  ship.reload = RELOAD_TIME;
  ship.smokeTimer = 0.9;
  if (ship.kind === 'kestrel') state.player.balls -= 1;
  const base = Math.atan2(ty - ship.y, tx - ship.x);
  for (let i = -1; i <= 1; i++) {
    const a = base + i * 0.09 + (Math.random() - 0.5) * 0.05;
    const speed = 430 + Math.random() * 40;
    state.balls.push({
      x: ship.x + Math.cos(base) * 64,
      y: ship.y + Math.sin(base) * 64,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      from: ship.kind,
      life: 1.1,
    });
  }
  state.stats.shotsFired += 1;
  if (sfx) sfx('cannon');
  return true;
}

function hitShip(state, ball, ship) {
  const d = Math.hypot(ball.x - ship.x, ball.y - ship.y);
  return d < 78;
}

function damageShip(state, ship, amount, sfx) {
  ship.hull = Math.max(0, ship.hull - amount);
  state.stats.hits += 1;
  if (ship.kind === 'kestrel') {
    state.shake = 0.5;
    if (Math.random() < 0.35 && ship.crew > 0) {
      ship.crew -= 1;
      addFloat(state, ship.x, ship.y - 60, '-1 CREW', '#ff8a7a');
    }
    if (sfx) sfx('hit');
  } else {
    addFloat(state, ship.x, ship.y - 60, `HIT! -${amount} HULL`, '#ffd23c');
    if (sfx) sfx('enemyHit');
  }
  if (ship.hull <= 0 && !ship.crippled) {
    ship.crippled = true;
    ship.sail = 0;
    if (ship.kind !== 'kestrel') {
      state.sunkCount += 1;
      state.gold += 60;
      state.tally.broadside += 60;
      addFloat(state, ship.x, ship.y - 80, 'CRIPPLED! +60 GOLD', '#ffd23c');
      state.banner = `${ship.name} CRIPPLED — SAIL CLOSE AND PRESS E TO BOARD!`;
      state.bannerTimer = 3;
    }
  }
}

export function updateProjectiles(state, dt, sfx) {
  for (const ball of state.balls) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.life -= dt;
  }
  const kept = [];
  for (const ball of state.balls) {
    let spent = ball.life <= 0;
    if (!spent) {
      // Gorm's tentacles can be shot down.
      if (ball.from === 'kestrel' && state.gorm.mode === 'slam') {
        for (const tn of state.gorm.tentacles) {
          if (Math.hypot(ball.x - tn.x, ball.y - tn.y) < 26) {
            tn.hp -= 1;
            state.gorm.hp -= 1;
            addFloat(state, tn.x, tn.y - 30, 'TENTACLE HIT!', '#7fe3ff');
            if (tn.hp <= 0) tn.down = true;
            spent = true;
            break;
          }
        }
      }
    }
    if (!spent) {
      const targets = ball.from === 'kestrel' ? state.enemies : [state.player];
      for (const ship of targets) {
        if (ship.hull > 0 && hitShip(state, ball, ship)) {
          const dmg = 14 + Math.floor(Math.random() * 9);
          damageShip(state, ship, dmg, sfx);
          state.splashes.push({ x: ball.x, y: ball.y, r: 6, life: 0.5, max: 0.5 });
          spent = true;
          break;
        }
      }
    }
    if (!spent && ball.life <= 0) {
      state.splashes.push({ x: ball.x, y: ball.y, r: 4, life: 0.6, max: 0.6 });
      if (sfx) sfx('splash');
    }
    if (!spent) kept.push(ball);
  }
  state.balls = kept;
  for (const s of state.splashes) s.life -= dt;
  state.splashes = state.splashes.filter((s) => s.life > 0);
  for (const f of state.floats) {
    f.life -= dt;
    f.y -= 22 * dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.shake > 0) state.shake -= dt;
}

export function drawProjectiles(ctx, state) {
  for (const s of state.splashes) {
    const k = s.life / s.max;
    ctx.strokeStyle = `rgba(255,255,255,${0.8 * k})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + Math.cos(a) * s.r * (2 - k) * 3, s.y + Math.sin(a) * s.r * (2 - k) * 3);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.5 * k})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * (1.6 - k * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ball of state.balls) {
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,80,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.03, ball.y - ball.vy * 0.03);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  for (const f of state.floats) {
    const a = Math.max(0, f.life / f.max);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = `rgba(30,16,8,${a})`;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.globalAlpha = a;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}
