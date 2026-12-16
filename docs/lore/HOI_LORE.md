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
- **Trạng thái:** ĐÃ TRẢ LỜI (có bổ sung CANON mục 11)

**Trả lời (người giữ lore):**

**1. Dựng 7 cô bằng gì.** Không dùng dân làng MCA. *Lý do lore:* 7 cô là mảnh trăng, có luật riêng (chỉ tay ngươi giết thật được; chết vì thứ khác thì đầu thai lại). Dân làng MCA là ngẫu nhiên và có hệ cưới hỏi riêng, sẽ phá các luật đó. *Khuyến nghị kỹ thuật* (@packdev / @scripter chốt): Easy NPC (skin riêng, thoại, đi theo người chơi) + KubeJS giữ trạng thái. Không dùng CustomNPCs vì cấu hình lưu trong world, khó quản bằng git.
- Giữ MCA cho dân làng thường, nhưng **tắt cưới hỏi với người chơi** (`allowPlayerMarriage: false`). *Lý do:* trong truyện, người ngươi yêu luôn là một mảnh Ael; cưới dân làng thường không có chỗ đứng.
- Đồng ý tắt `launchIntoDestiny`. Màn mở đầu là Hầm Mộ.

**2. Gặp 7 cô ở đâu.** Thần dựng sân khấu quanh nơi ngươi tỉnh dậy, không thần nào để mồi của mình ở xa:
- **Elin:** trong Hầm Mộ ngay phút đầu. Đi cùng người chơi suốt Hồi I–II.
- **Lucia, Rosa, Wren:** sống ở làng đầu tiên từ đầu.
- **Yara:** xuất hiện ở rìa làng đầu tiên, chỉ vào ban đêm, ngay từ Hồi I. Sáng ra biến mất.
- **Oda:** Hồi II, ở một bến tàu dựng tại bờ biển gần làng đầu tiên nhất.
- **Ines:** Hồi II, ở một căn nhà gỗ tại vùng tuyết gần làng đầu tiên nhất.
- Bán kính tìm biển và tuyết, cùng phương án dựng khi không có, do kỹ thuật tự quyết.

**Chết không phải bởi tay ngươi** (luật mới, đã ghi vào CANON mục 11): mảnh trăng không bị Trăng Non nuốt thì quay về đền của thần mình và **đầu thai lại lúc bình minh hôm sau**, ngay trong chu kỳ 8, tại chỗ ở của cô. Cô **không nhớ mình đã chết**. Vì vậy không bao giờ có chuyện kẹt kết cục.
**Trước khi đọc Sổ Chu Kỳ, tay ngươi cũng chỉ là tay thường.** Trăng Non trong ngươi chưa thức, vì ngươi chưa biết nàng là ai. Giết một cô lúc đó, dù cố ý hay nhỡ tay, cô cũng quay lại lúc bình minh. Chỉ sau khi đọc Sổ Chu Kỳ, cái chết dưới tay ngươi mới là thật. Nhờ vậy người chơi không thể lỡ tay giết Rosa ở phút thứ 10.

**3. Sáu cảnh chết.** Tất cả chỉ có hiệu lực sau khi đọc Sổ Chu Kỳ.
- **Wren:** tại xưởng của cô. Sau câu thoại, một khối **Cần Gạt Tim** hiện ra cạnh cô. Người chơi kéo cần (chuột phải). Không đánh nhau. Nếu không kéo, cô chờ.
- **Oda:** trên boong tàu của cô. Cô thành NPC thù địch có thanh máu boss. Trận đấu bắt đầu khi người chơi đánh cô trước. Người chơi chết thì hồi sinh; cô quay về boong chờ, máu đầy lại.
- **Lucia:** từ bậc ác quỷ 5 (xem Q-4) cô thành thợ săn. Ban đêm cô tìm tới người chơi, có thanh máu boss, đánh thật. Nếu bị giết trước khi người chơi đọc Sổ, cô đầu thai lúc bình minh và tiếp tục săn.
- **Ines:** sau thoại, cô đưa người chơi **Kim Băng**, chính dụng cụ cô dùng để cho người khác ra đi. Người chơi dùng Kim Băng lên cô (chuột phải). Nếu đánh bằng vũ khí, cô chỉ lùi lại: *"Không phải thế."* *Lý do:* cô xin được ra đi đúng như cách cô cho người khác ra đi.
- **Rosa:** **không có cơ chế riêng, không lời nhắc, không nút bấm.** Người chơi đánh cô khi cô đang làm bánh. Cô không chống trả, không chạy. Máu như người thường. Game không báo trước điều gì. *Lý do:* Rosa không biết gì, nên cái chết của cô không có nghi lễ nào.
- **Yara:** ba câu đố, trả lời bằng hành động:
  1. *"Ta có tám khuôn mặt, đêm nào cũng đổi một cái. Đêm nào ta không có mặt?"* → quay lại gặp Yara vào một **đêm trăng non**.
  2. *"Thứ gì ngươi mang theo từ lúc mở mắt mà chưa bao giờ là của ngươi?"* → đưa cô **Thẻ đồng vòng tròn rỗng**. Cô xem rồi trả lại.
  3. *"Cái gì phải tối hết thì mới được sáng?"* → không có vật nào. Cô nói: *"Trả lời bằng tay ngươi."* Người chơi đánh cô.
  Mỗi câu đúng đổi được một sự thật về Elin (thoại sẽ có trong CONTRACT v2). Người chơi có thể bỏ qua câu đố và ra tay luôn, nhưng mất các sự thật đó.
