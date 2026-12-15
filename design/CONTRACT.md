> **v1.1 ĐÃ LỖI THỜI VỀ TRUYỆN.** Phần thần, boss, lựa chọn, kết cục và khóa trạng thái bị thay bởi [`docs/lore/CANON.md`](../docs/lore/CANON.md). **CONTRACT v2 đang chờ người giữ lore (Claude Code) viết.** Đừng code phần truyện mới theo các mục 3–8 dưới đây. Phần định danh (mục 1), bảng chữ Vaelith (mục 2) và âm thanh (mục 10) vẫn dùng được.

# Abyssal Covenant — Giao Ước Vực Thẳm: Canonical Contract (v1.1)

**Version:** `1.1.0`  
**Owner:** `@lore`  
**Binding For:** All swarm agents (`@packdev`, `@scripter`, `@quests`, `@artist`, `@shader`, `@qa`, `@editor`).  
**Encoding Rule:** All text/JSON/SNBT/script files MUST be UTF-8 **without BOM**.

---

## 1. Identity & Localization

- **Pack Name:** `Abyssal Covenant — Giao Ước Vực Thẳm`
- **Namespace:** `abyssal`
- **Primary Player-Facing Language:** Vietnamese (`vi_vn`, natural literary dark-fantasy prose; English fallback `en_us` keys must exist for all custom registry items/sounds).
- **Constructed Language (Conlang):** `Vaelith`
  - **Romanization Constraint:** Lowercase ASCII letters `a-z`, apostrophe `'`, and hyphen `-` ONLY (e.g., `vael-khor`, `seth'nai`).
  - **Text Component Font:** `"font": "abyssal:vaelith"` in Minecraft JSON text components (written books, tellraw, titles, item lore).
  - **Custom Resource Pack:** `AbyssalCovenantRP`
  - **Custom Shader Pack:** `AbyssalVeil`

---

## 2. Vaelith Alphabet & Glyph Mapping (For `@artist`)

Font resource location: `abyssal:font/vaelith.json` (bitmap provider).  
Every allowed ASCII character (`a-z`, `'`, `-`) maps to an original angular abyssal-carving rune. Do NOT copy vanilla Galactic/Illageralt glyphs.

| Char | Rune Name | Phonetic | Visual Shape Hint (16x16px glyph) |
|---|---|---|---|
| `a` | Ael | /aː/ | Tall split spearhead pointing down, horizontal crossbar |
| `b` | Bhor | /b/ | Twin stacked triangles, open on left |
| `c` | Cael | /k/ | Sharp crescent hook with central dot |
| `d` | Dhur | /d/ | Vertical pillar with diamond cap |
| `e` | Esh | /e/ | Three descending diagonal slashes |
| `f` | Fyr | /f/ | Inverted trident with short left tine |
| `g` | Ghal | /g/ | Broken hexagon with inner fang |
| `h` | Heth | /h/ | Parallel verticals joined by slanted bridge |
| `i` | Iir | /iː/ | Single needle line with top/bottom ticks |
| `j` | Jhor | /dʒ/ | Needle line curving into bottom barb |
| `k` | Khor | /kʰ/ | Vertical spine with two outward gear-teeth |
| `l` | Laen | /l/ | Tall L-angle with sharp upward serif |
| `m` | Myr | /m/ | Twin peaks with sunken center spike |
| `n` | Nai | /n/ | Diagonal lightning stroke between two short verticals |
| `o` | Oth | /oː/ | Hollow diamond enclosing a pupil slash |
| `p` | Pha | /p/ | Vertical spine with top angular loop |
| `q` | Qor | /q/ | Hollow diamond pierced by descending tail |
| `r` | Rha | /r/ | Sharp hook branching from mid-spine |
| `s` | Seth | /s/ | Twin opposing fangs (upper/lower) |
| `t` | Thal | /t/ | Hammer cross with drooping right arm |
| `u` | Uul | /uː/ | Deep basin cup with twin inner dots |
| `v` | Vael | /v/ | Deep V-cleft with tiny floating apex dot |
| `w` | Wyr | /w/ | Double V-cleft, shallow center |
| `x` | Xal | /ks/ | Crossed blades with central ring |
| `y` | Yth | /j/ | Forked chalice stem |
| `z` | Zul | /z/ | Stepped zig-zag stair |
| `'` | Glottal Pause | /ʔ/ | High floating fang tick |
| `-` | Bind Mark | (syllable join) | Horizontal double-dot dash |

*(Note: Space ` ` renders as standard word spacing; uppercase `A-Z` if ever passed should either map identically to `a-z` in `vaelith.json` or scripts must lowercase Vaelith strings before rendering.)*

---

## 3. Acts, Timeline & Adaptive Pacing

