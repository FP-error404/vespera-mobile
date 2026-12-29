"use strict";
// HP, popup damage, senjata, pickup, dan ultimate ASTRA NOVA.
const DAMAGE = { drifter: 5, spreader: 4, orb: 8, sniper: 12, bomber: 10, shielder: 7, weaver: 7, charger: 15, boss: 10, bossZone: 18, bossBody: 15 };
const WEAPONS = {
  homing:  { cd: 260, speed: 460, damage: 1,   turn: 3.2, color: "#a3e635" },
  missile: { cd: 700, speed: 380, damage: 5,   turn: 1.5, color: "#fb923c" },
  laser:   { cd: 100, damage: 0.8, color: "#38bdf8" }
};
const PICKUPS = { // [bobot, warna, ikon, label]
  score: [20, "#fbbf24", "$", "+500"], heal: [14, "#4ade80", "+", "+25 HP"], bomb: [12, "#2dd4bf", "B", "+1 BOM"],
  rapid: [10, "#f472b6", "R", "RAPID FIRE"], spread: [10, "#c084fc", "S", "SPREAD SHOT"],
  homing: [8, "#a3e635", "H", "HOMING BULLET"], missile: [7, "#fb923c", "M", "MISSILE"], laser: [7, "#38bdf8", "L", "LASER"],
  shield: [5, "#e0f2fe", "◇", "ENERGY SHIELD"], boost: [5, "#ef4444", "D", "DAMAGE BOOST"], upgrade: [2, "#fde047", "▲", "WEAPON UPGRADE"]
};
let arsenal, shotDamage = DAMAGE.boss;
function resetArsenal() { arsenal = { weapon: null, time: 0, cd: 0, beam: 0, shield: 0, boost: 0, level: 0, ult: 0, charge: 0, lock: 0, wave: 0 }; }
resetArsenal();

const power = () => (1 + arsenal.level * 0.2) * (arsenal.boost > 0 ? 1.6 : 1);
function gainUlt(n) { if (arsenal.lock <= 0) arsenal.ult = Math.min(100, arsenal.ult + n); }
function damageText(x, y, d, crit) {
  addFloatingText(x + Math.random() * 24 - 12, y, "-" + Math.round(d * 10) / 10 + (crit ? "!" : ""), crit ? "#fde047" : d >= 3 ? "#fb923c" : "#ffffff");
  if (crit) makeParticles(x, y, "#fde047", 8, 190);
}
function nearest(x, y) {
  let best = null, min = Infinity;
  for (const t of boss ? [boss, ...enemies] : enemies) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (t.hp > 0 && t.x < canvas.width && d < min) { min = d; best = t; }
  }
  return best;
}

const baseShoot = shoot;
shoot = function (direction) {
  const start = bullets.length;
  baseShoot(direction);
  for (const b of bullets.slice(start)) { b.crit = Math.random() < 0.1; b.damage *= power() * (b.crit ? 2 : 1); }
  const w = WEAPONS[arsenal.weapon];
  if (!w || arsenal.cd > 0) return;
  arsenal.cd = w.cd / 1000;
  if (arsenal.weapon === "laser") {
    arsenal.beam = 0.18;
    const hit = (t, r) => (t.x - player.x) * direction > 0 && Math.abs(t.y - player.y) < r;
    for (const e of enemies) if (e.hp > 0 && e.x < canvas.width && hit(e, e.r + 7)) {
      const d = w.damage * power() * (e.type === "shielder" && !e.shieldOpen ? 0.18 : 1);
      e.hp -= d; e.flashTimer = 0.1; damageText(e.x, e.y - e.r, d); makeParticles(e.x, player.y, w.color, 2, 110);
    }
    if (boss && boss.x < canvas.width && hit(boss, 72)) {
      const d = w.damage * power();
      boss.hp -= d; boss.flashTimer = 0.08; gainUlt(d * 0.25); damageText(boss.x, boss.y - 66, d);
    }
    sfx(1400, 0.08, "sawtooth", 0.018);
  } else if (bullets.filter((b) => b.turn).length < 16) {
    for (const o of arsenal.weapon === "homing" ? [-0.5, 0.5] : [0]) {
      const a = (direction === 1 ? 0 : Math.PI) + o;
      bullets.push({ x: player.x, y: player.y, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, r: arsenal.weapon === "missile" ? 8 : 5,
        damage: w.damage * power(), color: w.color, turn: w.turn, life: 2.5, splash: arsenal.weapon === "missile", style: currentCharacter });
    }
    sfx(arsenal.weapon === "missile" ? 130 : 560, 0.14, "sawtooth", 0.04);
  }
};
function onHit(b) {
  if (!b.splash) return;
  makeExplosion(b.x, b.y, "#fb923c", 1.5); impact(0, 3, 140); sfx(70, 0.3, "sawtooth", 0.09);
  const d = 3 * power();
  for (const e of enemies) if (e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < 95) { e.hp -= d; damageText(e.x, e.y - e.r - 12, d); }
  if (boss && Math.hypot(boss.x - b.x, boss.y - b.y) < 160) { boss.hp -= d; damageText(boss.x, boss.y - 80, d); }
}

