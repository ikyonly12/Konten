# The $1,000,000 Vending Machine — benchmark cerpung (naskah BARU)

Aturan user 2026-12-21: tiap uji naskah baru. Durasi 48 dtk (bahan 60 dtk
terlalu panjang — audit pembaca algoritma), hook angka paradoks <1,5 dtk
tanpa sapaan, payoff harga $1.000 terlihat skala+reaksi, akhir pancingan
komen + loop echo (koin penny -> insert $0.01 hook).

## Logline
Mesin vending kantor salah harga: semua $0.01. Karyawan mengurasnya,
kontrak vendor membuat perusahaan membayar harga penuh tiap penjualan,
antrean meledak, CEO turun: kerugian $1.000.000. Solusi CEO: semua harga
naik jadi $1.000 sampai lunas. Satu orang terakhir masih punya satu penny.

## Naskah (99 kata, 17 baris)
1. MAYA: "One penny bought everything in this machine." [hook: insert $0.01 + snack jatuh]
2. BEN: "Even the forty-dollar headphones?"
3. MAYA: "Even the headphones. Watch."
4. BEN: "Why is everyone lining up?"
5. MAYA: "One coin, one snack. Then accounting read the contract."
6. BEN: "The company pays the vendor for every sale." [insert klausul kontrak]
7. MAYA: "So my penny lunch costs us forty dollars?"
8. CEO: "Stop! That line cost us a million dollars!" [antrean wide, CEO masuk]
9. BEN: "A million? For snacks?"
10. CEO: "Twenty-five thousand snacks. One morning." [counter 25,000 + invoice $1,000,000]
11. MAYA: "So we stop selling snacks?"
12. CEO: "No. Everything now costs one thousand dollars." [payoff: display flip $0.01 -> $1,000]
13. BEN: "One thousand? For gum?"
14. CEO: "Until the million is paid back."
15. MAYA: "Then nobody buys anything."
16. BEN: "Good thing I saved one penny." [koin di telapak, insert]
17. MAYA: "Would you spend it?" [koin masuk, display $999.99 DUE, loop]

Sebab-akibat ditunjukkan: koin->jatuh, antrean tumbuh, klausul kontrak
insert, counter/invoice naik, display harga flip, koin terakhir vs $999.99.
Konflik ditunjukkan (antrean/CEO menghentikan antrean), bukan diceritakan.

## Perbaikan audit yang diterapkan (bukan janji — gate visual bbox)
- P0 oklusi: tidak ada prop FG besar; antrean di belakang (z<0), kecil;
  occluder terdaftar = mesin vending + semua karakter, proyeksi bbox/frame.
- P0 banner bocor: signage reveal ($1,000 / $999.99 / invoice $1M / klausul)
  hanya tampil sejak beat-nya; gate daftar terlarang per waktu.
- P0 caption: anchor (540,1620) = 84% tinggi, 1 kata statis tengah,
  timing dari whisper caption-words + envelope VO asli.
- P0 CU: CU wajah kepala >=40% lebar frame tiap re-hook; OTS 2 beat;
  insert full-frame (display, kontrak, counter, koin).
- Shot rapat: >=26 shot/48dtk (cut match-on-action), framing berganti
  skala >=25% antar shot berurutan.
- Value terang: palet kantor siang cerah, target value mean >=155
  (pachinko 176), piksel gelap <=8%, satu vignette lemah.
- Eyeline keyframe per kata anchor (saccade sebelum kata), pupil besar.
- Siku lentur 3-segmen + lag bahu->siku->pergelangan + overshoot pose.
- Viseme 4 bentuk (tertutup/EE/OO/terbuka) dari kelas fonem kata caption
  + envelope; morph ekspresi kontinu (interpolasi antar beat 8 frame).
- Fokus hanya beda kedalaman (OTS), pull tiba sebelum anchor.
- Lighting satu sumber: jendela siang kiri (key), rim per karakter.
- Audio: LRA >=3,5 (arc makro), -14 LUFS, caption envelope terisi,
  casting F0 terukur 3 pembicara.
