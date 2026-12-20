# Kokoro-82M — Resep Dialog Beremosi Deterministik (lokal)

> Uji bukti 2026-12-20. Sampel: `~/workspace/your_files/kokoro-emotion-test/`
> (reel gabungan `00-reel-emosi.mp3`). Stack lokal: kokoro-onnx 0.6.1 di
> `~/workspace/tools/tts-venv`, `kokoro-v1.0.onnx` + `voices-v1.0.bin`,
> ffmpeg 8.1.2 (rubberband tersedia), librosa di `~/workspace/tools/upgrade-venv`.
> Dokumen ini TIDAK di-commit otomatis.

## Jawaban singkat

Kokoro terdengar natural **bukan karena ia bisa berakting emosi**, melainkan
karena arsitekturnya memprediksi prosodi (durasi fonem, F0, energi) dari teks +
vektor gaya suara, lalu merender waveform end-to-end. Emosi seperti VO
pachinko storytelling **tidak keluar dari satu parameter** — ia dibangun
berlapis di sekeliling Kokoro:

1. **Casting/blend voice** (tuas terbesar sebelum post),
2. **Penulisan untuk telinga** (tanda baca, pemecahan frasa, kata pilihan),
3. **Speed + jeda eksplisit per baris**,
4. **Post per frasa** (pitch/tempo/formant/EQ/kompresi/level),
5. **Konteks** (wajah, cahaya, musik ducking, SFX, caption, hening pra-payoff).

## 1. Kenapa natural: arsitektur

- Kokoro-82M (hexgrad, v1.0 = 54 voice, 8 bahasa, Apache 2.0 termasuk bobot)
  adalah turunan **StyleTTS 2** dengan vocoder **iSTFTNet**, "decoder only:
  no diffusion, no encoder release" [1][2].
- Alur: teks → fonem IPA (misaki/espeak-ng di upstream; kokoro-onnx memakai
  tokenizer espeak) → PL-BERT membaca fonem dalam konteks → **style vector
  256-dim** per voice (128 untuk timbre decoder + 128 untuk prosodi
  predictor, disuntikkan via AdaIN) → predictor mengestimasi **durasi tiap
  fonem, kurva F0, dan energi** → decoder iSTFTNet merender 24 kHz mono [3][4].
- StyleTTS 2 dilatih adversarial dengan discriminator speech-language-model
  (WavLM) + differentiable duration modeling; itulah sumber naturalness
  prosodinya — model belajar "bagaimana kalimat ini biasanya diucapkan",
  bukan sekadar membaca fonem rata [5].
- Voice pack = tabel 510 style vector (satu per panjang utterance); baris
  dipilih menurut jumlah fonem. Konsekuensi: **voice adalah vektor, jadi
  bisa di-blend linear**; dan utterance sangat pendek (<10–20 token) cenderung
  lebih lemah, rentang nyaman ±100–200 token [3][6].
- Grade voice upstream mengukur kualitas+kuantitas data latih, bukan selera:
  `af_heart` A, `af_bella` A-, `af_nicole` B- (🎧 = soft/headphone),
  `am_michael`/`am_fenrir`/`am_puck` C+ (terbaik di male US) [6].

## 2. Kontrol prosodi yang NYATA tersedia

| Tuas | Cara | Efek terukur / catatan |
|---|---|---|
| Voice choice | `voice="am_michael"` | Identitas + register F0 dasar. Casting per karakter. |
| Voice blend | `get_voice_style(a)*0.6 + get_voice_style(b)*0.4` | Vektor gaya rata-rata berbobot = persona baru [7]. Tuas emosi pra-post terbesar (lihat §4). Bobot jumlah = 1.0 aman; ekstrapolasi >1/<0 belum diuji di sini, risiko artefak. |
| Speed | `speed=0.82…1.12` | Mengubah pace di predictor durasi, bukan pitch. Rentang praktis dialog 0.8–1.15; di luar itu prosodi menipis. |
| Tanda baca | `?` `!` `...` `,` `.` pemecahan kalimat | `?!`/`!` menaikkan energi sedikit; ellipsis memperlambat & menggantung. Efeknya **kecil** dibanding blend/post (terukur §4). |
| Kapitalisasi | `WAIT!` | **Tidak ada efek** — fonem identik, durasi identik (terukur). Bukan emphasis control [8]. |
| Jeda manual | kokoro-onnx 0.6.1 lokal: `sentence_pause`, `clause_pause` (detik); atau sisip silence saat concat | Jeda eksak = akting. Handoff 100–300 ms, hening pra-payoff 0,8–1,5 dtk. |
| Fonem IPA langsung | `is_phonemes=True` + string IPA dari `Tokenizer().phonemize()` | Kontrol pelafalan + posisi stress `ˈ`. Memindah stress menaikkan puncak F0 lokal, bukan mengubah emosi global (terukur). |
| Chunk per baris | 1 panggilan `create()` per baris dialog | Retake/speed/jeda per baris; jangan paragraf utuh. |
| Post pitch/tempo | ffmpeg `rubberband=pitch=R:formant=preserved:pitchq=quality` (R = 2^(st/12)); `tempo=`; alternatif `asetrate`+`atempo` | Pitch tanpa ubah durasi. `formant=preserved` = timbre tetap manusia; `formant=shifted` = formant ikut naik, lebih tegang/kecil (teriak). ±1–3 semitone aman; lebih = artefak/cartoon [9]. |
| EQ/kompresi/level | `equalizer`, `bass`, `treble`, `acompressor`, `volume`, `alimiter` | Presence 3–5 kHz = dekat/tegas; treble turun = lelah/jauh; kompresi = intim/dekat; level relatif antar baris adalah emosi. |