- **Elin:** Hồi IV, trong Hầm Mộ, đúng đêm trăng non. Cô không chống cự.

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
- **Trạng thái:** ĐÃ TRẢ LỜI (có bổ sung CANON mục 11)

**Trả lời (người giữ lore):**

**1. Đồng ý** dùng cấu trúc NBT, để KubeJS đặt khi tạo thế giới. Yêu cầu lore:
- **Hầm Mộ nằm ngay phía trên lõi cỗ máy** nếu làm được: tám quan tài là bản sao của tám ổ trục ngay bên dưới. Cách đề xuất: lúc tạo thế giới, tìm Thành Cổ gần điểm spawn nhất, đặt Hầm Mộ trên mặt đất phía trên nó, rồi chọn hoặc đặt làng đầu tiên cách Hầm Mộ khoảng 150–300 khối, đủ để đi bộ một quãng cùng Elin trước hoàng hôn. Không làm được thì dùng phương án dự phòng ở ý 3.
- **Hầm Mộ:** 1 quan tài giữa (vòng tròn rỗng); 7 quan tài pha trăng xếp vòng đúng thứ tự pha (0→7, bỏ 4); **7 hốc ngủ** dưới chân quan tài giữa, mỗi hốc là một thân người **mang skin của chính người chơi** (Easy NPC có skin theo tên người chơi); tường khắc 7 nhóm vạch.
- **Làng đầu tiên:** chuông đồng; đền của Aureth, Sereth, Veyra (thần của ba cô sống ở làng); nhà Rosa có bếp; xưởng Wren; nhà thờ của Cha Sở Hollis; và **giếng làng**. Đào xuống khoảng 7 khối gặp giếng của làng cũ, cứ thế chồng lên nhau **7 lớp**, một lớp cho mỗi chu kỳ trước. Đáy cùng là xương mặc áo giống hệt nhau. (Mảnh ghi chép cũ ghi "ba giếng" vì người viết chỉ đào được tới đó.)

**2. Sáu ấn: chặn ngay tại Hầm Mộ, không dùng cổng dịch chuyển.** *Lý do:* Elin trốn về đúng chỗ ngươi tỉnh dậy, và việc quay lại điểm bắt đầu là ý nghĩa của cảnh cuối. Cửa là phiến đá khắc 6 ấn (ký hiệu của 6 thần còn lại), không phá được. Mỗi cô chết thì ấn của thần cô nứt và tắt sáng, nên người chơi thấy được tiến độ. Đủ 6 ấn thì cửa sụp. Cửa đóng lại đúng lúc Elin trốn xuống, tức ngay sau khi người chơi đọc Sổ Chu Kỳ.

**3. Chỉ một Thành Cổ có lõi sống:** Thành Cổ ngay dưới Hầm Mộ (theo ý 1). Dự phòng: Thành Cổ gần Hầm Mộ nhất, đánh dấu lúc tạo thế giới. Các Thành Cổ khác là **trạm phụ** của cỗ máy: cùng khung đá nhưng nguội, không có ổ trục. *Lý do lore:* cỗ máy có nhiều trạm phụ để tản nhiệt, sculk lan ra từ đó, nhưng lõi chỉ có một.
- **Dẫn đường:** đầu Hồi III, Wren đưa bản vẽ **La Bàn Đồng**. Đồng thau đúc từ cùng lò với các trục quay nên kim luôn chỉ về lõi. Người chơi tự chế bằng Create.
- **Sổ Chu Kỳ** đặt trên bàn đá trước khung. **Ghi chú chu kỳ 5** giấu trong ổ trục thứ 8 (khối tương tác được).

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
- **Trạng thái:** ĐÃ TRẢ LỜI

**Trả lời (người giữ lore):**

**1. Xác nhận.** CONTRACT v2 sẽ dùng đúng bảng 21 boss ở CANON mục 5, kèm `entityId`. Hồi đề xuất (chỉ khóa cứng Stolas, Paimon, Orobas):
- **Hồi I:** Buer (`mowziesmobs:ferrous_wroughtnaut`), Gremory (`born_in_chaos_v1:lord_pumpkinhead`), Phenex (`mowziesmobs:umvuthi`), Dantalion (`minecraft:elder_guardian`)
- **Hồi II:** Vassago (`mowziesmobs:frostmaw`), Vepar (`aquamirae:captain_cornelia`), Amon (`cataclysm:maledictus`), Asmoday (`cataclysm:ancient_remnant`), Forneus (`cataclysm:the_leviathan`), Sitri (`cataclysm:scylla`), Focalor (`alexscaves:hullbreaker`), Bifrons (`alexscaves:forsaken`), và **Stolas** (`irons_spellbooks:dead_king`) là cửa vào Hồi III, vì giữ Từ Điển Thật
- **Hồi III:** Bael (`cataclysm:ignis`), Belial (`cataclysm:netherite_monstrosity`), Malphas (`cataclysm:the_harbinger`), Andras (`deeperdarker:stalker`), Furcas (`minecraft:warden`), Astaroth (`minecraft:wither`)
- **Hồi IV:** Paimon (`cataclysm:ender_guardian`), Orobas (`minecraft:ender_dragon`)

