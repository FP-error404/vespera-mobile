"use strict";
/* Efek sinematik ASTRA NOVA dan BOM. Hanya visual, damage tidak berubah. */
const TAU = Math.PI * 2;
let nova = null, blast = null, fxBombs = bombs, fxElapsed = 0;

function glowOrb(x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, TAU); ctx.fill();
}
function fxRing(x, y, r, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, TAU); ctx.stroke();
}
function starPath(x, y, outer, inner, points, rot) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + i * Math.PI / points, r = i % 2 ? inner : outer;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
function radialLines(x, y, count, from, length, colors, width, spin) {
  for (let i = 0; i < count; i++) {
    const a = spin + i * TAU / count + Math.sin(i * 7) * 0.2, r = from * (0.7 + 0.3 * Math.abs(Math.sin(i * 13)));
    ctx.strokeStyle = colors[i % colors.length]; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * (r + length), y + Math.sin(a) * (r + length)); ctx.stroke();
  }
}

function drawCharge(k) {
  const { x, y } = player, R = 45 + 70 * k;
  const dark = ctx.createRadialGradient(x, y, 40, x, y, 700);
  dark.addColorStop(0, "rgba(12,0,35,0)"); dark.addColorStop(1, "rgba(12,0,35," + 0.8 * k + ")");
  ctx.fillStyle = dark; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "lighter";
  radialLines(x, y, 28, 260 * (1 - (k * 2) % 1) + 30, 55, ["#c084fc", "#5eead4", "#fde68a"], 3, k);
  fxRing(x, y, R, "#e9d5ff", 4); fxRing(x, y, R * 0.8, "#5eead4", 2);
  for (const [r, dir] of [[R, 2.5], [R * 0.8, -3.5]]) {
    starPath(x, y, r, r * 0.55, 6, animClock * dir);
    ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2; ctx.stroke();
  }
  glowOrb(x, y, 25 + 55 * k, "rgba(255,255,255,.95)", "rgba(168,85,247,0)");
}

function drawNova(t) {
  const { x, y, targets } = nova, ease = 1 - Math.pow(1 - t, 3), fade = 1 - t;
  ctx.fillStyle = "rgba(15,0,40," + 0.55 * fade + ")"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(192,132,252," + 0.22 * fade + ")";
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14 + t * 1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 1100, a, a + 0.13); ctx.fill();
  }
  targets.forEach((p, i) => {
    const q = (t - i * 0.05) / 0.6;
    if (q < 0 || q > 1) return;
    const w = 55 * (1 - q) + 4;
    ctx.fillStyle = "rgba(94,234,212," + 0.5 * (1 - q) + ")"; ctx.fillRect(p.x - w / 2, 0, w, p.y);
    ctx.fillStyle = "rgba(255,255,255," + (1 - q) + ")"; ctx.fillRect(p.x - w / 8, 0, w / 4, p.y);
    glowOrb(p.x, p.y, 40 + 90 * q, "rgba(255,255,255," + (1 - q) + ")", "rgba(168,85,247,0)");
  });
  fxRing(x, y, ease * 1100, "rgba(192,132,252," + fade + ")", 40 * fade + 2);
  fxRing(x, y, ease * 800, "rgba(94,234,212," + fade + ")", 18 * fade + 1);
  fxRing(x, y, ease * 520, "rgba(253,230,138," + fade + ")", 8 * fade + 1);
  glowOrb(x, y, 260 * fade + 20, "rgba(255,255,255," + fade + ")", "rgba(168,85,247,0)");
  ctx.fillStyle = "rgba(255,244,200," + fade + ")";
  for (let i = 0; i < 36; i++) {
    const a = i * 2.399, d = ease * (120 + (i * 97) % 560);
    starPath(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + (i % 4) * 3 * fade, 1.5, 4, t * 6 + i); ctx.fill();
  }
  if (t < 0.12) { ctx.fillStyle = "rgba(255,255,255," + 0.7 * (1 - t / 0.12) + ")"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = Math.min(1, fade * 2.5);
  ctx.textAlign = "center"; ctx.font = "italic bold " + (58 + 40 * Math.max(0, 1 - t * 7)) + "px Georgia";
  ctx.lineWidth = 8; ctx.strokeStyle = "#3b0764"; ctx.strokeText("ASTRA NOVA", canvas.width / 2, canvas.height * 0.4);
  ctx.fillStyle = "#fdf4ff"; ctx.fillText("ASTRA NOVA", canvas.width / 2, canvas.height * 0.4);
  ctx.fillStyle = "#5eead4"; ctx.fillRect(canvas.width / 2 - 200 * ease, canvas.height * 0.4 + 16, 400 * ease, 3);
}

function drawBlast(t) {
  const { x, y } = blast, ease = 1 - Math.pow(1 - t, 3), fade = 1 - t;
  ctx.globalCompositeOperation = "lighter";
  const r = Math.max(2, ease * 1000), dome = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
  dome.addColorStop(0, "rgba(94,234,212,0)"); dome.addColorStop(0.85, "rgba(94,234,212," + 0.55 * fade + ")");
  dome.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = dome; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  fxRing(x, y, ease * 900, "rgba(255,255,255," + fade + ")", 14 * fade + 1);
  fxRing(x, y, ease * 600, "rgba(255,160,40," + fade + ")", 26 * fade + 1);
  radialLines(x, y, 30, ease * 420, 90 * fade, ["#fff3b0", "#ff9f1c", "#5eead4"], 5 * fade + 0.5, 0.1);
  glowOrb(x, y, 60 + 180 * ease, "rgba(255,250,220," + fade + ")", "rgba(255,90,0,0)");
  if (t < 0.15) { ctx.fillStyle = "rgba(255,230,190," + 0.55 * (1 - t / 0.15) + ")"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
}

const novaRelease = releaseUltimate;
releaseUltimate = function () {
  const targets = enemies.concat(boss ? [boss] : []).map((e) => ({ x: e.x, y: e.y }));
  novaRelease();
  nova = { x: player.x, y: player.y, targets, at: animClock };
};
const fxUpdate = update;
update = function (dt) {
  fxUpdate(dt);
  if (elapsed < fxElapsed) { nova = blast = null; }
  else if (bombs < fxBombs) {
    blast = { x: player.x, y: player.y, at: animClock };
    impact(40, 9, 420); sfx(45, 0.8, "sawtooth", 0.14);
    for (let i = 0; i < 10; i++) {
      const e = enemies[i];
      later.push({ at: animClock + 0.08 + i * 0.05, color: "#ef4444",
        x: e ? e.x : 80 + Math.random() * (canvas.width - 160), y: e ? e.y : 130 + Math.random() * (canvas.height - 260) });
    }
  }
  fxBombs = bombs; fxElapsed = elapsed;
};
const fxDraw = draw;
draw = function (now) {
  fxDraw(now);
  if (nova && animClock - nova.at >= 1.3) nova = null;
  if (blast && animClock - blast.at >= 0.9) blast = null;
  for (const [on, paint] of [[arsenal.charge > 0, () => drawCharge(1 - arsenal.charge / 0.6)],
    [blast, () => drawBlast((animClock - blast.at) / 0.9)], [nova, () => drawNova((animClock - nova.at) / 1.3)]]) {
    if (!on) continue;
    ctx.save(); paint(); ctx.restore();
  }
};