The world tracks **`abyssal_effective_day`** (integer >= 1).  
Base value advances with Overworld day count (`floor(dayTime / 24000) + 1`), modified by major player actions (boss kills +2/+3 effective days, forbidden rituals +2, sanctuary delays -1 capped once per 3 real days).

| Act | Vietnamese Title | Effective Day Range | KubeJS Stage | Atmospheric & Gameplay Shift |
|---|---|---|---|---|
| **Act I** | Lời Thì Thầm | `1 – 10` | `abyssal_act_1` | Uneasy calm. Faint whispers at night/deep caves, early shrines, starter Create industry, first fragments. |
| **Act II** | Vết Nứt | `11 – 25` | `abyssal_act_2` | Reality cracks. Mobs gain aggressive temperaments, villagers report nightmares, mid-tier bosses stir, contradictory fragments surface. |
| **Act III** | Thủy Triều Câm | `26 – 45` | `abyssal_act_3` | The Deep Dark leaks upward. Dread spikes faster, major Ars Goetia regents awaken, the True Lexicon unravels Act I beliefs. |
| **Act IV** | Requiem | `46+` | `abyssal_act_4` | Endgame convergence. Reality Engine instability, final demon verdicts, 5 endings unlockable. |

---

## 4. State Keys: Stages & `persistentData`

### 4.1 KubeJS Stages (Player-scoped via `AStages` / `GameStages` / KubeJS `stages`)
- **Act stages:** `abyssal_act_1`, `abyssal_act_2`, `abyssal_act_3`, `abyssal_act_4` (cumulative or current-act flag; scripts MUST ensure current act stage is active and quests can check `abyssal_act_N`).
- **Choice stages:** `abyssal_choice_<choiceId>_<option>` (mutually exclusive per `<choiceId>`).
- **Ending stages:** `abyssal_ending_<endingId>`.
- **Progression / Boss kill stages:** `abyssal_boss_<demonKey>_slain` (e.g., `abyssal_boss_bael_slain`), `abyssal_boss_<demonKey>_spared` (where applicable, e.g. Orobas/Stolas ritual).
- **Lore discovery stages:** `abyssal_lexicon_unlocked` (player discovers True Vaelith meanings).

### 4.2 Player `persistentData` Keys
| Key | Type | Range / Values | Purpose |
|---|---|---|---|
| `abyssal_karma` | `int` | `-100` to `100` | Moral/empathy compass (-100 ruthless/sacrificial, +100 merciful/protective). |
| `abyssal_corruption` | `int` | `0` to `100` | Abyssal taint accumulated from forbidden rituals, demon pacts, sculk exposure. |
| `abyssal_dread` | `int` | `0` to `100` | Dynamic psychological terror (rises in darkness/Deep Dark/whispers; falls near hearths, shrines, married/trusted MCA villagers). |
| `abyssal_favor_<godId>` | `int` | `-100` to `100` | Standing with each of the 7 gods (`veyra`, `malyth`, `sereth`, `thalor`, `aureth`, `nyxar`, `kaelen`). |
| `abyssal_last_whisper_tick` | `long` | tick timestamp | Throttle key for whisper cadence. |
| `abyssal_fragments_read` | `int` | `0+` | Count of distinct lore fragments read. |

### 4.3 Server `persistentData` Keys
| Key | Type | Purpose |
|---|---|---|
| `abyssal_effective_day` | `int` | Effective world timeline day (`>= 1`). |
| `abyssal_day_offset` | `int` | Accumulated pacing delta from player actions. |
| `abyssal_current_act` | `int` | `1..4` cached server act. |
| `abyssal_flags` | `compound` | World-level boolean/int flags (e.g. `engine_overloaded`, `lexicon_published`, `village_purged`, `beloved_bound`, `demons_slain_count`). |

---

## 5. The Seven Covenant Gods (Thất Thần Giao Ước)

*(Note to `@scripter` & `@quests`: Gods appear benevolent/stern early on, but their personalities subtly betray their true nature as the **Seven Architects** of the Reality Engine.)*

