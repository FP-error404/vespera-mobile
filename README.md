# Vespera — Modular Mobile Edition (based on V5)

Project HTML5 yang sudah dipisah menjadi file HTML, CSS, dan JavaScript berdasarkan fitur.

## Struktur folder

```text
vespera-mobile/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── 01-config-assets.js
│   ├── 02-state-audio.js
│   ├── 03-controls.js
│   ├── 04-combat.js
│   ├── 05-enemies-boss.js
│   ├── 06-update-collisions.js
│   ├── 07-rendering.js
│   └── 08-main-hud.js
└── asset/
    ├── latar_1.jpg
    ├── latar_2.png
    ├── latar_3.png
    ├── latar_4.png
    └── vespera.png
```

## Isi setiap file JavaScript

- `01-config-assets.js`: konfigurasi, data karakter, dan pemuatan gambar.
- `02-state-audio.js`: state permainan, audio, reset, dan rank.
- `03-controls.js`: keyboard, touch, drag, dan tombol virtual.
- `04-combat.js`: menembak, bom, power-up, ledakan, dan partikel.
- `05-enemies-boss.js`: spawn musuh, pola serangan, dan boss.
- `06-update-collisions.js`: update posisi, tabrakan, damage, dan timer efek.
- `07-rendering.js`: parallax, sprite, musuh, peluru, dan efek visual.
- `08-main-hud.js`: HUD dan game loop.

Script sengaja dimuat sebagai JavaScript biasa dan memakai urutan bernomor. Tidak perlu npm, bundler, framework, atau proses build.

## Update GitHub Pages

Upload/ganti seluruh struktur folder ini di root repository. Pastikan `index.html` berada langsung di root dan folder `css`, `js`, serta `asset` tidak diubah namanya. Jangan hanya mengunggah `index.html`, karena file itu sekarang memanggil resource eksternal.

Setelah upload, lakukan commit/push ke branch yang dipakai GitHub Pages.

## Catatan

Folder `asset/` disertakan agar paket bisa langsung dijalankan. Gambar di folder tersebut disalin tanpa perubahan dari paket game sebelumnya. Gameplay berasal dari Vespera Mobile V5; refactor ini memisahkan kode, bukan mendesain ulang mekanik permainan.
