# core — fondasi bersama semua gaya

- `gates/` scanner pra-render + gate file final (Python, tanpa dependensi berat).
  `gate_v2.py` = gate standar v2 Under America (area kosong bawah, gerakan
  akhir, loop isi, pace, verbatim payoff/CTA, dinamika audio, encode, still
  label safe-margin); lihat `styles/under-america/UPGRADE-V2.md`.
- `audio/PIPER.md` resep suara lokal Piper TTS + atribusi.
- Hukum deterministik dan kualitas: lihat `../DIRECTOR.md`.
- Kode render bersama ada di `../src/` (Remotion + Three.js); scene per gaya
  di `../src/scenes/`, didaftarkan di `../src/Root.tsx`.
