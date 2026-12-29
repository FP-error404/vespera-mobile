"use strict";

/* ============================================================
   6. MUSUH, FORMASI WAVE, DAN BOSS
   Semua musuh masuk dari kanan. Setiap tipe punya perilaku berbeda.
   ============================================================ */
// 0 = awal, 1 = menit ke-2, 2 = menit 2-4, 3 = endgame.
function tier() { return elapsed < 60 ? 0 : elapsed < 120 ? 1 : elapsed < 240 ? 2 : 3; }
// Skala halus 0..1 dari waktu, boss yang dikalahkan, dan wave.
function heat() { return Math.min(1, elapsed / 300 + Math.max(0, bossCount - (boss ? 1 : 0)) * 0.08 + waveNumber * 0.01); }

function spawnEnemy(options = {}) {
  if (enemies.length >= CONFIG.maxActiveEnemies) return; // batas global, termasuk elite
  let type = options.type;
  if (!type) {
    const pool = ["drifter", "drifter", "spreader", "spreader"];
    if (tier() >= 1) pool.push("sniper", "charger", "weaver", "bomber");
    if (tier() >= 2) pool.push("shielder", "orb", "sniper", "charger");
    type = pool[Math.floor(Math.random() * pool.length)];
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
  // Elite: maksimal satu di layar.
  const elite = tier() >= 2 && !enemies.some((e) => e.elite) && Math.random() < (tier() === 3 ? 0.3 : 0.15);
  const hp = elite ? Math.round(stats.hp * 1.8) : stats.hp;
  enemies.push({
    type,
    x: canvas.width + 52 + (options.xOffset || 0),
    y,
    baseY: y,
    vx: -stats.speed * (1 + 0.25 * heat()),
    elite, echo: 0,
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
  if (tier() >= 2) patterns.push(
    { name: "PERISAI PEMBURU", members: [["shielder", center, 0], ["sniper", center, 110], ["spreader", center - 130, 130], ["charger", center + 130, 220]] },
    { name: "PALU DAN LANDASAN", members: [["bomber", canvas.height * 0.25, 0], ["weaver", center, 60], ["sniper", canvas.height * 0.8, 120], ["charger", center, 240]] });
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
  // Hitung hanya anggota yang benar-benar muncul, supaya wave tidak menggantung.
  const record = waveRecords.get(waveNumber);
  record.total = record.remaining = enemies.filter((e) => e.waveId === waveNumber).length;
  if (!record.total) waveRecords.delete(waveNumber);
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
    grazed: false, color, shape, dmg: shotDamage
  });
}

const TELEGRAPH = { sniper: 0.95, weaver: 0.82, bomber: 0.72, drifter: 0.5, spreader: 0.65, shielder: 0.6, orb: 0.7 };

function enemyShoot(enemy) {
  const aimed = TELEGRAPH[enemy.type];
  const dx = (aimed ? enemy.lockedX : player.x) - enemy.x;
  const dy = (aimed ? enemy.lockedY : player.y) - enemy.y - (enemy.type === "shielder" ? 0 : 8);
  const distance = Math.max(1, Math.hypot(dx, dy));
  const baseAngle = Math.atan2(dy, dx);
  const speed = CONFIG.enemyBulletSpeed + Math.min(24, rank() * 5) + 35 * heat();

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

const BOSSES = [["ARTILLERY", "#fb923c", "artillery"], ["WEAVER", "#22d3ee", "weaver"], ["CHARGER", "#ef4444", "charger"], ["SINGULARITY", "#a855f7", "singularity"],
  ["VOLT WYRM", "#67e8f9", "volt"], ["LEVIATHAN", "#2dd4bf", "leviathan"], ["ROOTWARDEN", "#84cc16", "rootwarden"]];

function spawnBoss() {
  enemyBullets = [];
  const n = bossCount++;
  // ?boss=4..6 untuk mencoba bos baru langsung
  const kind = (+new URLSearchParams(location.search).get("boss") || n) % BOSSES.length;
  const [name, color, id] = BOSSES[kind];
  const hp = 150 + n * 40;
  boss = { x: canvas.width + 100, y: canvas.height * 0.5, hp, maxHp: hp, kind, id, hz: [], level: n, name, color,
    phase: 1, t: 0, flashTimer: 0, entered: false, q: [], cd: 1, rest: 0, dir: 1, state: null, timer: 0 };
  impact(0, 4.5, 240);
  addFloatingText(canvas.width * 0.5, canvas.height * 0.22, "WARNING · THE " + name, color);
  document.getElementById("bossHud").classList.add("show");
  document.getElementById("bossHealthFill").style.background = color;
  sfx(120, 0.65, "sawtooth", 0.1);
}

// Semua serangan boss masuk antrean: tanda bahaya dulu, baru kena.
function bossShot(x, y, angle, at, len = 900) { boss.q.push({ x, y, angle, at, len }); }
function bossZone(x, y, at) {
  boss.q.push({ x: Math.max(70, Math.min(canvas.width - 70, x)), y, at, total: at, r: 72 });
}
function aimAt(x, y) { return Math.atan2(player.y - y, player.x - x); }
function lockDash(time) {
  boss.tx = Math.max(120, Math.min(canvas.width - 80, player.x));
  boss.ty = player.y;
  boss.state = "warn";
  boss.timer = time;
  sfx(170 + time * 100, 0.2, "sawtooth", 0.06);
}

function bossAttack() {
  const p = boss.phase, x = boss.x - 36, y = boss.y, base = aimAt(x, y);
  boss.dir *= -1;
  if (boss.kind === 0) {
    if (p < 3) {
      for (let k = 0; k < p + 2; k++) bossZone(player.x + [0, -160, 160, 0][k], k === 3 ? canvas.height - player.y : player.y, 1 + k * 0.45);
      if (p === 2) for (const o of [-0.3, 0.3]) bossShot(x, y, base + o, 2);
    } else {
      // Karpet ledakan: satu baris aman, lalu pindah ke baris sebelahnya.
      const safe = Math.floor(Math.random() * 3);
      const next = safe === 1 ? (boss.dir > 0 ? 0 : 2) : 1;
      [safe, next].forEach((gap, wave) => {
        for (let row = 0; row < 3; row++) {
          if (row !== gap) for (const zx of [140, 320, 500]) bossZone(zx, 90 + row * 180, 1.2 + wave);
        }
      });
    }
  } else if (boss.kind === 1) {
    const cross = (at) => {
      for (const sy of [45, canvas.height - 45]) {
        const a = aimAt(boss.x, sy);
        bossShot(boss.x, sy, a, at);
        bossShot(boss.x, sy, a, at + 0.35);
      }
    };
    if (p === 1) cross(0.9);
    else {
      const gap = 2 + Math.floor(Math.random() * 4);
      for (let k = 0; k < (p === 2 ? 5 : 8); k++) {
        if (p === 2) bossShot(x, y, base + (k % 2 ? 0.22 : -0.22), 0.8 + k * 0.22);
        else if (k !== gap) bossShot(x, y, base + boss.dir * (k - 3.5) * 0.17, 0.8 + k * 0.16);
      }
      cross(p === 2 ? 2 : 2.4);
    }
  } else if (boss.kind === 2) {
    boss.feint = p > 1;
    lockDash(0.95);
  } else if (p === 1) {
    const gap = Math.floor(Math.random() * 10);
    for (let wave = 0; wave < 2; wave++) {
      for (let k = 0; k < 10; k++) {
        if ((k - gap - wave * boss.dir + 20) % 10 > 1) bossShot(boss.x, y, k * Math.PI / 5, 0.9 + wave * 0.9, 130);
      }
    }
  } else {
    for (let k = 0; k < 14; k++) bossShot(boss.x, y, base + boss.dir * k * 0.45, 0.8 + k * 0.14, 130);
    if (p === 3) bossZone(player.x, player.y, 1.8);
  }
  // Boss rotasi kedua meminjam ledakan Artillery di fase akhir.
  if (boss.level >= 4 && p === 3 && boss.kind !== 0) bossZone(player.x, player.y, 1.6);
}

// Gerak lurus menuju titik; true kalau sudah sampai.
function moveBoss(x, y, step) {
  const dx = x - boss.x, dy = y - boss.y, d = Math.hypot(dx, dy);
  if (d <= step) { boss.x = x; boss.y = y; return true; }
  boss.x += dx / d * step;
  boss.y += dy / d * step;
  return false;
}

function updateBoss(dt) {
  if (!boss || gameOver) return;
  boss.t += dt;
  if (boss.flashTimer > 0) boss.flashTimer -= dt;
  const homeX = canvas.width * 0.78, homeY = canvas.height * 0.5;
  if (!boss.entered) {
    boss.x -= 115 * dt;
    if (boss.x <= homeX) boss.entered = true;
  }
  const ratio = boss.hp / boss.maxHp;
  const nextPhase = boss.ownPhases ? boss.phase : ratio <= 0.33 ? 3 : ratio <= 0.66 ? 2 : 1;
  if (nextPhase > boss.phase && boss.hp > 0) {
    boss.phase = nextPhase;
    enemyBullets = [];
    boss.q = [], boss.hz = [];
    boss.state = "back";
    boss.rest = 1.4;
    impact(35, 4.5, 240);
    makeExplosion(boss.x, boss.y, boss.color, 2.5);
    addFloatingText(boss.x, boss.y - 90, "FASE " + boss.phase, boss.color);
    sfx(260, 0.35, "square", 0.07);
    sfx(390 + nextPhase * 60, 0.55, "sawtooth", 0.06);
  }
  const hard = Math.min(1, boss.level * 0.2 + heat() * 0.4);
  const p = boss.phase - 1;
  if (boss.rest > 0) boss.rest -= dt;
  else if (boss.entered) {
    const queue = boss.q;
    for (const h of queue) {
      if (boss.q !== queue) break; // dibersihkan karena pemain kena
      h.at -= dt;
      if (h.at > 0) continue;
      h.done = true;
      onBossStrike(h);
      if (h.spawn) h.spawn();
      else if (h.r) {
        explosions.push({ x: h.x, y: h.y, r: 4, maxR: h.r, life: 0.25, maxLife: 0.25, color: boss.color });
        sfx(90, 0.18, "sawtooth", 0.07);
        if (Math.hypot(h.x - player.x, h.y - player.y) < h.r + CONFIG.playerHitbox) hitPlayer(DAMAGE.bossZone);
      } else {
        fireEnemyBullet(h.x, h.y, Math.cos(h.angle), Math.sin(h.angle),
          CONFIG.enemyBulletSpeed * (0.9 + p * 0.1 + hard * 0.2), boss.color, boss.kind === 1 || boss.kind === 5 ? "lance" : "orb");
      }
    }
    boss.q = boss.q.filter((h) => !h.done);
    if (boss.state) {
      boss.timer -= dt;
      if (boss.state === "warn" && boss.timer <= 0) {
        if (boss.feint) { boss.feint = false; lockDash(0.7); }
        else boss.state = "dash";
      } else if (boss.state === "dash" && moveBoss(boss.tx, boss.ty, (650 + 200 * hard) * dt)) {
        boss.state = "recover";
        boss.timer = 1.3 - 0.4 * hard;
        if (boss.phase === 3) for (const o of [-0.5, 0, 0.5]) bossShot(boss.x, boss.y, aimAt(boss.x, boss.y) + o, 0.7);
      } else if (boss.state === "recover" && boss.timer <= 0) boss.state = "back";
      else if (boss.state === "back" && moveBoss(homeX, homeY, 420 * dt)) boss.state = null;
    } else if (!boss.q.length && !boss.hz.length) {
      moveBoss(homeX, homeY + Math.sin(boss.t * 1.3) * canvas.height * 0.22, 120 * dt);
      boss.cd -= dt;
      if (boss.cd <= 0) {
        bossAttack();
        boss.cd = (boss.cdTable || [1.5, 1.15, 0.9])[p] * (1 - 0.25 * hard);
      }
    }
  }
  if (boss.state !== "back" && Math.hypot(boss.x - player.x, boss.y - player.y) < 68 + CONFIG.playerHitbox) hitPlayer(DAMAGE.bossBody);
  document.getElementById("bossHealthFill").style.width = Math.max(0, boss.hp / boss.maxHp * 100) + "%";
  if (boss.hp <= 0) {
    makeExplosion(boss.x, boss.y, boss.color, 3);
    impact(50, 8, 320);
    score += 5000 + boss.level * 1500;
    addFloatingText(boss.x, boss.y - 80, "BOSS DEFEATED", "#fbbf24");
    dropPowerup(boss.x, boss.y);
    boss = null;
    nextBossAt = elapsed + 50;
    document.getElementById("bossHud").classList.remove("show");
    sfx(520, 0.5, "triangle", 0.12);
    updateHud();
  }
}

function hitPlayer(damage = DAMAGE.boss) {
  if (player.invincible > 0 || arsenal.shield > 0 || gameOver) return;
  playerHp = Math.max(0, playerHp - damage);
  addFloatingText(player.x, player.y - 30, "-" + damage, "#ef4444");
  combo = 0;
  comboTimer = 0;
  comboRewardTier = 0;
  player.invincible = 1.4 - 0.4 * heat();
  enemyBullets = [];
  if (boss) boss.q = [], boss.hz = [];
  impact(55, 6, 260);
  slowMoTimer = 0.3;
  makeExplosion(player.x, player.y, "#ff5da2", 1.2);
  sfx(180, 0.15, "sawtooth", 0.11);
  if (playerHp <= 0) {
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