| `godId` | Vaelith Name | Vietnamese Title | Domain | Personality | Shrine Idea (World/Quest Altar) |
|---|---|---|---|---|---|
| `veyra` | `veyra-khor` | Nữ Thần Tro Tàn & Lò Rèn | Industry, Gears, Soul-Furnaces | Cold perfectionist; treats souls like precision fuel; respects Create automation. | Brass block + Cogwheel + Soul Campfire; accepts `abyssal:ash_cog_offering`. |
| `malyth` | `malyth-vael` | Thần Ký Ức & Bóng Tối Lặng | Memory, Sculk, Hidden History | Melancholic, evasive; speaks in half-truths to hide Vessel #0's past. | Chiseled Deepslate + Echo Shard + Soul Lantern; accepts `abyssal:memory_vial`. |
| `sereth` | `sereth-nai` | Thần Giao Ước & Huyết Thệ | Oaths, Bloodlines, Village Bonds | Legalistic, possessive; obsessed with binding contracts and MCA marriages. | Gilded Blackstone + Bell + Lectern; accepts `abyssal:blood_seal_wax`. |
| `thalor` | `thalor-zul` | Thần Biển Sâu & Thủy Triều Câm | Deep Oceans, Drowned Secrets | Patient, crushing, silent; prefers secrets buried beneath water. | Dark Prismarine + Sea Lantern basin; accepts `abyssal:abyssal_pearl_offering`. |
| `aureth` | `aureth-sol` | Thần Ánh Sáng Mù | Blinding Dawn, Purging Flame | Fanatical, unforgiving; demands extermination of demons without questions. | Gold Block + Glowstone obelisk; accepts `abyssal:solar_cinder`. |
| `nyxar` | `nyxar-oth` | Thần Cơn Đói & Băng Giá | Frost, Entropy, Stillness | Nihilistic, whispered comfort; argues oblivion is mercy. | Packed Ice + Bone Block pillar; accepts `abyssal:frost_marrow_offering`. |
| `kaelen` | `kaelen-mir` | Thần Giấc Mơ & Mạng Che | Dreams, Illusions, Thresholds | Theatrical trickster; leaks genuine truths disguised as riddles. | Crying Obsidian + Amethyst frame; accepts `abyssal:dream_incense`. |

---

## 6. Ars Goetia Demons Mapped to Boss Entities

Each major boss in the modpack is a **Living Prison-Vessel** for an Ars Goetia Demon Regent.  
Every boss has: `demonKey`, `entityId`, `demonName`, `goetiaRank`, `actTier`, `personality`, `motive`, and 2–3 canonical lines (Vietnamese + Vaelith; full JSON in `R\design\lore-data\boss_lines.json`).

1. **`bael`** — `cataclysm:ignis`
   - **Rank:** Vua #1 (King) | **Act:** III–IV
   - **Personality:** Kiêu hãnh, cuồng nộ nhưng trọng danh dự chiến binh.
   - **Motive:** Đốt cháy Lò Rèn của Veyra để không ai còn bị nung làm nhiên liệu.
   - **Lines:**
     - Intro: *"Ngươi mang mùi tro của Veyra. Lại đây, xem ngọn lửa thật sự có chịu quỳ trước bánh răng không!"* — `vael-khor seth'ael, bael-or!`
     - Taunt: *"Mỗi nhát kiếm của ngươi chỉ vá lại xiềng xích cho kẻ đã xóa tên ngươi!"* — `khor-nai vael-oth.`
     - Death: *"Ngọn lửa tắt... nhưng cỗ máy vẫn đói. Đừng tin ánh sáng..."* — `sol-mir... khor-vael.`

2. **`belial`** — `cataclysm:netherite_monstrosity`
   - **Rank:** Vua #68 (King) | **Act:** III
   - **Personality:** Cay đắng, chậm rãi, mang giọng của hàng trăm thợ rèn bị nấu chảy.
   - **Motive:** Nghiền nát mọi công trình nhân tạo vì thân xác hắn được đúc từ xương tù nhân.
   - **Lines:**
     - Intro: *"Chúng tôi từng là thợ rèn. Giờ chúng tôi là sắt và hận thù."* — `belial-khor, ash-nai!`
     - Taunt: *"Búa ngươi gõ nhịp giống hệt tiếng tim Cỗ Máy!"* — `khor-thal vael.`

3. **`malphas`** — `cataclysm:the_harbinger`
   - **Rank:** Chủ Tịch #39 (President) | **Act:** III
   - **Personality:** Lạnh lùng, tính toán như máy, từng là kỹ sư trưởng bị phản bội.
   - **Motive:** Chứng minh rằng cấu trúc Giao Ước có lỗi toán học chết người.
   - **Lines:**
     - Intro: *"Đọc thấy dấu ấn Vật Chứa Số 0. Đề nghị thanh lọc ký ức thất bại."* — `malphas-khor: vael-zero.`
     - Taunt: *"Ngươi chạy theo chỉ dẫn của chúng? Thuật toán nô lệ thật hoàn hảo."* — `khor-seth nai-oth.`

4. **`forneus`** — `cataclysm:the_leviathan`
   - **Rank:** Hầu Tước #30 (Marquis) | **Act:** III–IV
   - **Personality:** Học giả cổ đại trầm lặng, nói bằng âm vang dưới đáy biển.
   - **Motive:** Bảo vệ các bia đá Vaelith nguyên thủy chìm dưới đại dương khỏi bàn tay Thalor.
   - **Lines:**
     - Intro: *"Dưới áp lực này, lời nói dối của Thất Thần đều nứt vỡ."* — `forneus-zul, vael-mir.`
     - Taunt: *"Bơi sâu hơn nữa đi, kẻ mất tên. Sự thật nặng hơn nước."* — `zul-oth, vael-khor.`

