"""
Pure-Python Minecraft 1.20.1 Structure (.nbt) Builder, Reader & Validator.

Zero external dependencies (Python stdlib only). Produces gzip-compressed
Big-Endian NBT files matching vanilla Minecraft 1.20.1 `StructureTemplate`
(`DataVersion = 3465`) with rich Gothic/medieval architectural primitives
and anchor manifest export.
"""

from __future__ import annotations

import gzip
import hashlib
import io
import json
import math
import os
import struct
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple, Union

# ---------------------------------------------------------------------------
# Minecraft 1.20.1 Constants
# ---------------------------------------------------------------------------
DATA_VERSION_1_20_1 = 3465

TAG_END = 0
TAG_BYTE = 1
TAG_SHORT = 2
TAG_INT = 3
TAG_LONG = 4
TAG_FLOAT = 5
TAG_DOUBLE = 6
TAG_BYTE_ARRAY = 7
TAG_STRING = 8
TAG_LIST = 9
TAG_COMPOUND = 10
TAG_INT_ARRAY = 11
TAG_LONG_ARRAY = 12


# ---------------------------------------------------------------------------
# Typed NBT Value Wrappers
# ---------------------------------------------------------------------------
class NBTValue:
    tag_id: int = -1

    def __init__(self, value: Any):
        self.value = value

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}({self.value!r})"

    def __eq__(self, other: object) -> bool:
        return isinstance(other, self.__class__) and self.value == other.value


class NBTByte(NBTValue):
    tag_id = TAG_BYTE

    def __init__(self, value: int):
        super().__init__(int(value))


class NBTShort(NBTValue):
    tag_id = TAG_SHORT

    def __init__(self, value: int):
        super().__init__(int(value))


class NBTInt(NBTValue):
    tag_id = TAG_INT

    def __init__(self, value: int):
        super().__init__(int(value))


class NBTLong(NBTValue):
    tag_id = TAG_LONG

    def __init__(self, value: int):
        super().__init__(int(value))


class NBTFloat(NBTValue):
    tag_id = TAG_FLOAT

    def __init__(self, value: float):
        super().__init__(float(value))


class NBTDouble(NBTValue):
    tag_id = TAG_DOUBLE

    def __init__(self, value: float):
        super().__init__(float(value))


class NBTByteArray(NBTValue):
    tag_id = TAG_BYTE_ARRAY

    def __init__(self, value: Union[bytes, bytearray, Sequence[int]]):
        if isinstance(value, (bytes, bytearray)):
            super().__init__(bytes(value))
        else:
            super().__init__(bytes(int(b) & 0xFF for b in value))


class NBTString(NBTValue):
    tag_id = TAG_STRING

    def __init__(self, value: str):
        super().__init__(str(value))


class NBTList(NBTValue):
    tag_id = TAG_LIST

    def __init__(self, elem_tag_id: int, items: Sequence[NBTValue]):
        self.elem_tag_id = int(elem_tag_id)
        super().__init__(list(items))

    def __repr__(self) -> str:
        return f"NBTList(tag={self.elem_tag_id}, len={len(self.value)})"

    def __eq__(self, other: object) -> bool:
        return (
            isinstance(other, NBTList)
            and self.elem_tag_id == other.elem_tag_id
            and self.value == other.value
        )


class NBTCompound(NBTValue):
    tag_id = TAG_COMPOUND

    def __init__(self, entries: Optional[Dict[str, NBTValue]] = None):
        super().__init__(dict(entries) if entries else {})

    def __getitem__(self, key: str) -> NBTValue:
        return self.value[key]

    def __setitem__(self, key: str, val: NBTValue) -> None:
        self.value[key] = val

    def __contains__(self, key: str) -> bool:
        return key in self.value

    def get(self, key: str, default: Any = None) -> Any:
        return self.value.get(key, default)


class NBTIntArray(NBTValue):
    tag_id = TAG_INT_ARRAY

    def __init__(self, values: Sequence[int]):
        super().__init__([int(v) for v in values])


class NBTLongArray(NBTValue):
    tag_id = TAG_LONG_ARRAY

    def __init__(self, values: Sequence[int]):
        super().__init__([int(v) for v in values])


# ---------------------------------------------------------------------------
# Binary NBT Serializer & Deserializer (Big-Endian)
# ---------------------------------------------------------------------------
def _write_string_raw(buf: io.BytesIO, text: str) -> None:
    raw = text.encode("utf-8")
    if len(raw) > 65535:
        raise ValueError(f"NBT string too long ({len(raw)} bytes)")
    buf.write(struct.pack(">H", len(raw)))
    buf.write(raw)


def _write_payload(buf: io.BytesIO, val: NBTValue) -> None:
    t = val.tag_id
    if t == TAG_BYTE:
        buf.write(struct.pack(">b", val.value))
    elif t == TAG_SHORT:
        buf.write(struct.pack(">h", val.value))
    elif t == TAG_INT:
        buf.write(struct.pack(">i", val.value))
    elif t == TAG_LONG:
        buf.write(struct.pack(">q", val.value))
    elif t == TAG_FLOAT:
        buf.write(struct.pack(">f", val.value))
    elif t == TAG_DOUBLE:
        buf.write(struct.pack(">d", val.value))
    elif t == TAG_BYTE_ARRAY:
        data: bytes = val.value
        buf.write(struct.pack(">i", len(data)))
        buf.write(data)
    elif t == TAG_STRING:
        _write_string_raw(buf, val.value)
    elif t == TAG_LIST:
        assert isinstance(val, NBTList)
        elem_type = val.elem_tag_id
        items = val.value
        buf.write(struct.pack(">Bi", elem_type, len(items)))
        for item in items:
            if item.tag_id != elem_type:
                raise TypeError(
                    f"NBTList element tag mismatch: expected {elem_type}, got {item.tag_id}"
                )
            _write_payload(buf, item)
    elif t == TAG_COMPOUND:
        assert isinstance(val, NBTCompound)
        for k, v in val.value.items():
            buf.write(struct.pack(">B", v.tag_id))
            _write_string_raw(buf, k)
            _write_payload(buf, v)
        buf.write(b"\x00")  # TAG_End
    elif t == TAG_INT_ARRAY:
        vals: List[int] = val.value
        buf.write(struct.pack(">i", len(vals)))
        if vals:
            buf.write(struct.pack(f">{len(vals)}i", *vals))
    elif t == TAG_LONG_ARRAY:
        vals_l: List[int] = val.value
        buf.write(struct.pack(">i", len(vals_l)))
        if vals_l:
            buf.write(struct.pack(f">{len(vals_l)}q", *vals_l))
    else:
        raise ValueError(f"Unknown NBT tag id: {t}")


def dump_nbt_bytes(
    root: NBTCompound, root_name: str = "", compress: bool = True
) -> bytes:
    buf = io.BytesIO()
    buf.write(struct.pack(">B", TAG_COMPOUND))
    _write_string_raw(buf, root_name)
    _write_payload(buf, root)
    raw = buf.getvalue()
    if compress:
        # Use deterministic mtime=0 so identical structures produce identical bytes
        out = io.BytesIO()
        with gzip.GzipFile(filename="", mode="wb", fileobj=out, mtime=0) as gz:
            gz.write(raw)
        return out.getvalue()
    return raw


def write_nbt_file(
    path: Union[str, Path],
    root: NBTCompound,
    root_name: str = "",
    compress: bool = True,
) -> Path:
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(dump_nbt_bytes(root, root_name=root_name, compress=compress))
    return p


def _read_exact(buf: io.BytesIO, n: int) -> bytes:
    data = buf.read(n)
    if len(data) != n:
        raise EOFError(f"Unexpected EOF in NBT stream (wanted {n}, got {len(data)})")
    return data


def _read_string_raw(buf: io.BytesIO) -> str:
    (length,) = struct.unpack(">H", _read_exact(buf, 2))
    return _read_exact(buf, length).decode("utf-8")


