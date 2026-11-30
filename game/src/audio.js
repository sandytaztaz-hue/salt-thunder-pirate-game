// audio.js — synthesized sea sounds: no audio files, every effect is WebAudio.
// Cannon booms, splashes, hull hits, Gorm's roar and a coin chime.

let actx = null;
let muted = false;

function ctx() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
  }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}

function noiseBurst(ac, dur, freq, gain) {
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start();
}

function tone(ac, freq, dur, type, gain, slideTo) {
  const o = ac.createOscillator();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur);
}

export function playSfx(name) {
  if (muted) return;
  const ac = ctx();
  if (!ac) return;
  try {
    if (name === 'cannon') {
      noiseBurst(ac, 0.5, 320, 0.9);
      tone(ac, 90, 0.4, 'sine', 0.7, 40);
    } else if (name === 'splash') {
      noiseBurst(ac, 0.35, 900, 0.35);
    } else if (name === 'hit') {
      noiseBurst(ac, 0.25, 500, 0.6);
      tone(ac, 140, 0.2, 'square', 0.25, 70);
    } else if (name === 'enemyHit') {
      tone(ac, 520, 0.12, 'square', 0.2, 300);
    } else if (name === 'gorm') {
      tone(ac, 70, 1.1, 'sawtooth', 0.4, 45);
      noiseBurst(ac, 0.9, 200, 0.4);
    } else if (name === 'slam') {
      noiseBurst(ac, 0.7, 180, 1.0);
      tone(ac, 60, 0.6, 'sine', 0.8, 30);
    } else if (name === 'repair') {
      tone(ac, 440, 0.1, 'sine', 0.25);
      tone(ac, 660, 0.15, 'sine', 0.25);
    } else if (name === 'board') {
      tone(ac, 880, 0.1, 'triangle', 0.3);
      tone(ac, 1174, 0.18, 'triangle', 0.3);
      tone(ac, 1568, 0.25, 'triangle', 0.25);
    }
  } catch (err) {
    // Audio is decoration; a blocked context must never break the game.
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
