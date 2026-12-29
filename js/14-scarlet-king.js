"use strict";
/* SCP-001 THE SCARLET KING — boss ke-8 (kind 7). Uji langsung: ?boss=7
   Konsep dari SCP Wiki (scp-wiki.wikidot.com), lisensi CC BY-SA 3.0. Gambar prosedural buatan sendiri. */
const SK = 7, RED = "#ff1744", GOLD = "#d4a017";
BOSSES.push(["SCARLET KING", RED, "scarlet"]);
TITLES.push(""); // judul digambar sendiri agar tidak menimpa HUD
DEATH_PATTERN.push((i) => [Math.cos(i * 0.9) * i * 18, Math.sin(i * 0.9) * i * 18]);
const isSK = () => boss && boss.kind === SK;
const SK_COOLDOWN = [1.5, 1.15, 0.9, 0.8]; // jeda dasar fase 1-4
let skDeath = null;

const skSpawn = spawnBoss;
spawnBoss = function () {
  skSpawn();
  if (!isSK()) return;
  Object.assign(boss, { hp: 900, maxHp: 900, open: 0, ulti: 0, roar: 0, shift: 0, stagger: 0, ownPhases: true, cdTable: SK_COOLDOWN.slice(), turn: 0, seals: null });
  [40, 55, 82].forEach((f) => sfx(f, 1.4, "sawtooth", 0.12));
};

/* ---------- Serangan: semua lewat peringatan dulu ---------- */
function skZone(at, h) {
  h.max = h.dur = h.dur || 0.45;
  boss.q.push({ at, total: at, h, spawn() {
    boss.hz.push(h); boss.atk = animClock + 0.6;
    const x = h.r ? h.x : h.x + h.w / 2, y = h.r ? h.y : h.y + h.h / 2;
    makeParticles(x, y, RED, 10, 260); makeParticles(x, y, GOLD, 4, 180);
    impact(0, 4, 180); sfx(60, 0.35, "sawtooth", 0.08);
  } });
}
const spear = (x, at) => skZone(at, { type: "spear", x: clampTo(x, 40, canvas.width) - 30, y: 0, w: 60, h: canvas.height });
const judge = (x, y, at, r = 70) => skZone(at, { type: "sigil", x: clampTo(x, 60, canvas.width), y: clampTo(y, 50, canvas.height), r });
const claw = (y, at, type = "claw") => skZone(at, { type, x: 0, y: clampTo(y, 70, canvas.height) - 55, w: canvas.width, h: 110 });
function columns(safe, at) {
  const w = canvas.width / 5;
  for (let i = 0; i < 5; i++) if (i !== safe) skZone(at, { type: "spear", x: i * w, y: 0, w, h: canvas.height });
}
function tide(gap, at) {
  for (const [y, h] of [[0, gap - 95], [gap + 95, canvas.height - gap - 95]])
    if (h > 0) skZone(at, { type: "tide", x: canvas.width, y, w: 70, h, vx: -380, dur: (canvas.width + 160) / 380 });
}
function fan(x, y, n, at, step = 0.24) {
  const a = aimAt(x, y);
  for (let k = 0; k < n; k++) bossShot(x, y, a + (k - (n - 1) / 2) * step, at + k * 0.1);
}

// Eksklusif fase 4: tentakel dari bawah lalu dari atas, celahnya berselang.
function tentacles() {
  const len = canvas.height * 0.62;
  for (const [at, x0, up] of [[1.3, 40, true], [2.7, 150, false]])
    for (let k = 0; k < 4; k++) skZone(at, { type: "tentacle", up, x: x0 + k * 240, y: up ? canvas.height - len : 0, w: 100, h: len });
}
// Eksklusif fase 4: mahkota runtuh melingkar (celah menghadap tengah arena), lalu pusatnya.
function crownCollapse(px, py) {
  const gap = (Math.round(Math.atan2(canvas.height / 2 - py, canvas.width / 2 - px) / (Math.PI / 4)) + 8) % 8;
  for (let i = 2; i < 8; i++) {
    const a = (gap + i - 0.5) * Math.PI / 4;
    skZone(1.3 + i * 0.1, { type: "crown", x: px + Math.cos(a) * 170, y: py + Math.sin(a) * 170, r: 55 });
  }
  skZone(3.1, { type: "crown", x: px, y: py, r: 85 });
}

