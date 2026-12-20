# DIRECTOR — hukum produksi semua gaya

## Format
- Portrait 1080x1920, 9:16, 30fps. Master selalu 1080x1920; salinan pratinjau
  boleh 720x1280 dan harus disebut sebagai salinan.
- Durasi short 45-75 detik. Hook: detik pertama sudah ada yang berubah di layar.
- Target penonton dan bahasa ditentukan per gaya (lihat STYLE.md gaya itu).

## Deterministik
- Hanya fungsi murni frame yang masuk jalur render: `render(frame) -> pixels`.
  Easing/spring dievaluasi di t=frame/fps, seek eksplisit.
- Dilarang di jalur render: rAF playback, Date.now/performance.now, timer
  wall-clock, Math.random tanpa seed, smoothing waktu-nyata.
- PRNG ber-seed dikunci per frame/indeks. Aset dibakar offline sebelum render.

## Kualitas = gerbang, bukan aspirasi
- Scanner pra-render memblokir: satu token cacat = render tidak jalan.
- Gate diukur di file final hasil render, bukan strip pilihan: format,
  frame-diff gerak, near-static, kegelapan, fokal subjek, audio, WER transkrip.
- Gate yang hilang/dilewati = gagal (fail closed).

## Audio
- Narasi/dialog lokal Piper TTS (lihat core/audio/PIPER.md), bukan layanan cloud,
  kecuali gaya menyatakan lain.
- Master -14 LUFS integrated, true peak <= -1.5 dBTP. Dialog jernih di atas
  musik yang di-ducking; ambience selalu hadir; subtitle zona aman.

## Orisinalitas
- Tanpa slop, tanpa repetisi konten yang sudah beredar. Riset pasar dulu,
  konsep orisinal, value nyata untuk penonton gaya itu.
