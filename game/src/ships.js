// ships.js — the ships: sailing physics, hulls, sails and crew on deck.
// Kestrel (tan sails, eagle emblem) vs the treasure fleet's black-sailed raiders.

import { windFactor } from './sea.js';

export function makeShip(kind, x, y, angle) {
  const base = {
    kind, x, y, angle,
    speed: 0, sail: 2,
    turn: 0,
    reload: 0,
    smokeTimer: 0,
    crippled: false,
    list: 0,
    wake: 0,
  };
  if (kind === 'kestrel') {
    return { ...base, name: 'KESTREL', hull: 100, maxHull: 100, crew: 14, maxCrew: 14, balls: 30 };
  }
  if (kind === 'galleon') {
    return { ...base, name: 'GALLEON', hull: 90, maxHull: 90, crew: 10, maxCrew: 10, balls: 99, sail: 1 };
  }
  return { ...base, name: 'RAIDER', hull: 60, maxHull: 60, crew: 8, maxCrew: 8, balls: 99 };
}

// Steer + sail: wind decides how fast the helm answers and how fast she runs.
export function updateShipPhysics(ship, state, dt, steerInput) {
  const wind = windFactor(ship.angle, state.windDir);
  const sailPower = [0, 0.45, 1][ship.sail];
  const topSpeed = 95 * sailPower * (0.35 + 0.65 * wind);
  const accel = ship.speed < topSpeed ? 26 : -30;
  ship.speed = Math.max(0, Math.min(topSpeed, ship.speed + accel * dt));
  const turnRate = 1.5 * (0.4 + 0.6 * (ship.speed / 95));
  ship.angle += steerInput * turnRate * dt;
  ship.x += Math.cos(ship.angle) * ship.speed * dt;
  ship.y += Math.sin(ship.angle) * ship.speed * dt;
  // The charted sea has edges: bounce softly off the chart border.
  if (ship.x < 30) { ship.x = 30; ship.angle = Math.PI - ship.angle; }
  if (ship.x > 1250) { ship.x = 1250; ship.angle = Math.PI - ship.angle; }
  if (ship.y < 128) { ship.y = 128; ship.angle = -ship.angle; }
  if (ship.y > 400) { ship.y = 400; ship.angle = -ship.angle; }
  ship.wake += dt * ship.speed * 0.02;
  if (ship.reload > 0) ship.reload -= dt;
  if (ship.smokeTimer > 0) ship.smokeTimer -= dt;
  if (ship.crippled) {
    ship.list = Math.min(0.35, ship.list + dt * 0.2);
    ship.speed = Math.max(0, ship.speed - 20 * dt);
  }
}

function drawCrewDot(ctx, x, y, shirt, hat) {
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.arc(x, y - 4, 3.5, Math.PI, 0);
  ctx.fill();
}

