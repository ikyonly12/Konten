# Audio — Piper TTS lokal

- Mesin: Piper TTS 1.9.2 (open source, MIT), jalan lokal, bukan ElevenLabs.
- Model suara episode invisible-river: `en_US-libritts_r-medium`, speaker 390,
  dipilih/disesuaikan dengan naskah (uji beberapa kandidat, ukur WER).
- Data latih LibriTTS-R berlisensi CC BY 4.0: atribusi wajib di kredit
  deskripsi + pinned comment. Teks atribusi siap pakai: `LICENSES/LibriTTS-R.md`.
- Master audio episode disimpan `public/<episode>-master.m4a.b64` (base64 teks);
  workflow render mendekodenya lalu me-mux ke MP4 final.
- Target master -14 LUFS, TP <= -1.5 dBTP, dialog di atas musik ducking.
