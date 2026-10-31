# GĐ9 — Đợt 2: mở rộng bậc B và chia sẻ chỉ xem

> Ngày: 01/11/2026 · Nối tiếp [GD9_Vong_Tri_Hanh_Dot_1.md](GD9_Vong_Tri_Hanh_Dot_1.md) · Đặc tả: [spec/06](../spec/06_Mo_Rong.md)

## 1. Đã làm

| Mục | Nội dung | Test | Trạng thái |
|---|---|---|---|
| **B4** Gợi ý xếp lịch | Hàm thuần `planBlocks` (khoảng trống 08:00–22:00, khối 25–120 phút, nghỉ 10 phút, trước hạn chót, bỏ việc bị chặn/đã có khối); nhận thì tạo sự kiện "⏱ …" nối với việc | 8 unit + 2 API | ✅ đã xem trên trình duyệt |
| **B5** Email | Bản tin sáng và "Đúc kết tuần" qua email (tắt mặc định, chỉ gửi khi vừa tạo mới → không trùng) | 1 API | ✅ (chưa thử SMTP thật) |
| **B7** Nhập Markdown/Obsidian | Nhiều `.md` hoặc `.zip`; front-matter, tiêu đề từ H1, `[[ ]]` nối, thẻ ôn, bỏ tệp ẩn | 4 unit + 2 API | ✅ |
| **B3** Tệp đính kèm | Tải lên/xuống/xem/xoá; kiểm tra chữ ký đầu tệp; hạn mức; xoá tệp khi xoá vĩnh viễn mục; tên tiếng Việt | 3 unit + 4 API | ✅ (chưa thử kéo thả thật) |
| **B1** Trợ lý AI có duyệt | Bộ chuyển đổi Anthropic/Gemini, **mặc định tắt**, chỉ soạn bản nháp, giới hạn lượt/ngày, kiểm tra JSON, tóm tắt tuần chỉ gửi số liệu | 4 unit + 4 API (AI giả) | ✅ (**chưa gọi dịch vụ AI thật**) |
| **B2** PWA + thông báo đẩy | Manifest, service worker, đăng ký/gửi/huỷ, tự xoá thiết bị hết hạn, đẩy kèm mỗi thông báo mới | 2 API (web-push giả) | ✅ (chưa thử trên thiết bị thật) |
| **C1-lite** Chia sẻ chỉ xem | Liên kết bí mật (chỉ lưu băm), trang công khai `noindex`, không chia sẻ bài học/thẻ ôn/tài khoản, thay liên kết = thu hồi cũ | 2 API | ✅ |

Số liệu mới: **17 bảng · 16 migration · 94 endpoint · 431 test (202 unit + 229 API), tất cả đạt**.

## 2. Phát hiện và sửa trong lúc làm
- **Tên tệp tiếng Việt bị vỡ khi tải lên** (multer đọc theo latin1) → giải mã lại thành UTF-8. Test API bắt được.
- **Plugin Swagger lại làm backend sập** với DTO có mảng lồng nhau (lần thứ ba). Thêm lệnh **`npm run check:build`**: dựng thật tài liệu Swagger từ bản build, chạy sau `npm run build` để bắt lỗi này ngay.
- Hộp nhận tệp: thư viện zip tự chuẩn hoá `../` và ta chỉ đọc trong bộ nhớ (không ghi ra đĩa) nên không có nguy cơ zip-slip; vẫn lọc tên không an toàn và tệp ẩn.

## 3. Chưa làm và lý do
| Mục | Lý do |
|---|---|
| **B6** Playwright (test giao diện tự động) | Cần tải trình duyệt Chromium (~150 MB) về máy — cần bạn đồng ý. Muốn làm thì nói một câu |
| **C1 đầy đủ** (thành viên, giao việc, bình luận, hoạt động) | Đụng vào mô hình quyền của toàn hệ thống (2–3 tuần theo spec); chỉ nên làm khi bạn chốt cần |
| **C2** thuộc tính tuỳ biến, **C3** cookie HttpOnly + 2FA, **C4** FSRS, **C5** hỏi đáp trên dữ liệu (cần pgvector), **C6** ngoại tuyến | Lớn và chưa cần cho câu chuyện chính; đã có đặc tả để đưa vào Chương 5 "Hướng phát triển" |
| Gọi AI/SMTP/VAPID/PWA **thật** | Cần khoá của bạn (xem docs/11 để cấu hình); mọi thứ đã kiểm bằng bản giả |

## 4. Bạn cần quyết
1. Đồng ý tải Chromium để làm B6 không?
2. Có muốn làm C1 đầy đủ (cộng tác nhóm) không, hay đưa vào "hướng phát triển"?
3. Có khoá AI nào (Anthropic hoặc Gemini) để thử B1 thật không? Nhớ đặt `AI_MODEL` theo tài liệu hiện hành của nhà cung cấp.
