# MCA Reborn 7.7.5 — Đặc tả Vá Tính Cách & Hội Thoại Cho 7 Vật Chứa (Gửi Claude Code)

> **Nguồn kiểm chứng:** Trích xuất trực tiếp từ JAR đang cài trong modpack: `minecraft-comes-alive-7.7.5+1.20.1-universal.jar` (và đối chiếu với `easy_npc-forge-1.20.1-7.22.2.jar` + `design/CONTRACT.md` v2.0.0).
> **Mục tiêu:** Thay vì bịa tính cách sơ sài từ con số 0, tài liệu này cung cấp **schema thực tế đã kiểm chứng** của MCA Reborn 7.7.5 để **Claude Code (người giữ lore)** vá trực tiếp dữ liệu tính cách, tâm trạng, phản ứng theo bối cảnh, quà tặng và hội thoại có chiều sâu cho 7 Vật Chứa (`elin`, `lucia`, `oda`, `wren`, `ines`, `yara`, `rosa`) mà **không vi phạm luật CANON v3** (nhân vật chính im lặng; tắt cưới dân làng thường).

---

## 1. Hệ thống Tính Cách, Tâm Trạng & Đặc Điểm có sẵn trong MCA Reborn 7.7.5

### 1.1 Enum `Personality` (21 tính cách hợp lệ + `unassigned`)
Trích từ `forge/net/conczin/mca/entity/ai/relationship/Personality.class` & `assets/mca/lang/en_us.json`:
`anxious`, `athletic`, `confident`, `crabby`, `extroverted`, `flirty`, `friendly`, `gloomy`, `greedy`, `grumpy`, `introverted`, `lazy`, `odd`, `peaceful`, `peppy`, `playful`, `relaxed`, `sensitive`, `shy`, `upbeat`, `witty`.

### 1.2 Enum `Mood` (7 trạng thái tâm trạng)
`depressed` → `sad` → `unhappy` → `passive` → `fine` → `happy` → `overjoyed`.

### 1.3 Ánh xạ hiện tại của 7 Vật Chứa (trong `05_choices_shrines_dialogue.js`)
| `vesselId` | Vai trò CANON v3 | MCA `Personality` hiện gắn | Vật phẩm cầm tay | `BREAST` / `WIDTH` | Trang phục MCA khóa cứng |
|---|---|---|---|---|---|
| `elin` | Người trông mộ (Gần tròn / Malyth) | `GLOOMY` | `minecraft:soul_lantern` | `0.72` / `0.44` | `mca:skins/clothing/normal/female/cultist/0.png` |
| `lucia` | Thánh nữ mù (Trăng tròn / Aureth) | `CONFIDENT` | `minecraft:bell` | `0.78` / `0.45` | `mca:skins/clothing/normal/female/cleric/0.png` |
| `oda` | Nữ thuyền trưởng (Khuyết dần / Thalor) | `EXTROVERTED` *(hoặc `ATHLETIC`)* | `minecraft:iron_sword` | `0.86` / `0.46` | `mca:skins/clothing/normal/female/fisherman/0.png` |
| `wren` | Thợ máy tim đồng (Hạ huyền / Veyra) | `UPBEAT` *(hoặc `WITTY`/`GRUMPY`)* | `create:wrench` | `0.70` / `0.43` | `mca:skins/clothing/normal/female/toolsmith/0.png` |
| `ines` | Y sĩ vùng tuyết (Trăng tàn / Nyxar) | `INTROVERTED` *(hoặc `PEACEFUL`/`SENSITIVE`)* | `minecraft:potion` / `abyssal:ines_frost_needle` | `0.80` / `0.44` | `mca:skins/clothing/normal/female/librarian/0.png` |
| `yara` | Cô gái mộng du (Lưỡi liềm đầu / Kaelen) | `ODD` | `minecraft:amethyst_shard` | `0.76` / `0.42` | `mca:skins/clothing/normal/female/shepherd/0.png` |
| `rosa` | Cô gái làm bánh (Thượng huyền / Sereth) | `FRIENDLY` | `minecraft:bread` / `minecraft:cake` | `0.84` / `0.46` | `mca:skins/clothing/normal/female/baker/0.png` |

> **Lưu ý kỹ thuật đã khóa cứng:** Mọi Vật Chứa đều bị khóa nghề `VillagerData: { profession: "minecraft:none", level: 2 }`, `Xp: 1` (không bao giờ tự đổi nghề thành Ngư dân), `MoveState.STAY` (không đi lang thang đâm vào tường), và `ItemEvents.entityInteracted` hủy cả `MAIN_HAND` lẫn `OFF_HAND` để giao diện trò chuyện vanilla của MCA không đè lên hệ thoại của Abyssal Covenant.

---

## 2. Schema Dữ liệu Gốc của MCA Reborn 7.7.5 (Tham khảo chuẩn để vá)

MCA 7.7.5 lưu dữ liệu hội thoại, quà tặng và nhiệm vụ hoàn toàn bằng JSON datapack + lang namespace:

### 2.1 Cây Hội Thoại Datapack (`data/mca/dialogues/*.json` — 19 file gốc)
Hỗ trợ điều kiện theo `personality`, `advancement` (có thể kiểm trực tiếp `abyssal:lexicon_unlocked`, `abyssal:ledger_seen`!), `memory`, `constraints`, `rank`, `village_has_building`, và `actions` (`next`, `say`, `positive`, `negative`, `command`):