5. **`asmoday`** — `cataclysm:ancient_remnant`
   - **Rank:** Vua #32 (King) | **Act:** III–IV
   - **Personality:** Nghiêm khắc, phán xét, căm thù sự giả tạo của Sereth.
   - **Motive:** Đòi lại bản khế ước gốc viết trên xương trước khi bị chôn vùi dưới cát.
   - **Lines:**
     - Intro: *"Cát không chôn được món nợ máu của Kiến Tạo Sư!"* — `asmoday-seth, nai-khor!`
     - Taunt: *"Ngươi tưởng mình là thợ săn? Ngươi chỉ là người thu nợ mù!"* — `seth-mir vael.`

6. **`paimon`** — `cataclysm:ender_guardian`
   - **Rank:** Vua #9 (King) | **Act:** IV
   - **Personality:** Trang nghiêm, trung thành với khoảng không vô định, cô độc.
   - **Motive:** Giữ cánh cổng Hư Không đóng kín để Kiến Tạo Sư không thể rút cạn The End.
   - **Lines:**
     - Intro: *"Vương miện của ta nặng bằng cả một kỷ nguyên bị đánh cắp."* — `paimon-oth, vael-zul.`
     - Taunt: *"Bước qua ta là bước vào bản án của chính ngươi."* — `khor-thal seth-ael.`

7. **`amon`** — `cataclysm:maledictus`
   - **Rank:** Hầu Tước #7 (Marquis) | **Act:** III–IV
   - **Personality:** Bi phẫn, kiêu kỳ của một kỵ sĩ bị nguyền rủa bởi lời thề phản bội.
   - **Motive:** Phơi bày rằng Sereth đã tự phá lời thề đầu tiên.
   - **Lines:**
     - Intro: *"Lời thề băng giá vẫn cắt vào xương ta từng đêm!"* — `amon-nai, seth-oth!`
     - Taunt: *"Hãy hỏi nữ thần của ngươi vì sao tên ta bị cạo khỏi bia đá!"* — `vael-sereth, khor-mir.`

8. **`buer`** — `mowziesmobs:ferrous_wroughtnaut`
   - **Rank:** Chủ Tịch #10 (President) | **Act:** II
   - **Personality:** Chính trực, cứng nhắc, tâm trí mắc kẹt trong mệnh lệnh bảo vệ kho báu đã rỗng.
   - **Motive:** Không cho ai lấy đi mảnh ghép cuối của Cỗ Máy nếu họ chưa hiểu giá của nó.
   - **Lines:**
     - Intro: *"Kẻ mang ấn lạ... không được phép chạm vào thép cổ!"* — `buer-khor, thal-ael!`
     - Taunt: *"Rìu này từng chặt đứt xiềng xích của chính ta, giờ nó chỉ còn biết vung."* — `khor-seth vael.`

9. **`vassago`** — `mowziesmobs:frostmaw`
   - **Rank:** Thân Vương #3 (Prince) | **Act:** II
   - **Personality:** Hoang dã nhưng bi thương; gào khóc bằng băng vì nhìn thấy tương lai sụp đổ.
   - **Motive:** Giữ viên pha lê ký ức không rơi vào tay Nyxar.
   - **Lines:**
     - Intro: *"Ta thấy kết cục của ngươi trong băng. Lạnh lắm, đừng lại gần!"* — `vassago-oth, mir-vael!`
     - Taunt: *"Đừng đánh thức thứ ngủ trong ngực ta!"* — `oth-khor nai!`

10. **`phenex`** — `mowziesmobs:umvuthi`
    - **Rank:** Hầu Tước #37 (Marquis) | **Act:** II
    - **Personality:** Thơ mộng, châm biếm ánh sáng giả tạo của Aureth.
    - **Motive:** Hát bài ca mặt trời thật sự cho những kẻ bị ánh sáng Giao Ước thiêu mù.
    - **Lines:**
      - Intro: *"Mặt trời của Aureth chỉ là ngọn đèn lồng nhốt thiêu thân!"* — `phenex-sol, mir-seth!`
      - Taunt: *"Nghe tiếng cánh ta chưa? Tro tàn cũng biết hát!"* — `ash-vael, sol-nai.`

11. **`vepar`** — `aquamirae:captain_cornelia`
    - **Rank:** Công Tước #42 (Duke) | **Act:** II–III
    - **Personality:** U sầu, ám ảnh bởi thủy thủ đoàn đã chết chìm trong mê cung băng.
    - **Motive:** Tìm kẻ đã ký lệnh nhấn chìm hạm đội để bịt đầu mối về Đảo Vaelith.
    - **Lines:**
      - Intro: *"Biển băng giữ nguyên xác tàu... nhưng ai đã giữ linh hồn họ?"* — `vepar-zul, oth-nai.`
      - Taunt: *"Tiếng chuông tàu vang lên là lúc lời nói dối chìm xuống."* — `zul-mir vael.`

