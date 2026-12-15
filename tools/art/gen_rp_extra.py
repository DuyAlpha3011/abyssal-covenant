#!/usr/bin/env python3
"""
Generate additional AbyssalCovenantRP assets:
  - assets/minecraft/textures/gui/options_background.png (16x16 dark chiseled deepslate-sculk)
  - assets/minecraft/textures/environment/moon_phases.png (128x64, 8 blood-tinted 32x32 phases)
  - assets/minecraft/textures/block/sculk.png (16x16)
  - assets/minecraft/textures/block/deepslate.png (16x16)
  - assets/minecraft/textures/block/deepslate_top.png (16x16)
  - assets/minecraft/textures/block/crying_obsidian.png (16x16)
  - assets/minecraft/sounds/music/menu/abyssal_menu.ogg (stereo seamless ~40s ambient loop)
  - assets/minecraft/sounds.json (music.menu override, stream: true)
"""

import json
import pathlib
import numpy as np
import soundfile as sf
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
RP = ROOT / "pack" / "resourcepacks" / "AbyssalCovenantRP"
MC = RP / "assets" / "minecraft"


def gen_options_background():
    # 16x16 dark abyssal chiseled deepslate tile with subtle sculk-teal seam
    rng = np.random.default_rng(2026)
    img = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            base = 18 + int(rng.integers(-3, 4))
            g = base + 3
            b = base + 8
            # Mortar border & subtle inner bevel
            if x in (0, 15) or y in (0, 15):
                img[y, x] = [10, 14, 18, 255]
            elif (x in (3, 12) and 3 <= y <= 12) or (y in (3, 12) and 3 <= x <= 12):
                img[y, x] = [14, 34, 38, 255]
            else:
                img[y, x] = [base, g, b, 255]
    # Faint sculk flecks
    for px, py in [(2, 7), (13, 8), (7, 2), (8, 13)]:
        img[py, px] = [24, 78, 76, 255]
    p = MC / "textures" / "gui" / "options_background.png"
    p.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, "RGBA").save(p, "PNG")


def gen_moon_phases():
    # Delegated to gen_canon_v3.generate_moons() per CONTRACT v2.0.0 §14 (subtle gear-tooth moon)
    from gen_canon_v3 import generate_moons
    generate_moons()


def gen_block_retextures():
    bdir = MC / "textures" / "block"
    bdir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(404)

    # 1) sculk.png (16x16): deep abyssal flesh-stone with bioluminescent teal & rare blood nodes
    sc = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            v = rng.random()
            if v < 0.10:
                sc[y, x] = [68, 212, 194, 255]
            elif v < 0.24:
                sc[y, x] = [22, 118, 114, 255]
            elif v < 0.27:
                sc[y, x] = [108, 22, 34, 255]
            else:
                d = int(rng.integers(8, 19))
                sc[y, x] = [d, d + 4, d + 10, 255]
    Image.fromarray(sc, "RGBA").save(bdir / "sculk.png", "PNG")

    # 2) deepslate.png (16x16): stratified dark slate with micro-veins
    ds = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        band = -4 if (y % 4 == 0) else (3 if (y % 4 == 2) else 0)
        for x in range(16):
            n = int(rng.integers(26, 39)) + band
            ds[y, x] = [n, n + 2, n + 6, 255]
    Image.fromarray(ds, "RGBA").save(bdir / "deepslate.png", "PNG")

    # 3) deepslate_top.png (16x16)
    dst = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            n = int(rng.integers(24, 38))
            if (x + y * 2) % 7 == 0 and rng.random() < 0.35:
                n -= 6
            dst[y, x] = [n, n + 2, n + 6, 255]
    Image.fromarray(dst, "RGBA").save(bdir / "deepslate_top.png", "PNG")

    # 4) crying_obsidian.png (16x16): obsidian with amethyst-crimson weeping cracks
    co = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            n = int(rng.integers(12, 24))
            co[y, x] = [n + 4, n, n + 10, 255]
    for px, py in [(3, 2), (3, 3), (4, 4), (4, 5), (11, 1), (11, 2), (10, 3), (10, 4), (7, 9), (7, 10), (8, 11), (8, 12)]:
        co[py, px] = [146, 68, 198, 255]
    for px, py in [(4, 6), (10, 5), (8, 13)]:
        co[py, px] = [208, 118, 238, 255]
    Image.fromarray(co, "RGBA").save(bdir / "crying_obsidian.png", "PNG")


