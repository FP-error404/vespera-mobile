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
    else if (roll < 0.80) type = "charger";
    else if (roll < 0.90) type = "weaver";
    else type = "bomber";
  }

  const stats = {
    drifter:  { hp: 3 + Math.floor(rank() / 3), r: 25, speed: 92, color: "#e2e8f0" },
    spreader: { hp: 4 + Math.floor(rank() / 3), r: 29, speed: 67, color: "#f9a8d4" },
    sniper:   { hp: 2 + Math.floor(rank() / 3), r: 23, speed: 84, color: "#fb7185" },
    shielder: { hp: 8 + rank(), r: 35, speed: 57, color: "#a78bfa" },
    orb:      { hp: 11 + rank(), r: 39, speed: 52, color: "#f0abfc" },
    charger:  { hp: 4 + Math.floor(rank() / 2), r: 27, speed: 88, color: "#fb923c" },
    weaver:   { hp: 3 + Math.floor(rank() / 3), r: 25, speed: 98, color: "#67e8f9" },
    bomber:   { hp: 4 + Math.floor(rank() / 3), r: 27, speed: 72, color: "#c084fc" }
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
    shootTimer: 1400 + Math.random() * 900,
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
        ["spreader", center, 205]
      ]
    },
    {
      name: "STAIRCASE",
      members: [
        ["sniper", canvas.height * 0.19, 0],
        ["drifter", canvas.height * 0.40, 105],
        ["charger", canvas.height * 0.64, 210],
        ["sniper", canvas.height * 0.84, 315]
      ]
    },
    {
      name: "ARMORED ESCORT",
      members: [
        ["shielder", center, 0],
        ["drifter", center - 120, 120],
        ["drifter", center + 120, 120],
        ["charger", center, 240]
      ]
    },
    {
      name: "CROSS FIRE",
      members: [
        ["spreader", canvas.height * 0.28, 0],
        ["spreader", canvas.height * 0.72, 0],
        ["sniper", canvas.height * 0.50, 165],
        ["bomber", center, 300]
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
  impact(0, 1.5, 160);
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
  // Batas global menjaga layar tetap punya ruang kosong untuk menghindar.
  if (enemyBullets.length >= CONFIG.maxEnemyBullets) return;
  enemyBullets.push({
    x, y, vx: vx * speedScale, vy: vy * speedScale,
    r: shape === "bomb" ? 8 : shape === "lance" ? 5.5 : 4.5,
    grazed: false, color, shape
  });
}

const TELEGRAPH = { sniper: 0.95, weaver: 0.82, bomber: 0.72 };

function enemyShoot(enemy) {
  const aimed = TELEGRAPH[enemy.type];
  const dx = (aimed ? enemy.lockedX : player.x) - enemy.x;
  const dy = (aimed ? enemy.lockedY : player.y) - enemy.y - (enemy.type === "shielder" ? 0 : 8);
  const distance = Math.max(1, Math.hypot(dx, dy));
  const baseAngle = Math.atan2(dy, dx);
  const speed = CONFIG.enemyBulletSpeed + Math.min(24, rank() * 5);

  if (enemy.type === "charger") return;
  if (enemy.type === "spreader") {
    // Tiga peluru membentuk kipas lebar dengan celah yang mudah dibaca.
    for (const offset of [-0.48, 0, 0.48]) {
      fireEnemyBullet(enemy.x, enemy.y + 8, Math.cos(baseAngle + offset),
        Math.sin(baseAngle + offset), speed * 0.76, "#f9a8d4", "orb");
    }
    sfx(240, 0.09, "triangle", 0.025);
    return;
  }
  if (enemy.type === "orb") {
    // Pola radial dipangkas dari 12 ke 8 arah.
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i / 6) + enemy.t * 0.18;
      fireEnemyBullet(enemy.x, enemy.y, Math.cos(angle), Math.sin(angle),
        speed * 0.62, "#c084fc", "orb");
    }
    sfx(190, 0.16, "sawtooth", 0.035);
    return;
  }
  if (enemy.type === "shielder") {
    // Shielder menembak satu orb terarah, bukan tiga peluru sekaligus.
    fireEnemyBullet(enemy.x, enemy.y, Math.cos(baseAngle), Math.sin(baseAngle),
      speed * 0.68, "#a78bfa", "orb");
    return;
  }
  if (enemy.type === "bomber") {
    // Bomber penyihir melempar satu proyektil bom berat yang lambat dan mudah dibaca.
    fireEnemyBullet(enemy.x, enemy.y + 8, dx / distance, dy / distance,
      speed * 0.62, "#c084fc", "bomb");
    sfx(150, 0.13, "sawtooth", 0.035);
    return;
  }
  const extra = enemy.type === "sniper" ? 1.42 : enemy.type === "weaver" ? 1.0 : 0.9;
  fireEnemyBullet(enemy.x, enemy.y + 8, dx / distance, dy / distance,
    speed * extra, enemy.type === "sniper" ? "#fbbf24" : "#ff5da2",
    enemy.type === "sniper" ? "lance" : "orb");
}

