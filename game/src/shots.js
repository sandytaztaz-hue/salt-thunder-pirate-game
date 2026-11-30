// shots.js — the four screenshot scenes, composed from the game's own state.
// Each shot is a real render of the real game code, frozen at one dense moment.

import { makeShip } from './ships.js';

function baseShot(state) {
  state.phase = 'play';
  state.shot = true;
  state.balls = [];
  state.splashes = [];
  state.floats = [];
  state.enemies = [];
  state.scenery = [];
  state.banner = '';
  state.bannerTimer = 0;
  state.rain = 0;
  state.stormHere = false;
  state.whirlpool.active = false;
  state.time = 6.4;
}

export function setupShot(state, name) {
  baseShot(state);
  const p = state.player;
  if (name === 'cover') {
    // The broadside exchange: Kestrel and a black-sailed raider trading fire.
    state.gold = 512;
    p.hull = 78;
    p.crew = 12;
    p.balls = 23;
    state.stormIn = 161;
    state.windDir = Math.PI / 4;
    state.windName = 'NW';
    state.windKt = 12;
    p.x = 430; p.y = 300; p.angle = 0.12; p.speed = 62; p.sail = 2; p.reload = 0.4;
    const raider = makeShip('raider', 950, 250, Math.PI - 0.1);
    raider.hull = 42;
    raider.speed = 40;
    raider.smokeTimer = 0.8;
    state.enemies = [raider];
    // A treasure galleon on the horizon, far behind the fight.
    const distant = makeShip('galleon', 660, 168, 0.35);
    distant.speed = 24;
    state.scenery = [{ ship: distant, scale: 0.7 }];
    state.aim = { x: 950, y: 250, active: true };
    state.balls = [
      { x: 560, y: 282, vx: 420, vy: -8, from: 'kestrel', life: 1 },
      { x: 610, y: 300, vx: 420, vy: 6, from: 'kestrel', life: 1 },
      { x: 660, y: 268, vx: 420, vy: -14, from: 'kestrel', life: 1 },
      { x: 720, y: 296, vx: -400, vy: 10, from: 'raider', life: 1 },
      { x: 680, y: 320, vx: -400, vy: -6, from: 'raider', life: 1 },
    ];
    state.splashes = [{ x: 770, y: 330, r: 6, life: 0.5, max: 0.6 }];
    state.floats = [{ x: 920, y: 340, text: 'HIT! -18 HULL', color: '#ffd23c', life: 1.6, max: 1.6 }];
    state.gorm.mode = 'telegraph';
    state.gorm.timer = 2.2;
    state.gorm.x = 1000;
    state.gorm.y = 200;
    state.missions = { gorm: 'active', wreck: 'en route', isle: 'pending' };
  } else if (name === 'boarding') {
    // Boarding a crippled raider while the whirlpool spins up in the storm.
    state.gold = 640;
    p.hull = 64;
    p.crew = 13;
    p.balls = 18;
    state.stormIn = 72;
    state.windDir = Math.PI;
    state.windName = 'W';
    state.windKt = 9;
    state.rain = 0.35;
    p.x = 560; p.y = 310; p.angle = 0.05; p.speed = 18; p.sail = 1; p.reload = 0;
    const raider = makeShip('raider', 680, 330, Math.PI + 0.35);
    raider.hull = 0;
    raider.crippled = true;
    raider.sail = 0;
    raider.list = 0.3;
    raider.smokeTimer = 1;
    state.enemies = [raider];
    state.aim = { x: 680, y: 330, active: true };
    state.floats = [{ x: 620, y: 225, text: 'BOARDED! +80 GOLD', color: '#ffd23c', life: 1.6, max: 1.6 }];
    state.banner = 'BOARDING PRIZE +80 GOLD — THE RAIDER IS YOURS!';
    state.bannerTimer = 3;
    state.whirlpool.active = true;
    state.whirlpool.x = 330;
    state.whirlpool.y = 356;
    state.missions = { gorm: 'active', wreck: 'en route', isle: 'pending' };
  } else if (name === 'storm') {
    // The storm front arrives: rain, lightning, whirlpool, Gorm slamming.
    state.time = 2.244;
    state.gold = 780;
    p.hull = 55;
    p.crew = 11;
    p.balls = 12;
    state.stormIn = 0;
    state.stormHere = true;
    state.rain = 1;
    state.windDir = Math.PI * 1.25;
    state.windName = 'SE';
    state.windKt = 18;
    p.x = 1000; p.y = 320; p.angle = -0.25; p.speed = 55; p.sail = 1; p.reload = 0;
    const galleon = makeShip('galleon', 620, 220, 0.5);
    galleon.hull = 50;
    galleon.speed = 30;
    state.enemies = [galleon];
    state.aim = { x: 620, y: 220, active: true };
    state.gorm.mode = 'slam';
    state.gorm.timer = 1.8;
    state.gorm.x = 880;
    state.gorm.y = 330;
    state.gorm.struck = true;
    state.gorm.tentacles = [
      { x: 828, y: 322, hp: 1, down: false },
      { x: 888, y: 308, hp: 1, down: true },
      { x: 938, y: 332, hp: 1, down: false },
    ];
    state.floats = [{ x: 880, y: 200, text: 'TENTACLE HIT!', color: '#7fe3ff', life: 1.6, max: 1.6 }];
    state.whirlpool.active = true;
    state.whirlpool.x = 640;
    state.whirlpool.y = 350;
    state.banner = 'THE STORM FRONT IS HERE — REACH TREASURE ISLE!';
    state.bannerTimer = 4;
    state.missions = { gorm: 'active', wreck: 'done', isle: 'pending' };
    state.wreckLooted = true;
  } else if (name === 'victory') {
    // Round end: the Kestrel anchored at Treasure Isle, the plunder counted.
    state.gold = 820;
    p.hull = 71;
    p.crew = 13;
    p.balls = 9;
    state.stormIn = 54;
    state.windDir = Math.PI / 4;
    state.windName = 'NW';
    state.windKt = 10;
    p.x = 250; p.y = 210; p.angle = 0.1; p.speed = 0; p.sail = 0;
    state.tally = { broadside: 300, boarding: 320, wreck: 150, gorm: 50 };
    state.sunkCount = 5;
    state.boardedCount = 4;
    state.wreckLooted = true;
    state.missions = { gorm: 'done', wreck: 'done', isle: 'done' };
    state.phase = 'won';
    state.gorm.mode = 'gone';
    state.gorm.done = true;
  }
}

export const SHOT_NAMES = ['cover', 'boarding', 'storm', 'victory'];
