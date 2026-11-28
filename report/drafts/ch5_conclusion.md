# Chương 5 — Kết luận và hướng phát triển

> **Nguồn:** [docs/12](../../docs/12_Report_Notes.md) · [docs/01 §7](../../docs/01_Research.md) (mục tiêu) · [docs/11 §8](../../docs/11_Deployment.md)
> **Trạng thái:** ⬜ Chưa viết — dàn ý cập nhật 12/11/2026
> **Độ dài gợi ý:** 4–6 trang

---

## 5.1 Kết quả đạt được

- Số liệu (docs/12 §1): 21 bảng, 12 enum, 21 ràng buộc `CHECK`, 19 migration; 109 endpoint; 11 thuật toán tự cài đặt; 8 công cụ bật tắt theo Không gian; số ca kiểm thử (ghi số của lần chạy lại cuối cùng).
- Điểm nổi bật (docs/12 §2), mỗi điểm một đoạn: vòng Tri–Hành; một bảng mục cho nhiều góc nhìn; thuật toán giải thích được và có test; ràng buộc nhiều tầng; riêng tư theo thiết kế; giao diện gọn theo người dùng.

## 5.2 Đánh giá theo mục tiêu

| Mục tiêu (docs/01 §7) | Kết quả | Ghi chú |
|---|---|---|
| OBJ-01: Tự tạo Không gian theo chủ đề riêng | Đạt | Mục tiêu, hạn chót, tiến độ, ghim, công cụ bật tắt, 3 mẫu dựng sẵn |
| OBJ-02: 4 loại nội dung, tồn tại độc lập với Không gian | Đạt | Việc, Ghi chú (Markdown), Sự kiện, Tài liệu; đổi loại; vòng đời Đang dùng → Lưu trữ → Thùng rác |
| OBJ-03: Một mục ở nhiều Không gian | Đạt | Bảng nối `space_objects`, không nhân bản dữ liệu; gỡ khỏi Không gian không mất mục |
| OBJ-04: Liên kết giữa các mục | Đạt | 7 loại liên kết (4 người dùng chọn, 3 hệ thống tự ghi); `[[ ]]`; liên kết ngược; bản đồ tri thức; cấm vòng phụ thuộc |
| OBJ-05: Nhiều góc nhìn | Đạt | Danh sách, Bảng Kanban, Lịch tuần/tháng, bản đồ tri thức |
| OBJ-06: Tổng quan việc và sự kiện sắp đến hạn | Đạt | Trang Hôm nay (gợi ý «Hôm nay làm gì?» kèm lý do), Tổng quan Không gian |
| OBJ-07: Nhắc tự động | Đạt | Thông báo trong ứng dụng, thông báo đẩy (Web Push), email bản tin, lịch `.ics`; giờ yên lặng |
| OBJ-08: Vòng Tri–Hành | Đạt | Áp dụng (tạo việc từ ghi chú), Đúc kết (luật «đáng đúc kết», hàng chờ, hoàn tác 10 phút), thẻ ôn từ `Hỏi :: Đáp`, SM-2, Cần học, ôn nhanh trước khi làm |
| OBJ-09: Làm nhóm nhỏ theo Không gian | Đạt một phần | Mời qua email, 3 vai trò, giao việc, bình luận, nhật ký hoạt động, liên kết chỉ xem. Còn thiếu: thành viên chưa xem được tệp đính kèm và liên kết của mục do người khác tạo; hai người sửa cùng lúc thì người lưu sau thắng |
| OBJ-10: Giao diện gọn theo từng người | Đạt | 8 công cụ bật tắt theo Không gian; công cụ nâng cao mặc định tắt |
| Ngoài mục tiêu ban đầu | Có | Quản trị (không đọc được nội dung cá nhân), xuất toàn bộ dữ liệu, trợ lý AI có duyệt, nhập ghi chú Markdown |

> Chỉ giữ chữ «Đạt» sau khi chạy lại kiểm thử tự động và checklist thủ công (docs/15) trên bản cuối. Nếu có số liệu SUS hay hiệu năng (spec/07), thêm một đoạn đánh giá thực nghiệm ngay dưới bảng.

## 5.3 Hạn chế

- docs/12 §4, viết thẳng và kèm hướng khắc phục:
  - chưa xác thực email khi đăng ký; đổi mật khẩu không huỷ phiên cũ; chưa xoá được tài khoản (FR-AUTH-11 → 13; Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 cho chủ thể dữ liệu quyền yêu cầu xoá);
  - token lưu ở `localStorage`, sống 7 ngày, chưa có refresh token;
  - tìm kiếm phân biệt có dấu và không dấu;
  - các hạn chế làm nhóm ở dòng OBJ-09;
  - bộ quét nền chạy trong tiến trình API nên chỉ chạy được một bản backend (docs/11 §8);
  - chưa dùng được khi mất mạng.

## 5.4 Hướng phát triển

- docs/12 §6, theo nhóm: bảo mật (xác thực hai lớp, đăng nhập Google, cookie `HttpOnly` kèm refresh token, danh sách thiết bị); cộng tác (sửa cùng lúc thời gian thực, quyền theo từng mục); dùng mọi nơi (chạy ngoại tuyến, ứng dụng di động, đồng bộ hai chiều Google Calendar); AI có người duyệt (gợi ý liên kết, chia nhỏ việc); hạ tầng (tách tác vụ nền thành tiến trình riêng, lưu tệp lên dịch vụ lưu trữ đối tượng).

## 5.5 Kết luận chung

- Một đoạn ngắn: đề tài giải quyết vấn đề gì, đóng góp chính là nối việc làm với việc học trong cùng một hệ thống (vòng Tri–Hành), bài học rút ra của tác giả khi làm đồ án.

---

*Chương trước: [ch4_implementation.md](ch4_implementation.md)*
