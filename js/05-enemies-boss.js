"use strict";

/* ============================================================
   6. MUSUH, FORMASI WAVE, DAN BOSS
   Semua musuh masuk dari kanan. Setiap tipe punya perilaku berbeda.
   ============================================================ */
function spawnEnemy(options = {}) {
  let type = options.type;
  if (!type) {
    const roll = Math.random();
    if (rank() >= 3 && roll < 0.09) type = "orb";
    else if (rank() >= 2 && roll < 0.22) type = "shielder";
    else if (roll < 0.40) type = "drifter";
    else if (roll < 0.60) type = "spreader";
    else if (roll < 0.75) type = "sniper";
    else if (roll < 0.89) type = "charger";
    else type = "weaver";
  }

  const stats = {
    drifter:  { hp: 3 + Math.floor(rank() / 3), r: 25, speed: 92, color: "#e2e8f0" },
    spreader: { hp: 4 + Math.floor(rank() / 3), r: 29, speed: 67, color: "#f9a8d4" },
    sniper:   { hp: 2 + Math.floor(rank() / 3), r: 23, speed: 84, color: "#fb7185" },
    shielder: { hp: 8 + rank(), r: 35, speed: 57, color: "#a78bfa" },
    orb:      { hp: 11 + rank(), r: 39, speed: 52, color: "#f0abfc" },
    charger:  { hp: 4 + Math.floor(rank() / 2), r: 27, speed: 88, color: "#fb923c" },
    weaver:   { hp: 3 + Math.floor(rank() / 3), r: 25, speed: 98, color: "#67e8f9" }
  }[type];

  const y = Math.max(55, Math.min(canvas.height - 95,
    options.y ?? (55 + Math.random() * (canvas.height - 150))));
  const hp = stats.hp;
  enemies.push({
    type,
    x: canvas.width + 52 + (options.xOffset || 0),
    y,
    baseY: y,
    vx: -stats.speed,
    vy: 0,
    hp, maxHp: hp, r: stats.r, color: stats.color,
    t: Math.random() * Math.PI * 2,
    shootTimer: 700 + Math.random() * 900,
    warning: 0,
    lockedY: y,
    flashTimer: 0,
    armor: type === "shielder",
    shieldClock: Math.random() * 3.1,
    shieldOpen: false,
    shieldTextCooldown: 0,
    chargeState: "approach",
    chargeTimer: 1.0 + Math.random() * 0.75,
    dashTimer: 0,
    waveId: options.waveId || null,
    waveResolved: false,
    deadProcessed: false
  });
}

function spawnWave() {
  waveNumber++;
  const center = canvas.height * 0.5;
  const patterns = [
    {
      name: "VANGUARD",
      members: [
        ["drifter", center, 0],
        ["weaver", center - 112, 95],
        ["weaver", center + 112, 95],
        ["spreader", center - 58, 205],
        ["spreader", center + 58, 205]
      ]
    },
    {
      name: "STAIRCASE",
      members: [
        ["sniper", canvas.height * 0.19, 0],
        ["drifter", canvas.height * 0.37, 85],
        ["charger", canvas.height * 0.55, 170],
        ["spreader", canvas.height * 0.73, 255],
        ["sniper", canvas.height * 0.87, 340]
      ]
    },
    {
      name: "ARMORED ESCORT",
      members: [
        ["shielder", center, 0],
        ["drifter", center - 120, 115],
        ["drifter", center + 120, 115],
        ["charger", center - 48, 235],
        ["charger", center + 48, 235]
      ]
    },
    {
      name: "CROSS FIRE",
      members: [
        ["spreader", canvas.height * 0.28, 0],
        ["spreader", canvas.height * 0.72, 0],
        ["sniper", canvas.height * 0.42, 130],
        ["sniper", canvas.height * 0.58, 130],
        ["orb", center, 275]
      ]
    }
  ];
  const pattern = patterns[(waveNumber - 1) % patterns.length];
  waveRecords.set(waveNumber, {
    total: pattern.members.length,
    remaining: pattern.members.length,
    kills: 0,
    failed: false,
    label: pattern.name
  });
  pattern.members.forEach(([type, y, xOffset]) => {
    spawnEnemy({ type, y, xOffset, waveId: waveNumber });
  });
  activeWaveLabel = "WAVE " + waveNumber + " · " + pattern.name;
  addFloatingText(canvas.width / 2, 105, "WAVE " + waveNumber + " · " + pattern.name, "#f9a8d4");
  shake = Math.max(shake, 3);
  sfx(330 + (waveNumber % 4) * 70, 0.16, "triangle", 0.045);
  updateHud();
}

