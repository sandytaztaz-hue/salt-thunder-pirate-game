// render.js — every HUD panel and overlay, drawn on the canvas like the mockup:
// gold and crew top-left, the route across the top, wind and storm top-right,
// the captain's missions left, Gorm's threat panel right, controls along the bottom.

import { BUTTONS } from './input.js';
import { LANDMARKS } from './sea.js';
import { missionLines, routeLeg, WIN_GOLD } from './crew.js';

const INK = '#2a1a0c';
const PARCH = '#f2d38a';
const PARCH_DARK = '#e0b96a';

export function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || PARCH;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  for (const [cx, cy] of [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bar(ctx, x, y, w, h, frac, fill, empty) {
  ctx.fillStyle = empty || '#3a2417';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function fmtTime(s) {
  const m = Math.floor(Math.max(0, s) / 60);
  const r = Math.floor(Math.max(0, s) % 60);
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export function drawHUD(ctx, state) {
  const p = state.player;
  // --- Top-left: gold, hull, crew, cannonballs.
  panel(ctx, 8, 8, 300, 116);
  ctx.fillStyle = '#f4c542';
  ctx.beginPath();
  ctx.arc(34, 32, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('G', 34, 37);
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`GOLD ${state.gold}`, 54, 42);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('HULL:', 16, 68);
  bar(ctx, 78, 54, 222, 18, p.hull / p.maxHull, p.hull > 40 ? '#57b25e' : '#c0392b');
  ctx.fillStyle = INK;
  ctx.fillText(`CREW  ${p.crew}/${p.maxCrew}`, 16, 96);
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(200, 90, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(`BALLS ${p.balls}`, 214, 96);

  // --- Top-center: the route across the chart.
  panel(ctx, 330, 8, 560, 64);
  ctx.fillStyle = PARCH_DARK;
  ctx.fillRect(560, 2, 100, 16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(560, 2, 100, 16);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROUTE', 610, 14);
  const legs = [
    { label: 'PORT', x: 372 },
    { label: 'REEF', x: 500 },
    { label: 'WRECK', x: 622 },
    { label: 'TREASURE ISLE', x: 800 },
  ];
  const leg = routeLeg(state);
  ctx.font = 'bold 17px Georgia, serif';
  legs.forEach((L, i) => {
    ctx.fillStyle = i <= leg ? '#a33327' : INK;
    ctx.textAlign = 'center';
    ctx.fillText(L.label, L.x, 48);
    if (i < leg) {
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText('✓', L.x - 52, 48);
      ctx.font = 'bold 17px Georgia, serif';
    }
    if (i < legs.length - 1) {
      ctx.fillStyle = INK;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText('›', L.x + 58, 48);
    }
  });

  // --- Top-right: wind compass and the storm clock.
  panel(ctx, 940, 8, 332, 96);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIND', 956, 28);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(992, 52, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(992, 52);
  ctx.rotate(state.windDir);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -6);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`${state.windName} ${state.windKt}kt`, 1028, 48);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('SAIL:', 1028, 72);
  ctx.fillStyle = ['FURLED', 'HALF', 'FULL'][p.sail];
  ctx.fillText(['FURLED', 'HALF SAIL', 'FULL SAIL'][p.sail], 1080, 72);
  ctx.fillStyle = state.stormHere ? '#c0392b' : INK;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(state.stormHere ? 'STORM HERE!' : `STORM IN  ${fmtTime(state.stormIn)}`, 956, 96);

  // --- Left: Captain Mara Voss's missions.
  panel(ctx, 8, 140, 196, 200);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("CAPTAIN'S", 20, 164);
  ctx.fillText('MISSIONS', 20, 184);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = '#a33327';
  ctx.fillText('— MARA VOSS —', 20, 202);
  const lines = missionLines(state);
  lines.forEach((m, i) => {
    const y = 234 + i * 38;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, y - 14, 16, 16);
    if (m.state === 'done') {
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText('✓', 21, y + 1);
    }
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(m.text, 44, y - 1);
    ctx.fillStyle = m.state === 'done' ? '#2e7d32' : '#a33327';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText(`(${m.state.toUpperCase()})`, 44, y + 15);
  });

  // --- Right: Gorm the Tidebreaker, the enemy panel.
  panel(ctx, 1082, 140, 190, 236, '#e8a87a');
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('— ENEMY —', 1177, 164);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('GORM THE', 1177, 186);
  ctx.fillText('TIDEBREAKER', 1177, 204);
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('LEVIATHAN / SEA BEAST', 1177, 220);
  drawMiniGorm(ctx, 1177, 262, state);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = state.gorm.done ? '#2e7d32' : '#a33327';
  ctx.fillText(state.gorm.done ? 'DRIVEN OFF!' : 'THREAT: CRITICAL', 1177, 312);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('HULL', 1094, 334);
  bar(ctx, 1136, 322, 124, 14, state.gorm.done ? 0 : 0.85, '#7a4a8a');
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.gorm.done ? '0 / ???' : '? / ???', 1198, 333);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('ABILITY: TENTACLE STRIKE', 1177, 352);
  ctx.fillText(state.gorm.mode === 'telegraph' ? '— incoming! —' : state.gorm.mode === 'slam' ? '— STRIKING NOW —' : '— lurking below —', 1177, 368);

  drawBottomBar(ctx, state);
  drawBanner(ctx, state);
}

function drawMiniGorm(ctx, x, y, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3d6b6b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 14 - 4, -16);
    ctx.lineTo(i * 14, -28);
    ctx.lineTo(i * 14 + 4, -16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(14, 4);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffdd55';
  ctx.beginPath();
  ctx.arc(-9, -6, 3, 0, Math.PI * 2);
  ctx.arc(9, -6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d6b6b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, 12);
  ctx.quadraticCurveTo(-40, 26, -34, 38);
  ctx.moveTo(26, 12);
  ctx.quadraticCurveTo(40, 26, 34, 38);
  ctx.stroke();
  ctx.restore();
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(0, 408, 1280, 72);
  ctx.fillStyle = '#3a2417';
  ctx.fillRect(0, 408, 1280, 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const b of BUTTONS) {
    const hot = b.id === 'fire';
    ctx.fillStyle = hot ? '#e86a4e' : '#c9a86a';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    let label = b.label;
    if (b.id === 'sail') label = `SAIL · ${['FURLED', 'HALF', 'FULL'][state.player.sail]}`;
    if (b.id === 'aim') label = state.aimMode === 'auto' ? 'AIM · AUTO' : 'AIM · MOUSE';
    if (b.id === 'pause') label = state.phase === 'paused' ? 'RESUME' : 'PAUSE';
    ctx.fillText(label, b.x + b.w / 2, b.y + 26);
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = '#5a3d24';
    ctx.fillText(b.key, b.x + b.w / 2, b.y + 44);
  }
}

function drawBanner(ctx, state) {
  if (!state.banner || state.bannerTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerTimer);
  const w = 560;
  const x = (1280 - w) / 2;
  panel(ctx, x, 82, w, 34, '#f2d38a');
  ctx.fillStyle = '#a33327';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner, 640, 105);
  ctx.restore();
}

export function drawOverlay(ctx, state) {
  if (state.phase === 'play') return;
  ctx.fillStyle = 'rgba(10,20,32,0.55)';
  ctx.fillRect(0, 0, 1280, 480);
  const w = 620;
  const h = state.phase === 'won' ? 300 : 260;
  const x = (1280 - w) / 2;
  const y = (480 - h) / 2;
  panel(ctx, x, y, w, h, '#f2d38a');
  ctx.textAlign = 'center';
  if (state.phase === 'paused') {
    ctx.fillStyle = INK;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('BECALMED — PAUSED', 640, y + 62);
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('SALT & THUNDER', 640, y + 96);
    ctx.font = '16px Georgia, serif';
    ctx.fillText('W/S sail  ·  A/D steer  ·  mouse aims the cannons', 640, y + 132);
    ctx.fillText('CLICK or SPACE fires  ·  R repairs (10 gold)', 640, y + 158);
    ctx.fillText('E boards a crippled ship or loots the wreck  ·  P resumes', 640, y + 184);
    ctx.fillText('Plunder 800 gold, then reach TREASURE ISLE before the storm.', 640, y + 216);
  } else if (state.phase === 'won') {
    ctx.fillStyle = '#a33327';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText(`PLUNDERED! ${state.gold} GOLD`, 640, y + 62);
    ctx.fillStyle = INK;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('Admiral Mara Voss and the Kestrel take the treasure fleet!', 640, y + 96);
    ctx.font = '16px Georgia, serif';
    ctx.textAlign = 'left';
    const lines = [
      `Broadsides: +${state.tally.broadside} gold (${state.sunkCount} ships crippled)`,
      `Boarding prizes: +${state.tally.boarding} gold (${state.boardedCount} ships boarded)`,
      `Wreck cargo: +${state.tally.wreck} gold`,
      `Gorm driven off: +${state.tally.gorm} gold`,
      `Crew standing: ${state.player.crew}/${state.player.maxCrew}  ·  Hull: ${Math.ceil(state.player.hull)}`,
    ];
    lines.forEach((L, i) => ctx.fillText(L, x + 60, y + 132 + i * 26));
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('Press R to sail again', 640, y + h - 22);
  } else {
    ctx.fillStyle = '#a33327';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('THE KESTREL GOES DOWN', 640, y + 62);
    ctx.fillStyle = INK;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(state.loseReason || '', 640, y + 100);
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Gold plundered: ${state.gold} of ${WIN_GOLD}  ·  Ships crippled: ${state.sunkCount}`, 640, y + 140);
    ctx.fillText('The sea keeps the treasure — for now.', 640, y + 170);
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('Press R to sail again', 640, y + h - 22);
  }
}
