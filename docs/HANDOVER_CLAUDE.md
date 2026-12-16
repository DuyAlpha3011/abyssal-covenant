# Bàn giao `Abyssal Covenant` (`v0.2.0`) — Từ Antigravity sang Claude Code

> **Ngày lập:** 2026-12-16 · **Nền tảng:** Minecraft 1.20.1 · Forge 47.4.29 · **Canon/Contract:** `docs/lore/CANON.md` v3 ("Tám Pha Trăng") & `design/CONTRACT.md` v2.0.0  
> **Ghi chú quy tắc:** Antigravity **không hề chỉnh sửa** `docs/lore/CANON.md`, `docs/lore/README.md`, `docs/lore/00..04*.md` hay `design/**`. Chỉ bổ sung câu hỏi theo mẫu vào `docs/lore/HOI_LORE.md` (`Q-12`, `Q-13`).

---

## 1. Điểm mù & Mục cần Kenji kiểm tra trực tiếp trong game (BẮT BUỘC ĐỌC TRƯỚC)

AI không mở cửa sổ Minecraft client thật để nhìn/nghe trực tiếp. Toàn bộ hệ thống đã qua cổng kiểm server Forge 1.20.1, linter, validator shader/asset và render 4 góc cấu trúc, nhưng các mục sau **cần Kenji vào game qua PrismLauncher kiểm tra tận mắt & tận tai**:

1. **Diện mạo 7 Vật Chứa (MCA Reborn 7.7.5 — bản vá `abyssal_mca_polished_v3`):**
   - Kiểm tra Elin (tại Hầm Mộ) và 6 Vật Chứa còn lại có **đủ tóc dài màu bạc ánh trăng**, **không bị hói**, **không còn vệt đỏ/xanh cầu vồng trên trán/mặt** (đã vá bằng bytecode/PNG proof thật từ JAR MCA 7.7.5 + đổi sang 7 kiểu tóc grayscale `female/14,16,23,36,22,2,5` + 7 trang phục `head=0, hat=0` + gỡ 7 trait lỗi `RAINBOW/RAINBOW_EYES/...`).
   - Nếu vào thế giới lưu cũ, chạy `/abyssal cleanup_npcs` để ép làm mới toàn bộ Vật Chứa đang nạp.
2. **Đồ họa thực tế (`Complementary Shaders - Unbound r5.10.1` + `Ashen 16x` + `AbyssalCovenantRP`):**
   - Kiểm tra ánh sáng ban ngày/hoàng hôn/ban đêm, mây 3D thể tích, nước phản chiếu, ánh sáng màu đèn linh hồn xanh lơ, và **mặt trăng bánh răng kín đáo** của `AbyssalCovenantRP` không bị shader đè (`SUN_MOON_STYLE_DEFINE=1`).
   - Kiểm tra FPS trên RTX 2060 SUPER 8 GB (người chơi máy yếu hơn có thể hạ Profile `POTATO..ULTRA` trong Oculus Shader Options; shader nội bộ `AbyssalVeil` vẫn giữ nguyên trong `pack/shaderpacks/AbyssalVeil/` làm phương án dự phòng).
3. **Nội thất 4 công trình mới nâng trần & Đường nối Hầm Mộ ↔ Làng:**
   - Đi vào trong `rosa_bakery`, `wren_workshop` (kiểm tra tường cửa sổ mặt tiền đã kín hoàn toàn), `ines_sanctuary`, `oda_harbor` (cabin thuyền trưởng) xem có bị cộc đầu hay vướng khối không.
4. **Phòng Chiến Lợi Phẩm Giả (7:3) & Mimic Tự Nhiên:**
   - Chạy `/abyssal spawn_false_vault` và mở 1 rương giả: xác nhận rương giả **biến mất hoàn toàn** (không còn rương phân thân dưới chân Mimic), chỉ rương bị mở phun 2 lọ thuốc ném + 1–2 mạng nhện tạm (tự xóa sau 12 giây), Mimic lao thẳng vào mặt & không bị kẹt bệ, và khi hạ Mimic rơi đầy đồ độc/bẫy từ bụng rương.
