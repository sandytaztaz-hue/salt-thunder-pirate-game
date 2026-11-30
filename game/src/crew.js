// crew.js — crew and cargo are real numbers: gold, hull, crew, cannonballs.
// Repairs cost gold, boarding a crippled ship pays out, the wreck pays more.

import { addFloat, LANDMARKS } from './sea.js';

export const WIN_GOLD = 800;
export const REPAIR_COST = 10;
export const REPAIR_HULL = 25;

export function repairShip(state, sfx) {
  const p = state.player;
  if (state.phase !== 'play') return;
  if (p.hull >= p.maxHull) {
    state.banner = 'HULL ALREADY SOUND — NO REPAIR NEEDED';
    state.bannerTimer = 2;
    return;
  }
  if (state.gold < REPAIR_COST) {
    state.banner = 'NOT ENOUGH GOLD TO REPAIR (10 GOLD)';
    state.bannerTimer = 2;
    return;
  }
  if (p.crew < 4) {
    state.banner = 'TOO FEW CREW LEFT TO WORK THE REPAIR';
    state.bannerTimer = 2;
    return;
  }
  state.gold -= REPAIR_COST;
  p.hull = Math.min(p.maxHull, p.hull + REPAIR_HULL);
  addFloat(state, p.x, p.y - 60, `REPAIRED +${REPAIR_HULL} HULL -${REPAIR_COST} GOLD`, '#7fe3a0');
  if (sfx) sfx('repair');
}

export function nearestBoardable(state) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.crippled && e.hull <= 0) {
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      if (d < 110) return e;
    }
  }
  return null;
}

export function boardShip(state, sfx) {
  if (state.phase !== 'play') return;
  const target = nearestBoardable(state);
  if (!target) {
    // Maybe the wreck is in reach instead.
    lootWreck(state, sfx);
    return;
  }
  const prize = target.kind === 'galleon' ? 110 : 80;
  state.gold += prize;
  state.tally.boarding += prize;
  state.boardedCount += 1;
  if (target.crew > 0) {
    const rescued = Math.min(2, target.crew);
    state.player.crew = Math.min(state.player.maxCrew, state.player.crew + rescued);
    addFloat(state, state.player.x, state.player.y - 80, `+${rescued} CREW RESCUED`, '#7fe3a0');
  }
  state.player.balls += 8;
  addFloat(state, target.x, target.y - 70, `BOARDED! +${prize} GOLD +8 BALLS`, '#ffd23c');
  state.banner = `BOARDING PRIZE +${prize} GOLD — THE ${target.name} IS YOURS!`;
  state.bannerTimer = 3;
  state.enemies = state.enemies.filter((e) => e !== target);
  if (sfx) sfx('board');
}

export function lootWreck(state, sfx) {
  if (state.wreckLooted) {
    state.banner = 'THE WRECK IS ALREADY STRIPPED BARE';
    state.bannerTimer = 2;
    return;
  }
  const p = state.player;
  const d = Math.hypot(p.x - LANDMARKS.wreck.x, p.y - LANDMARKS.wreck.y);
  if (d > 110) {
    state.banner = 'SAIL TO A CRIPPLED SHIP OR THE WRECK TO BOARD';
    state.bannerTimer = 2;
    return;
  }
  state.wreckLooted = true;
  state.gold += 150;
  state.tally.wreck += 150;
  state.missions.wreck = 'done';
  state.player.balls += 10;
  addFloat(state, LANDMARKS.wreck.x, LANDMARKS.wreck.y - 70, 'CARGO RESCUED! +150 GOLD', '#ffd23c');
  state.banner = 'WRECK CARGO RESCUED +150 GOLD — MISSION DONE';
  state.bannerTimer = 3;
  if (sfx) sfx('board');
}

export function checkWinLose(state) {
  const p = state.player;
  if (state.phase !== 'play') return;
  if (p.hull <= 0 || p.crew <= 0) {
    state.phase = 'lost';
    state.loseReason = p.hull <= 0 ? 'THE KESTREL\'S HULL GAVE WAY' : 'NO CREW LEFT TO SAIL HER';
    return;
  }
  const d = Math.hypot(p.x - LANDMARKS.isle.x, p.y - LANDMARKS.isle.y);
  if (d < 95 && state.gold >= WIN_GOLD) {
    state.phase = 'won';
    state.missions.isle = 'done';
  }
}

export function missionLines(state) {
  return [
    { key: 'gorm', text: 'Sink GORM', state: state.missions.gorm },
    { key: 'wreck', text: 'Rescue WRECK cargo', state: state.missions.wreck },
    { key: 'isle', text: 'Reach TREASURE ISLE', state: state.missions.isle },
  ];
}

export function routeLeg(state) {
  const p = state.player;
  if (state.missions.isle === 'done') return 3;
  if (p.x > LANDMARKS.wreck.x - 60) return 2;
  if (p.x > LANDMARKS.reef.x - 60) return 1;
  return 0;
}