function useUltimate() {
  if (gameOver || paused || arsenal.ult < 100 || arsenal.charge > 0) return;
  arsenal.ult = 0; arsenal.charge = 0.6; arsenal.lock = 2.5;
  player.invincible = Math.max(player.invincible, 1.8); slowMoTimer = 0.6;
  addFloatingText(player.x, player.y - 70, "ASTRA NOVA", "#e9d5ff");
  [220, 330, 440].forEach((f) => sfx(f, 0.6, "sawtooth", 0.06));
}
function releaseUltimate() {
  arsenal.wave = 0.6; bombFlash = 0.18; impact(110, 9, 500);
  enemyBullets = [];
  for (const e of enemies) { e.hp -= 30; e.flashTimer = 0.2; damageText(e.x, e.y - e.r, 30, true); }
  if (boss) {
    boss.q = [], boss.hz = [];
    // Tidak boleh negatif: damage negatif akan menambah HP boss.
    const d = Math.max(0, Math.floor(Math.min(boss.hp - 1, boss.maxHp * 0.2)));
    if (d > 0) { boss.hp -= d; boss.flashTimer = 0.25; damageText(boss.x, boss.y - 66, d, true); }
  }
  for (const c of ["#e9d5ff", "#5eead4", "#c084fc"]) makeParticles(player.x, player.y, c, 30, 520);
  [55, 82, 660].forEach((f) => sfx(f, 0.9, "sawtooth", 0.13));
}

const baseUpdate = update;
update = function (dt) {
  const frozen = paused || gameOver || hitStop > 0;
  if (!frozen) {
    for (const k of ["time", "cd", "beam", "shield", "boost", "lock", "wave"]) arsenal[k] = Math.max(0, arsenal[k] - dt);
    if (arsenal.time <= 0) arsenal.weapon = null;
    if (arsenal.charge > 0 && (arsenal.charge -= dt) <= 0) releaseUltimate();
    for (const b of bullets) {
      if (!b.turn) continue;
      b.life -= dt;
      if (b.life <= 0) b.x = -9999;
      const t = nearest(b.x, b.y), speed = Math.hypot(b.vx, b.vy);
      if (t) {
        let a = Math.atan2(b.vy, b.vx);
        const diff = Math.atan2(Math.sin(Math.atan2(t.y - b.y, t.x - b.x) - a), Math.cos(Math.atan2(t.y - b.y, t.x - b.x) - a));
        a += Math.max(-b.turn * dt, Math.min(b.turn * dt, diff));
        b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed;
      }
      if (Math.random() < 0.3) makeParticles(b.x, b.y, b.color, 1, 30);
    }
  }
  baseUpdate(dt);
  const button = document.getElementById("btnUlt");
  button.classList.toggle("ready", arsenal.ult >= 100);
  document.getElementById("ultPct").textContent = arsenal.ult >= 100 ? "NOVA!" : Math.floor(arsenal.ult) + "%";
  document.getElementById("gear").textContent = ["ULT " + Math.floor(arsenal.ult) + "%",
    arsenal.weapon && arsenal.weapon.toUpperCase() + " " + Math.ceil(arsenal.time) + "s",
    arsenal.shield > 0 && "SHIELD " + Math.ceil(arsenal.shield) + "s",
    arsenal.boost > 0 && "BOOST " + Math.ceil(arsenal.boost) + "s",
    arsenal.level && "LV+" + arsenal.level].filter(Boolean).join(" · ");
};