5. **Âm thanh 32 file OGG & Giọng văn trong game:**
   - Nghe thử `abyssal:mimic_creak`, `abyssal:mimic_ambush` và các âm thanh nền/thì thầm (`WHISPER_COOLDOWN_TICKS = 12000`, chỉ phát theo bối cảnh, không lặp rác).

---

## 2. Những gì đã hoàn thành & kiểm chứng trong `v0.2.0`

Tất cả đều đã qua `node tools/lint/lint.mjs` (**`0` cảnh báo, `0` lỗi**: 207 JSON/mcmeta · 12 JS · 11 SNBT · 10 NBT), `node --check` 12/12 JS, kiểm UTF-8 không BOM, build `dist/abyssal-covenant-0.2.0.mrpack` (`5.15 MB`) + `.zip` (`441 MB`), và chạy khởi động server thật **Forge 1.20.1 (`test/server`, port `25565`)** `0` lỗi:

- **10/10 Công trình kiến trúc `.nbt` (đã duyệt thị giác 4 góc `1600×1200` + `/place template` trực tiếp trên Forge):**
  - `starting_crypt`, `core_sanctum`, `village_chapel`, `village_well`, `kaelen_shrine`, `false_vault` (đại sảnh gothic 21×12×29).
  - 4 công trình vừa đại tu trần cao 4–13 khối (`0` khoảng hở tường): `rosa_bakery` (`19×22×19`, tầng trệt + gác xép), `wren_workshop` (`21×22×19`, xà đồng/gỗ lộ thiên, kín tường mặt tiền, bánh răng 3D 7 khối), `ines_sanctuary` (`31×23×25`, mái chữ A Bắc Âu + cổng băng Nyxar), `oda_harbor` (`39×30×35`, thuyền galleon + cabin thuyền trưởng cao 4 khối).
  - Chống thấm hầm ngầm (cofferdam + hút nước) cho Crypt/Core/False Vault và đường lát đá có đèn nối Hầm Mộ ↔ Làng (tự tải chunk, chỉ khoét hầm khi núi cao `>= 10` khối).
- **Đồ họa AAA & Gói tài nguyên:**
  - Mặc định bật **`Complementary Shaders - Unbound r5.10.1`** (`pack/shaderpacks/complementary-unbound.pw.toml`, `side = "client"`) kèm preset Dark Fantasy riêng (`pack/shaderpacks/ComplementaryUnbound_r5.10.1.zip.txt`, 62 khóa đã đối chiếu trực tiếp với mã nguồn trong zip).
  - Cài **`Ashen 16x`** (`pack/resourcepacks/ashen.pw.toml`, `side = "client"`) xếp **dưới** `AbyssalCovenantRP` trong `pack/options.txt` (`["vanilla","mod_resources","file/Ashen_16x.zip","file/AbyssalCovenantRP"]`) để chữ Vaelith, mặt trăng bánh răng và giao diện cốt truyện luôn ưu tiên cao nhất.
  - Giữ nguyên shader **`AbyssalVeil`** Phase E (`170` kiểm tra glslang × 5 cấu hình `POTATO..ULTRA`, `82` khóa ngôn ngữ, `0` lỗi) làm lựa chọn thay thế.
- **7 Vật Chứa 3D (MCA Reborn 7.7.5) & Quản lý NPC Đơn nhất:**
  - Chuyển cả 7 Vật Chứa sang thực thể nữ 3D `mca:female_villager` (khóa nghề `minecraft:none`, `MoveState.STAY`, cầm đạo cụ đặc trưng, chặn GUI dân làng mặc định ở cả 2 tay, tự sửa lỗi tóc/nón/trait qua `abyssal_mca_polished_v3`); giữ Cha Sở Hollis và 7 Mảnh Ngủ trên `easy_npc:humanoid` (skin Classic 4px riêng).
