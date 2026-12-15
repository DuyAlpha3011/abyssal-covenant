# Abyssal Covenant — Giao Ước Vực Thẳm: CONTRACT v2.0

**Phiên bản:** `2.0.0` (thay toàn bộ v1.1)
**Chủ sở hữu:** người giữ lore, tức Claude Code (xem `AGENTS.md`)
**Ràng buộc với:** mọi agent (`@packdev`, `@scripter`, `@quests`, `@artist`, `@shader`, `@qa`, `@editor`)
**Nguồn truyện:** [`docs/lore/CANON.md`](../docs/lore/CANON.md) và các câu trả lời trong [`docs/lore/HOI_LORE.md`](../docs/lore/HOI_LORE.md). Khi CONTRACT và CANON khác nhau về **truyện**, CANON thắng; khi khác nhau về **ID, khóa, con số**, CONTRACT thắng. Gặp chỗ không rõ thì hỏi qua `HOI_LORE.md`, **không tự bịa**.
**Mã hóa:** mọi file văn bản, JSON, SNBT, script đều UTF-8 **không BOM**.

**Đọc trước khi code:** mục 3 (khóa trạng thái), mục 4 (cột mốc), mục 15 (thứ tự xét kết cục). Các con số có ghi *(mặc định)* là để cân bằng gameplay, `@scripter` được chỉnh. Những con số khác là luật truyện, muốn đổi phải hỏi.

---

## 1. Định danh & ngôn ngữ

- **Tên pack:** `Abyssal Covenant — Giao Ước Vực Thẳm` · **Namespace:** `abyssal`
- **Ngôn ngữ chính:** `vi_vn` (văn xuôi dark fantasy tự nhiên). Mọi ID đăng ký phải có khóa `en_us` dự phòng.
- **Ngôn ngữ dựng:** Vaelith. Chỉ dùng `a-z`, `'`, `-`. Font `abyssal:vaelith`.
- **Resource pack:** `AbyssalCovenantRP` · **Shader:** `AbyssalVeil`
- **Nhân vật chính không bao giờ có thoại** trong NPC, nhiệm vụ hay sách. Ngoại lệ duy nhất là dòng cuối của kết cục `name` (mục 15). Chat giữa người chơi với nhau **luôn mở**.

---

## 2. Bảng chữ Vaelith (giữ nguyên từ v1.1)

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

## 3. Khóa trạng thái

Quy ước: tiền tố `abyssal_`. **Server** = `server.persistentData` (chung cả thế giới). **Player** = `player.persistentData` (từng người). Stage của người chơi dùng `player.stages`. Mọi khóa đặt sẵn để chơi nhiều người, kể cả khi bản v0.2 chỉ chơi một mình.

### 3.1 Server
| Khóa | Kiểu | Giá trị | Ý nghĩa |
|---|---|---|---|
| `abyssal_cycle` | int | `8`, `9`, … | Chu kỳ hiện tại. Thế giới mới bắt đầu ở `8`. |
| `abyssal_act` | int | `1..4` | Hồi hiện tại (mục 4). |
| `abyssal_bosses_slain` | int | `0..21` | Số boss khác nhau đã hạ, tính cả server. |
| `abyssal_lexicon_found` | byte | 0/1 | Đã có Từ Điển Thật. |
| `abyssal_ledger_read` | byte | 0/1 | Đã có người đọc Sổ Chu Kỳ. **Trăng Non thức dậy**, cái chết của Vật Chứa thành thật, Nhiệt bắt đầu tăng. |
| `abyssal_heat` | int | `0..100` | Nhiệt Cỗ Máy (mục 7). |
| `abyssal_bell_warned` | int | `0..3` | Số mốc chuông báo đã điểm. |
| `abyssal_vessel_<id>` | compound | xem dưới | Trạng thái từng Vật Chứa. `<id>` theo mục 6. |
| `abyssal_spirits` | list | 9 phần tử | Trạng thái 9 Tinh Linh (mục 8). |
| `abyssal_choice_hollow_heart` | string | `""`, `purge`, `cure`, `harvest` | Lựa chọn dịch Rỗng Tim. Người làm trước quyết định. |
| `abyssal_hollow_progress` | compound | `purge`, `cure`, `harvest`: int | Đếm hành động trước khi chốt (đủ 3 thì chốt). |
| `abyssal_all_strings_cut` | byte | 0/1 | Đủ 7 Vật Chứa chết thật trong chu kỳ này. |
| `abyssal_core_broken` | byte | 0/1 | Lõi cỗ máy đã vỡ (kết cục `name`). |
| `abyssal_ending` | string | ID kết cục hoặc `""` | Kết cục vừa xảy ra. |
| `abyssal_sites` | compound | tọa độ | Vị trí các địa điểm (mục 13): `crypt`, `village`, `core`, `dock`, `ines_hut`, `shrine_<godId>`. |

**`abyssal_vessel_<id>`** gồm:
`alive` (byte): còn sống trong chu kỳ này hay không ·
`true_dead` (byte): đã chết thật, tức chết dưới tay người chơi **sau** khi `abyssal_ledger_read = 1` ·
`killer` (UUID): người ra tay ·
`respawn_at_dawn` (byte): chết không thật, sẽ đầu thai lúc bình minh ·
`met` (byte): đã gặp.

### 3.2 Player
| Khóa | Kiểu | Giá trị | Ý nghĩa |
|---|---|---|---|
| `abyssal_demon` | int | `0..90` | Điểm ác quỷ. Bậc = `floor(demon / 10)` (mục 9). |
| `abyssal_dread` | int | `0..100` | Kinh hoàng. Giữ như v1.1; nối với Sanity và sự kiện kinh dị. |
| `abyssal_bond_<vesselId>` | int | `0..100` | Thân thiết với từng cô (mục 6.3). |
| `abyssal_kneel` | string | `""`, `kneel`, `stand`, `draw` | Lựa chọn trước Lucia ở cổng làng (mục 11.1). |
| `abyssal_core_<demonKey>` | string | `""`, `taken`, `returned` | Lõi boss mình đã nhặt hay để về đền. |
| `abyssal_fragments_read` | int | `0+` | Số mảnh ghi chép đã đọc (giữ từ v1.1). |
| `abyssal_offer_day_<godId>` | long | ngày Minecraft | Chống dâng lễ quá 1 lần/ngày/đền. |
| `abyssal_shard_slot` | int | `0..7` | Hốc ngủ mà người chơi này tỉnh dậy (chơi nhiều người). |
| `abyssal_last_whisper_tick` | long | tick | Giữ như v1.1. |