const skAttack = bossAttack;
bossAttack = function () {
  if (!isSK()) return skAttack();
  const W = canvas.width, H = canvas.height, px = player.x, py = player.y, p = boss.phase, n = boss.turn++;
  const gap = clampTo(py + (n % 2 ? 120 : -120), 110, H), x = boss.x - 50, y = boss.y;
  sfx(75, 0.7, "sawtooth", 0.07);
  if (p === 4) {
    const i = [0, 1, 2, 1, 2][n % 5];
    boss.cdTable[3] = [1.6, 1.2, 1.9][i]; // jeda pemulihan khas tiap serangan
    if (i === 1) return tentacles();
    if (i === 2) return crownCollapse(px, py);
    // THE END OF ALL REALITY
    boss.ulti = 6;
    addFloatingText(W / 2, 210, "THE END OF ALL REALITY", RED);
    sfx(45, 2.5, "sawtooth", 0.14);
    const col = Math.max(0, Math.min(4, Math.floor(px / (W / 5))));
    const a = col ? col - 1 : 1, b = a === 4 ? 3 : a + 1;
    columns(a, 2); columns(b, 3.6); claw(py, 5.1);
    return;
  }
  const sets = [
    [ () => [0, -170, 170].forEach((o, k) => spear(px + o, 1.1 + k * 0.45)),        // Scarlet Spear
      () => fan(x, y, 7, 0.9),                                                     // Crimson Rain
      () => [0, -180, 180].forEach((o, k) => judge(px + o, py, 1.2 + k * 0.4)),    // Royal Judgment
      () => claw(py, 1.2),                                                         // Shadow Claw
      () => tide(gap, 1.1) ],                                                      // Scarlet Wave
    [ () => { claw(py, 1.1, "chain"); claw(gap, 2, "chain"); },                    // Sevenfold Chains
      () => { spear(px, 1.1); claw(py, 2); },                                      // Guillotine
      () => judge(px, py, 1.4, 140),                                               // Blood Moon
      () => fan(x, y, 11, 0.9, 0.21),                                              // Scarlet Barrage
      () => { for (let i = 0; i < 7; i++) spear((i + 0.5) * W / 7, 1.1 + i * 0.25); } ], // Seven Spears
    [ () => { fan(W * 0.6, 70, 5, 1); fan(W * 0.6, H - 70, 5, 1.7); },             // Reality Rift
      () => tide(gap, 1.1),                                                        // Abyssal Maw
      () => skZone(1.4, { type: "sigil", x: 0, y: py < H / 2 ? 0 : H / 2, w: W, h: H / 2 }), // Eclipse
      () => { fan(x, y, 9, 0.9); fan(x, y, 8, 2, 0.27); },                         // Bloodstorm
      () => { judge(px, py, 1.1); claw(gap, 2); spear(px, 3); } ]                  // King's Wrath
  ];
  const set = sets[p - 1];
  set[n % set.length]();
};

