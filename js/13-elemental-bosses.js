"use strict";
/* Tiga bos elemen (kind 4-6). Serangan: peringatan di boss.q, area aktif di boss.hz. */
for (const n of ["volt", "leviathan", "rootwarden"]) {
  define("boss_" + n, "bosses", 320, 320, B + " special:8:80:1");
  define("fx_" + n, "effects", 256, 256, "play:8:70");
  for (const id of ["boss_" + n, "fx_" + n]) { READY.add(id); sheet(id); }
}
const ELEM_SFX = [[880, 0.14, "square"], [95, 0.6, "sine"], [55, 0.4, "sawtooth"]];
function hazard(at, h) {
  h.max = h.dur;
  boss.q.push({ at, total: at, h, spawn() {
    boss.hz.push(h); boss.atk = animClock + 0.6;
    const [f, d, type] = ELEM_SFX[boss.kind - 4];
    sfx(f, d, type, 0.07);
    const cx = h.r ? h.x : h.x + h.w / 2, cy = h.r ? h.y : h.y + h.h / 2;
    spawnFx("fx_" + boss.id, cx, cy, h.r ? h.r * 2.6 : 220);
    makeParticles(cx, cy, boss.color, 14, 240);
    impact(0, 3, 160);
  } });
}
const clampTo = (v, m, max) => Math.max(m, Math.min(max - m, v));
function dot(x, y, r, at, dur = 0.3, extra) {
  hazard(at, { x: clampTo(x, 60, canvas.width), y: clampTo(y, 50, canvas.height), r, dur, ...extra });
}
const lane = (i, at) => hazard(at, { x: 0, y: i * canvas.height / 4, w: canvas.width, h: canvas.height / 4, dur: 0.35 });
function wall(gapY, at, speed, type) {
  const top = gapY - 90, low = gapY + 90;
  for (const [y, h] of [[0, top], [low, canvas.height - low]])
    if (h > 0) hazard(at, { type, x: canvas.width, y, w: 80, h, vx: -speed, dur: (canvas.width + 180) / speed });
}