### 3.3 Stage của người chơi
- `abyssal_act_1` … `abyssal_act_4`: đồng bộ theo `abyssal_act` của server.
- `abyssal_lexicon_unlocked`: đã đọc Từ Điển Thật. Mở khóa nghĩa gốc Vaelith và các trang Patchouli bí mật.
- `abyssal_ledger_seen`: chính người này đã đọc Sổ Chu Kỳ.
- `abyssal_spirit_<spiritId>`: người này đang giữ Tinh Linh đó (mục 8).
- `abyssal_boss_<demonKey>_slain`: giữ như v1.1.
- `abyssal_ending_<endingId>`: kết cục đã đạt (mục 15).

### 3.4 Xóa khỏi v1.1
Bỏ hẳn: `abyssal_karma`, `abyssal_corruption`, `abyssal_favor_<godId>`, `abyssal_effective_day`, `abyssal_day_offset`, `abyssal_current_act` (thay bằng `abyssal_act`), mọi stage `abyssal_choice_<choiceId>_<option>` của 6 lựa chọn cũ, và lệnh `/abyssal choose`. Lệnh debug `/abyssal status|set_*` thì giữ nhưng viết lại theo khóa mới.

---

## 4. Cột mốc & chuyển Hồi

Hồi chuyển theo **cột mốc truyện**, không theo ngày. Mỗi lần chuyển, gán `abyssal_act` và đồng bộ stage cho mọi người chơi.

| Chuyển | Điều kiện | Chuyện xảy ra |
|---|---|---|
| Bắt đầu → Hồi I | Người chơi đầu tiên vào thế giới | Mở đầu ở Hầm Mộ (mục 11.1). |
| Hồi I → II | `abyssal_bosses_slain >= 3` | Hollis giao "thánh chiến" thứ ba, gửi người chơi ra ngoài. Oda và Ines xuất hiện. Dịch Rỗng Tim bắt đầu ở làng đầu tiên. |
| Hồi II → III | `abyssal_lexicon_found = 1` (lấy từ Stolas) | Từ Điển Thật mở nghĩa gốc. Wren đưa bản vẽ La Bàn Đồng. |
| *(giữa Hồi III)* | Có người đọc Sổ Chu Kỳ, nên `abyssal_ledger_read = 1` | Trăng Non thức. Elin trốn về Hầm Mộ, cửa ấn đóng lại. Nhiệt bắt đầu tăng. Từ đây cái chết của Vật Chứa mới là thật. |
| Hồi III → IV | `abyssal_heat >= 70` **hoặc** đủ 6 Vật Chứa (trừ Elin) `true_dead` | Sereth đòi nợ (nếu Rosa còn sống). Paimon và Orobas thành đích đến. |

---

## 5. Pha trăng & Thất Thần

Pha trăng lấy từ `level.moonPhase` của Minecraft (0–7). **Đây là xương sống của cả truyện; thứ tự không được đổi.**

| `moonPhase` | Pha | `godId` | Vaelith | Vật Chứa | Đền đặt ở | Lễ vật (giữ từ v1.1) | Khi Vật Chứa chết thật |
|---|---|---|---|---|---|---|---|
| 0 | Trăng tròn | `aureth` | `aureth-sol` | `lucia` | Làng đầu tiên | `abyssal:solar_cinder` | Mặt trời giả yếu đi: ban ngày xám, sao hiện giữa trưa |
| 1 | Khuyết dần | `thalor` | `thalor-zul` | `oda` | Bến tàu của Oda | `abyssal:abyssal_pearl_offering` | Biển hết bão; thư viện chìm nổi lên |
| 2 | Hạ huyền | `veyra` | `veyra-khor` | `wren` | Làng đầu tiên | `abyssal:ash_cog_offering` | Tiếng bánh răng dưới đất im bặt |
| 3 | Trăng tàn | `nyxar` | `nyxar-oth` | `ines` | Nhà Ines | `abyssal:frost_marrow_offering` | Tuyết ngừng rơi quanh nhà Ines |
| 4 | **Trăng non** | — | — | **người chơi** | — | — | — |
| 5 | Lưỡi liềm đầu | `kaelen` | `kaelen-mir` | `yara` | Rìa làng đầu tiên (ẩn) | `abyssal:dream_incense` | Hết mơ, hết thì thầm |
| 6 | Thượng huyền | `sereth` | `sereth-nai` | `rosa` | Làng đầu tiên | `abyssal:blood_seal_wax` | Các cặp vợ chồng MCA trong làng ly hôn |
| 7 | Gần tròn | `malyth` | `malyth-vael` | `elin` | Tiền sảnh Hầm Mộ | `abyssal:memory_vial` | Khóa giọng vỡ; ký ức ùa về (kết cục `name`) |

- **Đền:** mỗi thần **một** đền, khối dựng giữ như v1.1 mục 5. Dâng lễ: **−3 điểm ác quỷ**, mỗi đền một lần mỗi ngày Minecraft. Đền **từ chối** khi bậc ≥ 4. Đền **tắt hẳn** khi Vật Chứa của thần đó chết thật.
- **Thần không ra tay trực tiếp.** Họ chỉ nói qua đền và qua Vật Chứa của mình. Không có thanh thiện cảm với thần.
- Yêu cầu chung cho thay đổi môi trường: **thấy được, kéo dài suốt chu kỳ, chung cho mọi người chơi.** Cách làm do `@scripter`/`@shader` chọn; phương án dự phòng xem `HOI_LORE.md` Q-5.

---

## 6. Bảy Vật Chứa

