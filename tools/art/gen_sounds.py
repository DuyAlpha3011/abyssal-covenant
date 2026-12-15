#!/usr/bin/env python3
"""
Synthesize original mono OGG Vorbis sound effects for all 30 CONTRACT v2.0.0 §12.6 events
(21 v1.1 events + 9 new CANON v3 events) plus 2 False Treasure Room dungeon events
(mimic_creak, mimic_ambush) = 32 sound events total,
and write R/pack/kubejs/assets/abyssal/sounds.json (UTF-8 without BOM).
"""

import json
import pathlib
import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOUNDS_DIR = ROOT / "pack" / "kubejs" / "assets" / "abyssal" / "sounds"
SOUNDS_JSON = ROOT / "pack" / "kubejs" / "assets" / "abyssal" / "sounds.json"

SR = 44100


def normalize(x: np.ndarray, peak: float = 0.85) -> np.ndarray:
    m = float(np.max(np.abs(x)))
    if m < 1e-8:
        return x.astype(np.float32)
    return (x * (peak / m)).astype(np.float32)


def fade(x: np.ndarray, in_s: float = 0.02, out_s: float = 0.05) -> np.ndarray:
    y = x.copy()
    n_in = min(len(y), int(in_s * SR))
    n_out = min(len(y), int(out_s * SR))
    if n_in > 0:
        y[:n_in] *= np.linspace(0.0, 1.0, n_in)
    if n_out > 0:
        y[-n_out:] *= np.linspace(1.0, 0.0, n_out)
    return y


def fft_bandpass(sig: np.ndarray, f_lo: float, f_hi: float) -> np.ndarray:
    freqs = np.fft.rfftfreq(len(sig), 1.0 / SR)
    spec = np.fft.rfft(sig)
    # Smooth Gaussian roll-off around [f_lo, f_hi]
    bw = max(40.0, (f_hi - f_lo) * 0.5)
    center = 0.5 * (f_lo + f_hi)
    mask = np.exp(-0.5 * ((freqs - center) / bw) ** 2)
    mask[freqs < 20.0] = 0.0
    return np.fft.irfft(spec * mask, n=len(sig))


