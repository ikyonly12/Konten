# Engine TTS natural beremosi untuk VM ini — pengganti ElevenLabs

Tanggal: 2026-12-20. VM: CPU quota ~1,5 core (4 vCPU terlihat), tanpa GPU,
RAM total 7,8 GiB tetapi bebas hanya ~0,5 GiB saat sibuk, Linux x86_64,
Python 3.12. Kebutuhan: English AS utama, dialog multi-karakter beremosi,
komersial aman YouTube/FB, lokal/offline, deterministik.
Frasa uji sama: *"Wait, that ball is mine. One more coin, and everything
changes."* (+ varian tanda baca kaget). Sampel:
`~/workspace/your_files/tts-engine-test/*.mp3`.

## Rekomendasi jujur

Tidak ada engine yang memenuhi semua sekaligus (emosi asli + cloning +
komersial bersih + ringan + cepat di 1,5 core). Urutan praktis:

1. **Pocket TTS (Kyutai) — kandidat upgrade utama, TERBUKTI jalan di VM.**
   100M, CPU-first, cloning ~5 dtk (varian penuh gated), preset voices.
   Terukur di VM: load 39,7 dtk (termasuk unduh 222 MB), generate hangat
   RTF **0,67–0,76**, peak RSS **1.080 MB**. Whisper base.en mentranskrip
   persis. Rentang F0 alba 122–183 Hz (p10–p90), lebih hidup dari Kokoro
   am_michael 102–156 Hz pada frasa sama. Lisensi: kode MIT, weights
   CC BY 4.0 (atribusi Kyutai), repo cloning gated dengan larangan
   impersonasi tanpa consent; yang terinstall terukur adalah varian
   `pocket-tts-without-voice-cloning` (preset saja). Lisensi tiap preset
   voice berbeda — cek per suara sebelum produksi. Catatan install:
   `tokenizers==0.21.4` (1.0.0 mematahkan load), torch CPU 2.6.0.
   Emosi: tidak ada tag; emosi dari referensi cloning + tanda baca.
2. **Kokoro-82M — baseline produksi aman, tetap dipakai.**
   Apache-2.0 kode+weights, 54 preset, tanpa cloning/tag emosi.
   Terukur VM (CPU berbagi dengan proses lain): load 5,9 dtk, RTF
   2,21–3,10, peak RSS 551 MB. Deterministik.
3. **Chatterbox Nano — emosi asli terbaik yang komersial, BELUM teruji di VM.**
   110M, MIT kode+weights, tag `[laugh]/[chuckle]/[cough]`, cloning
   referensi ~10 dtk, watermark PerTh, proyek retired Agu 2026.
   Klaim 3× realtime 8 core; ukur pihak ketiga RTF 1,93 di Ryzen 5 5625U
   6c/12t → di 1,5 core pasti jauh lebih lambat (estimasi). Download
   ~2,8 GB. Layak uji batch terpisah, bukan bareng render. Uji install
   di sesi ini dihentikan sebelum jalan (artefak unduhan terflag pemeriksaan
   keamanan eksekusi; perlu persetujuan user untuk melanjutkan jalur itu).
4. **NeuTTS Air — cloning Apache-2.0, belum terbukti muat.**
   ~748M total/360M aktif, GGUF Q4 527 MB + codec, cloning 3–15 dtk,
   watermark Perth. Install `neutts` di VM >11 menit belum selesai
   (dependensi besar) lalu dihentikan atas perintah percepatan.
   Di atas kertas muat; belum ada angka VM.
5. **KittenTTS nano 0.1 — teringan, kualitas di bawah Kokoro (dugaan dari
   ukuran; dengarkan sampel).** Apache-2.0 (model 0.8; KittenTTS 2 weights
   lisensi komunitas berbatas revenue — hindari). Terukur: RTF 0,45,
   RSS 187 MB, 8 suara EN, tanpa emosi/cloning.
6. **Piper — tercepat + satu-satunya suara Indonesia resmi.**
   Engine GPL-3.0-or-later, lisensi per suara. Terukur en_US-joe-medium:
   2,66 dtk total termasuk load untuk 4,83 dtk audio. Datar, tanpa emosi.