### 6.1 Bảng chính
| `vesselId` | Tên | Pha | Xuất hiện | Chỗ ở / đi lại | Biết sự thật | Skin |
|---|---|---|---|---|---|---|
| `elin` | Elin | 7 | Phút đầu, trong Hầm Mộ | Đi theo người chơi suốt Hồi I–II. Sau khi Sổ được đọc thì ở trong Hầm Mộ, sau cửa ấn. | Biết hết | `abyssal:textures/entity/vessels/elin.png` |
| `lucia` | Lucia | 0 | Cổng làng, cảnh quỳ | Nhà thờ làng. Từ bậc 5 thì thành thợ săn (mục 6.2). | Biết một phần, chọn tin | `.../lucia.png` |
| `rosa` | Rosa | 6 | Làng, sau cảnh quỳ | Nhà Rosa (có bếp) | Không biết gì | `.../rosa.png` |
| `wren` | Wren | 2 | Làng | Xưởng Wren | Biết về tim mình | `.../wren.png` |
| `yara` | Yara | 5 | Rìa làng, **chỉ ban đêm**, từ Hồi I | Sáng ra biến mất | Biết nhiều, nói bằng câu đố | `.../yara.png` |
| `oda` | Oda | 1 | Hồi II | Bến tàu và con tàu của cô | Biết về biển | `.../oda.png` |
| `ines` | Ines | 3 | Hồi II | Nhà gỗ vùng tuyết | Tự đoán ra vòng luân hồi | `.../ines.png` |

**Dựng NPC:** Easy NPC + KubeJS (`@packdev` thêm mod). Skin Slim 3px, cùng tóc bạc ánh xám và mắt xám nhạt; chỉ khác dấu của thần (`HOI_LORE.md` Q-10). Bảy cô **không bao giờ chết theo kiểu vanilla**: nhận sát thương bình thường, nhưng khi máu về 0 thì chặn cái chết lại và áp luật ở 6.2.

### 6.2 Luật chết
- **Chết không thật** (do quái, môi trường, hoặc người chơi giết trước khi `abyssal_ledger_read = 1`): gán `respawn_at_dawn = 1`. Cô biến mất, đầu thai **lúc bình minh hôm sau** tại chỗ ở, và **không nhớ mình đã chết**. Thoại của cô không bao giờ nhắc chuyện đó.
- **Chết thật** (người chơi nào cũng được ra tay, sau khi `abyssal_ledger_read = 1`): gán `true_dead = 1` và `killer`. Áp dụng thay đổi môi trường (mục 5), tắt đền, vỡ ấn tương ứng (mục 13), phát `abyssal:string_snap`, **+5 điểm ác quỷ** cho người ra tay, **+5 Nhiệt**.
- **Elin chỉ chết thật vào đêm trăng non** (`moonPhase == 4`, khoảng `13000–23000`) **và** khi 6 cô kia đã `true_dead`. Chết vào lúc khác thì cô đầu thai lúc bình minh, và cô **vẫn nhớ** (vì cô luôn nhớ).
- Khi cả 7 cô `true_dead`: gán `abyssal_all_strings_cut = 1`.

**Cách chết thật của từng cô** (theo `HOI_LORE.md` Q-1 ý 3):
| `vesselId` | Cơ chế | Số liệu *(mặc định)* |
|---|---|---|
| `wren` | Sau thoại, khối `abyssal:heart_lever` hiện cạnh cô. Người chơi chuột phải để kéo. Không đánh nhau. | — |
| `oda` | Thành NPC thù địch có thanh máu boss. Bắt đầu khi người chơi đánh trước. Người chơi chết thì cô về boong, máu đầy lại. | Máu 300 |
| `lucia` | Từ bậc 5, cô thành **thợ săn**: mỗi đêm có xác suất xuất hiện gần người chơi, có thanh máu boss. | 25% mỗi đêm, trong 24 khối, máu 250 |
| `ines` | Sau thoại, cô đưa `abyssal:ines_frost_needle`. Người chơi dùng kim lên cô thì cô chết. Đánh bằng vũ khí thì cô chỉ lùi lại. | — |
| `rosa` | Không có cơ chế riêng, không lời nhắc. Đánh bằng tay hoặc vũ khí. Cô không chống trả, không chạy. | Máu 20 |
| `yara` | 3 câu đố trả lời bằng hành động (mục 11.4). Câu 3 là người chơi đánh cô. Bỏ qua câu đố và đánh luôn vẫn được. | Máu 20 |
| `elin` | Hồi IV, trong Hầm Mộ, đêm trăng non. Cô không chống cự. | Máu 20 |

### 6.3 Thân thiết (`abyssal_bond_<vesselId>`, theo từng người chơi)
Thân thiết chỉ dùng để xác định **người thương** (cô có thân thiết cao nhất), cho kết cục `forty_one_days` và lời mời của Oda. Các con số dưới đây đều là *(mặc định)*.
- **+1** mỗi ngày Minecraft ở trong vòng 16 khối quanh cô ít nhất 5 phút.
- **+5** tặng quà cô thích (mỗi cô 1 lần/ngày): Elin `minecraft:writable_book` · Lucia hoa bất kỳ (cô không thấy, nhưng ngửi được) · Rosa `minecraft:sugar` · Wren `create:brass_ingot` · Oda `minecraft:cooked_cod` · Ines `minecraft:glow_berries` · Yara `minecraft:amethyst_shard`.
- **+10** hoàn thành nhiệm vụ giúp cô (`@quests`).
- Dịch Rỗng Tim: `cure` → Rosa +15, Wren +15. `purge` → Rosa −20, Wren −20, Lucia +10. `harvest` → mọi cô −10, riêng Ines không đổi.
- Đánh một cô mà không làm cô chết thật: −10 với cô đó.

---

## 7. Nhiệt Cỗ Máy & chuông

- `abyssal_heat` bằng 0 cho tới khi `abyssal_ledger_read = 1`. **Trước đó không có hạn chót nào.**
- Sau đó: **+3 mỗi ngày Minecraft** · **+5** khi có người nhặt lõi boss · **−5** khi lõi boss bay về đền · **+5** khi một Vật Chứa chết thật. Kẹp trong `0..100`.
- **Báo trước bằng chuông làng lúc bình minh:** ≥ 50 thì 1 tiếng, ≥ 75 thì 2 tiếng, ≥ 90 thì 3 tiếng (`abyssal:bell_heat_toll`). Mỗi mốc chỉ báo một lần mỗi sáng.
- **= 100:** chuông điểm **8 tiếng** (`abyssal:bell_reset`), rồi xét kết cục (mục 15).
- **Sau khi đã cắt hết dây** (`abyssal_all_strings_cut = 1`): nếu một người chơi chết trong lúc số Tinh Linh đang thức < 9 thì chuông điểm ngay.
- Shader có thể dùng tín hiệu này để làm trăng đỏ khi Nhiệt ≥ 50, nếu truyền được. **Không bao giờ đỏ vào đêm trăng non.**