def formant_noise(dur: float, formants: list[tuple[float, float, float]], seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    out = np.zeros(n, dtype=np.float64)
    for f0, bw, gain in formants:
        out += gain * fft_bandpass(noise, f0 - bw, f0 + bw)
    return out


def simple_reverb(sig: np.ndarray, delays_ms=(37, 61, 89, 127), decay=0.38) -> np.ndarray:
    out = sig.astype(np.float64).copy()
    for d_ms in delays_ms:
        d = int(SR * d_ms / 1000.0)
        if d < len(out):
            out[d:] += sig[:-d] * decay
            decay *= 0.72
    return out


def write_ogg(rel_name: str, samples: np.ndarray, peak: float = 0.82):
    out_path = SOUNDS_DIR / f"{rel_name}.ogg"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    mono = normalize(fade(samples, 0.015, 0.04), peak=peak)
    assert mono.ndim == 1, f"{rel_name} must be mono!"
    sf.write(str(out_path), mono, SR, format="OGG", subtype="VORBIS")


def gen_whisper(act: int, var: int) -> np.ndarray:
    rng = np.random.default_rng(100 * act + var)
    dur = {1: 2.2, 2: 2.6, 3: 3.1, 4: 3.6}[act]
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Syllable-like amplitude envelope (3-4 breathy pulses)
    env = np.zeros(n)
    pulses = 3 + (var % 2)
    for p in range(pulses):
        c = dur * (0.18 + 0.64 * (p / max(1, pulses - 1)))
        w = 0.14 + 0.05 * rng.random()
        env += np.exp(-0.5 * ((t - c) / w) ** 2) * (0.65 + 0.35 * rng.random())

    # Formant-shaped breath noise
    shift = 1.0 - 0.12 * (act - 1) + 0.06 * (var - 1)
    f_list = [(650 * shift, 140, 1.0), (1450 * shift, 240, 0.8), (2600 * shift, 350, 0.45)]
    breath = formant_noise(dur, f_list, seed=500 + act * 10 + var) * env

    if act == 2:
        # Fractured dual-voice + faint metallic chime undertone
        breath2 = formant_noise(dur, [(820, 180, 0.7), (1950, 220, 0.5)], seed=700 + var)
        breath2 = np.roll(breath2, int(0.04 * SR)) * env * 0.7
        chime = np.sin(2 * np.pi * (880 + 40 * var) * t) * np.exp(-t * 1.4) * 0.08
        breath = breath + breath2 + chime
    elif act == 3:
        # Deep resonant sub-bass + distorted Vaelith syllable resonance
        sub = np.sin(2 * np.pi * (54 + 4 * np.sin(2 * np.pi * 1.2 * t)) * t) * env * 0.42
        breath = np.tanh(breath * 1.5) * 0.65 + sub
    elif act == 4:
        # Choir-like hollow hum + rhythmic clockwork tick
        hum = (np.sin(2 * np.pi * 110 * t) * 0.25 + np.sin(2 * np.pi * 164.8 * t) * 0.18) * env
        ticks = np.zeros(n)
        for k in range(int(dur * 2)):
            idx = int((0.25 + k * 0.5) * SR)
            if idx + 800 < n:
                tt = np.arange(800) / SR
                ticks[idx:idx + 800] += np.sin(2 * np.pi * 1400 * tt) * np.exp(-tt * 45.0) * 0.28
        breath = breath * 0.65 + hum + ticks

    return simple_reverb(breath, delays_ms=(43, 83, 149), decay=0.35)


def gen_heartbeat(var: int) -> np.ndarray:
    dur = 1.65
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    out = np.zeros(n)
    beats = [(0.12, 58.0, 1.0), (0.42 + 0.04 * var, 48.0, 0.72)]
    for bt, f0, amp in beats:
        dt = np.maximum(0.0, t - bt)
        mask = (t >= bt).astype(float)
        freq = f0 * (1.0 + 0.5 * np.exp(-dt * 28.0))
        thump = np.sin(2 * np.pi * freq * dt) * np.exp(-dt * 12.0) * mask
        # Muffled sub-chest air
        sub = np.sin(2 * np.pi * 34.0 * dt) * np.exp(-dt * 7.5) * mask * 0.6
        out += amp * (thump + sub)
    return simple_reverb(out, delays_ms=(31, 67), decay=0.22)


def gen_sting(var: int) -> np.ndarray:
    dur = 2.0
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    f_base = 110.0 + 18.0 * var
    # Dissonant scraped metal/string cluster
    ratios = [1.0, 1.06, 1.414, 2.73, 4.11]
    sig = np.zeros(n)
    for r in ratios:
        mod = np.sin(2 * np.pi * (f_base * r + 3.5 * np.sin(2 * np.pi * 6.0 * t)) * t)
        sig += mod * np.exp(-t * (1.2 + 0.3 * r))
    noise = formant_noise(dur, [(900, 350, 0.6), (2400, 500, 0.4)], seed=310 + var)
    env = np.exp(-t * 2.2) * (1.0 - np.exp(-t * 90.0))
    return simple_reverb((sig * 0.55 + noise * 0.35) * env, delays_ms=(47, 97, 173), decay=0.45)


def gen_vaelith_chant(var: int) -> np.ndarray:
    dur = 2.0
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    f0 = 98.0 if var == 0 else 87.3
    # Rich saw-like vocal buzz filtered through moving vowel formants
    voice = sum((1.0 / k) * np.sin(2 * np.pi * f0 * k * t) for k in range(1, 10))
    f_sig = fft_bandpass(voice, 350, 1100)
    # Reversed swell into sharp cut + reverb tail
    swell = (t / dur) ** 1.8 * (t < 1.35) + np.exp(-(t - 1.35) * 4.5) * (t >= 1.35)
    breath = formant_noise(dur, [(520, 120, 0.5), (1200, 200, 0.4)], seed=420 + var)
    raw = (f_sig * 0.7 + breath * 0.3) * swell
    return simple_reverb(raw, delays_ms=(53, 113, 191), decay=0.48)


def gen_bell(freqs: list[float], dur: float, dissonant: bool = False) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    sig = np.zeros(n)
    for idx, f in enumerate(freqs):
        decay = 1.1 + 0.5 * idx
        sig += (1.0 / (1.0 + 0.4 * idx)) * np.sin(2 * np.pi * f * t) * np.exp(-t * decay)
    if dissonant:
        hiss = formant_noise(dur, [(2200, 600, 0.5)], seed=888) * np.exp(-t * 2.5)
        sig = np.tanh(sig * 1.4) + hiss * 0.5
    # Initial striker transient
    click = np.exp(-t * 160.0) * np.sin(2 * np.pi * 1800 * t) * 0.45
    return simple_reverb(sig + click, delays_ms=(41, 89, 157), decay=0.4)


def gen_covenant_seal() -> np.ndarray:
    dur = 1.8
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Heavy stone/iron impact + wax sizzle
    impact_f = 95.0 * (1.0 + 1.8 * np.exp(-t * 35.0))
    boom = np.sin(2 * np.pi * impact_f * t) * np.exp(-t * 3.8)
    clang = (np.sin(2 * np.pi * 420 * t) + 0.6 * np.sin(2 * np.pi * 695 * t)) * np.exp(-t * 8.0) * 0.4
    sizzle = formant_noise(dur, [(3200, 900, 0.5)], seed=99) * np.exp(-t * 5.0) * (t > 0.05)
    return simple_reverb(boom + clang + sizzle, delays_ms=(49, 103), decay=0.42)


def gen_engine_tick(var: int) -> np.ndarray:
    dur = 1.2
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Colossal brass clockwork escapement tick
    f1 = 540.0 + var * 35.0
    tick = (
        np.sin(2 * np.pi * f1 * t) * np.exp(-t * 45.0)
        + 0.7 * np.sin(2 * np.pi * 1280 * t) * np.exp(-t * 85.0)
        + 0.8 * np.sin(2 * np.pi * 72 * t) * np.exp(-t * 16.0)
    )
    return simple_reverb(tick, delays_ms=(61, 131, 211), decay=0.45)


def gen_engine_overload() -> np.ndarray:
    dur = 3.2
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Grinding gear screech + steam release
    screech_f = 320.0 + 180.0 * np.sin(2 * np.pi * 3.5 * t) + 90.0 * (t / dur)
    grind = np.tanh(3.0 * np.sin(2 * np.pi * screech_f * t)) * np.exp(-np.maximum(0.0, t - 1.5) * 1.4) * 0.55
    steam = formant_noise(dur, [(2400, 1200, 0.8), (4800, 1400, 0.5)], seed=666)
    steam *= np.clip((t - 0.6) * 2.0, 0.0, 1.0) * np.exp(-np.maximum(0.0, t - 1.2) * 1.1)
    rumble = np.sin(2 * np.pi * 48 * t) * 0.5
    return simple_reverb(grind + steam + rumble, delays_ms=(37, 79, 149), decay=0.4)


def gen_boss_fire() -> np.ndarray:
    dur = 3.2
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    roar = formant_noise(dur, [(180, 90, 1.0), (420, 160, 0.7)], seed=1001)
    horn = sum((1.0 / k) * np.sin(2 * np.pi * 73.4 * k * t) for k in range(1, 7))
    horn = fft_bandpass(horn, 120, 650)
    env = np.sin(np.pi * np.clip(t / dur, 0.0, 1.0)) ** 0.7
    return simple_reverb((roar * 0.65 + horn * 0.65) * env, delays_ms=(55, 117, 199), decay=0.48)


def gen_boss_void() -> np.ndarray:
    dur = 3.4
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Spatial tear FM sweep + sub drone
    fm = np.sin(2 * np.pi * (46.0 + 35.0 * np.exp(-t * 2.5)) * t + 3.0 * np.sin(2 * np.pi * 11.0 * t))
    airy = formant_noise(dur, [(1100, 350, 0.6), (2900, 500, 0.4)], seed=1002)
    env = (1.0 - np.exp(-t * 6.0)) * np.exp(-np.maximum(0.0, t - 1.0) * 0.85)
    return simple_reverb((fm * 0.75 + airy * 0.4) * env, delays_ms=(67, 139, 241), decay=0.55)


def gen_boss_tide() -> np.ndarray:
    dur = 3.5
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    groan = np.sin(2 * np.pi * (42.0 - 8.0 * (t / dur)) * t) * 0.7
    water = formant_noise(dur, [(220, 110, 0.8), (520, 160, 0.5)], seed=1003)
    bell = gen_bell([293.6, 440.0, 587.3], dur, dissonant=False) * 0.35
    env = np.sin(np.pi * np.clip(t / dur, 0.0, 1.0)) ** 0.6
    return simple_reverb((groan + water * 0.6) * env + bell, delays_ms=(73, 151, 251), decay=0.5)


def gen_boss_frost() -> np.ndarray:
    dur = 3.0
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    wind = formant_noise(dur, [(540, 180, 0.8), (1350, 300, 0.5)], seed=1004)
    # Glacier cracks
    rng = np.random.default_rng(1005)
    cracks = np.zeros(n)
    for ct in [0.15, 0.48, 0.92, 1.35]:
        idx = int(ct * SR)
        if idx + 1500 < n:
            tt = np.arange(1500) / SR
            cracks[idx:idx + 1500] += rng.standard_normal(1500) * np.exp(-tt * 32.0) * 0.9
    env = np.exp(-np.maximum(0.0, t - 0.8) * 1.0)
    return simple_reverb((wind * 0.55 + cracks * 0.75) * env, delays_ms=(47, 101, 181), decay=0.45)


def gen_lexicon_unlock() -> np.ndarray:
    dur = 3.0
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    notes = [392.0, 493.88, 587.33, 783.99]
    chime = np.zeros(n)
    for i, f in enumerate(notes):
        dt = np.maximum(0.0, t - i * 0.16)
        m = (t >= i * 0.16).astype(float)
        chime += np.sin(2 * np.pi * f * dt) * np.exp(-dt * 1.4) * m * 0.45
    rev = chime[::-1] * 0.25
    return simple_reverb(chime + rev, delays_ms=(53, 107, 179), decay=0.5)


def gen_ending_requiem() -> np.ndarray:
    dur = 8.0
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # D minor somber pipe-organ & bell chord (D2, A2, F3, A3, C4)
    chord = [73.42, 110.0, 174.61, 220.0, 261.63]
    organ = np.zeros(n)
    for idx, f in enumerate(chord):
        organ += (0.9 / (1 + 0.25 * idx)) * np.sin(2 * np.pi * f * t)
        organ += 0.25 * np.sin(2 * np.pi * (f * 2.0) * t)
    organ = fft_bandpass(organ, 60, 1400)
    bell = gen_bell([293.66, 440.0, 523.25], dur, dissonant=False) * 0.3
    env = np.clip(t / 0.8, 0.0, 1.0) * np.exp(-np.maximum(0.0, t - 3.0) * 0.45)
    return simple_reverb(organ * env * 0.65 + bell, delays_ms=(67, 137, 239), decay=0.52)


def gen_footstep(var: int) -> np.ndarray:
    dur = 0.45
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    grit = formant_noise(dur, [(420 + 60 * var, 250, 0.8), (1200, 450, 0.5)], seed=200 + var)
    thud = np.sin(2 * np.pi * (82 + 8 * var) * t) * np.exp(-t * 28.0)
    return simple_reverb(grit * np.exp(-t * 24.0) * 0.6 + thud * 0.8, delays_ms=(29, 59), decay=0.3)


def gen_breathing(var: int) -> np.ndarray:
    dur = 2.4
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    inhale = np.exp(-0.5 * ((t - 0.65) / 0.28) ** 2)
    exhale = np.exp(-0.5 * ((t - 1.65) / 0.34) ** 2) * 0.8
    b_in = formant_noise(dur, [(780, 220, 0.7), (1850, 300, 0.4)], seed=300 + var) * inhale
    b_out = formant_noise(dur, [(580, 180, 0.8), (1400, 260, 0.5)], seed=350 + var) * exhale
    return simple_reverb(b_in + b_out, delays_ms=(33, 71), decay=0.25)


# ---------------------------------------------------------------------------
# CONTRACT v2.0.0 §12.6 — 9 New CANON v3 Sound Events (mono 44.1 kHz OGG)
# ---------------------------------------------------------------------------

def _single_bronze_toll(dur: float, f0: float, detune: float = 1.0, hot_shimmer: bool = False) -> np.ndarray:
    """Realistic cast-bronze bell strike with inharmonic partials and wooden/iron clapper."""
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Bronze bell partial ratios (hum, prime, minor 3rd tierce, fifth, nominal, upper)
    partials = [
        (0.50, 0.55, 0.65),
        (1.00, 1.00, 0.95),
        (1.188 * detune, 0.68, 1.35),
        (1.506, 0.42, 1.80),
        (2.00 * detune, 0.50, 2.20),
        (2.756, 0.24, 3.10),
        (3.41, 0.14, 4.20),
    ]
    sig = np.zeros(n, dtype=np.float64)
    for ratio, amp, dec in partials:
        sig += amp * np.sin(2 * np.pi * (f0 * ratio) * t) * np.exp(-t * dec)
    # Metallic clapper impact transient
    clapper = (
        np.sin(2 * np.pi * (f0 * 7.2) * t) * np.exp(-t * 110.0) * 0.35
        + np.sin(2 * np.pi * (f0 * 4.5) * t) * np.exp(-t * 55.0) * 0.25
    )
    sig += clapper
    if hot_shimmer:
        # Subtle heated bronze/engine hiss shimmer for heat warning bell
        shimmer = formant_noise(dur, [(1650, 420, 0.45), (3200, 650, 0.25)], seed=2071)
        sig += shimmer * np.exp(-t * 1.6) * 0.32
    return sig


def gen_bell_opening() -> np.ndarray:
    """8 slow solemn bronze tomb tolls in the dark (CONTRACT §11.1 / §12.6)."""
    dur = 11.2
    n = int(dur * SR)
    out = np.zeros(n, dtype=np.float64)
    strike_dur = 2.6
    strike = _single_bronze_toll(strike_dur, f0=155.56)  # Eb3 deep tomb bronze
    s_len = len(strike)
    for k in range(8):
        start = int((0.15 + k * 1.15) * SR)
        end = min(n, start + s_len)
        gain = 0.72 + 0.04 * k  # slightly swelling toward the 8th toll
        out[start:end] += strike[:end - start] * gain
    return simple_reverb(out, delays_ms=(67, 139, 233), decay=0.46)


def gen_bell_self_toll() -> np.ndarray:
    """1 sudden eerie village bell tolling on its own when New Moon enters the village."""
    dur = 4.2
    toll = _single_bronze_toll(dur, f0=233.08, detune=1.018)  # Bb3 slightly eerie detune
    t = np.linspace(0.0, dur, len(toll), endpoint=False)
    # Faint hollow wind stillness after strike
    hollow = formant_noise(dur, [(420, 120, 0.35)], seed=2072) * np.exp(-t * 1.1) * 0.18
    return simple_reverb(toll + hollow, delays_ms=(47, 97, 179), decay=0.44)


def gen_bell_heat_toll() -> np.ndarray:
    """1 heavy dawn warning toll when Machine Heat crosses 50/75/90%."""
    dur = 4.0
    toll = _single_bronze_toll(dur, f0=146.83, detune=0.988, hot_shimmer=True)  # D3 heavy heated bronze
    return simple_reverb(toll, delays_ms=(53, 113, 197), decay=0.42)


def gen_bell_reset() -> np.ndarray:
    """8 fatal accelerating/heavy bronze tolls + rising Vael-Khor engine hum at Heat=100%."""
    dur = 9.2
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    out = np.zeros(n, dtype=np.float64)
    # 8 heavy tolls slightly tightening from 1.05s to 0.72s
    times = [0.10, 1.15, 2.15, 3.10, 4.00, 4.85, 5.65, 6.40]
    for k, st in enumerate(times):
        strike = _single_bronze_toll(2.6, f0=138.59 * (1.0 - 0.008 * k), detune=1.022, hot_shimmer=(k >= 4))
        s_idx = int(st * SR)
        e_idx = min(n, s_idx + len(strike))
        out[s_idx:e_idx] += strike[:e_idx - s_idx] * (0.75 + 0.05 * k)
    # Rising deep mechanical drone beneath
    drone = (
        np.sin(2 * np.pi * (55.0 + 18.0 * (t / dur)) * t) * 0.42
        + np.sin(2 * np.pi * (110.0 + 36.0 * (t / dur)) * t) * 0.22
    ) * np.clip(t / 3.0, 0.0, 1.0) * np.exp(-np.maximum(0.0, t - 7.0) * 1.4)
    return simple_reverb(out + drone, delays_ms=(61, 127, 223), decay=0.48)


def gen_string_snap() -> np.ndarray:
    """Sharp taut fate-string snapping ('phựt') + echoing hollow twang."""
    dur = 1.9
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(2075)
    # Instantaneous whip-snap burst
    crack = rng.standard_normal(n) * np.exp(-t * 145.0) * 1.25
    crack = fft_bandpass(crack, 900, 6500)
    # Rapid downward pitch recoil of snapped string (660 Hz -> 140 Hz)
    f_recoil = 140.0 + 520.0 * np.exp(-t * 32.0)
    phase = 2 * np.pi * np.cumsum(f_recoil) / SR
    twang = (
        np.sin(phase) * np.exp(-t * 5.8) * 0.85
        + 0.45 * np.sin(2.0 * phase) * np.exp(-t * 9.5)
    )
    # Faint mournful harmonic tail
    tail = np.sin(2 * np.pi * 293.66 * t) * np.exp(-t * 2.4) * 0.22
    return simple_reverb(crack + twang + tail, delays_ms=(37, 79, 149), decay=0.42)


def gen_seal_crack() -> np.ndarray:
    """Heavy carved stone & crystal Tomb seal fracturing and extinguishing."""
    dur = 2.6
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(2076)
    # Multi-stage stone fractures
    cracks = np.zeros(n, dtype=np.float64)
    for ct, amp in [(0.02, 1.0), (0.14, 0.72), (0.31, 0.85), (0.58, 0.48)]:
        idx = int(ct * SR)
        seg = min(2200, n - idx)
        if seg > 0:
            tt = np.arange(seg) / SR
            burst = rng.standard_normal(seg) * np.exp(-tt * 38.0) * amp
            cracks[idx:idx + seg] += burst
    cracks = fft_bandpass(cracks, 280, 4200)
    # Deep basalt impact + fading crystalline seal resonance
    thud = np.sin(2 * np.pi * (86.0 * (1.0 + 1.2 * np.exp(-t * 25.0))) * t) * np.exp(-t * 3.5) * 0.8
    ring = (
        np.sin(2 * np.pi * 587.33 * t) * 0.25 + np.sin(2 * np.pi * 830.61 * t) * 0.18
    ) * np.exp(-t * 3.8)
    return simple_reverb(cracks * 0.9 + thud + ring, delays_ms=(43, 89, 163), decay=0.45)


def gen_spirit_wake() -> np.ndarray:
    """Ethereal New Moon Spirit awakening chord + breathy lunar shimmer."""
    dur = 3.2
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Open nocturnal fifth + ninth chord (C#3, G#3, D#4, E4)
    freqs = [138.59, 207.65, 311.13, 329.63]
    choir = np.zeros(n, dtype=np.float64)
    for idx, f in enumerate(freqs):
        vibr = 1.0 + 0.004 * np.sin(2 * np.pi * (4.2 + 0.3 * idx) * t)
        choir += (0.8 / (1.0 + 0.3 * idx)) * np.sin(2 * np.pi * f * vibr * t)
    env = (1.0 - np.exp(-t * 2.8)) * np.exp(-np.maximum(0.0, t - 0.9) * 1.15)
    breath = formant_noise(dur, [(580, 140, 0.55), (1380, 260, 0.35)], seed=2077) * env * 0.42
    chime = np.sin(2 * np.pi * 622.25 * t) * np.exp(-t * 1.8) * 0.22
    return simple_reverb(choir * env * 0.55 + breath + chime, delays_ms=(59, 127, 211), decay=0.52)


def gen_memory_flood() -> np.ndarray:
    """Elin's chest of memory vials shattering + 7 overlapping poignant echoes rushing back."""
    dur = 5.4
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(2078)
    # Glass vial shatter cascade in first 0.9s
    glass = np.zeros(n, dtype=np.float64)
    for k in range(18):
        st = 0.03 + k * 0.045 + 0.015 * rng.random()
        idx = int(st * SR)
        seg = min(3000, n - idx)
        if seg > 0:
            tt = np.arange(seg) / SR
            f_shard = 2400.0 + rng.random() * 3800.0
            glass[idx:idx + seg] += (
                np.sin(2 * np.pi * f_shard * tt) * np.exp(-tt * 28.0) * 0.35
                + rng.standard_normal(seg) * np.exp(-tt * 90.0) * 0.25
            )
    glass = fft_bandpass(glass, 1400, 8000)
    # 7 overlapping silver memory chimes (one for each past life/cycle!) swelling up
    seven_notes = [293.66, 329.63, 349.23, 440.00, 523.25, 587.33, 659.25]
    flood = np.zeros(n, dtype=np.float64)
    for i, f in enumerate(seven_notes):
        t0 = 0.35 + i * 0.26
        dt = np.maximum(0.0, t - t0)
        m = (t >= t0).astype(float)
        sw = (1.0 - np.exp(-dt * 4.0)) * np.exp(-dt * 0.85) * m
        flood += (np.sin(2 * np.pi * f * dt) + 0.35 * np.sin(2 * np.pi * (f * 2.0) * dt) * np.exp(-dt * 2.0)) * sw * 0.38
    return simple_reverb(glass * 0.65 + flood * 0.85, delays_ms=(67, 139, 241), decay=0.56)


def gen_true_moon_rise() -> np.ndarray:
    """True Ending 'Tên': pure, serene, un-toothed silver harmonic chord & open lunar stillness."""
    dur = 7.5
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Luminous pure D major 9 open voicing (D2, A2, D3, F#3, A3, E4, A4) — ZERO gears, ZERO dissonance!
    chord = [
        (73.42, 0.55, 0.0),
        (110.00, 0.50, 0.2),
        (146.83, 0.65, 0.5),
        (185.00, 0.45, 0.9),
        (220.00, 0.50, 1.3),
        (329.63, 0.35, 1.8),
        (440.00, 0.30, 2.3),
    ]
    pad = np.zeros(n, dtype=np.float64)
    for f, amp, delay in chord:
        dt = np.maximum(0.0, t - delay)
        m = (t >= delay).astype(float)
        env = (1.0 - np.exp(-dt * 1.1)) * np.exp(-np.maximum(0.0, t - 4.2) * 0.65) * m
        pad += amp * np.sin(2 * np.pi * f * dt) * env
    # Delicate crystal silver bell overtones
    bell_notes = [(1.0, 587.33), (2.2, 739.99), (3.4, 880.00)]
    bells = np.zeros(n, dtype=np.float64)
    for t0, f in bell_notes:
        dt = np.maximum(0.0, t - t0)
        m = (t >= t0).astype(float)
        bells += np.sin(2 * np.pi * f * dt) * np.exp(-dt * 1.05) * m * 0.22
    return simple_reverb(pad * 0.72 + bells, delays_ms=(73, 151, 257), decay=0.58)


# ---------------------------------------------------------------------------
# False Treasure Room (7:3 Mimic Vault) — 2 Horror Sound Events (mono 44.1 kHz)
# ---------------------------------------------------------------------------

def gen_mimic_creak() -> np.ndarray:
    """Eerie, low wooden chest lid creak (stick-slip oak resonance) + faint metallic latch rattle."""
    dur = 2.35
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(3071)

    # Stick-slip wooden hinge pulse train: uneven slowing micro-ticks exciting a hollow oak chest cavity
    creak_exc = np.zeros(n, dtype=np.float64)
    # Two eerie creak swells (0.10..0.95s and 1.15..1.90s)
    pulse_times = []
    cur = 0.08
    while cur < 0.92:
        pulse_times.append((cur, 0.75 + 0.25 * rng.random()))
        cur += 0.028 + 0.022 * ((cur - 0.08) / 0.84) + 0.006 * rng.random()
    cur = 1.18
    while cur < 1.88:
        pulse_times.append((cur, 0.55 + 0.35 * rng.random()))
        cur += 0.036 + 0.028 * ((cur - 1.18) / 0.70) + 0.008 * rng.random()

    for pt, amp in pulse_times:
        idx = int(pt * SR)
        seg = min(900, n - idx)
        if seg > 0:
            tt = np.arange(seg) / SR
            grain = (
                np.sin(2 * np.pi * (195.0 + 35.0 * rng.random()) * tt) * 0.65
                + np.sin(2 * np.pi * (460.0 + 70.0 * rng.random()) * tt) * 0.45
                + rng.standard_normal(seg) * 0.35
            ) * np.exp(-tt * 55.0) * amp
            creak_exc[idx:idx + seg] += grain

    # Hollow oak chest body formant filtering
    wood_body = (
        fft_bandpass(creak_exc, 150, 340) * 0.90
        + fft_bandpass(creak_exc, 420, 780) * 0.75
        + fft_bandpass(creak_exc, 980, 1650) * 0.35
    )

    # Faint metallic iron latch rattle at t=1.42s, 1.56s, 1.72s
    latch = np.zeros(n, dtype=np.float64)
    for lt, l_amp in [(1.42, 0.48), (1.56, 0.62), (1.72, 0.36)]:
        idx = int(lt * SR)
        seg = min(3600, n - idx)
        if seg > 0:
            tt = np.arange(seg) / SR
            clink = (
                np.sin(2 * np.pi * 2420.0 * tt) * 0.45
                + np.sin(2 * np.pi * 3890.0 * tt) * 0.35
                + np.sin(2 * np.pi * 1140.0 * tt) * 0.30
                + rng.standard_normal(seg) * 0.20
            ) * np.exp(-tt * 38.0) * l_amp
            latch[idx:idx + seg] += clink
    latch = fft_bandpass(latch, 950, 5200)

    # Subtle dark room tension undertone
    sub = np.sin(2 * np.pi * 58.0 * t) * np.sin(np.pi * np.clip(t / dur, 0.0, 1.0)) * 0.14
    return simple_reverb(wood_body * 0.92 + latch * 0.52 + sub, delays_ms=(37, 73, 131), decay=0.38)


def gen_mimic_ambush() -> np.ndarray:
    """Sharp wooden jaw snap + deep guttural lunge + low dread sting for room-wide Mimic ambush."""
    dur = 2.45
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(3072)

    # 1. Sharp wooden jaw snap & chest lid slam at t=0.015s (plus double bite click at 0.24s)
    snap = np.zeros(n, dtype=np.float64)
    for st, s_amp in [(0.015, 1.0), (0.24, 0.58)]:
        idx = int(st * SR)
        seg = min(4400, n - idx)
        if seg > 0:
            tt = np.arange(seg) / SR
            wood_crack = rng.standard_normal(seg) * np.exp(-tt * 95.0) * 1.1
            lid_thump = np.sin(2 * np.pi * (145.0 * (1.0 + 1.4 * np.exp(-tt * 45.0))) * tt) * np.exp(-tt * 18.0)
            clack = np.sin(2 * np.pi * 880.0 * tt) * np.exp(-tt * 65.0) * 0.65
            snap[idx:idx + seg] += (wood_crack + lid_thump + clack) * s_amp
    snap = fft_bandpass(snap, 90, 5400)

    # 2. Deep guttural lunge snarl (0.05..1.25s)
    lunge_t = np.maximum(0.0, t - 0.05)
    lunge_mask = (t >= 0.05).astype(float)
    f_growl = 66.0 + 62.0 * np.exp(-lunge_t * 3.2) + 8.0 * np.sin(2 * np.pi * 24.0 * lunge_t)
    phase = 2 * np.pi * np.cumsum(f_growl) / SR
    saw = sum((1.0 / k) * np.sin(k * phase) for k in range(1, 8))
    gravel = formant_noise(dur, [(240, 110, 0.9), (660, 220, 0.75), (1420, 380, 0.45)], seed=3073)
    lunge_env = (1.0 - np.exp(-lunge_t * 35.0)) * np.exp(-lunge_t * 2.1) * lunge_mask
    lunge = np.tanh((saw * 0.65 + gravel * 0.85) * 1.8) * lunge_env * 0.80

    # 3. Low dissonant dread horror sting (tritone + minor 2nd sub cluster)
    sting_t = np.maximum(0.0, t - 0.04)
    sting_mask = (t >= 0.04).astype(float)
    sting_freqs = [61.74, 65.41, 87.31, 174.61, 246.94]
    sting = np.zeros(n, dtype=np.float64)
    for i, f in enumerate(sting_freqs):
        wobble = 1.0 + 0.008 * np.sin(2 * np.pi * (5.5 + i) * sting_t)
        sting += (0.75 / (1.0 + 0.35 * i)) * np.sin(2 * np.pi * f * wobble * sting_t) * np.exp(-sting_t * (0.95 + 0.35 * i))
    sting *= (1.0 - np.exp(-sting_t * 40.0)) * sting_mask * 0.62

    return simple_reverb(snap * 0.95 + lunge + sting, delays_ms=(41, 89, 163), decay=0.45)


def main():
    SOUNDS_DIR.mkdir(parents=True, exist_ok=True)
    sound_events = {}

    def add_event(event_id: str, files_and_samples: list[tuple[str, np.ndarray]], subtitle: str):
        entries = []
        for rel, arr in files_and_samples:
            write_ogg(rel, arr)
            entries.append({"name": f"abyssal:{rel}"})
        sound_events[event_id] = {
            "subtitle": subtitle,
            "sounds": entries,
        }

    # Whispers Act I-IV
    add_event("whisper_act1", [(f"whisper/act1_{i}", gen_whisper(1, i)) for i in range(1, 4)], "subtitles.abyssal.whisper_act1")
    add_event("whisper_act2", [(f"whisper/act2_{i}", gen_whisper(2, i)) for i in range(1, 4)], "subtitles.abyssal.whisper_act2")
    add_event("whisper_act3", [(f"whisper/act3_{i}", gen_whisper(3, i)) for i in range(1, 3)], "subtitles.abyssal.whisper_act3")
    add_event("whisper_act4", [(f"whisper/act4_{i}", gen_whisper(4, i)) for i in range(1, 3)], "subtitles.abyssal.whisper_act4")

    # Dread & Ritual
    add_event("dread_heartbeat", [(f"horror/heartbeat_{i}", gen_heartbeat(i)) for i in range(1, 3)], "subtitles.abyssal.dread_heartbeat")
    add_event("dread_sting", [(f"horror/sting_{i}", gen_sting(i)) for i in range(1, 3)], "subtitles.abyssal.dread_sting")
    add_event("vaelith_chant_short", [(f"ritual/vaelith_chant_{i}", gen_vaelith_chant(i)) for i in range(1, 3)], "subtitles.abyssal.vaelith_chant_short")
    add_event("shrine_accept", [("ritual/shrine_accept", gen_bell([329.63, 493.88, 659.25], 2.2))], "subtitles.abyssal.shrine_accept")
    add_event("shrine_reject", [("ritual/shrine_reject", gen_bell([210.0, 224.0, 311.0], 2.0, dissonant=True))], "subtitles.abyssal.shrine_reject")
    add_event("covenant_seal", [("ritual/covenant_seal", gen_covenant_seal())], "subtitles.abyssal.covenant_seal")
    add_event("engine_tick", [(f"engine/tick_{i}", gen_engine_tick(i)) for i in range(1, 4)], "subtitles.abyssal.engine_tick")
    add_event("engine_overload", [("engine/overload", gen_engine_overload())], "subtitles.abyssal.engine_overload")

    # Boss awakenings
    add_event("boss_awaken_fire", [("boss/awaken_fire", gen_boss_fire())], "subtitles.abyssal.boss_awaken_fire")
    add_event("boss_awaken_void", [("boss/awaken_void", gen_boss_void())], "subtitles.abyssal.boss_awaken_void")
    add_event("boss_awaken_tide", [("boss/awaken_tide", gen_boss_tide())], "subtitles.abyssal.boss_awaken_tide")
    add_event("boss_awaken_frost", [("boss/awaken_frost", gen_boss_frost())], "subtitles.abyssal.boss_awaken_frost")

    # Progression / Endings
    add_event("lexicon_unlock", [("ritual/lexicon_unlock", gen_lexicon_unlock())], "subtitles.abyssal.lexicon_unlock")
    add_event("ending_requiem", [("ritual/ending_requiem", gen_ending_requiem())], "subtitles.abyssal.ending_requiem")

    # Utility horror ambience (positional mono)
    add_event("ambient_footstep", [(f"horror/footstep_{i}", gen_footstep(i)) for i in range(1, 4)], "subtitles.abyssal.ambient_footstep")
    add_event("ambient_breathing", [(f"horror/breathing_{i}", gen_breathing(i)) for i in range(1, 3)], "subtitles.abyssal.ambient_breathing")
    add_event("distant_bell", [("horror/distant_bell", gen_bell([220.0, 330.0, 443.0], 3.8))], "subtitles.abyssal.distant_bell")

    # CONTRACT v2.0.0 §12.6 — 9 New CANON v3 Sound Events
    add_event("bell_opening", [("bell/opening", gen_bell_opening())], "subtitles.abyssal.bell_opening")
    add_event("bell_self_toll", [("bell/self_toll", gen_bell_self_toll())], "subtitles.abyssal.bell_self_toll")
    add_event("bell_heat_toll", [("bell/heat_toll", gen_bell_heat_toll())], "subtitles.abyssal.bell_heat_toll")
    add_event("bell_reset", [("bell/reset", gen_bell_reset())], "subtitles.abyssal.bell_reset")
    add_event("string_snap", [("ritual/string_snap", gen_string_snap())], "subtitles.abyssal.string_snap")
    add_event("seal_crack", [("ritual/seal_crack", gen_seal_crack())], "subtitles.abyssal.seal_crack")
    add_event("spirit_wake", [("ritual/spirit_wake", gen_spirit_wake())], "subtitles.abyssal.spirit_wake")
    add_event("memory_flood", [("ritual/memory_flood", gen_memory_flood())], "subtitles.abyssal.memory_flood")
    add_event("true_moon_rise", [("ritual/true_moon_rise", gen_true_moon_rise())], "subtitles.abyssal.true_moon_rise")

    # False Treasure Room (7:3 Mimic Vault) — 2 Horror Sound Events
    add_event("mimic_creak", [("mimic_creak", gen_mimic_creak())], "subtitles.abyssal.mimic_creak")
    add_event("mimic_ambush", [("mimic_ambush", gen_mimic_ambush())], "subtitles.abyssal.mimic_ambush")

    SOUNDS_JSON.parent.mkdir(parents=True, exist_ok=True)
    SOUNDS_JSON.write_text(json.dumps(sound_events, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {len(sound_events)} sound events in {SOUNDS_JSON}")


if __name__ == "__main__":
    main()
