#!/usr/bin/env python3
"""
Synthesize original mono OGG Vorbis sound effects for all 18 CONTRACT.md §10 events
(plus 3 horror-ambience utilities: ambient_footstep, ambient_breathing, distant_bell)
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

    SOUNDS_JSON.parent.mkdir(parents=True, exist_ok=True)
    SOUNDS_JSON.write_text(json.dumps(sound_events, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {len(sound_events)} sound events in {SOUNDS_JSON}")


if __name__ == "__main__":
    main()
