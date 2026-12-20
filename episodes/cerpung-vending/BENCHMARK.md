# Benchmark — The $1,000,000 Vending Machine (48s, naskah BARU)

Aturan user: tiap uji naskah baru. Durasi 48 dtk, hook paradoks
"penny" @0,32 dtk tanpa sapaan, payoff display flip $0.01->$1,000
pada kata "thousand", akhir koin terakhir + $999.99 DUE + pancingan
komentar "Would you spend it?" + loop framing insert hook.

## Audio: ElevenLabs dipilih atas Kokoro (izin user, API langsung)
- Casting: MAYA Jessica (F0 210 Hz), BEN Liam (155 Hz tenor muda),
  CEO Brian (125 Hz). Register MAYA>BEN>CEO terukur.
- Emosi (rentang F0 p10-p90): EL 8,7/12,8/14,5 semitone vs Kokoro
  7,2/8,8/8,7 — EL jelas lebih beremosi. Verbatim whisper EL 96%
  vs Kokoro 97% (keduanya >=95%). EL dipakai.
- Master: -14,00 LUFS-I, TP -1,63 dBTP, **LRA 7,50 LU** (target >=3,5).
- Caption 98 kata whisper + envelope VO asli; highlight accent.

## Visual vs pachinko / e6 / TV Return
| Sumbu | Vending | Pembanding |
|---|---|---|
| Shot | 36 shot/48dtk (1,33dtk) + reframing kontinu tiap shot | pachinko 36/64,3; e6 beat 2,1dtk |
| CU kepala | min 48,1% lebar frame | pachinko ~45%; TV Return 26% |
| Caption | (540,1620)=84,4%, 1 kata statis | pachinko 83-87%; TV Return 58% |
| Value still | mean ~178 (wide 195, insert 164-194) | pachinko 176; TV Return 124 |
| Oklusi queue | maks <=8% frame/extra, hanya wide/medium, di belakang | TV Return crowd 20-25% FG |
| Reveal | kontrak@12,9 invoice@24,4 $1,000@32,15 DUE@45,4 ter-gate | TV Return banner bocor frame 0 |
| Dunia | 1 break room koheren: mesin landmark, jendela, meja, pintu, kopi, water cooler, office map, antrean rope | e6 peta zona |
| Kamera | tidak diam: push+drift tiap shot, cut match-on-action | e6 long-take (kita tetap cut rapat audit pachinko) |
| Akting | siku 3-segmen lag+overshoot (std 0,44-0,83), viseme 4 bentuk, morph ekspresi, eyeline keyframe | overnight research |

Gate: `node scripts/cerpung-vending-gate.mjs` PASS (data+bbox),
`episodes/cerpung-vending/gate.py` PASS (audio). Still dicek mata
sebelum render: hook/CU/antrean/kontrak/CEO/payoff/koin/DUE;
perbaikan dari still: insert ditarik mundur, CEO tidak terpotong,
flip payoff tepat kata thousand, kaca tidak menimpa display,
queue tidak photobomb CU.

Sisa jujur: caption di CU menimpa torso (zona 84% memang badan di
CU; tidak menimpa wajah/signage cerita), insert display latar gelap
menaikkan piksel gelap lokal, extras antrean sederhana, belum ada
turnaround profil penuh (OTS belakang-3/4 saja), frame-diff final
diukur sesudah render.