- **Phòng Chiến Lợi Phẩm Giả (7:3) & Mimic Tự Nhiên (`08_false_vault.js`):**
  - Rương giả biến mất hoàn toàn khi hóa quái (`destroyMimicChestBlock` + quét xác nhận sau 1 tick), AI lao vồ thẳng vào mặt + nhảy chống kẹt mỗi 2,5 giây, ẩn biển tên đỏ kiểu arcade (`CustomNameVisible: 0`).
  - Rương giả bị kích hoạt (và Mimic tự nhiên) phun 2 lọ thuốc ném nguy hiểm + 1–2 mạng nhện tạm (tự dọn sau 12s và khi tắt server). Hạ Mimic rơi 5–8+ vật phẩm độc/bẫy + chiến lợi phẩm từ bụng rương.
  - Mimic tự nhiên trên toàn thế giới **chỉ** kích hoạt trên rương dungeon/worldgen còn nguyên thẻ `LootTable` chưa mở (14% / 18% tầng sâu & chiều không gian khác, miễn trừ Ngày 0–1 và khu vực Hầm Mộ — **không bao giờ** đụng vào rương người chơi tự đặt).
- **Trải nghiệm Dark Fantasy tối giản & Tự nhiên (không giảng bài):**
  - Gỡ thanh actionbar rác; lời thì thầm chỉ phát theo đúng bối cảnh/biome với thời gian hồi 10 phút và không lặp lại.
  - Rà soát toàn bộ KubeJS sang giọng văn kiểu Dark Souls / Elden Ring (0 câu hướng dẫn phá vỡ không gian game như `Bước 1..4`, `[Ghi chú]`, `Cần mở Từ Điển Thật`), sửa lỗi in 2 lần khi bấm tay phải vào `ledger_table`, `eighth_axle`, `heart_lever`, `cycle5_note`.
  - 121 nhiệm vụ FTB Quests (`0` lộ cốt truyện Hồi III–IV ở Hồi I, `0` backtick thô) + 90 trang Patchouli Codex (`0` trang rỗng).

---

## 3. Đầu việc bàn giao cho Claude Code nâng cấp tiếp

1. **Trả lời & chốt Canon cho 2 câu hỏi đang `CHỜ` trong `docs/lore/HOI_LORE.md`:**
   - **`Q-12`** — Quy chuẩn chính thức cho *Phòng Chiến Lợi Phẩm Giả 7:3* & *Mimic tự nhiên* (đã cài chạy thật trong `08_false_vault.js` + 2 âm thanh `abyssal:mimic_creak`, `abyssal:mimic_ambush` đang ghi tạm ở `PENDING_V21_SOUNDS` trong `tools/lint/lint.mjs`; cần Claude Code duyệt vào `CONTRACT.md` v2.1 nếu muốn chốt chính thức).
   - **`Q-13`** — Thiết kế **Gói tính cách, lời thoại MCA Reborn & tin đồn Làng Xám** cho 7 Vật Chứa và dân làng thường sao cho không làm lộ cú ngoặt Hồi III–IV của *Tám Pha Trăng* và không phá vỡ mạch tương tác cốt truyện KubeJS.
2. **Viết gói ngôn ngữ/hội thoại MCA Reborn theo đặc tả kỹ thuật thật đã bóc từ JAR 7.7.5:**
   - Đọc **`docs/review/mca_personality_patch_spec.md`** — đã ghi sẵn schema chính xác 100% từ JAR `minecraft-comes-alive-7.7.5+1.20.1-universal.jar` (chìa khóa `dialogue.*`, `rumor.*`, cấu trúc `data/mca/phrases/` & `assets/mca/lang/vi_vn.json`, danh sách 14 `Personality`, và ranh giới bắt buộc để không xung đột với sự kiện click chuột phải KubeJS trên 7 Vật Chứa).
   - Claude Code có thể viết trực tiếp phần văn chương Dark Fantasy tiếng Việt (và tiếng Anh nếu cần) cho dân làng Làng Xám + tin đồn theo Hồi + sách/mảnh ghi chép mở rộng mà không phải đoán cấu trúc mod.
3. **Đề xuất kiểm tra sau khi Claude Code bổ sung nội dung:**
   - Chạy `node tools/lint/lint.mjs` (đảm bảo `0` lỗi / `0` cảnh báo và UTF-8 không BOM).
   - Nếu cập nhật `design/CONTRACT.md` (ví dụ v2.1 chính thức hóa 2 âm thanh Mimic), gỡ `PENDING_V21_SOUNDS` trong `tools/lint/lint.mjs` để mọi ID ăn trực tiếp từ Contract.
   - Chạy `tools/pack/build.ps1` để đóng gói lại `.mrpack` trước khi gửi Kenji test.
