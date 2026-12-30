"use strict";
/* Satu PNG per aktor/efek, satu baris per animasi.
   Setelah PNG tersedia, masukkan namanya ke READY. Selain itu dipakai gambar V3. */
const READY = new Set();
const SPRITES = {};
function define(name, dir, w, h, spec) {
  const animations = {};
  spec.split(" ").forEach((s, row) => {
    const [n, count, ms, loop] = s.split(":");
    animations[n] = { row, frameCount: +count, frameDuration: +ms, loop: !!loop };
  });
  const list = Object.values(animations);
  SPRITES[name] = { file: `asset/${dir}/${name}_sheet.png`, frameWidth: w, frameHeight: h,
    columns: Math.max(...list.map((a) => a.frameCount)), rows: list.length, anchor: { x: 0.5, y: 0.5 }, animations };
}
const E = "idle:6:130:1 move:6:100:1 charge:6:110 attack:8:50 hurt:3:40 death:8:70";
for (const n of ["drifter", "spreader", "orb", "sniper", "weaver", "bomber"]) define(n, "enemies", 224, 224, E);
define("shielder", "enemies", 224, 224, E + " open:5:70 close:5:70 guard:4:140:1");
define("charger", "enemies", 224, 224, E + " dash:4:60:1 recover:5:130");
const B = "idle:8:120:1 intro:10:110 charge:10:90 attack:12:80 hurt:3:50 phase:10:140 death:12:120";
for (const n of ["artillery", "weaver", "singularity"]) define("boss_" + n, "bosses", 320, 320, B);
define("boss_charger", "bosses", 320, 320, B + " dash:6:60:1");
for (const [n, w, h, c, loop] of [["fire_breath",512,256,8,1], ["fire_explosion",256,256,10], ["meteor_fall",192,256,6,1],
  ["meteor_impact",320,320,10], ["lightning_strike",256,512,8], ["chain_lightning",512,128,6,1], ["energy_beam",512,128,6,1],
  ["shockwave",384,384,8], ["large_explosion",384,384,12], ["energy_vortex",384,384,8,1]])
  define(n, "effects", w, h, `play:${c}:70${loop ? ":1" : ""}`);