---

## 8. Chín Tinh Linh Trăng Non

Cả server chỉ có đúng 9 vị. **Số vị thức = min(9, tổng bậc của mọi người chơi, kể cả người offline).** Mỗi khi số này tăng, vị kế tiếp trong bảng thức dậy **trong người chơi vừa làm tổng tăng**: gán `abyssal_spirit_<id>` cho người đó, phát câu thức. Số này giảm thì vị thức sau cùng ngủ lại trước. Mỗi phần tử trong `abyssal_spirits` gồm `{id, awake, holder}`.

| Thứ tự | `spiritId` | Tên | Đêm | Câu khi thức | Năng lực (của người đang giữ) |
|---|---|---|---|---|---|
| 1 | `uun` | Uun, Người Mở Mắt | 1 *(trụ)* | "Lâu rồi mới có người nhìn lại phía này." | Night Vision khi đứng chỗ ánh sáng ≤ 4. Tiếng thì thầm hiện nghĩa từng chữ. |
| 2 | `sael` | Sael, Kẻ Nghe | 2 | "Chúng ta vẫn gọi ngươi đấy. Giờ thì ngươi nghe rồi." | Tiếng thì thầm hiện nửa câu nghĩa thật. |
| 3 | `tiir` | Tiir, Bước Câm | 3 | "Đi nhẹ thôi. Sculk là người nhà ta." | Miễn hiệu ứng Darkness. |
| 4 | `wyth` | Wyth, Kẻ Đếm | 4 | "Chúng nó đếm nhịp tim ngươi. Giờ ngươi đếm lại chúng nó." | Ban đêm: quái thù địch trong 16 khối được Glowing. |
| 5 | `oru` | Oru, Đỉnh Đêm | 5 *(trụ)* | "Giờ họ sẽ gọi ngươi là quỷ. Họ nói đúng." | Ban đêm: Strength I. |
| 6 | `lhen` | Lhen, Kẻ Nói Thay | 6 | "Để ta dịch cho. Chúng nó không gào đâu, chúng nó đang van." | Tiếng thì thầm hiện đủ nghĩa. Boss nói chuyện trước khi đánh. |
| 7 | `vosk` | Vosk, Người Nhà | 7 | "Bảy mươi hai cái tên. Giờ có thêm tên ngươi." | Quái có khí chất `cowardly` không tấn công. |
| 8 | `imre` | Imre, Sợi Chỉ | 8 | "Ngươi muốn thấy chúng không? Bảy sợi. Lúc nào cũng có." | Luôn thấy bảy sợi chỉ (mục 14). |
| 9 | `zhaal` | Zhaal, Kẻ Đóng Tháng | 9 *(trụ)* | "Chín đêm đủ rồi. Đi tắt cái mặt trăng giả ấy đi." | Phá được lõi (mục 15). Sau khi cắt hết dây, giữ người chơi khỏi chết thật. |

Tên Tinh Linh viết đúng chính tả Vaelith (`uun`, `sael`, …), dùng font `abyssal:vaelith` khi hiện chữ Vaelith.

---

## 9. Điểm Ác Quỷ (`abyssal_demon`, theo từng người chơi)

**Thang `0..90`. Bậc = `floor(demon / 10)`.** Điểm giảm thì bậc giảm.

| Hành động | Điểm |
|---|---|
| Nhặt lõi boss | **+8** |
| Giết thật một Vật Chứa | **+5** |
| Mở Từ Điển Thật (lần đầu, mỗi người) | **+5** |
| Đứng yên trước Lucia / rút vũ khí | **+3** / **+6** |
| Rỗng Tim: mỗi lần rút lõi một người nhiễm (`harvest`) | **+10** *(chỉ tính lần đầu tiên)* |
| Quỳ trước Lucia | **−3** |
| Dâng lễ ở đền (1 lần/ngày/đền) | **−3** |
| Để lõi boss bay về đền | **−2** |
| Rỗng Tim: giết người nhiễm (`purge`) | **−5** *(chỉ tính lần đầu tiên)* |

**Phản ứng của thế giới, tính theo bậc của từng người:**
| Bậc | Phản ứng |
|---|---|
| 2 | Dân làng MCA khóa cửa và tránh người chơi vào ban đêm. |
| 4 | Đền từ chối lễ (`abyssal:shrine_reject`). Không giảm điểm bằng dâng lễ được nữa. |
| 5 | Lucia thành thợ săn (mục 6.2). |
| 6 | Boss nói một câu trước khi đánh (cần Tinh Linh `lhen` thức ở bất kỳ ai; câu lấy từ `boss_lines.json`). |
| 7 | Làng trục xuất người chơi: Hollis cầm đầu, dân làng không giao dịch, đóng cửa. **Nhà Rosa vẫn để đèn sáng.** Paimon nhường đường (mục 10.3). |
| 9 | Người chơi góp đủ phần để 9 vị thức; phá lõi được nếu cả server đủ 9 (mục 8, 15). |

---

## 10. 21 boss & lõi boss

### 10.1 Bảng boss
Mỗi thần giữ 3 boss: đầu pha, đỉnh pha, cuối pha. Hồi là **gợi ý**, trừ những boss ghi **khóa**.
| `demonKey` | `entityId` | Thần | Vai | Hồi | Ghi chú |
|---|---|---|---|---|---|
| `phenex` | `mowziesmobs:umvuthi` | aureth | đầu | I | |
| `asmoday` | `cataclysm:ancient_remnant` | aureth | đỉnh | II | |
| `orobas` | `minecraft:ender_dragon` | aureth | cuối | IV **khóa** | Mục 10.3 |
| `forneus` | `cataclysm:the_leviathan` | thalor | đầu | II | |
| `vepar` | `aquamirae:captain_cornelia` | thalor | đỉnh | II | |
| `sitri` | `cataclysm:scylla` | thalor | cuối | II | Không còn là tùy chọn |
| `bael` | `cataclysm:ignis` | veyra | đầu | III | |
| `belial` | `cataclysm:netherite_monstrosity` | veyra | đỉnh | III | |
| `malphas` | `cataclysm:the_harbinger` | veyra | cuối | III | |
| `vassago` | `mowziesmobs:frostmaw` | nyxar | đầu | II | |
| `astaroth` | `minecraft:wither` | nyxar | đỉnh | III | |
| `focalor` | `alexscaves:hullbreaker` | nyxar | cuối | II | |
| `stolas` | `irons_spellbooks:dead_king` | kaelen | đầu | II **khóa** | Rơi `abyssal:true_lexicon`, mở Hồi III |
| `dantalion` | `minecraft:elder_guardian` | kaelen | đỉnh | I | |
| `paimon` | `cataclysm:ender_guardian` | kaelen | cuối | IV **khóa** | Mục 10.3 |
| `amon` | `cataclysm:maledictus` | sereth | đầu | II | |
| `gremory` | `born_in_chaos_v1:lord_pumpkinhead` | sereth | đỉnh | I | |
| `buer` | `mowziesmobs:ferrous_wroughtnaut` | sereth | cuối | I | |
| `furcas` | `minecraft:warden` | malyth | đầu | III | Canh lõi cỗ máy |
| `andras` | `deeperdarker:stalker` | malyth | đỉnh | III | |
| `bifrons` | `alexscaves:forsaken` | malyth | cuối | II | |

