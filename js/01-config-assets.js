"use strict";

/* ============================================================
   1. PENGATURAN
   Ubah angka di blok CONFIG ini buat utak-atik rasa game-nya.
   ============================================================ */
const MAX_HP = 100;
const CANVAS_DRAG_THRESHOLD = 18;
const CONFIG = {
  playerSpeed: 330,
  playerSize: 155,
  playerHitbox: 4.5,
  frameMs: 90,
  scrollSpeed: 110,

  // Semakin dekat layer, semakin cepat ia bergerak.
  parallax: {
    sky: 0.035,
    castle: 0.18,
    graveyard: 0.48,
    foreground: 1.12
  },
  // Pergeseran kecil mengikuti tinggi karakter untuk menambah kesan kedalaman.
  parallaxDepth: {
    sky: 2,
    castle: 7,
    graveyard: 16,
    foreground: 28
  },

  enemySpawnMs: 2200,
  enemySpeed: 78,
  enemyBulletSpeed: 112,
  maxEnemyBullets: 22,
  maxActiveEnemies: 6,
  magnetRadius: 5000,
  collectDist: 35,
  startHp: MAX_HP,
  startBombs: 3
};

const CHARACTERS = {
  vespera: {
    angles: [-0.16, 0, 0.16],
    fireRate: 150,
    bulletSpeed: 620,
    damage: 1,
    color: "#5eead4"
  },
  noctia: {
    angles: [-0.30, -0.15, 0, 0.15, 0.30],
    fireRate: 215,
    bulletSpeed: 560,
    damage: 1,
    color: "#c084fc"
  },
  solenne: {
    angles: [-0.035, 0.035],
    fireRate: 95,
    bulletSpeed: 760,
    damage: 1,
    color: "#fbbf24"
  }
};

/* ============================================================
   2. GAMBAR
   File gambar ada di folder asset, sejajar sama index.html.
   ============================================================ */
function loadImage(src) {
  const img = new Image();
  img.failed = false;
  img.onerror = () => {
    img.failed = true;
    console.error("Gagal memuat gambar:", src);
  };
  img.src = (window.ASSET_DATA || {})[src] || src;
  return img;
}

const IMAGES = {
  sky: loadImage("asset/latar_1.jpg"),
  castle: loadImage("asset/latar_2.png"),
  graveyard: loadImage("asset/latar_3.png"),
  foreground: loadImage("asset/latar_4.png"),
  vespera: loadImage("asset/vespera.png")
};

// Delapan sprite musuh hasil potongan dari ilustrasi asli Vespera.
// Setiap tipe memakai PNG transparan agar bisa dirender terpisah di canvas.
const ENEMY_SPRITES = {
  drifter: loadImage("asset/enemies/drifter.png"),
  spreader: loadImage("asset/enemies/spreader.png"),
  orb: loadImage("asset/enemies/orb.png"),
  sniper: loadImage("asset/enemies/sniper.png"),
  shielder: loadImage("asset/enemies/shielder.png"),
  charger: loadImage("asset/enemies/charger.png"),
  weaver: loadImage("asset/enemies/weaver.png"),
  bomber: loadImage("asset/enemies/bomber.png")
};
