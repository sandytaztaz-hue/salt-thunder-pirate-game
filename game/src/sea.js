// sea.js — the charted sea: water, wind, storm, whirlpool and landmarks.
// One charted sea, sailed in a single frame: Port, Reef, Wreck, Treasure Isle.

export const SEA_W = 1280;
export const SEA_H = 480;

// Landmarks of the chart, fixed positions on the sea.
export const LANDMARKS = {
  port: { x: 96, y: 318, label: 'PORT' },
  reef: { x: 452, y: 338, label: 'REEF' },
  wreck: { x: 782, y: 306, label: 'WRECK' },
  isle: { x: 1152, y: 292, label: 'TREASURE ISLE' },
};

const WIND_NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function windNameFromAngle(a) {
  const deg = ((a * 180 / Math.PI) % 360 + 360) % 360;
  return WIND_NAMES[Math.round(deg / 45) % 8];
}

// How much of the wind a ship catches: best on a beam reach, dead into the wind.
export function windFactor(shipAngle, windDir) {
  let d = Math.abs(((shipAngle - windDir) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  if (d < 0.5) return 0.25;
  if (d < 1.2) return 0.7;
  if (d < 2.2) return 1.0;
  return 0.85;
}

export function updateWind(state, dt) {
  state.windTimer -= dt;
  if (state.windTimer <= 0) {
    state.windTimer = 14 + Math.random() * 10;
    const step = (Math.random() < 0.5 ? -1 : 1) * Math.PI / 4;
    state.windDir = (state.windDir + step + Math.PI * 2) % (Math.PI * 2);
    // Sailors name the wind by where it comes FROM: opposite the blow vector.
    state.windName = windNameFromAngle(state.windDir + Math.PI);
    state.windKt = 8 + Math.round(Math.random() * 8);
    if (state.stormHere) state.windKt += 6;
  }
}

export function updateStorm(state, dt) {
  if (!state.stormHere) {
    state.stormIn -= dt;
    if (state.stormIn <= 0) {
      state.stormIn = 0;
      state.stormHere = true;
      state.rain = 1;
      state.windDir = (Math.random() * Math.PI * 2);
      state.windName = windNameFromAngle(state.windDir + Math.PI);
      state.windKt = 18;
      state.whirlpool.active = true;
      state.whirlpool.x = 640 + (Math.random() * 160 - 80);
      state.whirlpool.y = 330;
      state.banner = 'THE STORM FRONT IS HERE — REACH TREASURE ISLE!';
      state.bannerTimer = 4;
      state.message = 'STORM HERE';
    }
  } else {
    state.stormDamage -= dt;
    if (state.stormDamage <= 0) {
      state.stormDamage = 2;
      state.player.hull = Math.max(0, state.player.hull - 1);
    }
    state.whirlpool.x += Math.sin(state.time * 0.3) * 12 * dt;
  }
}

// A whirlpool drags any ship that drifts too close.
export function updateWhirlpool(state, dt) {
  const w = state.whirlpool;
  if (!w.active) return;
  for (const ship of [state.player, ...state.enemies]) {
    const dx = ship.x - w.x;
    const dy = ship.y - w.y;
    const d = Math.hypot(dx, dy);
    if (d < 150 && d > 4) {
      const pull = (150 - d) / 150 * 26 * dt;
      ship.x -= (dx / d) * pull;
      ship.y -= (dy / d) * pull;
      ship.angle += 0.35 * dt * (d < 70 ? 1 : -1);
      if (d < 46) {
        ship.hull = Math.max(0, ship.hull - 14 * dt);
        if (Math.random() < dt * 2) addFloat(state, ship.x, ship.y - 40, '-HULL WHIRLPOOL', '#ffdd55');
      }
    }
  }
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#ffffff', life: 1.6, max: 1.6 });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSea(ctx, state) {
  const t = state.time;
  const g = ctx.createLinearGradient(0, 0, 0, SEA_H);
  if (state.stormHere) {
    g.addColorStop(0, '#1d3a52');
    g.addColorStop(0.5, '#16324a');
    g.addColorStop(1, '#0e2438');
  } else {
    g.addColorStop(0, '#3d9ec4');
    g.addColorStop(0.5, '#2b7ea6');
    g.addColorStop(1, '#1d5f86');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SEA_W, SEA_H);

  // Rolling swell: long wave bands drifting with the wind.
  ctx.lineWidth = 3;
  for (let row = 0; row < 9; row++) {
    const y0 = 130 + row * 38;
    ctx.strokeStyle = row % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(190,235,255,0.22)';
    ctx.beginPath();
    for (let x = 0; x <= SEA_W; x += 16) {
      const y = y0 + Math.sin(x * 0.018 + t * 0.9 + row * 1.7) * 7
        + Math.sin(x * 0.05 - t * 1.4 + row) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Whitecaps.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + t * (8 + i % 5) * 3) % 1360) - 40;
    const y = 140 + ((i * 97) % 260) + Math.sin(t + i) * 4;
    ctx.beginPath();
    ctx.ellipse(x, y, 12 + (i % 3) * 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLandmarks(ctx, state);
  if (state.whirlpool.active) drawWhirlpool(ctx, state);
  if (state.rain > 0) drawRain(ctx, state);
}

function drawLandmarks(ctx, state) {
  const t = state.time;
  drawPort(ctx, LANDMARKS.port, t);
  drawReef(ctx, LANDMARKS.reef, t);
  drawWreck(ctx, LANDMARKS.wreck, t, state.wreckLooted);
  drawIsle(ctx, LANDMARKS.isle, t);
}

function drawPort(ctx, p, t) {
  // Wooden dock, two huts and a lighthouse at the western port.
  ctx.fillStyle = '#8a5a2b';
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 3;
  ctx.fillRect(p.x - 70, p.y - 6, 150, 14);
  ctx.strokeRect(p.x - 70, p.y - 6, 150, 14);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(p.x - 62 + i * 38, p.y + 8, 8, 16);
    ctx.strokeRect(p.x - 62 + i * 38, p.y + 8, 8, 16);
  }
  ctx.fillStyle = '#c98f4e';
  ctx.fillRect(p.x - 66, p.y - 52, 44, 46);
  ctx.strokeRect(p.x - 66, p.y - 52, 44, 46);
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(p.x - 70, p.y - 52);
  ctx.lineTo(p.x - 44, p.y - 74);
  ctx.lineTo(p.x - 18, p.y - 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(p.x + 22, p.y - 66, 18, 60);
  ctx.strokeRect(p.x + 22, p.y - 66, 18, 60);
  ctx.fillStyle = '#f4c542';
  ctx.beginPath();
  ctx.arc(p.x + 31, p.y - 72, 7 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2417';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PORT', p.x + 8, p.y + 44);
}

function drawReef(ctx, p, t) {
  ctx.fillStyle = '#e07a4e';
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const x = p.x - 44 + i * 22;
    const h = 18 + ((i * 13) % 22);
    ctx.beginPath();
    ctx.moveTo(x - 9, p.y + 8);
    ctx.lineTo(x, p.y - h);
    ctx.lineTo(x + 9, p.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 4; i++) {
    const x = p.x - 40 + i * 26;
    ctx.beginPath();
    ctx.ellipse(x, p.y + 12 + Math.sin(t * 2 + i) * 2, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2417';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('REEF', p.x, p.y + 42);
}

function drawWreck(ctx, p, t, looted) {
  // A broken galleon hull, mast snapped, ribs showing.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.22);
  ctx.fillStyle = '#6b4a2a';
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-58, -6);
  ctx.quadraticCurveTo(0, 16, 58, -10);
  ctx.lineTo(48, 8);
  ctx.quadraticCurveTo(0, 30, -48, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#3a2417';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 20, -4);
    ctx.lineTo(i * 20 + 6, 16);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.lineTo(-14, -52);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 66, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!looted) {
    ctx.fillStyle = '#f4c542';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 2;
    ctx.fillRect(p.x - 12, p.y - 34, 24, 16);
    ctx.strokeRect(p.x - 12, p.y - 34, 24, 16);
    ctx.fillStyle = '#3a2417';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARGO!', p.x, p.y - 40);
  }
  ctx.fillStyle = '#3a2417';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WRECK', p.x, p.y + 44);
}

function drawIsle(ctx, p, t) {
  ctx.fillStyle = '#e8c97a';
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 6, 78, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 4;
  for (const [dx, lean] of [[-34, -0.5], [-22, 0.4], [40, -0.35]]) {
    ctx.beginPath();
    ctx.moveTo(p.x + dx, p.y - 2);
    ctx.quadraticCurveTo(p.x + dx + lean * 20, p.y - 34, p.x + dx + lean * 34, p.y - 44);
    ctx.stroke();
    ctx.fillStyle = '#2e7d32';
    for (let f = 0; f < 3; f++) {
      ctx.beginPath();
      ctx.ellipse(p.x + dx + lean * 34 + (f - 1) * 10, p.y - 44, 12, 4, lean + (f - 1) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Open treasure chest with gold spilling out.
  ctx.fillStyle = '#8a5a2b';
  ctx.strokeStyle = '#3a2417';
  ctx.lineWidth = 3;
  ctx.fillRect(p.x - 14, p.y - 16, 30, 18);
  ctx.strokeRect(p.x - 14, p.y - 16, 30, 18);
  ctx.fillStyle = '#f4c542';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(p.x - 10 + i * 4, p.y - 18 - (i % 2) * 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2417';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TREASURE ISLE', p.x, p.y + 46);
}

function drawWhirlpool(ctx, state) {
  const w = state.whirlpool;
  const t = state.time;
  ctx.save();
  ctx.translate(w.x, w.y);
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(230,245,255,${0.55 - i * 0.11})`;
    ctx.lineWidth = 4 - i * 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62 - i * 13, 20 - i * 4, 0, t * 1.5 + i, t * 1.5 + i + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#0a1a2a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffdd55';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WHIRLPOOL!', w.x, w.y - 34);
}

function drawRain(ctx, state) {
  const t = state.time;
  ctx.strokeStyle = `rgba(200,220,255,${0.35 * state.rain})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = (i * 137 + t * 300) % 1320 - 20;
    const y = (i * 89 + t * 520) % 520 - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
  }
  ctx.stroke();
  if (state.stormHere && Math.sin(t * 0.7) > 0.96) {
    ctx.fillStyle = 'rgba(255,255,220,0.18)';
    ctx.fillRect(0, 0, SEA_W, SEA_H);
  }
}
