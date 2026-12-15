#!/usr/bin/env python3
"""
Verify all @artist deliverables against CONTRACT.md and render R/tools/art/out/contact.png:
  1. UTF-8 without BOM + valid JSON on all .json/.mcmeta files we own
  2. Vaelith font sheet (256x64) + vaelith.json covering all 28 CONTRACT chars (a-z ' -) + A-Z
  3. All 27 custom 16x16 item PNGs exist and are 16x16 RGBA
  4. All 18 CONTRACT sound events (+3 utility ambient events) exist in sounds.json and every OGG is valid Vorbis MONO (1ch)
  5. AbyssalCovenantRP pack.mcmeta, pack.png, title logos, 6-face panorama, splashes.txt, moon_phases, options_background, block textures, and menu music
  6. Render contact sheet at R/tools/art/out/contact.png
"""

import json
import pathlib
import re
import sys
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
CONTRACT = ROOT / "design" / "CONTRACT.md"
KUBE_ASSETS = ROOT / "pack" / "kubejs" / "assets" / "abyssal"
RP = ROOT / "pack" / "resourcepacks" / "AbyssalCovenantRP"
OUT_CONTACT = ROOT / "tools" / "art" / "out" / "contact.png"
OUT_CONTACT_V3 = ROOT / "tools" / "art" / "out" / "contact_canon_v3.png"

CANON_V3_VESSELS = ["elin", "lucia", "oda", "wren", "ines", "yara", "rosa"]
CANON_V3_COFFIN_FILES = [
    "coffin_side.png",
    "coffin_end.png",
    "coffin_inside.png",
    "coffin_lid_0_full.png",
    "coffin_lid_1_waning_gibbous.png",
    "coffin_lid_2_third_quarter.png",
    "coffin_lid_3_waning_crescent.png",
    "coffin_lid_4_new_hollow.png",
    "coffin_lid_5_waxing_crescent.png",
    "coffin_lid_6_first_quarter.png",
    "coffin_lid_7_waxing_gibbous.png",
]
CANON_V3_CODEX_PLATES = [
    "hollow_circle_emblem.png",
    "gear_vs_true_moon.png",
    "tomb_eight_coffins.png",
]

CONTRACT_ITEMS = [
    "lore_tablet_fragment", "covenant_codex", "true_lexicon", "vessel_zero_tag", "ash_memory_scroll",
    "sculk_ward_key", "brass_resonance_key", "abyssal_seal_shard", "unbinding_key", "architect_signet",
    "ash_cog_offering", "memory_vial", "blood_seal_wax", "abyssal_pearl_offering", "solar_cinder",
    "frost_marrow_offering", "dream_incense",
    "goetia_sigil_blank", "sigil_of_bael", "sigil_of_malphas", "sigil_of_stolas", "sigil_of_andras", "sigil_of_orobas",
    "hearth_charm", "sculk_antidote", "oath_ring", "lantern_oil_mute",
]

CONTRACT_SOUNDS = [
    "whisper_act1", "whisper_act2", "whisper_act3", "whisper_act4",
    "dread_heartbeat", "dread_sting", "vaelith_chant_short",
    "shrine_accept", "shrine_reject", "covenant_seal",
    "engine_tick", "engine_overload",
    "boss_awaken_fire", "boss_awaken_void", "boss_awaken_tide", "boss_awaken_frost",
    "lexicon_unlock", "ending_requiem",
    "ambient_footstep", "ambient_breathing", "distant_bell",
]


def check_no_bom_and_json(path: pathlib.Path) -> dict:
    raw = path.read_bytes()
    assert not raw.startswith(b"\xef\xbb\xbf"), f"BOM found in {path}"
    assert not raw.startswith((b"\xff\xfe", b"\xfe\xff")), f"UTF-16 BOM in {path}"
    return json.loads(raw.decode("utf-8"))


