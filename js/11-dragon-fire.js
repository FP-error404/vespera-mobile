"use strict";
["boss_charger", "fire_breath", "fire_explosion"].forEach((n) => { READY.add(n); sheet(n); });
const DRAGON = { size: 360, warn: 1.15, fire: 1.5, end: 0.5 };
const dragonMouth = () => ({ x: boss.x - 124, y: boss.y - 26 });
const breathAngle = () => boss.aim + boss.sweep * (1 - 2 * Math.max(0, boss.timer) / DRAGON.fire);
const breathReach = () => Math.min(900, (DRAGON.fire - boss.timer) * 3200);

const dragonDash = bossAttack;
bossAttack = function () {
  if (boss.kind !== 2) return dragonDash();
  boss.turn = (boss.turn || 0) + 1;
  if (boss.turn % 2 === 0) return dragonDash(); // bergantian: api, lalu dash
  const m = dragonMouth();
  boss.aim = Math.atan2(player.y - m.y, player.x - m.x);
  boss.sweep = boss.phase > 1 ? (Math.random() < 0.5 ? -0.28 : 0.28) : 0;
  boss.state = "breath_warn"; boss.timer = DRAGON.warn;
  sfx(70, 0.9, "sawtooth", 0.12);
};

const dragonUpdate = update;
update = function (dt) {
  dragonUpdate(dt);
  if (paused || hitStop > 0 || gameOver || !boss || boss.kind !== 2) return;
  if (boss.state === "breath_warn" && boss.timer <= 0) {
    boss.state = "breath"; boss.timer = DRAGON.fire; boss.boom = 0;
    impact(0, 5, 300); sfx(110, 1.4, "sawtooth", 0.1);
  } else if (boss.state === "breath") {
    const m = dragonMouth(), a = breathAngle(), c = Math.cos(a), s = Math.sin(a), reach = breathReach();
    const dx = player.x - m.x, dy = player.y - m.y, t = dx * c + dy * s;
    if (t > 0 && t < reach && Math.abs(dy * c - dx * s) < 8 + t * 0.09 + CONFIG.playerHitbox) {
      const before = playerHp;
      hitPlayer(DAMAGE.bossZone);
      if (playerHp < before) spawnFx("fire_explosion", player.x, player.y, 120);
      updateHud();
      if (gameOver) return finishGame();
    }
    const u = Math.random() * reach;
    makeParticles(m.x + c * u, m.y + s * u, Math.random() < 0.5 ? "#ff8a1f" : "#ffd34d", 1, 110);
    if ((boss.boom -= dt) <= 0) {
      let e = reach;
      while (e > 0 && (m.x + c * e < 0 || m.y + s * e < 0 || m.y + s * e > canvas.height)) e -= 20;
      spawnFx("fire_explosion", m.x + c * e, m.y + s * e, 160);
      boss.boom = 0.22;
    }
    if (boss.timer <= 0) { boss.state = "breath_end"; boss.timer = DRAGON.end; }
  } else if (boss.state === "breath_end" && boss.timer <= 0) boss.state = null;
};

const standinSheet = drawBossSheet;
drawBossSheet = function () {
  if (boss.kind !== 2) return standinSheet();
  if (!sheet("boss_charger")) return false;
  let a, t;
  if (boss.state === "breath_warn") { a = "charge"; t = (1 - boss.timer / DRAGON.warn) * 0.9; }
  else if (boss.state === "breath") { a = "attack"; t = 0.24 + animClock % 0.4; }
  else if (boss.state === "breath_end") { a = "attack"; t = 0.72 + (1 - boss.timer / DRAGON.end) * 0.23; }
  else { a = bossAnim(boss); t = playAnim(boss, a); }
  drawFrame("boss_charger", a, t, 0, 0, DRAGON.size);
  if (boss.flashTimer > 0) {
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35;
    drawFrame("boss_charger", a, t, 0, 0, DRAGON.size);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }
  return true;
};

const otherBossDraw = drawBoss;
drawBoss = function () {
  if (!boss || boss.kind !== 2 || !sheet("boss_charger")) return otherBossDraw();
  ctx.save();
  ctx.translate(boss.x, boss.y);
  const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 170);
  aura.addColorStop(0, "rgba(255,80,20,.35)"); aura.addColorStop(1, "rgba(255,80,20,0)");
  ctx.fillStyle = aura; ctx.fillRect(-170, -170, 340, 340);
  drawBossSheet();
  ctx.restore();
  const img = sheet("fire_breath");
  if (boss.state === "breath" && img) {
    const m = dragonMouth();
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(breathAngle());
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(img, Math.floor(animClock * 16) % 8 * 512, 0, 512, 256, -8, -95, breathReach() * 1.1, 190);
    ctx.restore();
  }
  drawEffects();
};

const dragonTelegraph = drawTelegraphs;
drawTelegraphs = function () {
  dragonTelegraph();
  if (!boss || boss.state !== "breath_warn") return;
  const m = dragonMouth(), half = Math.abs(boss.sweep) + 0.11, k = 1 - boss.timer / DRAGON.warn;
  ctx.save();
  ctx.fillStyle = "rgba(255,70,30," + (0.1 + 0.22 * k) + ")";
  ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 2 + 2 * k; ctx.setLineDash([12, 8]);
  ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, 900, boss.aim - half, boss.aim + half); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffd34d"; ctx.font = "bold 20px Arial"; ctx.textAlign = "center";
  ctx.fillText("⚠ FIRE BREATH — MENGHINDAR!", canvas.width / 2, 180);
  ctx.restore();
};
