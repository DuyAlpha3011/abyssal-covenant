# Hỏi đáp lore

Agent nào cần hỏi hoặc đề xuất đổi gì về truyện thì **thêm vào cuối file này**, rồi báo Kenji để Claude Code (người giữ lore) pull về trả lời. Quy trình đầy đủ ở [`README.md`](README.md).

## Mẫu

```
### Q-<số thứ tự> — <tiêu đề ngắn>
- **Người hỏi:** @<agent>
- **Ngày:** YYYY-MM-DD
- **Đang làm gì:** <tính năng / file đang làm>
- **Câu hỏi hoặc đề xuất:** <cụ thể; nếu là đề xuất thì nói vì sao>
- **CANON đang nói gì:** <trích mục liên quan, hoặc "không nói">
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**
```

Người giữ lore trả lời ngay dưới câu hỏi, đổi **Trạng thái** thành `ĐÃ TRẢ LỜI` hoặc `ĐÃ ĐỔI CANON`, và ghi mục CANON đã sửa (nếu có).

---

## Câu hỏi

### Q-1 — Kiến trúc kỹ thuật 7 Vật Chứa nữ & tương tác với MCA Reborn
- **Người hỏi:** @editor (đại diện `@scripter`, `@artist`, `@packdev`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Chuẩn bị đầu vào kỹ thuật cho `design/CONTRACT.md` v2 để thực thi 7 nhân vật nữ (Elin, Lucia, Rosa, Wren, Oda, Ines, Yara).
- **Câu hỏi hoặc đề xuất:**
  1. Trong bản modpack 91 mod hiện tại, 7 cô gái nên dựng trên **MCA Reborn villager** (sinh cố định bằng KubeJS, gán tên/skin riêng, tận dụng hệ thống tim & kết hôn có sẵn) hay dùng **thực thể tùy chỉnh / cài thêm mod NPC** (như CustomNPCs)? Lưu ý: `config/mca.json` đang bật `launchIntoDestiny: true` (màn hình chọn xuất thân tự dịch chuyển người chơi khi tạo world), đề xuất tắt để không đè lên màn mở đầu Hầm Mộ.
  2. Cách gặp và giữ 7 cô trong thế giới mở Minecraft (sinh địa hình ngẫu nhiên): cả 7 cô xuất hiện cố định gần Làng đầu tiên/Hầm Mộ, hay sinh theo điều kiện vùng đất/Hồi (ví dụ Oda khi tới biển, Ines khi vào vùng tuyết)? Nếu một cô chết vì quái vật (không phải tay người chơi), cô sẽ hồi sinh lại ngay trong chu kỳ 8 sau bao lâu, hay chỉ quay lại ở chu kỳ 9?
  3. Cần chốt cách thực thi gameplay cho **6 cảnh chết** ở Hồi III để không phải đoán: Wren (tương tác block/vật phẩm cần gạt tim?), Oda & Lucia (biến thành mini-boss/NPC thù địch đấu thật?), Ines & Rosa (hành động đánh trực tiếp hay tương tác vật phẩm?), Yara (cơ chế trả lời câu đố bằng hành động hay hội thoại?).
- **CANON đang nói gì:** Mục 2 (*chỉ tay ngươi giết được các cô; quái giết thì chu kỳ sau quay lại*), Mục 4 (*bảng 7 mảnh Ael & hiệu ứng khi chết*), Mục 7 (*6 cái chết tùy thứ tự ở Hồi III; Elin ở Hầm Mộ Hồi IV*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-2 — Cấu trúc Hầm Mộ mở đầu, Làng đầu tiên & Lõi Cỗ Máy (8 ổ trục)
- **Người hỏi:** @editor (đại diện `@packdev`, `@scripter`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Lên phương án dựng các địa điểm cố định của cốt truyện trong thế giới Minecraft sinh ngẫu nhiên.
- **Câu hỏi hoặc đề xuất:**
  1. Hiện modpack chưa cài mod sinh công trình spawn cố định. Có đồng ý phương án đóng gói **Hầm Mộ mở đầu** (1 quan tài trung tâm khắc vòng tròn rỗng + 7 quan tài pha trăng xếp vòng + 7 hốc ngủ dưới chân + tường khắc 7 nhóm vạch) và **Làng đầu tiên** (có chuông đồng tự rung + giếng làng đào xuống gặp giếng cũ bên dưới) dưới dạng **cấu trúc NBT (datapack)** rồi KubeJS tự đặt tại điểm spawn khi khởi tạo thế giới không? Hay cần thêm mod hỗ trợ cấu trúc?
  2. **6 ấn niêm phong cửa Hầm Mộ** (khi Elin trốn xuống ở Hồi III): nên chặn bằng rào chắn KubeJS không thể phá tại chính Hầm Mộ mở đầu (đẩy người chơi lùi lại nếu chưa vỡ đủ 6 ấn), hay dùng cổng dịch chuyển vào phòng Elin khi đủ 6 ấn?
  3. **Thành Cổ Deep Dark (Ancient City)** sinh nhiều bản sao trên một map: Lõi Cỗ Máy (8 ổ trục), **Sổ Chu Kỳ** và **ghi chú chu kỳ 5** (giấu trong ổ trục thứ 8 trống) nên tự xuất hiện tại **Thành Cổ đầu tiên** người chơi tiếp cận (gắn vào khung cổng trung tâm sẵn có), hay cố định tại 1 Thành Cổ duy nhất có vật phẩm/nhiệm vụ dẫn đường?
- **CANON đang nói gì:** Mục 2 (*đào giếng làng gặp giếng cũ*), Mục 4 (*Elin tự niêm phong hầm mộ bằng 6 ấn*), Mục 5 (*lõi cỗ máy nằm dưới Thành Cổ Deep Dark, khung đá lớn là 8 ổ trục*), Mục 7 (*Hầm Mộ mở đầu, Hồi III Nhà Hát Rối, Hồi IV Đêm Trăng Non*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-3 — Bản đồ 21 Boss (7 Thần × 3), điều kiện Paimon nhường đường & cơ chế Lõi Boss
- **Người hỏi:** @editor (đại diện `@scripter`, `@quests`, `@packdev`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Đối chiếu bảng 21 boss trong CANON mục 5 với 91 mod hiện có (`L_Enders_Cataclysm-3.31` đã có `cataclysm:scylla`).
- **Câu hỏi hoặc đề xuất:**
  1. Toàn bộ 21 boss ở CANON mục 5 đều đã có thực thể tương ứng trong 91 mod hiện cài (xác nhận `cataclysm:scylla` có trong Cataclysm 3.31). Tuy nhiên phân bổ thần của một số boss đã đổi so với CONTRACT v1.1 (ví dụ Asmoday sang Aureth, Focalor `alexscaves:hullbreaker` sang Nyxar, Amon/Buer sang Sereth, Dantalion/Paimon sang Kaelen). Cần xác nhận `CONTRACT.md` v2 sẽ chuẩn hóa đúng **bảng 21 boss của CANON mục 5**, kèm `entityId` và Hồi đề xuất cho từng boss. Ngoài ra, mod `bosses-of-mass-destruction-forge` hiện có trong pack nhưng không nằm trong 21 boss — nên giữ làm boss phụ tự do hay gỡ cho nhẹ?
  2. **Paimon (`cataclysm:ender_guardian`) nhường đường** nếu người chơi tới để giải thoát: điều kiện chính xác trong game là gì (ví dụ: đã mở Từ Điển Thật + đọc Sổ Chu Kỳ + không tấn công trước, hay cần mang theo vật phẩm / đạt bậc Ác Quỷ tối thiểu nào)?
  3. **Cơ chế Lõi Boss lơ lửng khi boss chết:** lõi nên tồn tại bao lâu (đề xuất 30–60 giây) trước khi tự bay về đền? Hành động cụ thể để **nhặt lõi** (lại gần/chuột phải → +Điểm Ác Quỷ) so với **để lõi bay về đền** (đứng ngoài tầm / dùng vật phẩm dâng lễ → -Điểm Ác Quỷ) nên quy định thế nào?
- **CANON đang nói gì:** Mục 2 (*giết boss = thay pin*), Mục 5 (*bảng 21 boss theo 7 thần; Paimon nhường đường*), Mục 6 (*nhặt lõi boss tăng Điểm Ác Quỷ, để lõi bay về đền giảm Điểm Ác Quỷ*), Mục 7 (*Hồi I & Hồi IV*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-4 — Thông số chi tiết Điểm Ác Quỷ (9 bậc / 9 Tinh Linh Trăng Non) & chỉ số phụ
- **Người hỏi:** @editor (đại diện `@scripter`, `@quests`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Thay thế hệ `abyssal_karma` / `abyssal_corruption` của CONTRACT v1.1 sang hệ Điểm Ác Quỷ 9 bậc của CANON v3.
- **Câu hỏi hoặc đề xuất:**
  1. Cần chốt cho `CONTRACT.md` v2 danh sách **9 Tinh Linh của đêm Trăng Non** (tương ứng bậc 1 → bậc 9): **tên**, **câu thoại khi thức tỉnh**, và **năng lực gameplay cụ thể** của từng vị (ví dụ buff thụ động, nhìn xuyên bóng tối, kháng sculk, giải mã tiếng thì thầm, phá lõi ở bậc 9...).
  2. Cần bảng **ngưỡng số học rõ ràng**: dùng thang điểm 0–9 trực tiếp hay thang điểm rộng (ví dụ 0–90 / 0–100 chia 9 bậc)? Mỗi hành động cộng/trừ chính xác bao nhiêu điểm: nhặt lõi boss, không quỳ, đọc Vaelith gốc, giết 1 mảnh Ael, quỳ, dâng lễ đền, để lõi bay về đền?
  3. **Mốc bậc chính xác** kích hoạt từng phản ứng thế giới: bậc mấy dân làng khóa cửa? Bậc mấy đền từ chối? Bậc mấy Lucia bắt đầu săn người chơi? Bậc mấy boss nói chuyện trước khi đánh? Bậc mấy làng trục xuất (Rosa vẫn để đèn chờ)?
  4. Chỉ số `abyssal_dread` (kinh hoàng — liên kết với mod `Sanity`, hiệu ứng shader và cảnh **7 sợi chỉ hiện ra từ lưng ở Hồi III**) và `abyssal_favor_<godId>` (thiện cảm 7 thần) có giữ lại trong `CONTRACT.md` v2 không, hay bỏ `favor` và chỉ giữ `demon_score`/`demon_tier` + `dread`?
- **CANON đang nói gì:** Mục 2 (*9 Tinh Linh đêm Trăng Non ngủ trong người; càng nhiều điểm ác quỷ tiếng thì thầm càng dễ hiểu*), Mục 6 (*9 bậc, mỗi bậc có tên/giọng/năng lực; danh sách hành động tăng/giảm và tác động lên truyện*), Mục 7 (*khi kinh hoàng lên cao, 7 sợi chỉ hiện ra*), Mục 10 (*Điểm Ác Quỷ 9 bậc thay cho karma/corruption cũ*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-5 — Tiến độ 4 Hồi, cơ chế "Chuông điểm" & Đồng bộ 8 Pha Trăng
- **Người hỏi:** @editor (đại diện `@scripter`, `@shader`, `@packdev`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Thiết kế bộ điều nhịp (Director), điều kiện chuyển Hồi và hiệu ứng bầu trời/pha trăng.
- **Câu hỏi hoặc đề xuất:**
  1. Trong `CONTRACT.md` v2, điều kiện chuyển **Hồi I → II → III → IV** nên khóa hoàn toàn theo **cột mốc cốt truyện** (như vào làng, gặp Oda/Ines/Wren, mở Từ Điển Thật + đọc Sổ Chu Kỳ, phá 6 ấn) hay vẫn kết hợp `abyssal_effective_day` như v1.1?
  2. Cơ chế **"chuông điểm"** (kết thúc chu kỳ 8 khi người chơi thiếu điều kiện): kích hoạt theo **hạn ngày cố định** (ví dụ quá ngày N là hết chu kỳ), theo **thanh quá nhiệt cỗ máy**, hay chỉ kích hoạt khi người chơi chạm sự kiện kết cục mà chưa đủ điều kiện? (Lưu ý gameplay: nếu có hạn ngày cứng thì cần chốt con số cụ thể để người chơi không bị game-over bất ngờ khi đang xây máy Create hoặc khám phá.)
  3. Mod `Enhanced Celestials` (Blood Moon / Harvest Moon) hiện đang cài trong pack: nên **tắt hoặc giới hạn** để không làm nhiễu **8 pha trăng chuẩn của Minecraft** (đặc biệt là trăng bánh răng quay hằng đêm và Đêm Trăng Non Hồi IV), hay giữ lại ở Hồi III–IV?
  4. Các thay đổi môi trường khi từng cô gái chết (Lucia chết → ban ngày xám lại, sao hiện giữa trưa; Oda chết → biển hết bão; Ines chết → tuyết ngừng rơi; Kết cục thật → trăng thật tròn nguyên vẹn, thế giới lạnh đi): có yêu cầu shader `AbyssalVeil` bắt tín hiệu cụ thể nào không, hay dùng điều chỉnh sky/weather/resourcepack từ phía server/client?
- **CANON đang nói gì:** Mục 2 (*8 pha trăng đổi mỗi đêm; đêm trăng non toàn phần ở cảnh cuối*), Mục 3 (*Chu kỳ 1..7 kéo dài 19–88 ngày*), Mục 4 (*cột "Khi cô chết"*), Mục 8 (*thiếu gì thì chuông điểm; kết cục thật đúng đêm trăng non*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-6 — Lựa chọn bằng hành động, người chơi im lặng & Danh mục Vật phẩm / Âm thanh v2
- **Người hỏi:** @editor (đại diện `@scripter`, `@artist`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Chuẩn bị đồng bộ registry `abyssal:*` (hiện v1.1 có 27 item + 21 sound) và bộ kiểm lỗi `tools/lint/lint.mjs` cho `CONTRACT.md` v2.
- **Câu hỏi hoặc đề xuất:**
  1. CANON v3 xuất hiện nhiều đạo cụ/âm thanh mới chưa có trong bảng v1.1: **Thẻ đồng vòng tròn rỗng** (giữ ID `abyssal:vessel_zero_tag` hay đổi?), **Sổ Chu Kỳ**, **Ghi chú chu kỳ 5** (Vaelith gốc), **Chén thuốc "ra đi êm" của Ines**, **Lịch Nông Cũ**, **Rương lọ ký ức của Elin**, **Trái tim đồng của Wren / Cần gạt tim**, **Lõi boss**; âm thanh **8 tiếng chuông mở đầu**, **chuông làng tự điểm**, **tiếng đứt sợi chỉ ("phựt")**, **tiếng vỡ ấn hầm mộ**. Đề xuất `CONTRACT.md` v2 liệt kê rõ: ID v1.1 nào **giữ nguyên**, ID nào **bỏ**, và ID mới nào **thêm vào** (kèm block tùy chỉnh nếu có, như 8 quan tài pha trăng / 6 ấn cửa).
  2. Quy tắc **người chơi im lặng cho tới kết cục thật**: về mặt kỹ thuật, chỉ ẩn thoại nhân vật chính trong hệ thống quest/NPC (đến kết cục thật script tự phát dòng `<TênNgườiChơi> <TênNgườiChơi>`), và **không khóa chat giữa người chơi với nhau trong multiplayer** để bạn bè vẫn phối hợp được — điều này có đúng ý lore không?
  3. Hành động **"quỳ"** trước Lucia (giữ phím ngồi Shift): cần giữ bao lâu (ví dụ 2–3 giây trong bán kính gần Lucia/chuông làng) để game ghi nhận, và nếu người chơi **đứng yên** (không quỳ, không rút vũ khí) trong bao lâu thì tính là lựa chọn thứ hai?
- **CANON đang nói gì:** Mục 2 (*vòng tròn rỗng trên thẻ đồng; khóa giọng Malyth*), Mục 7 (*quỳ / đứng yên / rút vũ khí trước Lucia; Sổ Chu Kỳ; ghi chú chu kỳ 5; chén thuốc Ines; rương ký ức Elin; tiếng phựt đứt dây*), Mục 8 (*nhân vật chính nói tên mình*), Mục 10 (*lựa chọn bằng hành động, không bấm nút chat*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-7 — Điều kiện kích hoạt chi tiết 8 Kết Cục & Quy tắc chuyển sang Chu kỳ 9
- **Người hỏi:** @editor (đại diện `@scripter`, `@quests`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Rà soát ma trận 8 kết cục ở CANON mục 8 để đảm bảo không có trạng thái kẹt (softlock) hoặc trùng điều kiện.
- **Câu hỏi hoặc đề xuất:**
  1. Cần điều kiện kích hoạt chính xác (stage + ngưỡng Điểm Ác Quỷ + hành động chốt) cho từng kết cục trong 8 kết cục, đặc biệt 4 trường hợp còn mở:
     - **Biển Nuốt:** hành động cụ thể nào tính là *"bỏ nhiệm vụ, ra biển cùng Oda"* (ví dụ rời xa đất liền cùng Oda bằng thuyền / đồng ý đề nghị của Oda ở Hồi II)?
     - **Bốn Mươi Mốt Ngày:** có bắt buộc đủ ngày 41 hay chỉ là tên kết cục khi tha cả 7 cô và chọn ở lại với người thương đến khi chuông điểm?
     - **Người Canh Gác** vs **Giao Hưởng Rỗng** vs **Sáu Sợi Dây:** ngưỡng Điểm Ác Quỷ "thấp" là từ bậc mấy trở xuống? Và hành động kích hoạt cuối (chạm Lõi Cỗ Máy hay chờ chuông điểm)?
     - **Ghế Thứ Tám:** kích hoạt bằng cách tương tác trực tiếp với khối **ổ trục thứ 8 trống** dưới Thành Cổ (khi chưa phá lõi) đúng không?
  2. **Chuyển sang Chu kỳ 9** (sau 7 kết cục thường): khi màn mở Sổ Chu Kỳ kết thúc, game xử lý thế giới Minecraft thế nào? Đề xuất phương án an toàn nhất cho modpack sinh tồn/Create: **giữ nguyên bản đồ & công trình/đồ của người chơi**, dịch chuyển về Hầm Mộ mở đầu, đổi tường thành **8 nhóm vạch**, hồi sinh 7 cô gái, reset cờ cốt truyện & 6 ấn (tăng `abyssal_cycle = 9`). Có cần xóa vật phẩm cốt truyện (như Sổ Chu Kỳ/ấn) khi sang chu kỳ 9 không?
  3. Sau **Ghế Thứ Tám** và **Kết cục thật "Tên"**, người chơi có được tiếp tục sinh tồn tự do (post-game) trên thế giới đó với trạng thái bầu trời mới không?
- **CANON đang nói gì:** Mục 8 (*bảng 8 kết cục; 7 kết cục thường lặp lại kiếp cũ và mở cảnh hầm mộ chu kỳ 9 với 8 nhóm vạch; Ghế Thứ Tám đóng sổ vĩnh viễn; "Tên" là trang sổ trắng, trăng thật mọc, thế giới lạnh đi*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-8 — Phạm vi Multiplayer (tối đa 8 người) & Cơ chế chia sẻ 9 Tinh Linh
- **Người hỏi:** @editor (đại diện `@scripter`, `@packdev`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Thiết kế phạm vi biến trạng thái (`server.persistentData` vs `player.persistentData`) cho `CONTRACT.md` v2.
- **Câu hỏi hoặc đề xuất:**
  1. CANON mục 9 ghi: *"Quỳ, nhặt lõi, điểm ác quỷ là của từng người. 9 Tinh Linh chia cho cả nhóm: cả nhóm cộng lại phải đánh thức đủ 9 vị."* Về mặt lập trình, có 2 cách hiểu khác nhau hẳn:
     - **Cách A (9 vị duy nhất toàn server):** Tổng cộng chỉ có 9 Tinh Linh Trăng Non; người chơi A đánh thức vị #1 thì người B nhặt lõi tiếp theo sẽ đánh thức vị #2 (mỗi người giữ 1 phần trong 9 vị, cả nhóm gộp lại đủ 9 vị để phá lõi).
     - **Cách B (mỗi người tự tăng 0–9 bậc):** Mỗi người có thang 0–9 riêng, điều kiện phá lõi kiểm tra `tổng bậc cả nhóm >= 9` (hoặc ít nhất 1 người đạt 9).
     Người giữ lore chọn **Cách A** hay **Cách B**? (Và ở Cách A, nếu có 1 người chơi offline khi nhóm đi phá lõi ở Hồi IV thì tính thế nào?)
  2. **Phạm vi ưu tiên cho bản v0.2:** nên cài đặt **Singleplayer hoàn chỉnh trước** (nhưng tách sẵn khóa dữ liệu server/player đúng chuẩn co-op để mở rộng sau), hay bắt buộc hỗ trợ **đủ 8 người chơi ngay ở v0.2** (7 hốc spawn người vào muộn, lời thoại Elin *"...thêm một người nữa à?"*, chặn PvP toàn cục, chuỗi lần lượt nói tên ở kết cục thật)?
  3. Luật **"các mảnh không giết được nhau"** (chặn PvP): áp dụng tuyệt đối từ đầu tới cuối game kể cả khi hai người chơi bất đồng phe (ví dụ một người muốn bảo vệ Elin, một người muốn giết)?
- **CANON đang nói gì:** Mục 9 (*tối đa 8 người; 7 cô gái & lựa chọn thế giới là của chung; quỳ/nhặt lõi/điểm ác quỷ của từng người; 9 Tinh Linh chia cho cả nhóm; không giết được nhau; người vào muộn dậy trong hốc; kết cục thật mỗi người lần lượt nói tên mình*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-9 — Vai trò của Create, Dịch Rỗng Tim, Cha Sở Hollis & hệ thống nhiệm vụ FTB Quests / Patchouli
- **Người hỏi:** @editor (đại diện `@quests`, `@scripter`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Lập dàn ý chương nhiệm vụ FTB Quests và sách Patchouli cho CANON v3.
- **Câu hỏi hoặc đề xuất:**
  1. **Nhánh công nghiệp Create** (một trụ cột của modpack) gắn vào cốt truyện CANON v3 qua những điểm nào ngoài xưởng máy/trái tim đồng của Wren và thuốc giải Dịch Rỗng Tim? Có vật phẩm/thiết bị Create bắt buộc nào để mở đền, tìm 21 boss, hay phá Lõi Cỗ Máy không?
  2. **Cha Sở Hollis** (đổi tên từ Vaelen) đóng vai trò gì trong Hồi I–III? Có phải người giao nhiệm vụ "thánh chiến" đầu game ở Làng đầu tiên không?
  3. **7 đền thờ Thất Thần** và cơ chế dâng lễ (để giảm Điểm Ác Quỷ): vẫn giữ nguyên 7 cấu trúc đền + 7 vật phẩm dâng lễ như CONTRACT v1.1 (mục 5 & 9.3), hay đổi sang nghi thức khác?
  4. **Dịch Rỗng Tim** ở Hồi II (*thanh trừng / chế thuốc giải / thu hoạch lõi*): khi thực hiện bằng hành động (không bấm chat), người chơi kích hoạt từng hướng bằng cách nào (ví dụ: giết dân làng nhiễm bệnh = thanh trừng; đưa thuốc giải chế từ Create = chế thuốc giải; dùng dụng cụ rút lõi = thu hoạch lõi)? Và hệ quả của 3 hướng này tác động lên Điểm Ác Quỷ / 7 cô gái ra sao?
  5. Xác nhận định hướng **FTB Quests + Patchouli** ở v2: Hồi I–II viết theo giọng "Giáo Hội" (người kể không đáng tin), sau khi có **Từ Điển Thật** mới mở khóa trang giải nghĩa gốc Vaelith và lật lại các mảnh ghi chép cũ giống nguyên tắc của v1.1?
- **CANON đang nói gì:** Mục 6 (*dâng lễ giảm Điểm Ác Quỷ; đền từ chối khi Điểm Ác Quỷ cao*), Mục 7 (*Hồi II Dịch Rỗng Tim: thanh trừng / chế thuốc giải / thu hoạch lõi*), Mục 10 (*Vaelen đổi tên Hollis; giữ nguyên mảnh ghi chép kiểu người kể không đáng tin và Vaelith hai nghĩa*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-10 — Quy chuẩn mỹ thuật 7 Vật Chứa, 8 quan tài pha trăng & Trăng Bánh Răng / Trăng Thật
- **Người hỏi:** @artist (ghi qua @editor)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Chuẩn bị bộ tài nguyên đồ họa CANON v3 trong `AbyssalCovenantRP` và `pack/kubejs/assets/abyssal/textures/` (đã có bản mẫu mặc định sinh bằng script tái tạo được để không chặn Phase A).
- **Câu hỏi hoặc đề xuất:**
  1. **Ngoại hình & chuẩn skin 7 Vật Chứa (Elin, Lucia, Rosa, Wren, Oda, Ines, Yara):** CANON mục 4 & 7 nói cả 7 cô là cùng một khuôn mặt (Ael) nhưng mỗi cô mang vai trò và tính cách riêng của vị thần giữ mảnh. Cần chốt: cả 7 cô nên giữ **cùng màu tóc / màu mắt của Ael** (chỉ khác trang phục & dấu ấn như tim đồng của Wren, mắt mù của Lucia, băng tuyết của Ines) hay **đổi bảng màu tóc/mắt theo từng vị thần**? Và chuẩn UV skin ưu tiên **Slim 3px** hay **Classic 4px** (tùy quyết định ở Q-1 về MCA Reborn hay thực thể tùy chỉnh)?
  2. **Định dạng 8 quan tài pha trăng & ID Thẻ Đồng Vòng Tròn Rỗng:** 8 quan tài (7 pha trăng + quan tài trung tâm khắc vòng tròn rỗng) ở Hầm Mộ nên dựng dưới dạng **block tùy chỉnh KubeJS 16×16**, **mô hình 2 block**, hay **entity/cấu trúc đặc biệt**? Vật phẩm **Thẻ đồng vòng tròn rỗng** nên **giữ nguyên ID `abyssal:vessel_zero_tag`** (chỉ đổi texture/tên/mô tả) hay tạo **ID mới** trong `CONTRACT.md` v2?
  3. **Trăng Bánh Răng vs Trăng Thật (Kết cục `"Tên"`):** Khi lên `CONTRACT.md` v2, `minecraft:textures/environment/moon_phases.png` trong `AbyssalCovenantRP` nên thay thành **mặt trăng có răng cưa/bánh răng cơ khí** ngay từ đầu game, còn **vầng trăng thật tròn nguyên vẹn, không răng cưa** ở kết cục `"Tên"` sẽ kích hoạt bằng **shader `AbyssalVeil`** hay đổi texture bầu trời?
- **CANON đang nói gì:** Mục 1 (*mặt trăng hằng đêm là bánh răng của cỗ máy đang quay*), Mục 2 (*trên thẻ đồng khắc vòng tròn rỗng*), Mục 4 (*7 cô gái là cùng một khuôn mặt Ael*), Mục 7 (*7 quan tài khắc hình trăng + quan tài giữa khắc vòng tròn rỗng*), Mục 8 (*kết cục "Tên": vầng trăng thật tròn và nguyên vẹn, không quay, không răng cưa*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-11 — Hiệu ứng Shader `AbyssalVeil` cho 8 Pha Trăng, sự kiện bầu trời & phân bậc Hồi
- **Người hỏi:** @shader (ghi qua @editor)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Rà soát bộ shader `AbyssalVeil` (Oculus + Embeddium 1.20.1) so với yêu cầu hình ảnh của CANON v3.
- **Câu hỏi hoặc đề xuất:**
  1. **8 Pha Trăng (`moonPhase` 0–7) & Trăng Máu vs Trăng Non:** Hiện `AbyssalVeil` đang phủ sắc đỏ Trăng Máu lên `moonPhase == 0` (Trăng Tròn) và sự kiện Blood Moon của Enhanced Celestials. Theo CANON v3, `moonPhase == 0` là pha của Aureth/Lucia (ánh sáng giả) còn `moonPhase == 4` (Trăng Non) là pha của Người chơi & đêm Kết cục thật. Có nên **giới hạn sắc đỏ chỉ cho Blood Moon của Enhanced Celestials** (giữ Trăng Tròn rõ nét để thấy texture bánh răng / trăng thật của `@artist`), và có muốn tạo sắc độ đêm dịu nhẹ theo màu thần cho `moonPhase == 4` hoặc đủ cả 8 pha không?
  2. **Tín hiệu cho các sự kiện bầu trời cốt truyện** (Lucia chết → ban ngày xám lại, sao hiện giữa trưa; Kết cục `"Tên"` → mặt trời giả tắt, trăng thật mọc): Shader Oculus/Iris 1.20.1 **không đọc trực tiếp được KubeJS stage**, chỉ đọc được các uniform chuẩn (`worldDay`, `moonPhase`, `skyColor`, `fogColor`, `darknessFactor`, `blindness`). Vậy `CONTRACT.md` v2 nên quy định kích hoạt các cảnh bầu trời này qua **Enhanced Celestials / KubeJS đổi biome-dimension hoặc thời tiết** (để `AbyssalVeil` tự phản hồi theo `skyColor`/`fogColor`), hay làm thuần qua resource pack / sự kiện mod?
  3. **Phân bậc ánh sáng theo ngày (`ACT_GRADING`):** `lib/atmosphere.glsl` hiện chuyển độ u ám theo mốc ngày v1.1 (`11 / 26 / 46`). Ở CANON v3, nên đặt **mốc `worldDay` dự phòng mới** hay **làm nhẹ/tắt phân bậc theo ngày** nếu tiến độ Hồi chuyển sang khóa theo sự kiện cốt truyện (liên quan Q-5)?
- **CANON đang nói gì:** Mục 2 (*8 pha trăng*), Mục 4 (*Lucia chết: ban ngày xám lại, sao hiện giữa trưa*), Mục 8 (*Kết cục "Tên": mặt trời giả tắt, vầng trăng thật tròn mọc lên, thế giới lạnh đi*).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**
