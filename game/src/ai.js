// ai.js — the enemy captains and Gorm the Tidebreaker.
// Raiders close the distance and fire broadsides; Gorm surfaces to slam the sea.

import { updateShipPhysics, makeShip } from './ships.js';
import { fireBroadside } from './cannons.js';
import { addFloat, LANDMARKS } from './sea.js';

const SPAWN_POINTS = [
  { x: 1180, y: 170, kind: 'raider' },
  { x: 1180, y: 380, kind: 'galleon' },
  { x: 620, y: 150, kind: 'raider' },
];

export function spawnEnemy(state, kind) {
  const spot = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
  const ship = makeShip(kind || (Math.random() < 0.6 ? 'raider' : 'galleon'), spot.x, spot.y, Math.PI);
  state.enemies.push(ship);
  return ship;
}

export function updateEnemyAI(state, dt, sfx) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.hull <= 0) continue;
    if (e.crippled) {
      updateShipPhysics(e, state, dt, 0);
      continue;
    }
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);
    const wantAngle = Math.atan2(dy, dx);
    // Close to broadside range, then hold off and circle.
    let desired = wantAngle;
    if (dist < 200) desired = wantAngle + Math.PI / 2;
    let diff = ((desired - e.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const steer = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
    e.sail = dist > 320 ? 2 : 1;
    updateShipPhysics(e, state, dt, steer);
    // Fire when the player is abeam and in range, with a shaky aim.
    if (dist < 280 && e.reload <= 0) {
      const aimErr = (Math.random() - 0.5) * 0.35;
      const tx = p.x + Math.cos(wantAngle + aimErr) * dist * 0.2 + (Math.random() - 0.5) * 60;
      const ty = p.y + Math.sin(wantAngle + aimErr) * dist * 0.2 + (Math.random() - 0.5) * 60;
      fireBroadside(state, e, tx, ty, sfx);
    }
  }
  state.enemies = state.enemies.filter((e) => e.hull > 0 || e.crippled);
  // The treasure fleet keeps coming: one fresh sail every so often.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.enemies.filter((e) => !e.crippled).length < 2) {
    state.spawnTimer = 14 + Math.random() * 8;
    spawnEnemy(state);
  }
}

export function updateGorm(state, dt, sfx) {
  const g = state.gorm;
  g.timer -= dt;
  if (g.mode === 'hidden') {
    if (g.timer <= 0 && !g.done) {
      g.mode = 'telegraph';
      g.timer = 3;
      g.x = state.player.x + (Math.random() * 120 - 60);
      g.y = state.player.y + (Math.random() * 60 - 30);
      g.x = Math.max(220, Math.min(1180, g.x));
      g.y = Math.max(150, Math.min(390, g.y));
      state.banner = 'GORM THE TIDEBREAKER RISES — TENTACLE STRIKE INCOMING!';
      state.bannerTimer = 3;
      if (sfx) sfx('gorm');
    }
  } else if (g.mode === 'telegraph') {
    if (g.timer <= 0) {
      g.mode = 'slam';
      g.timer = 2.6;
      g.tentacles = [
        { x: g.x - 52, y: g.y - 8, hp: 1, down: false },
        { x: g.x + 8, y: g.y - 22, hp: 1, down: false },
        { x: g.x + 58, y: g.y + 2, hp: 1, down: false },
      ];
      state.shake = 0.6;
      if (sfx) sfx('slam');
    }
  } else if (g.mode === 'slam') {
    // A tentacle slam hurts anyone standing in the strike ring.
    if (!g.struck) {
      g.struck = true;
      const p = state.player;
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (d < 130) {
        p.hull = Math.max(0, p.hull - 18);
        p.crew = Math.max(0, p.crew - 2);
        addFloat(state, p.x, p.y - 60, 'TENTACLE SLAM! -18 HULL -2 CREW', '#ff8a7a');
        state.shake = 0.8;
      } else {
        addFloat(state, g.x, g.y - 70, 'GORM MISSED!', '#7fe3ff');
      }
    }
    if (g.timer <= 0) {
      const down = g.tentacles.filter((tn) => tn.down).length;
      if (down >= 3) {
        g.mode = 'gone';
        g.done = true;
        state.gold += 50;
        state.tally.gorm += 50;
        state.missions.gorm = 'done';
        state.banner = 'GORM DRIVEN OFF! +50 GOLD — MISSION DONE';
        state.bannerTimer = 3;
      } else {
        g.mode = 'hidden';
        g.timer = 16 + Math.random() * 8;
        g.struck = false;
        g.tentacles = [];
      }
    }
  }
}

export function drawGorm(ctx, state) {
  const g = state.gorm;
  if (g.mode === 'hidden' || g.mode === 'gone') return;
  const t = state.time;
  if (g.mode === 'telegraph') {
    // Bubbles and a dark swell mark where he will surface.
    for (let i = 0; i < 8; i++) {
      const bx = g.x + Math.sin(t * 2 + i * 1.3) * 46;
      const by = g.y + Math.cos(t * 1.7 + i) * 18 - (i % 3) * 6;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(bx, by, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(10,30,44,0.45)';
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, 66, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdd55';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('! GORM SURFACING !', g.x, g.y - 42);
    return;
  }
  // Slam: the leviathan's head and three anchor-chained tentacles.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 5; i++) {
    const sx = g.x - 60 + i * 30;
    ctx.beginPath();
    ctx.ellipse(sx, g.y + 14 + Math.sin(t * 3 + i) * 3, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head: spined, fanged, furious.
  ctx.fillStyle = '#3d6b6b';
  ctx.strokeStyle = '#1d3a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(g.x, g.y - 26, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d3a3a';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(g.x + i * 12 - 5, g.y - 46);
    ctx.lineTo(g.x + i * 12, g.y - 62);
    ctx.lineTo(g.x + i * 12 + 5, g.y - 46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(g.x - 16, g.y - 18);
  ctx.lineTo(g.x + 16, g.y - 18);
  ctx.lineTo(g.x, g.y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d3a3a';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(g.x - 14 + i * 7, g.y - 18);
    ctx.lineTo(g.x - 11 + i * 7, g.y - 10);
    ctx.lineTo(g.x - 8 + i * 7, g.y - 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffdd55';
  ctx.beginPath();
  ctx.arc(g.x - 13, g.y - 34, 3.5, 0, Math.PI * 2);
  ctx.arc(g.x + 13, g.y - 34, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Tentacles with sucker rings.
  for (const tn of g.tentacles) {
    if (tn.down) continue;
    ctx.strokeStyle = '#3d6b6b';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tn.x, g.y + 16);
    ctx.quadraticCurveTo(tn.x + Math.sin(t * 2 + tn.x) * 14, g.y - 40, tn.x + 10, g.y - 66);
    ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.arc(tn.x + 4 + s * 2, g.y - 18 - s * 18, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ff5a3c';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GORM THE TIDEBREAKER', g.x, g.y - 84);
}

export function isleDistance(state) {
  const p = state.player;
  return Math.hypot(p.x - LANDMARKS.isle.x, p.y - LANDMARKS.isle.y);
}