```json
{
  "silent": true,
  "baseConditions": [
    [{ "chance": 1, "personality": "friendly" }],
    [{ "chance": 1, "personality": "confident" }]
  ],
  "answers": [
    {
      "name": "exploring",
      "results": [
        {
          "baseChance": 1,
          "conditions": [
            { "chance": 5, "advancement": "abyssal:lexicon_unlocked" }
          ],
          "actions": {
            "next": "main",
            "say": "first.exploring",
            "positive": 5
          }
        }
      ]
    }
  ]
}
```

### 2.2 Ngôn ngữ Hội Thoại Theo Tính Cách (`assets/mca_dialogue/lang/*.json` & `assets/mca_dialogue_<personality>/lang/*.json`)
- MCA tách sẵn **1.481 dòng gốc** ở `assets/mca_dialogue/lang/en_us.json` và các gói ghi đè theo từng tính cách (`mca_dialogue_gloomy`, `mca_dialogue_confident`, `mca_dialogue_athletic`, `mca_dialogue_peppy`, `mca_dialogue_flirty`, `mca_dialogue_lazy`, `mca_dialogue_greedy`).
- Các tiền tố sự kiện thực tế: `villager.ranaway/<n>`, `villager.warning/<n>`, `villager.cant_find_bed/<n>`, `first.*`, `story.*`, `rumors.*`.
- *(Add-on cộng đồng tương thích: **MCA: Conversations** trên Modrinth mở rộng trực tiếp lên chính thư mục `data/mca/dialogues/` này; còn **Easy NPC 7.22.2** hiện đã cài sẵn cho Cha Sở Hollis và hỗ trợ `DialogData` nhiều nhánh độc lập.)*

### 2.3 Bảng Quà Tặng & Thỏa Mãn (`data/mca/gifts/*.json` — 51 file gốc)
```json
{
  "conditions": [
    { "age_group": "child", "satisfaction_boost": -10 },
    { "profession": "minecraft:librarian", "satisfaction_boost": 25 }
  ],
  "items": {
    "minecraft:writable_book": 25,
    "minecraft:book": 15,
    "minecraft:bookshelf": 20
  }
}
```

### 2.4 Bảng Nhiệm Vụ (`data/mca/tasks/*.json` — 5 file gốc)
```json
[
  { "type": "reputation", "reputation": 0 }
]
```

---

## 3. Đề xuất Cách Vá Sạch Nhất Cho Claude Code (Tương thích 100% CANON v3)

Vì **CANON v3 cấm nhân vật chính có câu thoại bấm chọn** (ngoại lệ duy nhất là dòng cuối kết cục `name`), ta **không nên mở màn hình bấm chọn thoại của MCA** lên 7 Vật Chứa (vì màn hình đó có các nút bấm lời nhân vật chính). Thay vào đó, cách tận dụng tốt nhất nền tảng tính cách MCA 7.7.5 + hệ KubeJS hiện có là **2 lớp kết hợp**:

1. **Lớp 1 — Dân làng thường (MCA Reborn gốc):** Có thể bổ sung datapack `pack/kubejs/data/mca/dialogues/rumors.json` + `assets/mca_dialogue/lang/vi_vn.json` (theo đúng schema mục 2.1–2.2) để dân làng Làng Xám nói tiếng Việt đậm chất dark fantasy (tin đồn về chuông đêm, giếng cổ, 7 cô gái) thay vì câu thoại Minecraft đời thường.
2. **Lớp 2 — Mở rộng `design/lore-data/vessel_dialogue.json` (7 Vật Chứa):** Giữ nhân vật chính hoàn toàn im lặng, nhưng mở rộng mỗi cô trong `vessel_dialogue.json` với bộ khóa phản ứng giàu chiều sâu (dựa trên cấu trúc tâm trạng/điều kiện của MCA mà `@scripter` đã dựng sẵn khung trong `05_choices_shrines_dialogue.js`):
   - `approach_day` / `approach_night` (1 câu chào khẽ khi người chơi bước vào phòng, hồi chiêu 3 phút)
   - `mood_tiers`: `stranger` (`bond < 20`), `warm` (`bond 20..59`), `devoted` (`bond >= 60`)
   - `react_weapon` (khi người chơi cầm kiếm/rìu rút sẵn bước tới)
   - `react_items`: `old_almanac`, `brass_compass`, `true_lexicon`, `vessel_zero_tag`, `sky_memory`
   - `react_demon_high` (bậc Ác Quỷ ≥ 4 — trước khi bị trục xuất) & `react_other_dead.<vesselId>` (phản ứng riêng khi một mảnh Ael khác vừa chết thật!)
   - `gift_fav` / `gift_liked` / `gift_disliked` (phân 3 bậc quà như `data/mca/gifts/*.json` thay vì chỉ 1 món duy nhất).
   - Xác nhận lại bảng ánh xạ `Personality` MCA của 7 cô (mục 1.3) để biểu cảm gương mặt/tâm trạng trên mô hình 3D MCA khớp tuyệt đối với tính cách CANON v3.