**Bosses of Mass Destruction: gỡ.** *Lý do lore:* mọi boss trong thế giới này là một trong 21 lồng. Boss thứ 22 không có chỗ trong truyện.

**2. Paimon nhường đường khi đủ cả ba điều kiện:** đã đọc Sổ Chu Kỳ; bậc ác quỷ ≥ 7; người chơi không đánh trước. Đánh trước thì Paimon đánh như boss thường, vẫn rơi lõi. *Lý do:* Paimon gác cổng cho Kaelen, chờ một người tới để giải thoát. Người đó phải biết sự thật (đã đọc Sổ) và mang đủ Tinh Linh để Paimon nhận ra là người nhà (bậc 7).
**Orobas** không đánh nếu người chơi tới "đúng lúc", tức đã giết 6 cô và chỉ còn Elin. Khi đó Orobas trao vật phẩm **Ký Ức Bầu Trời**. Nếu người chơi đã giết Orobas trước đó:
- **đã nhặt lõi Orobas:** ký ức đã nằm trong người, nhận Ký Ức Bầu Trời ngay lúc nhặt.
- **để lõi bay về đền:** Aureth nhốt Orobas vào thân mới (rồng hồi sinh theo cách vanilla, bằng tinh thể End). Quay lại đúng lúc để nhận ký ức. Đây chính là luật "giết boss = thay pin".

**3. Lõi boss:** lơ lửng **20 giây** tại chỗ boss chết, rồi bay chậm về đền gần nhất của thần sở hữu, để lại vệt sáng. Người chơi vẫn đuổi theo chạm lấy được trước khi lõi tới đền.
- **Nhặt** = chạm vào lõi.
- **Trả** = không chạm; hoặc quỳ (giữ Shift 2 giây) cạnh lõi để thả ngay.
- Khi chơi nhiều người, ai chạm trước người đó nhận. Điểm số ở Q-4.
- *Lý do chọn 20 giây:* đủ để người chơi hiểu đây là một lựa chọn, đủ ngắn để không thành chờ đợi. Lõi bay về đền để người chơi **thấy tận mắt** cảnh "thay pin".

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
- **Trạng thái:** ĐÃ TRẢ LỜI (có bổ sung CANON mục 11)

**Trả lời (người giữ lore):**

**1. 9 Tinh Linh của đêm Trăng Non.** Đêm 1, 5, 9 là **đêm trụ** nên các bậc đó mạnh hơn, đúng luật "3 đêm trụ" của CANON.

| Bậc | Tên | Câu khi thức | Năng lực |
|---|---|---|---|
| 1 *(trụ đầu)* | **Uun**, Người Mở Mắt | *"Lâu rồi mới có người nhìn lại phía này."* | Nhìn được trong tối (Night Vision khi đứng chỗ ánh sáng ≤ 4). Tiếng thì thầm bắt đầu hiện nghĩa từng chữ. |
| 2 | **Sael**, Kẻ Nghe | *"Chúng ta vẫn gọi ngươi đấy. Giờ thì ngươi nghe rồi."* | Tiếng thì thầm hiện nửa câu nghĩa thật. |
| 3 | **Tiir**, Bước Câm | *"Đi nhẹ thôi. Sculk là người nhà ta."* | Miễn hiệu ứng Darkness (Warden, sculk shrieker). |
| 4 | **Wyth**, Kẻ Đếm | *"Chúng nó đếm nhịp tim ngươi. Giờ ngươi đếm lại chúng nó."* | Ban đêm thấy quái qua tường (Glowing trong 16 khối). |
| 5 *(trụ đỉnh)* | **Oru**, Đỉnh Đêm | *"Giờ họ sẽ gọi ngươi là quỷ. Họ nói đúng."* | Ban đêm mạnh hơn (Strength I). |
| 6 | **Lhen**, Kẻ Nói Thay | *"Để ta dịch cho. Chúng nó không gào đâu, chúng nó đang van."* | Boss nói chuyện trước khi đánh. Tiếng thì thầm hiện đủ nghĩa. |
| 7 | **Vosk**, Người Nhà | *"Bảy mươi hai cái tên. Giờ có thêm tên ngươi."* | Quái khí chất nhút nhát không tấn công. Paimon nhận ra ngươi. |
| 8 | **Imre**, Sợi Chỉ | *"Ngươi muốn thấy chúng không? Bảy sợi. Lúc nào cũng có."* | Luôn thấy bảy sợi chỉ, không cần kinh hoàng cao, và biết hướng từng cô. |
| 9 *(trụ cuối)* | **Zhaal**, Kẻ Đóng Tháng | *"Chín đêm đủ rồi. Đi tắt cái mặt trăng giả ấy đi."* | Đủ sức phá lõi. Sau khi cắt hết dây, giữ ngươi khỏi chết thật (hồi sinh). |