def gen_menu_music():
    # Seamless ~38.4s dark ambient loop in D minor (75 BPM, 12 bars of 4/4 -> 38.4s)
    sr = 44100
    dur = 38.4
    n = int(dur * sr)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Periodic integer cycles over `dur` so the loop wrap has ZERO click!
    def cycle_freq(target_hz: float) -> float:
        return round(target_hz * dur) / dur

    # Deep drone pad (D2 + A2 + F3 subtle shimmer)
    f_d2 = cycle_freq(73.42)
    f_a2 = cycle_freq(110.00)
    f_f3 = cycle_freq(174.61)
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * (3.0 / dur) * t)
    lfo2 = 0.5 + 0.5 * np.sin(2 * np.pi * (5.0 / dur) * t + 1.2)

    pad_l = (
        0.38 * np.sin(2 * np.pi * f_d2 * t)
        + 0.24 * np.sin(2 * np.pi * f_a2 * t + 0.3) * (0.6 + 0.4 * lfo)
        + 0.14 * np.sin(2 * np.pi * f_f3 * t) * (0.4 + 0.6 * lfo2)
    )
    pad_r = (
        0.38 * np.sin(2 * np.pi * f_d2 * t + 0.08)
        + 0.24 * np.sin(2 * np.pi * f_a2 * t - 0.2) * (0.6 + 0.4 * lfo2)
        + 0.14 * np.sin(2 * np.pi * f_f3 * t + 0.5) * (0.4 + 0.6 * lfo)
    )

    # Melancholic sparse bell/celesta motif in D minor (periodic modulo `dur`)
    motif_notes = [
        (1.6, 293.66, -0.25),   # D4
        (4.8, 349.23, 0.20),    # F4
        (8.0, 329.63, -0.15),   # E4
        (11.2, 220.00, 0.25),   # A3
        (14.4, 293.66, -0.20),  # D4
        (17.6, 440.00, 0.30),   # A4
        (20.8, 415.30, -0.10),  # G#4 (haunting augmented/harmonic tension)
        (24.0, 349.23, 0.15),   # F4
        (27.2, 329.63, -0.25),  # E4
        (30.4, 261.63, 0.20),   # C4
        (33.6, 220.00, -0.10),  # A3
    ]
    mel_l = np.zeros(n)
    mel_r = np.zeros(n)
    for t0, hz, pan in motif_notes:
        dt = (t - t0) % dur
        env = np.exp(-dt * 1.15) * (1.0 - np.exp(-dt * 45.0))
        tone = (0.75 * np.sin(2 * np.pi * hz * dt) + 0.22 * np.sin(2 * np.pi * (hz * 2.0) * dt) * np.exp(-dt * 2.2)) * env * 0.22
        mel_l += tone * (0.5 - 0.4 * pan)
        mel_r += tone * (0.5 + 0.4 * pan)

    # Distant Reality-Engine clockwork heartbeat every 3.2s (12 times in 38.4s)
    ticks = np.zeros(n)
    for k in range(12):
        dt = (t - k * 3.2) % dur
        ticks += np.sin(2 * np.pi * 165.0 * dt) * np.exp(-dt * 24.0) * 0.08

    left = pad_l * 0.55 + mel_l + ticks * 0.8
    right = pad_r * 0.55 + mel_r + ticks * 0.8

    # Gentle stereo ping-pong delay (periodic wrap-around)
    d1 = int(0.35 * sr)
    d2 = int(0.55 * sr)
    left_out = left + 0.32 * np.roll(right, d1) + 0.18 * np.roll(left, d2)
    right_out = right + 0.32 * np.roll(left, d1) + 0.18 * np.roll(right, d2)

    stereo = np.stack([left_out, right_out], axis=-1)
    peak = float(np.max(np.abs(stereo)))
    stereo = (stereo * (0.72 / max(1e-6, peak))).astype(np.float32)

    ogg_path = MC / "sounds" / "music" / "menu" / "abyssal_menu.ogg"
    ogg_path.parent.mkdir(parents=True, exist_ok=True)
    with sf.SoundFile(str(ogg_path), mode="w", samplerate=sr, channels=2, format="OGG", subtype="VORBIS") as f:
        chunk = sr
        for start in range(0, len(stereo), chunk):
            f.write(stereo[start:start + chunk])

    sounds_json = {
        "music.menu": {
            "replace": True,
            "sounds": [
                {
                    "name": "minecraft:music/menu/abyssal_menu",
                    "stream": True
                }
            ]
        }
    }
    sj_path = MC / "sounds.json"
    sj_path.write_text(json.dumps(sounds_json, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main():
    gen_options_background()
    gen_moon_phases()
    gen_block_retextures()
    gen_menu_music()
    print(f"Generated extra RP assets & menu music in {MC}")


if __name__ == "__main__":
    main()
