# CERPUNG BENCHMARK 30 dtk — "My Shadow Quit" vs Pachinko

Benchmark testing (bukan episode final). Checklist asal:
`BENCHMARK-CHECKLIST.md` (88 temuan = 40 gap + E1–E48, target diskalakan
30/64,32). Dokumen ini mengisi statusnya dengan bukti terukur dari render
final. **Verdict akhir tetap mata user.**

## Render yang diaudit

- Composition `CerpungBenchmark` 1080×1920, 30 fps, 900 frame, 30,000 dtk.
- GitHub Actions run 50632477419 (40 shard, commit `f5f100d`), artifact
  `episode-final`; master sha256
  `5b828f3e45173b2314d0205adf898475fbb0b4cf43e7eb101642e001b76ff4b5`.
- Master 21,45 Mbps (pachinko 1,95 Mbps @720p; lantai kita ≥16 ✓).
- Gate `scripts/cerpung-benchmark-gate.mjs` **PASS semua** (data + MP4).
- Audio: master −14,51 LUFS-I, TP −1,77, LRA 3,1 (wav); setelah mux
  Actions −14,52 LUFS-I, TP −1,47 (pachinko −14,41/−0,63: kita lebih aman,
  tapi TP hasil mux 0,03 dB di atas target checklist ≤−1,5 — dicatat).
- Gerak (gray 180×320, skala sama dengan ukur pachinko): frame-diff
  mean **9,88** (pachinko 12,83), median 8,06, p90 19,75, near-static
  0,22% (2 frame, f626–627 sebelum cut tangga), 5 dtk terakhir 8,03
  (akhir bergerak/loop ✓). 0 frame hitam, 0 seam shard terlihat.
- Warna (sampel 2 fps): saturasi mean **140/255** (pachinko 136 ✓),
  value mean **95/255** (pachinko 176 — kita jauh lebih gelap: set1
  80/137, set2 162/76, set3 175/83). Ini gap visual terbesar terukur.
- Caption: 80 kata **persis SCRIPT.md** (timing whisper, kata naskah),
  1 kata/tampil, anchor proyeksi kepala pembicara (y 56–80%), warna per
  pembicara join timeline, display minimum 0,13 dtk, offset sinkron
  maksimum 0,06 dtk (standar pachinko ±0,2).
- Lengan: simpangan baku siku 0,20–0,56 rad per lengan (v4: siku wave
  konstan −0,55, sendi mati); pergelangan 0,11–0,25; tangan tidak pernah
  keluar kartu (0/5400 titik); 21 ekspresi bernama, 20 terpakai.
- Beat: 23 beat visual/30 dtk (rata-rata 1,3 dtk, celah maks 1,8 dtk),
  tapi hanya **3 cut** (215/628/836, semua match-on-action antar set) —
  aturan long-take cerpung vs 36 shot pachinko adalah trade-off sadar,
  bukan kelalaian; kamera bergerak kontinu (delta maks 0,49/frame,
  framing wide/medium/CU/insert, rasio jarak 4,55×).
- Partikel hidup per set: set1 1.470, set2 1.470, set3 2.160
  (termasuk burst payoff 520 + confetti 240), semua terseed/deterministik.
- Signage in-world 13: STOP paddle, SCHOOL XING, MAPLEWOOD SCHOOL,
  SPEED LIMIT 15, NO PARKING, catatan "I QUIT! — PIP", NO FOLLOWING,
  PIP WAS HERE, LOST SHADOW?, NO SHADOWS BEYOND HERE, EXIT ↑,
  FRIDAY →, ROOF ACCESS.

## Risiko intelligibility VO (wajib dicatat)

Caption render memakai teks naskah persis, jadi caption tidak membuktikan
VO terdengar jelas. faster-whisper hanya mengenali 77/80 kata dari master:
"Pip!" terdengar "Whoop", "Walk with me" hilang (hanya "Side by side"
terdeteksi), "It"→"and", "stepping"→"steppin'". Hook, "shadows don't
quit", "stop following me", "Shadows feel everything. We just can't cry.",
"Beside you?/Beside me. Forever.", "Fine. But on Fridays, I lead!"
terbaca persis. Onset baris Pocket TTS lembut di dua titik itu; vonis
akhir perlu dengar manusia, atau naikkan gain onset baris 5 dan 11 pada
produksi berikutnya. Tempo juga rapat: 80 kata/30 dtk = 160 wpm total
(pachinko 130 wpm).

## Skor 88 temuan

**Lulus 41/88 · Sebagian 40/88 · Tidak 7/88.**
JANGAN dilanggar 1/4 (E14 lip-sync flap generik — mulut mengikuti ritme
kata, belum viseme; E36/E43/E46 tidak dilanggar, E43 sebagian aman).