/* ---------- Fase, segel, jendela kelemahan, kematian ---------- */
const sealPos = (b, i) => ({ x: b.x + Math.cos(animClock * 0.6 + i * 0.898) * 140, y: b.y + Math.sin(animClock * 0.6 + i * 0.898) * 140 });
const skUpdate = update;
update = function (dt) {
  if (paused || gameOver || hitStop > 0) return skUpdate(dt);
  if (skDeath && elapsed < skDeath.at) skDeath = null; // game di-reset
  if (skDeath) {
    if (Math.random() < 0.3) makeExplosion(skDeath.x + (Math.random() - 0.5) * 180, skDeath.y + (Math.random() - 0.5) * 220, Math.random() < 0.5 ? RED : GOLD, 1.2);
    if ((skDeath.t -= dt) <= 0) skDeath = null;
  }
  const b = isSK() ? boss : null;
  let before = 0;
  if (b) {
    if (b.entered && !b.greeted) { b.greeted = true; b.roar = b.rest = 1.1; }
    if (b.ulti > 0.4 && !b.q.length && !b.hz.length) b.ulti = 0.4;
    for (const k of ["open", "ulti", "roar", "shift", "stagger"]) {
      const was = b[k];
      b[k] = Math.max(0, was - dt);
      if (k === "ulti" && was > 0 && !b.ulti) { b.open = 4; b.stagger = b.rest = 1.5; addFloatingText(b.x, b.y - 120, "INTI TERBUKA! x2", GOLD); }
    }
    const r = b.hp / b.maxHp, phase = r <= 0.25 ? 4 : r <= 0.5 ? 3 : r <= 0.75 ? 2 : 1;
    if (phase > b.phase && b.hp > 0) {
      Object.assign(b, { phase, q: [], hz: [], rest: 2.2, roar: 2.2, shift: 1.2, stagger: 0, ulti: 0, open: 0, seals: null, turn: 0 });
      enemyBullets = [];
      impact(60, 9, 600); bombFlash = 0.2;
      makeExplosion(b.x, b.y, RED, 3); makeExplosion(b.x, b.y, GOLD, 2);
      addFloatingText(b.x, b.y - 130, "FASE " + phase, RED);
      [50, 100, 300].forEach((f) => sfx(f, 0.9, "sawtooth", 0.1));
    }
    if (b.phase > 1 && !b.seals) b.seals = Array(7).fill(8);
    if (b.seals) for (const bullet of bullets) {
      for (let i = 0; i < 7; i++) {
        const s = sealPos(b, i);
        if (b.seals[i] <= 0 || Math.hypot(bullet.x - s.x, bullet.y - s.y) > bullet.r + 17) continue;
        b.seals[i] -= bullet.damage; makeParticles(s.x, s.y, GOLD, 4, 150); bullet.x = -9999;
        if (b.seals[i] <= 0) {
          makeExplosion(s.x, s.y, GOLD, 1); gainUlt(4); score += 250; sfx(700, 0.2, "triangle", 0.07);
          if (b.seals.every((v) => v <= 0)) { b.open = 7; b.stagger = 1.5; b.q = []; b.rest = 1.5; addFloatingText(b.x, b.y - 120, "TUJUH SEGEL PECAH! x2", GOLD); }
        }
        break;
      }
    }
    before = b.hp;
  }
  skUpdate(dt);
  if (!b) return;
  if (boss !== b) {
    if (b.hp <= 0) {
      skDeath = { x: b.x, y: b.y, t: 2.8, at: elapsed, b: Object.assign(b, { q: [], hz: [], seals: null, atk: 0, roar: 0, flashTimer: 0 }) };
      for (let i = corpses.length - 1; i >= 0; i--) if (corpses[i].name === "boss_scarlet") corpses.splice(i, 1);
      addFloatingText(canvas.width / 2, 200, "THE SCARLET KING TUMBANG", GOLD);
    }
    return;
  }
  if (b.open > 0 && b.hp < before) b.hp -= before - b.hp;
};

