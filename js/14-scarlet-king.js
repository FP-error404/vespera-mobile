"use strict";
/* SCP-001 THE SCARLET KING — boss ke-8 (kind 7). Uji langsung: ?boss=7
   Konsep dari SCP Wiki (scp-wiki.wikidot.com), lisensi CC BY-SA 3.0. Gambar prosedural buatan sendiri. */
const SK = 7, RED = "#ff1744", GOLD = "#d4a017";
BOSSES.push(["SCARLET KING", RED, "scarlet"]);
TITLES.push("SCP-001 · THE SCARLET KING");
DEATH_PATTERN.push((i) => [Math.cos(i * 0.9) * i * 18, Math.sin(i * 0.9) * i * 18]);
const isSK = () => boss && boss.kind === SK;
let skDeath = null;

const skSpawn = spawnBoss;
spawnBoss = function () {
  skSpawn();
  if (!isSK()) return;
  Object.assign(boss, { hp: 900, maxHp: 900, open: 0, ulti: 0, roar: 2, turn: 0, seals: null });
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

const skAttack = bossAttack;
bossAttack = function () {
  if (!isSK()) return skAttack();
  const W = canvas.width, H = canvas.height, px = player.x, py = player.y, p = boss.phase, n = boss.turn++;
  const gap = clampTo(py + (n % 2 ? 120 : -120), 110, H), x = boss.x - 50, y = boss.y;
  sfx(75, 0.7, "sawtooth", 0.07);
  if (p === 4 && n % 4 === 0) {                     // THE END OF ALL REALITY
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
  const set = sets[Math.min(p, 3) - 1];
  set[n % set.length]();
};

/* ---------- Fase, segel, jendela kelemahan, kematian ---------- */
const sealPos = (b, i) => ({ x: b.x + Math.cos(animClock * 0.6 + i * 0.898) * 140, y: b.y + Math.sin(animClock * 0.6 + i * 0.898) * 140 });
const skUpdate = update;
update = function (dt) {
  if (paused || gameOver || hitStop > 0) return skUpdate(dt);
  if (elapsed < 1) skDeath = null;
  if (skDeath) {
    if (Math.random() < 0.3) makeExplosion(skDeath.x + (Math.random() - 0.5) * 180, skDeath.y + (Math.random() - 0.5) * 220, Math.random() < 0.5 ? RED : GOLD, 1.2);
    if ((skDeath.t -= dt) <= 0) skDeath = null;
  }
  const b = isSK() ? boss : null;
  let before = 0;
  if (b) {
    for (const k of ["open", "ulti", "roar"]) {
      const was = b[k];
      b[k] = Math.max(0, was - dt);
      if (k === "ulti" && was > 0 && !b.ulti) { b.open = 4; addFloatingText(b.x, b.y - 120, "INTI TERBUKA! x2", GOLD); }
    }
    const r = b.hp / b.maxHp, phase = r <= 0.25 ? 4 : r <= 0.5 ? 3 : r <= 0.75 ? 2 : 1;
    if (phase > b.phase && b.hp > 0) {
      Object.assign(b, { phase, q: [], hz: [], rest: 1.8, roar: 1.8, ulti: 0, open: 0, seals: null, turn: 0 });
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
          if (b.seals.every((v) => v <= 0)) { b.open = 7; b.q = []; b.rest = 1.5; addFloatingText(b.x, b.y - 120, "TUJUH SEGEL PECAH! x2", GOLD); }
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
      skDeath = { x: b.x, y: b.y, t: 2.5 };
      for (let i = corpses.length - 1; i >= 0; i--) if (corpses[i].name === "boss_scarlet") corpses.splice(i, 1);
      addFloatingText(canvas.width / 2, 200, "THE SCARLET KING TUMBANG", GOLD);
    }
    return;
  }
  if (!(b.cd > -99)) b.cd = 0.8; // tabel cooldown lama hanya punya 3 fase
  if (b.open > 0 && b.hp < before) b.hp -= before - b.hp;
};

/* ---------- Visual ---------- */
Object.assign(ART, {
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

function drawKing() {
  const b = boss, t = animClock, cast = b.q.length > 0, strike = b.atk > t, enter = b.entered ? 1 : Math.min(1, b.t / 2);
  ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 1.8) * 7);
  if (!b.entered) for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = i % 2 ? "#000" : RED; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 0, 70 + i * 24, 130 + i * 20, Math.sin(t * 2 + i) * 0.3, 0, 7); ctx.stroke();
  }
  ctx.scale(0.3 + 0.7 * enter, 0.3 + 0.7 * enter);
  if (b.open > 0) ctx.rotate(0.14 + Math.sin(t * 25) * 0.03); // stagger
  const aura = ctx.createRadialGradient(0, 0, 30, 0, 0, b.phase === 4 ? 230 : 170);
  aura.addColorStop(0, "#ff174488"); aura.addColorStop(1, "#ff174400");
  blob(0, 0, b.phase === 4 ? 230 : 170, aura);
  for (let i = -3; i <= 3; i++) { // tentakel
    ctx.beginPath(); ctx.moveTo(i * 16, 50);
    ctx.quadraticCurveTo(i * 45 + Math.sin(t * 3 + i) * 30, 100, i * 34 + Math.sin(t * 2 + i * 2) * 34, 150);
    ctx.strokeStyle = "#2a0009"; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = "#8b001d"; ctx.lineWidth = 4; ctx.stroke();
  }
  const lift = b.ulti > 0 ? -105 : cast ? -55 : Math.sin(t * 2) * 10, reach = strike ? 45 : 0;
  for (const s of [-1, 1]) { // lengan dan cakar
    const hx = s * 112 - reach, hy = 20 + lift;
    shape([[s * 45, -35], [s * 95, 5 + lift / 2], [hx, hy]], "#4a0010", 22);
    for (let f = -1; f <= 1; f++) shape([[hx, hy], [hx + s * 18 - reach / 3, hy + 22 + f * 14]], GOLD, 5);
  }
  const hit = b.flashTimer > 0;
  shape([[-75, -45], [0, -20], [75, -45], [38, 45], [20, 100], [-20, 100], [-38, 45]], hit ? "#ff8a9a" : "#5c0014");
  shape([[-75, -45], [0, -20], [75, -45], [38, 45], [0, 75], [-38, 45], [-75, -45]], GOLD, 4);
  blob(0, 12, 13 + Math.sin(t * 8) * 3 + (b.open > 0 ? 10 : 0), b.open > 0 ? "#fff3b0" : RED);
  for (const s of [-1, 1]) shape([[s * 18, -75], [s * 62, -88], [s * 72, -132], [s * 48, -105], [s * 14, -98]], "#14000a"); // tanduk
  shape([[-30, -95], [30, -95], [22, -45], [0, -30], [-22, -45]], "#1c0308");
  shape([[-32, -92], [-36, -122], [-24, -105], [-18, -132], [-8, -108], [0, -145], [8, -108], [18, -132], [24, -105], [36, -122], [32, -92]], GOLD); // mahkota
  for (let i = -3; i <= 3; i++) blob(i * 10, -98, 3, RED);
  ctx.shadowColor = RED; ctx.shadowBlur = 18;
  blob(-12, -72, 6, "#ffd34d"); blob(12, -72, 6, "#ffd34d");
  if (b.roar > 0 || strike) shape([[-15, -55], [15, -55], [0, -30]], RED);
  if (cast) blob(0, -165, 10 + Math.sin(t * 20) * 4, "#ffd7de");
  ctx.shadowBlur = 0;
  if (b.roar > 0) for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i % 2 ? GOLD : RED; ctx.lineWidth = 6 - i;
    ctx.beginPath(); ctx.arc(0, -55, (t * 260 + i * 80) % 240 + 20, 0, 7); ctx.stroke();
  }
  ctx.restore();
  if (b.seals) b.seals.forEach((v, i) => {
    if (v <= 0) return;
    const s = sealPos(b, i);
    shape([[b.x, b.y], [s.x, s.y]], "#d4a01766", 3);
    blob(s.x, s.y, 17, "#3b0010");
    shape(Array.from({ length: 4 }, (_, k) => [s.x + Math.cos(k * 2.094 - t) * 14, s.y + Math.sin(k * 2.094 - t) * 14]), GOLD, 3);
  });
}
const skDraw = drawBoss;
drawBoss = function () {
  if (isSK()) { drawKing(); drawEffects(); return; }
  skDraw();
  if (!skDeath) return;
  const k = 1 - skDeath.t / 2.5;
  ctx.save(); ctx.globalAlpha = 1 - k;
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? GOLD : RED; ctx.lineWidth = 14 - i * 2; ctx.beginPath(); ctx.arc(skDeath.x, skDeath.y, k * (200 + i * 160), 0, 7); ctx.stroke(); }
  shape([[-32, 0], [-36, -30], [0, -53], [36, -30], [32, 0]].map(([x, y]) => [skDeath.x + x, skDeath.y - 90 + y + k * k * 420]), GOLD);
  ctx.restore();
};

const skTele = drawTelegraphs;
drawTelegraphs = function () {
  if (!isSK()) return skTele();
  const b = boss, W = canvas.width, H = canvas.height, t = animClock;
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
  skTele();
  ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 11px Georgia"; ctx.fillStyle = GOLD;
  ctx.fillText("SCP-001 · THE CRIMSON SOVEREIGN" + (b.seals ? " · SEGEL " + b.seals.filter((v) => v > 0).length + "/7" : ""), W / 2, 169);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i < b.phase ? RED : "#4b2a30"; ctx.fillRect(W / 2 - 46 + i * 24, 176, 20, 5); }
  ctx.restore();
};
