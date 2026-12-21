#!/usr/bin/env python3
"""Gate balance stem + perlakuan diegetik per sumber (bible cerpung).

Dialog paling depan: stem musik/SFX/ambience RMS >=6 dB di bawah dialog
dan peak tidak melampaui peak dialog. Radio diegetik wajib band lebih
sempit dari suara langsung (spectral rolloff 95% radio < langsung).

Pakai:
  python3 scripts/cerpung-audio-stem-gate.py --dialog dlg.m4a \
      --music mus.m4a --sfx sfx.m4a --ambience amb.m4a \
      [--radio radio.m4a --direct direct.m4a]
Tanpa dialog (proof ambience saja): --ambience-only amb.m4a
(ambience harus <= -18 LUFS agar tidak pernah menyaingi dialog)."""
import argparse, json, subprocess, sys

def probe_stats(path):
    out = subprocess.run(
        ["ffmpeg", "-i", path, "-af", "astats=metadata=1:reset=0,"
         "ametadata=print:key=lavfi.astats.Overall.RMS_level,"
         "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    rms = peak = lufs = None
    for line in out.splitlines():
        if "RMS level dB" in line:
            try: rms = float(line.rsplit(":", 1)[1])
            except ValueError: pass
        if "Peak level dB" in line:
            try: peak = float(line.rsplit(":", 1)[1])
            except ValueError: pass
        if line.strip().startswith("I:") and "LUFS" in line:
            try: lufs = float(line.split("I:")[1].split("LUFS")[0])
            except (ValueError, IndexError): pass
    return rms, peak, lufs

def rolloff95(path):
    """Frekuensi di bawah mana 95% energi spektral berada (numpy+ffmpeg raw)."""
    import numpy as np
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "48000",
         "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    if len(x) < 4800: return None
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    freqs = np.fft.rfftfreq(len(x), 1 / 48000)
    cum = np.cumsum(spec) / max(spec.sum(), 1e-12)
    return float(freqs[np.searchsorted(cum, 0.95)])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dialog"); ap.add_argument("--music")
    ap.add_argument("--sfx"); ap.add_argument("--ambience")
    ap.add_argument("--radio"); ap.add_argument("--direct")
    ap.add_argument("--ambience-only")
    a = ap.parse_args()
    ok = True
    if a.ambience_only:
        rms, peak, lufs = probe_stats(a.ambience_only)
        print(f"ambience-only RMS={rms:.1f}dB peak={peak:.1f}dB LUFS={lufs}")
        good = lufs is not None and lufs <= -18
        print(("PASS" if good else "FAIL") + " ambience <= -18 LUFS (di bawah dialog)")
        return 0 if good else 1
    if not a.dialog:
        print("FAIL --dialog wajib (atau --ambience-only)"); return 1
    drms, dpeak, dlufs = probe_stats(a.dialog)
    print(f"dialog RMS={drms:.1f}dB peak={dpeak:.1f}dB LUFS={dlufs}")
    for name in ("music", "sfx", "ambience"):
        path = getattr(a, name)
        if not path: continue
        rms, peak, lufs = probe_stats(path)
        good = rms <= drms - 6 and peak <= dpeak
        ok &= good
        print(f"{name} RMS={rms:.1f}dB ({rms-drms:+.1f} vs dialog) peak={peak:.1f}dB "
              f"LUFS={lufs} -> " + ("PASS" if good else "FAIL >=6dB di bawah dialog & peak<=dialog"))
    if a.radio and a.direct:
        rr, rd = rolloff95(a.radio), rolloff95(a.direct)
        good = rr is not None and rd is not None and rr < rd * 0.7
        ok &= good
        print(f"rolloff95 radio={rr:.0f}Hz direct={rd:.0f}Hz -> " +
              ("PASS" if good else "FAIL radio harus band sempit <70% langsung"))
    print("GATE", "PASS" if ok else "FAIL")
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main())