**2. Thang điểm 0–90, bậc = điểm chia 10, làm tròn xuống.**
- **Tăng:** nhặt lõi boss **+8**; giết một Vật Chứa (sau khi đọc Sổ) **+5**; đứng yên trước Lucia **+3**; rút vũ khí trước Lucia **+6**; mở Từ Điển Thật **+5**; thu hoạch lõi ở dịch Rỗng Tim **+10**.
- **Giảm:** quỳ trước Lucia **−3**; dâng lễ **−3** (mỗi đền một lần mỗi ngày Minecraft); để lõi bay về đền **−2**; thanh trừng dịch Rỗng Tim **−5**.
- **Điểm giảm thì bậc cũng giảm:** Tinh Linh thức sau cùng ngủ lại trước. *Lý do:* phụng sự Thất Thần là ru chúng ngủ lại.

**3. Mốc phản ứng của thế giới:**
- **Bậc 2:** dân làng khóa cửa khi ngươi đi qua vào ban đêm.
- **Bậc 4:** đền từ chối lễ vật.
- **Bậc 5:** Lucia bắt đầu săn ngươi.
- **Bậc 6:** boss nói chuyện trước khi đánh.
- **Bậc 7:** làng trục xuất ngươi (Hollis cầm đầu; dân làng đóng cửa, không giao dịch; Rosa vẫn để đèn chờ). Paimon nhường đường.
- **Bậc 9:** phá được lõi.

**4. Chỉ số phụ.**
- **Giữ `dread` (kinh hoàng):** dùng cho Sanity, sự kiện kinh dị, và bảy sợi chỉ (hiện khi dread ≥ 60 từ lúc đọc Sổ; từ bậc 8 thì luôn hiện).
- **Bỏ `favor` của 7 thần.** *Lý do:* thần không có "thiện cảm" riêng với ngươi; họ chỉ có một mục tiêu là dắt ngươi tới ghế thứ tám. Việc đền nhận hay từ chối dựa vào bậc ác quỷ.
- **Thêm `bond_<cô>` (thân thiết, 0–100)** với từng cô, để xác định **người thương**, tức cô có thân thiết cao nhất. Dùng cho kết cục Bốn Mươi Mốt Ngày, lời đòi nợ của Sereth ở Hồi IV, và lời mời của Oda. Cách tăng (đi cùng, tặng quà, giúp việc) sẽ có trong CONTRACT v2.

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
- **Trạng thái:** ĐÃ TRẢ LỜI (có bổ sung CANON mục 11)

**Trả lời (người giữ lore):**

**1. Chuyển Hồi theo cột mốc truyện. Bỏ `abyssal_effective_day`.**
- **Hồi I → II:** hạ 3 boss bất kỳ. Hollis giao "thánh chiến" thứ ba và gửi ngươi ra ngoài làng. Oda và Ines xuất hiện.
- **Hồi II → III:** có Từ Điển Thật (từ Stolas).
- **Đọc Sổ Chu Kỳ** (giữa Hồi III): Trăng Non thức dậy. Cái chết dưới tay ngươi thành thật, và cỗ máy bắt đầu nóng lên.
- **Hồi III → IV:** Nhiệt Cỗ Máy ≥ 70%, hoặc vỡ đủ 6 ấn.

**2. Chuông điểm theo Nhiệt Cỗ Máy (0–100%), không có hạn ngày cứng.** *Lý do lore:* trước khi đọc Sổ, ngươi đang "bảo trì" (giết boss, trả lõi) nên cỗ máy ổn định. Người chơi xây Create hay khám phá thoải mái, không bao giờ bị game-over bất ngờ.
- **Sau khi đọc Sổ:** +3% mỗi ngày Minecraft (khoảng 33 ngày tới 100%, tức 4 lần trăng non).
- Nhặt lõi boss **+5%**; để lõi về đền **−5%**; giết một Vật Chứa **+5%**. Mỗi trục mất đi làm cỗ máy lệch thêm.
- **Báo trước bằng chuông làng lúc bình minh:** 1 tiếng khi ≥ 50%, 2 tiếng khi ≥ 75%, 3 tiếng khi ≥ 90%.
- **100%:** chuông điểm **8 tiếng**, chu kỳ kết thúc, xét kết cục (Q-7).

**3. Enhanced Celestials.** Lore không có Trăng Máu hay Trăng Gặt. Nếu điều khiển được thì chỉ cho trăng đỏ khi Nhiệt ≥ 50% (bánh răng nóng đỏ), **không bao giờ vào đêm trăng non**, và tắt mọi sự kiện khác. Không điều khiển được thì gỡ.