Yang **tidak ada**: emotion token/tag (`[happy]`, `[whisper]` akan dibaca/
diabaikan), SSML (`<prosody>`, `<break>`), pitch/emphasis tag, voice cloning,
tawa/napas/gasp yang bisa diperintah [8][10].

## 3. Resep per emosi (teruji di §4)

Frasa uji sama untuk semua: *"Wait, that ball is mine. One more coin, and
everything changes."* (11 kata).

- **Netral/narator**: `am_michael`, speed 1.0, tanda baca normal.
- **Kaget**: blend `am_michael 0.6 + am_puck 0.4`, teks `Wait?! … mine! …
  changes!`, speed 1.12, jeda pendek (sentence 0.12/clause 0.04), post
  **+2 st** formant preserved, presence +3 dB @3 kHz, kompresi 3:1,
  level +±5 dB di atas netral.
- **Serakah/licik**: blend `am_onyx 0.55 + am_michael 0.45` (register dalam),
  ellipsis, speed 0.88, jeda panjang (0.45/0.25), post **−2 st** formant
  preserved, bass +3 dB @150 Hz, treble −2 dB @6 kHz, kompresi lembut.
  Licik = pelan + dalam + jeda sebelum kata kunci, bukan keras.
- **Pasrah**: blend `am_michael 0.7 + bm_george 0.3`, ellipsis menggantung,
  speed 0.82, jeda terpanjang (0.6/0.3), post −1,5 st + tempo 0.96,
  treble −3 dB, level −2 dB. Yang bekerja terutama tempo/jeda/level.
- **Bisik**: blend `af_nicole 0.65 + am_michael 0.35` (nicole = soft/
  headphone), speed 0.9, jeda 0.4/0.2, post highpass 120 Hz, presence
  +4 dB @5 kHz, kompresi kuat 4:1 threshold rendah (mengangkat detail
  konsonan/napas), level akhir ±−30 dBFS RMS. **Jujur: ini "suara pelan
  dekat", bukan bisik sejati** — bisik asli itu aperiodik/tanpa F0, Kokoro
  selalu bersuara. Perkuat ilusi dengan ambience turun + wajah/CU, atau
  layer noise napas SFX berlisensi di bawahnya.
- **Teriak (layer)**: dari take kaget, **+3 st formant=shifted**, kompresi
  4:1, limiter. Kokoro tidak bisa berteriak; ini simulasi ketegangan.
  Pakai hemat, 1 frasa pendek, jangan satu episode.

Layering yang disarankan: dialog kering per karakter → motif/SFX reaksi
(gasp/napas dari SFX berlisensi, bukan Kokoro) → musik duck 3–6 dB →
ambience kontinu. Emosi penonton lahir dari gabungan ini + wajah/cahaya,
persis seperti VO referensi pachinko yang energinya juga ditopang musik,
caption kata-per-kata, dan edit — bukan suara semata.

## 4. Bukti ukur (librosa pyin, 24 kHz)

| Sampel | Durasi | wpm | F0 median | F0 p5–p95 | RMS dBFS |
|---|---:|---:|---:|---:|---:|
| 01 netral (am_michael 1.0) | 4,22 | 156 | 121 Hz | 93–155 | −23,5 |
| 02 kaget (final) | 3,65 | 181 | 130 Hz | 91–176 | −18,8 |
| 03 serakah/licik (final) | 4,75 | 139 | 88 Hz | 73–109 | −21,3 |
| 04 pasrah (final) | 5,35 | 123 | 118 Hz | 82–150 | −25,2 |
| 05 bisik (final) | 5,57 | 119 | 133 Hz | —* | −30,2 |
| 06 KAPS+?! saja | 4,22 | 156 | 121 Hz | 90–151 | −23,4 |
| 07b IPA stress-shift | 4,01 | 165 | 118 Hz | 90–164 | −23,4 |
| 08 teriak-layer | 3,65 | 181 | 138 Hz | 109–186 | −20,6 |

