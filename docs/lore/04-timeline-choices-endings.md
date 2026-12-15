> **LORE CŨ, CHỈ ĐỂ THAM KHẢO.** Lore chính thức là [`CANON.md`](CANON.md). Phần nào trong file này trái với CANON thì bỏ. Người giữ lore: Claude Code. Xem [`README.md`](README.md).

# Dòng Thời Gian Theo Ngày Hiệu Lực, Ma Trận Lựa Chọn & 5 Kết Cục

---

## 1. Nhịp Thế Giới Theo `abyssal_effective_day`

Thế giới thích ứng theo **Ngày Hiệu Lực (`abyssal_effective_day`)** chứ không chỉ ngày ngủ trôi qua thụ động. Giết boss (+2 đến +3 ngày hiệu lực) hoặc làm nghi lễ hắc ám đẩy thế giới tiến nhanh vào Hồi sau; giữ bình yên làng mạc hoặc dùng bùa trấn an làm chậm nhịp sụp đổ một phần.

### Hồi I: Lời Thì Thầm (`Ngày 1 – 10` | `abyssal_act_1`)
- **Ngày 1–3:** Thức dậy không ký ức. Đền thờ của Veyra & Sereth chào đón ấm áp. Những tiếng thì thầm cực nhẹ (`whisper_act1`) chỉ vang lên dưới độ sâu Y < 0.
- **Ngày 4–7:** Dân làng MCA bắt đầu nhắc tới "cơn ác mộng về chiếc chuông đồng". Mảnh vỡ `frag_001`–`frag_010` xuất hiện trong tàn tích và nhiệm vụ đầu.
- **Ngày 8–10:** **Lựa chọn 1 (`covenant_oath`)** — Tuyên thệ trước Tế Đàn Ánh Sáng hay giữ hoài nghi hay bái Vực Thẳm.

### Hồi II: Vết Nứt (`Ngày 11 – 25` | `abyssal_act_2`)
- **Ngày 11–15:** Đêm tối dài cảm giác nặng nề hơn. Quái vật bắt đầu bộc lộ rõ **Tính cách (Temperament)**. Các boss tầm trung (**Buer**, **Vassago**, **Phenex**, **Gremory**, **Dantalion**) khuấy động.
- **Ngày 16–20:** Dịch "Rỗng Tim" (Sculk lặng) lan tới vùng ngoại ô một ngôi làng. Kích hoạt **Lựa chọn 2 (`hollow_village`)**: Thanh trừng (`purge`), Chế thuốc Create bảo vệ (`shelter`), hay Thu hoạch lõi (`harvest`).
- **Ngày 21–25:** Mảnh vỡ mâu thuẫn nhau (`frag_018`, `frag_022`) bắt đầu tố cáo sự khác biệt giữa lịch sử Giáo Hội và nhật ký thợ máy. Manh mối về **Stolas (`dead_king`)** và `abyssal:true_lexicon` lộ diện.

### Hồi III: Thủy Triều Câm (`Ngày 26 – 45` | `abyssal_act_3`)
- **Ngày 26–32:** Bầu trời đêm thỉnh thoảng lóe ánh xanh sculk hoặc tiếng bánh răng khổng lồ (`abyssal:engine_tick`). **Lựa chọn 3 (`true_lexicon`)**: Khi tìm thấy Từ Điển Thật, bạn sẽ Đốt (`burn`), Công bố (`publish`), hay Giữ riêng (`hoard`)?
- **Ngày 33–39:** Thất Thần bắt đầu phản ứng trực diện (tăng/giảm favor cực mạnh, gửi tín đồ hoặc nguyền rủa). Các Đại Ma Vương (**Bael**, **Malphas**, **Forneus**, **Asmoday**, **Amon**, **Andras**) sẵn sàng giao chiến.
- **Ngày 40–45:** Tìm ra thẻ đồng rỉ sét `abyssal:vessel_zero_tag` — sự thật về bản thân người chơi. **Lựa chọn 4 (`architect_engine`)**: Nạp nhiên liệu (`fuel`), Phá hoại (`sabotage`), hay Chiếm quyền (`hijack`)?

### Hồi IV: Requiem (`Ngày 46+` | `abyssal_act_4`)
- **Ngày 46–52:** **Lựa chọn 5 (`beloved_fate`)** — Cỗ Máy đòi một linh hồn thân cận (vợ/chồng hoặc người bạn thân nhất trong MCA Reborn) để ổn định pha cuối. Bảo vệ (`protect`), Hiến tế (`sacrifice`), hay Truyền ký ức thức tỉnh (`bind`)?
- **Ngày 53+:** Bước qua Cổng End đối diện **Paimon** và **Orobas (`ender_dragon`)**. **Lựa chọn 6 (`orobas_verdict`)** quyết định số phận của cả Giao Ước.

---

## 2. Ma Trận Lựa Chọn & Hệ Quả

