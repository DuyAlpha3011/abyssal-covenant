# Abyssal Covenant — Quy tắc cho mọi AI agent

## Lore
- **Lore chính thức nằm ở [`docs/lore/CANON.md`](docs/lore/CANON.md)** (bản 3 "Tám Pha Trăng"). Khi có mâu thuẫn về truyện, CANON thắng mọi file khác; về ID, khóa và con số thì `design/CONTRACT.md` v2 thắng.
- **Người giữ lore là Claude Code**, do Kenji chỉ định. Không agent nào khác tự sửa `docs/lore/**` hoặc `design/**`.
- Cần hỏi hoặc muốn đổi gì về truyện: ghi vào [`docs/lore/HOI_LORE.md`](docs/lore/HOI_LORE.md), đẩy lên GitHub, rồi **báo Kenji nhờ Claude Code pull về trả lời.** Quy trình đầy đủ ở [`docs/lore/README.md`](docs/lore/README.md).
- **`design/CONTRACT.md` v2 đã có:** đó là bảng ID, khóa trạng thái và con số để code theo. Chữ thoại (`design/lore-data/*.json`) đang được viết lại; trong lúc chờ, dùng chữ giữ chỗ theo cấu trúc ở CONTRACT mục 18.

## Commit
- Ai commit thì ký đúng tên mình. Cấu hình git trong thư mục này mặc định là **Antigravity**. Claude Code luôn commit với tên "Kenji Lore Keeper (Claude Code)" bằng cờ `-c` riêng, nên commit nào mang tên đó là của người giữ lore.

## Còn lại
- Bản đồ sở hữu file, vai trò từng agent và luật chung (UTF-8 không BOM, PowerShell 5.1, cổng máy chủ test...) xem [`docs/HANDOFF.md`](docs/HANDOFF.md).
