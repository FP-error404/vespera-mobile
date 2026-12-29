"use strict";

/* ============================================================
   5. MENEMBAK DAN BOMB
   ============================================================ */
function shoot(direction) {
  const character = CHARACTERS[currentCharacter];
  player.facing = direction;
  const angles = character.angles.slice();
  if (effectTimers.spread > 0) angles.push(-0.42, 0.42);

  for (const angle of angles) {
    const finalAngle = direction === 1 ? angle : Math.PI - angle;
    bullets.push({
      x: player.x + direction * 34,
      y: player.y - 4,
      vx: Math.cos(finalAngle) * character.bulletSpeed,
      vy: Math.sin(finalAngle) * character.bulletSpeed,
      r: currentCharacter === "noctia" ? 5.5 : 5,
      damage: character.damage,
      color: character.color,
      style: currentCharacter
    });
  }
  sfx(currentCharacter === "solenne" ? 1040 : currentCharacter === "noctia" ? 720 : 880, 0.045, "square", 0.025);
}

function useBomb() {
  if (gameOver || paused || bombs <= 0) return;
  bombs--;
  bombFlash = 0.35;
  impact(25, 5, 240);
  if (enemyBullets.length) {
    const bonus = enemyBullets.length * 20;
    score += bonus;
    addFloatingText(player.x, player.y - 60, "PELURU DIBERSIHKAN +" + bonus, "#5eead4");
  }
  enemyBullets = [];
  explosions.push({ x: player.x, y: player.y, r: 12, maxR: Math.max(canvas.width, canvas.height) * 0.85, life: 0.34, maxLife: 0.34, color: "#5eead4" });
  for (const enemy of enemies) {
    enemy.hp -= 5;
    enemy.flashTimer = 0.12;
    addFloatingText(enemy.x, enemy.y - enemy.r, "-5", "#5eead4");
  }
  if (boss) {
    boss.q = [], boss.hz = [];
    boss.hp -= 18;
    boss.flashTimer = 0.16;
    addFloatingText(boss.x, boss.y - 75, "-18", "#5eead4");
  }
  makeParticles(player.x, player.y, "#5eead4", 42, 360);
  sfx(80, 0.5, "sawtooth", 0.16);
  updateHud();
}

// Satu pintu untuk hitstop (ms) dan screen shake; tidak ditumpuk, ambil yang terkuat.
function impact(stopMs, power, ms) {
  hitStop = Math.max(hitStop, stopMs / 1000);
  if (shakeTimer > 0 && power < shake * shakeTimer / shakeDur) return;
  shake = power;
  shakeTimer = shakeDur = ms / 1000;
}

function addFloatingText(x, y, text, color = "#ffffff") {
  if (floatingTexts.length >= 30) floatingTexts.shift();
  floatingTexts.push({ x, y, text, color, life: 0.75, maxLife: 0.75, vy: -38 });
}

function makeExplosion(x, y, color = "#c4b5fd", scale = 1) {
  explosions.push({ x, y, r: 4, maxR: 48 * scale, life: 0.38, maxLife: 0.38, color });
  makeParticles(x, y, color, Math.round(24 * scale), 250 * scale);
}



function makeParticles(x, y, color, count, speed) {
  count = Math.min(count, 180 - particles.length);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = (0.25 + Math.random() * 0.75) * speed;
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.45 + Math.random() * 0.45,
      color: color,
      r: 2 + Math.random() * 3
    });
  }
}