/* ---------- Visual ---------- */
Object.assign(ART, {
  tentacle(h, t, k) {
    const len = h.h * Math.min(1, k * 4), base = h.up ? h.y + h.h : h.y, d = h.up ? -1 : 1, cx = h.x + h.w / 2;
    ctx.fillStyle = "#b4004e44"; ctx.fillRect(h.x, h.y, h.w, h.h);
    const pts = Array.from({ length: 9 }, (_, i) => [cx + Math.sin(i + t * 9) * 20 * i / 8, base + d * len * i / 8]);
    shape(pts, "#2a0009", 46); shape(pts, "#8b0046", 26); shape(pts, "#ff6b9d", 5);
  },
  crown(h, t, k) {
    blob(h.x, h.y, h.r, "#d4a01755");
    shape(Array.from({ length: 15 }, (_, i) => { const a = i * Math.PI / 7 + t * 2, r = h.r * (i % 2 ? 0.6 : 1); return [h.x + Math.cos(a) * r, h.y + Math.sin(a) * r]; }), GOLD, 6);
    blob(h.x, h.y, h.r * (1 - k) * 0.7, "#fff3b0");
  },
  spear(h) {
    const cx = h.x + h.w / 2;
    ctx.fillStyle = grad(h.x, 0, h.x + h.w, 0, ["#ff174400", "#ff1744cc", "#ff174400"]); ctx.fillRect(h.x, h.y, h.w, h.h);
    shape([[cx - 14, h.y], [cx + 14, h.y], [cx, h.y + h.h]], "#7f0018");
    shape([[cx, h.y], [cx, h.y + h.h]], "#ffd7de", 4);
  },
  sigil(h, t) {
    hazardPath(h); ctx.fillStyle = "#8b001dbb"; ctx.fill();
    const x = h.r ? h.x : h.x + h.w / 2, y = h.r ? h.y : h.y + h.h / 2, r = h.r || h.h / 2;
    shape(Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 2.693 + t * 3) * r, y + Math.sin(i * 2.693 + t * 3) * r]), GOLD, 3);
    blob(x, y, r * 0.25, RED);
  },
  claw(h) {
    ctx.fillStyle = "#14000699"; ctx.fillRect(h.x, h.y, h.w, h.h);
    for (let i = 0; i < 4; i++) {
      const y = h.y + 12 + i * 29;
      shape([[h.x + h.w, y - 9], [h.x + 40, y], [h.x + h.w, y + 9]], "#3b0010");
      shape([[h.x + h.w, y], [h.x + 40, y]], RED, 3);
    }
  },
  chain(h, t) {
    const y = h.y + h.h / 2;
    ctx.fillStyle = "#ff174455"; ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 6;
    for (let x = h.x, i = 0; x < h.w; x += 30, i++) { ctx.beginPath(); ctx.ellipse(x, y + Math.sin(x * 0.03 + t * 20) * 14, 20, i % 2 ? 6 : 14, 0, 0, 7); ctx.stroke(); }
  },
  tide(h, t) {
    ctx.fillStyle = grad(h.x, 0, h.x + h.w, 0, [RED, "#4a0010", "#00000000"]); ctx.fillRect(h.x, h.y, h.w, h.h);
    for (let y = h.y; y < h.y + h.h - 20; y += 26) shape([[h.x, y], [h.x - 22 - Math.sin(t * 15 + y) * 8, y + 13], [h.x, y + 26]], "#ffd7de");
  }
});

