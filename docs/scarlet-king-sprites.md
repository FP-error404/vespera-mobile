# SCP-001 The Scarlet King: kebutuhan aset sprite

Status: aset BELUM ada. Game memakai gambar Canvas prosedural (`js/14-scarlet-king.js`).

- File: `asset/bosses/boss_scarlet_sheet.png`, PNG transparan, frame 320x320, jangkar tengah
- Menghadap kiri, satu baris per animasi, 12 kolom (3840x3520)

| Baris | Nama | Frame | ms/frame | Loop |
|---|---|---|---|---|
| 0 | idle | 8 | 120 | ya |
| 1 | intro | 10 | 110 | tidak |
| 2 | charge | 10 | 90 | tidak |
| 3 | attack | 12 | 80 | tidak |
| 4 | hurt | 3 | 50 | tidak |
| 5 | phase | 10 | 140 | tidak |
| 6 | death | 12 | 120 | tidak |
| 7 | tentacle | 10 | 90 | ya |
| 8 | roar | 10 | 100 | tidak |
| 9 | stagger | 6 | 120 | ya |
| 10 | ultimate | 12 | 120 | tidak |

PNG saja belum cukup: perlu `define()`, `READY`, dan penggambar sprite di modul boss.

## Kredit
Konsep The Scarlet King dari SCP Wiki (https://scp-wiki.wikidot.com), lisensi CC BY-SA 3.0.
