"use strict";

/* ============================================================
   4. INPUT KEYBOARD, SENTUH, DAN TOMBOL
   ============================================================ */
const keys = {};
let touchFire = false;
let pointerTarget = null;
let pointerGesture = null;
let laneTargetX = null;
let pendingMoveTap = null;

window.addEventListener("keydown", (event) => {
  keys[event.code] = true;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === "KeyC" && !event.repeat) useBomb();
  if (event.code === "Escape" && !event.repeat) togglePause();
});

window.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

canvas.addEventListener("pointerdown", (event) => {
  // Sentuhan biasa tidak lagi memindahkan karakter. Drag baru aktif
  // setelah jari benar-benar bergeser melewati ambang gerak.
  pointerGesture = {
    id: event.pointerId,
    start: canvasPoint(event),
    startClientX: event.clientX,
    startClientY: event.clientY,
    dragging: false
  };
  pointerTarget = null;
  if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (!pointerGesture || pointerGesture.id !== event.pointerId) return;
  const point = canvasPoint(event);
  const dx = event.clientX - pointerGesture.startClientX;
  const dy = event.clientY - pointerGesture.startClientY;
  if (!pointerGesture.dragging && Math.hypot(dx, dy) >= CANVAS_DRAG_THRESHOLD) {
    pointerGesture.dragging = true;
    laneTargetX = null;
    cancelPendingMoveTap();
  }
  if (pointerGesture.dragging) pointerTarget = point;
});
function endCanvasGesture(event) {
  if (!pointerGesture || (event && pointerGesture.id !== event.pointerId)) return;
  pointerGesture = null;
  pointerTarget = null;
}
canvas.addEventListener("pointerup", endCanvasGesture);
canvas.addEventListener("pointercancel", endCanvasGesture);

function cancelPendingMoveTap() {
  if (pendingMoveTap && pendingMoveTap.button) {
    pendingMoveTap.button.classList.remove("armed");
  }
  pendingMoveTap = null;
}

function moveTwoLanes(direction) {
  const lanes = [0.18, 0.5, 0.82];
  const referenceX = laneTargetX ?? player.x;
  let nearest = 0;
  for (let i = 1; i < lanes.length; i++) {
    if (Math.abs(referenceX - lanes[i] * canvas.width) <
        Math.abs(referenceX - lanes[nearest] * canvas.width)) nearest = i;
  }
  const next = Math.max(0, Math.min(lanes.length - 1, nearest + direction * 2));
  laneTargetX = lanes[next] * canvas.width;
  player.facing = direction;
}

function bindTapMoveButton(id, direction) {
  const button = document.getElementById(id);
  button.addEventListener("click", (event) => {
    event.preventDefault();
    const now = performance.now();
    if (pendingMoveTap && pendingMoveTap.direction === direction &&
        now - pendingMoveTap.time <= MOVE_DOUBLE_TAP_MS) {
      cancelPendingMoveTap();
      moveTwoLanes(direction);
      return;
    }
    cancelPendingMoveTap();
    pendingMoveTap = { direction, time: now, button };
    button.classList.add("armed");
  });
}

function bindHoldButton(id, setValue) {
  const button = document.getElementById(id);
  const on = (event) => { event.preventDefault(); setValue(true); };
  const off = (event) => { event.preventDefault(); setValue(false); };
  button.addEventListener("pointerdown", on);
  button.addEventListener("pointerup", off);
  button.addEventListener("pointerleave", off);
  button.addEventListener("pointercancel", off);
}

bindTapMoveButton("btnMoveLeft", -1);
bindTapMoveButton("btnMoveRight", 1);
bindHoldButton("btnFire", (value) => { touchFire = value; });
document.getElementById("btnBomb").addEventListener("click", () => useBomb());
document.getElementById("restart").addEventListener("click", resetGame);
document.getElementById("pauseButton").addEventListener("click", togglePause);
document.getElementById("resumeButton").addEventListener("click", togglePause);
document.getElementById("audioToggle").addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  const button = document.getElementById("audioToggle");
  button.textContent = audioEnabled ? "♫" : "♪̸";
  button.setAttribute("aria-label", audioEnabled ? "Matikan audio" : "Nyalakan audio");
  if (audioEnabled) ensureAudio(); else stopBgm();
});

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  document.getElementById("pauseOverlay").classList.toggle("show", paused);
  document.getElementById("pauseButton").textContent = paused ? "▶" : "Ⅱ";
  if (paused) stopBgm();
  else if (audioEnabled && audioCtx) startBgm();
}

document.querySelectorAll(".character").forEach((button) => {
  button.addEventListener("click", () => {
    currentCharacter = button.dataset.character;
    document.querySelectorAll(".character").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
  });
});