function skPose(b) {
  if (!b.entered) return "entrance";
  if (b.shift > 0) return "transition";
  if (b.roar > 0) return "roar";
  if (b.stagger > 0) return "stagger";
  if (b.ulti > 0) return "ultimate";
  if (b.q.some((i) => i.h && i.h.type === "tentacle") || b.hz.some((h) => h.type === "tentacle")) return "tentacle";
  if (b.atk > animClock) return "attack";
  return b.q.length ? "charge" : "idle";
}
function drawKing(b, pose) {
  const t = animClock, is = (p) => pose === p, enter = is("entrance") ? Math.min(1, b.t / 2.5) : 1;
  const charge = b.q.reduce((m, i) => Math.max(m, 1 - i.at / i.total), 0);
  const thrust = is("attack") ? Math.sin(Math.min(1, Math.max(0, (b.atk - t) / 0.6)) * Math.PI) : 0;
  const lift = { ultimate: -110 + Math.sin(t * 30) * 4, transition: -90, charge: -20 - 60 * charge, roar: 25, stagger: 60, tentacle: -30, attack: 10 }[pose] ?? Math.sin(t * 2) * 10;
  const jaw = { roar: 32, transition: 24, attack: 14, ultimate: 18 }[pose] || 0;
  ctx.save(); ctx.translate(b.x + (is("transition") ? Math.sin(t * 60) * 5 : 0), b.y + Math.sin(t * 1.8) * 7);
  if (is("entrance")) for (let i = 0; i < 5; i++) { // retakan portal membuka
    ctx.strokeStyle = i % 2 ? "#000" : RED; ctx.lineWidth = 10 - i;
    ctx.beginPath(); ctx.ellipse(0, 0, (8 + i * 26) * enter, 150 + i * 14, Math.sin(t * 2 + i) * 0.2, 0, 7); ctx.stroke();
  }
  const sc = (0.3 + 0.7 * enter) * (1 + Math.sin(t * 2.4) * 0.025);
  ctx.scale(sc, sc); ctx.globalAlpha *= enter;
  if (is("stagger")) ctx.rotate(0.18 + Math.sin(t * 25) * 0.03);
  const R = b.phase === 4 ? 230 : 170, aura = ctx.createRadialGradient(0, 0, 30, 0, 0, R);
  aura.addColorStop(0, "#ff174488"); aura.addColorStop(1, "#ff174400"); blob(0, 0, R, aura);
  for (let i = -3; i <= 3; i++) {
    const out = is("tentacle");
    const ex = out ? -170 - Math.abs(i) * 12 + Math.sin(t * 10 + i) * 25 : i * 34 + Math.sin(t * 2 + i * 2) * 34;
    const ey = out ? i * 55 : 150;
    ctx.beginPath(); ctx.moveTo(i * 16, 50);
    ctx.quadraticCurveTo(i * 45 + Math.sin(t * 3 + i) * 30, out ? i * 20 + 100 : 100, ex, ey);
    ctx.strokeStyle = "#2a0009"; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = "#8b001d"; ctx.lineWidth = 4; ctx.stroke();
  }
  for (const s of [-1, 1]) {
    const hx = s * (is("roar") ? 140 : 112) - thrust * 60, hy = 20 + lift;
    shape([[s * 45, -35], [s * 95, 5 + lift / 2], [hx, hy]], "#4a0010", 22);
    for (let f = -1; f <= 1; f++) shape([[hx, hy], [hx + s * 18 - thrust * 24, hy + 22 + f * 14]], GOLD, 5);
  }
  shape([[-75, -45], [0, -20], [75, -45], [38, 45], [20, 100], [-20, 100], [-38, 45]], b.flashTimer > 0 ? "#ff8a9a" : "#5c0014");
  shape([[-75, -45], [0, -20], [75, -45], [38, 45], [0, 75], [-38, 45], [-75, -45]], GOLD, 4);
  blob(0, 12, 13 + Math.sin(t * 8) * 3 + (b.open > 0 ? 10 : 0), b.open > 0 ? "#fff3b0" : RED);
  ctx.translate(0, is("stagger") ? 18 : is("roar") ? -10 : 0); // kepala
  for (const s of [-1, 1]) shape([[s * 18, -75], [s * 62, -88], [s * 72, -132], [s * 48, -105], [s * 14, -98]], "#14000a");
  shape([[-30, -95], [30, -95], [22, -45], [0, -30 + jaw / 3], [-22, -45]], "#1c0308");
  shape([[-32, -92], [-36, -122], [-24, -105], [-18, -132], [-8, -108], [0, -145], [8, -108], [18, -132], [24, -105], [36, -122], [32, -92]], GOLD);
  for (let i = -3; i <= 3; i++) blob(i * 10, -98, 3, RED);
  blob(-12, -72, is("stagger") ? 3 : 6, "#ffd34d"); blob(12, -72, is("stagger") ? 3 : 6, "#ffd34d");
  if (jaw) shape([[-15, -55], [15, -55], [0, -45 + jaw]], RED);
  if (is("charge") || is("ultimate")) blob(0, -170, is("ultimate") ? 26 + Math.sin(t * 20) * 6 : 5 + 18 * charge, "#ffd7de");
  if (is("roar") || is("transition")) for (let i = 0; i < 3; i++) { // roar: keluar, transisi: tersedot
    const r = (t * 260 + i * 80) % 240;
    ctx.strokeStyle = i % 2 ? GOLD : RED; ctx.lineWidth = 6 - i;
    ctx.beginPath(); ctx.arc(0, -55, is("roar") ? r + 20 : 260 - r, 0, 7); ctx.stroke();
  }
  ctx.restore();
  if (b.seals) b.seals.forEach((v, i) => {
    if (v <= 0) return;
    const p = sealPos(b, i);
    shape([[b.x, b.y], [p.x, p.y]], "#d4a01766", 3); blob(p.x, p.y, 17, "#3b0010");
    shape(Array.from({ length: 4 }, (_, k) => [p.x + Math.cos(k * 2.094 - t) * 14, p.y + Math.sin(k * 2.094 - t) * 14]), GOLD, 3);
  });
}
// Gelap dan retakan digambar sebelum boss dan pemain supaya keduanya tetap terang.
function skBackdrop(b) {
  const W = canvas.width, H = canvas.height, t = animClock;
  ctx.save();
  if (b.phase > 2 || b.ulti > 0) {
    ctx.fillStyle = b.ulti > 0 ? "rgba(5,0,3,.65)" : "rgba(70,0,18,.35)"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { // retakan ruang
      const a = i * 1.05 + 0.4;
      shape([0, 1, 2, 3].map((s) => [b.x + Math.cos(a + (s % 2) * 0.2) * s * 110, b.y + Math.sin(a + (s % 2) * 0.2) * s * 90]), "#ff174466", 3);
    }
    for (let i = 0; i < 24; i++) { const q = (rnd(i) + t * 0.4) % 1, x = rnd(i + 3) * W, y = rnd(i + 7) * H; blob(x + (b.x - x) * q, y + (b.y - y) * q, 3 * (1 - q) + 1, RED); }
  }
  if (b.ulti > 0) for (let i = 0; i < 7; i++) blob(W / 2 + Math.cos(t + i * 0.898) * 190, H / 2 + Math.sin(t + i * 0.898) * 150, 11, "#ff1744aa");
  ctx.restore();
}
const skDraw = drawBoss;
drawBoss = function () {
  if (isSK()) {
    skBackdrop(boss); drawKing(boss, skPose(boss)); drawEffects();
    return;
  }
  skDraw();
  if (!skDeath) return;
  const k = 1 - skDeath.t / 2.8, { x, y } = skDeath;
  ctx.save();
  if (k < 0.45) { // tubuh retak
    ctx.globalAlpha = 1 - k; drawKing(skDeath.b, "stagger"); ctx.globalAlpha = 1;
    for (let i = 0; i < 8; i++) shape([[x, y], [x + Math.cos(i * 0.8) * k * 260, y + Math.sin(i * 0.8) * k * 260]], "#fff3b0", 4);
  } else {
    const m = (k - 0.45) / 0.55;
    ctx.globalAlpha = 1 - m;
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? GOLD : RED; ctx.lineWidth = 14 - i * 2; ctx.beginPath(); ctx.arc(x, y, m * (200 + i * 160), 0, 7); ctx.stroke(); }
    shape([[-32, 0], [-36, -30], [0, -53], [36, -30], [32, 0]].map(([a, c]) => [x + a, y - 90 + c + m * m * 420]), GOLD);
  }
  ctx.restore();
};