const elemAttack = bossAttack;
bossAttack = function () {
  if (boss.kind < 4) return elemAttack();
  const p = boss.phase, W = canvas.width, H = canvas.height, px = player.x, py = player.y;
  boss.dir *= -1;
  const alt = (boss.turn = (boss.turn || 0) + 1) % 2 === 0;
  const gap = clampTo(py + boss.dir * 130, 100, H), other = clampTo(py + boss.dir * 170, 40, H);
  const col = (i, n, at, type) => hazard(at, { type, x: i * W / n + 7, y: 0, w: W / n - 14, h: H, dur: 0.6 });
  const beam = (y, at) => hazard(at, { type: "beam", x: 0, y: y - 28, w: boss.x - 60, h: 56, dur: 0.7 });
  const geyser = (x, at) => hazard(at, { type: "geyser", x: clampTo(x, 60, W) - 40, y: H * 0.1, w: 80, h: H * 0.9, dur: 0.8 });
  const vine = (y, at) => hazard(at, { type: "vine", x: 0, y: clampTo(y, 60, H) - 55, w: W, h: 110, dur: 0.8 });
  sfx([520, 140, 75][boss.kind - 4], 0.7, ELEM_SFX[boss.kind - 4][2], 0.06);
  if (boss.kind === 4) {
    if (alt) {
      if (p === 3) for (let i = 0; i < 6; i++) col(i, 6, i % 2 ? 2.1 : 1.1, "zap");
      beam(py, p === 3 ? 3.1 : 1.1);
      if (p === 2) beam(other, 1.8);
    } else if (p === 1) [[0, 0], [170, -110], [-170, 110]].forEach(([x, y], k) => dot(px + x, py + y, 68, 1.1 + k * 0.45));
    else if (p === 2) [[0, 0], [190, -130], [30, 140], [-190, -60]].forEach(([x, y], k) =>
      dot(px + x, py + y * boss.dir, 62, 1.1 + k * 0.45, 0.3, { chain: true }));
    else {
      let safe = Math.floor(Math.random() * 4);
      for (let wave = 0; wave < 3; wave++) {
        for (let i = 0; i < 4; i++) if (i !== safe) lane(i, 1.3 + wave * 1.1);
        safe = safe === 0 ? 1 : safe === 3 ? 2 : safe + boss.dir;
      }
    }
  } else if (boss.kind === 5) {
    if (p === 1) {
      if (alt) for (let k = 0; k < 3; k++) geyser(px + (k - 1) * 190 * boss.dir, 1.1 + k * 0.45);
      else wall(gap, 1.1, 430, "wave");
    } else if (p === 2) {
      if (alt) { beam(py, 1.1); beam(other, 1.9); geyser(px, 2.7); }
      else {
        dot(px, py, 105, 1.1, 1.1, { type: "pool" });
        for (let k = 0; k < 3; k++) bossShot(boss.x - 60, boss.y, aimAt(boss.x - 60, boss.y) + (k - 1) * 0.22, 2.1 + k * 0.3);
      }
    } else {
      wall(gap, 1.1, 430, "wave");
      if (alt) wall(H - gap, 2.6, 430, "wave");
      else for (let k = 0; k < 3; k++) geyser(px + (k - 1) * 180 * boss.dir, 3.4 + k * 0.45);
    }
  } else if (p === 1) {
    if (alt) for (let i = 0; i < 6; i++) col(i, 6, i % 2 ? 2.1 : 1.1, "spikes");
    else [0, -170, 170].forEach((x, k) => dot(px + x, py, 72, 1.1 + k * 0.45, 0.7, { type: "root" }));
  } else if (p === 2) {
    if (alt) [0, 180, -180, 0].forEach((x, k) => dot(px + x, k === 3 ? H - py : py, 68, 1.2 + k * 0.45, 0.6, { type: "rock" }));
    else { vine(py, 1.1); vine(other, 1.9); wall(gap, 2.9, 340, "pillar"); }
  } else if (alt) {
    for (let i = 0; i < 6; i++) col(i, 6, i % 2 ? 2.1 : 1.1, "spikes");
    vine(py, 3.1); dot(px, other, 80, 3.9, 0.6, { type: "rock" });
  } else {
    const open = Math.floor(Math.random() * 8);
    for (let k = 0; k < 8; k++) if (k !== open && k !== (open + 1) % 8)
      dot(px + Math.cos(k * Math.PI / 4) * 150, py + Math.sin(k * Math.PI / 4) * 150, 50, 1.3 + k * 0.08, 0.7, { type: "root" });
    dot(px, py, 68, 2.8, 0.6, { type: "rock" });
  }
};

const inHazard = (h, m = CONFIG.playerHitbox) => h.r ? Math.hypot(player.x - h.x, player.y - h.y) < h.r + m
  : player.x > h.x - m && player.x < h.x + h.w + m && player.y > h.y - m && player.y < h.y + h.h + m;
const elemUpdate = update;
update = function (dt) {
  elemUpdate(dt);
  if (paused || hitStop > 0 || gameOver || !boss || !boss.hz.length) return;
  for (const h of boss.hz) {
    h.dur -= dt; h.x += (h.vx || 0) * dt;
    if (inHazard(h)) {
      const before = playerHp;
      hitPlayer(DAMAGE.bossZone);
      if (playerHp < before) {
        updateHud();
        if (gameOver) finishGame(); // kena setelah update utama: panggil Game Over sendiri
        return;
      }
    }
  }
  boss.hz = boss.hz.filter((h) => h.dur > 0);
};