def _read_payload(buf: io.BytesIO, tag_id: int) -> NBTValue:
    if tag_id == TAG_BYTE:
        return NBTByte(struct.unpack(">b", _read_exact(buf, 1))[0])
    if tag_id == TAG_SHORT:
        return NBTShort(struct.unpack(">h", _read_exact(buf, 2))[0])
    if tag_id == TAG_INT:
        return NBTInt(struct.unpack(">i", _read_exact(buf, 4))[0])
    if tag_id == TAG_LONG:
        return NBTLong(struct.unpack(">q", _read_exact(buf, 8))[0])
    if tag_id == TAG_FLOAT:
        return NBTFloat(struct.unpack(">f", _read_exact(buf, 4))[0])
    if tag_id == TAG_DOUBLE:
        return NBTDouble(struct.unpack(">d", _read_exact(buf, 8))[0])
    if tag_id == TAG_BYTE_ARRAY:
        (length,) = struct.unpack(">i", _read_exact(buf, 4))
        return NBTByteArray(_read_exact(buf, length))
    if tag_id == TAG_STRING:
        return NBTString(_read_string_raw(buf))
    if tag_id == TAG_LIST:
        elem_type, length = struct.unpack(">Bi", _read_exact(buf, 5))
        items = [_read_payload(buf, elem_type) for _ in range(length)]
        return NBTList(elem_type, items)
    if tag_id == TAG_COMPOUND:
        entries: Dict[str, NBTValue] = {}
        while True:
            (child_tag,) = struct.unpack(">B", _read_exact(buf, 1))
            if child_tag == TAG_END:
                break
            name = _read_string_raw(buf)
            entries[name] = _read_payload(buf, child_tag)
        return NBTCompound(entries)
    if tag_id == TAG_INT_ARRAY:
        (length,) = struct.unpack(">i", _read_exact(buf, 4))
        vals = list(struct.unpack(f">{length}i", _read_exact(buf, 4 * length))) if length else []
        return NBTIntArray(vals)
    if tag_id == TAG_LONG_ARRAY:
        (length,) = struct.unpack(">i", _read_exact(buf, 4))
        vals = list(struct.unpack(f">{length}q", _read_exact(buf, 8 * length))) if length else []
        return NBTLongArray(vals)
    raise ValueError(f"Unknown NBT tag id while reading: {tag_id}")


def load_nbt_bytes(data: bytes) -> Tuple[str, NBTCompound]:
    if len(data) >= 2 and data[0] == 0x1F and data[1] == 0x8B:
        data = gzip.decompress(data)
    buf = io.BytesIO(data)
    (root_tag,) = struct.unpack(">B", _read_exact(buf, 1))
    if root_tag != TAG_COMPOUND:
        raise ValueError(f"Root NBT tag must be TAG_Compound (10), got {root_tag}")
    root_name = _read_string_raw(buf)
    root = _read_payload(buf, TAG_COMPOUND)
    assert isinstance(root, NBTCompound)
    return root_name, root


def read_nbt_file(path: Union[str, Path]) -> Tuple[str, NBTCompound]:
    return load_nbt_bytes(Path(path).read_bytes())


# ---------------------------------------------------------------------------
# Blockstate Parsing & 1.20.1 Property Validation
# ---------------------------------------------------------------------------
BlockSpec = Union[str, Tuple[str, Dict[str, Any]]]

_KNOWN_PROP_VALUES: Dict[str, set] = {
    "facing": {"north", "south", "east", "west", "up", "down"},
    "half": {"top", "bottom", "upper", "lower"},
    "type": {"top", "bottom", "double", "single", "left", "right"},
    "axis": {"x", "y", "z"},
    "shape": {
        "straight", "inner_left", "inner_right", "outer_left", "outer_right",
        "north_south", "east_west", "ascending_east", "ascending_west",
        "ascending_north", "ascending_south", "south_east", "south_west",
        "north_west", "north_east",
    },
    "hinge": {"left", "right"},
    "part": {"head", "foot"},
    "attachment": {"floor", "ceiling", "single_wall", "double_wall"},
    "face": {"floor", "wall", "ceiling"},
    "orientation": {
        "down_east", "down_north", "down_south", "down_west",
        "up_east", "up_north", "up_south", "up_west",
        "west_up", "east_up", "north_up", "south_up",
    },
    "vertical_direction": {"up", "down"},
    "thickness": {"tip_merge", "tip", "frustum", "middle", "base"},
    "leaves": {"none", "small", "large"},
    "mode": {"compare", "subtract", "save", "load", "corner", "data"},
    "tilt": {"none", "unstable", "partial", "full"},
    "sculk_sensor_phase": {"inactive", "active", "cooldown"},
    # Boolean flags
    "open": {"true", "false"},
    "lit": {"true", "false"},
    "hanging": {"true", "false"},
    "waterlogged": {"true", "false"},
    "powered": {"true", "false"},
    "in_wall": {"true", "false"},
    "persistent": {"true", "false"},
    "occupied": {"true", "false"},
    "has_book": {"true", "false"},
    "has_record": {"true", "false"},
    "signal_fire": {"true", "false"},
    "snowy": {"true", "false"},
    "bottom": {"true", "false"},
    "up": {"true", "false"},
    "down": {"true", "false"},
    "can_summon": {"true", "false"},
    "shrieking": {"true", "false"},
    "bloom": {"true", "false"},
    "inverted": {"true", "false"},
    "locked": {"true", "false"},
    "triggered": {"true", "false"},
    "attached": {"true", "false"},
    "disarmed": {"true", "false"},
    "conditional": {"true", "false"},
    "eye": {"true", "false"},
    "unstable": {"true", "false"},
    "drag": {"true", "false"},
    "extended": {"true", "false"},
    "short": {"true", "false"},
    "enabled": {"true", "false"},
    "broken": {"true", "false"},
    # Wall / fence / pane directional states
    "north": {"true", "false", "none", "low", "tall", "up", "side"},
    "south": {"true", "false", "none", "low", "tall", "up", "side"},
    "east": {"true", "false", "none", "low", "tall", "up", "side"},
    "west": {"true", "false", "none", "low", "tall", "up", "side"},
    # Numeric ranges (stored as strings)
    "candles": {"1", "2", "3", "4"},
    "pickles": {"1", "2", "3", "4"},
    "eggs": {"1", "2", "3", "4"},
    "layers": {str(i) for i in range(1, 9)},
    "level": {str(i) for i in range(0, 16)},
    "power": {str(i) for i in range(0, 16)},
    "delay": {"1", "2", "3", "4"},
    "distance": {str(i) for i in range(1, 8)},
    "rotation": {str(i) for i in range(0, 16)},
    "age": {str(i) for i in range(0, 26)},
    "stage": {"0", "1"},
    "bites": {str(i) for i in range(0, 7)},
    "honey_level": {str(i) for i in range(0, 6)},
    "charges": {str(i) for i in range(0, 5)},
    "moisture": {str(i) for i in range(0, 8)},
    "note": {str(i) for i in range(0, 25)},
    "count": {str(i) for i in range(7, 16)},  # abyssal:tally_wall
}

_DIRECTION_OPPOSITE = {
    "north": "south",
    "south": "north",
    "east": "west",
    "west": "east",
    "up": "down",
    "down": "up",
}

_DIRECTION_VEC = {
    "north": (0, 0, -1),
    "south": (0, 0, 1),
    "east": (1, 0, 0),
    "west": (-1, 0, 0),
    "up": (0, 1, 0),
    "down": (0, -1, 0),
}


def parse_block_spec(spec: BlockSpec) -> Tuple[str, Tuple[Tuple[str, str], ...]]:
    """
    Parse a concise block specification into canonical `(name, sorted_props_tuple)`.

    Examples:
        "minecraft:deepslate_brick_stairs[facing=north,half=bottom]"
        -> ("minecraft:deepslate_brick_stairs", (("facing", "north"), ("half", "bottom")))

        "deepslate_bricks"
        -> ("minecraft:deepslate_bricks", ())

        "abyssal:coffin_new"
        -> ("abyssal:coffin_new", ())
    """
    if isinstance(spec, tuple):
        raw_name, raw_props = spec
        name = raw_name.strip()
        props_dict = {str(k).strip(): _norm_prop_val(v) for k, v in raw_props.items()}
    elif isinstance(spec, str):
        s = spec.strip()
        if "[" in s:
            if not s.endswith("]"):
                raise ValueError(f"Malformed block spec (missing ']'): {spec!r}")
            name, inside = s[:-1].split("[", 1)
            name = name.strip()
            props_dict = {}
            if inside.strip():
                for pair in inside.split(","):
                    if "=" not in pair:
                        raise ValueError(f"Malformed blockstate property {pair!r} in {spec!r}")
                    k, v = pair.split("=", 1)
                    props_dict[k.strip()] = _norm_prop_val(v.strip())
        else:
            name = s
            props_dict = {}
    else:
        raise TypeError(f"Unsupported block spec type: {type(spec).__name__}")

    if not name:
        raise ValueError("Empty block name")
    if ":" not in name:
        name = f"minecraft:{name}"

    sorted_props = tuple(sorted(props_dict.items()))
    return name, sorted_props


def _norm_prop_val(val: Any) -> str:
    if isinstance(val, bool):
        return "true" if val else "false"
    return str(val).strip().lower()


def format_block_spec(name: str, props: Sequence[Tuple[str, str]]) -> str:
    if not props:
        return name
    p = ",".join(f"{k}={v}" for k, v in props)
    return f"{name}[{p}]"


