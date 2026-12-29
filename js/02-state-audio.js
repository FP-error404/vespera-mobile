"use strict";

/* ============================================================
   3. KEADAAN GAME
   ============================================================ */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let player;
let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];
let score = 0;
let combo = 0;
let bestCombo = 0;
let comboTimer = 0;
let playerHp = CONFIG.startHp;
let bombs = CONFIG.startBombs;
let elapsed = 0;
let scroll = 0;
let spawnTimer = 0;
let shootTimer = 0;
let bombFlash = 0;
let gameOver = false;
let currentCharacter = "vespera";
let floatingTexts = [];
let explosions = [];
let powerups = [];
let boss = null;
let bossCount = 0;
let nextBossAt = 60;
let waveTimer = 17;
let waveNumber = 0;
let waveRecords = new Map();
let activeWaveLabel = "WAVE 0 · BERTAHAN";
let comboRewardTier = 0;
let shake = 0;
let shakeTimer = 0;
let shakeDur = 1;
let hitStop = 0;
const sfxLast = {};
let slowMoTimer = 0;
let rankFlash = 0;
let tutorialTimer = 5;
let paused = false;
let lastRank = 1;
let kills = 0;
let grazeCount = 0;
let effectTimers = { rapid: 0, spread: 0 };
let highScore = 0;
let audioCtx = null;
let audioEnabled = true;
let bgmTimer = null;
let bgmStep = 0;

try { highScore = Number(localStorage.getItem("vespera-high")) || 0; } catch (_) {}

function ensureAudio() {
  if (!audioEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    startBgm();
  } catch (error) {
    console.warn("Audio tidak tersedia:", error);
  }
}

function sfx(freq, dur, type = "square", vol = 0.08) {
  if (!audioEnabled) return;
  try {
    const key = type + freq, t = performance.now();
    if (t - (sfxLast[key] || 0) < 60) return;
    sfxLast[key] = t;
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freq), now);
    gain.gain.setValueAtTime(Math.max(0.001, vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.025, dur));
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + Math.max(0.03, dur));
  } catch (_) {}
}

// Musik prosedural berlapis: chord, bass, melodi, drum. Boss menambah lapisan.
function tone(f, d, type, vol, end) {
  const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (end) o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + d + 0.02);
}
function startBgm() {
  if (!audioEnabled || bgmTimer || !audioCtx) return;
  const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 164.8, 196], [196, 246.9, 293.7]];
  const melody = [2, -1, 1, 2, -1, 0, 1, -1, 2, 1, -1, 0, 1, -1, 2, 1];
  bgmTimer = window.setInterval(() => {
    if (!audioEnabled || paused || gameOver || audioCtx.state !== "running") return;
    const step = bgmStep++ % 16, chord = chords[Math.floor((bgmStep - 1) / 16) % 4];
    const fight = Boolean(boss), final = fight && boss.phase === 3;
    if (step === 0) chord.forEach((f) => tone(f, 2.4, "triangle", 0.012));
    if (step % (fight ? 2 : 4) === 0) tone(chord[0] / 2, 0.25, fight ? "sawtooth" : "triangle", 0.03);
    if (step % (fight ? 4 : 8) === 0) tone(130, 0.14, "sine", 0.08, 40);
    if (step % 4 === 2) tone(6000, 0.03, "square", 0.004);
    const n = melody[step];
    if (n >= 0) tone(chord[n] * 2, 0.22, "square", 0.009);
    if (final) tone(chord[step % 3] * 4, 0.1, "sawtooth", 0.008);
  }, 150);
}

function stopBgm() {
  if (bgmTimer) window.clearInterval(bgmTimer);
  bgmTimer = null;
}

window.addEventListener("pointerdown", ensureAudio, { once: true });
window.addEventListener("keydown", ensureAudio, { once: true });

function resetGame() {
  player = {
    x: 220,
    y: canvas.height / 2,
    facing: 1,
    invincible: 0
  };
  bullets = [];
  enemyBullets = [];
  enemies = [];
  particles = [];
  floatingTexts = [];
  explosions = [];
  powerups = [];
  boss = null;
  bossCount = 0;
  score = 0;
  combo = 0;
  bestCombo = 0;
  comboTimer = 0;
  playerHp = CONFIG.startHp;
  resetArsenal();
  bombs = CONFIG.startBombs;
  elapsed = 0;
  spawnTimer = 350;
  shootTimer = 0;
  bombFlash = 0;
  shake = shakeTimer = hitStop = 0;
  slowMoTimer = 0;
  rankFlash = 0;
  tutorialTimer = 5;
  paused = false;
  lastRank = 1;
  kills = 0;
  grazeCount = 0;
  effectTimers = { rapid: 0, spread: 0 };
  nextBossAt = 60;
  waveTimer = 17;
  waveNumber = 0;
  waveRecords.clear();
  activeWaveLabel = "WAVE 0 · BERTAHAN";
  comboRewardTier = 0;
  gameOver = false;
  resetInput();
  document.body.classList.remove("is-over");
  document.getElementById("overlay").classList.remove("show");
  document.getElementById("pauseOverlay").classList.remove("show");
  document.getElementById("pauseButton").textContent = "Ⅱ";
  document.getElementById("bossHud").classList.remove("show");
  stopBgm();
  if (audioEnabled && audioCtx && audioCtx.state === "running") startBgm();
  updateHud();
}

function rank() {
  return 1 + Math.floor(elapsed / 30);
}