function hazardPath(h) { ctx.beginPath(); if (h.r) ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); else ctx.rect(h.x, h.y, h.w, h.h); }
const rnd = (i) => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1;
function blob(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function shape(pts, c, width) {
  ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y);
  if (width) { ctx.strokeStyle = c; ctx.lineWidth = width; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); }
}
function grad(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
function boulder(x, y, r) {
  const pts = [];
  for (let i = 0; i < 9; i++) pts.push([x + Math.cos(i * 0.785) * r * (0.8 + rnd(i % 8) * 0.3), y + Math.sin(i * 0.785) * r * (0.8 + rnd(i % 8) * 0.3)]);
  shape(pts, "#78716c"); shape(pts, "#292524", 3); blob(x - r * 0.25, y - r * 0.3, r * 0.22, "#a8a29e");
}
const ART = {
  zap(h) {
    hazardPath(h); ctx.globalAlpha = 0.4; ctx.fillStyle = "#67e8f9"; ctx.fill(); ctx.clip(); ctx.globalAlpha = 1;
    const x = h.r ? h.x - h.r : h.x, y = h.r ? h.y - h.r : h.y, w = h.r ? h.r * 2 : h.w, ht = h.r ? h.r * 2 : h.h;
    for (let j = 0; j < 3; j++) {
      const pts = [];
      for (let u = 0; u <= w + 16; u += 16) pts.push([x + u, y + ht * (j + 0.5) / 3 + (Math.random() - 0.5) * 26]);
      shape(pts, "#fff", 4);
    }
  },
  beam(h, t) {
    const volt = boss.kind === 4, mid = h.y + h.h / 2, half = h.h / 2 + Math.sin(t * 40) * 3;
    ctx.fillStyle = grad(0, mid - half, 0, mid + half, volt ? ["#22d3ee00", "#22d3ee", "#fff", "#22d3ee", "#22d3ee00"] : ["#0369a100", "#0284c7", "#e0f2fe", "#0284c7", "#0369a100"]);
    ctx.fillRect(h.x, mid - half, h.w, half * 2);
    for (const s of [0, Math.PI]) {
      const pts = [];
      for (let x = h.x; x <= h.x + h.w; x += 18) pts.push([x, mid + (volt ? (Math.random() - 0.5) * h.h : Math.sin(x * 0.045 + t * 24 + s) * h.h * 0.42)]);
      shape(pts, "#fff", 3);
    }
    blob(h.x + h.w, mid, h.h * 0.7 + Math.sin(t * 30) * 5, "#ffffffcc");
  },
  wave(h, t) {
    const edge = (off) => { const pts = []; for (let y = h.y; y <= h.y + h.h + 13; y += 14) pts.push([h.x + off + Math.sin(y * 0.06 + t * 9) * 12, Math.min(y, h.y + h.h)]); return pts; };
    shape([...edge(0), ...edge(h.w + 90).reverse()], grad(h.x, 0, h.x + h.w + 90, 0, ["#a5f3fc", "#0891b2", "#0b3b8c", "#0b3b8c00"]));
    shape(edge(4), "#fff", 10); shape(edge(28), "#67e8f9", 5); shape(edge(54), "#22d3ee", 3);
    for (let i = 0; i < h.h / 9; i++)
      blob(h.x - 18 + rnd(i) * 34 + Math.sin(t * 12 + i) * 7, h.y + (rnd(i + 5) * h.h + t * 90) % h.h, 2 + rnd(i + 9) * 6, "#ffffffd0");
  },
  pool(h, t) {
    const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r);
    g.addColorStop(0, "#020617"); g.addColorStop(0.6, "#075985"); g.addColorStop(1, "#22d3ee55");
    blob(h.x, h.y, h.r, g);
    for (let a = 0; a < 5; a++) {
      const pts = [];
      for (let u = 0.08; u <= 1; u += 0.07) pts.push([h.x + Math.cos(a * 1.256 + u * 5 - t * 9) * h.r * u, h.y + Math.sin(a * 1.256 + u * 5 - t * 9) * h.r * u]);
      shape(pts, a % 2 ? "#e0f2fe" : "#22d3ee", 5);
    }
    for (let i = 0; i < 20; i++) { const q = t * (4 + rnd(i) * 4) + i, d = h.r * rnd(i + 3); blob(h.x + Math.cos(q) * d, h.y + Math.sin(q) * d, 2 + rnd(i) * 3, "#fff"); }
  },
  geyser(h, t, k) {
    const cx = h.x + h.w / 2, base = h.y + h.h, top = h.y + h.h * Math.max(0, 1 - k * 5);
    const side = (s) => { const pts = []; for (let y = top; y <= base; y += 16) pts.push([cx + s * (h.w / 2 - 6 + Math.sin(y * 0.08 - t * 22 + s) * 7), y]); return pts; };
    shape([...side(-1), ...side(1).reverse()], grad(h.x, 0, h.x + h.w, 0, ["#0369a1", "#cffafe", "#0369a1"]));
    for (let i = 0; i < 26; i++) blob(cx + (rnd(i + 2) - 0.5) * h.w * 1.1, base - (rnd(i) + t * 1.7) % 1 * (base - top), 2 + rnd(i + 4) * 5, "#fff");
    for (let i = -3; i <= 3; i++) blob(cx + i * h.w * 0.17, top + Math.abs(i) * 6 + Math.sin(t * 14 + i) * 6, 16 - Math.abs(i) * 2, "#e0f2fe");
  },
  root(h, t, k) {
    const grow = Math.min(1, k * 3.5);
    blob(h.x, h.y, h.r, "#42280e99");
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + rnd(i) * 0.5, len = h.r * grow * (0.8 + rnd(i + 1) * 0.3), nx = -Math.sin(a), ny = Math.cos(a);
      const ex = h.x + Math.cos(a) * len, ey = h.y + Math.sin(a) * len, mx = (h.x + ex) / 2 + nx * 22, my = (h.y + ey) / 2 + ny * 22;
      ctx.beginPath(); ctx.moveTo(h.x + nx * 11, h.y + ny * 11); ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.quadraticCurveTo(mx - nx * 10, my - ny * 10, h.x - nx * 11, h.y - ny * 11);
      ctx.fillStyle = i % 2 ? "#6b3f17" : "#a16207"; ctx.fill(); ctx.strokeStyle = "#2a1606"; ctx.lineWidth = 2; ctx.stroke();
      blob(ex, ey, 6, "#84cc16");
    }
    blob(h.x, h.y, 13 + Math.sin(t * 20) * 3, "#bef264");
  },
  vine(h, t, k) {
    const mid = h.y + h.h / 2, end = h.x + h.w, from = end - h.w * Math.min(1, k * 3);
    ctx.fillStyle = "#3f621255"; ctx.fillRect(from, h.y, end - from, h.h);
    for (const s of [0, 2.6]) {
      const at = (x) => mid + Math.sin(x * 0.022 + t * 11 + s) * h.h * 0.3, pts = [];
      for (let x = end; x >= from; x -= 14) pts.push([x, at(x)]);
      shape(pts, "#1a2e05", 24); shape(pts, "#4d7c0f", 18); shape(pts, "#a3e635", 4);
      for (let x = end - 30, i = 0; x > from; x -= 44, i++) {
        const y = at(x), d = i % 2 ? 1 : -1;
        shape([[x - 8, y], [x, y + d * 30], [x + 8, y]], "#d9f99d"); blob(x + 20, y - d * 14, 7, "#65a30d");
      }
    }
  },
  pillar(h, t) {
    for (let y = h.y, i = 0; y < h.y + h.h; y += 46, i++) {
      const b = Math.min(44, h.y + h.h - y), j = (rnd(i) - 0.5) * 12;
      shape([[h.x + j + 8, y], [h.x + h.w + j - 6, y + 3], [h.x + h.w + j, y + b], [h.x + j, y + b - 4]], i % 2 ? "#78716c" : "#a8a29e");
      shape([[h.x + 20, y + 4], [h.x + 34 + j, y + b * 0.5], [h.x + 24, y + b - 4]], "#292524", 3);
      if (i % 2) blob(h.x + h.w / 2 + j, y + b / 2, 8 + Math.sin(t * 8 + i) * 2, "#4ade80");
      blob(h.x + j + 14, y + 3, 8, "#4d7c0f");
    }
    for (let i = 0; i < 12; i++) blob(h.x + h.w + rnd(i) * 55, h.y + rnd(i + 3) * h.h, 3 + rnd(i) * 6, "#a8a29e77");
  },
  rock(h, t, k) {
    blob(h.x, h.y, h.r, "#78350f88");
    for (let i = 0; i < 7; i++) {
      const pts = [[h.x, h.y]];
      for (let s = 1; s <= 3; s++) { const a = i * 0.9 + rnd(i * 3 + s) - 0.5; pts.push([h.x + Math.cos(a) * h.r * s / 3, h.y + Math.sin(a) * h.r * s / 3]); }
      shape(pts, "#fbbf24", 4);
    }
    boulder(h.x, h.y, h.r * 0.55);
    for (let i = 0; i < 12; i++) boulder(h.x + Math.cos(i * 0.524) * h.r * (0.4 + k), h.y + Math.sin(i * 0.524) * h.r * (0.4 + k) - Math.sin(k * 3.14) * 30, 5 + rnd(i) * 7);
  },
  spikes(h, t, k) {
    const grow = Math.min(1, k * 3.5), base = h.y + h.h, step = h.w / 4;
    ctx.fillStyle = "#78501e55"; ctx.fillRect(h.x, h.y, h.w, h.h);
    for (let i = 0; i < 4; i++) {
      const x = h.x + step * (i + 0.5), tip = base - h.h * grow * (i % 2 ? 0.8 : 0.98);
      shape([[x - step * 0.8, base], [x + (rnd(i) - 0.5) * 12, tip], [x + step * 0.8, base]], i % 2 ? "#57534e" : "#92400e");
      shape([[x, tip], [x + 5, base]], "#bef264", 3);
    }
  }
};
const elemTelegraph = drawTelegraphs;
drawTelegraphs = function () {
  elemTelegraph();
  if (!boss || boss.kind < 4) return;
  ctx.save();
  let last = null;
  for (const q of boss.q) {
    if (!q.h || q.at > 1.3) continue;
    const h = q.h.vx ? { ...q.h, x: 0, w: canvas.width } : q.h, k = 1 - q.at / 1.3;
    ctx.fillStyle = ctx.strokeStyle = boss.color; ctx.lineWidth = 2; ctx.setLineDash([10, 7]);
    hazardPath(h); ctx.globalAlpha = 0.05 + 0.2 * k; ctx.fill(); ctx.globalAlpha = 0.9; ctx.stroke();
    if (h.chain) {
      if (last) { ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(h.x, h.y); ctx.stroke(); }
      last = h;
    }
    const x = h.r ? h.x - h.r : h.x, y = h.r ? h.y - h.r : h.y, w = h.r ? h.r * 2 : h.w, ht = h.r ? h.r * 2 : h.h;
    for (let i = 0; i < 10; i++) blob(x + rnd(i) * w, y + ht - (rnd(i + 4) + animClock) % 1 * ht, 2 + k * 3, boss.color);
    if (h.type === "rock") boulder(h.x, h.y - q.at * 420, h.r * 0.5);
  }
  ctx.setLineDash([]);
  for (const h of boss.hz) {
    ctx.save(); ctx.globalAlpha = 0.9;
    (ART[h.type] || ART.zap)(h, animClock, 1 - h.dur / h.max);
    ctx.restore();
  }
  ctx.restore();
};

const elemSheet = drawBossSheet;
drawBossSheet = function () {
  if (boss.kind < 4) return elemSheet();
  const a = boss.entered && boss.hz.length ? "special" : bossAnim(boss);
  return drawFrame(bossId(boss), a, playAnim(boss, a), 0, 0, 290);
};
const elemDraw = drawBoss;
drawBoss = function () {
  if (!boss || boss.kind < 4 || !sheet(bossId(boss))) return elemDraw();
  ctx.save(); ctx.translate(boss.x, boss.y); drawBossSheet(); ctx.restore();
  drawEffects();
};