// Peringatan zona: satu gaya per jenis serangan.
const TINT = { spear: RED, claw: "#c026d3", chain: GOLD, tide: "#ff8fab", sigil: RED, tentacle: "#ff2d75", crown: "#ffd34d" };
const TELE = {
  spear(h) { for (let i = 0; i < 4; i++) { const y = h.y + (animClock * 1.5 + i / 4) % 1 * h.h; shape([[h.x + h.w * 0.25, y - 14], [h.x + h.w / 2, y], [h.x + h.w * 0.75, y - 14]], GOLD, 3); } },
  claw(h, k) { for (let i = 0; i < 4; i++) { const y = h.y + 12 + i * 29; shape([[h.w, y], [h.w * (1 - k), y]], "#000000aa", 9); } },
  chain(h) { for (let x = 10; x < h.w; x += 40) blob(x, h.y + h.h / 2, 5, GOLD); },
  tide(h) { const y = h.y + h.h / 2; for (let x = 60; x < canvas.width; x += 120) shape([[x + 18, y - 18], [x, y], [x + 18, y + 18]], "#ffd7de", 5); },
  sigil(h, k) { blob(h.r ? h.x : h.x + h.w / 2, h.r ? h.y : h.y + h.h / 2, (h.r || h.h / 2) * k, "#ff174455"); },
  tentacle(h, k) {
    const base = h.up ? h.y + h.h : h.y, d = h.up ? -1 : 1, cx = h.x + h.w / 2;
    blob(cx, base, 30 + 30 * k, "#14000acc");
    shape(Array.from({ length: 12 }, (_, i) => [cx + Math.sin(i * 1.4 + animClock * 8) * 14, base + d * h.h * k * i / 11]), "#ff2d75", 4);
  },
  crown(h, k) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (1.8 - 0.8 * k), 0, 7); ctx.stroke();
    const y = h.y - 30 - (1 - k) * 60;
    shape([[h.x - 18, y + 14], [h.x - 18, y - 8], [h.x - 8, y + 2], [h.x, y - 14], [h.x + 8, y + 2], [h.x + 18, y - 8], [h.x + 18, y + 14]], GOLD);
  }
};
function skWarn(zone, k) {
  const h = zone.vx ? { ...zone, x: 0, w: canvas.width } : zone;
  ctx.save();
  hazardPath(h); ctx.globalAlpha = 0.06 + 0.2 * k; ctx.fillStyle = TINT[h.type]; ctx.fill();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = TINT[h.type]; ctx.lineWidth = 2; ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
  TELE[h.type](h, k);
  ctx.restore();
}

