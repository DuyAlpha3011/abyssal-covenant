#!/usr/bin/env python3
"""
Generate AbyssalCovenantRP title & branding textures:
  - pack.png (256x256)
  - assets/minecraft/textures/gui/title/minecraft.png (1024x256, LogoRenderer 256x44/256x64)
  - assets/minecraft/textures/gui/title/edition.png (512x64, LogoRenderer 128x14/128x16)
  - assets/minecraft/textures/gui/title/background/panorama_0..5.png (512x512 seamless cubemap)
  - assets/minecraft/textures/gui/title/background/panorama_overlay.png (16x128)
"""

import math
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from gen_font import draw_glyph

ROOT = pathlib.Path(__file__).resolve().parents[2]
RP = ROOT / "pack" / "resourcepacks" / "AbyssalCovenantRP"
TITLE_DIR = RP / "assets" / "minecraft" / "textures" / "gui" / "title"
BG_DIR = TITLE_DIR / "background"


def find_font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    fonts_dir = pathlib.Path("C:/Windows/Fonts")
    for name in candidates:
        p = fonts_dir / name
        if p.exists():
            try:
                return ImageFont.truetype(str(p), size)
            except Exception:
                pass
    return ImageFont.load_default()


def generate_pack_png():
    s = 256
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    cx = cy = s / 2.0
    dx = (xx - cx) / (s / 2.0)
    dy = (yy - cy) / (s / 2.0)
    r = np.sqrt(dx * dx + dy * dy)
    ang = np.arctan2(dy, dx)

    # Dark obsidian backdrop + sculk teal radial glow
    bg = np.zeros((s, s, 4), dtype=np.float32)
    glow = np.exp(-r * r * 2.2)
    ring_glow = np.exp(-((r - 0.68) ** 2) / 0.008)
    bg[..., 0] = 10 + 14 * glow + 24 * ring_glow
    bg[..., 1] = 14 + 78 * glow + 110 * ring_glow
    bg[..., 2] = 20 + 82 * glow + 108 * ring_glow
    bg[..., 3] = 255

    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGBA")
    d = ImageDraw.Draw(img)

    # Brass Reality-Engine outer ring & 7 god nodes
    d.ellipse([22, 22, s - 22, s - 22], outline=(168, 132, 58, 255), width=4)
    d.ellipse([36, 36, s - 36, s - 36], outline=(42, 168, 156, 220), width=2)
    for i in range(7):
        a = -math.pi / 2 + i * (2 * math.pi / 7)
        nx, ny = int(cx + 102 * math.cos(a)), int(cy + 102 * math.sin(a))
        d.ellipse([nx - 6, ny - 6, nx + 6, ny + 6], fill=(22, 28, 36, 255), outline=(212, 174, 88, 255), width=2)

    # Central abyssal diamond & crimson slit eye
    d.polygon([(cx, cy - 64), (cx + 52, cy), (cx, cy + 64), (cx - 52, cy)],
              fill=(14, 22, 28, 255), outline=(82, 232, 212, 255), width=3)
    d.polygon([(cx, cy - 42), (cx + 22, cy), (cx, cy + 42), (cx - 22, cy)],
              fill=(136, 22, 34, 255), outline=(216, 178, 88, 255), width=2)
    d.ellipse([cx - 6, cy - 22, cx + 6, cy + 22], fill=(12, 10, 14, 255))

    # Vaelith runes around inner rim
    for ch, a_deg in [("v", -90), ("a", -30), ("e", 30), ("l", 90), ("o", 150), ("k", 210)]:
        a = math.radians(a_deg)
        gx, gy = int(cx + 76 * math.cos(a)) - 8, int(cy + 76 * math.sin(a)) - 8
        g = draw_glyph(ch)
        arr = np.array(g, dtype=np.float32)
        arr[..., 0] *= 82 / 255.0
        arr[..., 1] *= 232 / 255.0
        arr[..., 2] *= 212 / 255.0
        img.alpha_composite(Image.fromarray(arr.astype(np.uint8), "RGBA"), (gx, gy))

    RP.mkdir(parents=True, exist_ok=True)
    img.save(RP / "pack.png", "PNG")


