"use strict";
/* Tiga bos elemen (kind 4-6). Serangan: peringatan di boss.q, area aktif di boss.hz. */
for (const n of ["volt", "leviathan", "rootwarden"]) {
  define("boss_" + n, "bosses", 320, 320, B + " special:8:80:1");
  define("fx_" + n, "effects", 256, 256, "play:8:70");
  for (const id of ["boss_" + n, "fx_" + n]) { READY.add(id); sheet(id); }
}
const ELEM_SFX = [[880, 0.14, "square"], [95, 0.6, "sine"], [55, 0.4, "sawtooth"]];
function hazard(at, h) {
  boss.q.push({ at, total: at, h, spawn() {
    boss.hz.push(h); boss.atk = animClock + 0.6;
    const [f, d, type] = ELEM_SFX[boss.kind - 4];
    sfx(f, d, type, 0.07);
    if (h.r) spawnFx("fx_" + boss.id, h.x, h.y, h.r * 2.6);
  } });
}
const clampTo = (v, m, max) => Math.max(m, Math.min(max - m, v));
function dot(x, y, r, at, dur = 0.3, extra) {
  hazard(at, { x: clampTo(x, 60, canvas.width), y: clampTo(y, 50, canvas.height), r, dur, ...extra });
}
const lane = (i, at) => hazard(at, { x: 0, y: i * canvas.height / 4, w: canvas.width, h: canvas.height / 4, dur: 0.35 });
function wall(gapY, at, speed = 430) {
  const top = gapY - 90, low = gapY + 90;
  for (const [y, h] of [[0, top], [low, canvas.height - low]])
    if (h > 0) hazard(at, { x: canvas.width, y, w: 70, h, vx: -speed, dur: (canvas.width + 90) / speed });
}

const elemAttack = bossAttack;
bossAttack = function () {
  if (boss.kind < 4) return elemAttack();
  const p = boss.phase, H = canvas.height, px = player.x, py = player.y;
  boss.dir *= -1;
  const gap = clampTo(py + boss.dir * 130, 100, H), mine = Math.min(3, Math.floor(py / (H / 4)));
  sfx([520, 140, 75][boss.kind - 4], 0.7, ELEM_SFX[boss.kind - 4][2], 0.06);
  if (boss.kind === 4) {
    if (p === 1) [[0, 0], [170, -110], [-170, 110]].forEach(([x, y], k) => dot(px + x, py + y, 68, 1.1 + k * 0.45));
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
    if (p === 1) wall(gap, 1.1);
    else if (p === 2) {
      dot(px, py, 95, 1.1, 0.9);
      for (let k = 0; k < 3; k++) bossShot(boss.x - 60, boss.y, aimAt(boss.x - 60, boss.y) + (k - 1) * 0.22, 1.9 + k * 0.3);
    } else {
      wall(gap, 1.1);
      for (let k = 0; k < 3; k++) dot(px + (k - 1) * 180 * boss.dir, gap, 66, 3.5 + k * 0.45);
    }
  } else if (p === 1) [0, -170, 170].forEach((x, k) => dot(px + x, py, 66, 1.1 + k * 0.45));
  else if (p === 2) { lane(mine, 1.1); lane((mine + 2) % 4, 1.9); wall(gap, 2.9, 340); }
  else {
    const open = Math.floor(Math.random() * 8);
    for (let k = 0; k < 8; k++) if (k !== open && k !== (open + 1) % 8)
      dot(px + Math.cos(k * Math.PI / 4) * 150, py + Math.sin(k * Math.PI / 4) * 150, 50, 1.3 + k * 0.08);
    dot(px, py, 68, 2.8);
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
      if (playerHp < before) return updateHud();
    }
  }
  boss.hz = boss.hz.filter((h) => h.dur > 0);
};

function hazardPath(h) { ctx.beginPath(); if (h.r) ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); else ctx.rect(h.x, h.y, h.w, h.h); }
const elemTelegraph = drawTelegraphs;
drawTelegraphs = function () {
  elemTelegraph();
  if (!boss || boss.kind < 4) return;
  ctx.save(); ctx.fillStyle = boss.color;
  let last = null;
  for (const q of boss.q) {
    if (!q.h || q.at > 1.3) continue;
    const h = q.h.vx ? { ...q.h, x: 0, w: canvas.width } : q.h;
    ctx.strokeStyle = boss.color; ctx.lineWidth = 2; ctx.setLineDash([10, 7]);
    hazardPath(h);
    ctx.globalAlpha = 0.07 + 0.25 * (1 - q.at / 1.3); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.stroke();
    if (h.chain) {
      if (last) { ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(h.x, h.y); ctx.stroke(); }
      last = h;
    }
  }
  ctx.setLineDash([]);
  for (const h of boss.hz) {
    ctx.save(); hazardPath(h); ctx.globalAlpha = 0.45; ctx.fill(); ctx.clip();
    ctx.globalAlpha = 1; ctx.lineWidth = 4; ctx.strokeStyle = ["#ffffff", "#cffafe", "#4d7c0f"][boss.kind - 4];
    const w = h.r ? h.r * 2 : h.w, ht = h.r ? h.r * 2 : h.h, x0 = h.r ? h.x - h.r : h.x, y0 = h.r ? h.y - h.r : h.y;
    if (boss.kind === 5 && h.r) for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * i / 5, animClock * 8 + i, animClock * 8 + i + 4); ctx.stroke();
    } else for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      for (let x = 0; x <= w + 16; x += 16)
        ctx.lineTo(x0 + x, y0 + ht * (j + 0.5) / 3 + (boss.kind === 4 ? (Math.random() - 0.5) * 26 : Math.sin(x * 0.05 + animClock * 9 + j) * 11));
      ctx.stroke();
    }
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