def _spatial_hash01(seed: int, x: int, y: int, z: int) -> float:
    """Deterministic float in [0, 1) from (seed, x, y, z) independent of draw order."""
    h = hashlib.blake2b(
        struct.pack(">qiii", seed, x, y, z), digest_size=8
    ).digest()
    return struct.unpack(">Q", h)[0] / float(1 << 64)


def _choose_weighted(
    palette: Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]],
    seed: int,
    x: int,
    y: int,
    z: int,
) -> BlockSpec:
    if isinstance(palette, (str, tuple)) and not (
        isinstance(palette, tuple)
        and len(palette) > 0
        and isinstance(palette[0], tuple)
    ):
        return palette  # single block spec

    if isinstance(palette, dict):
        items = list(palette.items())
    else:
        items = list(palette)

    if not items:
        raise ValueError("Empty weighted palette")
    total = sum(float(w) for _, w in items)
    if total <= 0:
        raise ValueError("Weighted palette must have positive total weight")

    r = _spatial_hash01(seed, x, y, z) * total
    acc = 0.0
    for block_spec, w in items:
        acc += float(w)
        if r <= acc:
            return block_spec
    return items[-1][0]


# ---------------------------------------------------------------------------
# Structure Validator (Round-Trip NBT Check)
# ---------------------------------------------------------------------------
def validate_nbt(path: Union[str, Path], strict: bool = False) -> Dict[str, Any]:
    """
    Round-trip parse a gzipped `.nbt` StructureTemplate file and verify
    Minecraft 1.20.1 compatibility.
    """
    p = Path(path)
    errors: List[str] = []
    warnings: List[str] = []

    if not p.exists():
        res = {"ok": False, "errors": [f"File not found: {p}"], "warnings": []}
        if strict:
            raise FileNotFoundError(p)
        return res

    raw = p.read_bytes()
    if len(raw) < 2 or raw[0] != 0x1F or raw[1] != 0x8B:
        warnings.append("File is not gzip-compressed (vanilla 1.20.1 expects gzipped NBT)")

    try:
        root_name, root = load_nbt_bytes(raw)
    except Exception as exc:
        res = {"ok": False, "errors": [f"NBT parse error: {exc}"], "warnings": warnings}
        if strict:
            raise ValueError(res["errors"][0]) from exc
        return res

    if root_name != "":
        warnings.append(f"Root compound name is {root_name!r}, expected ''")

    # DataVersion
    dv = root.get("DataVersion")
    if not isinstance(dv, NBTInt):
        errors.append("Missing or non-Int DataVersion")
    elif dv.value != DATA_VERSION_1_20_1:
        errors.append(f"DataVersion is {dv.value}, expected {DATA_VERSION_1_20_1} (1.20.1)")

    # size
    size_tag = root.get("size")
    size = (0, 0, 0)
    if not isinstance(size_tag, NBTList) or size_tag.elem_tag_id != TAG_INT or len(size_tag.value) != 3:
        errors.append("Missing or invalid 'size' (expected List[3 Int])")
    else:
        size = tuple(int(v.value) for v in size_tag.value)
        if any(s <= 0 for s in size):
            errors.append(f"Structure size must be positive in all axes, got {size}")
        if any(s > 48 for s in size):
            warnings.append(
                f"Structure size {size} exceeds 48 on an axis (fine for StructureTemplate/place template, too large for vanilla Structure Block UI)"
            )

    # palette
    pal_tag = root.get("palette")
    palette_names: List[str] = []
    if not isinstance(pal_tag, NBTList) or pal_tag.elem_tag_id != TAG_COMPOUND:
        errors.append("Missing or invalid 'palette' (expected List[Compound])")
    elif len(pal_tag.value) == 0:
        errors.append("Palette is empty")
    else:
        for idx, entry in enumerate(pal_tag.value):
            if not isinstance(entry, NBTCompound):
                errors.append(f"palette[{idx}] is not a Compound")
                continue
            name_tag = entry.get("Name")
            if not isinstance(name_tag, NBTString) or ":" not in name_tag.value:
                errors.append(f"palette[{idx}] missing valid namespaced 'Name'")
                palette_names.append("")
                continue
            bname = name_tag.value
            palette_names.append(bname)
            if bname == "minecraft:structure_void":
                warnings.append(f"palette[{idx}] contains minecraft:structure_void (prefer omitting void voxels)")

            if "Properties" in entry:
                props = entry["Properties"]
                if not isinstance(props, NBTCompound):
                    errors.append(f"palette[{idx}] Properties is not a Compound")
                elif len(props.value) == 0:
                    errors.append(f"palette[{idx}] has empty Properties compound (must be omitted)")
                else:
                    for pk, pv in props.value.items():
                        if not isinstance(pv, NBTString):
                            errors.append(f"palette[{idx}] ({bname}) property {pk!r} value must be NBTString")
                            continue
                        if pk in _KNOWN_PROP_VALUES:
                            if pv.value not in _KNOWN_PROP_VALUES[pk]:
                                errors.append(
                                    f"palette[{idx}] ({bname}) invalid value {pv.value!r} for property {pk!r}"
                                )
                        else:
                            warnings.append(
                                f"palette[{idx}] ({bname}) unrecognized property key {pk!r}={pv.value!r}"
                            )
                        # Extra sanity for stair/slab/door mismatches
                        if bname.endswith("_stairs") and pk == "half" and pv.value not in {"top", "bottom"}:
                            errors.append(f"palette[{idx}] ({bname}) stair half must be top/bottom, got {pv.value!r}")
                        if bname.endswith("_door") and pk == "half" and pv.value not in {"upper", "lower"}:
                            errors.append(f"palette[{idx}] ({bname}) door half must be upper/lower, got {pv.value!r}")

    # blocks
    blocks_tag = root.get("blocks")
    seen_pos = set()
    air_count = 0
    solid_count = 0
    block_count = 0
    if not isinstance(blocks_tag, NBTList) or blocks_tag.elem_tag_id != TAG_COMPOUND:
        errors.append("Missing or invalid 'blocks' (expected List[Compound])")
    else:
        sx, sy, sz = size
        pal_len = len(palette_names)
        block_count = len(blocks_tag.value)
        for idx, b in enumerate(blocks_tag.value):
            if not isinstance(b, NBTCompound):
                errors.append(f"blocks[{idx}] is not a Compound")
                continue
            pos_tag = b.get("pos")
            state_tag = b.get("state")
            if not isinstance(pos_tag, NBTList) or len(pos_tag.value) != 3:
                errors.append(f"blocks[{idx}] invalid pos")
                continue
            px, py, pz = (int(pos_tag.value[0].value), int(pos_tag.value[1].value), int(pos_tag.value[2].value))
            if not (0 <= px < sx and 0 <= py < sy and 0 <= pz < sz):
                errors.append(f"blocks[{idx}] pos ({px},{py},{pz}) out of bounds {size}")
            if (px, py, pz) in seen_pos:
                errors.append(f"Duplicate block at pos ({px},{py},{pz})")
            seen_pos.add((px, py, pz))

            if not isinstance(state_tag, NBTInt) or not (0 <= state_tag.value < pal_len):
                errors.append(f"blocks[{idx}] invalid palette state {state_tag}")
                continue
            bname = palette_names[state_tag.value]
            if bname in ("minecraft:air", "minecraft:cave_air", "minecraft:void_air"):
                air_count += 1
            else:
                solid_count += 1

    # entities
    ent_tag = root.get("entities")
    if not isinstance(ent_tag, NBTList):
        errors.append("Missing 'entities' list")

    report = {
        "ok": len(errors) == 0,
        "path": str(p),
        "size": list(size),
        "palette_size": len(palette_names),
        "block_count": block_count,
        "solid_count": solid_count,
        "air_count": air_count,
        "errors": errors,
        "warnings": warnings,
    }
    if strict and errors:
        raise ValueError(f"NBT validation failed for {p}:\n  - " + "\n  - ".join(errors))
    return report


