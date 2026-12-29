"use strict";

/* ============================================================
   6. MUSUH
   ============================================================ */
function spawnEnemy(options = {}) {
  // Semua musuh masuk dari sisi kanan dan bergerak ke kiri.
  const fromLeft = false;
  let type = options.type;
  if (!type) {
    const roll = Math.random();
    if (rank() >= 3 && roll < 0.12) type = "orb";
    else if (rank() >= 2 && roll < 0.34) type = "spreader";
    else if (rank() >= 2 && roll < 0.52) type = "sniper";
    else if (rank() >= 2 && roll < 0.64) type = "shielder";
    else type = "drifter";
  }
  const stats = {
    drifter:  { hp: 3 + Math.floor(rank() / 2), r: 27, speed: 82, color: "#e2e8f0" },
    spreader: { hp: 5 + Math.floor(rank() / 2), r: 30, speed: 68, color: "#f9a8d4" },
    sniper:   { hp: 3 + Math.floor(rank() / 3), r: 23, speed: 105, color: "#fb7185" },
    shielder: { hp: 9 + rank(), r: 36, speed: 55, color: "#a78bfa" },
    orb:      { hp: 13 + rank(), r: 39, speed: 52, color: "#f0abfc" }
  }[type];
  const hp = stats.hp;
  enemies.push({
    type,
    x: fromLeft ? -48 : canvas.width + 48,
    y: options.y ?? (55 + Math.random() * (canvas.height - 130)),
    vx: fromLeft ? stats.speed : -stats.speed,
    hp, maxHp: hp, r: stats.r, color: stats.color,
    t: Math.random() * Math.PI * 2,
    shootTimer: 850 + Math.random() * 1300,
    warning: 0, flashTimer: 0,
    armor: type === "shielder"
  });
}

function spawnWave() {
  const ys = [canvas.height * 0.28, canvas.height * 0.5, canvas.height * 0.72];
  ys.forEach((y, i) => spawnEnemy({ y, type: i === 1 && rank() >= 2 ? "spreader" : "drifter" }));
  addFloatingText(canvas.width / 2, 100, "ENEMY WAVE", "#f9a8d4");
}

function fireEnemyBullet(x, y, vx, vy, speedScale = 1) {
  enemyBullets.push({ x, y, vx: vx * speedScale, vy: vy * speedScale, r: 6, grazed: false });
}

function enemyShoot(enemy) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const baseAngle = Math.atan2(dy, dx);
  const speed = CONFIG.enemyBulletSpeed + rank() * 9;
  if (enemy.type === "shielder") return;
  if (enemy.type === "spreader") {
    for (const offset of [-0.48, -0.24, 0, 0.24, 0.48]) {
      fireEnemyBullet(enemy.x, enemy.y + 8, Math.cos(baseAngle + offset), Math.sin(baseAngle + offset), speed);
    }
    sfx(240, 0.09, "triangle", 0.025);
    return;
  }
  if (enemy.type === "orb") {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i / count) + enemy.t * 0.2;
      fireEnemyBullet(enemy.x, enemy.y, Math.cos(angle), Math.sin(angle), speed * 0.82);
    }
    return;
  }
  const extra = enemy.type === "sniper" ? 1.75 : 1;
  fireEnemyBullet(enemy.x, enemy.y + 8, dx / distance, dy / distance, speed * extra);
}

function spawnBoss() {
  boss = { x: canvas.width + 100, y: canvas.height * 0.5, hp: 150, maxHp: 150, phase: 1, t: 0, shootTimer: 1.1, flashTimer: 0, entered: false, rushTimer: 0 };
  shake = Math.max(shake, 7);
  addFloatingText(canvas.width * 0.5, canvas.height * 0.22, "WARNING · BOSS", "#ff5da2");
  document.getElementById("bossHud").classList.add("show");
  sfx(120, 0.65, "sawtooth", 0.1);
}

