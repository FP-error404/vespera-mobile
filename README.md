# Vespera — Modular Mobile Edition

Project HTML5 landscape yang dipisahkan menjadi HTML, CSS, dan JavaScript berdasarkan fitur. Tidak membutuhkan npm, bundler, framework, atau proses build; cocok untuk GitHub Pages.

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

## Pembagian kode

- `01-config-assets.js`: konfigurasi, data karakter, dan pemuatan gambar.
- `02-state-audio.js`: state permainan, audio, reset, dan rank.
- `03-controls.js`: keyboard, touch, drag, dan tombol virtual.
- `04-combat.js`: menembak, bom, power-up, ledakan, dan partikel.
- `05-enemies-boss.js`: spawn musuh, formasi wave, pola serangan, dan boss.
- `06-update-collisions.js`: AI gerakan, fisika, tabrakan, damage, dan timer efek.
- `07-rendering.js`: parallax, karakter, tipe musuh, peluru, dan efek visual.
- `08-main-hud.js`: HUD dan game loop.

## Gameplay update

- Musuh tetap masuk dari sisi kanan.
- Tujuh tipe musuh memiliki peran/gerakan berbeda: drifter, spreader, sniper, shielder, orb, charger, dan weaver.
- Charger mengunci posisi player, memberi tanda bahaya, lalu melakukan dash.
- Sniper memberi tanda lock-on sebelum menembak.
- Shielder mengurangi damage saat perisai tertutup dan menjadi rentan saat perisai terbuka.
- Formasi wave berubah-ubah: Vanguard, Staircase, Armored Escort, dan Cross Fire.
- Wave yang dibersihkan tanpa ada musuh lolos memberi bonus skor dan bom.
- Combo 5 kill memberi Rapid Surge; combo 10 kill memberi bonus bom dan skor.

## Update GitHub Pages

Salin seluruh isi paket ke root repository, pertahankan nama dan posisi folder `css`, `js`, dan `asset`. Jangan hanya mengganti `index.html`; file HTML memanggil JavaScript dan CSS eksternal.

## Catatan

Asset gambar dipertahankan dari project yang dikirim. File JavaScript dimuat berurutan sebagai script biasa agar bisa dijalankan langsung oleh browser.