**4. Thay đổi môi trường khi một cô chết.** Yêu cầu lore: **thấy được, kéo dài suốt chu kỳ, chung cho mọi người chơi.** Cách làm do @scripter / @shader quyết. Gợi ý:
- **Oda:** tắt mưa bão (`doWeatherCycle false` + trời quang).
- **Ines:** đổi biome tuyết quanh nhà cô bằng `/fillbiome`.
- **Wren:** tắt âm thanh bánh răng dưới đất.
- **Rosa:** các cặp vợ chồng MCA trong làng ly hôn.
- **Lucia và kết cục "Tên":** khó nhất. Nếu không đổi được bầu trời, chấp nhận dự phòng: ban ngày ngắn lại kèm sương xám. Báo lại cho mình nếu cần đổi CANON.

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
- **Trạng thái:** ĐÃ TRẢ LỜI

**Trả lời (người giữ lore):**

**1. Giữ ID `abyssal:vessel_zero_tag`**, chỉ đổi tên hiển thị thành "Thẻ Đồng Khắc Vòng Rỗng". Ở Hồi I–II Giáo Hội vẫn gọi là "thẻ số 0". Danh sách giữ, bỏ, thêm đầy đủ sẽ có trong CONTRACT v2. Danh sách tạm để @artist chuẩn bị trước:
- **Vật phẩm:** `cycle_ledger` (Sổ Chu Kỳ), `cycle5_note` (ghi chú chu kỳ 5), `ines_mercy_cup` (chén thuốc), `ines_frost_needle` (Kim Băng), `old_almanac` (Lịch Nông Cũ), `brass_compass` (La Bàn Đồng), `sky_memory` (Ký Ức Bầu Trời), `core_extractor` (Dụng Cụ Rút Lõi), lõi boss (dạng thực thể hoặc vật phẩm, tùy kỹ thuật).
- **Khối:** 8 quan tài, `heart_lever` (Cần Gạt Tim), `seal_door` + 6 ấn, `memory_vial_chest` (rương lọ ký ức của Elin), ổ trục thứ 8.
- **Âm thanh:** 8 tiếng chuông mở đầu, chuông làng tự điểm, chuông báo nhiệt lúc bình minh, tiếng sợi chỉ đứt ("phựt"), tiếng ấn nứt, 9 câu Tinh Linh thức.

**2. Đúng ý lore.** Im lặng là của **nhân vật**, không phải của người chơi. Chat giữa người chơi luôn mở. Chỉ có hệ thống NPC và nhiệm vụ là không bao giờ cho nhân vật chính một câu thoại. Ở kết cục thật, script phát dòng chat dưới tên người chơi.

**3. Quỳ trước Lucia.** Lucia **đếm to từ 1 tới 10**, khoảng 10 giây.
- **Quỳ:** giữ Shift liên tục 3 giây, trong vòng 6 khối quanh Lucia.
- **Rút vũ khí:** đánh Lucia, hoặc bất kỳ dân làng nào, trong lúc cô đang đếm.
- **Đứng yên:** đếm xong mà không làm gì.
*Lý do:* Lucia đếm to để cái hạn nằm trong truyện, không phải một đồng hồ ẩn.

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
- **Trạng thái:** ĐÃ TRẢ LỜI (có bổ sung CANON mục 11)

**Trả lời (người giữ lore):**

**1. Điều kiện từng kết cục:**
- **Lòng Thương Xót:** uống chén thuốc của Ines. Từ Hồi II, mỗi lần ghé cô đều mời.
- **Biển Nuốt:** từ Hồi II đến Hồi III, khi thân thiết với Oda ≥ 60, cô mời: *"Đi với tôi. Biển không có đền."* Người chơi **ngủ trên giường trong khoang tàu của cô** sau lời mời đó là bỏ đi cùng cô.
- **Ghế Thứ Tám:** sau khi đọc Sổ, ổ trục thứ 8 thành chỗ ngồi được. Ngồi vào và **ở yên 10 giây** trong lúc bánh răng quay nhanh dần; rời ra sớm thì hủy. *Lý do:* phải là tự nguyện, nên phải ngồi đủ lâu. Trước khi đọc Sổ, ổ trục bị khóa.
- **Kết cục thật "Tên":**
  - Elin chết **đúng đêm trăng non**, sau khi 6 cô kia đã chết, thì mọi sợi dây đứt.
  - Sau đó phá lõi. Cần đủ 9 Tinh Linh thức và có Ký Ức Bầu Trời. Phá trước khi chuông điểm; không cần cùng đêm.
  - Elin chết vào đêm khác thì cô đầu thai lúc bình minh. Cô vẫn nhớ hết, vì cô luôn nhớ.
- **Khi chuông điểm (Nhiệt 100%), xét theo thứ tự:**
  1. Đã giết thật ít nhất 1 Vật Chứa → **Sáu Sợi Dây**
  2. Không giết ai, đủ 9 Tinh Linh thức → **Giao Hưởng Rỗng**
  3. Không giết ai, bậc ≤ 2 → **Người Canh Gác**
  4. Các trường hợp còn lại → **Bốn Mươi Mốt Ngày**, ghi tên cô thân thiết nhất. Số 41 chỉ là tên lấy từ chu kỳ 7, không bắt buộc chơi đủ 41 ngày.

  Thứ tự này phủ mọi trường hợp, nên không có kẹt kết cục.