function updateBoss(dt) {
  if (!boss) return;
  boss.t += dt;
  if (boss.flashTimer > 0) boss.flashTimer -= dt;
  if (!boss.entered) {
    boss.x -= 115 * dt;
    if (boss.x <= canvas.width * 0.78) boss.entered = true;
  } else {
    boss.x = canvas.width * 0.78 + Math.sin(boss.t * 0.85) * 22;
    boss.y = canvas.height * 0.5 + Math.sin(boss.t * 1.3) * canvas.height * 0.22;
  }
  const ratio = boss.hp / boss.maxHp;
  const nextPhase = ratio <= 0.33 ? 3 : ratio <= 0.66 ? 2 : 1;
  if (nextPhase !== boss.phase) {
    boss.phase = nextPhase;
    shake = Math.max(shake, 8);
    addFloatingText(boss.x, boss.y - 90, "PHASE " + boss.phase, "#ff5da2");
  }
  boss.shootTimer -= dt;
  if (boss.shootTimer <= 0 && boss.entered) {
    const dx = player.x - boss.x;
    const dy = player.y - boss.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    if (boss.phase === 1) {
      const a = Math.atan2(dy, dx);
      for (const off of [-0.5, -0.25, 0, 0.25, 0.5]) fireEnemyBullet(boss.x - 36, boss.y, Math.cos(a + off), Math.sin(a + off), CONFIG.enemyBulletSpeed * 1.15);
      boss.shootTimer = 1.45;
    } else if (boss.phase === 2) {
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * 2 * i / 12 + boss.t;
        fireEnemyBullet(boss.x, boss.y, Math.cos(a), Math.sin(a), CONFIG.enemyBulletSpeed * 0.95);
      }
      boss.shootTimer = 1.8;
    } else {
      fireEnemyBullet(boss.x - 38, boss.y, dx / len, dy / len, CONFIG.enemyBulletSpeed * 1.9);
      boss.rushTimer = 0.35;
      boss.shootTimer = 0.85;
    }
  }
  if (boss.rushTimer > 0) {
    boss.rushTimer -= dt;
    if (boss.rushTimer <= 0) boss.x -= 48;
  }
  if (Math.hypot(boss.x - player.x, boss.y - player.y) < 76 + CONFIG.playerHitbox) hitPlayer();
  const fill = document.getElementById("bossHealthFill");
  fill.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + "%";
  if (boss.hp <= 0) {
    makeExplosion(boss.x, boss.y, "#ff5da2", 3);
    shake = Math.max(shake, 22);
    score += 5000;
    addFloatingText(boss.x, boss.y - 80, "BOSS DEFEATED +5000", "#fbbf24");
    dropPowerup(boss.x, boss.y);
    boss = null;
    document.getElementById("bossHud").classList.remove("show");
    sfx(520, 0.5, "triangle", 0.12);
    updateHud();
  }
}

function hitPlayer() {
  if (player.invincible > 0 || gameOver) return;
  lives--;
  combo = 0;
  comboTimer = 0;
  player.invincible = 2;
  enemyBullets = [];
  shake = Math.max(shake, 14);
  slowMoTimer = 0.3;
  makeExplosion(player.x, player.y, "#ff5da2", 1.2);
  sfx(180, 0.15, "sawtooth", 0.11);
  if (lives <= 0) {
    lives = 0;
    gameOver = true;
    if (score > highScore) {
      highScore = score;
      try { localStorage.setItem("vespera-high", String(highScore)); } catch (_) {}
    }
    const final = "Skor " + score.toLocaleString("id-ID") + " · Best " + highScore.toLocaleString("id-ID") +
      " · Combo terbaik " + bestCombo + " · Graze " + grazeCount + " · Bertahan " + formatTime(elapsed);
    document.getElementById("finalScore").textContent = final;
    document.getElementById("overlay").classList.add("show");
    stopBgm();
    sfx(120, 0.8, "sine", 0.14);
  }
  updateHud();
}