export function drawShip(ctx, ship, state, scale, showHealth) {
  const s = scale === undefined ? 1.45 : scale;
  const t = state.time;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Wake foam trailing the stern.
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  const wakeLen = (26 + ship.speed * 0.35) * s;
  ctx.beginPath();
  ctx.ellipse(-Math.cos(ship.angle) * wakeLen * 0.5, -Math.sin(ship.angle) * wakeLen * 0.5, wakeLen * 0.6, 10 * s, ship.angle, 0, Math.PI * 2);
  ctx.fill();
  // Side view, masts always up: the ship flips horizontally with her heading
  // and only heels a little, the way the mockup draws her.
  const facing = Math.cos(ship.angle) >= 0 ? 1 : -1;
  const heel = ship.crippled ? ship.list * facing : Math.sin(t * 1.3) * 0.03 + (ship.speed > 60 ? 0.05 * facing : 0);
  ctx.rotate(heel);
  ctx.scale(facing * s, s);
  // Hull: a long curved wooden hull with a gold trim stripe.
  const isKestrel = ship.kind === 'kestrel';
  ctx.fillStyle = isKestrel ? '#7a4a22' : '#4a3220';
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-52, -13);
  ctx.quadraticCurveTo(0, -20, 56, -8);
  ctx.quadraticCurveTo(62, 0, 56, 8);
  ctx.quadraticCurveTo(0, 20, -52, 13);
  ctx.quadraticCurveTo(-60, 0, -52, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f4c542';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-50, -8);
  ctx.quadraticCurveTo(0, -14, 54, -4);
  ctx.stroke();
  // Stern castle and bow.
  ctx.fillStyle = isKestrel ? '#8a5a2b' : '#5a3d24';
  ctx.fillRect(-52, -14, 16, 28);
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-52, -14, 16, 28);
  // Name banner on the hull; the text is counter-flipped so it reads upright.
  ctx.fillStyle = '#f2d38a';
  ctx.fillRect(-14, 2, 52, 13);
  ctx.strokeRect(-14, 2, 52, 13);
  ctx.save();
  ctx.translate(12, 12);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#2a1a0c';
  ctx.font = 'bold 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(ship.name, 0, 0);
  ctx.restore();
  // Masts and sails.
  drawMast(ctx, -18, isKestrel, ship, t, 46);
  drawMast(ctx, 22, isKestrel, ship, t, 38);
  // Cannon muzzles along the broadside.
  ctx.fillStyle = '#1c1c1c';
  for (const cy of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.arc(8, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crew on deck, cheering or working the guns.
  const shirts = isKestrel ? ['#c0392b', '#2e86c1', '#e8a33d', '#7d3c98'] : ['#555555', '#333333', '#777777'];
  drawCrewDot(ctx, -30, -4, shirts[0], '#c0392b');
  drawCrewDot(ctx, -8, 6, shirts[1], '#2e86c1');
  drawCrewDot(ctx, 34, -5, shirts[2], '#e8a33d');
  drawCrewDot(ctx, 44, 5, shirts[3 % shirts.length], '#3a2417');
  // Smoke from a recent broadside or a crippled, burning ship.
  if (ship.smokeTimer > 0 || ship.crippled) {
    ctx.fillStyle = 'rgba(220,220,220,0.75)';
    for (let i = 0; i < 3; i++) {
      const sx = 20 + i * 8 - ship.smokeTimer * 14;
      const sy = -14 - i * 6 + Math.sin(t * 2 + i) * 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 7 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (showHealth !== false) drawShipHealthBar(ctx, ship);
}

function drawMast(ctx, mx, isKestrel, ship, t, sailH) {
  const torn = ship.crippled;
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx, 12);
  ctx.lineTo(mx, -sailH - 8);
  ctx.stroke();
  // Sail: billowing square cloth, tan for the Kestrel, black for the raiders.
  const billow = Math.sin(t * 1.8 + mx) * 3 + ship.speed * 0.06;
  ctx.fillStyle = isKestrel ? '#e8c98a' : '#2b2b33';
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mx - 20, -sailH - 6);
  ctx.quadraticCurveTo(mx - 26 - billow, -sailH * 0.5, mx - 24, 8);
  ctx.lineTo(mx + 24, 8);
  ctx.quadraticCurveTo(mx + 26 + billow, -sailH * 0.5, mx + 20, -sailH - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (torn) {
    ctx.strokeStyle = '#2a1a0c';
    ctx.beginPath();
    ctx.moveTo(mx - 10, -sailH * 0.6);
    ctx.lineTo(mx + 6, -sailH * 0.25);
    ctx.stroke();
  }
  // Emblem on the big sail: an eagle for the Kestrel, a skull for the raiders.
  if (mx < 0) {
    if (isKestrel) drawEagle(ctx, mx, -sailH * 0.55);
    else drawSkull(ctx, mx, -sailH * 0.55);
  }
  // Flag at the masthead.
  ctx.fillStyle = isKestrel ? '#c0392b' : '#111111';
  ctx.beginPath();
  ctx.moveTo(mx, -sailH - 8);
  ctx.lineTo(mx + 16, -sailH - 4);
  ctx.lineTo(mx, -sailH);
  ctx.closePath();
  ctx.fill();
}

function drawEagle(ctx, x, y) {
  ctx.fillStyle = '#3a2417';
  ctx.beginPath();
  ctx.ellipse(x, y, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 3, y - 2);
  ctx.quadraticCurveTo(x - 14, y - 10, x - 15, y + 2);
  ctx.quadraticCurveTo(x - 8, y + 1, x - 3, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 3, y - 2);
  ctx.quadraticCurveTo(x + 14, y - 10, x + 15, y + 2);
  ctx.quadraticCurveTo(x + 8, y + 1, x + 3, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 8, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawSkull(ctx, x, y) {
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath();
  ctx.arc(x, y - 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 4, y + 2, 8, 5);
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(x - 2.5, y - 3, 1.6, 0, Math.PI * 2);
  ctx.arc(x + 2.5, y - 3, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 8);
  ctx.lineTo(x + 6, y + 4);
  ctx.moveTo(x - 6, y + 4);
  ctx.lineTo(x + 6, y + 8);
  ctx.stroke();
}

function drawShipHealthBar(ctx, ship) {
  const w = 64;
  const x = ship.x - w / 2;
  const y = ship.y + 46;
  ctx.fillStyle = 'rgba(20,16,10,0.75)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = ship.kind === 'kestrel' ? '#57b25e' : '#c0392b';
  ctx.fillRect(x, y, w * Math.max(0, ship.hull / ship.maxHull), 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,16,10,0.9)';
  ctx.strokeText(`${ship.name} ${Math.ceil(ship.hull)}`, x + 1, y - 5);
  ctx.fillText(`${ship.name} ${Math.ceil(ship.hull)}`, x + 1, y - 5);
}