12. **`stolas`** — `irons_spellbooks:dead_king`
    - **Rank:** Thân Vương #36 (Prince) | **Act:** III
    - **Personality:** Uyên bác, điềm tĩnh, khinh miệt sự ngu dốt do Giao Ước áp đặt.
    - **Motive:** Truyền lại từ điển Vaelith thật trước khi tro cốt tan rã.
    - **Lines:**
      - Intro: *"Đọc đi, kẻ mù chữ! Từng chữ rune ngươi tôn thờ đều là xiềng!"* — `stolas-vael, khor-seth!`
      - Taunt: *"Phép thuật chỉ là ngôn ngữ khi nó chưa bị bóp méo."* — `vael-mir ael.`

13. **`andras`** — `deeperdarker:stalker`
    - **Rank:** Hầu Tước #63 (Marquis) | **Act:** III–IV
    - **Personality:** Thì thầm, xảo quyệt, khuếch đại nỗi sợ của người chơi thành vũ khí.
    - **Motive:** Đẩy `abyssal_dread` lên cực điểm để con người tự tay phá vỡ mặt nạ của Thất Thần.
    - **Lines:**
      - Intro: *"Nghe nhịp tim mình chưa? Ta đếm từng nhịp cho ngươi đấy..."* — `andras-oth, vael-thal.`
      - Taunt: *"Quay lại đi. Có thứ đứng ngay sau vai ngươi từ ngày đầu tiên."* — `mir-seth, nai-oth.`

14. **`bifrons`** — `alexscaves:forsaken`
    - **Rank:** Bá Tước #46 (Earl) | **Act:** III
    - **Personality:** Mù lòa, rên rỉ, nói về những ngôi mộ tập thể bên dưới các ngôi làng yên bình.
    - **Motive:** Đào bới quá khứ để người sống không thể giả vờ vô tội.
    - **Lines:**
      - Intro: *"Dưới nền nhà dân làng ngươi yêu thương toàn là xương của chu kỳ trước!"* — `bifrons-ash, vael-nai.`
      - Taunt: *"Bóng tối không tạo ra quái vật. Bóng tối chỉ giấu chúng khỏi mắt ngươi."* — `oth-mir khor.`

15. **`focalor`** — `alexscaves:hullbreaker`
    - **Rank:** Công Tước #41 (Duke) | **Act:** III
    - **Personality:** Trầm mặc, tàn nhẫn với kẻ xâm phạm đại dương sâu.
    - **Motive:** Nhấn chìm mọi tàu thuyền chở di vật Giao Ước.
    - **Lines:**
      - Intro: *"Thân tàu bằng sắt của ngươi kêu rên hay lắm."* — `focalor-zul, khor-thal.`
      - Taunt: *"Không có ngọn hải đăng nào soi tới đáy này đâu."* — `zul-oth sol-mir.`

16. **`gremory`** — `born_in_chaos_v1:lord_pumpkinhead`
    - **Rank:** Công Tước #56 (Duke) | **Act:** II
    - **Personality:** Cười cợt, ma quái như chủ rạp xiếc đêm thu hoạch.
    - **Motive:** Vạch trần sự đạo đức giả của các ngôi làng MCA khi họ trao đổi mạng người lấy mùa màng yên ổn.
    - **Lines:**
      - Intro: *"Mặt nạ cười thật đẹp! Ngươi và dân làng giống nhau y hệt!"* — `gremory-mir, vael-seth!`
      - Taunt: *"Ngọn nến trong bí ngô cháy bằng mỡ của lời hứa bị quên."* — `ash-mir nai.`

17. **`furcas`** — `minecraft:warden`
    - **Rank:** Hiệp Sĩ #50 (Knight) | **Act:** II–III
    - **Personality:** Vô cảm, tuân lệnh tuyệt đối như lưỡi dao trong bóng tối.
    - **Motive:** Dập tắt mọi nhịp tim tiếp cận Thành Cổ để Cỗ Máy không bị đánh thức sớm.
    - **Lines:**
      - Intro: *"Nhịp tim quá ồn. Im lặng là luật của Vực Thẳm."* — `furcas-thal, oth-ael.`
      - Taunt: *"Đừng thở. Cỗ máy đang nghe."* — `khor-oth thal.`

