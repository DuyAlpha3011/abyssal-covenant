#!/usr/bin/env python3
"""
Verify all @artist deliverables against CONTRACT.md v2.0.0 ("Tám Pha Trăng")
and render contact sheets at:
  - R/tools/art/out/contact.png (RP branding, panorama, Vaelith font, Patchouli, 23 v2 items)
  - R/tools/art/out/contact_canon_v3.png (7 Slim-3px Ael Vessel skins, 22 v2 blocks, 9 new items,
    subtle gear-tooth moon vs true moon, 3 codex plates)
"""

import json
import pathlib
import sys
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
KUBE_ASSETS = ROOT / "pack" / "kubejs" / "assets" / "abyssal"
RP = ROOT / "pack" / "resourcepacks" / "AbyssalCovenantRP"
OUT_CONTACT = ROOT / "tools" / "art" / "out" / "contact.png"
OUT_CONTACT_V3 = ROOT / "tools" / "art" / "out" / "contact_canon_v3.png"

# CONTRACT v2.0.0 §12.1 (14 kept) + §12.3 (9 new) = 23 Items
CONTRACT_V2_ITEMS = [
    # Kept (14)
    "lore_tablet_fragment", "covenant_codex", "true_lexicon", "vessel_zero_tag",
    "ash_cog_offering", "memory_vial", "blood_seal_wax", "abyssal_pearl_offering",
    "solar_cinder", "frost_marrow_offering", "dream_incense",
    "hearth_charm", "sculk_antidote", "lantern_oil_mute",
    # New in v2 (9)
    "cycle5_note", "old_almanac", "brass_compass_blueprint", "brass_compass",
    "ines_mercy_cup", "ines_frost_needle", "core_extractor", "sky_memory", "boss_core",
]

V2_NEW_ITEMS = [
    "cycle5_note", "old_almanac", "brass_compass_blueprint", "brass_compass",
    "ines_mercy_cup", "ines_frost_needle", "core_extractor", "sky_memory", "boss_core",
]

# CONTRACT v2.0.0 §12.4 = 22 Custom Blocks
CONTRACT_V2_BLOCKS = [
    "coffin_full", "coffin_waning_gibbous", "coffin_third_quarter", "coffin_waning_crescent",
    "coffin_waxing_crescent", "coffin_first_quarter", "coffin_waxing_gibbous", "coffin_new",
    "tally_wall", "seal_door",
    "seal_aureth", "seal_thalor", "seal_veyra", "seal_nyxar", "seal_kaelen", "seal_sereth",
    "heart_lever", "ledger_table", "eighth_axle", "machine_core", "memory_vial_chest", "relic_chest",
]

# CONTRACT v2.0.0 §12.6 (30) + False Treasure Room (2) = 32 Sound Events
CONTRACT_V2_SOUNDS = [
    "whisper_act1", "whisper_act2", "whisper_act3", "whisper_act4",
    "dread_heartbeat", "dread_sting", "vaelith_chant_short",
    "shrine_accept", "shrine_reject", "covenant_seal",
    "engine_tick", "engine_overload",
    "boss_awaken_fire", "boss_awaken_void", "boss_awaken_tide", "boss_awaken_frost",
    "lexicon_unlock", "ending_requiem",
    "ambient_footstep", "ambient_breathing", "distant_bell",
    # 9 new CANON v3 sounds
    "bell_opening", "bell_self_toll", "bell_heat_toll", "bell_reset",
    "string_snap", "seal_crack", "spirit_wake", "memory_flood", "true_moon_rise",
    # 2 False Treasure Room (7:3 Mimic Vault) sounds
    "mimic_creak", "mimic_ambush",
]

CANON_V3_VESSELS = ["elin", "lucia", "oda", "wren", "ines", "yara", "rosa"]
CANON_V3_NPCS = ["hollis", "sleeper"]
CANON_V3_CODEX_PLATES = [
    "hollow_circle_emblem.png",
    "gear_vs_true_moon.png",
    "tomb_eight_coffins.png",
]


def check_no_bom_and_json(path: pathlib.Path) -> dict:
    raw = path.read_bytes()
    assert not raw.startswith(b"\xef\xbb\xbf"), f"BOM found in {path}"
    assert not raw.startswith((b"\xff\xfe", b"\xfe\xff")), f"UTF-16 BOM in {path}"
    return json.loads(raw.decode("utf-8"))