| Choice ID | Tùy Chọn | Karma | Corruption | Favor Thần | Tác Động Gameplay & Cốt Truyện |
|---|---|---|---|---|---|
| `covenant_oath` | `sworn` | +10 | 0 | +15 tất cả | Nhận buff nhẹ khi ở gần đền; bị che mắt khỏi sự thật lâu hơn. |
| `covenant_oath` | `skeptic` | 0 | 0 | 0 | Trung lập; mở khóa nhanh các ghi chú hoài nghi. |
| `covenant_oath` | `profane` | -15 | +20 | -25 Aureth/Sereth | Lời thì thầm mạnh sớm hơn, mở nhánh `hollow_symphony`. |
| `hollow_village` | `purge` | -30 | +5 | +20 Aureth | Dân làng sợ hãi bạn; giảm quái quanh làng nhưng không khí chết chóc. |
| `hollow_village` | `shelter` | +30 | -5 | -10 Aureth, +15 Sereth | Dùng `abyssal:sculk_antidote` (Create); tăng tình cảm MCA, điều kiện *Ngọn Lửa Tĩnh Lặng*. |
| `hollow_village` | `harvest` | -40 | +25 | +20 Veyra | Thu được thêm lõi năng lượng nhưng mất vĩnh viễn thiện cảm dân làng. |
| `true_lexicon` | `burn` | -10 | 0 | +25 Aureth/Malyth | Khóa đường `unbinding_dawn`; chữ Vaelith mãi mang nghĩa dối trá. |
| `true_lexicon` | `publish` | +20 | 0 | -40 Malyth/Sereth, +15 Kaelen | Mở `abyssal_lexicon_unlocked`; dân làng và boss đổi thoại sang sự thật. |
| `true_lexicon` | `hoard` | -10 | +10 | +15 Kaelen | Mở `abyssal_lexicon_unlocked` riêng tư; dùng để mặc cả với Ma Vương. |
| `architect_engine` | `fuel` | -5 | +5 | +30 Veyra | Đẩy nhanh `abyssal_effective_day`; chuẩn bị kết cục *Người Canh Gác*. |
| `architect_engine` | `sabotage` | +20 | 0 | -50 Veyra/Aureth | Kích hoạt bão sấm & tiếng nổ cơ khí Hồi IV; mở *Bình Minh Gỡ Ấn*. |
| `architect_engine` | `hijack` | -25 | +25 | -30 tất cả | Ghi đè tên Vật Chứa Số 0 lên lõi máy; mở *Kiến Tạo Sư Thứ Tám*. |
| `beloved_fate` | `protect` | +25 | +10 | -15 Nyxar | Người chơi gánh nguyền thay người thương cho đến khi hoàn thành nghi thức giải. |
| `beloved_fate` | `sacrifice` | -60 | +35 | +30 Sereth/Nyxar | Mất vĩnh viễn bạn đời/đồng minh MCA, đổi lấy sức mạnh & dread cực đại. |
| `beloved_fate` | `bind` | +20 | -10 | +10 Kaelen | Dùng `abyssal:oath_ring`; cả hai cùng giữ ký ức qua biến cố. |
| `orobas_verdict` | `seal` | — | — | +50 Aureth/Veyra | Tái phong ấn 72 Ma Vương -> Kết cục 1. |
| `orobas_verdict` | `unmake` | — | — | -100 Thất Thần | Dùng `abyssal:unbinding_key` phá hủy Giao Ước -> Kết cục 2. |
| `orobas_verdict` | `ascend` | — | — | — | Dùng `abyssal:architect_signet` lên ngôi -> Kết cục 3. |

---

## 3. Năm Kết Cục Chính Thức (`abyssal_ending_<id>`)

1. **`covenant_warden` — Người Canh Gác Giao Ước:**
   - Bạn chọn tin rằng thế giới mong manh này không chịu nổi sự tự do của 72 Tinh Linh. Bạn giết Orobas, vá lại bánh răng của Veyra, và tự nguyện bước vào buồng xóa ký ức một lần nữa để chuẩn bị cho chu kỳ kế tiếp. Một hòa bình giả tạo, nhưng yên ả.
2. **`unbinding_dawn` — Bình Minh Gỡ Ấn:**
   - Với `true_lexicon` đã công bố và `unbinding_key` trên tay, bạn phá tan Cỗ Máy Vael-Khor ngay trước mặt Orobas. Ánh sáng đèn hồ quang của Aureth vụt tắt, trả lại bầu trời đầy sao thật sự lần đầu tiên sau hàng thiên niên kỷ. 72 Tinh Linh được giải thoát; Thất Thần hóa thành tro gỉ sét. Cái giá là thế giới mất đi mọi phép màu nhân tạo và phải tự đứng trên đôi chân mình.
3. **`eighth_architect` — Kiến Tạo Sư Thứ Tám:**
   - Bạn không phá Cỗ Máy—bạn chiếm lấy ghế trống của mình. Dùng `architect_signet`, bạn viết lại Giao Ước để cả Bảy Kẻ Phản Bội lẫn 72 Ma Vương đều phải phục vụ dưới bánh răng của riêng bạn. Quyền năng tuyệt đối trong cô độc vĩnh hằng.
4. **`hollow_symphony` — Giao Hưởng Rỗng:**
   - Khi `corruption >= 80` và `dread >= 65`, bóng tối không còn thì thầm với bạn nữa—bạn *trở thành* tiếng thì thầm đó. Vật Chứa Số 0 hòa tan vào mạng lưới sculk, biến cả thế giới thành một dàn hợp xướng câm lặng không còn đau khổ hay tự do.
5. **`silent_hearth` — Ngọn Lửa Tĩnh Lặng:**
   - Giữa lúc thần thánh và ma vương xé nát bầu trời, bạn từ chối cả ngai vàng lẫn cuộc chiến vũ trụ. Bằng `oath_ring` và lòng trắc ẩn dành cho ngôi làng mình bảo vệ, bạn dựng một kết giới bếp lửa nhỏ bé nhưng bất khả xâm phạm, giữ lại một góc nhân tính ấm áp trước khi màn đêm buông xuống.