# ---------------------------------------------------------------------------
# VoxelStructure — High-Level Gothic/Architectural Builder
# ---------------------------------------------------------------------------
class VoxelStructure:
    """
    Mutable 3D voxel grid for authoring Minecraft 1.20.1 Structure `.nbt` files.

    Unset cells are omitted from the NBT (`structure_void` semantics — existing
    world terrain is untouched). Explicitly setting `"minecraft:air"` (or using
    `carve(...)`) writes air to the NBT so interiors carve cleanly out of rock/hills.
    """

    def __init__(self, sx: int, sy: int, sz: int, seed: int = 42, name: str = ""):
        if sx <= 0 or sy <= 0 or sz <= 0:
            raise ValueError(f"Dimensions must be positive, got ({sx}, {sy}, {sz})")
        self.sx = int(sx)
        self.sy = int(sy)
        self.sz = int(sz)
        self.seed = int(seed)
        self.name = name
        # Maps (x, y, z) -> (block_name, sorted_props_tuple)
        self._blocks: Dict[Tuple[int, int, int], Tuple[str, Tuple[Tuple[str, str], ...]]] = {}
        # Optional block-entity NBT per (x, y, z)
        self._block_nbt: Dict[Tuple[int, int, int], NBTCompound] = {}
        # Named relative anchors (NPCs, chests, coffins, seals, spawn, doors, etc.)
        self._anchors: Dict[str, Dict[str, Any]] = {}
        self.clipped_count: int = 0

    # --- Basic Grid Operations ---------------------------------------------
    def in_bounds(self, x: int, y: int, z: int) -> bool:
        return 0 <= x < self.sx and 0 <= y < self.sy and 0 <= z < self.sz

    def set(
        self,
        x: int,
        y: int,
        z: int,
        block_spec: Optional[BlockSpec],
        *,
        nbt: Optional[NBTCompound] = None,
        overwrite: bool = True,
        strict: bool = False,
    ) -> None:
        ix, iy, iz = int(x), int(y), int(z)
        if not self.in_bounds(ix, iy, iz):
            if strict:
                raise IndexError(
                    f"Coordinate ({ix}, {iy}, {iz}) outside ({self.sx}, {self.sy}, {self.sz})"
                )
            self.clipped_count += 1
            return

        key = (ix, iy, iz)
        if not overwrite and key in self._blocks:
            return

        if block_spec is None:
            self._blocks.pop(key, None)
            self._block_nbt.pop(key, None)
            return

        bname, props = parse_block_spec(block_spec)
        if bname == "minecraft:structure_void":
            self._blocks.pop(key, None)
            self._block_nbt.pop(key, None)
            return

        self._blocks[key] = (bname, props)
        if nbt is not None:
            self._block_nbt[key] = nbt
        else:
            self._block_nbt.pop(key, None)

    def get(self, x: int, y: int, z: int) -> Optional[Tuple[str, Tuple[Tuple[str, str], ...]]]:
        return self._blocks.get((int(x), int(y), int(z)))

    def clear_void(self, x0: int, y0: int, z0: int, x1: int, y1: int, z1: int) -> None:
        """Reset region to structure_void (omitted from NBT so terrain stays untouched)."""
        x0, x1 = min(x0, x1), max(x0, x1)
        y0, y1 = min(y0, y1), max(y0, y1)
        z0, z1 = min(z0, z1), max(z0, z1)
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                for z in range(z0, z1 + 1):
                    self._blocks.pop((x, y, z), None)
                    self._block_nbt.pop((x, y, z), None)

    def carve(self, x0: int, y0: int, z0: int, x1: int, y1: int, z1: int) -> None:
        """Explicitly fill region with `minecraft:air` so interiors carve cleanly."""
        self.fill(x0, y0, z0, x1, y1, z1, "minecraft:air")

    def fill(
        self,
        x0: int,
        y0: int,
        z0: int,
        x1: int,
        y1: int,
        z1: int,
        block_spec: Optional[BlockSpec],
        *,
        overwrite: bool = True,
    ) -> None:
        x0, x1 = min(int(x0), int(x1)), max(int(x0), int(x1))
        y0, y1 = min(int(y0), int(y1)), max(int(y0), int(y1))
        z0, z1 = min(int(z0), int(z1)), max(int(z0), int(z1))
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                for z in range(z0, z1 + 1):
                    self.set(x, y, z, block_spec, overwrite=overwrite)

    def weathered_fill(
        self,
        x0: int,
        y0: int,
        z0: int,
        x1: int,
        y1: int,
        z1: int,
        palette: Union[Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]],
        *,
        seed: Optional[int] = None,
        overwrite: bool = True,
        shell_only: bool = False,
    ) -> None:
        """
        Fill a box with a deterministic weighted block mix (zero monotonous flat walls).

        `palette` example:
            [("minecraft:deepslate_bricks", 0.55),
             ("minecraft:cracked_deepslate_bricks", 0.25),
             ("minecraft:mossy_stone_bricks", 0.12),
             ("minecraft:tuff", 0.08)]
        """
        s = self.seed if seed is None else int(seed)
        x0, x1 = min(int(x0), int(x1)), max(int(x0), int(x1))
        y0, y1 = min(int(y0), int(y1)), max(int(y0), int(y1))
        z0, z1 = min(int(z0), int(z1)), max(int(z0), int(z1))
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                for z in range(z0, z1 + 1):
                    if shell_only and (x0 < x < x1 and y0 < y < y1 and z0 < z < z1):
                        continue
                    blk = _choose_weighted(palette, s, x, y, z)
                    self.set(x, y, z, blk, overwrite=overwrite)

    def hollow_box(
        self,
        x0: int,
        y0: int,
        z0: int,
        x1: int,
        y1: int,
        z1: int,
        wall_block: Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]],
        *,
        floor_block: Optional[Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]]] = None,
        ceiling_block: Optional[Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]]] = None,
        corner_block: Optional[BlockSpec] = None,
        interior: Optional[BlockSpec] = "minecraft:air",
        seed: Optional[int] = None,
    ) -> None:
        """
        Hollow enclosure supporting weighted weathering palettes for walls/floor/ceiling,
        optional reinforced corner quoins, and explicit interior air carving.
        """
        s = self.seed if seed is None else int(seed)
        x0, x1 = min(int(x0), int(x1)), max(int(x0), int(x1))
        y0, y1 = min(int(y0), int(y1)), max(int(y0), int(y1))
        z0, z1 = min(int(z0), int(z1)), max(int(z0), int(z1))
        fl = wall_block if floor_block is None else floor_block
        cl = wall_block if ceiling_block is None else ceiling_block

        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                for z in range(z0, z1 + 1):
                    on_x = x == x0 or x == x1
                    on_y_bot = y == y0
                    on_y_top = y == y1
                    on_z = z == z0 or z == z1

                    if on_y_bot:
                        self.set(x, y, z, _choose_weighted(fl, s + 11, x, y, z))
                    elif on_y_top:
                        self.set(x, y, z, _choose_weighted(cl, s + 23, x, y, z))
                    elif on_x and on_z and corner_block is not None:
                        self.set(x, y, z, corner_block)
                    elif on_x or on_z:
                        self.set(x, y, z, _choose_weighted(wall_block, s, x, y, z))
                    elif interior is not None:
                        self.set(x, y, z, interior)

    # --- Architectural Helpers ---------------------------------------------
    def pitched_roof(
        self,
        x0: int,
        z0: int,
        x1: int,
        z1: int,
        y_base: int,
        *,
        axis: str = "x",
        stair_block: str = "minecraft:deepslate_tile_stairs",
        slab_block: str = "minecraft:deepslate_tile_slab",
        full_block: Optional[str] = None,
        ridge_block: Optional[str] = None,
        gable_blocks: Optional[Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]]] = None,
        trim_stair: Optional[str] = None,
        overhang: int = 1,
        steep: bool = False,
        add_soffit: bool = True,
        carve_attic: bool = True,
        seed: Optional[int] = None,
    ) -> int:
        """
        Generate a true overhanging pitched Minecraft roof with upside-down eaves
        soffit stairs, contrasting gable border trim, filled triangular gable walls,
        and a clean ridge cap.

        `axis='x'`: ridge runs along X (slopes face North `-Z` and South `+Z`).
        `axis='z'`: ridge runs along Z (slopes face West `-X` and East `+X`).

        Returns the highest Y coordinate (`y_top`) reached by the ridge.
        """
        s = self.seed if seed is None else int(seed)
        x0, x1 = min(int(x0), int(x1)), max(int(x0), int(x1))
        z0, z1 = min(int(z0), int(z1)), max(int(z0), int(z1))
        y_base = int(y_base)
        overhang = max(0, int(overhang))

        if axis not in ("x", "z"):
            raise ValueError(f"axis must be 'x' or 'z', got {axis!r}")

        if full_block is None:
            # Derive matching full block from stair name if possible
            base = stair_block.replace("_stairs", "")
            if base.endswith("_brick"):
                base += "s"
            elif base.endswith("_tile"):
                base += "s"
            full_block = base

        trim = trim_stair or stair_block

        # Map into (along_axis, across_axis) coordinates
        if axis == "x":
            a0, a1 = x0, x1
            b0, b1 = z0, z1
            dir_low_to_mid = "south"  # stairs on low-Z side face +Z (south)
            dir_high_to_mid = "north"  # stairs on high-Z side face -Z (north)
            to_xyz = lambda a, y, b: (a, y, b)
        else:
            a0, a1 = z0, z1
            b0, b1 = x0, x1
            dir_low_to_mid = "east"   # stairs on low-X side face +X (east)
            dir_high_to_mid = "west"  # stairs on high-X side face -X (west)
            to_xyz = lambda a, y, b: (b, y, a)

        # Roof spans across [b0 - overhang .. b1 + overhang] and along [a0 - overhang .. a1 + overhang]
        rb0 = b0 - overhang
        rb1 = b1 + overhang
        ra0 = a0 - overhang
        ra1 = a1 + overhang

        span = rb1 - rb0 + 1
        half_steps = span // 2
        odd_span = (span % 2) == 1
        step_dy = 2 if steep else 1
        y_top = y_base

        # First carve interior attic space under the roof slope (inside the building footprint)
        if carve_attic:
            for step in range(half_steps):
                b_low = rb0 + step
                b_high = rb1 - step
                y_level = y_base + step * step_dy
                inner_b0 = max(b0 + 1, b_low + 1)
                inner_b1 = min(b1 - 1, b_high - 1)
                if inner_b0 <= inner_b1:
                    for dy in range(step_dy):
                        for a in range(a0 + 1, a1):
                            for b in range(inner_b0, inner_b1 + 1):
                                self.set(*to_xyz(a, y_level + dy, b), "minecraft:air")

        # Fill triangular gable end walls at a0 and a1
        if gable_blocks is not None:
            for step in range(half_steps):
                b_low = rb0 + step
                b_high = rb1 - step
                y_level = y_base + step * step_dy
                gb0 = max(b0, b_low + 1)
                gb1 = min(b1, b_high - 1)
                if gb0 <= gb1:
                    for dy in range(step_dy):
                        for a in (a0, a1):
                            for b in range(gb0, gb1 + 1):
                                gx, gy, gz = to_xyz(a, y_level + dy, b)
                                self.set(gx, gy, gz, _choose_weighted(gable_blocks, s + 31, gx, gy, gz))
            if odd_span:
                b_mid = rb0 + half_steps
                y_mid = y_base + half_steps * step_dy
                for a in (a0, a1):
                    gx, gy, gz = to_xyz(a, y_mid - 1, b_mid)
                    if gy >= y_base:
                        self.set(gx, gy, gz, _choose_weighted(gable_blocks, s + 31, gx, gy, gz))

        # Place sloped roof rafters & stairs
        for step in range(half_steps):
            b_low = rb0 + step
            b_high = rb1 - step
            y_cur = y_base + step * step_dy

            for a in range(ra0, ra1 + 1):
                is_edge = (a == ra0 or a == ra1)
                st = trim if is_edge else stair_block

                if steep:
                    # Steep Gothic 2:1 slope: full block base + stair above + underside soffit
                    self.set(*to_xyz(a, y_cur, b_low), full_block)
                    self.set(*to_xyz(a, y_cur + 1, b_low), f"{st}[facing={dir_low_to_mid},half=bottom]")
                    self.set(*to_xyz(a, y_cur, b_high), full_block)
                    self.set(*to_xyz(a, y_cur + 1, b_high), f"{st}[facing={dir_high_to_mid},half=bottom]")
                    if add_soffit and (is_edge or step == 0):
                        if y_cur - 1 >= 0:
                            self.set(
                                *to_xyz(a, y_cur - 1, b_low),
                                f"{st}[facing={dir_high_to_mid},half=top]",
                                overwrite=False,
                            )
                            self.set(
                                *to_xyz(a, y_cur - 1, b_high),
                                f"{st}[facing={dir_low_to_mid},half=top]",
                                overwrite=False,
                            )
                    y_top = max(y_top, y_cur + 1)
                else:
                    # Classic 45-degree medieval slope
                    self.set(*to_xyz(a, y_cur, b_low), f"{st}[facing={dir_low_to_mid},half=bottom]")
                    self.set(*to_xyz(a, y_cur, b_high), f"{st}[facing={dir_high_to_mid},half=bottom]")
                    # Backing block underneath interior roof steps so no diagonal light leaks
                    if step > 0 and add_soffit:
                        self.set(
                            *to_xyz(a, y_cur - 1, b_low),
                            f"{st}[facing={dir_high_to_mid},half=top]",
                        )
                        self.set(
                            *to_xyz(a, y_cur - 1, b_high),
                            f"{st}[facing={dir_low_to_mid},half=top]",
                        )
                    y_top = max(y_top, y_cur)

        # Ridge cap
        if odd_span:
            b_mid = rb0 + half_steps
            y_ridge = y_base + half_steps * step_dy
            for a in range(ra0, ra1 + 1):
                is_edge = (a == ra0 or a == ra1)
                if steep:
                    self.set(*to_xyz(a, y_ridge - 1, b_mid), full_block)
                    cap = ridge_block if (ridge_block and not is_edge) else f"{slab_block}[type=bottom]"
                    self.set(*to_xyz(a, y_ridge, b_mid), cap)
                    y_top = max(y_top, y_ridge)
                else:
                    # Clean ridge: solid core block under slab cap
                    self.set(*to_xyz(a, y_ridge - 1, b_mid), full_block)
                    cap = ridge_block if ridge_block else f"{slab_block}[type=bottom]"
                    self.set(*to_xyz(a, y_ridge, b_mid), cap)
                    y_top = max(y_top, y_ridge)
        else:
            # Even span: top two stairs meet; add subtle ridge slabs above the seam
            y_ridge = y_base + (half_steps - 1) * step_dy + (2 if steep else 1)
            b_mid_l = rb0 + half_steps - 1
            b_mid_r = rb0 + half_steps
            cap = ridge_block if ridge_block else f"{slab_block}[type=bottom]"
            for a in range(ra0, ra1 + 1):
                self.set(*to_xyz(a, y_ridge, b_mid_l), cap)
                self.set(*to_xyz(a, y_ridge, b_mid_r), cap)
            y_top = max(y_top, y_ridge)

        return y_top

    def gothic_arch(
        self,
        cx: int,
        y_base: int,
        cz: int,
        width: int,
        height: int,
        *,
        axis: str = "x",
        depth: int = 1,
        block: str = "minecraft:polished_deepslate",
        stair_block: str = "minecraft:polished_deepslate_stairs",
        slab_block: str = "minecraft:polished_deepslate_slab",
        fill_interior: Optional[BlockSpec] = "minecraft:air",
        keystone_block: Optional[str] = "minecraft:chiseled_deepslate",
    ) -> None:
        """
        Build a pointed Gothic arch opening with carved interior, flanking piers,
        corbelled upside-down arch stairs, and an optional chiseled keystone.

        `width` is the clear interior opening width (minimum 1, odd widths center cleanly).
        `height` is the total interior arch height from `y_base` to apex.
        `axis='x'`: arch spans along X (passage goes along Z).
        `axis='z'`: arch spans along Z (passage goes along X).
        """
        width = max(1, int(width))
        height = max(3, int(height))
        depth = max(1, int(depth))
        if axis not in ("x", "z"):
            raise ValueError(f"axis must be 'x' or 'z', got {axis!r}")

        half_w = width // 2
        even_w = (width % 2) == 0
        # Span indices relative to center: [-half_w .. +half_w] (or [-half_w .. half_w-1] if even)
        u_min = -half_w
        u_max = (half_w - 1) if even_w else half_w
        pier_l = u_min - 1
        pier_r = u_max + 1

        # Pointed Gothic spring height (~55% up the opening)
        spring_h = max(1, int(round(height * 0.55)))
        arch_rise = max(1, height - spring_h)

        if axis == "x":
            dir_out_l, dir_out_r = "west", "east"
            to_xyz = lambda u, y, d: (cx + u, y, cz + d)
        else:
            dir_out_l, dir_out_r = "north", "south"
            to_xyz = lambda u, y, d: (cx + d, y, cz + u)

        d_start = -(depth // 2)
        d_end = d_start + depth - 1

        for d in range(d_start, d_end + 1):
            # Flanking piers up to full height + 1
            for y in range(y_base, y_base + height + 1):
                self.set(*to_xyz(pier_l, y, d), block)
                self.set(*to_xyz(pier_r, y, d), block)

            # Carve lower rectangular section
            if fill_interior is not None:
                for y in range(y_base, y_base + spring_h):
                    for u in range(u_min, u_max + 1):
                        self.set(*to_xyz(u, y, d), fill_interior)

            # Upper pointed arch curve
            for dy in range(arch_rise + 1):
                y = y_base + spring_h + dy
                t = dy / float(max(1, arch_rise))
                # Narrow inward smoothly toward apex
                inset = int(math.floor(t * (width / 2.0)))
                open_l = u_min + inset
                open_r = u_max - inset

                for u in range(u_min, u_max + 1):
                    if dy == arch_rise:
                        # Crown / keystone row
                        if u == 0 and keystone_block:
                            self.set(*to_xyz(u, y, d), keystone_block)
                        else:
                            self.set(*to_xyz(u, y, d), block)
                    elif open_l < u < open_r:
                        if fill_interior is not None:
                            self.set(*to_xyz(u, y, d), fill_interior)
                    elif u == open_l and u == open_r:
                        # Pointed apex soffit: top slab or air if last open row
                        if dy == arch_rise - 1:
                            self.set(*to_xyz(u, y, d), f"{slab_block}[type=top]")
                        elif fill_interior is not None:
                            self.set(*to_xyz(u, y, d), fill_interior)
                    elif u == open_l:
                        # Left corbel stair facing outward-left (sloping up-right into arch)
                        self.set(*to_xyz(u, y, d), f"{stair_block}[facing={dir_out_l},half=top]")
                    elif u == open_r:
                        self.set(*to_xyz(u, y, d), f"{stair_block}[facing={dir_out_r},half=top]")
                    else:
                        self.set(*to_xyz(u, y, d), block)

    def ribbed_vault(
        self,
        x0: int,
        z0: int,
        x1: int,
        z1: int,
        y_spring: int,
        arch_height: int,
        *,
        axis: str = "z",
        rib_block: str = "minecraft:polished_deepslate",
        rib_stair: str = "minecraft:polished_deepslate_stairs",
        rib_slab: str = "minecraft:polished_deepslate_slab",
        web_block: Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]] = "minecraft:deepslate_bricks",
        rib_spacing: int = 4,
        carve_interior: bool = True,
        seed: Optional[int] = None,
    ) -> int:
        """
        Build a Gothic ribbed barrel/pointed vault ceiling spanning a hall.
        `axis='z'`: hall runs along Z; transverse ribs arch across X.
        `axis='x'`: hall runs along X; transverse ribs arch across Z.
        Returns apex Y coordinate.
        """
        s = self.seed if seed is None else int(seed)
        x0, x1 = min(int(x0), int(x1)), max(int(x0), int(x1))
        z0, z1 = min(int(z0), int(z1)), max(int(z0), int(z1))
        y_spring = int(y_spring)
        arch_height = max(2, int(arch_height))
        rib_spacing = max(2, int(rib_spacing))

        if axis == "z":
            a0, a1 = z0, z1
            b0, b1 = x0, x1
            dir_l, dir_r = "west", "east"
            to_xyz = lambda a, y, b: (b, y, a)
        elif axis == "x":
            a0, a1 = x0, x1
            b0, b1 = z0, z1
            dir_l, dir_r = "north", "south"
            to_xyz = lambda a, y, b: (a, y, b)
        else:
            raise ValueError(f"axis must be 'x' or 'z', got {axis!r}")

        span = b1 - b0 + 1
        half_span = max(1.0, (span - 1) / 2.0)
        b_mid = (b0 + b1) / 2.0

        for a in range(a0, a1 + 1):
            is_rib = (a == a0) or (a == a1) or ((a - a0) % rib_spacing == 0)
            for b in range(b0, b1 + 1):
                dist = abs(b - b_mid) / half_span  # 0 at center, 1 at outer wall
                # Pointed Gothic profile (ogive-like)
                y_curve = y_spring + int(round(arch_height * (1.0 - dist ** 1.35)))
                if carve_interior and b0 < b < b1:
                    for y in range(y_spring, y_curve):
                        self.set(*to_xyz(a, y, b), "minecraft:air")

                gx, gy, gz = to_xyz(a, y_curve, b)
                if is_rib:
                    self.set(gx, gy, gz, rib_block)
                    # Add corbel stair just underneath the rib curve for smooth Gothic arch
                    if b0 < b < b1 and y_curve > y_spring:
                        if b < b_mid:
                            self.set(*to_xyz(a, y_curve - 1, b), f"{rib_stair}[facing={dir_l},half=top]")
                        elif b > b_mid:
                            self.set(*to_xyz(a, y_curve - 1, b), f"{rib_stair}[facing={dir_r},half=top]")
                        else:
                            self.set(*to_xyz(a, y_curve - 1, b), f"{rib_slab}[type=top]")
                else:
                    # Ridge spine runs continuously down the center
                    if abs(b - b_mid) <= 0.5:
                        self.set(gx, gy, gz, rib_block)
                    else:
                        self.set(gx, gy, gz, _choose_weighted(web_block, s + 53, gx, gy, gz))
                    # Seal one block above on steep curves so roof never leaks diagonally
                    if y_curve + 1 <= y_spring + arch_height:
                        self.set(*to_xyz(a, y_curve + 1, b), _choose_weighted(web_block, s + 59, gx, gy + 1, gz), overwrite=False)

        return y_spring + arch_height

    def flying_buttress(
        self,
        x: int,
        y_base: int,
        z: int,
        direction: str,
        height: int,
        *,
        reach: int = 3,
        block: Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]] = "minecraft:deepslate_bricks",
        trim_block: str = "minecraft:polished_deepslate",
        stair_block: str = "minecraft:deepslate_brick_stairs",
        wall_block: str = "minecraft:deepslate_brick_wall",
        cap_slab: str = "minecraft:polished_deepslate_slab",
        seed: Optional[int] = None,
    ) -> None:
        """
        Build a Gothic flying buttress projecting outward from a wall at `(x, y_base, z)`
        in `direction` (`north`, `south`, `east`, `west`).
        """
        if direction not in ("north", "south", "east", "west"):
            raise ValueError(f"direction must be cardinal N/S/E/W, got {direction!r}")
        s = self.seed if seed is None else int(seed)
        dx, _, dz = _DIRECTION_VEC[direction]
        opp = _DIRECTION_OPPOSITE[direction]
        height = max(4, int(height))
        reach = max(2, int(reach))

        # Outer pier at distance `reach`
        px = x + dx * reach
        pz = z + dz * reach
        pier_h = max(3, height - reach)

        # Stepped footing at pier base
        self.set(px, y_base, pz, trim_block)
        if y_base > 0:
            self.set(px + dx, y_base, pz + dz, f"{stair_block}[facing={opp},half=bottom]")
        for dy in range(1, pier_h):
            self.set(px, y_base + dy, pz, _choose_weighted(block, s + 71, px, y_base + dy, pz))
        # Pinnacle atop outer pier
        self.set(px, y_base + pier_h, pz, trim_block)
        self.set(px, y_base + pier_h + 1, pz, wall_block)
        self.set(px, y_base + pier_h + 2, pz, f"{cap_slab}[type=bottom]")

        # Flying diagonal flyer arch from pier up to main wall
        for step in range(1, reach):
            fx = px - dx * step
            fz = pz - dz * step
            fy = y_base + pier_h - 1 + step
            self.set(fx, fy, fz, f"{stair_block}[facing={opp},half=bottom]")
            if fy - 1 >= y_base:
                self.set(fx, fy - 1, fz, f"{stair_block}[facing={direction},half=top]")

        # Wall corbel anchor where flyer meets main wall
        self.set(x, y_base + pier_h + reach - 1, z, trim_block)

    def pillar_with_base_cap(
        self,
        x: int,
        y_base: int,
        z: int,
        height: int,
        *,
        shaft_block: Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]] = "minecraft:polished_deepslate",
        base_block: str = "minecraft:chiseled_deepslate",
        cap_block: Optional[str] = None,
        stair_block: Optional[str] = "minecraft:polished_deepslate_stairs",
        add_trim_stairs: bool = False,
        seed: Optional[int] = None,
    ) -> None:
        """Build a vertical architectural pillar with plinth base and capital."""
        s = self.seed if seed is None else int(seed)
        height = max(2, int(height))
        cap = cap_block or base_block
        self.set(x, y_base, z, base_block)
        for dy in range(1, height - 1):
            self.set(x, y_base + dy, z, _choose_weighted(shaft_block, s + 83, x, y_base + dy, z))
        self.set(x, y_base + height - 1, z, cap)

        if add_trim_stairs and stair_block:
            for dname, (dx, _, dz) in (("north", (0, 0, -1)), ("south", (0, 0, 1)), ("east", (1, 0, 0)), ("west", (-1, 0, 0))):
                opp = _DIRECTION_OPPOSITE[dname]
                self.set(x + dx, y_base, z + dz, f"{stair_block}[facing={opp},half=bottom]", overwrite=False)
                self.set(x + dx, y_base + height - 1, z + dz, f"{stair_block}[facing={opp},half=top]", overwrite=False)

    def stained_window(
        self,
        cx: int,
        y_base: int,
        cz: int,
        width: int,
        height: int,
        *,
        axis: str = "x",
        pane_block: str = "minecraft:gray_stained_glass_pane",
        accent_pane: Optional[str] = None,
        frame_stair: str = "minecraft:polished_deepslate_stairs",
        sill_slab: str = "minecraft:polished_deepslate_slab",
        mullion_block: Optional[str] = "minecraft:iron_bars",
        arch_top: bool = True,
    ) -> None:
        """
        Build a recessed Gothic stained-glass lancet window with sill, pointed arch head,
        and optional central iron/stone mullion.
        `axis='x'`: window lies in an X-running wall (faces North/South).
        `axis='z'`: window lies in a Z-running wall (faces East/West).
        """
        width = max(1, int(width))
        height = max(2, int(height))
        half_w = width // 2
        even_w = (width % 2) == 0
        u_min = -half_w
        u_max = (half_w - 1) if even_w else half_w

        if axis == "x":
            to_xyz = lambda u, y: (cx + u, y, cz)
            pane_axes = "east=true,west=true"
            dir_l, dir_r = "west", "east"
        elif axis == "z":
            to_xyz = lambda u, y: (cx, y, cz + u)
            pane_axes = "north=true,south=true"
            dir_l, dir_r = "north", "south"
        else:
            raise ValueError(f"axis must be 'x' or 'z', got {axis!r}")

        # Window sill directly underneath
        for u in range(u_min, u_max + 1):
            self.set(*to_xyz(u, y_base - 1), f"{sill_slab}[type=top]")

        # Glass body
        for dy in range(height):
            y = y_base + dy
            is_top = dy == height - 1
            for u in range(u_min, u_max + 1):
                if arch_top and is_top and width >= 3 and (u == u_min or u == u_max):
                    facing = dir_l if u == u_min else dir_r
                    self.set(*to_xyz(u, y), f"{frame_stair}[facing={facing},half=top]")
                elif mullion_block and width >= 3 and u == 0 and dy < height - 1 and (dy % 2 == 1):
                    self.set(*to_xyz(u, y), mullion_block)
                else:
                    use_pane = accent_pane if (accent_pane and (dy == height - 1 or (u == 0 and dy == height // 2))) else pane_block
                    if "_pane" in use_pane and "[" not in use_pane:
                        self.set(*to_xyz(u, y), f"{use_pane}[{pane_axes}]")
                    else:
                        self.set(*to_xyz(u, y), use_pane)

    def hanging_lantern(
        self,
        x: int,
        y_ceiling: int,
        z: int,
        chain_len: int = 2,
        *,
        lantern: str = "minecraft:soul_lantern",
        chain: str = "minecraft:chain",
    ) -> None:
        """Hang a lantern from `y_ceiling` downward by `chain_len` chain blocks."""
        chain_len = max(0, int(chain_len))
        for i in range(chain_len):
            self.set(x, y_ceiling - i, z, f"{chain}[axis=y]")
        self.set(x, y_ceiling - chain_len, z, f"{lantern}[hanging=true]")

    def spiral_staircase(
        self,
        cx: int,
        y_start: int,
        y_end: int,
        cz: int,
        *,
        radius: int = 2,
        step_block: str = "minecraft:deepslate_brick_stairs",
        slab_block: str = "minecraft:deepslate_brick_slab",
        center_block: str = "minecraft:polished_deepslate",
        wall_block: Optional[Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]]] = None,
        clockwise: bool = True,
        carve_headroom: bool = True,
        seed: Optional[int] = None,
    ) -> None:
        """
        Build a walkable spiral staircase between `y_start` and `y_end` around a central
        stone column, automatically carving 3 blocks of headroom above each tread.
        """
        s = self.seed if seed is None else int(seed)
        y_lo, y_hi = min(int(y_start), int(y_end)), max(int(y_start), int(y_end))
        radius = max(1, int(radius))

        # 8-step ring around center (dx, dz, stair_facing_upward)
        ring = [
            (0, -1, "east"),
            (1, -1, "south"),
            (1, 0, "south"),
            (1, 1, "west"),
            (0, 1, "west"),
            (-1, 1, "north"),
            (-1, 0, "north"),
            (-1, -1, "east"),
        ]
        if not clockwise:
            ring = [(dx, dz, _DIRECTION_OPPOSITE[f]) for dx, dz, f in reversed(ring)]

        # Optional enclosing cylindrical shaft wall
        if wall_block is not None:
            r_outer = radius + 1
            for y in range(y_lo, y_hi + 4):
                for dx in range(-r_outer, r_outer + 1):
                    for dz in range(-r_outer, r_outer + 1):
                        dist_sq = dx * dx + dz * dz
                        if radius * radius < dist_sq <= (r_outer + 0.35) ** 2:
                            self.set(
                                cx + dx,
                                y,
                                cz + dz,
                                _choose_weighted(wall_block, s + 97, cx + dx, y, cz + dz),
                            )

        # Carve circular stairwell interior first
        if carve_headroom:
            for y in range(y_lo, y_hi + 4):
                for dx in range(-radius, radius + 1):
                    for dz in range(-radius, radius + 1):
                        if dx == 0 and dz == 0:
                            continue
                        if dx * dx + dz * dz <= radius * radius + 1:
                            self.set(cx + dx, y, cz + dz, "minecraft:air")

        # Central column
        for y in range(y_lo, y_hi + 3):
            self.set(cx, y, cz, center_block)

        # Place ascending treads (1 block rise per step)
        for idx, y in enumerate(range(y_lo, y_hi + 1)):
            dx, dz, facing = ring[idx % len(ring)]
            for r in range(1, radius + 1):
                sx_p = cx + dx * r
                sz_p = cz + dz * r
                if abs(dx) == 1 and abs(dz) == 1:
                    # Corner landing: solid slab/top landing
                    self.set(sx_p, y, sz_p, f"{slab_block}[type=top]")
                else:
                    self.set(sx_p, y, sz_p, f"{step_block}[facing={facing},half=bottom]")

    def foundation_skirt(
        self,
        x0: int,
        z0: int,
        x1: int,
        z1: int,
        y_ground: int,
        *,
        depth: int = 3,
        palette: Optional[Union[Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]]] = None,
        taper: bool = True,
        seed: Optional[int] = None,
    ) -> None:
        """
        Build a natural grounded stone/mossy-cobble foundation apron underneath a
        surface building (`y_ground - depth` up to `y_ground - 1`) so it anchors cleanly
        on uneven hillsides without floating corners.
        """
        s = self.seed if seed is None else int(seed)
        x0, x1 = min(int(x0), int(x1)), max(int(x0), int(x1))
        z0, z1 = min(int(z0), int(z1)), max(int(z0), int(z1))
        y_ground = int(y_ground)
        depth = max(1, int(depth))

        pal = palette or [
            ("minecraft:cobblestone", 0.35),
            ("minecraft:mossy_cobblestone", 0.30),
            ("minecraft:cobbled_deepslate", 0.20),
            ("minecraft:tuff", 0.15),
        ]

        for d in range(1, depth + 1):
            y = y_ground - d
            if y < 0:
                break
            expand = 1 if (taper and d >= 2) else 0
            for x in range(x0 - expand, x1 + expand + 1):
                for z in range(z0 - expand, z1 + expand + 1):
                    # Skip outer corners on expanded apron for natural organic look
                    if expand > 0 and (x in (x0 - expand, x1 + expand)) and (z in (z0 - expand, z1 + expand)):
                        if _spatial_hash01(s + 131, x, y, z) < 0.65:
                            continue
                    self.set(x, y, z, _choose_weighted(pal, s + 137, x, y, z), overwrite=False)

    def spire(
        self,
        cx: int,
        y_base: int,
        cz: int,
        base_radius: int,
        height: int,
        *,
        block: Union[BlockSpec, Dict[BlockSpec, float], Sequence[Tuple[BlockSpec, float]]] = "minecraft:deepslate_tiles",
        wall_block: str = "minecraft:deepslate_tile_wall",
        fence_block: str = "minecraft:dark_oak_fence",
        finial: str = "minecraft:lightning_rod",
        seed: Optional[int] = None,
    ) -> int:
        """Build a dramatic tapered Gothic needle spire atop a tower or roof."""
        s = self.seed if seed is None else int(seed)
        height = max(4, int(height))
        base_radius = max(1, int(base_radius))
        for dy in range(height):
            y = y_base + dy
            t = dy / float(max(1, height - 1))
            r = base_radius * (1.0 - t)
            if r >= 0.75:
                ir = int(round(r))
                for dx in range(-ir, ir + 1):
                    for dz in range(-ir, ir + 1):
                        if abs(dx) + abs(dz) <= ir + (1 if ir >= 2 else 0) and max(abs(dx), abs(dz)) <= ir:
                            self.set(cx + dx, y, cz + dz, _choose_weighted(block, s + 149, cx + dx, y, cz + dz))
            elif dy == height - 1:
                self.set(cx, y, cz, finial)
            elif dy == height - 2:
                self.set(cx, y, cz, fence_block)
            else:
                self.set(cx, y, cz, wall_block)
        return y_base + height - 1

    def door(
        self,
        x: int,
        y_base: int,
        z: int,
        door_block: str = "minecraft:dark_oak_door",
        *,
        facing: str = "south",
        hinge: str = "left",
        open_door: bool = False,
    ) -> None:
        """Place both `lower` and `upper` halves of a Minecraft door correctly."""
        op = "true" if open_door else "false"
        self.set(x, y_base, z, f"{door_block}[facing={facing},half=lower,hinge={hinge},open={op}]")
        self.set(x, y_base + 1, z, f"{door_block}[facing={facing},half=upper,hinge={hinge},open={op}]")

    def bed(
        self,
        x: int,
        y: int,
        z: int,
        bed_block: str = "minecraft:red_bed",
        *,
        facing: str = "north",
    ) -> None:
        """Place both `foot` (at x,y,z) and `head` (one block in `facing`) halves of a bed."""
        dx, _, dz = _DIRECTION_VEC[facing]
        self.set(x, y, z, f"{bed_block}[facing={facing},part=foot,occupied=false]")
        self.set(x + dx, y, z + dz, f"{bed_block}[facing={facing},part=head,occupied=false]")

    def chest(
        self,
        x: int,
        y: int,
        z: int,
        *,
        facing: str = "south",
        chest_type: str = "single",
        trapped: bool = False,
        loot_table: Optional[str] = None,
    ) -> None:
        """Place a chest (or trapped chest) with optional vanilla loot table NBT."""
        b = "minecraft:trapped_chest" if trapped else "minecraft:chest"
        nbt = None
        if loot_table:
            nbt = NBTCompound({
                "id": NBTString("minecraft:trapped_chest" if trapped else "minecraft:chest"),
                "LootTable": NBTString(loot_table),
            })
        self.set(x, y, z, f"{b}[facing={facing},type={chest_type}]", nbt=nbt)

    # --- Anchors & Manifests -----------------------------------------------
    def anchor(self, name: str, x: int, y: int, z: int, **meta: Any) -> None:
        """Record a named relative anchor point (NPCs, chests, coffins, seals, spawn)."""
        entry: Dict[str, Any] = {"x": int(x), "y": int(y), "z": int(z)}
        if meta:
            entry.update(meta)
        self._anchors[str(name)] = entry

    @property
    def anchors(self) -> Dict[str, Dict[str, Any]]:
        return dict(self._anchors)

    def save_manifest(
        self,
        path: Union[str, Path],
        *,
        structure_id: Optional[str] = None,
        extra: Optional[Dict[str, Any]] = None,
    ) -> Path:
        p = Path(path)
        p.parent.mkdir(parents=True, exist_ok=True)
        payload: Dict[str, Any] = {
            "structure_id": structure_id or self.name or p.stem,
            "data_version": DATA_VERSION_1_20_1,
            "size": [self.sx, self.sy, self.sz],
            "stats": self.stats(),
            "anchors": self._anchors,
        }
        if extra:
            payload.update(extra)
        p.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return p

    # --- Stats & Serialization ---------------------------------------------
    def stats(self) -> Dict[str, int]:
        air = sum(1 for (b, _) in self._blocks.values() if b in ("minecraft:air", "minecraft:cave_air", "minecraft:void_air"))
        total = len(self._blocks)
        return {
            "total_blocks": total,
            "solid_blocks": total - air,
            "air_blocks": air,
            "unique_states": len(set(self._blocks.values())),
            "clipped_writes": self.clipped_count,
        }

    def to_nbt_compound(self) -> NBTCompound:
        """Convert this voxel grid into a Minecraft 1.20.1 StructureTemplate NBTCompound."""
        palette_map: Dict[Tuple[str, Tuple[Tuple[str, str], ...]], int] = {}
        palette_list: List[NBTCompound] = []
        blocks_list: List[NBTCompound] = []

        # Deterministic ordering (y, z, x) matches vanilla Minecraft templates
        for (x, y, z) in sorted(self._blocks.keys(), key=lambda p: (p[1], p[2], p[0])):
            state_key = self._blocks[(x, y, z)]
            bname, props = state_key
            if bname == "minecraft:structure_void":
                continue

            pal_idx = palette_map.get(state_key)
            if pal_idx is None:
                pal_idx = len(palette_list)
                palette_map[state_key] = pal_idx
                pal_entry = NBTCompound({"Name": NBTString(bname)})
                if props:
                    pal_entry["Properties"] = NBTCompound(
                        {k: NBTString(v) for k, v in props}
                    )
                palette_list.append(pal_entry)

            blk_entry = NBTCompound({
                "pos": NBTList(TAG_INT, [NBTInt(x), NBTInt(y), NBTInt(z)]),
                "state": NBTInt(pal_idx),
            })
            if (x, y, z) in self._block_nbt:
                blk_entry["nbt"] = self._block_nbt[(x, y, z)]
            blocks_list.append(blk_entry)

        # Ensure palette is never empty even for a completely empty structure
        if not palette_list:
            palette_list.append(NBTCompound({"Name": NBTString("minecraft:air")}))

        return NBTCompound({
            "DataVersion": NBTInt(DATA_VERSION_1_20_1),
            "size": NBTList(TAG_INT, [NBTInt(self.sx), NBTInt(self.sy), NBTInt(self.sz)]),
            "palette": NBTList(TAG_COMPOUND, palette_list),
            "blocks": NBTList(TAG_COMPOUND, blocks_list),
            "entities": NBTList(TAG_COMPOUND, []),
        })

    def save_nbt(self, path: Union[str, Path], *, validate: bool = True) -> Dict[str, Any]:
        """Write gzipped Minecraft 1.20.1 `.nbt` file and optionally round-trip validate it."""
        root = self.to_nbt_compound()
        out = write_nbt_file(path, root, root_name="", compress=True)
        if validate:
            return validate_nbt(out, strict=True)
        return {"ok": True, "path": str(out), "size": [self.sx, self.sy, self.sz]}

    @classmethod
    def from_nbt(cls, path: Union[str, Path]) -> "VoxelStructure":
        """Load an existing `.nbt` StructureTemplate into a `VoxelStructure`."""
        _, root = read_nbt_file(path)
        size_vals = [int(v.value) for v in root["size"].value]
        struct_obj = cls(size_vals[0], size_vals[1], size_vals[2], name=Path(path).stem)

        palette: List[Tuple[str, Tuple[Tuple[str, str], ...]]] = []
        for entry in root["palette"].value:
            bname = entry["Name"].value
            props_t: Tuple[Tuple[str, str], ...] = ()
            if "Properties" in entry:
                props_t = tuple(sorted((k, v.value) for k, v in entry["Properties"].value.items()))
            palette.append((bname, props_t))

        for blk in root["blocks"].value:
            pos = blk["pos"].value
            x, y, z = int(pos[0].value), int(pos[1].value), int(pos[2].value)
            state_idx = int(blk["state"].value)
            bname, props_t = palette[state_idx]
            if bname == "minecraft:structure_void":
                continue
            struct_obj._blocks[(x, y, z)] = (bname, props_t)
            if "nbt" in blk and isinstance(blk["nbt"], NBTCompound):
                struct_obj._block_nbt[(x, y, z)] = blk["nbt"]

        return struct_obj


# ---------------------------------------------------------------------------
# CLI Inspection / Validation Entry Point
# ---------------------------------------------------------------------------
def _main() -> int:
    import argparse

    ap = argparse.ArgumentParser(description="Validate or inspect Minecraft 1.20.1 .nbt structure files.")
    ap.add_argument("files", nargs="+", help="Path(s) to .nbt structure files")
    args = ap.parse_args()

    ok_all = True
    for f in args.files:
        rep = validate_nbt(f, strict=False)
        status = "PASS" if rep["ok"] else "FAIL"
        print(
            f"[{status}] {f} | size={rep.get('size')} | solid={rep.get('solid_count')} "
            f"| air={rep.get('air_count')} | palette={rep.get('palette_size')}"
        )
        for w in rep.get("warnings", []):
            print(f"  WARN: {w}")
        for e in rep.get("errors", []):
            print(f"  ERR : {e}")
        if not rep["ok"]:
            ok_all = False
    return 0 if ok_all else 1


if __name__ == "__main__":
    raise SystemExit(_main())