function resolveWaveEnemy(enemy, wasKilled) {
  if (!enemy.waveId || enemy.waveResolved) return;
  enemy.waveResolved = true;
  const record = waveRecords.get(enemy.waveId);
  if (!record) return;
  record.remaining--;
  if (wasKilled) record.kills++;
  else record.failed = true;

  if (record.remaining <= 0) {
    if (!record.failed && record.kills === record.total) {
      const reward = 400 + enemy.waveId * 100;
      score += reward;
      if (bombs < 5) bombs++;
      else score += 250;
      addFloatingText(canvas.width * 0.56, canvas.height * 0.24,
        "WAVE CLEAR  +" + reward + "  ·  BONUS BOM", "#fbbf24");
      makeExplosion(canvas.width * 0.73, canvas.height * 0.5, "#5eead4", 1.1);
      sfx(740, 0.22, "triangle", 0.075);
      if (enemy.waveId === waveNumber) activeWaveLabel = "WAVE " + enemy.waveId + " · CLEAR!";
    } else {
      addFloatingText(canvas.width * 0.55, canvas.height * 0.24,
        "WAVE BREAK · MUSUH LOLOS", "#fb7185");
      if (enemy.waveId === waveNumber) activeWaveLabel = "WAVE " + enemy.waveId + " · BROKEN";
    }
    waveRecords.delete(enemy.waveId);
    updateHud();
  }
}

function fireEnemyBullet(x, y, vx, vy, speedScale = 1, color = "#ff5da2", shape = "orb") {
  enemyBullets.push({ x, y, vx: vx * speedScale, vy: vy * speedScale,
    r: shape === "lance" ? 7 : 6, grazed: false, color, shape });
}

function enemyShoot(enemy) {
  const dx = player.x - enemy.x;
  const dy = (enemy.type === "sniper" ? enemy.lockedY : player.y) - enemy.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const baseAngle = Math.atan2(dy, dx);
  const speed = CONFIG.enemyBulletSpeed + rank() * 9;

  if (enemy.type === "charger") return;
  if (enemy.type === "spreader") {
    for (const offset of [-0.58, -0.29, 0, 0.29, 0.58]) {
      fireEnemyBullet(enemy.x, enemy.y + 8, Math.cos(baseAngle + offset),
        Math.sin(baseAngle + offset), speed * 0.88, "#f9a8d4", "orb");
    }
    sfx(240, 0.09, "triangle", 0.025);
    return;
  }
  if (enemy.type === "orb") {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i / 12) + enemy.t * 0.25;
      fireEnemyBullet(enemy.x, enemy.y, Math.cos(angle), Math.sin(angle),
        speed * 0.78, "#c084fc", "orb");
    }
    sfx(190, 0.16, "sawtooth", 0.035);
    return;
  }
  if (enemy.type === "shielder") {
    for (const offset of [-0.26, 0, 0.26]) {
      fireEnemyBullet(enemy.x, enemy.y, Math.cos(baseAngle + offset),
        Math.sin(baseAngle + offset), speed * 0.82, "#a78bfa", "orb");
    }
    return;
  }
  const extra = enemy.type === "sniper" ? 2.05 : enemy.type === "weaver" ? 1.15 : 1;
  fireEnemyBullet(enemy.x, enemy.y + 8, dx / distance, dy / distance,
    speed * extra, enemy.type === "sniper" ? "#fbbf24" : "#ff5da2",
    enemy.type === "sniper" ? "lance" : "orb");
}

function spawnBoss() {
  boss = { x: canvas.width + 100, y: canvas.height * 0.5, hp: 150, maxHp: 150,
    phase: 1, t: 0, shootTimer: 1.1, flashTimer: 0, entered: false, rushTimer: 0 };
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
      for (const off of [-0.5, -0.25, 0, 0.25, 0.5]) {
        fireEnemyBullet(boss.x - 36, boss.y, Math.cos(a + off), Math.sin(a + off),
          CONFIG.enemyBulletSpeed * 1.15, "#ff5da2");
      }
      boss.shootTimer = 1.45;
    } else if (boss.phase === 2) {
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * 2 * i / 12 + boss.t;
        fireEnemyBullet(boss.x, boss.y, Math.cos(a), Math.sin(a),
          CONFIG.enemyBulletSpeed * 0.95, "#c084fc");
      }
      boss.shootTimer = 1.8;
    } else {
      fireEnemyBullet(boss.x - 38, boss.y, dx / len, dy / len,
        CONFIG.enemyBulletSpeed * 1.9, "#fbbf24", "lance");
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
  comboRewardTier = 0;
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
