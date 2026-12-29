"use strict";

/* ============================================================
   7. UPDATE POSISI DAN TABRAKAN
   ============================================================ */

function updateChargerEnemy(enemy, dt) {
  if (enemy.chargeState === "approach") {
    enemy.x += enemy.vx * dt;
    enemy.y = enemy.baseY + Math.sin(enemy.t * 1.5) * 24;
    enemy.chargeTimer -= dt;
    if (enemy.chargeTimer <= 0 && enemy.x < canvas.width * 0.91) {
      enemy.chargeState = "aim";
      enemy.warning = 0.82;
      enemy.lockedX = Math.min(player.x, enemy.x - 80);
      enemy.lockedY = player.y;
      enemy.vx = 0;
      addFloatingText(enemy.x, enemy.y - enemy.r - 8, "DASH INCOMING!", "#fb923c");
      sfx(170, 0.12, "sawtooth", 0.035);
    }
  } else if (enemy.chargeState === "aim") {
    enemy.warning -= dt;
    if (enemy.warning <= 0) {
      const angle = Math.atan2(enemy.lockedY - enemy.y, enemy.lockedX - enemy.x);
      enemy.vx = Math.cos(angle) * 560;
      enemy.vy = Math.sin(angle) * 560;
      enemy.chargeState = "dash";
      enemy.dashTimer = 0.54;
      makeParticles(enemy.x, enemy.y, "#fb923c", 12, 170);
      sfx(110, 0.18, "sawtooth", 0.055);
    }
  } else if (enemy.chargeState === "dash") {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.dashTimer -= dt;
    if (enemy.dashTimer <= 0) {
      enemy.chargeState = "cooldown";
      enemy.vx = -82;
      enemy.vy = 0;
      enemy.chargeTimer = 0.65;
    }
  } else {
    enemy.x += enemy.vx * dt;
    enemy.y += Math.sin(enemy.t * 2) * 24 * dt;
    enemy.chargeTimer -= dt;
    if (enemy.chargeTimer <= 0) {
      enemy.chargeState = "approach";
      enemy.chargeTimer = enemy.elite ? 0.8 : 2.4 - 1.2 * heat();
    }
  }
}

