#!/usr/bin/env python3
"""Gate pengukuran still cerpung film 3D (proof-of-world kereta malam salju).

Mengukur dari file PNG still di satu folder:
  1. Luma: median, % piksel gelap (<30), % piksel terang (>200).
     Target referensi malam: median 36-71, >200 hanya 0,1-2,5%.
     FAIL keras hanya bila median di luar 20-120.
  2. Fraksi bidang flat: % piksel yang neighborhood 5x5-nya nyaris
     seragam (std < 2). Target <=15% (PASS/WARN, tidak pernah FAIL keras;
     metode ini kasar untuk gradien halus).
  3. Fraksi warna hangat (R>150 dan R>B+40) vs biru dingin (B>R+20).
     Target hangat 2-18% dan biru dominan.
  4. Edge density: Sobel sederhana (numpy), % piksel dengan magnitudo
     gradien > 50, plus magnitudo rata-rata. Proksi detail, info saja.
  5. Parallax diferensial: bila ada pasangan parallax-a.png dan
     parallax-b.png, geseran horizontal median per pita vertikal
     (atas/tengah/bawah) via phase correlation per strip.
     Target rasio geseran bawah:atas >= 3x. Tanpa pasangan: SKIP.

Pakai:
  python3 scripts/cerpung-film3d-gate.py <folder-still> [--json]

Exit code 0 bila tidak ada FAIL keras, 1 bila ada, 2 bila argumen/folder
tidak valid atau tidak ada PNG.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# Target / ambang
LUMA_MEDIAN_TARGET = (36.0, 71.0)   # referensi malam
LUMA_MEDIAN_HARD = (20.0, 120.0)    # di luar ini = FAIL keras
BRIGHT_TARGET = (0.1, 2.5)          # % piksel luma > 200
DARK_WARN_PCT = 75.0                # % piksel luma < 30; heuristik crushed-black
FLAT_TARGET_PCT = 15.0              # % bidang flat
FLAT_STD_MAX = 2.0                  # std neighborhood 5x5
WARM_TARGET = (2.0, 18.0)           # % piksel hangat
EDGE_MAG_THRESHOLD = 50.0           # magnitudo Sobel (skala luma 0-255)
PARALLAX_RATIO_TARGET = 3.0         # geseran bawah : atas
PARALLAX_SUBSTRIPS = 4              # strip phase-correlation per pita


def load_rgb(path):
    with Image.open(path) as im:
        return np.asarray(im.convert("RGB"), dtype=np.float64)


def luma(rgb):
    # ITU-R BT.709
    return rgb @ np.array([0.2126, 0.7152, 0.0722])


def flat_fraction_pct(gray):
    """% piksel dengan std neighborhood 5x5 < FLAT_STD_MAX.

    Box filter via integral image (summed-area table), padding reflect
    2 piksel supaya jendela selalu 5x5 penuh.
    """
    padded = np.pad(gray, 2, mode="reflect")

    def box_sum(a):
        integral = np.zeros((a.shape[0] + 1, a.shape[1] + 1), dtype=np.float64)
        integral[1:, 1:] = np.cumsum(np.cumsum(a, axis=0), axis=1)
        # jendela 5x5 untuk tiap piksel asli: baris [i, i+5), kolom [j, j+5)
        return (integral[5:, 5:] - integral[:-5, 5:]
                - integral[5:, :-5] + integral[:-5, :-5])

    n = 25.0
    mean = box_sum(padded) / n
    var = box_sum(padded * padded) / n - mean * mean
    std = np.sqrt(np.maximum(var, 0.0))
    return float(np.mean(std < FLAT_STD_MAX) * 100.0)


def edge_stats(gray):
    """Sobel via geseran array; kembalikan (edge density %, magnitudo rata-rata)."""
    p = np.pad(gray, 1, mode="reflect")
    gx = ((p[:-2, 2:] + 2.0 * p[1:-1, 2:] + p[2:, 2:])
          - (p[:-2, :-2] + 2.0 * p[1:-1, :-2] + p[2:, :-2]))
    gy = ((p[2:, :-2] + 2.0 * p[2:, 1:-1] + p[2:, 2:])
          - (p[:-2, :-2] + 2.0 * p[:-2, 1:-1] + p[:-2, 2:]))
    mag = np.hypot(gx, gy)
    return float(np.mean(mag > EDGE_MAG_THRESHOLD) * 100.0), float(np.mean(mag))


def measure_still(path):
    rgb = load_rgb(path)
    gray = luma(rgb)
    r, b = rgb[..., 0], rgb[..., 2]
    edge_pct, edge_mean = edge_stats(gray)
    return {
        "file": path.name,
        "width": int(rgb.shape[1]),
        "height": int(rgb.shape[0]),
        "luma_median": float(np.median(gray)),
        "dark_pct": float(np.mean(gray < 30.0) * 100.0),
        "bright_pct": float(np.mean(gray > 200.0) * 100.0),
        "flat_pct": flat_fraction_pct(gray),
        "warm_pct": float(np.mean((r > 150.0) & (r > b + 40.0)) * 100.0),
        "blue_pct": float(np.mean(b > r + 20.0) * 100.0),
        "edge_pct": edge_pct,
        "edge_mean_mag": edge_mean,
    }


def judge(m):
    """Kembalikan (status, daftar catatan). FAIL hanya untuk luma keras."""
    notes = []
    status = "PASS"
    lo, hi = LUMA_MEDIAN_HARD
    if not lo <= m["luma_median"] <= hi:
        status = "FAIL"
        notes.append(f"luma median {m['luma_median']:.1f} di luar {lo:.0f}-{hi:.0f}")
    elif not LUMA_MEDIAN_TARGET[0] <= m["luma_median"] <= LUMA_MEDIAN_TARGET[1]:
        status = "WARN"
        notes.append(
            f"luma median {m['luma_median']:.1f} di luar target malam "
            f"{LUMA_MEDIAN_TARGET[0]:.0f}-{LUMA_MEDIAN_TARGET[1]:.0f}")
    if not BRIGHT_TARGET[0] <= m["bright_pct"] <= BRIGHT_TARGET[1]:
        if status == "PASS":
            status = "WARN"
        notes.append(
            f"terang>200 {m['bright_pct']:.2f}% di luar "
            f"{BRIGHT_TARGET[0]}-{BRIGHT_TARGET[1]}%")
    if m["dark_pct"] > DARK_WARN_PCT:
        if status == "PASS":
            status = "WARN"
        notes.append(f"gelap<30 {m['dark_pct']:.1f}% > {DARK_WARN_PCT:.0f}% (crushed?)")
    if m["flat_pct"] > FLAT_TARGET_PCT:
        if status == "PASS":
            status = "WARN"
        notes.append(f"flat {m['flat_pct']:.1f}% > {FLAT_TARGET_PCT:.0f}%")
    if not WARM_TARGET[0] <= m["warm_pct"] <= WARM_TARGET[1]:
        if status == "PASS":
            status = "WARN"
        notes.append(
            f"hangat {m['warm_pct']:.1f}% di luar "
            f"{WARM_TARGET[0]:.0f}-{WARM_TARGET[1]:.0f}%")
    if m["blue_pct"] <= m["warm_pct"]:
        if status == "PASS":
            status = "WARN"
        notes.append(f"biru {m['blue_pct']:.1f}% tidak dominan atas hangat")
    return status, notes


def phase_correlation_dx(a, b):
    """Geseran horizontal b relatif terhadap a (piksel, subpiksel parabola).

    Phase correlation FFT dengan jendela Hann. Positif = isi b bergeser
    ke kanan dibanding a.
    """
    h, w = a.shape
    win = np.outer(np.hanning(h), np.hanning(w))
    fa = np.fft.fft2((a - a.mean()) * win)
    fb = np.fft.fft2((b - b.mean()) * win)
    cross = fb * np.conj(fa)
    cross /= np.abs(cross) + 1e-12
    corr = np.fft.ifft2(cross).real
    peak_y, peak_x = np.unravel_index(np.argmax(corr), corr.shape)

    def parabolic(c_minus, c0, c_plus):
        denom = c_minus - 2.0 * c0 + c_plus
        if denom == 0:
            return 0.0
        return float(np.clip(0.5 * (c_minus - c_plus) / denom, -1.0, 1.0))

    dx = peak_x + parabolic(corr[peak_y, (peak_x - 1) % w],
                            corr[peak_y, peak_x],
                            corr[peak_y, (peak_x + 1) % w])
    if dx > w / 2:
        dx -= w
    return float(dx)


def measure_parallax(folder):
    """None bila pasangan tidak ada; selain itu dict hasil per pita."""
    pa, pb = folder / "parallax-a.png", folder / "parallax-b.png"
    if not (pa.is_file() and pb.is_file()):
        return None
    ga, gb = luma(load_rgb(pa)), luma(load_rgb(pb))
    if ga.shape != gb.shape:
        return {"error": f"ukuran beda: a={ga.shape[::-1]} b={gb.shape[::-1]}"}
    h = ga.shape[0]
    bands = {}
    for name, (y0, y1) in {
        "atas": (0, h // 3),
        "tengah": (h // 3, 2 * h // 3),
        "bawah": (2 * h // 3, h),
    }.items():
        edges = np.linspace(y0, y1, PARALLAX_SUBSTRIPS + 1).astype(int)
        dxs = [phase_correlation_dx(ga[edges[i]:edges[i + 1]],
                                    gb[edges[i]:edges[i + 1]])
               for i in range(PARALLAX_SUBSTRIPS)
               if edges[i + 1] - edges[i] >= 8]
        bands[name] = {"dx_median": float(np.median(dxs)),
                       "dx_strips": [round(d, 2) for d in dxs]}
    top = abs(bands["atas"]["dx_median"])
    bottom = abs(bands["bawah"]["dx_median"])
    ratio = bottom / top if top >= 0.5 else None  # atas ~0: rasio tak bermakna
    return {"bands": bands, "ratio_bawah_atas": ratio}


def main(argv):
    args = [a for a in argv[1:] if a != "--json"]
    as_json = "--json" in argv[1:]
    if len(args) != 1:
        print(__doc__.strip().split("Pakai:")[1].strip(), file=sys.stderr)
        return 2
    folder = Path(args[0])
    if not folder.is_dir():
        print(f"folder tidak ada: {folder}", file=sys.stderr)
        return 2
    pngs = sorted(folder.glob("*.png"))
    if not pngs:
        print(f"tidak ada PNG di {folder}", file=sys.stderr)
        return 2

    results = []
    for path in pngs:
        m = measure_still(path)
        m["status"], m["notes"] = judge(m)
        results.append(m)
    parallax = measure_parallax(folder)

    counts = {s: sum(1 for m in results if m["status"] == s)
              for s in ("PASS", "WARN", "FAIL")}
    parallax_status = "SKIP"
    if parallax is not None:
        if "error" in parallax:
            parallax_status = "WARN"
        elif parallax["ratio_bawah_atas"] is None:
            parallax_status = "WARN"  # geseran atas ~0, rasio tak terukur
        elif parallax["ratio_bawah_atas"] >= PARALLAX_RATIO_TARGET:
            parallax_status = "PASS"
        else:
            parallax_status = "WARN"

    if as_json:
        print(json.dumps({
            "folder": str(folder), "stills": results,
            "parallax": parallax, "parallax_status": parallax_status,
            "summary": counts,
        }, indent=2))
    else:
        print(f"Gate still cerpung film3d — {folder} ({len(results)} PNG)")
        header = (f"{'file':<24} {'lumaMed':>7} {'gelap%':>7} {'terang%':>8} "
                  f"{'flat%':>6} {'hangat%':>8} {'biru%':>6} {'edge%':>6} "
                  f"{'edgeMag':>8}  status")
        print(header)
        print("-" * len(header))
        for m in results:
            print(f"{m['file']:<24} {m['luma_median']:>7.1f} {m['dark_pct']:>7.1f} "
                  f"{m['bright_pct']:>8.2f} {m['flat_pct']:>6.1f} "
                  f"{m['warm_pct']:>8.1f} {m['blue_pct']:>6.1f} "
                  f"{m['edge_pct']:>6.1f} {m['edge_mean_mag']:>8.1f}  {m['status']}")
            for note in m["notes"]:
                print(f"{'':<24}   ! {note}")
        print()
        if parallax is None:
            print("Parallax: SKIP (parallax-a.png/parallax-b.png tidak ada)")
        elif "error" in parallax:
            print(f"Parallax: WARN ({parallax['error']})")
        else:
            for name in ("atas", "tengah", "bawah"):
                band = parallax["bands"][name]
                print(f"Parallax {name:<6} dx median {band['dx_median']:+.2f}px "
                      f"(strip: {band['dx_strips']})")
            ratio = parallax["ratio_bawah_atas"]
            ratio_txt = f"{ratio:.2f}x" if ratio is not None else "tak terukur (atas ~0px)"
            print(f"Parallax rasio bawah:atas {ratio_txt} "
                  f"(target >={PARALLAX_RATIO_TARGET:.0f}x) — {parallax_status}")
        print(f"\nRingkasan: PASS {counts['PASS']}  WARN {counts['WARN']}  "
              f"FAIL {counts['FAIL']}  | parallax {parallax_status}")

    return 1 if counts["FAIL"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
