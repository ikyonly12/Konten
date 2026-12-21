# Benchmark — The Last Stop Isn't on the Map (65,0 dtk)

Render: GitHub Actions 40 shard, run 50731614474 (render pertama
50730609675 diganti: luma 71 terlalu gelap + framing s21/s29 sempit).
Master 1080x1920 30fps 65,000 dtk, ~17,7 Mbps BT.709 faststart
(gate encode workflow PASS). Audio -14,0 LUFS-I, TP -2,4 dBTP,
LRA 4,8 LU. Caption 1 kata statis tengah (540,1620) sinkron whisper,
envelope mulut dari RMS VO per frame.

## Yang disinkronkan dari scene lama (30 shot/145 kata silent)
- Data scene di-retime/reorder ke naskah revisi 31 shot/113 kata TANPA
  menulis ulang visual: shot near-caught s12 dan loop-mask s31 dibangun
  dari set/karakter yang sudah ada; long take s05/s07/s21; countdown
  MILE 6 (s04) -> MILE 8 (s11) -> MILE 9 (s16); teks hook
  THE BRIDGE CAN'T HOLD <1,5 dtk; split/pin/wesel/truk-kabur di-retime
  ke beat baru (pin 40,7; wesel 45,6; truk 55,8).
- VO: Pocket TTS rosa=fantine, milo=marius; Kokoro elias/vex/wren.
  ElevenLabs key TIDAK tersedia di run ini (dicatat). Elias sempat
  Pocket jean, gagal gate verbatim di tempo-fit -> pindah Kokoro.
  Verbatim whisper 113/117 = 96,6%; sisa misheard: "line's"->"lines",
  "Why"->"What", "sign"->"side" (caption tetap teks naskah).
  F0 median: vex 107, elias 129, rosa 203, wren 238, milo 316 Hz —
  semua di band casting naskah.
- Musik pizzicato Dm tegang, drop total saat pin ditarik (40-42),
  hangat mayor di stasiun; ambience angin salju + klik-klak rel
  mengikuti profil kecepatan (tidak berhenti sebelum pisah — "keep
  rolling" terdengar); SFX diegetik: lonceng sinyal (plant 8,6 +
  payoff 40,0/40,5), pin, kopling, gembok throttle/wesel, kunci rem,
  buffer salju, derit jembatan, truk kabur, meong Biscuit 1x.
  Pachinko hampir nol SFX diegetik — di sini diegetik penuh.

## Audit jujur vs pachinko + referensi kereta user
Lulus/kuat:
- Shot grammar: 31 shot/65 dtk (pachinko 36/64,3), median 2,0 dtk,
  semua cut delta >=2 (mayoritas 3), 3 long take percakapan tanpa
  reverse-cut, 9 zona, hook bergerak + teks <1,5 dtk, re-hook
  tatap muka s21, payoff jalur buntu s27, loop komposisi s31=s01.
- Sebab-akibat ditanam/dibayar: lonceng, lubang kunci kosong,
  handle wesel, countdown Mile 6/8/9, truk kabur beralasan visual.
- Audio di atas pachinko di SFX/ambience; caption 1 kata tengah;
  loudness/LRA/TP gate PASS; speaker in-frame (VO hanya line 14).

Gap (belum level referensi):
1. WORLD MASIH CONDONG 2D — gap terbesar. Interior = dinding datar +
   jendela tekstur + kartu karakter; eksterior = kotak gerbong
   side-view, pinus kerucut, papan datar. Referensi kereta user
   punya dunia 3D sungguhan: kedalaman gerbong, parallax berlapis,
   cahaya volumetrik, salju/steam yang membungkus objek. Di sini
   rim/glow kartu + salju 3 plane + bayangan kontak membantu, tapi
   kamera hampir selalu frontal/samping sehingga 3D-nya tidak
   terbaca; tidak ada orbit/dolly menyusuri gerbong, tidak ada
   interior berperspektif (lorong, kursi 3D, rak bagasi berdepth).
   Naik kelas butuh: set interior berperspektif 1 titik hilang,
   gerbong eksterior dengan bogie/atap/kopling detail + kamera
   tracking 3/4, dan lighting volumetrik — itu penulisan visual
   baru, di luar tugas sinkronisasi ini.
2. Kecerahan malam: luma render pertama 71 (pachinko 176, library
   178). Exposure dinaikkan untuk render final (luma 71 -> 76,7); tetap jauh lebih
   gelap dari pachinko karena malam salju — risiko ditonton di
   layar redup. Interior masih punya area lantai gelap besar di
   sepertiga bawah beberapa shot.
3. Signage kadang terpotong tepi frame di shot lebar wesel/stasiun
   (papan OLD BRIDGE/MILL CREEK/MILE 9 besar-besar, sebagian keluar
   frame); karakter latar terpotong di tepi pada shot stasiun.
4. VO bukan ElevenLabs: emosi Pocket/Kokoro lebih datar, beberapa
   line tempo-fit 1,15-1,26x terasa dikejar (line 01/03/05/14);
   whisper adalah VO pelan + lowpass, bukan bisikan sungguhan;
   Milo pitch-lift 1,36x agak artifisial.
5. Akting: mulut envelope + viseme ada, siku hidup (std 0,36-0,67),
   tapi tidak ada turnaround profil penuh, tangan tidak pernah
   benar-benar memegang pin/handle/kunci secara kontak (prop
   menempel di kartu), kucing statis melayang di beberapa shot.
6. Belum audit independen penonton awam + pembaca algoritma untuk
   render final ini (audit naskah: 7,2 / 7,6). Benchmark belum
   boleh disebut lulus level pachinko/referensi sebelum audit itu
   + perbaikan world 3D.

Status: benchmark selesai dirender + gate teknis PASS; BUKAN episode
produksi. Langkah berikutnya yang disarankan: (a) audit independen
2 agen atas master final, (b) upgrade world 3D (interior perspektif
+ eksterior 3/4) sebagai basis visual baru, (c) VO ElevenLabs bila
key tersedia.