def verify_all() -> tuple[list[str], dict]:
    errors: list[str] = []
    report: dict = {
        "items": [],
        "blocks": [],
        "block_textures": set(),
        "sounds": [],
        "patchouli": [],
        "rp": [],
        "vessels": [],
        "npcs": [],
        "canon_v3_extra": [],
    }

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

    # 2. All 23 CONTRACT v2 item textures
    for item_id in CONTRACT_V2_ITEMS:
        p = KUBE_ASSETS / "textures" / "item" / f"{item_id}.png"
        if not p.exists():
            errors.append(f"Missing v2 item texture: {p}")
            continue
        im = Image.open(p)
        if im.size != (16, 16) or im.mode != "RGBA":
            errors.append(f"Bad item texture {p}: size={im.size} mode={im.mode}")
            continue
        if item_id == "vessel_zero_tag":
            px = im.load()
            if px[0, 0][3] != 0 or px[7, 7][3] != 0 or px[8, 8][3] != 0:
                errors.append("vessel_zero_tag.png must have transparent background & hollow center per CONTRACT §12.1")
        report["items"].append(item_id)

    # 3. All 22 CONTRACT v2 custom blocks (blockstates, block models, item models, referenced 16x16 PNGs)
    for bid in CONTRACT_V2_BLOCKS:
        bs_path = KUBE_ASSETS / "blockstates" / f"{bid}.json"
        im_path = KUBE_ASSETS / "models" / "item" / f"{bid}.json"
        if not bs_path.exists():
            errors.append(f"Missing blockstate JSON: {bs_path}")
            continue
        if not im_path.exists():
            errors.append(f"Missing block item model JSON: {im_path}")
            continue
        bs = check_no_bom_and_json(bs_path)
        check_no_bom_and_json(im_path)
        variants = bs.get("variants", {})
        if bid == "tally_wall":
            for c in range(7, 16):
                if f"count={c}" not in variants:
                    errors.append(f"tally_wall blockstate missing count={c}")
        elif bid.startswith("seal_") and bid != "seal_door":
            for bval in ("false", "true"):
                if f"broken={bval}" not in variants:
                    errors.append(f"{bid} blockstate missing broken={bval}")
        else:
            if "" not in variants:
                errors.append(f"{bid} blockstate missing default '' variant")

        for vkey, vdef in variants.items():
            mref = vdef["model"]
            mrel = mref.split(":", 1)[1]
            mpath = KUBE_ASSETS / "models" / f"{mrel}.json"
            if not mpath.exists():
                errors.append(f"Missing block model for {bid}[{vkey}]: {mpath}")
                continue
            mdata = check_no_bom_and_json(mpath)
            # Verify multi-element 3D sculpted geometry on all non-wall story blocks (anti-slop gate)
            if bid != "tally_wall":
                elems = mdata.get("elements", [])
                if len(elems) < 2:
                    errors.append(f"Block model {mpath.name} must have >=2 sculpted 3D elements (got {len(elems)})")
                for eidx, el in enumerate(elems):
                    f_xyz, t_xyz = el.get("from", []), el.get("to", [])
                    if len(f_xyz) != 3 or len(t_xyz) != 3 or any(v < -16 or v > 32 for v in f_xyz + t_xyz):
                        errors.append(f"Block model {mpath.name} element {eidx} has out-of-bounds from/to")
                    rot = el.get("rotation")
                    if rot and rot.get("angle") not in (-45, -22.5, 0, 22.5, 45):
                        errors.append(f"Block model {mpath.name} element {eidx} invalid Minecraft rotation angle {rot.get('angle')}")
                    for fname, fdef in el.get("faces", {}).items():
                        tref_key = fdef.get("texture", "")
                        if tref_key.startswith("#") and tref_key[1:] not in mdata.get("textures", {}):
                            errors.append(f"Block model {mpath.name} element {eidx} face {fname} unresolved texture {tref_key}")
                        uv = fdef.get("uv")
                        if uv and (len(uv) != 4 or any(u < 0 or u > 16 for u in uv)):
                            errors.append(f"Block model {mpath.name} element {eidx} face {fname} UV out of [0..16]: {uv}")
            for tkey, tref in mdata.get("textures", {}).items():
                if tref.startswith("abyssal:"):
                    trel = tref.split(":", 1)[1]
                    tpath = KUBE_ASSETS / "textures" / f"{trel}.png"
                    if not tpath.exists():
                        errors.append(f"Missing texture {tref} referenced by {mpath.name}")
                    else:
                        tim = Image.open(tpath)
                        if tim.size != (16, 16) or tim.mode != "RGBA":
                            errors.append(f"Bad block texture {tpath}: size={tim.size} mode={tim.mode}")
                        else:
                            report["block_textures"].add(trel)
        report["blocks"].append(bid)

    # 4. All 30 CONTRACT v2 sound events (44.1kHz MONO OGG Vorbis)
    sj_path = KUBE_ASSETS / "sounds.json"
    if not sj_path.exists():
        errors.append(f"Missing {sj_path}")
    else:
        sj = check_no_bom_and_json(sj_path)
        for sid in CONTRACT_V2_SOUNDS:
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

    # 5. Patchouli 200x200 PNGs + 3 CANON v3 Codex plates
    for name in ["vaelith_vowels.png", "vaelith_consonants_1.png", "vaelith_consonants_2.png", "seven_gods_seal.png", "goetia_matrix.png"]:
        p = KUBE_ASSETS / "textures" / "gui" / "patchouli" / name
        if not p.exists():
            errors.append(f"Missing Patchouli PNG: {p}")
        else:
            im = Image.open(p)
            if im.size != (200, 200):
                errors.append(f"Patchouli PNG {name} bad size {im.size}")
            report["patchouli"].append(name)

    gui_v3 = KUBE_ASSETS / "textures" / "gui" / "canon_v3"
    for pname in CANON_V3_CODEX_PLATES:
        pp = gui_v3 / pname
        if not pp.exists():
            errors.append(f"Missing CANON v3 codex plate: {pp}")
        else:
            im = Image.open(pp)
            if im.size != (200, 200) or im.mode != "RGBA":
                errors.append(f"Bad CANON v3 codex plate {pname}: size={im.size} mode={im.mode}")
            else:
                report["canon_v3_extra"].append(f"gui:{pname}")

    # 6. Seven Vessel Skins (64x64 RGBA, SLIM 3px arm verification!)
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
        if px[11, 12][3] != 255 or px[23, 24][3] != 255:
            errors.append(f"Vessel skin {name}.png has transparent core face/torso pixels")
        if px[0, 0][3] != 0:
            errors.append(f"Vessel skin {name}.png unused corner (0,0) should be transparent")
        # Verify Slim 3px arm geometry: right arm cols 54..55 and left arm cols 46..47 transparent!
        if px[54, 24][3] != 0 or px[55, 24][3] != 0 or px[46, 56][3] != 0 or px[47, 56][3] != 0:
            errors.append(f"Vessel skin {name}.png must use Slim 3px arms (cols 54..55 / 46..47 transparent)")
        report["vessels"].append(name)

    # 6B. Classic 4px NPC Skins (Cha Sở Hollis & 7 Crypt Sleepers)
    npc_dir = KUBE_ASSETS / "textures" / "entity" / "npcs"
    for name in CANON_V3_NPCS:
        np_path = npc_dir / f"{name}.png"
        if not np_path.exists():
            errors.append(f"Missing CANON v3 NPC skin: {np_path}")
            continue
        im = Image.open(np_path)
        if im.size != (64, 64) or im.mode != "RGBA":
            errors.append(f"Bad NPC skin {np_path}: size={im.size} mode={im.mode}")
            continue
        px = im.load()
        if px[11, 12][3] != 255 or px[23, 24][3] != 255:
            errors.append(f"NPC skin {name}.png has transparent core face/torso pixels")
        if px[0, 0][3] != 0:
            errors.append(f"NPC skin {name}.png unused corner (0,0) should be transparent")
        # Classic 4px arm check: col 55 right arm & col 47 left arm should be opaque
        if px[55, 24][3] != 255 or px[47, 56][3] != 255:
            errors.append(f"NPC skin {name}.png must use Classic 4px arms (cols 55 / 47 opaque)")
        report["npcs"].append(name)

    # 7. Resource Pack
    mcmeta = check_no_bom_and_json(RP / "pack.mcmeta")
    if mcmeta["pack"]["pack_format"] != 15:
        errors.append(f"Unexpected pack_format: {mcmeta['pack']['pack_format']}")
    splashes = RP / "assets" / "minecraft" / "texts" / "splashes.txt"
    if splashes.read_bytes().startswith(b"\xef\xbb\xbf"):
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
        (RP / "assets" / "abyssal" / "textures" / "environment" / "moon_phases_gear.png", (128, 64)),
        (RP / "assets" / "abyssal" / "textures" / "environment" / "true_moon.png", (64, 64)),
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

    check_no_bom_and_json(RP / "assets" / "minecraft" / "sounds.json")
    menu_ogg = RP / "assets" / "minecraft" / "sounds" / "music" / "menu" / "abyssal_menu.ogg"
    if not menu_ogg.exists():
        errors.append("Missing menu music OGG")
    else:
        mi = sf.info(str(menu_ogg))
        if mi.format != "OGG" or mi.subtype != "VORBIS":
            errors.append(f"Menu music bad format: {mi.format}/{mi.subtype}")
        report["rp"].append(f"abyssal_menu.ogg ({mi.duration:.1f}s, {mi.channels}ch)")

    return errors, report