- `@packdev` **gỡ** `bosses-of-mass-destruction-forge`: trong truyện không có boss thứ 22.
- Elder Guardian và Warden có nhiều con trong thế giới. Chỉ **con đầu tiên bị hạ** mới tính là boss; các con sau là quái thường, không rơi lõi.

### 10.2 Lõi boss
- Khi boss chết: sinh một **lõi** ngay tại chỗ (đề xuất dùng `item_display` với model `abyssal:boss_core`, phát sáng). Lõi lơ lửng **20 giây**.
- **Nhặt:** người chơi chạm vào lõi. Gán `abyssal_core_<demonKey> = taken`, +8 điểm ác quỷ, +5 Nhiệt (chỉ khi `abyssal_ledger_read = 1`). Chơi nhiều người thì ai chạm trước người đó nhận.
- **Trả:** không ai chạm sau 20 giây, **hoặc** một người chơi giữ Shift 2 giây trong vòng 3 khối. Lõi bay chậm về hướng đền của thần sở hữu, để lại vệt sáng; khoảng 15 giây sau thì biến mất (đã về đền). Gán `returned`. Người chơi gần nhất (hoặc người giữ Shift) −2 điểm. −5 Nhiệt.
- Trong lúc bay về, người chơi vẫn đuổi theo và chạm lấy được (tính là nhặt).

### 10.3 Paimon & Orobas
- **Paimon** đứng yên, không đánh, và mở đường tới The End khi **cả ba** điều kiện đúng với người chơi tới gần: có stage `abyssal_ledger_seen`; bậc ≥ 7; chưa đánh Paimon. Không đủ thì đánh như boss thường.
- **Orobas** không đánh nếu có người chơi tới khi 6 cô (trừ Elin) đã `true_dead`. Rồng đứng yên, nói câu thoại, và đưa `abyssal:sky_memory`.
  - Nếu Orobas đã bị hạ trước đó: người nào đã **nhặt** lõi `orobas` thì nhận `abyssal:sky_memory` ngay lúc nhặt.
  - Nếu lõi đã **trả** về: Aureth nhốt Orobas vào thân mới, triệu hồi lại bằng tinh thể End theo cách vanilla.

---

## 11. Cảnh & lựa chọn bằng hành động

### 11.1 Mở đầu & quỳ
1. Người chơi đầu tiên vào thế giới: màn đen, chuông `abyssal:bell_opening` (8 tiếng), tỉnh dậy trong quan tài `abyssal:coffin_new` của Hầm Mộ. Elin đứng cạnh. Chế độ nhiều người xem mục 16.
2. Elin dẫn đường tới làng đầu tiên, có hạn là trước khi chuông tối điểm (chỉ là thoại; đến muộn không bị phạt).
3. Người chơi vào làng: chuông làng tự điểm một tiếng (`abyssal:bell_self_toll`). Dân làng đứng yên. Lucia bước ra và **đếm to từ 1 tới 10** (khoảng 10 giây).
   - Giữ Shift liên tục 3 giây trong 6 khối quanh Lucia → `abyssal_kneel = kneel`.
   - Đánh Lucia hoặc bất kỳ dân làng nào trong lúc cô đếm → `draw`.
   - Đếm xong mà không làm gì → `stand`.
   - Chơi nhiều người: mỗi người tự chọn, và chỉ tính khi người đó vào làng lần đầu.

### 11.2 Dịch Rỗng Tim (Hồi II, làng đầu tiên)
- 5 dân làng MCA nhiễm bệnh: có hạt sculk bay quanh, mang Weakness.
- **Hướng nào đạt 3 lần trước thì chốt** `abyssal_choice_hollow_heart`:
  - `purge`: giết người nhiễm.
  - `cure`: chuột phải bằng `abyssal:sculk_antidote` lên người nhiễm.
  - `harvest`: chuột phải bằng `abyssal:core_extractor` (nhận ở đền Veyra) lên người nhiễm. Người bị rút lõi thì chết.
- Hệ quả: điểm ác quỷ (mục 9), thân thiết (mục 6.3). Với `harvest`: cả làng mất thiện cảm với người chơi, và Ines nói câu riêng (`vessel_dialogue.json`).

### 11.3 Sổ Chu Kỳ & ổ trục thứ tám
- `abyssal:ledger_table`: bàn đá trước khung tám ổ trục. Chuột phải để mở sách, nội dung từ `lore-data/ledger.json`. Lần đầu có người đọc: gán `abyssal_ledger_read = 1` và `abyssal_ledger_seen` cho người đó; Elin trốn đi; cửa ấn đóng lại.
- `abyssal:eighth_axle`: ổ trục trống. **Lần chuột phải đầu tiên** của mỗi người: nhận `abyssal:cycle5_note`. Từ lần thứ hai trở đi, và chỉ khi `abyssal_ledger_read = 1`: người chơi **ngồi vào**. Ngồi yên **10 giây** trong lúc bánh răng quay nhanh dần thì đạt kết cục `eighth_seat`; rời ra sớm thì hủy.

