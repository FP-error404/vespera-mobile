"use strict";

/* ============================================================
   10. HUD DAN GAME LOOP
   ============================================================ */
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60).toString().padStart(2, "0");
  return minutes + ":" + rest;
}

let hudKey = "";
function updateHud() {
  document.getElementById("btnBomb").classList.toggle("hint",
    !gameOver && bombs > 0 && (enemyBullets.length >= 9 || (playerHp <= 25 && enemyBullets.length > 2)));
  const key = [playerHp, bombs, score, Math.floor(elapsed), activeWaveLabel, combo,
    effectTimers.rapid > 0, effectTimers.spread > 0, highScore].join("|");
  if (key === hudKey) return;
  hudKey = key;
  const healthPercent = Math.max(0, Math.min(100, playerHp / MAX_HP * 100));
  const healthFill = document.getElementById("playerHealthFill");
  const healthBar = healthFill.parentElement;
  healthFill.style.width = healthPercent + "%";
  healthBar.setAttribute("aria-valuenow", String(playerHp));
  document.getElementById("lifeCount").textContent = playerHp + " / " + MAX_HP;
  document.getElementById("bombs").textContent = "●".repeat(Math.max(0, bombs));
  document.getElementById("score").textContent = score.toLocaleString("id-ID");
  document.getElementById("rank").textContent = "RANK " + rank() + " · " + formatTime(elapsed);
  document.getElementById("wave").textContent = activeWaveLabel;
  const activeEffects = [effectTimers.rapid > 0 ? "RAPID" : "", effectTimers.spread > 0 ? "SPREAD" : ""].filter(Boolean).join(" · ");
  document.getElementById("combo").textContent = (combo > 1 ? "COMBO " + combo : "") + (activeEffects ? "  " + activeEffects : "");
  document.getElementById("bestScore").textContent = highScore.toLocaleString("id-ID");
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  if (!paused) update(dt);
  // Jaring pengaman: HP 0 selalu memunculkan Game Over, dari sumber damage apa pun.
  if (playerHp <= 0 && !document.body.classList.contains("is-over")) { gameOver = true; finishGame(); }
  draw(now);
  requestAnimationFrame(loop);
}