def generate_title_logos():
    TITLE_DIR.mkdir(parents=True, exist_ok=True)

    # 1) minecraft.png: 1024x256 (active top 1024x176 -> 256x44 aspect)
    W, H = 1024, 256
    ACTIVE_H = 176
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    font_big = find_font(["georgiab.ttf", "timesbd.ttf", "cambriab.ttf", "arialbd.ttf"], 74)
    title_text = "ABYSSAL COVENANT"

    # Measure with slight tracking
    spacing = 3
    chars = list(title_text)
    widths = [md.textbbox((0, 0), c, font=font_big)[2] - md.textbbox((0, 0), c, font=font_big)[0] if c != " " else 22 for c in chars]
    total_w = sum(widths) + spacing * (len(chars) - 1)
    x = (W - total_w) // 2
    y = 42
    for ch, cw in zip(chars, widths):
        if ch != " ":
            md.text((x, y), ch, fill=255, font=font_big)
        x += cw + spacing

    # Chiseled dark-iron + brass + sculk-crack procedural fill inside mask
    m_arr = np.array(mask, dtype=np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    grad_y = np.clip((yy - 36.0) / 88.0, 0.0, 1.0)

    # Stone/iron gradient with subtle noise & sculk vein glow
    rng = np.random.default_rng(77)
    tex = rng.normal(0.0, 12.0, (H, W)).astype(np.float32)
    vein = np.sin(xx * 0.045 + np.sin(yy * 0.08) * 2.2) * np.cos(yy * 0.06 - xx * 0.015)
    sculk = np.clip((vein - 0.72) * 3.5, 0.0, 1.0)

    # Outer brass rim via morphological edge detection
    dilated = np.array(mask.filter(ImageFilter.MaxFilter(7)), dtype=np.float32) / 255.0
    eroded = np.array(mask.filter(ImageFilter.MinFilter(5)), dtype=np.float32) / 255.0
    rim = np.clip(m_arr - eroded, 0.0, 1.0)
    shadow = np.roll(dilated, 6, axis=0)
    shadow = np.roll(shadow, 4, axis=1)

    rgba = np.zeros((H, W, 4), dtype=np.float32)
    # Drop shadow
    rgba[..., 0] = 6
    rgba[..., 1] = 8
    rgba[..., 2] = 12
    rgba[..., 3] = shadow * 210.0

    # Body color (obsidian slate -> pale bone steel top)
    body_r = 46 + (1.0 - grad_y) * 98 + tex * 0.4
    body_g = 56 + (1.0 - grad_y) * 104 + tex * 0.4
    body_b = 70 + (1.0 - grad_y) * 112 + tex * 0.4

    # Mix sculk veins & brass rim
    body_r = body_r * (1 - sculk * 0.6) + 46 * sculk
    body_g = body_g * (1 - sculk * 0.6) + 216 * sculk
    body_b = body_b * (1 - sculk * 0.6) + 198 * sculk

    body_r = body_r * (1 - rim) + (212 - grad_y * 65) * rim
    body_g = body_g * (1 - rim) + (172 - grad_y * 55) * rim
    body_b = body_b * (1 - rim) + (84 - grad_y * 35) * rim

    fg_a = m_arr
    rgba[..., 0] = rgba[..., 0] * (1 - fg_a) + body_r * fg_a
    rgba[..., 1] = rgba[..., 1] * (1 - fg_a) + body_g * fg_a
    rgba[..., 2] = rgba[..., 2] * (1 - fg_a) + body_b * fg_a
    rgba[..., 3] = np.maximum(rgba[..., 3], fg_a * 255.0)

    # Decorative brass divider bar & diamond sigil above/below in active area
    logo = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
    ld = ImageDraw.Draw(logo)
    ld.line([(170, 146), (470, 146)], fill=(182, 142, 62, 220), width=3)
    ld.line([(554, 146), (854, 146)], fill=(182, 142, 62, 220), width=3)
    ld.polygon([(512, 132), (528, 146), (512, 160), (496, 146)],
               fill=(48, 212, 194, 255), outline=(224, 188, 98, 255), width=2)
    # Ensure bottom region below ACTIVE_H stays fully transparent
    logo_arr = np.array(logo)
    logo_arr[ACTIVE_H:, :, 3] = 0
    Image.fromarray(logo_arr, "RGBA").save(TITLE_DIR / "minecraft.png", "PNG")

    # 2) edition.png: 512x64 (active top 512x56 -> 128x14 aspect)
    EW, EH = 512, 64
    ed_mask = Image.new("L", (EW, EH), 0)
    ed = ImageDraw.Draw(ed_mask)
    font_sub = find_font(["timesbd.ttf", "cambriab.ttf", "segoeuib.ttf", "arialbd.ttf"], 28)
    sub = "GIAO ƯỚC VỰC THẲM"
    sb = ed.textbbox((0, 0), sub, font=font_sub)
    sw, sh = sb[2] - sb[0], sb[3] - sb[1]
    ed.text(((EW - sw) // 2, 12), sub, fill=255, font=font_sub)

    em = np.array(ed_mask, dtype=np.float32) / 255.0
    esh = np.roll(np.array(ed_mask.filter(ImageFilter.MaxFilter(5)), dtype=np.float32) / 255.0, 2, axis=0)
    earr = np.zeros((EW, EH, 4), dtype=np.float32)  # wait: (EH, EW, 4)!
    earr = np.zeros((EH, EW, 4), dtype=np.float32)
    earr[..., 0] = 8
    earr[..., 1] = 10
    earr[..., 2] = 14
    earr[..., 3] = esh * 220.0
    earr[..., 0] = earr[..., 0] * (1 - em) + 216 * em
    earr[..., 1] = earr[..., 1] * (1 - em) + 186 * em
    earr[..., 2] = earr[..., 2] * (1 - em) + 114 * em
    earr[..., 3] = np.maximum(earr[..., 3], em * 255.0)
    earr[56:, :, 3] = 0
    Image.fromarray(np.clip(earr, 0, 255).astype(np.uint8), "RGBA").save(TITLE_DIR / "edition.png", "PNG")


def sphere_fbm(dx: np.ndarray, dy: np.ndarray, dz: np.ndarray) -> np.ndarray:
    """Fast vectorized 3D pseudo-fBm on unit direction vectors (zero seams)."""
    val = np.zeros_like(dx)
    amp = 0.5
    freq = 2.6
    for i in range(4):
        n = (
            np.sin(dx * freq + np.cos(dz * freq * 1.3 + i))
            * np.cos(dy * freq * 1.1 + np.sin(dx * freq * 0.9))
            + np.sin(dz * freq * 1.4 - dy * freq * 0.8 + i * 1.7)
        ) * 0.5
        val += amp * n
        freq *= 2.05
        amp *= 0.52
    return val


def render_cubemap_face(face_idx: int, size: int = 512) -> Image.Image:
    """
    Minecraft 1.20.1 cubemap face orientation:
      0: Front (+Z), 1: Right (+X), 2: Back (-Z), 3: Left (-X), 4: Up (+Y), 5: Down (-Y)
    """
    u = np.linspace(-1.0, 1.0, size, dtype=np.float32)
    v = np.linspace(1.0, -1.0, size, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    bases = {
        0: ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
        1: ((1, 0, 0), (0, 0, -1), (0, 1, 0)),
        2: ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),
        3: ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
        4: ((0, 1, 0), (1, 0, 0), (0, 0, -1)),
        5: ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
    }
    fwd, right, up = bases[face_idx]
    dx = fwd[0] + uu * right[0] + vv * up[0]
    dy = fwd[1] + uu * right[1] + vv * up[1]
    dz = fwd[2] + uu * right[2] + vv * up[2]
    inv_l = 1.0 / np.sqrt(dx * dx + dy * dy + dz * dz)
    dx *= inv_l
    dy *= inv_l
    dz *= inv_l

    az = np.arctan2(dx, dz)  # -pi..pi around horizon
    el = np.arcsin(np.clip(dy, -1.0, 1.0))

    noise = sphere_fbm(dx, dy, dz)

    # Sky & Abyssal Nebula gradient
    sky_t = np.clip((dy + 0.2) / 1.2, 0.0, 1.0)
    r = 6.0 + 10.0 * (1 - sky_t) + np.clip(noise, 0, 1) * 14.0
    g = 11.0 + 36.0 * np.exp(-((dy - 0.08) ** 2) / 0.06) + np.clip(noise, 0, 1) * 42.0
    b = 18.0 + 42.0 * np.exp(-((dy - 0.12) ** 2) / 0.08) + np.clip(noise, 0, 1) * 46.0

    # Blood moon / Void eye high in front-right sky
    moon_dir = np.array([0.22, 0.44, 0.87], dtype=np.float32)
    moon_dir /= np.linalg.norm(moon_dir)
    mdot = np.clip(dx * moon_dir[0] + dy * moon_dir[1] + dz * moon_dir[2], -1.0, 1.0)
    m_ang = np.arccos(mdot)
    moon_disc = np.clip((0.115 - m_ang) / 0.008, 0.0, 1.0)
    moon_halo = np.exp(-m_ang * m_ang * 18.0)
    # Moon surface texture
    moon_crater = 0.78 + 0.22 * np.sin(dx * 38.0 + dy * 29.0) * np.cos(dz * 31.0)
    r = r + moon_halo * 115.0
    g = g + moon_halo * 22.0
    b = b + moon_halo * 28.0
    r = r * (1 - moon_disc) + (195.0 * moon_crater) * moon_disc
    g = g * (1 - moon_disc) + (38.0 * moon_crater) * moon_disc
    b = b * (1 - moon_disc) + (46.0 * moon_crater) * moon_disc

    # Colossal Reality-Engine brass ring arc across the upper vault
    ring_plane = np.abs(dy * 0.82 - dx * 0.35 - 0.22)
    ring_band = np.exp(-(ring_plane ** 2) / 0.00028) * (dy > -0.1)
    ring_ticks = 0.65 + 0.35 * np.sin(az * 36.0)
    r += ring_band * 120.0 * ring_ticks
    g += ring_band * 90.0 * ring_ticks
    b += ring_band * 36.0 * ring_ticks

    # Jagged Deep Dark basalt monoliths & mountains along the horizon
    ridge_h = (
        0.04
        + 0.14 * np.abs(np.sin(az * 3.0 + 0.4))
        + 0.08 * np.sin(az * 7.0 - 1.1)
        + 0.05 * np.cos(az * 13.0)
        + 0.04 * noise
    )
    # Towering monolithic spires at 6 directions
    spire = 0.28 * np.exp(-((np.sin(az * 3.0)) ** 2) / 0.015) * (np.abs(az) > 0.25)
    horizon_h = ridge_h + spire
    in_rock = (dy < horizon_h) & (dy > -0.02)

    # Sculk glowing fissures on the monoliths
    vein = np.exp(-((np.sin(az * 28.0 + dy * 35.0 + noise * 4.0)) ** 2) / 0.025)
    rock_r = np.where(in_rock, 10.0 + vein * 18.0, r)
    rock_g = np.where(in_rock, 14.0 + vein * 135.0, g)
    rock_b = np.where(in_rock, 20.0 + vein * 125.0, b)
    r, g, b = rock_r, rock_g, rock_b

    # Dark glassy abyssal ocean below dy < -0.02 reflecting moon & sculk haze
    in_water = dy <= -0.02
    ripple = 0.025 * np.sin(az * 24.0 + (1.0 / np.maximum(0.05, -dy)) * 2.5)
    ref_moon = np.exp(-((az - math.atan2(0.22, 0.87) + ripple) ** 2) / 0.03) * np.exp(-((dy + 0.35) ** 2) / 0.12)
    water_r = 6.0 + ref_moon * 125.0
    water_g = 12.0 + 24.0 * np.exp(dy * 3.0) + ref_moon * 26.0
    water_b = 18.0 + 30.0 * np.exp(dy * 3.0) + ref_moon * 32.0
    r = np.where(in_water, water_r, r)
    g = np.where(in_water, water_g, g)
    b = np.where(in_water, water_b, b)

    # Horizon mist band
    mist = np.exp(-((dy + 0.01) ** 2) / 0.008)
    r = r * (1 - 0.35 * mist) + 16.0 * mist
    g = g * (1 - 0.35 * mist) + 54.0 * mist
    b = b * (1 - 0.35 * mist) + 58.0 * mist

    rgb = np.stack([r, g, b], axis=-1)
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")


def generate_panorama():
    BG_DIR.mkdir(parents=True, exist_ok=True)
    for i in range(6):
        face = render_cubemap_face(i, size=512)
        face.save(BG_DIR / f"panorama_{i}.png", "PNG")

    # Subtle dark vignette overlay (16x128)
    ov = np.zeros((128, 16, 4), dtype=np.uint8)
    for y in range(128):
        t = abs((y / 127.0) - 0.5) * 2.0
        a = int(30 + 135 * (t ** 1.6))
        ov[y, :, :] = [6, 8, 12, a]
    Image.fromarray(ov, "RGBA").save(BG_DIR / "panorama_overlay.png", "PNG")


def main():
    generate_pack_png()
    generate_title_logos()
    generate_panorama()
    print(f"Generated pack.png, title logos, and 6-face panorama in {RP}")


if __name__ == "__main__":
    main()