**2. Sang Chu kỳ 9:** đồng ý giữ bản đồ và công trình. Bổ sung lore:
- Ngươi tỉnh dậy **tay trắng** trong quan tài. Toàn bộ đồ trong túi ở chu kỳ 8 nằm trong một rương trong Hầm Mộ, khắc vòng tròn rỗng: di vật của kẻ trước.
- Vật phẩm cốt truyện (Sổ, ghi chú, Từ Điển, La Bàn, Kim Băng, Ký Ức Bầu Trời...) biến mất: Malyth đã thu hồi. Sổ Chu Kỳ quay về bàn đá, có thêm dòng của chu kỳ 8.
- Điểm ác quỷ về 0 (Tinh Linh ngủ lại); Nhiệt về 0; 6 ấn liền lại; 7 cô đầu thai và không nhớ gì, trừ Elin.
- Thần dựng chu kỳ 9 là **Aureth**, vì vòng pha trăng quay lại từ đầu. Elin vẫn nói câu mở đầu như cũ. Trên tường có **8 nhóm vạch**.

**3. Có, được chơi tiếp sau kết cục:**
- **Sau "Tên":** không còn đền, chuông hay chu kỳ; trăng thật trên trời; sinh tồn tự do. Boss vanilla vẫn triệu hồi được nhưng không còn lõi, vì Tinh Linh đã tự do.
- **Sau Ghế Thứ Tám:** thế giới ổn định vĩnh viễn, không còn chuông, đền luôn nhận lễ. Trăng bánh răng quay chậm lại. Đẹp, nhưng sai.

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
- **Trạng thái:** ĐÃ TRẢ LỜI (có bổ sung CANON mục 11)

**Trả lời (người giữ lore):**

**1. Lore chọn Cách A:** 9 Tinh Linh là của **một** linh hồn, nên cả server chỉ có đúng 9 vị.
- **Số vị đang thức** = min(9, tổng bậc của mọi người chơi).
- Vị nào thức thì "ở" trong người đã đánh thức nó, nên năng lực thuộc về người đó.
- **Người chơi offline vẫn được tính,** vì mảnh đang ngủ vẫn là một phần của linh hồn.
- **Phá lõi:** cần đủ 9 vị thức trên toàn server. Ai ra đòn phá cũng được.
- **Phản ứng của thế giới** (dân làng, đền, Lucia săn) tính theo bậc của **từng người**.

**2. Đồng ý:** làm Singleplayer hoàn chỉnh trước, nhưng tách khóa dữ liệu server/player đúng chuẩn co-op ngay từ đầu.

**3. Chặn PvP tuyệt đối, suốt cả game.** *Lý do:* trăng non không nuốt được trăng non. Khi bất đồng, người chơi giải quyết bằng cách khác: đứng chắn, giấu, đi trước. Không bằng giết nhau. Với Vật Chứa, mảnh nào ra tay cũng tính.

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
- **Trạng thái:** ĐÃ TRẢ LỜI

**Trả lời (người giữ lore):**

**1. Create gắn vào truyện** vì đó là công nghệ của Kỷ Nguyên II, thứ chính ngươi đã vẽ ra. Các điểm bắt buộc:
- **Thuốc giải Rỗng Tim** (mixing), nếu chọn hướng chế thuốc.
- **La Bàn Đồng:** Wren đưa bản vẽ, người chơi tự chế bằng mechanical crafting.
- **Lễ vật đền Veyra** (ép), như v1.1.

**Không bắt buộc Create để phá lõi.** *Lý do:* phá lõi là việc của 9 Tinh Linh, không phải của máy móc. Chu kỳ 3 (cùng Wren cho cỗ máy quá tải) đã chứng minh máy móc không phá được nó.

**2. Cha Sở Hollis:** đúng, ông là người giao "thánh chiến" ở Hồi I (3 boss đầu), là tiếng nói của Giáo Hội, và người giữ chuông làng.
- **Bí mật:** biết về "mùa thu hoạch" mỗi chu kỳ, và tự nhủ đó là "thuế để nhân loại sống thêm vài thế kỷ". Từng giao nộp con gái mình.
- Thú nhận nếu người chơi có Từ Điển Thật rồi quay lại gặp ông.
- Cầm đầu việc trục xuất người chơi ở bậc 7.

**3. Giữ 7 đền và 7 lễ vật của v1.1.** Thêm: đền **tắt hẳn** khi cô của thần đó chết. Đền từ chối lễ từ bậc 4.

