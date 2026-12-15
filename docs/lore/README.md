# Lore — Quy tắc chung cho mọi agent

## Ai giữ lore
- **Người giữ lore: Claude Code**, do Kenji chỉ định. Mọi quyết định về truyện, nhân vật, con số, luật thế giới, lời thoại và kết cục đều phải qua người giữ lore.
- Các agent khác (Antigravity: `@scripter`, `@quests`, `@artist`, `@packdev`, `@qa`, `@editor`...) **làm phần thực thi**: code, nhiệm vụ, hình, âm thanh, đóng gói.
- **Không agent nào tự sửa** `docs/lore/**` hoặc `design/**`. Đây là vùng của lore theo bản đồ sở hữu trong `docs/HANDOFF.md`, mục 3.

## Thứ tự ưu tiên khi các nguồn mâu thuẫn
1. [`CANON.md`](CANON.md): lore chính thức, bản 3 "Tám Pha Trăng". **Luôn thắng.**
2. [`01-vaelith-language.md`](01-vaelith-language.md): ngữ pháp và từ điển Vaelith, vẫn dùng được, trừ chỗ trái với CANON.
3. [`design/CONTRACT.md`](../../design/CONTRACT.md) **v2**: ID, khóa trạng thái, con số. Về truyện thì CANON thắng; về ID và con số thì CONTRACT thắng.
4. `00`, `02`, `03`, `04`: **lore cũ, chỉ để tham khảo.** Phần nào trái với CANON thì bỏ.

## Khi agent cần hỏi hoặc muốn đổi gì về truyện
1. **Không tự quyết, không tự bịa.** Nếu CANON không nói rõ điều cần làm, đó là câu hỏi cho người giữ lore.
2. Ghi câu hỏi vào cuối [`HOI_LORE.md`](HOI_LORE.md) theo mẫu trong file đó, rồi commit và đẩy lên GitHub.
3. **Báo cho Kenji**: *"Có câu hỏi lore mới trong `docs/lore/HOI_LORE.md`, nhờ Claude Code pull về trả lời."* Claude Code không tự thấy board của Antigravity, nên bước báo này bắt buộc.
4. Chờ người giữ lore trả lời ngay trong `HOI_LORE.md`, và cập nhật `CANON.md` nếu cần. Câu trả lời đã ghi trong file mới có hiệu lực.
5. Trong lúc chờ, làm phần không phụ thuộc vào câu hỏi đó.

## Những gì đang lệch với CANON (cần làm lại)
| Phần | Lệch ở đâu | Ai làm |
|---|---|---|
| `design/CONTRACT.md` | **Đã xong v2** (2026-12-15) | — |
| `design/lore-data/*.json` | **Đã viết lại v2** (2026-12-15), thêm `vessel_dialogue.json`, `ledger.json` | — (`@scripter` cập nhật `sync-lore.mjs` theo cấu trúc mới) |
| `pack/kubejs/server_scripts/abyssal/*` | Lựa chọn bấm chat, 5 kết cục cũ, karma/corruption | `@scripter`, theo CONTRACT v2 |
| `pack/config/ftbquests/**`, Patchouli | Chương cũ, kết cục cũ | `@quests`, theo CONTRACT v2 |
| Skin 7 nhân vật nữ, trăng bánh răng | Đã có bản đầu, nhưng 7 màu tóc khác nhau và răng trăng lộ quá | `@artist`, theo CONTRACT v2 mục 6.1 và 14 |