function update(dt) {
  if (paused) return;
  if (hitStop > 0) { hitStop -= dt; return; }
  const realDt = dt;
  if (slowMoTimer > 0) {
    slowMoTimer = Math.max(0, slowMoTimer - realDt);
    dt *= 0.38;
  }
  scroll += dt * CONFIG.scrollSpeed;
  if (bombFlash > 0) bombFlash -= realDt;
  if (rankFlash > 0) rankFlash -= realDt;
  if (tutorialTimer > 0) tutorialTimer -= realDt;
  for (const key of Object.keys(effectTimers)) effectTimers[key] = Math.max(0, effectTimers[key] - realDt);
  if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - realDt);
  if (gameOver) {
    updateParticles(dt);
    updateFeedback(dt);
    return;
  }

  elapsed += dt;
  if (player.invincible > 0) player.invincible -= dt;
  const currentRank = rank();
  if (currentRank !== lastRank) {
    lastRank = currentRank;
    rankFlash = 1.8;
    sfx(520, 0.18, "triangle", 0.07);
  }
  if (elapsed >= nextBossAt && !boss && enemies.length < CONFIG.maxActiveEnemies) {
    spawnBoss();
  }
  waveTimer -= dt;
  const waveWaiting = waveTimer <= 0;
  if (waveWaiting) {
    // Wave baru hanya dimulai setelah layar cukup longgar.
    if (!boss && enemies.length <= 2 && waveRecords.size === 0) {
      spawnWave();
      waveTimer = 28 - 10 * heat() + Math.random() * 6;
    } else {
      // Tahan spawn reguler dan cek lagi sebentar lagi agar wave tidak tertunda selamanya.
      waveTimer = 1;
    }
  }

  let moveX = 0;
  let moveY = 0;
  if (keys.ArrowLeft || keys.KeyA) moveX -= 1;
  if (keys.ArrowRight || keys.KeyD) moveX += 1;
  if (keys.ArrowUp || keys.KeyW) moveY -= 1;
  if (keys.ArrowDown || keys.KeyS) moveY += 1;

  if (moveX !== 0 || moveY !== 0) {
    laneTargetX = null; // keyboard mengambil alih dari target lane sentuh
    pointerTarget = null;
    const length = Math.hypot(moveX, moveY);
    player.x += moveX / length * CONFIG.playerSpeed * dt;
    player.y += moveY / length * CONFIG.playerSpeed * dt;
  }

  if (pointerTarget) {
    const targetX = pointerTarget.x;
    const targetY = pointerTarget.y - 46;
    player.x += (targetX - player.x) * Math.min(1, dt * 6);
    player.y += (targetY - player.y) * Math.min(1, dt * 6);
  } else if (laneTargetX !== null) {
    player.x += (laneTargetX - player.x) * Math.min(1, dt * 3.4);
    if (Math.abs(laneTargetX - player.x) < 2) {
      player.x = laneTargetX;
    }
  }

  player.x = Math.max(35, Math.min(canvas.width - 35, player.x));
  player.y = Math.max(40, Math.min(canvas.height - 35, player.y));

  shootTimer -= dt * 1000;
  const shootingLeft = keys.KeyZ;
  const shootingRight = keys.KeyX;
  const shootingForward = keys.Space || touchFire;
  if (shootTimer <= 0 && (shootingLeft || shootingRight || shootingForward)) {
    const direction = shootingLeft ? -1 : shootingRight ? 1 : (player.facing || 1);
    shoot(direction);
    shootTimer = CHARACTERS[currentCharacter].fireRate * (effectTimers.rapid > 0 ? 0.5 : 1);
  }

  spawnTimer -= dt * 1000;
  if (spawnTimer <= 0) {
    // Musuh reguler tidak menumpuk di atas satu wave atau boss.
    if (!boss && !waveWaiting && waveRecords.size === 0 &&
        enemies.length < 3 + tier()) {
      spawnEnemy();
    }
    spawnTimer = CONFIG.enemySpawnMs * (1 - 0.4 * heat()) + Math.random() * 300;
  }

  for (const bullet of bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }
  bullets = bullets.filter((bullet) =>
    bullet.x > -30 && bullet.x < canvas.width + 30 &&
    bullet.y > -30 && bullet.y < canvas.height + 30
  );

  for (const enemy of enemies) {
    enemy.t += dt * 2.4;
    if (enemy.flashTimer > 0) enemy.flashTimer -= dt;
    if (enemy.shieldTextCooldown > 0) enemy.shieldTextCooldown -= dt;

    if (enemy.type === "charger") {
      updateChargerEnemy(enemy, dt);
    } else {
      enemy.x += enemy.vx * dt;
      const follow = Math.max(-24, Math.min(24, (player.y - enemy.baseY) * 0.055));
      if (enemy.type === "weaver") enemy.y = enemy.baseY + Math.sin(enemy.t * 3.1) * 112;
      else if (enemy.type === "spreader") enemy.y = enemy.baseY + Math.sin(enemy.t * 1.8) * 76;
      else if (enemy.type === "sniper") enemy.y = enemy.baseY + Math.sin(enemy.t * 0.75) * 16;
      else if (enemy.type === "orb") enemy.y = enemy.baseY + Math.sin(enemy.t * 1.25) * 82;
      else if (enemy.type === "shielder") enemy.y = enemy.baseY + Math.sin(enemy.t * 1.2) * 36 + follow;
      else enemy.y = enemy.baseY + Math.sin(enemy.t * 1.55) * 34 + follow;
    }

    enemy.y = Math.max(enemy.r + 8, Math.min(canvas.height - enemy.r - 8, enemy.y));

    if (enemy.type === "shielder") {
      const wasOpen = enemy.shieldOpen;
      enemy.shieldClock = (enemy.shieldClock + dt) % 3.2;
      enemy.shieldOpen = enemy.shieldClock >= 2.25;
      if (!wasOpen && enemy.shieldOpen) {
        addFloatingText(enemy.x, enemy.y - enemy.r - 10, "SHIELD OPEN!", "#5eead4");
        sfx(620, 0.12, "triangle", 0.035);
      }
    }

    enemy.shootTimer -= dt * 1000;
    // Elite menembak susulan di lintasan yang sama.
    if (enemy.echo > 0 && (enemy.echo -= dt) <= 0) enemyShoot(enemy);
    if (TELEGRAPH[enemy.type] && enemy.warning > 0) {
      enemy.warning -= dt;
      if (enemy.warning <= 0) {
        enemyShoot(enemy);
        enemy.shootTimer = ((enemy.type === "sniper" ? 2600 : 2100) + Math.random() * 550) * (1 - 0.35 * heat());
        if (enemy.elite) enemy.echo = 0.3;
      }
    } else if (enemy.type !== "charger" && enemy.shootTimer <= 0 &&
        enemy.x > 20 && enemy.x < canvas.width - 20) {
      if (TELEGRAPH[enemy.type]) {
        enemy.warning = TELEGRAPH[enemy.type];
        enemy.lockedX = player.x;
        enemy.lockedY = player.y;
        // Koordinasi: sniper mengunci, charger ikut bersiap.
        if (enemy.type === "sniper" && tier() >= 1) {
          for (const e of enemies) if (e.type === "charger" && e.chargeState === "approach") e.chargeTimer = Math.min(e.chargeTimer, 0.35);
        }
        if (enemy.type === "sniper") addFloatingText(enemy.x, enemy.y - enemy.r - 8, "LOCK ON", "#fbbf24");
        if (enemy.type === "bomber") sfx(95, 0.3, "sine", 0.06);
      } else {
        enemyShoot(enemy);
      }
      enemy.shootTimer = Math.max(1750, 2750 - rank() * 55) + Math.random() * 650;
    }
  }
  updateBoss(dt);

  for (const bullet of bullets) {
    for (const enemy of enemies) {
      if (enemy.hp <= 0) continue;
      if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < bullet.r + enemy.r) {
        let damage = bullet.damage;
        if (enemy.type === "shielder" && !enemy.shieldOpen) {
          damage *= 0.18;
          if (enemy.shieldTextCooldown <= 0) {
            addFloatingText(enemy.x, enemy.y - enemy.r, "BLOCKED", "#c4b5fd");
            enemy.shieldTextCooldown = 0.55;
          }
        } else if (enemy.type === "shielder" && enemy.shieldOpen) {
          damage *= 1.35;
        }
        enemy.hp -= damage;
        enemy.flashTimer = 0.12;
        if (enemy.hp > 0 && !(enemy.type === "shielder" && !enemy.shieldOpen)) {
          damageText(enemy.x, enemy.y - enemy.r, damage, bullet.crit);
        }
        makeParticles(bullet.x, bullet.y, bullet.color, 3, 120);
        onHit(bullet);
        bullet.x = -9999;
      }
    }
  }
  if (boss) {
    for (const bullet of bullets) {
      if (bullet.x > -100 && Math.hypot(bullet.x - boss.x, bullet.y - boss.y) < bullet.r + 67) {
        boss.hp -= bullet.damage;
        boss.flashTimer = 0.09;
        damageText(boss.x, boss.y - 66, bullet.damage, bullet.crit);
        gainUlt(bullet.damage * 0.25);
        makeParticles(bullet.x, bullet.y, bullet.color, 4, 150);
        onHit(bullet);
        bullet.x = -9999;
      }
    }
  }
  bullets = bullets.filter((bullet) => bullet.x > -100);

  for (const enemy of enemies) {
    if (enemy.hp <= 0 && !enemy.deadProcessed) {
      enemy.deadProcessed = true;
      combo++;
      kills++;
      gainUlt(6);
      bestCombo = Math.max(bestCombo, combo);
      comboTimer = 3;
      score += 100 * combo;
      if (enemy.elite) {
        score += 600;
        powerups.push({ x: enemy.x, y: enemy.y, vy: -90, type: Math.random() < 0.5 ? "bomb" : "rapid", r: 15, phase: 0 });
      }
      resolveWaveEnemy(enemy, true);
      if (combo >= 5 && comboRewardTier < 1) {
        comboRewardTier = 1;
        effectTimers.rapid = Math.max(effectTimers.rapid, 5);
        addFloatingText(player.x, player.y - 48, "5 KILL STREAK · RAPID SURGE", "#5eead4");
        sfx(820, 0.2, "triangle", 0.07);
      }
      if (combo >= 10 && comboRewardTier < 2) {
        comboRewardTier = 2;
        bombs = Math.min(5, bombs + 1);
        score += 500;
        addFloatingText(player.x, player.y - 66, "10 KILL STREAK · +BOMB", "#fbbf24");
        sfx(980, 0.24, "triangle", 0.08);
      }
      impact(enemy.r >= 35 ? 18 : 0, 2.2, 160);
      makeExplosion(enemy.x, enemy.y, enemy.color || "#c4b5fd", enemy.r > 32 ? 1.4 : 0.8);
      addFloatingText(enemy.x, enemy.y - enemy.r, "+" + (100 * combo), "#fbbf24");
      dropPowerup(enemy.x, enemy.y);
      sfx(520, 0.08, "triangle", 0.035);
    }
  }
  for (const enemy of enemies) {
    if (enemy.x <= -90 && enemy.hp > 0) resolveWaveEnemy(enemy, false);
  }
  enemies = enemies.filter((enemy) =>
    enemy.hp > 0 && enemy.x > -90 && enemy.x < canvas.width + 520
  );

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) { combo = 0; comboRewardTier = 0; }
  }

  for (const bullet of enemyBullets) {
    if (gameOver) break;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    const distance = Math.hypot(bullet.x - player.x, bullet.y - player.y);
    if (distance < bullet.r + CONFIG.playerHitbox) {
      bullet.x = -9999;
      const before = playerHp;
      hitPlayer(bullet.dmg);
      if (playerHp < before) break; // layar sudah dibersihkan, jangan beri graze
    } else if (!bullet.grazed && distance < bullet.r + CONFIG.playerHitbox + 20) {
      bullet.grazed = true;
      grazeCount++;
      gainUlt(3);
      score += 10;
      addFloatingText(player.x + 12, player.y - 16, "+10 GRAZE", "#5eead4");
      sfx(960, 0.045, "sine", 0.018);
    }
  }
  enemyBullets = enemyBullets.filter((bullet) =>
    bullet.x > -40 && bullet.x < canvas.width + 40 &&
    bullet.y > -40 && bullet.y < canvas.height + 40
  );

  for (const enemy of enemies) {
    if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < enemy.r + CONFIG.playerHitbox) {
      enemy.hp = 0;
      hitPlayer(DAMAGE[enemy.type]);
    }
  }

  // Item: pop kecil ke atas lalu diam; dalam radius magnet ditarik ke pemain.
  for (const item of powerups) {
    if (gameOver) break;
    item.phase += dt * 4;
    item.y += item.vy * dt;
    item.vy = Math.min(0, item.vy + 240 * dt);
    const dx = player.x - item.x, dy = player.y - item.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < CONFIG.magnetRadius) {
      const step = Math.min(d, (220 + 780 * (1 - d / CONFIG.magnetRadius)) * dt);
      item.x += dx / d * step;
      item.y += dy / d * step;
    }
    // Musuh yang mati di luar layar (bomb/ultimate) tetap menjatuhkan item di dalam layar.
    item.x = Math.max(item.r, Math.min(canvas.width - item.r, item.x));
    item.y = Math.max(item.r, Math.min(canvas.height - item.r, item.y));
    if (Math.hypot(player.x - item.x, player.y - item.y) < CONFIG.collectDist) {
      collectPowerup(item);
      item.collected = true;
    }
  }
  powerups = powerups.filter((item) => !item.collected);
  updateParticles(dt);
  updateFeedback(dt);
  if (gameOver) finishGame();
  else updateHud();
}

function updateFeedback(dt) {
  for (const item of floatingTexts) { item.y += item.vy * dt; item.life -= dt; }
  floatingTexts = floatingTexts.filter((item) => item.life > 0);
  for (const ring of explosions) {
    ring.r += (ring.maxR / ring.maxLife) * dt;
    ring.life -= dt;
  }
  explosions = explosions.filter((ring) => ring.life > 0);
}

function updateParticles(dt) {
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
  }
  particles = particles.filter((particle) => particle.life > 0);
}