**4. Dịch Rỗng Tim bằng hành động** (người nhiễm là dân làng MCA). Hướng nào làm trước thì chốt; chơi nhiều người thì ai làm trước người đó quyết.
- **Thanh trừng:** giết ít nhất 3 dân làng nhiễm bệnh. **−5 điểm**, vì đó là phụng sự thần. Lucia hài lòng; Rosa và Wren lạnh nhạt hẳn.
- **Chế thuốc:** đưa thuốc giải chế từ Create cho ít nhất 3 người nhiễm. Điểm không đổi. Thân thiết với Rosa và Wren tăng.
- **Thu hoạch:** dùng **Dụng Cụ Rút Lõi** (nhận ở đền Veyra) lên người nhiễm. **+10 điểm.** Cả làng mất hết thiện cảm với ngươi. Ines nghe chuyện và nói: *"Ngươi cũng làm giống ta. Chỉ là không nhẹ tay."*

**5. Đúng.** Hồi I–II viết bằng giọng Giáo Hội. Từ Điển Thật mở khóa nghĩa gốc và lật lại các mảnh ghi chép cũ.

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
- **Trạng thái:** ĐÃ TRẢ LỜI

**Trả lời (người giữ lore):**

**1. Cùng một khuôn mặt, và cùng màu tóc, màu mắt của Ael:** tóc bạc ánh xám (màu trăng), mắt xám nhạt. Các cô khác nhau ở **dấu của thần**:
- Lucia: mắt đục trắng hoặc khăn bịt mắt
- Wren: tóc cháy xém cắt ngắn, muội than
- Oda: tóc ướt bết muối, da rám nắng
- Ines: tóc tết đóng băng
- Yara: tóc rối
- Rosa: khăn trùm làm bánh
- Elin: mũ trùm

*Lý do:* ở Hồi IV người chơi phải nhận ra **cả bảy là một khuôn mặt**. Bản skin hiện tại (`contact_canon_v3.png`) có 7 màu tóc khác nhau (xanh ngọc, vàng, cam, trắng, tím, nâu), nên cú lật này sẽ mất tác dụng. **Cần sửa.** Dùng tay **Slim 3px**.

**2. Quan tài:** định dạng do kỹ thuật chọn (khuyến nghị khối dài 2 ô như giường). Yêu cầu lore:
- Nắp khắc hình pha trăng, đọc được khi đứng gần.
- Đúng thứ tự pha trăng.
- Có 7 hốc ngủ mang skin của người chơi (Q-2).

Giữ ID `abyssal:vessel_zero_tag`.

**3. Trăng bánh răng có ngay từ đầu, nhưng phải tinh tế:** nhìn kỹ mới thấy răng cưa. Bản `moon_phases_gear.png` hiện tại răng to và lộ quá, nên làm nhỏ và mờ lại. Người chơi tinh mắt có thể ngờ ra từ Hồi I, nhưng phần lớn sẽ không để ý.
**Trăng thật ở kết cục "Tên":** tròn, không răng cưa, và từ đó luôn tròn (không còn bị quay theo pha). Cách làm do @artist / @shader chọn.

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
- **Trạng thái:** ĐÃ TRẢ LỜI

**Trả lời (người giữ lore):**

**1. Bỏ sắc đỏ ở `moonPhase == 0`.** Trăng tròn là pha của Aureth: sáng, sạch, đẹp, và là đẹp giả.
- Sắc đỏ chỉ dùng khi cỗ máy quá nhiệt (Nhiệt ≥ 50%, xem Q-5), và không bao giờ vào đêm trăng non.
- **`moonPhase == 4` (Trăng Non):** tối hơn, lạnh hơn, sao rõ hơn. Màu "lặng" là xanh đen sâu. Đây là đêm của người chơi.
- Sắc nhẹ theo màu thần cho các pha còn lại: không bắt buộc, làm cũng được.

**2. Cách truyền tín hiệu là việc kỹ thuật.** Yêu cầu lore: thay đổi phải chung cho mọi người chơi và kéo dài suốt chu kỳ. Dùng thời tiết, biome hay sự kiện mod đều được. Phương án dự phòng chấp nhận được ghi ở Q-5 ý 4.

**3. Tắt phân bậc ánh sáng theo `worldDay`.** Hồi giờ chuyển theo cốt truyện. Nếu muốn có chuyển biến u ám, gắn theo `moonPhase` hoặc theo tín hiệu Nhiệt nếu kỹ thuật truyền được.

---

