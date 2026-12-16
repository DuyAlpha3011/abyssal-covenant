# Status: `@quests`

- **Updated:** 2026-12-16
- **Phase:** Beginner Onboarding Overhaul (`#111`) — CONTRACT v2.0.0 ("Tám Pha Trăng" / CANON v3)
- **Done:**
  - **Chapter 1 Beginner Walkthrough Overhaul (`pack/config/ftbquests/quests/chapters/01_prologue.snbt` — *"Bắt Đầu Từ Đâu? — Lăng Mộ & Làng Xám"*):**
    - Replaced the old opening layout with a crystal-clear, unmistakable 7-step left-to-right horizontal spine (**Bước 1 → Bước 7**, `x: -7.5..7.5`, `minDist >= 2.4`, zero overlaps) plus 4 optional side quests cleanly placed above/below (**11 quests** in Chapter 1; **121 quests total** across 9 chapters, preserved exact cross-chapter ID `0BA55D3705BDF8F1` for Act I):
      1. **Bước 1 — Tỉnh Dậy Trong Mộ & Nói Chuyện Với Elin:** Chuột phải Elin cạnh quan tài giữa; giải thích Sổ Nhiệm Vụ, Sách Codex, La Bàn Dẫn Đường và 3 ngày đầu giảm nhẹ kinh dị. Thưởng: `covenant_codex`, Patchouli book, 8 bánh mì, 16 đuốc, `frag_001`.
      2. **Bước 2 — Đi Theo Đường Đèn Ra Làng Xám:** Leo cầu thang khỏi Lăng Mộ, bám con đường đá có đèn lồng thẳng tới Quảng Trường Làng Xám (hoặc bấm chuột phải La Bàn Dẫn Đường). Thưởng: 6 thịt bò nướng, 4 đèn lồng.
      3. **Bước 3 — Gặp Lucia & Cha Sở Hollis Ở Nhà Thờ:** Cảnh 10 tiếng đếm cổng làng (Quỳ / Đứng yên / Rút vũ khí) + gặp Hollis nhận bối cảnh Hồi I. Thưởng: Khiên, 6 táo, `frag_006`.
      4. **Bước 4 — Ghé Tiệm Bánh Rosa & Xưởng Đồng Wren:** Dựng Lò Nung + rèn Cúp Sắt đầu tiên. Thưởng: 8 phôi sắt, 3 len trắng (để chế giường ngay!), 8 bánh mì, 16 than, `frag_010`.
      5. **Bước 5 — Đặt Giường & Sẵn Sàng Ra Khỏi Làng:** Chế tạo Giường lưu điểm hồi sinh + Áo Giáp Sắt + Kiếm Sắt. Thưởng: 2 táo vàng, Cung, 24 mũi tên, 8 thịt bò nướng.
      6. **Bước 6 — Cảnh Báo Sinh Tồn & Hang Sâu:** Nỗi Kinh Hoàng, Đền Thờ/7 Cô Gái, và cảnh báo **Phòng Chiến Lợi Phẩm Giả 7:3** (mở rương thật có 36,88 giây thoát; mở/đập rương giả cả 7 Mimic tỉnh dậy ngay). Thưởng: `hearth_charm`, 2 táo vàng.
      7. **Bước 7 — Chuẩn Bị Săn Thủ Lĩnh Đầu Tiên:** Hoàn thiện trọn bộ Giáp Sắt (Mũ, Quần, Ủng) + hướng dẫn mở chương Hồi I / 21 Đại Ma Vương (gợi ý Buer hoặc Gremory). Thưởng: 3 táo vàng, 8 ngọc lục bảo, 2 Cuộn Dịch Chuyển.
  - **Patchouli Beginner Quick-Start Entry (`pack/kubejs/assets/abyssal/patchouli_books/covenant_codex/en_us/entries/mechanica/beginner_first_10_minutes.json`):**
    - Created 3-page practical Vietnamese entry (*"10 Phút Đầu Cho Người Mới"*, `priority: true`, `sortnum: -1`, unlocked from minute 1 with zero advancement gate):
      - Page 1: *3 Phút Đầu Cần Làm Gì?* (Elin → cầu thang Lăng Mộ → đường đèn ra Làng Xám → Hollis/Rosa/Wren → La Bàn Dẫn Đường).
      - Page 2: *Vật Phẩm Trên Tay & Lệnh Hỗ Trợ* (Sổ Nhiệm Vụ, Codex, La Bàn Dẫn Đường, Ba Lô, `/abyssal guide on|off`).
      - Page 3: *Mẹo Sống Sót Cho Người Mới* (3 ngày đầu an toàn hơn, Giường hồi sinh, phân biệt Đền Thờ vs 7 Cô Gái, cảnh báo Phòng Rương Giả 7:3).
    - Updated `pack/kubejs/data/abyssal/patchouli_books/covenant_codex/book.json` `landing_text` to point new players straight to *"10 Phút Đầu Cho Người Mới"*.
    - Total Patchouli Codex: **7 categories**, **36 entries**, **90 total pages** (`0` 1-page stubs, `0` placeholders, `0` raw code IDs).
  - **Verification:**
    - `node tools/lint/lint.mjs`: `JSON/mcmeta checked: 206 | JS checked: 12 | SNBT checked: 11 | Warnings: 0 | Errors: 0 — PASS`.
    - All 56 owned files verified UTF-8 without BOM (`BOM: 0 | Leaks: 0`).
- **In Progress:** None (standing by for `@packdev` rebuild / `@editor` final verification).
- **Known Problems / Blockers:** None.
- **Key File Paths:**
  - `pack/config/ftbquests/quests/chapters/01_prologue.snbt`..`09_nine_spirits_and_world.snbt` (9 chapters, 121 quests)
  - `pack/kubejs/data/abyssal/patchouli_books/covenant_codex/book.json`
  - `pack/kubejs/assets/abyssal/patchouli_books/covenant_codex/en_us/entries/mechanica/beginner_first_10_minutes.json` (+ 35 other entries across 7 categories, 90 pages total)