### 11.4 Câu đố của Yara (sau khi Sổ được đọc)
1. "Ta có tám khuôn mặt, đêm nào cũng đổi một cái. Đêm nào ta không có mặt?" → gặp Yara vào đêm `moonPhase == 4`.
2. "Thứ gì ngươi mang theo từ lúc mở mắt mà chưa bao giờ là của ngươi?" → chuột phải lên Yara bằng `abyssal:vessel_zero_tag`. Cô trả lại.
3. "Cái gì phải tối hết thì mới được sáng?" → cô nói "Trả lời bằng tay ngươi." Người chơi đánh cô.

Mỗi câu đúng, cô kể một sự thật về Elin (`vessel_dialogue.json`, khóa `yara.truth_1..3`).

### 11.5 Lời mời kết thúc sớm
- **Ines** (từ Hồi II, mỗi lần người chơi ghé): đưa `abyssal:ines_mercy_cup`. Uống → kết cục `mercy`.
- **Oda** (Hồi II–III, khi `bond_oda >= 60`): "Đi với tôi. Biển không có đền." Sau lời mời đó, ngủ trên giường trong khoang tàu Oda → kết cục `sea`.

---

## 12. Vật phẩm, khối, thực thể, âm thanh

### 12.1 Vật phẩm: giữ
`lore_tablet_fragment`, `covenant_codex` (Kinh Thư của Giáo Hội, Hollis trao), `true_lexicon`, `vessel_zero_tag` (đổi tên hiển thị thành **"Thẻ Đồng Khắc Vòng Rỗng"**, texture lấy từ `hollow_circle_tag.png`; ở Hồi I–II thoại Giáo Hội gọi là "thẻ số 0"), 7 lễ vật (`ash_cog_offering`, `memory_vial`, `blood_seal_wax`, `abyssal_pearl_offering`, `solar_cinder`, `frost_marrow_offering`, `dream_incense`), `hearth_charm`, `sculk_antidote`, `lantern_oil_mute`.

### 12.2 Vật phẩm: bỏ
`ash_memory_scroll`, `sculk_ward_key`, `brass_resonance_key`, `abyssal_seal_shard`, `unbinding_key`, `architect_signet`, `goetia_sigil_blank`, `sigil_of_bael`, `sigil_of_malphas`, `sigil_of_stolas`, `sigil_of_andras`, `sigil_of_orobas`, `oath_ring`. Gỡ khỏi registry, công thức, loot, quest. Texture có thể giữ lại trong kho để tái dùng.

### 12.3 Vật phẩm: thêm
| ID | Tên hiển thị | Dùng để |
|---|---|---|
| `abyssal:cycle5_note` | Ghi Chú Chu Kỳ 5 | Viết bằng Vaelith gốc, chỉ đọc được khi có `abyssal_lexicon_unlocked` (trước đó toàn chữ rune) |
| `abyssal:old_almanac` | Lịch Nông Cũ | Mảnh ghi chép: mỗi pha trăng dài 9 đêm |
| `abyssal:brass_compass_blueprint` | Bản Vẽ La Bàn Đồng | Wren đưa ở đầu Hồi III |
| `abyssal:brass_compass` | La Bàn Đồng | Chế bằng Create mechanical crafting; kim chỉ về `abyssal_sites.core` |
| `abyssal:ines_mercy_cup` | Chén Thuốc Của Ines | Uống → kết cục `mercy` |
| `abyssal:ines_frost_needle` | Kim Băng | Dùng lên Ines → cô chết thật |
| `abyssal:core_extractor` | Dụng Cụ Rút Lõi | Hướng `harvest` của dịch Rỗng Tim |
| `abyssal:sky_memory` | Ký Ức Bầu Trời | Từ Orobas; cần có để phá lõi |
| `abyssal:boss_core` | Lõi Tinh Linh | Chỉ là model hiển thị cho lõi boss; không ai cầm được |

### 12.4 Khối
| ID | Ghi chú |
|---|---|
| `abyssal:coffin_<n>` với `n` = `full`, `waning_gibbous`, `third_quarter`, `waning_crescent`, `waxing_crescent`, `first_quarter`, `waxing_gibbous` | 7 quan tài pha trăng, dùng texture `block/coffin/coffin_lid_<i>_<n>.png` |
| `abyssal:coffin_new` | Quan tài giữa, khắc vòng tròn rỗng |
| `abyssal:tally_wall` | Tường khắc vạch. Thuộc tính `count` = `7..15`. Thế giới mới đặt `7`; mỗi chu kỳ +1. |
| `abyssal:seal_door` | Cửa Hầm Mộ, không phá được. Sụp khi đủ 6 ấn vỡ. |
| `abyssal:seal_<godId>` | 6 ấn: `aureth`, `thalor`, `veyra`, `nyxar`, `kaelen`, `sereth`. Thuộc tính `broken`. |
| `abyssal:heart_lever` | Cần Gạt Tim của Wren |
| `abyssal:ledger_table` | Bàn đá đặt Sổ Chu Kỳ |
| `abyssal:eighth_axle` | Ổ trục thứ tám (chứa ghi chú, ngồi được) |
| `abyssal:machine_core` | Lõi cỗ máy, ở tâm khung tám ổ trục (mục 15) |
| `abyssal:memory_vial_chest` | Rương lọ ký ức của Elin. Vỡ khi Elin chết thật. |
| `abyssal:relic_chest` | Rương di vật, nơi giữ đồ của chu kỳ trước (mục 17) |

Định dạng (khối dài 2 ô hay không, model...) do `@artist`/`@scripter` chọn.

### 12.5 NPC & thực thể
- 7 Vật Chứa (mục 6). **Cha Sở Hollis** ở nhà thờ làng: giao 3 "thánh chiến" ở Hồi I; thú nhận khi người chơi có `abyssal_lexicon_unlocked` quay lại gặp; cầm đầu việc trục xuất ở bậc 7.
- **7 thân ngủ** trong 7 hốc dưới quan tài giữa. NPC nằm ngủ, mang **skin của người chơi** (Easy NPC hỗ trợ skin theo tên). Chơi một mình: cả 7 hốc đều có thân. Chơi nhiều người: xem mục 16.

### 12.6 Âm thanh
**Giữ** cả 21 âm thanh của v1.1. **Thêm:**
`abyssal:bell_opening` (8 tiếng chuông mở đầu) · `abyssal:bell_self_toll` (chuông làng tự điểm) · `abyssal:bell_heat_toll` (một tiếng chuông báo nhiệt lúc bình minh) · `abyssal:bell_reset` (8 tiếng chuông kết thúc chu kỳ) · `abyssal:string_snap` (sợi chỉ đứt) · `abyssal:seal_crack` (ấn nứt) · `abyssal:spirit_wake` (Tinh Linh thức) · `abyssal:memory_flood` (rương lọ ký ức vỡ) · `abyssal:true_moon_rise` (trăng thật mọc).