- **LULUS (41):** 4, 8, 9, 11, 12, 14, 16, 20, 21, 22, 24, 25, 26, 28,
  31, 32, 33, 37, 38, E1, E3, E4, E7, E10, E15, E19, E24, E25, E27,
  E29, E30, E32, E36, E37, E38, E39, E40, E45, E46, E47, E48.
- **SEBAGIAN (40):** 1, 2, 3, 5, 6, 7, 10, 13, 15, 17, 18, 19, 23, 27,
  29, 30, 34, 35, 36, 39, 40, E2, E8, E9, E11, E12, E16, E17, E18, E20,
  E23, E26, E28, E31, E34, E35, E41, E42, E43, E44.
- **TIDAK (7):** E5 turnaround ≥5 arah, E6 over-shoulder, E13 morph
  ekspresi, E14 viseme (JANGAN dilanggar), E21 kuantifikasi angka,
  E22 penomoran lorong, E33 motion blur selektif.

Alasan sebagian yang paling menentukan (bukan daftar lengkap):
1 (beat rapat tapi shot hanya 4 vs target ±17 — long-take), 2 (3 set +
loop revisit vs ±4 set diskala), 7 (3 peran + crowd vs ±4 peran),
13 (2 prop pegang: catatan + paddle), 15 (streak puddle, tanpa refleksi
kartu sejati), 18 (saturasi setara, value 95 vs 176), 19 (tanpa aerial/
OTS), 23 (dialog 160 wpm, bukan narator orang-kedua 130 wpm),
27 (TP mux −1,47, LRA 3,1 < 4), 30 (callback tematik following→lead,
bukan frasa persis), 35 (bus parkir, gerak dunia = burung/merpati),
E20 (catatan & papan FRIDAY terlihat sebelum katanya disebut),
E42 (MAPLEWOOD/FRIDAY bleed tepi di beberapa framing),
E44 (warna pembicara ada, label nama tidak).

## Verdict per aspek vs pachinko

- **A. Struktur/hook:** setara/unggul — hook paradoks 1,06 dtk, re-hook
  5,6 dtk (bayangan melambai) + 9,1 dtk (Pip muncul), loop echo
  komposisi (lebih kuat dari loop cerita pachinko), 0 CTA.
- **B. Shot/kamera/edit:** di bawah pachinko dalam hitungan shot/cut
  (4 shot vs 36), setara dalam beat visual (1,3 vs 1,8 dtk) dan variasi
  framing (rasio jarak 4,55×); frame-diff 9,88 vs 12,83.
- **C. Set/signage:** mendekati — 3 set padat + loop, 13 signage plot,
  tapi densitas instansi dan jumlah set di bawah pachinko.
- **D. Karakter/lengan:** setara/unggul — kepala besar, 20 ekspresi
  terpakai, siku/pergelangan hidup terukur (gate variansi), akting
  tubuh penuh; kalah di turnaround/OTS/cast size.
- **E. Cahaya/warna:** saturasi setara (140 vs 136), value kalah jauh
  (95 vs 176); tint/rim per kondisi + contact shadow unggul dari
  pachinko (koreksi 2 dipertahankan).
- **F. Partikel/prop/insert:** setara — burst 760 partikel payoff,
  insert catatan + flash jatuh, ikon "?", prop 2D di tangan; prop
  interaksi lebih sedikit.
- **G. Caption/teks:** unggul — 1 kata anchor subjek + warna pembicara
  + teks naskah persis, sinkron maks 0,06 dtk; beban baca 1 kata sama.
- **H. Audio:** loudness setara dan TP lebih aman; SFX diegetik +
  ambience per set melampaui pachinko (nyaris nol di sana); VO lebih
  rapat (160 vs 130 wpm) dan intelligibility 77/80 kata whisper.
- **I. Platform/encode:** unggul — frame 0 CU gasp terbaca thumbnail,
  1080×1920 21,45 Mbps tanpa banding terlihat; metadata MP4 masih
  minimal.

## Kesimpulan benchmark

Belum "setara pachinko" secara menyeluruh: kalah terukur di value/
kecerahan frame, hitungan shot/cut, jumlah set/cast, turnaround/OTS,
dan tempo VO. Sudah setara/unggul di hook-loop, caption anchor subjek,
lengan 3 segmen, ekspresi, signage plot, partikel payoff, SFX/ambience,
dan encode. Perbaikan berdampak terbesar berikutnya, urut: (1) naikkan
value set2/set3 tanpa membakar rim, (2) tambah 1 set/zona + OTS/
turnaround, (3) longgarkan tempo VO ke ±135 wpm + perjelas onset
"Pip!"/"Walk with me", (4) viseme CU, (5) prop interaksi ketiga.

Atribusi suara (wajib menyertai publikasi): "Voice synthesis: Pocket TTS
by Kyutai (CC BY 4.0); preset voice 'alba' from recordings by Alba
MacKenna (CC BY 4.0); 'marius'/'javert' CC0 voice donations."