function spawnBoss() {
  enemyBullets = [];
  boss = { x: canvas.width + 100, y: canvas.height * 0.5, hp: 150, maxHp: 150,
    phase: 1, t: 0, shootTimer: 1.1, flashTimer: 0, entered: false, rushTimer: 0 };
  impact(0, 4.5, 240);
  addFloatingText(canvas.width * 0.5, canvas.height * 0.22, "WARNING · BOSS", "#ff5da2");
  document.getElementById("bossHud").classList.add("show");
  sfx(120, 0.65, "sawtooth", 0.1);
}

function updateBoss(dt) {
  if (!boss) return;
  if (gameOver) return;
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
    enemyBullets = [];
    boss.aim = null;
    boss.shootTimer = 1.6;
    impact(35, 4.5, 240);
    sfx(260, 0.35, "square", 0.07);
    addFloatingText(boss.x, boss.y - 90, "PHASE " + boss.phase, "#ff5da2");
  }
  if (boss.entered) boss.shootTimer -= dt;
  const i = boss.phase - 1;
  if (boss.entered && !boss.aim && boss.shootTimer <= [0.62, 0.78, 0.85][i]) {
    const base = Math.atan2(player.y - boss.y, player.x - (boss.x - 36));
    boss.wide = !boss.wide;
    const gap = boss.wide ? 0.28 : 0.2;
    boss.aim = [[-0.36, 0, 0.36], [-gap - 0.15, -gap, gap, gap + 0.15], [-0.14, 0.14]][i].map((o) => base + o);
    sfx(150 + i * 60, 0.2, "triangle", 0.05);
  }
  if (boss.aim && boss.shootTimer <= 0) {
    for (const a of boss.aim) {
      fireEnemyBullet(boss.x - 36, boss.y, Math.cos(a), Math.sin(a),
        CONFIG.enemyBulletSpeed * [0.82, 0.75, 1.35][i], ["#ff5da2", "#c084fc", "#fbbf24"][i], i === 2 ? "lance" : "orb");
    }
    if (i === 2) boss.rushTimer = 0.35;
    boss.aim = null;
    boss.shootTimer = [2.25, 2.6, 2.15][i];
  }
  if (boss.rushTimer > 0) {
    boss.rushTimer -= dt;
    if (boss.rushTimer <= 0) boss.x -= 48;
  }
  if (Math.hypot(boss.x - player.x, boss.y - player.y) < 68 + CONFIG.playerHitbox) hitPlayer();
  const fill = document.getElementById("bossHealthFill");
  fill.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + "%";
  if (boss.hp <= 0) {
    makeExplosion(boss.x, boss.y, "#ff5da2", 3);
    impact(50, 8, 320);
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
  player.invincible = 2.8;
  enemyBullets = [];
  impact(55, 6, 260);
  slowMoTimer = 0.3;
  makeExplosion(player.x, player.y, "#ff5da2", 1.2);
  sfx(180, 0.15, "sawtooth", 0.11);
  if (lives <= 0) {
    lives = 0;
    gameOver = true;
  }
  updateHud();
}

// Dipanggil di akhir frame, setelah semua reward selesai dihitung.
function finishGame() {
  resetInput();
  document.body.classList.add("is-over");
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
  updateHud();
}
