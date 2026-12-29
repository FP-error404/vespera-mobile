"use strict";

/* ============================================================
   7. UPDATE POSISI DAN TABRAKAN
   ============================================================ */
function update(dt) {
  if (paused) return;
  if (pendingMoveTap && performance.now() - pendingMoveTap.time > MOVE_DOUBLE_TAP_MS) {
    cancelPendingMoveTap();
  }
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
  if (shake > 0) { shake *= Math.pow(0.88, realDt * 60); if (shake < 0.45) shake = 0; }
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
  if (elapsed >= nextBossAt && !boss) {
    spawnBoss();
    nextBossAt += 60;
  }
  waveTimer -= dt;
  if (waveTimer <= 0) { spawnWave(); waveTimer = 23 + Math.random() * 8; }

  let moveX = 0;
  let moveY = 0;
  if (keys.ArrowLeft || keys.KeyA) moveX -= 1;
  if (keys.ArrowRight || keys.KeyD) moveX += 1;
  if (keys.ArrowUp || keys.KeyW) moveY -= 1;
  if (keys.ArrowDown || keys.KeyS) moveY += 1;

  if (moveX !== 0 || moveY !== 0) {
    laneTargetX = null; // keyboard mengambil alih dari target lane sentuh
    pointerTarget = null;
    cancelPendingMoveTap();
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
    spawnEnemy();
    spawnTimer = Math.max(430, CONFIG.enemySpawnMs - rank() * 85);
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
    enemy.x += enemy.vx * dt;
    enemy.y += Math.sin(enemy.t) * (enemy.type === "sniper" ? 18 : 34) * dt;
    if (enemy.type !== "sniper") enemy.y += Math.sign(player.y - enemy.y) * 13 * dt;
    if (enemy.flashTimer > 0) enemy.flashTimer -= dt;
    enemy.shootTimer -= dt * 1000;
    if (enemy.type === "sniper" && enemy.warning > 0) {
      enemy.warning -= dt;
      if (enemy.warning <= 0) {
        enemyShoot(enemy);
        enemy.shootTimer = 1600 + Math.random() * 500;
      }
    } else if (enemy.shootTimer <= 0 && enemy.x > 20 && enemy.x < canvas.width - 20) {
      if (enemy.type === "sniper") enemy.warning = 0.8;
      else enemyShoot(enemy);
      enemy.shootTimer = Math.max(800, 1950 - rank() * 120) + Math.random() * 650;
    }
  }
  updateBoss(dt);

  for (const bullet of bullets) {
    for (const enemy of enemies) {
      if (enemy.hp <= 0) continue;
      if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < bullet.r + enemy.r) {
        enemy.hp -= bullet.damage;
        enemy.flashTimer = 0.12;
        if (enemy.hp > 0) addFloatingText(enemy.x, enemy.y - enemy.r, "-" + bullet.damage, "#ffffff");
        makeParticles(bullet.x, bullet.y, bullet.color, 3, 120);
        bullet.x = -9999;
      }
    }
  }
  if (boss) {
    for (const bullet of bullets) {
      if (bullet.x > -100 && Math.hypot(bullet.x - boss.x, bullet.y - boss.y) < bullet.r + 67) {
        boss.hp -= bullet.damage;
        boss.flashTimer = 0.09;
        addFloatingText(boss.x + (Math.random() - 0.5) * 30, boss.y - 66, "-" + bullet.damage, "#ffffff");
        makeParticles(bullet.x, bullet.y, bullet.color, 4, 150);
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
      bestCombo = Math.max(bestCombo, combo);
      comboTimer = 3;
      score += 100 * combo;
      shake = Math.max(shake, 5);
      makeExplosion(enemy.x, enemy.y, enemy.color || "#c4b5fd", enemy.r > 32 ? 1.4 : 0.8);
      addFloatingText(enemy.x, enemy.y - enemy.r, "+" + (100 * combo), "#fbbf24");
      dropPowerup(enemy.x, enemy.y);
      sfx(520, 0.08, "triangle", 0.035);
    }
  }
  enemies = enemies.filter((enemy) =>
    enemy.hp > 0 && enemy.x > -90 && enemy.x < canvas.width + 90
  );

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 0;
  }

  for (const bullet of enemyBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    const distance = Math.hypot(bullet.x - player.x, bullet.y - player.y);
    if (distance < bullet.r + CONFIG.playerHitbox) {
      bullet.x = -9999;
      hitPlayer();
    } else if (!bullet.grazed && distance < bullet.r + CONFIG.playerHitbox + 20) {
      bullet.grazed = true;
      grazeCount++;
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
      hitPlayer();
    }
  }

  for (const item of powerups) {
    item.y += item.vy * dt;
    item.phase += dt * 4;
  }
  for (const item of powerups) {
    if (Math.hypot(item.x - player.x, item.y - player.y) < item.r + 24) {
      collectPowerup(item);
      item.collected = true;
    }
  }
  powerups = powerups.filter((item) => !item.collected && item.y < canvas.height + 30);
  updateParticles(dt);
  updateFeedback(dt);
  updateHud();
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