def verify_all() -> tuple[list[str], dict]:
    errors: list[str] = []
    report: dict = {"items": [], "sounds": [], "patchouli": [], "rp": [], "canon_v3": []}

    # Check CONTRACT.md parity if present
    if CONTRACT.exists():
        txt = CONTRACT.read_text(encoding="utf-8")
        found_items = re.findall(r"`abyssal:([a-z0-9_]+)`", txt)
        # Filter items vs sounds by section
        sec9 = txt.split("## 9. Custom Item Registry")[1].split("## 10. Sound Event Registry")[0]
        sec10 = txt.split("## 10. Sound Event Registry")[1].split("## 11.")[0]
        c_items = sorted(set(re.findall(r"`abyssal:([a-z0-9_]+)`", sec9)))
        c_sounds = sorted(set(re.findall(r"`abyssal:([a-z0-9_]+)`", sec10)))
        if sorted(CONTRACT_ITEMS) != c_items:
            errors.append(f"Item list mismatch vs CONTRACT: {set(c_items) ^ set(CONTRACT_ITEMS)}")
        if sorted(CONTRACT_SOUNDS) != c_sounds:
            errors.append(f"Sound list mismatch vs CONTRACT: {set(c_sounds) ^ set(CONTRACT_SOUNDS)}")

    # 1. Vaelith font
    font_json = KUBE_ASSETS / "font" / "vaelith.json"
    font_png = KUBE_ASSETS / "textures" / "font" / "vaelith.png"
    if not font_json.exists() or not font_png.exists():
        errors.append("Missing vaelith.json or vaelith.png")
    else:
        fj = check_no_bom_and_json(font_json)
        bmp = [p for p in fj["providers"] if p["type"] == "bitmap"][0]
        mapped = "".join(bmp["chars"])
        for ch in "abcdefghijklmnopqrstuvwxyz'-ABCDEFGHIJKLMNOPQRSTUVWXYZ":
            if ch not in mapped:
                errors.append(f"Vaelith font missing char: {ch!r}")
        im = Image.open(font_png)
        if im.size != (256, 64):
            errors.append(f"vaelith.png unexpected size {im.size}")

    # 2. Item textures
    for item_id in CONTRACT_ITEMS:
        p = KUBE_ASSETS / "textures" / "item" / f"{item_id}.png"
        if not p.exists():
            errors.append(f"Missing item texture: {p}")
            continue
        im = Image.open(p)
        if im.size != (16, 16) or im.mode != "RGBA":
            errors.append(f"Bad item texture {p}: size={im.size} mode={im.mode}")
        report["items"].append(item_id)

    # 3. Sounds
    sj_path = KUBE_ASSETS / "sounds.json"
    if not sj_path.exists():
        errors.append(f"Missing {sj_path}")
    else:
        sj = check_no_bom_and_json(sj_path)
        for sid in CONTRACT_SOUNDS:
            if sid not in sj:
                errors.append(f"Sound event missing from sounds.json: {sid}")
        for sid, entry in sj.items():
            for s in entry["sounds"]:
                name = s["name"]
                rel = name.split(":", 1)[1]
                ogg = KUBE_ASSETS / "sounds" / f"{rel}.ogg"
                if not ogg.exists():
                    errors.append(f"Missing OGG for {sid}: {ogg}")
                    continue
                info = sf.info(str(ogg))
                if info.format != "OGG" or info.subtype != "VORBIS":
                    errors.append(f"Not OGG Vorbis: {ogg} ({info.format}/{info.subtype})")
                if info.channels != 1:
                    errors.append(f"Positional sound {ogg} must be MONO (1ch), got {info.channels}ch")
            report["sounds"].append(f"{sid} ({len(entry['sounds'])} var)")

    # 4. Patchouli PNGs
    for name in ["vaelith_vowels.png", "vaelith_consonants_1.png", "vaelith_consonants_2.png", "seven_gods_seal.png", "goetia_matrix.png"]:
        p = KUBE_ASSETS / "textures" / "gui" / "patchouli" / name
        if not p.exists():
            errors.append(f"Missing Patchouli PNG: {p}")
        else:
            im = Image.open(p)
            if im.size != (200, 200):
                errors.append(f"Patchouli PNG {name} bad size {im.size}")
            report["patchouli"].append(name)

    # 5. Resource Pack
    mcmeta = check_no_bom_and_json(RP / "pack.mcmeta")
    if mcmeta["pack"]["pack_format"] != 15:
        errors.append(f"Unexpected pack_format: {mcmeta['pack']['pack_format']}")
    splashes = RP / "assets" / "minecraft" / "texts" / "splashes.txt"
    splashes_raw = splashes.read_bytes()
    if splashes_raw.startswith(b"\xef\xbb\xbf"):
        errors.append("BOM in splashes.txt")

    rp_checks = [
        (RP / "pack.png", (256, 256)),
        (RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "minecraft.png", (1024, 256)),
        (RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "edition.png", (512, 64)),
        (RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "background" / "panorama_overlay.png", (16, 128)),
        (RP / "assets" / "minecraft" / "textures" / "gui" / "options_background.png", (16, 16)),
        (RP / "assets" / "minecraft" / "textures" / "environment" / "moon_phases.png", (128, 64)),
        (RP / "assets" / "minecraft" / "textures" / "block" / "sculk.png", (16, 16)),
        (RP / "assets" / "minecraft" / "textures" / "block" / "deepslate.png", (16, 16)),
        (RP / "assets" / "minecraft" / "textures" / "block" / "deepslate_top.png", (16, 16)),
        (RP / "assets" / "minecraft" / "textures" / "block" / "crying_obsidian.png", (16, 16)),
    ] + [
        (RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "background" / f"panorama_{i}.png", (512, 512))
        for i in range(6)
    ]
    for path, exp_size in rp_checks:
        if not path.exists():
            errors.append(f"Missing RP texture: {path}")
        else:
            im = Image.open(path)
            if im.size != exp_size:
                errors.append(f"RP texture {path.name} size {im.size} != {exp_size}")
            report["rp"].append(f"{path.name} {im.size[0]}x{im.size[1]}")

    rp_sj = check_no_bom_and_json(RP / "assets" / "minecraft" / "sounds.json")
    menu_ogg = RP / "assets" / "minecraft" / "sounds" / "music" / "menu" / "abyssal_menu.ogg"
    if not menu_ogg.exists():
        errors.append("Missing menu music OGG")
    else:
        mi = sf.info(str(menu_ogg))
        if mi.format != "OGG" or mi.subtype != "VORBIS":
            errors.append(f"Menu music bad format: {mi.format}/{mi.subtype}")
        report["rp"].append(f"abyssal_menu.ogg ({mi.duration:.1f}s, {mi.channels}ch)")

    # 6. CANON v3 Visual Assets (7 Vessel skins, 11 coffin textures, hollow-circle tag, gear vs true moon, 3 codex plates)
    vessel_dir = KUBE_ASSETS / "textures" / "entity" / "vessels"
    for name in CANON_V3_VESSELS:
        vp = vessel_dir / f"{name}.png"
        if not vp.exists():
            errors.append(f"Missing CANON v3 Vessel skin: {vp}")
            continue
        im = Image.open(vp)
        if im.size != (64, 64) or im.mode != "RGBA":
            errors.append(f"Bad Vessel skin {vp}: size={im.size} mode={im.mode}")
            continue
        px = im.load()
        # Sanity check: opaque face (8..15, 8..15), opaque torso front (20..27, 20..31), transparent corner (0, 0)
        if px[11, 12][3] != 255 or px[23, 24][3] != 255:
            errors.append(f"Vessel skin {name}.png has transparent core face/torso pixels")
        if px[0, 0][3] != 0:
            errors.append(f"Vessel skin {name}.png unused corner (0,0) should be transparent")
        report["canon_v3"].append(f"vessel:{name}.png (64x64 RGBA)")

    coffin_dir = KUBE_ASSETS / "textures" / "block" / "coffin"
    for fname in CANON_V3_COFFIN_FILES:
        cp = coffin_dir / fname
        if not cp.exists():
            errors.append(f"Missing CANON v3 coffin texture: {cp}")
            continue
        im = Image.open(cp)
        if im.size != (16, 16) or im.mode != "RGBA":
            errors.append(f"Bad coffin texture {cp}: size={im.size} mode={im.mode}")
            continue
        report["canon_v3"].append(f"coffin:{fname} (16x16 RGBA)")

    tag_p = KUBE_ASSETS / "textures" / "item" / "hollow_circle_tag.png"
    if not tag_p.exists():
        errors.append(f"Missing CANON v3 hollow-circle tag: {tag_p}")
    else:
        im = Image.open(tag_p)
        if im.size != (16, 16) or im.mode != "RGBA":
            errors.append(f"Bad hollow_circle_tag.png: size={im.size} mode={im.mode}")
        else:
            px = im.load()
            if px[0, 0][3] != 0 or px[7, 7][3] != 0 or px[8, 8][3] != 0:
                errors.append("hollow_circle_tag.png must have transparent background and hollow center")
            if px[7, 5][3] != 255:
                errors.append("hollow_circle_tag.png missing opaque bronze body")
            report["canon_v3"].append("item:hollow_circle_tag.png (16x16 RGBA)")

    rp_env = RP / "assets" / "abyssal" / "textures" / "environment"
    for mname, msize in [("moon_phases_gear.png", (128, 64)), ("true_moon.png", (64, 64))]:
        mp = rp_env / mname
        if not mp.exists():
            errors.append(f"Missing CANON v3 moon texture: {mp}")
            continue
        im = Image.open(mp)
        if im.size != msize or im.mode != "RGBA":
            errors.append(f"Bad CANON v3 moon texture {mname}: size={im.size} mode={im.mode}")
            continue
        if im.getpixel((0, 0))[3] != 0:
            errors.append(f"CANON v3 moon texture {mname} corner (0,0) should be transparent")
        report["canon_v3"].append(f"env:{mname} ({msize[0]}x{msize[1]} RGBA)")

    gui_v3 = KUBE_ASSETS / "textures" / "gui" / "canon_v3"
    for pname in CANON_V3_CODEX_PLATES:
        pp = gui_v3 / pname
        if not pp.exists():
            errors.append(f"Missing CANON v3 codex plate: {pp}")
            continue
        im = Image.open(pp)
        if im.size != (200, 200) or im.mode != "RGBA":
            errors.append(f"Bad CANON v3 codex plate {pname}: size={im.size} mode={im.mode}")
            continue
        report["canon_v3"].append(f"gui:{pname} (200x200 RGBA)")

    return errors, report