---

## 13. Địa điểm

Đặt khi tạo thế giới bằng cấu trúc NBT và KubeJS. Lưu tọa độ vào `abyssal_sites`.

| Địa điểm | Quy tắc đặt | Nội dung bắt buộc |
|---|---|---|
| `core` | Thành Cổ gần điểm spawn nhất | Khung tám ổ trục, `ledger_table`, `eighth_axle`, `machine_core`. Các Thành Cổ khác là trạm phụ nguội: có khung, không có ổ trục. |
| `crypt` | Trên mặt đất, ngay phía trên `core` *(dự phòng: gần `core` nhất)* | Tiền sảnh có đền Malyth. `seal_door` với 6 ấn. Phòng trong: `coffin_new` ở giữa, 7 quan tài pha trăng xếp vòng đúng thứ tự (0,1,2,3,5,6,7), 7 hốc ngủ, `tally_wall` (count 7), `memory_vial_chest`, `relic_chest`. |
| `village` | Cách `crypt` khoảng 150–300 khối. Dùng làng có sẵn nếu hợp, không thì đặt làng NBT. | Chuông; nhà thờ của Hollis; đền Aureth, Veyra, Sereth; nhà Rosa có bếp; xưởng Wren; giếng **7 lớp** (cách nhau khoảng 7 khối, đáy là xương mặc áo giống nhau); đền Kaelen ẩn ở rìa làng. |
| `dock` | Bờ biển gần `village` nhất | Bến tàu, con tàu của Oda (có giường trong khoang), đền Thalor. |
| `ines_hut` | Biome tuyết gần `village` nhất | Nhà gỗ, đền Nyxar. |

Bán kính tìm, và cách xử lý khi không có biển hoặc tuyết trong tầm, do kỹ thuật quyết.

---

## 14. Bầu trời, trăng & bảy sợi chỉ

- **Trăng bánh răng:** thay `minecraft:textures/environment/moon_phases.png` bằng bản **tinh tế**, nhìn kỹ mới thấy răng cưa. Bản `moon_phases_gear.png` hiện tại lộ quá, cần làm nhỏ và mờ lại.
- **Trăng thật** (sau kết cục `name`): tròn, không răng cưa, luôn tròn. Cách làm do `@artist`/`@shader` chọn.
- **Shader:** bỏ sắc đỏ ở `moonPhase == 0`. Pha 4 tối và lạnh hơn, sao rõ hơn. Bỏ phân bậc ánh sáng theo `worldDay`.
- **Bảy sợi chỉ:** các đường hạt mảnh nối từ lưng người chơi tới từng Vật Chứa còn sống. Hiện khi `abyssal_ledger_read = 1` **và** (`dread >= 60` **hoặc** người đó giữ Tinh Linh `imre`). Chết thật một cô thì sợi của cô đứt (`string_snap`).
- **Enhanced Celestials:** chỉ cho trăng đỏ khi Nhiệt ≥ 50, không bao giờ vào đêm trăng non, tắt mọi sự kiện khác. Không điều khiển được thì gỡ.

---

## 15. Kết cục

| `endingId` | Tên | Kích hoạt | Trùng kiếp cũ | Sau đó |
|---|---|---|---|---|
| `mercy` | Lòng Thương Xót | Uống `ines_mercy_cup` | Chu kỳ 4 | Sang chu kỳ mới (mục 17) |
| `sea` | Biển Nuốt | Ngủ trong khoang tàu Oda sau lời mời | Chu kỳ 2 | Sang chu kỳ mới |
| `eighth_seat` | Ghế Thứ Tám | Ngồi `eighth_axle` 10 giây | Không trùng: đây là thứ Thất Thần muốn | Chơi tiếp, không còn chu kỳ |
| `name` | Tên *(kết cục thật)* | Xem dưới | Không có trong sổ | Chơi tiếp, không còn chu kỳ |
| `six_strings` | Sáu Sợi Dây | Chuông điểm, xét thứ tự 1 | Chu kỳ 5 | Sang chu kỳ mới |
| `hollow_symphony` | Giao Hưởng Rỗng | Chuông điểm, xét thứ tự 2 | Chu kỳ 6 | Sang chu kỳ mới |
| `warden` | Người Canh Gác | Chuông điểm, xét thứ tự 3 | Chu kỳ 1 | Sang chu kỳ mới |
| `forty_one_days` | Bốn Mươi Mốt Ngày | Chuông điểm, xét thứ tự 4 | Chu kỳ 7 | Sang chu kỳ mới |

**Khi chuông điểm (Nhiệt = 100), xét theo thứ tự, gặp điều kiện đầu tiên đúng thì dừng:**
1. Có ít nhất 1 Vật Chứa `true_dead` → `six_strings`.
2. Đủ 9 Tinh Linh thức → `hollow_symphony`.
3. Mọi người chơi đều có bậc ≤ 2 → `warden`.
4. Còn lại → `forty_one_days`, kèm tên **người thương** (cô có tổng thân thiết cao nhất trên các người chơi).

Thứ tự này phủ mọi trường hợp, nên không có kẹt kết cục.

**Kết cục `name`:** khi `abyssal_all_strings_cut = 1`, một người chơi chuột phải `machine_core` trong lúc **cả server đủ 9 Tinh Linh thức** và người đó mang `abyssal:sky_memory`. Phải xong trước khi chuông điểm.
Trình tự:
1. Lõi vỡ.
2. Mặt trời giả tắt.
3. Trăng thật mọc (`true_moon_rise`).
4. **Dòng chat dưới tên người chơi:** `<TênNgườiChơi> TênNgườiChơi`. Chơi nhiều người thì từng người lần lượt, mỗi người 2 giây.
5. Một dòng chữ kết.
6. Gán `abyssal_core_broken = 1`.

Sau đó: đền, chuông, Nhiệt, Lucia săn, thì thầm đều tắt hẳn. Boss vanilla vẫn triệu hồi được nhưng không rơi lõi.