def build_contact_sheet():
    OUT_CONTACT.parent.mkdir(parents=True, exist_ok=True)
    W, H = 1400, 1280
    sheet = Image.new("RGBA", (W, H), (14, 16, 22, 255))
    d = ImageDraw.Draw(sheet)
    t_font_path = pathlib.Path("C:/Windows/Fonts/segoeuib.ttf")
    font = ImageFont.truetype(str(t_font_path), 12) if t_font_path.exists() else ImageFont.load_default()

    d.text((24, 16), "ABYSSAL COVENANT — CONTRACT v2.0.0 ASSET CONTACT SHEET (@artist)", fill=(224, 192, 112, 255), font=font)
    d.line([(24, 34), (W - 24, 34)], fill=(42, 148, 140, 255), width=2)

    d.text((24, 44), "1. AbyssalCovenantRP Title Logo, Edition & pack.png", fill=(140, 220, 210, 255), font=font)
    logo = Image.open(RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "minecraft.png")
    sheet.alpha_composite(logo.crop((0, 0, 1024, 176)).resize((580, 100), Image.Resampling.LANCZOS), (24, 62))
    ed = Image.open(RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "edition.png")
    sheet.alpha_composite(ed.crop((0, 0, 512, 56)).resize((280, 31), Image.Resampling.LANCZOS), (174, 164))
    sheet.alpha_composite(Image.open(RP / "pack.png").resize((120, 120), Image.Resampling.LANCZOS), (630, 66))

    d.text((780, 44), "Subtle Gear Moon & Block Accents", fill=(140, 220, 210, 255), font=font)
    moons = Image.open(RP / "assets" / "minecraft" / "textures" / "environment" / "moon_phases.png").resize((256, 128), Image.Resampling.NEAREST)
    sheet.alpha_composite(moons, (780, 66))
    for i, bname in enumerate(["options_background.png", "sculk.png", "deepslate.png", "crying_obsidian.png"]):
        bp = RP / "assets" / "minecraft" / "textures" / ("gui" if bname.startswith("options") else "block") / bname
        bi = Image.open(bp).convert("RGBA").resize((56, 56), Image.Resampling.NEAREST)
        sheet.alpha_composite(bi, (1060 + i * 72, 66))
        d.text((1060 + i * 72, 128), bname.split(".")[0][:9], fill=(190, 185, 175, 255), font=font)

    d.text((24, 210), "2. Seamless 6-Face Panorama (0:Front, 1:Right, 2:Back, 3:Left, 4:Up, 5:Down)", fill=(140, 220, 210, 255), font=font)
    for i in range(6):
        pf = Image.open(RP / "assets" / "minecraft" / "textures" / "gui" / "title" / "background" / f"panorama_{i}.png").convert("RGBA").resize((210, 210), Image.Resampling.LANCZOS)
        sheet.alpha_composite(pf, (24 + i * 226, 230))
        d.text((24 + i * 226, 444), f"panorama_{i}", fill=(200, 195, 185, 255), font=font)

    d.text((24, 472), "3. Vaelith Runic Font (abyssal:vaelith) — a-z, ', -", fill=(140, 220, 210, 255), font=font)
    v_sheet = Image.open(KUBE_ASSETS / "textures" / "font" / "vaelith.png").convert("RGBA")
    for idx, ch in enumerate("abcdefghijklmnopqrstuvwxyz'-"):
        row = 0 if idx < 16 else 1
        col = idx if idx < 16 else idx - 16
        cell = v_sheet.crop((col * 16, row * 16, (col + 1) * 16, (row + 1) * 16)).resize((32, 32), Image.Resampling.NEAREST)
        gx = 24 + (idx % 14) * 48
        gy = 492 + (idx // 14) * 54
        d.rectangle([gx - 2, gy - 2, gx + 34, gy + 34], fill=(22, 26, 34, 255), outline=(48, 120, 118, 255))
        sheet.alpha_composite(cell, (gx, gy))
        d.text((gx + 10, gy + 38), ch, fill=(220, 210, 190, 255), font=font)

    d.text((720, 472), "Patchouli Diagrams (200x200)", fill=(140, 220, 210, 255), font=font)
    for idx, pname in enumerate(["vaelith_vowels.png", "vaelith_consonants_1.png", "vaelith_consonants_2.png", "seven_gods_seal.png", "goetia_matrix.png"]):
        pi = Image.open(KUBE_ASSETS / "textures" / "gui" / "patchouli" / pname).convert("RGBA").resize((120, 120), Image.Resampling.LANCZOS)
        sheet.alpha_composite(pi, (720 + idx * 130, 492))
        d.text((720 + idx * 130, 616), pname.replace(".png", "")[:18], fill=(190, 185, 175, 255), font=font)

    d.text((24, 650), "4. All 23 CONTRACT v2.0.0 Custom Item Textures (16x16 upscaled 4x)", fill=(140, 220, 210, 255), font=font)
    cols = 9
    for idx, item_id in enumerate(CONTRACT_V2_ITEMS):
        r, c = divmod(idx, cols)
        ix, iy = 24 + c * 150, 674 + r * 116
        d.rectangle([ix, iy, ix + 72, iy + 72], fill=(22, 24, 32, 255), outline=(74, 64, 42, 255))
        im = Image.open(KUBE_ASSETS / "textures" / "item" / f"{item_id}.png").convert("RGBA").resize((64, 64), Image.Resampling.NEAREST)
        sheet.alpha_composite(im, (ix + 4, iy + 4))
        d.text((ix, iy + 78), item_id[:20], fill=(210, 205, 195, 255), font=font)
        if len(item_id) > 20:
            d.text((ix, iy + 90), item_id[20:], fill=(210, 205, 195, 255), font=font)

    d.text((24, H - 36), "Verified CONTRACT v2.0.0: 28 Vaelith runes + A-Z | 23x 16x16 Items | 22 Custom Blocks | 32 Mono OGG Sound Events | 7 Slim Vessel Skins", fill=(160, 165, 175, 255), font=font)
    sheet.save(OUT_CONTACT, "PNG")


def render_slim_paperdoll(skin: Image.Image) -> Image.Image:
    """Assemble front-view 14x32 SLIM (3px arm) Minecraft character preview from a 64x64 RGBA skin."""
    doll = Image.new("RGBA", (14, 32), (0, 0, 0, 0))
    # Head base + hat overlay -> (3, 0) 8x8
    doll.alpha_composite(skin.crop((8, 8, 16, 16)), (3, 0))
    doll.alpha_composite(skin.crop((40, 8, 48, 16)), (3, 0))
    # Torso base + jacket overlay -> (3, 8) 8x12
    doll.alpha_composite(skin.crop((20, 20, 28, 32)), (3, 8))
    doll.alpha_composite(skin.crop((20, 36, 28, 48)), (3, 8))
    # Right Arm SLIM 3px (viewer's left) -> (0, 8) 3x12
    doll.alpha_composite(skin.crop((44, 20, 47, 32)), (0, 8))
    doll.alpha_composite(skin.crop((44, 36, 47, 48)), (0, 8))
    # Left Arm SLIM 3px (viewer's right) -> (11, 8) 3x12
    doll.alpha_composite(skin.crop((36, 52, 39, 64)), (11, 8))
    doll.alpha_composite(skin.crop((52, 52, 55, 64)), (11, 8))
    # Right Leg -> (3, 20) 4x12
    doll.alpha_composite(skin.crop((4, 20, 8, 32)), (3, 20))
    doll.alpha_composite(skin.crop((4, 36, 8, 48)), (3, 20))
    # Left Leg -> (7, 20) 4x12
    doll.alpha_composite(skin.crop((20, 52, 24, 64)), (7, 20))
    doll.alpha_composite(skin.crop((4, 52, 8, 64)), (7, 20))
    return doll


def render_classic_paperdoll(skin: Image.Image) -> Image.Image:
    """Assemble front-view 16x32 CLASSIC (4px arm) Minecraft character preview from a 64x64 RGBA skin."""
    doll = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    doll.alpha_composite(skin.crop((8, 8, 16, 16)), (4, 0))
    doll.alpha_composite(skin.crop((40, 8, 48, 16)), (4, 0))
    doll.alpha_composite(skin.crop((20, 20, 28, 32)), (4, 8))
    doll.alpha_composite(skin.crop((20, 36, 28, 48)), (4, 8))
    doll.alpha_composite(skin.crop((44, 20, 48, 32)), (0, 8))
    doll.alpha_composite(skin.crop((44, 36, 48, 48)), (0, 8))
    doll.alpha_composite(skin.crop((36, 52, 40, 64)), (12, 8))
    doll.alpha_composite(skin.crop((52, 52, 56, 64)), (12, 8))
    doll.alpha_composite(skin.crop((4, 20, 8, 32)), (4, 20))
    doll.alpha_composite(skin.crop((4, 36, 8, 48)), (4, 20))
    doll.alpha_composite(skin.crop((20, 52, 24, 64)), (8, 20))
    doll.alpha_composite(skin.crop((4, 52, 8, 64)), (8, 20))
    return doll


def build_canon_v3_contact_sheet():
    OUT_CONTACT_V3.parent.mkdir(parents=True, exist_ok=True)
    W, H = 1440, 1340
    sheet = Image.new("RGBA", (W, H), (14, 16, 22, 255))
    d = ImageDraw.Draw(sheet)
    t_font_path = pathlib.Path("C:/Windows/Fonts/segoeuib.ttf")
    font = ImageFont.truetype(str(t_font_path), 12) if t_font_path.exists() else ImageFont.load_default()

    d.text((24, 16), "ABYSSAL COVENANT — CONTRACT v2.0.0 (CANON v3) FULL ART SHEET (@artist)", fill=(224, 192, 112, 255), font=font)
    d.line([(24, 34), (W - 24, 34)], fill=(42, 148, 140, 255), width=2)

    # Section 1: 7 Slim-3px Ael Vessel Skins
    d.text((24, 44), "1. Seven Vessels of Ael (64x64 RGBA, SLIM 3px Arms, Unified Moon-Silver Hair & Pale Grey Eyes + God Marks per Q-10)", fill=(140, 220, 210, 255), font=font)
    meta = {
        "elin": "Elin (Hood / Malyth)",
        "lucia": "Lucia (Blindfold / Aureth)",
        "oda": "Oda (Wet+Tan / Thalor)",
        "wren": "Wren (Singed+Heart / Veyra)",
        "ines": "Ines (Ice Braid / Nyxar)",
        "yara": "Yara (Tangled / Kaelen)",
        "rosa": "Rosa (Kerchief / Sereth)",
    }
    vessel_dir = KUBE_ASSETS / "textures" / "entity" / "vessels"
    for idx, name in enumerate(CANON_V3_VESSELS):
        x0 = 24 + idx * 200
        y0 = 66
        d.rectangle([x0, y0, x0 + 190, y0 + 250], fill=(22, 25, 34, 255), outline=(74, 64, 42, 255))
        skin = Image.open(vessel_dir / f"{name}.png").convert("RGBA")
        doll = render_slim_paperdoll(skin).resize((70, 160), Image.Resampling.NEAREST)
        sheet.alpha_composite(doll, (x0 + 10, y0 + 10))
        uv_thumb = skin.resize((80, 80), Image.Resampling.NEAREST)
        d.rectangle([x0 + 96, y0 + 20, x0 + 178, y0 + 102], fill=(12, 14, 20, 255), outline=(42, 92, 92, 255))
        sheet.alpha_composite(uv_thumb, (x0 + 97, y0 + 21))
        face = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
        face.alpha_composite(skin.crop((8, 8, 16, 16)), (0, 0))
        face.alpha_composite(skin.crop((40, 8, 48, 16)), (0, 0))
        sheet.alpha_composite(face.resize((48, 48), Image.Resampling.NEAREST), (x0 + 112, y0 + 116))
        d.text((x0 + 8, y0 + 186), meta[name], fill=(224, 214, 192, 255), font=font)
        d.text((x0 + 8, y0 + 204), f"{name}.png (64x64 Slim)", fill=(138, 178, 174, 255), font=font)

    # Section 2: 9 New CONTRACT v2 Items + Updated vessel_zero_tag
    d.text((24, 334), "2. CONTRACT v2 New Items (9) + Updated vessel_zero_tag (16x16 RGBA @ 4x)", fill=(140, 220, 210, 255), font=font)
    item_show = ["vessel_zero_tag"] + V2_NEW_ITEMS
    for idx, iid in enumerate(item_show):
        ix = 24 + idx * 140
        iy = 356
        d.rectangle([ix, iy, ix + 72, iy + 72], fill=(22, 24, 32, 255), outline=(182, 142, 62, 255))
        im = Image.open(KUBE_ASSETS / "textures" / "item" / f"{iid}.png").convert("RGBA").resize((64, 64), Image.Resampling.NEAREST)
        sheet.alpha_composite(im, (ix + 4, iy + 4))
        d.text((ix, iy + 78), iid[:18], fill=(210, 205, 195, 255), font=font)
        if len(iid) > 18:
            d.text((ix, iy + 92), iid[18:], fill=(170, 175, 185, 255), font=font)

    # Section 3: CONTRACT v2 Custom Blocks (Coffin lids, Tally Wall 7/10/15, 6 Seals intact+broken, Altar/Axle/Core/Chests)
    d.text((24, 476), "3. CONTRACT v2 Custom Blocks (22 Blocks: Coffins, Tally Wall 7..15, 6 Seals Intact/Broken, Lever, Ledger, 8th Axle, Core, Chests)", fill=(140, 220, 210, 255), font=font)
    block_previews = [
        ("coffin/coffin_lid_0_full", "coffin_full"),
        ("coffin/coffin_lid_2_third_quarter", "coffin_3rd"),
        ("coffin/coffin_lid_4_new_hollow", "coffin_new"),
        ("coffin/coffin_lid_7_waxing_gibbous", "coffin_waxg"),
        ("tally_wall_7", "tally_7"),
        ("tally_wall_11", "tally_11"),
        ("tally_wall_15", "tally_15"),
        ("seal_door", "seal_door"),
        ("seal_aureth", "seal_aur"),
        ("seal_aureth_broken", "aur_brk"),
        ("seal_thalor", "seal_tha"),
        ("seal_veyra", "seal_vey"),
        ("seal_nyxar", "seal_nyx"),
        ("seal_kaelen", "seal_kae"),
        ("seal_sereth", "seal_ser"),
        ("seal_sereth_broken", "ser_brk"),
        ("heart_lever", "heart_lev"),
        ("ledger_table_top", "ledger_top"),
        ("eighth_axle_top", "axle_top"),
        ("eighth_axle_side", "axle_side"),
        ("machine_core", "core"),
        ("memory_vial_chest_front", "mem_chest"),
        ("relic_chest_front", "relic_ch"),
        ("coffin/coffin_side", "cof_side"),
    ]
    for idx, (rel, lbl) in enumerate(block_previews):
        r, c = divmod(idx, 12)
        bx = 24 + c * 116
        by = 498 + r * 102
        d.rectangle([bx, by, bx + 72, by + 72], fill=(22, 24, 32, 255), outline=(74, 64, 42, 255))
        im = Image.open(KUBE_ASSETS / "textures" / "block" / f"{rel}.png").convert("RGBA").resize((64, 64), Image.Resampling.NEAREST)
        sheet.alpha_composite(im, (bx + 4, by + 4))
        d.text((bx, by + 76), lbl, fill=(210, 205, 195, 255), font=font)

    # Section 4: Subtle Gear-Tooth Moon vs True Moon + Zoomed Full Moon Edge + 3 Codex Plates
    d.text((24, 720), "4. Subtle Gear-Tooth False Moon (128x64, minecraft:moon_phases.png) vs True Moon (64x64) & Codex Plates", fill=(140, 220, 210, 255), font=font)
    rp_env = RP / "assets" / "abyssal" / "textures" / "environment"
    d.rectangle([24, 744, 416, 944], fill=(8, 10, 16, 255), outline=(182, 142, 62, 255))
    gear_m = Image.open(RP / "assets" / "minecraft" / "textures" / "environment" / "moon_phases.png").convert("RGBA")
    sheet.alpha_composite(gear_m.resize((384, 192), Image.Resampling.NEAREST), (28, 748))
    d.text((24, 952), "moon_phases.png (subtle 16-tooth edge, no red)", fill=(220, 210, 190, 255), font=font)

    # Zoomed 6x tile 0 (Full Moon) to verify subtle micro-serrations clearly!
    d.rectangle([436, 744, 636, 944], fill=(8, 10, 16, 255), outline=(182, 142, 62, 255))
    sheet.alpha_composite(gear_m.crop((0, 0, 32, 32)).resize((192, 192), Image.Resampling.NEAREST), (440, 748))
    d.text((436, 952), "Full Moon 6x zoom (micro-teeth)", fill=(220, 210, 190, 255), font=font)

    # True Moon 64x64 @ 3x
    d.rectangle([656, 744, 856, 944], fill=(8, 12, 22, 255), outline=(78, 224, 204, 255))
    true_m = Image.open(rp_env / "true_moon.png").convert("RGBA").resize((192, 192), Image.Resampling.LANCZOS)
    sheet.alpha_composite(true_m, (660, 748))
    d.text((656, 952), "true_moon.png (smooth, 0 teeth)", fill=(140, 220, 210, 255), font=font)

    # 3 Codex plates (200x200)
    gui_v3 = KUBE_ASSETS / "textures" / "gui" / "canon_v3"
    for idx, pname in enumerate(CANON_V3_CODEX_PLATES):
        px0 = 880 + idx * 182
        py0 = 744
        pi = Image.open(gui_v3 / pname).convert("RGBA").resize((172, 172), Image.Resampling.LANCZOS)
        sheet.alpha_composite(pi, (px0, py0))
        d.text((px0, py0 + 180), pname.replace(".png", "")[:22], fill=(210, 205, 195, 255), font=font)

    # Section 5: Classic 4px NPC Skins (Cha Sở Hollis & 7 Crypt Sleepers)
    d.text((24, 988), "5. Classic 4px Easy NPC Skins (Cha So Hollis & 7 Crypt Sleepers — Zero Default Steve!)", fill=(140, 220, 210, 255), font=font)
    npc_meta = {
        "hollis": "Cha So Hollis (Parish Priest)",
        "sleeper": "Crypt Sleeper (Shroud Acolyte)",
    }
    npc_dir = KUBE_ASSETS / "textures" / "entity" / "npcs"
    for idx, name in enumerate(CANON_V3_NPCS):
        x0 = 24 + idx * 280
        y0 = 1012
        d.rectangle([x0, y0, x0 + 260, y0 + 266], fill=(22, 25, 34, 255), outline=(182, 142, 62, 255))
        skin = Image.open(npc_dir / f"{name}.png").convert("RGBA")
        doll = render_classic_paperdoll(skin).resize((80, 160), Image.Resampling.NEAREST)
        sheet.alpha_composite(doll, (x0 + 12, y0 + 12))
        uv_thumb = skin.resize((96, 96), Image.Resampling.NEAREST)
        d.rectangle([x0 + 108, y0 + 18, x0 + 206, y0 + 116], fill=(12, 14, 20, 255), outline=(42, 92, 92, 255))
        sheet.alpha_composite(uv_thumb, (x0 + 109, y0 + 19))
        face = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
        face.alpha_composite(skin.crop((8, 8, 16, 16)), (0, 0))
        face.alpha_composite(skin.crop((40, 8, 48, 16)), (0, 0))
        sheet.alpha_composite(face.resize((56, 56), Image.Resampling.NEAREST), (x0 + 126, y0 + 126))
        d.text((x0 + 10, y0 + 204), npc_meta[name], fill=(224, 214, 192, 255), font=font)
        d.text((x0 + 10, y0 + 224), f"npcs/{name}.png (64x64 Classic 4px)", fill=(138, 178, 174, 255), font=font)

    d.text((24, H - 36), "Verified CONTRACT v2.0.0: 7 Slim Ael Skins + 2 Classic NPC Skins | 23 Items | 22 Blocks + 3D Models | 32 Mono OGG Sounds | Subtle Gear Moon & True Moon", fill=(160, 165, 175, 255), font=font)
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
    print(f"  CONTRACT v2 items verified: {len(report['items'])}/23")
    print(f"  CONTRACT v2 blocks verified: {len(report['blocks'])}/22 ({len(report['block_textures'])} unique 16x16 block PNGs)")
    print(f"  Sound events verified (mono Vorbis OGG): {len(report['sounds'])}/{len(CONTRACT_V2_SOUNDS)}")
    print(f"  Vessel skins verified (64x64 Slim 3px): {len(report['vessels'])}/7")
    print(f"  NPC skins verified (64x64 Classic 4px): {len(report['npcs'])}/2")
    print(f"  Patchouli + CANON v3 codex plates verified: {len(report['patchouli']) + len(report['canon_v3_extra'])}/8")
    print(f"  RP assets verified: {len(report['rp'])}")
    print(f"  Contact sheets written to: {OUT_CONTACT} & {OUT_CONTACT_V3}")


if __name__ == "__main__":
    main()
