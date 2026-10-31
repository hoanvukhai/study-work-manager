# GĐ9 — Đợt 3: Cộng tác nhóm (C1, bản 1)

> Ngày: 31/10/2026 · Spec: [spec/06 §C1](../spec/06_Mo_Rong.md) · Trạng thái: **xong bản 1** (code + test), chờ người dùng thử nghiệm

## 1. Đã làm

| Hạng mục | Chi tiết |
|---|---|
| Dữ liệu (migration `20261105000000_collaboration`) | `space_members`, `space_invites`, `comments`, `activities`; `objects.assignee_id`; `spaces.is_shared`; CHECK: chỉ Việc có người được giao, bình luận 1–5000 ký tự, lời mời không cấp OWNER; mỗi email một lời mời đang chờ/Không gian |
| Phân quyền | `AccessService` (`spaceRole`, `rolesIn`, `objectAccess`): mọi câu hỏi "được làm gì" đi qua một nơi. Người không có quyền nhận **404** (không lộ sự tồn tại); người chỉ xem sửa thì **403** |
| API | 12 endpoint mới (thành viên, lời mời, bình luận, hoạt động) + `assigneeId` trong `PATCH /objects/:id` + `assignedToMe` trong `GET /objects` |
| Giao diện | Hộp thoại *Chia sẻ & thành viên*, *Hoạt động gần đây*, chọn người được giao, bình luận, thẻ *Lời mời* và *Việc được giao cho tôi* ở Tổng quan, trang `/invites/[token]`, nhãn *👥 Chung*, ẩn nút thêm với người chỉ xem |
| Thông báo mới | `INVITED`, `ASSIGNED`, `COMMENTED`, `MENTIONED` |

## 2. Luật quyền đã hiện thực (đối chiếu spec)

| Luật | Trạng thái |
|---|---|
| VR1 thấy mục của mình hoặc mục trong Không gian mình là thành viên | ✅ (qua trang Không gian và khung chi tiết; các trang chung vẫn chỉ của tôi + được giao cho tôi) |
| VR2 chỉ thấy các Không gian chung chứa mục | ✅ `redactSpaces` |
| VR3 sửa: chủ mục hoặc OWNER/EDITOR | ✅ |
| VR4 lưu trữ / Thùng rác / chuyển loại / xoá: chỉ chủ mục | ✅ · ⚠️ *chưa làm:* EDITOR gỡ mục khỏi Không gian chung |
| VR5 tạo mục trong Không gian chung: EDITOR trở lên, mục thuộc người tạo | ✅ |
| VR6 liên kết giữa các mục khác chủ | ⚠️ *chưa làm* — liên kết vẫn chỉ nối mục của chính mình |
| VR7 phần cá nhân giữ cá nhân | ✅ khung đúc kết chỉ hỏi chủ mục; báo cáo, thẻ ôn, thông báo, đúc kết không chung. Thẻ ôn từ ghi chú chung: chỉ chủ ghi chú ôn |
| VR8 bài học vào ghi chú chung thì cả nhóm đọc | ✅ (ghi trong hướng dẫn; **chưa** có cảnh báo trong khung Đúc kết) |
| VR9 Admin chỉ thấy số đếm | ✅ không đổi |

## 3. Kiểm thử

- `test/collab.e2e-spec.ts`: **16 ca** — ma trận cách ly (người ngoài 404, VIEWER không sửa/tạo, EDITOR không xoá, Không gian riêng bị ẩn, rời nhóm mất quyền ngay, thông báo, bình luận, nhật ký, tiến độ).
- Playwright P7–P9 (lời mời → chấp nhận, bình luận, chế độ chỉ xem).
- Toàn bộ: 203 unit + 245 e2e + 9 Playwright, đều qua.

## 4. Chưa làm (đưa vào Chương 5 — Hướng phát triển)

1. Cập nhật thời gian thực bằng SSE (đang tự tải lại mỗi 30 giây).
2. Bảng trạng thái thẻ ôn riêng cho từng người trên ghi chú chung.
3. VR6 (liên kết xuyên chủ), EDITOR gỡ mục khỏi Không gian chung, cảnh báo "ghi chú đang chia sẻ với n người" trong khung Đúc kết.
4. Chuyển quyền chủ Không gian; chia sẻ cho nhóm (lớp) thay vì từng email.
5. Khung chi tiết cho VIEWER mới chỉ có biểu ngữ + từ chối khi lưu (chưa khoá từng ô nhập).

## 5. Ghi chú kỹ thuật

- Người được mời cần tài khoản với **đúng email** (liên kết bị chuyển tiếp cũng không dùng được); mã mời chỉ lưu băm SHA-256.
- Khi thành viên rời/bị mời ra: việc đang giao cho họ được bỏ giao; mục họ tạo vẫn thuộc họ (vẫn nằm trong Không gian, chủ Không gian vẫn thấy).
- Đăng ký giới hạn 10 lần/phút/IP; khi chạy Playwright cần `THROTTLE_AUTH_LIMIT=1000` cho backend.
