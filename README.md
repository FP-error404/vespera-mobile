# Vespera — Enemy Sprite Integration (V7)

Patch ini memasukkan 8 ilustrasi musuh buatan pengguna ke renderer Canvas Vespera.

## Isi patch
- `asset/enemies/`: 8 PNG transparan individual hasil pemisahan dari gambar sprite yang diberikan.
- `js/01-config-assets.js`: memuat 8 sprite musuh.
- `js/05-enemies-boss.js`: menambahkan tipe musuh `bomber` untuk sprite penyihir dan proyektil bom lambat.
- `js/07-rendering.js`: menggambar sprite asli pada musuh dan boss, dengan fallback prosedural jika gambar gagal dimuat.
- File V6 gameplay dan balance patch terakhir ikut disertakan pada file yang memang perlu diperbarui agar kompatibel dengan basis project yang diunggah.

## Pemetaan sprite
| File | Tipe di game | Desain |
|---|---|---|
| `drifter.png` | drifter | Hantu berjubah |
| `spreader.png` | spreader | Monster kecil bersayap |
| `orb.png` | orb | Mata berduri |
| `sniper.png` | sniper | Demon bersayap |
| `shielder.png` | shielder | Ksatria berperisai |
| `charger.png` | charger | Kepala naga |
| `weaver.png` | weaver | Bola mata bersayap |
| `bomber.png` | bomber | Penyihir pembawa bom |

## Cara memasang
1. Ekstrak ZIP ini.
2. Salin semua folder/file di dalamnya ke root repository `vespera-mobile`.
3. Izinkan file dengan path yang sama ditimpa.
4. Pastikan folder `asset/enemies/` ikut ter-upload. Jangan menghapus `asset/` lama.
5. Commit dan push ke branch `main`.

Tidak perlu build atau install package tambahan; game tetap memakai Canvas dan JavaScript biasa di GitHub Pages.

## Catatan aset
Gambar sumber berisi satu pose untuk tiap musuh, bukan animasi sprite sheet multi-frame. File PNG sudah dipisahkan dan background abu-abu dihapus. Di game, sprite diberi gerakan melayang/tilt ringan. Animasi berjalan/serangan frame-by-frame membutuhkan beberapa pose tambahan per musuh.

## Bos elemen
Volt Wyrm, Leviathan, Rootwarden muncul sebagai bos ke-5, 6, 7. Tes cepat: `index.html?boss=4` (5, 6). Sprite: `python3 tools/draw-elemental-bosses.py`. Animasi didefinisikan di `js/13-elemental-bosses.js`.