**Mọi kết cục, trừ `name`:** mở trang Sổ Chu Kỳ tương ứng (văn bản lấy từ `ledger.json`), rồi phát `ending_requiem`.

---

## 16. Chơi nhiều người

- Tối đa **8 người** (`max-players=8`). Linh hồn bị chặt thành 8 mảnh: 1 quan tài giữa và 7 hốc ngủ.
- **Người chơi thứ nhất** tỉnh dậy ở quan tài giữa (`abyssal_shard_slot = 0`). **Mỗi người vào sau** lấy một hốc ngủ còn trống (1..7): thân ngủ ở hốc đó biến mất, người chơi tỉnh dậy tại đó, và Elin nói: "...thêm một người nữa à?" (nếu Elin còn ở Hầm Mộ; không thì chỉ phát chuông).
- **PvP tắt tuyệt đối** (`pvp=false`, và KubeJS chặn mọi sát thương giữa người chơi).
- **Của chung:** Vật Chứa, lựa chọn thế giới (người làm trước quyết), Nhiệt, Hồi, 9 Tinh Linh.
- **Của riêng:** quỳ, điểm ác quỷ, nhặt hay trả lõi, thân thiết, kinh hoàng, và phản ứng của thế giới với người đó.
- Câu ghi trong Sổ Chu Kỳ cho chu kỳ hiện tại: chơi một mình là `"1 mảnh tỉnh. Kẻ cô độc không có ai để cãi nhau. Theo dõi."`; chơi nhiều người là `"<N> mảnh tỉnh. Dự kiến: bất đồng."`

---

## 17. Sang chu kỳ mới

Áp dụng cho mọi kết cục trừ `eighth_seat` và `name`:
1. Giữ nguyên bản đồ và mọi công trình.
2. Đồ trong túi mọi người chơi chuyển vào `relic_chest` ở Hầm Mộ (đầy thì thêm rương).
3. Xóa mọi vật phẩm cốt truyện: `true_lexicon`, `cycle5_note`, `brass_compass*`, `ines_*`, `core_extractor`, `sky_memory`, `vessel_zero_tag` (sẽ được phát lại).
4. Đưa người chơi về quan tài hoặc hốc của mình. Màn đen, rồi chuông 8 tiếng.
5. `abyssal_cycle += 1`; `tally_wall` +1.
6. Reset về giá trị đầu: Hồi, Nhiệt, điểm ác quỷ, Tinh Linh, lựa chọn Rỗng Tim, sổ đã đọc, ấn, đền, lõi boss.
7. 7 Vật Chứa đầu thai, không nhớ gì, trừ **Elin** (thoại riêng cho chu kỳ 9+).
8. Boss được hồi sinh nếu mod cho phép.
9. Thần dựng chu kỳ mới quay vòng theo pha. Chu kỳ 9 là `aureth`; thoại mở đầu đổi theo (dữ liệu trong `ledger.json`).

---

## 18. Dữ liệu chữ (`design/lore-data/`)

**Đã viết xong (2026-12-15).** Mỗi file có khóa `_schema` mô tả cách dùng. Chữ trong các file là của người giữ lore: muốn sửa câu chữ thì hỏi qua `HOI_LORE.md`.
| File | Trạng thái | Cấu trúc chính |
|---|---|---|
| `fragments.json` | Đã viết (`frag_001..050` + `old_almanac`) | Giữ cấu trúc v1.1 (`frag_###`, `title`, `author`, `true_author`, `act`, `location_hint`, `pages[]` gồm `text_vi`, `vaelith`, `vaelith_surface_gloss`, `vaelith_true_meaning`). Thêm `old_almanac`. |
| `whispers.json` | Đã viết | Hai loại: `murmurs` (tiếng Việt, lọc theo `act`, `min_dread`, có biến `{name_cut}`) và `voices` (42 Tinh Linh trong sculk, nói Vaelith; nghĩa `true_vi` hiện dần: Uun vài chữ, Sael nửa câu, Lhen cả câu). |
| `boss_lines.json` | Đã viết | Khóa theo `demonKey` (mục 10): `intro`, `taunt`, `death`, `plea`, `core_taken`, `core_returned`; Paimon và Orobas có thêm `peaceful`. |
| `vessel_dialogue.json` | **Mới**, đã viết | Khóa theo `vesselId` → cảnh (`intro`, `daily`, `gift`, `act2`, `ledger`, `death`, `dawn_return`…). Có `yara.truth_1..3` và `elin.cycle9`. |
| `ledger.json` | **Mới**, đã viết | Trang Sổ Chu Kỳ: 7 kiếp cũ, cột chu kỳ hiện tại, câu theo số mảnh, trang cho từng kết cục. |
| `npc_dialogue.json` | Đã viết | Hollis, 7 đền (`accept`, `reject`, `dark`). |
| `monster_lines.json` | Giữ | Sáu khí chất của v1.1 vẫn đúng. |

---

## 19. Việc cho từng agent (theo thứ tự)

1. **`@packdev`:** thêm Easy NPC (cùng thư viện phụ). Gỡ Bosses of Mass Destruction. `pack/config/mca.json`: `allowPlayerMarriage: false`, `launchIntoDestiny: false`. `server.properties`: `pvp=false`, `max-players=8`. Enhanced Celestials làm theo mục 14.
2. **`@artist`:** sửa skin 7 cô (mục 6.1); trăng bánh răng tinh tế (mục 14); texture cho các khối và vật phẩm mới (mục 12); 9 âm thanh mới.
3. **`@scripter`:** khóa trạng thái (mục 3), cột mốc (4), Nhiệt (7), Tinh Linh (8), điểm ác quỷ (9), lõi boss (10), cảnh (11), địa điểm (13), kết cục (15), chơi nhiều người (16), sang chu kỳ (17). Gỡ mọi thứ ở mục 3.4 và 12.2.
4. **`@quests`:** làm lại chương FTB Quests theo 4 Hồi và cột mốc mới. Hồi I–II viết bằng giọng Giáo Hội. Trang Patchouli bí mật mở bằng `abyssal_lexicon_unlocked` và `abyssal_ledger_seen`.
5. **`@shader`:** mục 14.
6. **`@editor`:** cập nhật `lint.mjs` để kiểm ID theo v2.

Gặp chỗ CONTRACT không nói rõ: hỏi qua `docs/lore/HOI_LORE.md`.