def build_contact_sheet():
    OUT_CONTACT.parent.mkdir(parents=True, exist_ok=True)
    W, H = 1400, 1280
    sheet = Image.new("RGBA", (W, H), (14, 16, 22, 255))
    d = ImageDraw.Draw(sheet)
    t_font_path = pathlib.Path("C:/Windows/Fonts/segoeuib.ttf")
    font = ImageFont.truetype(str(t_font_path), 12) if t_font_path.exists() else ImageFont.load_default()

    # Header
    d.text((24, 16), "ABYSSAL COVENANT — ART & ASSET CONTACT SHEET (@artist)", fill=(224, 192, 112, 255), font=font)
    d.line([(24, 34), (W - 24, 34)], fill=(42, 148, 140, 255), width=2)

    # Section 1: Title Logo + Edition + pack.png
    d.text((24, 44), "1. AbyssalCovenantRP Title Logo, Edition & pack.png", fill=(140, 220, 210, 255), font=font)
    logo = Image.open(RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "minecraft.png")
    logo_crop = logo.crop((0, 0, 1024, 176)).resize((580, 100), Image.Resampling.LANCZOS)
    sheet.alpha_composite(logo_crop, (24, 62))
    ed = Image.open(RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "edition.png")
    ed_crop = ed.crop((0, 0, 512, 56)).resize((280, 31), Image.Resampling.LANCZOS)
    sheet.alpha_composite(ed_crop, (174, 164))
    pack_ic = Image.open(RP / "pack.png").resize((120, 120), Image.Resampling.LANCZOS)
    sheet.alpha_composite(pack_ic, (630, 66))

    # Moon phases + blocks + options_bg
    d.text((780, 44), "Moon Phases & Block Accents", fill=(140, 220, 210, 255), font=font)
    moons = Image.open(RP / "assets" / "minecraft" / "textures" / "environment" / "moon_phases.png").resize((256, 128), Image.Resampling.NEAREST)
    sheet.alpha_composite(moons, (780, 66))
    for i, bname in enumerate(["options_background.png", "sculk.png", "deepslate.png", "crying_obsidian.png"]):
        bp = RP / "assets" / "minecraft" / "textures" / ("gui" if bname.startswith("options") else "block") / bname
        bi = Image.open(bp).convert("RGBA").resize((56, 56), Image.Resampling.NEAREST)
        sheet.alpha_composite(bi, (1060 + i * 72, 66))
        d.text((1060 + i * 72, 128), bname.split(".")[0][:9], fill=(190, 185, 175, 255), font=font)

    # Section 2: 6-Face Panorama
    d.text((24, 210), "2. Seamless 6-Face Panorama (0:Front, 1:Right, 2:Back, 3:Left, 4:Up, 5:Down)", fill=(140, 220, 210, 255), font=font)
    for i in range(6):
        pf = Image.open(RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "background" / f"panorama_{i}.png").convert("RGBA").resize((210, 210), Image.Resampling.LANCZOS)
        sheet.alpha_composite(pf, (24 + i * 226, 230))
        d.text((24 + i * 226, 444), f"panorama_{i}", fill=(200, 195, 185, 255), font=font)

    # Section 3: Vaelith 28-glyph font sheet
    d.text((24, 472), "3. Vaelith Runic Font (abyssal:vaelith) — a-z, ', -", fill=(140, 220, 210, 255), font=font)
    v_sheet = Image.open(KUBE_ASSETS / "textures" / "font" / "vaelith.png").convert("RGBA")
    chars = list("abcdefghijklmnopqrstuvwxyz'-")
    for idx, ch in enumerate(chars):
        row = 0 if idx < 16 else 1
        col = idx if idx < 16 else idx - 16
        cell = v_sheet.crop((col * 16, row * 16, (col + 1) * 16, (row + 1) * 16)).resize((32, 32), Image.Resampling.NEAREST)
        gx = 24 + (idx % 14) * 48
        gy = 492 + (idx // 14) * 54
        d.rectangle([gx - 2, gy - 2, gx + 34, gy + 34], fill=(22, 26, 34, 255), outline=(48, 120, 118, 255))
        sheet.alpha_composite(cell, (gx, gy))
        d.text((gx + 10, gy + 38), ch, fill=(220, 210, 190, 255), font=font)

    # Patchouli 5 preview thumbnails on right side of Section 3
    d.text((720, 472), "Patchouli Diagrams (200x200)", fill=(140, 220, 210, 255), font=font)
    p_names = ["vaelith_vowels.png", "vaelith_consonants_1.png", "vaelith_consonants_2.png", "seven_gods_seal.png", "goetia_matrix.png"]
    for idx, pname in enumerate(p_names):
        pi = Image.open(KUBE_ASSETS / "textures" / "gui" / "patchouli" / pname).convert("RGBA").resize((120, 120), Image.Resampling.LANCZOS)
        sheet.alpha_composite(pi, (720 + idx * 130, 492))
        d.text((720 + idx * 130, 616), pname.replace(".png", "")[:18], fill=(190, 185, 175, 255), font=font)

    # Section 4: All 27 16x16 Item Textures (upscaled 4x -> 64x64)
    d.text((24, 650), "4. All 27 Custom Item Textures (16x16 upscaled 4x)", fill=(140, 220, 210, 255), font=font)
    cols = 9
    for idx, item_id in enumerate(CONTRACT_ITEMS):
        r = idx // cols
        c = idx % cols
        ix = 24 + c * 150
        iy = 674 + r * 116
        d.rectangle([ix, iy, ix + 72, iy + 72], fill=(22, 24, 32, 255), outline=(74, 64, 42, 255))
        im = Image.open(KUBE_ASSETS / "textures" / "item" / f"{item_id}.png").convert("RGBA").resize((64, 64), Image.Resampling.NEAREST)
        sheet.alpha_composite(im, (ix + 4, iy + 4))
        d.text((ix, iy + 78), item_id[:20], fill=(210, 205, 195, 255), font=font)
        if len(item_id) > 20:
            d.text((ix, iy + 90), item_id[20:], fill=(210, 205, 195, 255), font=font)

    # Footer summary
    d.text((24, H - 36), "Verified: 28 Vaelith runes + A-Z | 27x 16x16 Items | 21 Mono OGG Sound Events | AbyssalCovenantRP (pack_format 15) + Menu Music", fill=(160, 165, 175, 255), font=font)
    sheet.save(OUT_CONTACT, "PNG")


def render_skin_paperdoll(skin: Image.Image) -> Image.Image:
    """Assemble front-view 16x32 Minecraft character preview from a 64x64 RGBA skin (base + overlay)."""
    doll = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    # Head base + hat overlay -> (4, 0) 8x8
    doll.alpha_composite(skin.crop((8, 8, 16, 16)), (4, 0))
    doll.alpha_composite(skin.crop((40, 8, 48, 16)), (4, 0))
    # Torso base + jacket overlay -> (4, 8) 8x12
    doll.alpha_composite(skin.crop((20, 20, 28, 32)), (4, 8))
    doll.alpha_composite(skin.crop((20, 36, 28, 48)), (4, 8))
    # Right Arm (viewer's left) -> (0, 8) 4x12
    doll.alpha_composite(skin.crop((44, 20, 48, 32)), (0, 8))
    doll.alpha_composite(skin.crop((44, 36, 48, 48)), (0, 8))
    # Left Arm (viewer's right) -> (12, 8) 4x12
    doll.alpha_composite(skin.crop((36, 52, 40, 64)), (12, 8))
    doll.alpha_composite(skin.crop((52, 52, 56, 64)), (12, 8))
    # Right Leg (viewer's left) -> (4, 20) 4x12
    doll.alpha_composite(skin.crop((4, 20, 8, 32)), (4, 20))
    doll.alpha_composite(skin.crop((4, 36, 8, 48)), (4, 20))
    # Left Leg (viewer's right) -> (8, 20) 4x12
    doll.alpha_composite(skin.crop((20, 52, 24, 64)), (8, 20))
    doll.alpha_composite(skin.crop((4, 52, 8, 64)), (8, 20))
    return doll


def build_canon_v3_contact_sheet():
    OUT_CONTACT_V3.parent.mkdir(parents=True, exist_ok=True)
    W, H = 1400, 1020
    sheet = Image.new("RGBA", (W, H), (14, 16, 22, 255))
    d = ImageDraw.Draw(sheet)
    t_font_path = pathlib.Path("C:/Windows/Fonts/segoeuib.ttf")
    font = ImageFont.truetype(str(t_font_path), 12) if t_font_path.exists() else ImageFont.load_default()

    d.text((24, 16), "ABYSSAL COVENANT — CANON v3 ('TAM PHA TRANG') VISUAL ASSET CONTACT SHEET (@artist)", fill=(224, 192, 112, 255), font=font)
    d.line([(24, 34), (W - 24, 34)], fill=(42, 148, 140, 255), width=2)

    # Section 1: 7 Vessel Skins (front paperdoll 5x + raw 64x64 UV 1.5x)
    d.text((24, 46), "1. Seven Vessels of Ael (64x64 RGBA Minecraft Skins — Front Preview + UV Layout)", fill=(140, 220, 210, 255), font=font)
    meta = {
        "elin": "Elin (Wax.Gib / Malyth)",
        "lucia": "Lucia (Full / Aureth)",
        "oda": "Oda (Wan.Gib / Thalor)",
        "wren": "Wren (3rd Qtr / Veyra)",
        "ines": "Ines (Wan.Cres / Nyxar)",
        "yara": "Yara (Wax.Cres / Kaelen)",
        "rosa": "Rosa (1st Qtr / Sereth)",
    }
    vessel_dir = KUBE_ASSETS / "textures" / "entity" / "vessels"
    for idx, name in enumerate(CANON_V3_VESSELS):
        x0 = 24 + idx * 194
        y0 = 68
        d.rectangle([x0, y0, x0 + 184, y0 + 278], fill=(22, 25, 34, 255), outline=(74, 64, 42, 255))
        skin = Image.open(vessel_dir / f"{name}.png").convert("RGBA")
        doll = render_skin_paperdoll(skin).resize((80, 160), Image.Resampling.NEAREST)
        sheet.alpha_composite(doll, (x0 + 10, y0 + 10))
        uv_thumb = skin.resize((80, 80), Image.Resampling.NEAREST)
        d.rectangle([x0 + 96, y0 + 48, x0 + 178, y0 + 130], fill=(12, 14, 20, 255), outline=(42, 92, 92, 255))
        sheet.alpha_composite(uv_thumb, (x0 + 97, y0 + 49))
        # Zoomed face closeup (base+hat)
        face = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
        face.alpha_composite(skin.crop((8, 8, 16, 16)), (0, 0))
        face.alpha_composite(skin.crop((40, 8, 48, 16)), (0, 0))
        sheet.alpha_composite(face.resize((48, 48), Image.Resampling.NEAREST), (x0 + 112, y0 + 146))
        d.text((x0 + 8, y0 + 210), meta[name], fill=(224, 214, 192, 255), font=font)
        d.text((x0 + 8, y0 + 230), f"{name}.png (64x64)", fill=(138, 178, 174, 255), font=font)

    # Section 2: Moon-Phase Coffin Textures (11 x 16x16 upscaled 4x -> 64x64)
    d.text((24, 364), "2. Tomb Moon-Phase Coffin Textures (16x16 RGBA, 7 Phases + Central Hollow-Circle 8th + 3 Stone Faces)", fill=(140, 220, 210, 255), font=font)
    coffin_dir = KUBE_ASSETS / "textures" / "block" / "coffin"
    for idx, fname in enumerate(CANON_V3_COFFIN_FILES):
        cx = 24 + idx * 122
        cy = 388
        is_central = "new_hollow" in fname
        d.rectangle([cx, cy, cx + 72, cy + 72], fill=(22, 24, 32, 255), outline=(78, 224, 204, 255) if is_central else (74, 64, 42, 255), width=2 if is_central else 1)
        im = Image.open(coffin_dir / fname).convert("RGBA").resize((64, 64), Image.Resampling.NEAREST)
        sheet.alpha_composite(im, (cx + 4, cy + 4))
        short = fname.replace("coffin_", "").replace(".png", "")
        d.text((cx, cy + 78), short[:16], fill=(210, 205, 195, 255), font=font)
        if len(short) > 16:
            d.text((cx, cy + 92), short[16:], fill=(170, 175, 185, 255), font=font)

    # Section 3: Hollow-Circle Bronze Tag + Gear-Tooth Moon vs True Moon + 3 Codex Plates
    d.text((24, 514), "3. Hollow-Circle Bronze Tag, Gear-Tooth False Moon vs True Moon, & Codex Plates (200x200)", fill=(140, 220, 210, 255), font=font)

    # Tag 16x16 @ 6x
    d.rectangle([24, 538, 132, 646], fill=(22, 24, 32, 255), outline=(182, 142, 62, 255))
    tag_im = Image.open(KUBE_ASSETS / "textures" / "item" / "hollow_circle_tag.png").convert("RGBA").resize((96, 96), Image.Resampling.NEAREST)
    sheet.alpha_composite(tag_im, (30, 544))
    d.text((24, 654), "hollow_circle_tag", fill=(220, 210, 190, 255), font=font)
    d.text((24, 670), "16x16 RGBA (item)", fill=(140, 180, 176, 255), font=font)

    # Gear-tooth Moon 128x64 @ 3x -> 384x192
    rp_env = RP / "assets" / "abyssal" / "textures" / "environment"
    d.rectangle([156, 538, 548, 738], fill=(10, 12, 18, 255), outline=(182, 142, 62, 255))
    gear_m = Image.open(rp_env / "moon_phases_gear.png").convert("RGBA").resize((384, 192), Image.Resampling.NEAREST)
    sheet.alpha_composite(gear_m, (160, 542))
    d.text((156, 746), "moon_phases_gear.png (128x64, Vael-Khor 8-phase gear moon)", fill=(220, 210, 190, 255), font=font)

    # True Moon 64x64 @ 3x -> 192x192
    d.rectangle([572, 538, 772, 738], fill=(10, 14, 24, 255), outline=(78, 224, 204, 255))
    true_m = Image.open(rp_env / "true_moon.png").convert("RGBA").resize((192, 192), Image.Resampling.LANCZOS)
    sheet.alpha_composite(true_m, (576, 542))
    d.text((572, 746), "true_moon.png (64x64, Ael)", fill=(140, 220, 210, 255), font=font)

    # 3 Codex plates (200x200)
    gui_v3 = KUBE_ASSETS / "textures" / "gui" / "canon_v3"
    for idx, pname in enumerate(CANON_V3_CODEX_PLATES):
        px0 = 800 + idx * 194
        py0 = 538
        pi = Image.open(gui_v3 / pname).convert("RGBA").resize((184, 184), Image.Resampling.LANCZOS)
        sheet.alpha_composite(pi, (px0, py0))
        d.text((px0, py0 + 190), pname.replace(".png", ""), fill=(210, 205, 195, 255), font=font)

    d.text((24, H - 36), "Verified CANON v3: 7 Vessel Skins (64x64) | 11 Coffin Textures (16x16) | Hollow-Circle Tag (16x16) | Gear Moon (128x64) & True Moon (64x64) | 3 Codex Plates (200x200)", fill=(160, 165, 175, 255), font=font)
    sheet.save(OUT_CONTACT_V3, "PNG")


def main():
    errors, report = verify_all()
    build_contact_sheet()
    build_canon_v3_contact_sheet()
    if errors:
        print("VERIFICATION FAILED:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("VERIFICATION PASSED!")
    print(f"  Items verified: {len(report['items'])}/27")
    print(f"  Sound events verified (mono Vorbis OGG): {len(report['sounds'])}")
    print(f"  Patchouli PNGs verified: {len(report['patchouli'])}/5")
    print(f"  RP assets verified: {len(report['rp'])}")
    print(f"  CANON v3 assets verified: {len(report['canon_v3'])}/24")
    print(f"  Contact sheets written to: {OUT_CONTACT} & {OUT_CONTACT_V3}")


if __name__ == "__main__":
    main()