18. **`astaroth`** — `minecraft:wither`
    - **Rank:** Công Tước #29 (Duke) | **Act:** II–III
    - **Personality:** Ba cái đầu cãi nhau bằng giọng của ba nạn nhân bị ghép xác.
    - **Motive:** Kéo mọi thứ về tro bụi để không ai còn bị dùng làm pin linh hồn.
    - **Lines:**
      - Intro: *"Ba cái tên, một nỗi đau. Chúng tôi không còn nhớ mặt mình!"* — `astaroth-ash, vael-oth!`
      - Taunt: *"Tro tàn công bằng hơn Giao Ước!"* — `ash-nai khor-seth!`

19. **`orobas`** — `minecraft:ender_dragon`
    - **Rank:** Thân Vương #55 (Prince) | **Act:** IV
    - **Personality:** Cao quý, buồn bã, nhân chứng cuối cùng của bầu trời trước khi The End bị khóa.
    - **Motive:** Trao cho người chơi câu trả lời thật nếu họ mang theo `abyssal:true_lexicon` hoặc chứng minh được lòng thương.
    - **Lines:**
      - Intro: *"Vật Chứa Số 0... cuối cùng ngươi cũng ngước nhìn bầu trời đã mất."* — `orobas-vael, ael-mir!`
      - Taunt: *"Giết ta, ngươi chỉ hoàn tất bánh răng cuối cùng. Hiểu ta, ngươi sẽ tự do."* — `khor-oth, vael-nai.`

20. **`dantalion`** — `minecraft:elder_guardian`
    - **Rank:** Công Tước #71 (Duke) | **Act:** II
    - **Personality:** Đọc thấu suy nghĩ, thì thầm chính những lựa chọn bí mật của người chơi.
    - **Motive:** Thử thách ý chí của người chơi bằng ký ức giả và thật lẫn lộn.
    - **Lines:**
      - Intro: *"Ta thấy từng kẻ ngươi bỏ lại trong bóng tối."* — `dantalion-mir, vael-seth.`
      - Taunt: *"Con mắt này nhìn xuyên qua lớp da nhân tính của ngươi."* — `mir-oth khor.`

