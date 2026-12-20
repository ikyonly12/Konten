# DISSECTION PROTOCOL — bedah video forensik

Dipakai setiap ada video referensi yang stylenya mau di-copy jadi skill.
Riset pendukung: `core/dissection/` (animasi, dependency, tools).

## Urutan wajib
1. **Inventaris**: ffprobe penuh, hash, durasi/fps/resolusi/bitrate, metadata
   encoder, PTS delta (CFR vs VFR), pola frame duplikat.
2. **Shot list**: PySceneDetect Content threshold 20-27 + verifikasi visual;
   catat batas shot, durasi, jenis transisi, gerakan kamera per shot.
3. **Frame**: ekstrak 2fps + frame kunci; contact sheet dilihat sendiri.
4. **Gerak**: frame-diff, optical flow per lapisan (parallax), spacing/timing,
   fit easing (bezier vs spring + RMSE), hold, 12 prinsip terukur.
5. **Cahaya/warna**: palet k-means hex+coverage, histogram, arah key,
   rasio key:fill, rim per karakter, bloom %, bayangan kontak vs jatuh.
6. **Material/partikel**: inferensi PBR berlabel inferensi, count/rate/lifetime
   partikel, blending, sinkron burst.
7. **Tipografi**: OCR teks terbakar, ukuran relatif, safe zone, kontras,
   sinkron cue vs ucapan, font ID render-and-match.
8. **Audio**: loudnorm LUFS/TP/LRA, spektrum, stem perkiraan, transkrip
   faster-whisper + word timestamps, fingerprint musik/TTS bila relevan.
9. **Narasi/retention**: hook, open loop, beat sheet, pattern interrupt,
   payoff, CTA, loop seam.
10. **Dependency**: model 4 lapisan (container→encoder→authoring→aset);
    tiap klaim tool diberi keyakinan terbukti/kuat/lemah/tidak dapat
    disimpulkan + bukti + cara verifikasi silang. Dilarang menebak merek
    dari encoder terakhir (Lavf bukan sidik jari tool animasi).
11. **Struktur pembentukan**: pipeline yang mungkin, aset, rig, sistem
    gerak/suara, urutan kerja — dipisah fakta vs inferensi.
12. **Terjemahan ke skill**: STYLE.md gaya (bible, casting voice, rumus
    narasi, gate), lalu upgrade di atas referensi, baru produksi.

## Template laporan bedah
Metadata | Shot list | Gerak/easing | Kamera/parallax | Cahaya/shadow/GI |
Partikel | Palet | Tipografi | Audio/voice/musik | Struktur game/retention |
Dependency (tabel bukti→kandidat→keyakinan) | Struktur pembentukan |
Yang di-copy | Yang di-upgrade | Gate gaya

## Checklist bukti
- [ ] Angka, bukan kesan (frame/detik/px/LUFS/hex)
- [ ] Fakta, inferensi, penilaian terpisah berlabel
- [ ] Klaim tool punya keyakinan + bukti
- [ ] Contact sheet dilihat sendiri
- [ ] Batasan forensik dinyatakan (transcode platform menghancurkan metadata)