## Tabel engine (lisensi weights menentukan komersial)

| Engine | Ukuran | Lisensi kode/weights | Komersial | Emosi/cloning | Bahasa | VM ini |
|---|---|---|---|---|---|---|
| Kokoro-82M | 82M | Apache/Apache | ✅ | preset+blend, tanpa tag/cloning | 8, tanpa ID | ✅ terukur RTF 2,2–3,1 RSS 551MB |
| Pocket TTS | 100M | MIT/CC BY 4.0 gated | ✅ atribusi, cek per-voice | cloning 5dtk, tanpa tag | EN+5 | ✅ terukur RTF 0,67–0,76 RSS 1.080MB |
| Chatterbox Nano/Turbo | 110M/350M | MIT/MIT + PerTh | ✅ | tag [laugh] dll, cloning ~10dtk | EN | ⚠️ belum teruji; RTF pihak ketiga 1,93 @6c |
| Chatterbox Multilingual | 500M | MIT/MIT | ✅ | exaggeration, cloning | 23, tanpa ID | ❌ berat CPU |
| NeuTTS Air | 748M | Apache/Apache gated | ✅ | cloning 3dtk, tanpa tag | EN+3 | ⚠️ install belum selesai |
| KittenTTS 0.8 nano/mini | 15–80M | Apache/Apache | ✅ | preset saja | EN (mini 16) | ✅ nano RTF 0,45 RSS 187MB |
| KittenTTS 2 | 1,7B | Apache/komunitas revenue-cap | ⚠️ | tag emosi, cloning | 20 | ❌ RAM ~6GB |
| Piper | 5–32M/suara | GPL/per-suara | ⚠️ per suara | tanpa emosi/cloning | 44, **ada ID** | ✅ tercepat |
| MeloTTS | ~500MB total | MIT/MIT | ✅ | 5 aksen EN, tanpa emosi | 6, tanpa ID | ⚠️ dependensi tua, kalah Kokoro |
| StyleTTS2 | ~700MB ckpt | MIT/tanpa lisensi jelas | ⚠️ abu-abu | style transfer | EN | ❌ Kokoro penerusnya |
| Parler-TTS Mini | 880M | Apache/Apache | ✅ | deskripsi suara, 34 speaker | EN | ❌ torch berat CPU |
| Zonos v0.1 | 1,6B | Apache/Apache | ✅ | kontrol emosi, cloning 10–30dtk | 5 | ❌ butuh ≥6GB VRAM |
| Orpheus | 3B | Apache/Apache gated | ✅ | tag emosi, cloning | EN+ | ❌ GPU |
| Dia/Dia2 | 1,6–2B | Apache/Apache (card: research) | ⚠️ | dialog 2 speaker, nonverbal | EN | ❌ GPU |
| Sesame CSM-1B | 1B | Apache/Apache gated (card: research) | ⚠️ | konteks percakapan | EN | ❌ GPU |
| Qwen3-TTS | 0,6/1,7B | Apache/Apache | ✅ | cloning 3dtk | 10 | ❌ weights 2,5–4,5GB, GPU-oriented |
| VoxCPM2 | 2B | Apache/Apache | ✅ | voice design+cloning | 30 | ❌ ~8GB VRAM |
| CosyVoice2/3 | 0,5B | Apache/Apache | ✅ | cloning, emosi | 9 | ⚠️ belum dinilai CPU |
| VibeVoice | 0,5–1,5B | MIT/MIT (card: research only) | ⚠️ | preset, long-form | EN+ZH | ❌ GPU, kode TTS dicabut sebagian |
| IndexTTS2 | ~1,5B | bilibili Model Use | ⚠️ <100M MAU & <RMB1B | emosi terpisah timbre | 5 | ❌ GPU |
| Higgs Audio v2/v3 | 3–4,7B | Apache/komunitas–nonkomersial | ⚠️/❌ | cloning, multi-speaker | 100+ | ❌ GPU |
| Fish S1-mini | 0,5B | komunitas/CC BY-NC-SA | ❌ | 50+ tag emosi terbaik | 13 | ❌ lisensi |
| F5-TTS | 336M | MIT/CC BY-NC | ❌ | cloning | EN+ZH | ❌ lisensi |
| XTTS-v2 | ~480M | MPL/CPML nonkomersial | ❌ | cloning 6dtk | 17 | ❌ lisensi |
| Spark-TTS | 0,5B | Apache/CC BY-NC-SA | ❌ | pitch/rate | EN+ZH | ❌ lisensi |
| MaskGCT | ~1B+ | MIT/CC BY-NC (perlu cek ulang) | ❌ dugaan | cloning | EN+ZH | ❌ GPU |
| ChatTTS | ~1B | AGPL/CC BY-NC | ❌ | prosodi dialog | EN+ZH | ❌ lisensi |

