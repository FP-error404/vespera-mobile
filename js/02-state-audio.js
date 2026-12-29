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
let lives = CONFIG.startLives;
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

function startBgm() {
  if (!audioEnabled || bgmTimer || !audioCtx) return;
  const notes = [220, 277.18, 329.63, 440, 329.63, 277.18, 196, 246.94];
  bgmTimer = window.setInterval(() => {
    if (!audioEnabled || paused || gameOver || !audioCtx || audioCtx.state !== "running") return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = notes[bgmStep++ % notes.length];
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.012, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }, 220);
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
  lives = CONFIG.startLives;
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