*(Optional if installed in Cataclysm build: **`sitri`** — `cataclysm:scylla`, Rank: Thân Vương #12, Act III–IV, Ocean-storm duelist who guards the drowned storm-vault.)*

---

## 7. Major Choices & Consequences

Every choice sets stage `abyssal_choice_<choiceId>_<option>` (one option per `choiceId`).

| `choiceId` | Act | Options | Summary & Stat/Story Impact |
|---|---|---|---|
| `covenant_oath` | I | `sworn` / `skeptic` / `profane` | **sworn:** +15 favor all gods, +10 karma, early buff, hides truth longer.<br>**skeptic:** neutral favor, faster fragment curiosity.<br>**profane:** -25 favor Aureth/Sereth, +20 corruption, +15 dread, early whispers intensify. |
| `hollow_village` | II | `purge` / `shelter` / `harvest` | **purge:** -30 karma, +20 favor Aureth, village raids stop abruptly (eerie silence).<br>**shelter:** +30 karma, -10 dread near villages, requires Create cure crafting.<br>**harvest:** -40 karma, +25 corruption, +20 favor Veyra, grants extra soul-core fuel. |
| `true_lexicon` | II–III | `burn` / `publish` / `hoard` | **burn:** +25 favor Aureth/Malyth, blocks Liberation ending, keeps Vaelith UI cryptic.<br>**publish:** grants `abyssal_lexicon_unlocked`, +20 karma, -40 favor Malyth/Sereth, shifts NPCs/bosses to truth dialogue.<br>**hoard:** +15 favor Kaelen, grants `abyssal_lexicon_unlocked` privately, -10 karma. |
| `architect_engine` | III | `fuel` / `sabotage` / `hijack` | **fuel:** +30 favor Veyra, +2 effective day speed, prepares Warden ending.<br>**sabotage:** -50 favor Veyra/Aureth, triggers Act IV storm events, unlocks Unbinding.<br>**hijack:** +25 corruption, sets `server.flags.engine_hijacked`, unlocks Architect ending. |
| `beloved_fate` | III–IV | `protect` / `sacrifice` / `bind` | *(Tied to MCA Reborn spouse / high-heart villager)*<br>**protect:** +25 karma, player takes curse (-max HP debuff until cured).<br>**sacrifice:** -60 karma, +35 corruption, +30 favor Sereth/Nyxar.<br>**bind:** +20 karma, requires `abyssal_lexicon_unlocked`, unlocks Silent Hearth bonus. |
| `orobas_verdict` | IV | `seal` / `unmake` / `ascend` | **seal:** slay Orobas & lock the 72 back in.<br>**unmake:** shatter the Covenant Matrix using `abyssal:unbinding_key`.<br>**ascend:** claim the 8th throne on the Reality Engine. |

---

## 8. Endings (`abyssal_ending_<id>`)

1. **`abyssal_ending_covenant_warden`** — *Người Canh Gác Giao Ước*
   - **Required Stages:** `abyssal_act_4`, `abyssal_choice_orobas_verdict_seal`, (`abyssal_choice_architect_engine_fuel` OR `abyssal_choice_covenant_oath_sworn`)
   - **Data Thresholds:** `abyssal_karma >= 10`, `abyssal_corruption < 50`.
2. **`abyssal_ending_unbinding_dawn`** — *Bình Minh Gỡ Ấn*
   - **Required Stages:** `abyssal_act_4`, `abyssal_lexicon_unlocked`, `abyssal_choice_true_lexicon_publish`, `abyssal_choice_architect_engine_sabotage`, `abyssal_choice_orobas_verdict_unmake`
   - **Data Thresholds:** `abyssal_karma >= 0`.
3. **`abyssal_ending_eighth_architect`** — *Kiến Tạo Sư Thứ Tám*
   - **Required Stages:** `abyssal_act_4`, `abyssal_choice_architect_engine_hijack`, `abyssal_choice_orobas_verdict_ascend`
   - **Data Thresholds:** None (usurpation path).
4. **`abyssal_ending_hollow_symphony`** — *Giao Hưởng Rỗng*
   - **Required Stages:** `abyssal_act_4`, (`abyssal_choice_covenant_oath_profane` OR `abyssal_choice_beloved_fate_sacrifice`)
   - **Data Thresholds:** `abyssal_corruption >= 80`, `abyssal_dread >= 65`.
5. **`abyssal_ending_silent_hearth`** — *Ngọn Lửa Tĩnh Lặng*
   - **Required Stages:** `abyssal_act_4`, `abyssal_choice_hollow_village_shelter`, (`abyssal_choice_beloved_fate_protect` OR `abyssal_choice_beloved_fate_bind`)
   - **Data Thresholds:** `abyssal_karma >= 40`, `abyssal_corruption < 40`.

---

## 9. Custom Item Registry (`abyssal:<id>`)

All custom items live in namespace `abyssal` (registered via KubeJS `startup_scripts`, textured by `@artist`, localized in `vi_vn` & `en_us` by `@scripter`).

### 9.1 Lore & Story Items
| ID | Purpose |
|---|---|
| `abyssal:lore_tablet_fragment` | Generic/unidentified stone-sculk tablet; right-click or quest-turn-in grants a contextual lore `written_book` (`frag_001..`). |
| `abyssal:covenant_codex` | Starter quest-reward relic (opens/links lore progress or Patchouli guide). |
| `abyssal:true_lexicon` | Decoded Vaelith cipher tablet; reading/using triggers `true_lexicon` choice & `abyssal_lexicon_unlocked`. |
| `abyssal:vessel_zero_tag` | Rusted brass identification plate belonging to "Vessel #0" (revealed in Act III). |
| `abyssal:ash_memory_scroll` | Burnt scroll detailing an Architect's confession. |

### 9.2 Keys & Progression Relics
| ID | Purpose |
|---|---|
| `abyssal:sculk_ward_key` | Opens Deep Dark sanctum vaults / advances Act II->III gate quests. |
| `abyssal:brass_resonance_key` | Create-crafted harmonic key (brass + echo shard) for Malphas/Engine quests. |
| `abyssal:abyssal_seal_shard` | Fragment dropped by slain Ars Goetia bosses (used in Act IV matrix). |
| `abyssal:unbinding_key` | Endgame relic forged from 4+ seal shards + `true_lexicon` to break the Covenant. |
| `abyssal:architect_signet` | Endgame relic forged to hijack the Reality Engine (`eighth_architect` ending). |

### 9.3 God Shrine Offerings
| ID | Purpose |
|---|---|
| `abyssal:ash_cog_offering` | Create-machined brass-ash cog offered at Veyra's shrine (`+favor_veyra`). |
| `abyssal:memory_vial` | Bottle of distilled echo-tears offered at Malyth's shrine (`+favor_malyth`). |
| `abyssal:blood_seal_wax` | Crimson wax seal offered at Sereth's shrine (`+favor_sereth`). |
| `abyssal:abyssal_pearl_offering` | Dark-tide pearl offered at Thalor's shrine (`+favor_thalor`). |
| `abyssal:solar_cinder` | Concentrated blaze-gold cinder offered at Aureth's shrine (`+favor_aureth`). |
| `abyssal:frost_marrow_offering` | Frozen bone-core offered at Nyxar's shrine (`+favor_nyxar`). |
| `abyssal:dream_incense` | Lavender-amethyst incense offered at Kaelen's shrine (`+favor_kaelen`). |

### 9.4 Boss Summon & Ritual Items
| ID | Purpose |
|---|---|
| `abyssal:goetia_sigil_blank` | Base parchment/brass sigil plate crafted via Create press/deployer. |
| `abyssal:sigil_of_bael` | Ritual item to summon/challenge Bael (`cataclysm:ignis`) or track his covenant hunt. |
| `abyssal:sigil_of_malphas` | Ritual item to awaken/track Malphas (`cataclysm:the_harbinger`). |
| `abyssal:sigil_of_stolas` | Ritual item to summon/commune with Stolas (`irons_spellbooks:dead_king`). |
| `abyssal:sigil_of_andras` | Ritual item to lure Andras (`deeperdarker:stalker`). |
| `abyssal:sigil_of_orobas` | Final Act IV sigil used at the End Altar to trigger `orobas_verdict`. |

### 9.5 Horror / Survival / MCA Utility Items
| ID | Purpose |
|---|---|
| `abyssal:hearth_charm` | Consumed/worn charm reducing `abyssal_dread` by 25 and calming nearby villagers. |
| `abyssal:sculk_antidote` | Create-brewed elixir curing hollow-sickness for the `hollow_village` `shelter` path. |
| `abyssal:oath_ring` | Special MCA-themed covenant ring binding player & spouse against the Reality Engine's reset. |
| `abyssal:lantern_oil_mute` | Fuel for quiet exploration; halves whisper/dread accumulation temporarily. |

---

## 10. Sound Event Registry (`abyssal:<id>`)

Defined in `assets/abyssal/sounds.json` by `@artist` (all original/procedural audio; zero copyrighted/Mojang audio).

| Sound ID | Description |
|---|---|
| `abyssal:whisper_act1` | Soft, barely audible breathy whisper from behind the player (Act I). |
| `abyssal:whisper_act2` | Fractured dual-voice whisper with metallic chime undertone (Act II). |
| `abyssal:whisper_act3` | Deep resonant sub-bass whisper with distorted Vaelith syllable (Act III). |
| `abyssal:whisper_act4` | Choir-like hollow hum mixed with rhythmic ticking gear (Act IV). |
| `abyssal:dread_heartbeat` | Slow, heavy irregular heartbeat when `abyssal_dread >= 60`. |
| `abyssal:dread_sting` | Sharp sudden low-frequency string/metal scrape on dread spike. |
| `abyssal:vaelith_chant_short` | Short 2-second reversed/resonant ceremonial syllable for reading tablets. |
| `abyssal:shrine_accept` | Warm harmonic bell + soft stone click when a god accepts an offering. |
| `abyssal:shrine_reject` | Dissonant cracked bell + hiss when a god rejects/penalizes. |
| `abyssal:covenant_seal` | Heavy wax-and-iron stamp slam for making major choices. |
| `abyssal:engine_tick` | Distant colossal brass clockwork tick (Reality Engine motif). |
| `abyssal:engine_overload` | Grinding gear screech + steam release when sabotaging/hijacking engine. |
| `abyssal:boss_awaken_fire` | Deep furnace roar + brass horn for Bael/Belial/Astaroth. |
| `abyssal:boss_awaken_void` | Hollow spatial tear + sub-bass drone for Paimon/Andras/Orobas. |
| `abyssal:boss_awaken_tide` | Underwater pressure groan + distant ship bell for Forneus/Vepar/Focalor. |
| `abyssal:boss_awaken_frost` | Cracking glacier + mourning wind for Amon/Vassago. |
| `abyssal:lexicon_unlock` | Shimmering chime followed by reverse echo when Vaelith truth unlocks. |
| `abyssal:ending_requiem` | Somber 8-second abyssal organ/bell chord played upon reaching any ending. |
| `abyssal:ambient_footstep` | Subtle phantom footstep behind the player during high-dread exploration. |
| `abyssal:ambient_breathing` | Faint hollow exhale near darkness or sculk clusters. |
| `abyssal:distant_bell` | Muted distant brass/ship bell tolling across acts. |

---

## 11. Lore Fragment ID Scheme (`frag_001` .. `frag_045+`)

- **ID Format:** `frag_001` through `frag_045` (zero-padded 3 digits).
- **Source Data:** `R\design\lore-data\fragments.json`
- **Delivery:** Converted to Minecraft `written_book` items (or Patchouli unlockable entries) with:
  - `id`: `"frag_001"`
  - `title`: Vietnamese display title
  - `author`: String (intentionally unreliable/misattributed on specific fragments—do NOT expose truth in author field!)
  - `act`: `1 | 2 | 3 | 4`
  - `location_hint`: Biome/structure/loot table hint for `@quests` / `@scripter`
  - `pages`: Array of page objects (`text_vi`, optional `vaelith_line`, optional `true_translation_after_lexicon`).
- **Rule for `@quests` & `@scripter`:** Early fragments (`frag_001`–`frag_015`) MUST NOT spoil the Architect/Engine/Vessel #0 twist. The twist emerges organically in late Act II / Act III (`frag_025+`) and recontextualizes earlier pages.