const skTele = drawTelegraphs;
drawTelegraphs = function () {
  if (!isSK()) return skTele();
  const b = boss, W = canvas.width, H = canvas.height, t = animClock;
  // Renderer generik hanya boleh melihat peluru; zona (tanpa x/y/angle) digambar di sini.
  const q = b.q, hz = b.hz;
  b.q = q.filter((i) => !i.h); b.hz = [];
  skTele();
  b.q = q; b.hz = hz;
  for (const i of q) if (i.h && i.at <= 1.3) skWarn(i.h, 1 - Math.max(0, i.at) / 1.3);
  for (const h of hz) { ctx.save(); ART[h.type](h, t, 1 - h.dur / h.max); ctx.restore(); }
  if (!b.entered) { // setelah foreground, supaya judul tidak tertutup
    ctx.save(); ctx.textAlign = "center"; ctx.fillStyle = RED; ctx.font = "bold 34px Georgia";
    ctx.fillText("SCP-001 · THE SCARLET KING", canvas.width * 0.42, canvas.height * 0.55); ctx.restore();
    return;
  }
  ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 11px Georgia"; ctx.fillStyle = GOLD;
  ctx.fillText("SCP-001 · THE CRIMSON SOVEREIGN" + (b.seals ? " · SEGEL " + b.seals.filter((v) => v > 0).length + "/7" : ""), W / 2, 169);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i < b.phase ? RED : "#4b2a30"; ctx.fillRect(W / 2 - 46 + i * 24, 176, 20, 5); }
  ctx.restore();
};
