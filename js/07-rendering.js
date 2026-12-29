"use strict";

/* ============================================================
   8. BACKGROUND PARALLAX
   ============================================================ */
function drawParallax(img, speed, y, height, alpha, depth = 0) {
  if (!img.complete || img.naturalWidth === 0 || img.failed) return;

  const width = img.naturalWidth * height / img.naturalHeight;
  const distance = scroll * speed;
  const firstTile = Math.floor(distance / width);
  // Saat karakter naik, layer jauh bergeser lebih sedikit daripada layer depan.
  const verticalShift = player
    ? (0.5 - player.y / canvas.height) * depth
    : 0;
  const layerY = y + verticalShift;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (let tile = firstTile; ; tile++) {
    const x = tile * width - distance;
    if (x > canvas.width) break;

    const flipped = ((tile % 2) + 2) % 2 === 1;
    if (flipped) {
      ctx.save();
      ctx.translate(x + width, layerY);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, width, height);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, layerY, width, height);
    }
  }

  ctx.restore();
}

/* ============================================================
   9. MENGGAMBAR KARAKTER DARI SPRITE SHEET
   ============================================================ */
function drawPlayer(now) {
  const sheet = IMAGES.vespera;
  const size = CONFIG.playerSize;

  if (!sheet.complete || sheet.naturalWidth === 0 || sheet.failed) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(player.x, player.y, 18, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const cols = 4;
  const rows = 3;
  const frameW = sheet.naturalWidth / cols;
  const frameH = sheet.naturalHeight / rows;
  const frame = Math.floor(now / CONFIG.frameMs) % 12;
  const sx = (frame % cols) * frameW;
  const sy = Math.floor(frame / cols) * frameH;

  const anchorX = 185 / 270;
  const anchorY = 140 / 270;

  ctx.save();
  if (player.invincible > 0 && Math.floor(now / 90) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  ctx.translate(player.x, player.y);
  ctx.scale(player.facing, 1);
  ctx.filter = currentCharacter === "noctia" ? "hue-rotate(48deg) saturate(1.5)" :
    currentCharacter === "solenne" ? "hue-rotate(155deg) brightness(1.12) saturate(1.3)" : "none";
  ctx.drawImage(
    sheet,
    sx, sy, frameW, frameH,
    -size * anchorX, -size * anchorY, size, size
  );
  ctx.filter = "none";
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ff5da2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, CONFIG.playerHitbox, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawEnemy(enemy) {
  const r = enemy.r;
  const sprite = ENEMY_SPRITES[enemy.type];
  const bob = Math.sin((enemy.t || 0) * 2.1) * 2.4;
  const tilt = enemy.type === "orb" || enemy.type === "weaver"
    ? Math.sin((enemy.t || 0) * 1.6) * 0.045
    : enemy.type === "charger" ? Math.sin((enemy.t || 0) * 2.4) * 0.025 : 0;

  ctx.save();
  ctx.translate(enemy.x, enemy.y + bob);
  ctx.rotate(tilt);

  // Shield arc stays behind the knight sprite and opens/closes with its mechanic.
  if (enemy.type === "shielder") {
    ctx.strokeStyle = enemy.shieldOpen ? "rgba(94,234,212,.98)" : "rgba(196,181,253,.95)";
    ctx.lineWidth = enemy.shieldOpen ? 4 : 8;
    ctx.shadowColor = enemy.shieldOpen ? "#5eead4" : "#a78bfa";
    ctx.shadowBlur = enemy.shieldOpen ? 17 : 8;
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, Math.PI * 0.68, Math.PI * 1.32);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (sprite && sprite.complete && sprite.naturalWidth > 0 && !sprite.failed) {
    const aspect = sprite.naturalWidth / sprite.naturalHeight;
    const targetH = r * (enemy.type === "orb" ? 2.55 : enemy.type === "shielder" ? 2.62 : 2.58);
    const targetW = targetH * aspect;
    ctx.shadowColor = enemy.color || "#c4b5fd";
    ctx.shadowBlur = enemy.type === "orb" || enemy.type === "charger" ? 15 : 9;
    if (enemy.flashTimer > 0) ctx.filter = "brightness(2.2) saturate(0.65)";
    ctx.drawImage(sprite, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.filter = "none";
    ctx.shadowBlur = 0;
  } else {
    // Procedural fallback: game tetap berjalan bila salah satu PNG gagal dimuat.
    ctx.fillStyle = enemy.flashTimer > 0 ? "#ffffff" : (enemy.color || "#a78bfa");
    ctx.shadowColor = enemy.color || "#c4b5fd";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#24143f";
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.16, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.25, -r * 0.16, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  if (enemy.type === "shielder" && enemy.shieldOpen) {
    ctx.fillStyle = "#5eead4";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText("OPEN", 0, -r - 17);
  }

  if (enemy.hp < enemy.maxHp) {
    const w = Math.max(r * 1.75, 42);
    ctx.fillStyle = "rgba(20,9,31,.86)";
    ctx.fillRect(-w / 2, -r - 13, w, 5);
    ctx.fillStyle = "#5eead4";
    ctx.fillRect(-w / 2, -r - 13, w * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }

  ctx.restore();
}
function aimLine(x, y, angle, length, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTelegraphs() {
  ctx.save();
  ctx.globalAlpha = 0.6 + Math.sin(performance.now() / 60) * 0.3;
  for (const e of enemies) {
    const opening = e.type === "shielder" && e.shieldClock >= 1.63 && e.shieldClock < 2.25;
    if (opening || (e.type === "bomber" && e.warning > 0)) {
      ctx.strokeStyle = ctx.fillStyle = opening ? "#fde047" : "#c084fc";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 14 + Math.sin(performance.now() / 80) * 4, 0, Math.PI * 2); ctx.stroke();
      if (opening) { ctx.font = "bold 11px Arial"; ctx.textAlign = "center"; ctx.fillText("OPENING", e.x, e.y - e.r - 22); }
    } else if (e.type === "orb" && e.warning > 0) {
      ctx.strokeStyle = "#f0abfc"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 8 + e.warning * 30, 0, Math.PI * 2); ctx.stroke();
    } else if (e.warning > 0) {
      const angle = Math.atan2(e.lockedY - e.y - (e.type === "charger" ? 0 : 8), e.lockedX - e.x);
      if (e.type === "charger") aimLine(e.x, e.y, angle, 300, "#fb923c", 5);
      else for (const o of e.type === "spreader" ? [-0.48, 0, 0.48] : [0]) {
        aimLine(e.x, e.y + (e.type === "shielder" ? 0 : 8), angle + o, e.type === "sniper" || e.type === "weaver" ? 900 : 110, e.color, 2);
      }
    }
  }
  for (const e of enemies) if (e.elite) {
    ctx.strokeStyle = ctx.fillStyle = "#fde047"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.font = "bold 10px Arial"; ctx.textAlign = "center"; ctx.fillText("ELITE", e.x, e.y + e.r + 18);
  }
  if (boss) {
    for (const h of boss.q) {
      if (h.r) {
        ctx.strokeStyle = ctx.fillStyle = boss.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
        ctx.save(); ctx.globalAlpha = 0.25;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r * Math.max(0, 1 - h.at / h.total), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (h.at <= 0.8) aimLine(h.x, h.y, h.angle, h.len, boss.color, 2);
    }
    if (boss.state === "warn") {
      ctx.save(); ctx.globalAlpha = boss.feint ? 0.12 : 0.3;
      ctx.strokeStyle = boss.color; ctx.lineCap = "round";
      ctx.lineWidth = 2 * (68 + CONFIG.playerHitbox);
      ctx.beginPath(); ctx.moveTo(boss.x, boss.y); ctx.lineTo(boss.tx, boss.ty); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = boss.color; ctx.font = "bold 14px Arial"; ctx.textAlign = "center";
    ctx.fillText("THE " + boss.name + " · FASE " + boss.phase, canvas.width / 2, 130);
  }
  ctx.restore();
}

function drawBoss() {
  if (!boss) return;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  const bossSprite = ENEMY_SPRITES.charger;
  const hasBossSprite = bossSprite && bossSprite.complete && bossSprite.naturalWidth > 0 && !bossSprite.failed;
  ctx.shadowColor = boss.color; ctx.shadowBlur = 24;
  if (hasBossSprite) {
    const aspect = bossSprite.naturalWidth / bossSprite.naturalHeight;
    const h = 164;
    if (boss.flashTimer > 0) ctx.filter = "brightness(2.1)";
    ctx.drawImage(bossSprite, -h * aspect / 2, -h / 2, h * aspect, h);
    ctx.filter = "none";
  } else {
    ctx.fillStyle = boss.flashTimer > 0 ? "#ffffff" : "#a78bfa";
    ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = boss.color; ctx.lineWidth = 3 + boss.phase * 3;
  ctx.beginPath(); ctx.arc(0, 0, 78 + Math.sin(boss.t * 4) * 4, 0, Math.PI * 2); ctx.stroke();
  if (!hasBossSprite) {
    ctx.fillStyle = "#24143f";
    ctx.beginPath(); ctx.arc(-23, -12, 11, 0, Math.PI * 2); ctx.arc(23, -12, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(-8, 18, 16, 7);
  }
  ctx.restore();
}

function drawPowerups() {
  const colors = { heal: "#fb7185", bomb: "#5eead4", rapid: "#fbbf24", spread: "#c084fc", score: "#60a5fa" };
  const letters = { heal: "+", bomb: "B", rapid: "R", spread: "S", score: "$" };
  for (const item of powerups) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.fillStyle = colors[item.type];
    ctx.shadowColor = colors[item.type]; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, item.r + Math.sin(item.phase) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#1b1030"; ctx.font = "bold 17px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(letters[item.type], 0, 1);
    ctx.restore();
  }
}

function drawFeedback() {
  for (const ring of explosions) {
    ctx.save(); ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
    ctx.strokeStyle = ring.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  for (const item of floatingTexts) {
    ctx.save(); ctx.globalAlpha = Math.max(0, item.life / item.maxLife);
    ctx.fillStyle = item.color; ctx.font = "bold 16px Arial"; ctx.textAlign = "center";
    ctx.shadowColor = "#160a24"; ctx.shadowBlur = 5; ctx.fillText(item.text, item.x, item.y); ctx.restore();
  }
}

function drawBullets() {
  for (const bullet of bullets) {
    ctx.fillStyle = bullet.color;
    ctx.shadowColor = bullet.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    if (bullet.style === "noctia") {
      ctx.moveTo(bullet.x, bullet.y - bullet.r * 1.5);
      ctx.lineTo(bullet.x + bullet.r, bullet.y);
      ctx.lineTo(bullet.x, bullet.y + bullet.r * 1.5);
      ctx.lineTo(bullet.x - bullet.r, bullet.y);
      ctx.closePath();
    } else if (bullet.style === "solenne") {
      ctx.ellipse(bullet.x, bullet.y, bullet.r * 1.8, bullet.r * 0.65, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  for (const bullet of enemyBullets) {
    const color = bullet.color || "#ff5da2";
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = bullet.shape === "lance" ? 18 : 12;
    ctx.beginPath();
    if (bullet.shape === "lance") {
      ctx.ellipse(bullet.x, bullet.y, bullet.r * 1.9, bullet.r * 0.72,
        Math.atan2(bullet.vy, bullet.vx), 0, Math.PI * 2);
    } else {
      ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    }
    ctx.fill();
    if (bullet.shape === "bomb") {
      ctx.fillStyle = "#24143f";
      ctx.beginPath(); ctx.arc(bullet.x, bullet.y, bullet.r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bullet.x + 2, bullet.y - bullet.r + 1);
      ctx.lineTo(bullet.x + 6, bullet.y - bullet.r - 4);
      ctx.stroke();
      ctx.fillStyle = "#fff0a6";
      ctx.beginPath(); ctx.arc(bullet.x + 7, bullet.y - bullet.r - 5, 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function draw(now) {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#17102e");
  gradient.addColorStop(1, "#3b205f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  if (shakeTimer > 0) {
    const amp = 2 * shake * shakeTimer / shakeDur;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }
  drawParallax(IMAGES.sky, CONFIG.parallax.sky, 0, canvas.height, 1, CONFIG.parallaxDepth.sky);
  drawParallax(IMAGES.castle, CONFIG.parallax.castle, -58, canvas.height + 58, 0.92, CONFIG.parallaxDepth.castle);

  const depthHaze = ctx.createLinearGradient(0, canvas.height * 0.38, 0, canvas.height);
  depthHaze.addColorStop(0, "rgba(91, 65, 130, 0)");
  depthHaze.addColorStop(1, "rgba(91, 65, 130, 0.13)");
  ctx.fillStyle = depthHaze;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawParallax(IMAGES.graveyard, CONFIG.parallax.graveyard, 12, canvas.height, 1, CONFIG.parallaxDepth.graveyard);

  for (const enemy of enemies) drawEnemy(enemy);
  drawBoss();
  drawPowerups();
  drawPlayer(now);
  drawParallax(IMAGES.foreground, CONFIG.parallax.foreground, 0, canvas.height, 0.98, CONFIG.parallaxDepth.foreground);
  drawTelegraphs();
  drawBullets();
  drawParticles();
  drawFeedback();
  if (bombFlash > 0) {
    ctx.fillStyle = "rgba(94,234,212," + Math.min(0.45, bombFlash) + ")";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.restore();

  if (tutorialTimer > 0 && !gameOver) {
    ctx.save(); ctx.globalAlpha = Math.min(1, tutorialTimer / 1.2);
    ctx.fillStyle = "rgba(17,8,31,.55)"; ctx.fillRect(canvas.width * 0.22, canvas.height - 54, canvas.width * 0.56, 34);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 16px Arial"; ctx.textAlign = "center";
    ctx.fillText("KIRI / KANAN · ✦ TEMBAK · 💣 BOM", canvas.width / 2, canvas.height - 32);
    ctx.restore();
  }
  if (rankFlash > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, rankFlash * 1.5);
    ctx.fillStyle = "#f9a8d4"; ctx.font = "bold 52px Georgia"; ctx.textAlign = "center";
    ctx.shadowColor = "#ff5da2"; ctx.shadowBlur = 22; ctx.fillText("RANK " + rank() + "!", canvas.width / 2, canvas.height * 0.36);
    ctx.restore();
  }
  if (combo > 1) {
    ctx.save(); ctx.fillStyle = "#ff8bc5"; ctx.textAlign = "right";
    ctx.font = "bold " + Math.min(34, 20 + combo) + "px Arial"; ctx.shadowColor = "#ff5da2"; ctx.shadowBlur = 14;
    ctx.fillText("COMBO ×" + combo, canvas.width - 28, canvas.height * 0.18); ctx.restore();
  }
}