const baseDraw = draw;
draw = function (now) {
  baseDraw(now);
  ctx.save();
  const ring = (r, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(player.x, player.y, r, 0, Math.PI * 2); ctx.stroke(); };
  if (arsenal.beam > 0) {
    const end = player.facing === -1 ? 0 : canvas.width;
    for (const [width, color] of [[14, "rgba(56,189,248,.35)"], [4, "#e0f2fe"]]) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(player.x, player.y); ctx.lineTo(end, player.y); ctx.stroke();
    }
  }
  if (arsenal.shield > 0) ring(46, "rgba(224,242,254,.8)", 3);
  if (arsenal.charge > 0) ring(20 + arsenal.charge * 150, "#e9d5ff", 5);
  if (arsenal.wave > 0) {
    ctx.globalAlpha = arsenal.wave / 0.6;
    ring((0.6 - arsenal.wave) * 1900, "#c084fc", 18);
    ring((0.6 - arsenal.wave) * 1500, "#5eead4", 8);
  }
  ctx.restore();
};
function drawPowerups() {
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 16px Arial";
  for (const item of powerups) {
    const [, color, icon] = PICKUPS[item.type];
    const y = item.y + Math.sin(item.phase) * 4;
    ctx.fillStyle = "rgba(20,10,35,.85)"; ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(item.x, y, item.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.fillText(icon, item.x, y);
  }
  ctx.restore();
}
function dropPowerup(x, y) {
  if (Math.random() > 0.22 || powerups.length >= 4) return;
  const list = Object.entries(PICKUPS);
  let roll = Math.random() * list.reduce((s, [, v]) => s + v[0], 0);
  const [type] = list.find(([, v]) => (roll -= v[0]) <= 0);
  powerups.push({ x, y, vy: -90, type, r: 15, phase: Math.random() * 6 });
}
function collectPowerup(item) {
  const t = item.type;
  if (t === "heal") playerHp = Math.min(MAX_HP, playerHp + 25);
  if (t === "bomb") bombs = Math.min(5, bombs + 1);
  if (t === "rapid") effectTimers.rapid = 8;
  if (t === "spread") effectTimers.spread = 10;
  if (t === "score") { score += 500; gainUlt(10); }
  if (WEAPONS[t]) { arsenal.weapon = t; arsenal.time = 12; }
  if (t === "shield") arsenal.shield = 6;
  if (t === "boost") arsenal.boost = 8;
  if (t === "upgrade") arsenal.level = Math.min(3, arsenal.level + 1);
  addFloatingText(item.x, item.y - 12, PICKUPS[t][3], PICKUPS[t][1]);
  makeExplosion(item.x, item.y, PICKUPS[t][1], 0.6);
  sfx(660, 0.12, "triangle", 0.07); sfx(990, 0.2, "sine", 0.05);
  updateHud();
}
const baseEnemyShoot = enemyShoot;
enemyShoot = function (enemy) { shotDamage = DAMAGE[enemy.type]; baseEnemyShoot(enemy); shotDamage = DAMAGE.boss; };
document.getElementById("btnUlt").addEventListener("pointerdown", (e) => { e.preventDefault(); useUltimate(); });
window.addEventListener("keydown", (e) => { if (e.code === "KeyV" && !e.repeat) useUltimate(); });
resetGame();
requestAnimationFrame(loop);