const sheetCache = {}, corpses = [], fx = [], later = [];
let animClock = 0, lastElapsed = 0;
function sheet(name) {
  if (!READY.has(name)) return null;
  const img = sheetCache[name] || (sheetCache[name] = loadImage(SPRITES[name].file));
  return img.complete && img.naturalWidth && !img.failed ? img : null;
}
function drawFrame(name, anim, time, x, y, height) {
  const img = sheet(name);
  if (!img) return false;
  const d = SPRITES[name], a = d.animations[anim] || Object.values(d.animations)[0];

  // Gunakan ukuran cell aktual dari PNG, bukan mengasumsikan semua hasil
  // generator selalu berukuran 320x320. Beberapa sheet (mis. Dragon dan
  // Leviathan) memiliki grid yang sama tetapi resolusi sumber lebih kecil.
  const columns = d.columns || Math.max(1, ...Object.values(d.animations).map((v) => v.frameCount));
  const rows = d.rows || (Math.max(0, ...Object.values(d.animations).map((v) => v.row)) + 1);
  const sourceFrameWidth = img.naturalWidth / columns;
  const sourceFrameHeight = img.naturalHeight / rows;
  if (!Number.isFinite(sourceFrameWidth) || !Number.isFinite(sourceFrameHeight) ||
      sourceFrameWidth <= 0 || sourceFrameHeight <= 0 || a.row >= rows) return false;

  let f = Math.floor(Math.max(0, time) * 1000 / a.frameDuration);
  f = a.loop ? f % a.frameCount : Math.min(f, a.frameCount - 1);
  const w = height * d.frameWidth / d.frameHeight;
  ctx.drawImage(img,
    f * sourceFrameWidth, a.row * sourceFrameHeight, sourceFrameWidth, sourceFrameHeight,
    x - w * d.anchor.x, y - height * d.anchor.y, w, height);
  return true;
}
function playAnim(o, anim) {
  if (o.anim !== anim) { o.anim = anim; o.animAt = animClock; }
  return animClock - o.animAt;
}
function enemyAnim(e) {
  if (e.flashTimer > 0) return "hurt";
  if (e.type === "charger" && e.chargeState !== "approach") return { aim: "charge", dash: "dash", cooldown: "recover" }[e.chargeState];
  if (e.atk > animClock) return "attack";
  if (e.warning > 0) return "charge";
  if (e.type === "shielder") return e.shieldClock >= 2.25 ? "open" : e.shieldClock < 0.35 ? "close" : "guard";
  return e.vx ? "move" : "idle";
}
function drawEnemySheet(e) { const a = enemyAnim(e); return drawFrame(e.type, a, playAnim(e, a), 0, 0, e.r * 3); }
const bossId = (b) => "boss_" + b.id;
function bossAnim(b) {
  if (!b.entered) return "intro";
  if (b.phaseUntil > animClock) return "phase";
  if (b.state === "dash") return b.kind === 2 ? "dash" : "attack";
  if (b.atk > animClock) return "attack";
  if (b.state === "warn" || b.q.length) return "charge";
  return b.flashTimer > 0 ? "hurt" : "idle";
}
function drawBossSheet() { const a = bossAnim(boss); return drawFrame(bossId(boss), a, playAnim(boss, a), 0, 0, 240); }
function spawnFx(name, x, y, height) { if (fx.length < 12) fx.push({ name, x, y, height, at: animClock }); }
function onBossStrike(h) {
  boss.atk = animClock + 0.6;
  if (h.r) spawnFx(["meteor_impact", "lightning_strike", "fire_explosion", "large_explosion"][boss.kind], h.x, h.y, h.r * 2.4);
}
const TITLES = ["THE METEOR DESTROYER", "THE STORM EMPRESS", "THE INFERNAL DRAGON", "THE COSMIC DEVOURER", "THE TEMPEST COIL", "THE ABYSSAL TIDE", "THE WORLDROOT SENTINEL"];
const DEATH_PATTERN = [
  (i) => [Math.sin(i * 7) * 70, Math.cos(i * 5) * 50],
  (i) => [(i % 2 ? 1 : -1) * i * 16, (i % 4 < 2 ? 1 : -1) * i * 16],
  (i) => [Math.sin(i * 2) * 24, 70 - i * 22],
  (i) => [Math.cos(i) * (100 - i * 12), Math.sin(i) * (100 - i * 12)],
  (i) => [(i % 2 ? 40 : -40), i * 20 - 80],
  (i) => [i * 26 - 90, Math.sin(i) * 45],
  (i) => [Math.sin(i * 3) * 80, 90 - i * 8]
];
function drawEffects() {
  for (const c of corpses) drawFrame(c.name, "death", animClock - c.at, c.x, c.y, c.height);
  for (const f of fx) drawFrame(f.name, "play", animClock - f.at, f.x, f.y, f.height);
  if (!boss) return;
  if (boss.kind === 0) for (const h of boss.q) if (h.r && h.at < 0.7) drawFrame("meteor_fall", "play", animClock, h.x, h.y - Math.max(0, h.at) * 600, 130);
  if (!boss.entered) {
    ctx.save(); ctx.textAlign = "center"; ctx.fillStyle = boss.color;
    const k = Math.min(1, boss.t * 2);
    ctx.globalAlpha = k; ctx.font = "bold " + (62 - 26 * k) + "px Georgia";
    ctx.fillText(TITLES[boss.kind], canvas.width / 2, canvas.height * 0.34);
    ctx.restore();
  }
}
const animBaseDrawBoss = drawBoss;
drawBoss = function () { animBaseDrawBoss(); drawEffects(); };
const animBaseShoot = enemyShoot;
enemyShoot = function (e) { e.atk = animClock + 0.4; e.anim = null; animBaseShoot(e); };
const animBaseUpdate = update;
update = function (dt) {
  if (paused) return animBaseUpdate(dt);
  const before = enemies.slice(), b = boss, phase = b && b.phase;
  animBaseUpdate(dt);
  if (elapsed < lastElapsed) corpses.length = fx.length = later.length = 0;
  lastElapsed = elapsed;
  animClock += dt;
  for (const e of before) if (e.hp <= 0 && !enemies.includes(e))
    corpses.push({ name: e.type, x: e.x, y: e.y, height: e.r * 3, at: animClock, end: animClock + 0.56 });
  if (b && b === boss && b.phase > phase) { b.phaseUntil = animClock + 1.4; spawnFx("shockwave", b.x, b.y, 360); }
  if (b && !boss && b.hp <= 0) {
    corpses.push({ name: bossId(b), x: b.x, y: b.y, height: 240, at: animClock, end: animClock + 1.44 });
    for (let i = 0; i < 8; i++) {
      const [dx, dy] = DEATH_PATTERN[b.kind](i);
      later.push({ at: animClock + i * 0.16, x: b.x + dx, y: b.y + dy, color: b.color });
    }
  }
  for (let i = later.length - 1; i >= 0; i--) if (later[i].at <= animClock) {
    const l = later.splice(i, 1)[0];
    makeExplosion(l.x, l.y, l.color, 0.8); spawnFx(l.color === "#ef4444" ? "fire_explosion" : "large_explosion", l.x, l.y, 150);
  }
  for (let i = corpses.length - 1; i >= 0; i--) if (corpses[i].end <= animClock) corpses.splice(i, 1);
  for (let i = fx.length - 1; i >= 0; i--) if (animClock - fx[i].at > 0.85) fx.splice(i, 1);
};