## Uji nyata di VM (2026-12-20)

| Engine | Load | RTF hangat | Peak RSS | Whisper base.en |
|---|---|---|---|---|
| Pocket TTS alba/marius | 39,7 dtk (incl. unduh) | 0,67–0,76 | 1.080 MB | persis |
| Kokoro am_michael/puck/af_heart | 5,9 dtk | 2,21–3,10 | 551 MB | persis (michael: "Weight" utk "Wait") |
| KittenTTS nano | 3,1 dtk | 0,45 | 187 MB | persis, ada artefak "ugh" di varian kaget |
| Piper en_US-joe-medium | termasuk di total | ~0,55 total | tidak diukur | tidak diukur |

Catatan: RTF Kokoro terukur saat CPU berbagi proses install lain;
angka relatif antar-engine tetap indikatif, bukan benchmark bersih.
Kualitas natural tidak bisa dinilai dari angka — dengarkan MP3 sampel.

## Sumber utama

- https://huggingface.co/hexgrad/Kokoro-82M/blob/main/README.md
- https://huggingface.co/ResembleAI/chatterbox-nano/blob/main/README.md
- https://www.socialvik.com/blog/chatterbox-tts-cpu-commercial-use
- https://huggingface.co/kyutai/pocket-tts/blob/main/README.md
- https://huggingface.co/neuphonic/neutts-air/blob/main/README.md
- https://github.com/KittenML/KittenTTS
- https://raw.githubusercontent.com/OHF-Voice/piper1-gpl/main/docs/LICENSING.md
- https://voiceen.com/post/open-source-tts-commercial-licenses
- https://www.beam.cloud/blog/open-source-tts
- https://quantacloud.net/guides/open-source-tts-models

Ringkasan lisensi bukan nasihat hukum; cek ulang model card sebelum produksi.

## Addendum riset kelompok kedua (2026-12-20)

- MaskGCT weights terkonfirmasi CC-BY-NC-4.0 — gugur komersial.
- Orpheus/Sesame/TADA mewarisi syarat Llama 3.2 Community (atribusi
  "Built with Llama") di balik klaim Apache — bukan Apache murni.
- Qwen3-TTS benar ada (rilis 22 Jan 2026, Apache-2.0, cloning 3 dtk);
  RTF CPU pihak ketiga 3,07 di 4 vCPU untuk 0,6B int8; instruksi emosi
  hanya varian 1,7B. Di VM ini batch lambat.
- VoxCPM2 (2B, Apache-2.0) satu-satunya Apache bersih yang mendukung
  Bahasa Indonesia, tetapi kelas GPU (~8 GB VRAM).
- GPT-SoVITS v2ProPlus MIT, cloning 5 dtk/fine-tune 1 menit per karakter,
  RTF 0,526 di CPU M4 (pihak resmi); dependensi WebUI berat, belum teruji VM.
- OpenVoice V2 + MeloTTS MIT: preset style cheerful/sad/angry/whispering/
  shouting/terrified + cloning timbre; dependensi beku lama, kualitas
  di bawah model 2025.
- ZONOS3-Mini (800M total/100M aktif MoE, Apache-2.0, rilis Nov 2026)
  klaim realtime CPU + steering emosi; sangat baru, belum terverifikasi.
- CosyVoice3 CPU 6-core RTF ~4,3 (pihak ketiga) — terlalu lambat di sini.
- Dialog satu-pass hanya Dia/Dia2 (GPU) di kelas lisensi bersih;
  praktik VM: sintesis per baris per karakter, susun di mixing.