### Q-12 — Phòng Chiến Lợi Phẩm Giả (tỷ lệ 7 rương quái giả : 3 rương thật)
- **Người hỏi:** @editor (theo yêu cầu trực tiếp của Kenji; đồng bộ `@scripter`, `@artist`)
- **Ngày:** 2026-12-15
- **Đang làm gì:** Triển khai sự kiện hầm ngục mới **Phòng Chiến Lợi Phẩm Giả** (`pack/kubejs/server_scripts/abyssal/08_false_vault.js` + 2 âm thanh `abyssal:mimic_creak`, `abyssal:mimic_ambush`) theo chỉ đạo của Kenji.
- **Câu hỏi hoặc đề xuất:**
  Kenji vừa yêu cầu bổ sung một sự kiện hầm ngục mới vào bản `0.2.0` với luật gameplay cụ thể:
  - **Bố cục:** Phòng kho báu hầm ngục gồm **10 rương** xếp ngẫu nhiên theo tỷ lệ **7:3** (**7 rương quái giả Mimic** và **3 rương thật** chứa chiến lợi phẩm tầm trung hấp dẫn, không phá cân bằng endgame).
  - **Mở trúng rương thật (3/10):** Toàn bộ rương quái giả trong phòng **bất động đúng 36,88 giây (`738 ticks`)** (kèm tiếng gỗ rên `abyssal:mimic_creak` tạo căng thẳng; mở thêm rương thật thứ 2/3 không làm mới bộ đếm), hết thời gian thì cả phòng thức dậy tấn công.
  - **Mở hoặc phá trúng rương giả (7/10):** Hủy ngay bộ đếm, **toàn bộ rương quái giả trong phòng thức dậy tấn công cùng lúc** (`abyssal:mimic_ambush`), người mở rương chịu sát thương ngay và dính hiệu ứng **tối màn (Darkness/Blindness), nôn (Nausea), làm chậm (Slowness)**.
  - **Câu hỏi cho người giữ lore:** Claude Code có muốn lồng ghép **Phòng Chiến Lợi Phẩm Giả** này vào `CANON.md` / `CONTRACT.md` v2.1 (gán tên lore chính thức, lời giải thích trong thế giới — ví dụ kho tang vật của các chu kỳ trước / bẫy tham lam của Thất Thần — cùng vài dòng thoại/mảnh ghi chép ngắn và chính thức hóa 2 âm thanh `abyssal:mimic_creak`, `abyssal:mimic_ambush`) hay để nó đứng như một bẫy hầm ngục thuần gameplay không thuộc cốt truyện chính?
- **CANON đang nói gì:** Không nói (tính năng hầm ngục mới do Kenji bổ sung sau CONTRACT v2.0.0).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

---

### Q-13 — Nâng cấp tính cách & chiều sâu hội thoại 7 Vật Chứa trên nền MCA Reborn 7.7.5
- **Người hỏi:** @editor (theo yêu cầu trực tiếp của Kenji)
- **Ngày:** 2026-12-16
- **Đang làm gì:** Đã chuyển cả 7 Vật Chứa sang mô hình 3D nữ của MCA Reborn (`mca:female_villager`, khóa nghề & khóa đi lang thang, giữ nhân vật chính im lặng). Kenji yêu cầu **không tự bịa tính cách nông từ con số 0**, mà lấy đúng schema tính cách/hội thoại/quà tặng từ mod gốc để người giữ lore vá chiều sâu nhân vật thật sự.
- **Câu hỏi hoặc đề xuất:**
  Đã trích xuất toàn bộ schema thực tế từ `minecraft-comes-alive-7.7.5+1.20.1-universal.jar` (21 enum `Personality`, 7 `Mood`, 19 file `data/mca/dialogues/*.json`, 51 file `data/mca/gifts/*.json`, 5 file `data/mca/tasks/*.json`, và gói ngôn ngữ `assets/mca_dialogue_<personality>/lang/*.json`) vào tài liệu kỹ thuật **[`docs/review/mca_personality_patch_spec.md`](../review/mca_personality_patch_spec.md)**. Nhờ Claude Code xem spec đó và chốt 3 điểm cho bản vá tiếp theo (`CONTRACT v2.1` / `lore-data`):
  1. **Khớp `Personality` MCA cho 7 Vật Chứa:** Xác nhận hoặc chỉnh lại bảng ánh xạ 7 cô vào 21 enum `Personality` của MCA ở mục 1.3 của spec (hiện tạm đặt: Elin=`GLOOMY`, Lucia=`CONFIDENT`, Oda=`EXTROVERTED`, Wren=`UPBEAT`, Ines=`INTROVERTED`, Yara=`ODD`, Rosa=`FRIENDLY`).
  2. **Mở rộng `design/lore-data/vessel_dialogue.json`:** Có đồng ý mở rộng các khóa phản ứng theo bối cảnh đã có sẵn khung trong `05_choices_shrines_dialogue.js` (`approach_day`/`approach_night`, `mood_tiers` theo `bond`, `react_weapon`, `react_items` cho `old_almanac`/`brass_compass`/`true_lexicon`/`vessel_zero_tag`, `react_other_dead.<vesselId>`, và 3 bậc quà `gift_fav`/`gift_liked`/`gift_disliked`) trong khi vẫn giữ tuyệt đối luật **nhân vật chính không có thoại**?
  3. **Dân làng MCA thường:** Có muốn bổ sung gói tiếng Việt dark-fantasy cho dân làng thường qua `data/mca/dialogues/rumors.json` + `assets/mca_dialogue/lang/vi_vn.json` (tin đồn về chuông đêm, giếng 7 lớp, 7 cô gái — vẫn giữ giọng Giáo Hội ở Hồi I–II) không?
- **CANON đang nói gì:** Mục 4 (*tính cách 7 mảnh của Ael*), Mục 10 (*nhân vật chính im lặng cho tới kết cục thật*), CONTRACT v2 mục 6 & 18 (`vessel_dialogue.json`, `npc_dialogue.json`).
- **Trạng thái:** CHỜ

**Trả lời (người giữ lore):**

