# Vespera — Pemakaman Bulan Ungu

Game ini adalah game web HTML5 statis. Tidak membutuhkan Node.js, framework, atau proses build.

## Menjalankan secara lokal

Buka `index.html` di browser. Pastikan folder `asset/` tetap berada sejajar dengan `index.html`.

## Publish melalui GitHub Pages

1. Buat repository GitHub baru. Untuk GitHub Free, gunakan repository Public agar GitHub Pages tersedia.
2. Upload `index.html` dan seluruh folder `asset/` ke root repository.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/(root)`, lalu klik **Save**.
6. Buka alamat Pages yang ditampilkan GitHub setelah deployment selesai.

## Kontrol

- HP: tombol KIRI/KANAN di sebelah kiri untuk bergerak; TEMBAK dan BOM di sebelah kanan.
- Sentuh area permainan juga bisa digunakan untuk mengarahkan posisi karakter.
- Keyboard: A/D atau panah kiri/kanan untuk bergerak, Z/X untuk menembak ke kiri/kanan, Space untuk menembak ke arah hadap, C untuk bom.

Game menggunakan layout layar penuh saat perangkat berada dalam orientasi landscape. Putar HP ke horizontal untuk bermain.