\* pyin p5 bisik jatuh ke lantai deteksi (frame breathy/unvoiced) — tidak
dilaporkan sebagai range; median tetap valid.

Temuan yang mengikat resep:

- **Kaps = nol efek**: durasi identik 4,224 dtk, F0 median sama dengan
  netral. Jangan menulis kaps berharap penekanan.
- **Tanda baca/IPA = efek kecil**: `?!` saja hampir tidak menggeser F0;
  memindah stress IPA menaikkan p95 155→164 Hz, median tetap.
- **Blend = tuas pra-post terbesar**: raw serakah (blend onyx) F0 median
  99 Hz vs netral 121 Hz sebelum post apa pun; post −2 st membawanya ke 88.
- **Post pitch bekerja eksak**: kaget raw median 116 → final 130 Hz (+2 st);
  pasrah raw 129 → 118 Hz.
- **Tempo/jeda/level membedakan pasrah & bisik** walau F0 median mirip
  netral (123 & 119 wpm, −25 & −30 dBFS vs 156 wpm/−23,5).
- **Deterministik**: sintesis netral diulang = file identik byte-per-byte
  (sha256 `c54addcb…` untuk kedua file). Resep yang sama = hasil yang sama,
  aman untuk pipeline shard/render ulang.

## 5. Batas jujur & perbandingan

- Kokoro "membaca, tidak berakting": rentang emosi sempit, kuat di narasi
  netral hangat, lemah di anguish/sarkasme/teriak/tawa [10]. Resep di atas
  memperlebar persepsi emosi, tidak menciptakan akting sejati.
- **Chatterbox** (Resemble, MIT, output ber-watermark): punya kontrol emosi
  asli — `exaggeration` (default 0.5, dramatis ±0.7+) + `cfg_weight`, plus
  cloning dari klip referensi; varian Turbo/Nano punya tag paralinguistik
  `[laugh]`/`[whisper]`. Catatan 2026: dinyatakan "retired research" sejak
  Agu 2026, tetap MIT tapi tanpa maintenance [11][12].
- **F5-TTS**: kode MIT tetapi **bobot CC BY-NC 4.0** (data Emilia) — tidak
  boleh komersial [12].
- **XTTS v2** (Coqui): bobot Coqui Public Model License — non-komersial
  termasuk outputnya; tidak ada jalur lisensi komersial yang hidup [12].
- Kesimpulan lisensi untuk monetisasi YT/FB Pro: Kokoro (Apache 2.0) aman;
  Chatterbox (MIT) satu-satunya alternatif emosi-asli yang aman secara
  lisensi bila suatu saat akting jadi bottleneck — uji terpisah, jangan
  campur tanpa gate verbatim yang sama.

## 6. Aturan produksi cerpung (turunan)

1. Casting sheet per karakter: voice/blend bobot, speed dasar, pitch post
   (semitone), EQ, level relatif. Maks 3 voice/episode (STYLE.md).
2. Tulis dialog untuk telinga: frasa pendek, tanda baca = napas, ellipsis
   hanya untuk menggantung/licik, `!` hemat (maks 1 per beat).
3. Chunk per baris; jeda ditulis eksplisit (pause parameter/silence),
   bukan berharap koma.
4. Post per frasa emosi dari tabel §3; jangan pitch-shift >±3 st.
5. Gate: transkrip payoff/CTA verbatim, uji buta pembicara ≥90%, catat
   wpm + F0 median per baris emosi di laporan gate.
6. Non-verbal (tawa/gasp/napas) dari SFX berlisensi + wajah, bukan Kokoro.

## Sumber

1. https://huggingface.co/hexgrad/Kokoro-82M/blob/ad865fa460b4ca202b7e460cb0a514acfd2dcfaf/README.md
2. https://huggingface.co/0x3/Kokoro-82M
3. https://ashishtanwer.github.io/audio/kokoro/
4. https://huggingface.co/cstr/kokoro-82m-GGUF/blob/main/README.md
5. https://ar5iv.labs.arxiv.org/html/2306.07691
6. https://replicate.com/codingayam/kokoro-82m-complete/readme
7. http://context7.com/thewh1teagle/kokoro-onnx/llms.txt?tokens=10000
8. https://deapi.ai/blog/kokoro-tts-guide-how-to-control-41-voices-with-nothing-but-punctuation
9. https://neko-note.org/en/ffmpeg-pitch-shift-en/
10. https://speechgeneration.net/blog/kokoro-tts-guide
11. https://freakyjolly.com/chatterbox-tts-guide/
12. https://voiceen.com/post/open-source-tts-commercial-licenses
