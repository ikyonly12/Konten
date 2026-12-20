# STYLE — Cerpung

Gaya hasil bedah forensik video referensi user (2026-12-20), protokol:
`DISSECTION-PROTOCOL.md`. Status: siap upgrade + produksi uji coba.

## Hasil bedah referensi (31,1 dtk, 720×1280, 30fps, 933 frame)
Game tebak pitch "WHO'S OFF-KEY? 1 of 4 is wrong": kereta salju malam di
viaduk, 4 karakter kartu 2D menyanyikan frasa yang sama, satu off-key,
countdown gelap, reveal, punchline dialog. Audio −14,02 LUFS, TP −0,27,
LRA 3,7. Palet frame hook: #2F355F 37%, #1E1A2E 29%, #586290 17%,
aksen hangat #F3C848 2,4%.

### Shot list (PySceneDetect)
0,0-1,1 hook wide kereta · 1,1-4,7 pitch-graph karaoke robot merah ·
4,7-8,4 nenek · 8,4-11,1 anjing · 11,1-14,9 chief · 14,9-20,1 pencuri ·
20,1-24,9 gelap/countdown/tunnel · 25,0-31,1 reveal + punchline.
Frame-diff antar 0,5 dtk mean 25,8 — gerakan hidup terus, tidak ada diam.

### DNA visual (yang di-copy)
- **Karakter kartu 2D ber-outline tebal** di world 3D; tiap karakter punya
  **rim light berwarna sendiri** (ungu nenek, cyan chief, merah pencuri,
  kuning anjing) + glow lembut — ini yang membuat 2D terasa 3D.
- **Cahaya dua suhu**: malam biru dingin vs lampu/jendela hangat oranye;
  bayangan kontak gelap di salju di bawah kaki, highlight salju di atap.
- **GI semu**: gradasi ambient per permukaan, pantulan warna lingkungan di
  tepi karakter, bloom pada lampu/bulan/neon.
- **Partikel**: salju miring tertiup, asap/steam kereta volumetrik lembut,
  percikan cahaya; selalu bergerak (frame tidak pernah beku).
- **Kamera**: wide establishing miring dramatis → close-up karakter bergantian
  dengan latar world tetap hidup → gelap → reveal close-up. Parallax nyata
  antara karakter, kereta, viaduk, kota jauh.
- **Tipografi**: judul kuning tebal ber-outline, lirik karaoke kata per kata
  berwarna sesuai karakter, pitch-graph melodi dengan titik berjalan,
  teks punchline besar di atas.
- **Struktur game/retention**: pertanyaan di frame pertama, 4 kandidat
  diperkenalkan bergiliran menyanyikan frasa sama (penonton ikut menilai),
  gelap+countdown menahan jawaban, reveal, punchline dialog antar karakter,
  loop ke pertanyaan.
- **Audio**: nyanyian karakter bergantian, musik latar, efek; loudness
  platform −14 LUFS.

### Dependency (keyakinan berbasis bukti)
- Terbukti: H.264 High yuv420p BT.709 30fps CFR, AAC HE-AAC 48kHz,
  metadata asal ter-strip (hasil transcode platform) — tool authoring
  TIDAK dapat disimpulkan dari file ini.
- Kuat (kelas renderer): world 3D real-time/stilisasi + sprite kartu 2D
  ber-rim shader, partikel GPU, bloom — konsisten dengan Three.js/Unity/
  Blender Eevee; bukan bukti merek.
- Lemah: font display rounded bold (belum ID pasti), voice nyanyian
  karakter (manusia/TTS singing tidak terbedakan dari file transcode).

## Bible gaya cerpung (produksi kita, upgrade di atas referensi)
- World 3D Three.js deterministik fungsi murni frame; karakter kartu 2D
  opaque ber-outline dengan rim light shader per karakter + contact shadow.
- Dua suhu cahaya wajib; bloom selektif lampu; partikel cuaca/asap hidup.
- Format game tebak: hook pertanyaan frame pertama, kandidat bergiliran,
  tahan jawaban (gelap/countdown), reveal, punchline, loop.
- Casting voice per karakter (Kokoro, disesuaikan peran) + nyanyian bila perlu.
- Upgrade vs referensi: 1080×1920, subtitle aman UI, label tidak terpotong,
  akhir bergerak, gate verbatim, encode ≥12 Mbps, fakta/riset orisinal —
  tema, karakter, dan dunia dibuat sendiri, bukan meniru isi referensi.

## Gate cerpung
Rim per karakter terlihat · contact shadow ada · partikel bergerak tiap
detik · frame-diff akhir >2 · hook pertanyaan ≤1 dtk · reveal setelah
tahan ≥3 dtk · loudness −14±1 LUFS TP ≤−1,5 · palet dua suhu terukur.
