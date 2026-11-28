# Chương 3 — Thiết kế hệ thống

> **Nguồn:** [docs/04](../../docs/04_System_Architecture.md) · [docs/05](../../docs/05_Domain_Model.md) · [docs/06](../../docs/06_Database_Design.md) · [docs/07](../../docs/07_API_Design.md) · [docs/08](../../docs/08_UI_UX_Design.md) · [spec/03](../../spec/03_Vong_Lap_Loi.md)
> **Trạng thái:** ⬜ Chưa viết — dàn ý cập nhật 12/11/2026
> **Độ dài gợi ý:** 20–25 trang. Hình lấy ở `diagrams/exports/` (sinh bằng `python tools/gen_diagrams.py`), chép vào `images/ch3/`.

---

## 3.1 Kiến trúc hệ thống

### 3.1.1 Ngữ cảnh và kiến trúc triển khai
- Hình **`04_Kien_Truc_Trien_Khai.png`**: trình duyệt, frontend (Next.js), backend (NestJS), PostgreSQL, volume tệp đính kèm, các dịch vụ ngoài tuỳ chọn (SMTP, Web Push, Gemini/Anthropic), ứng dụng lịch đọc `.ics`.
- Ranh giới hệ thống và vì sao mọi kết nối ngoài đều tuỳ chọn (docs/04 §1).

### 3.1.2 Phân tầng
- Bốn tầng (docs/04 §2). Minh hoạ bằng đường đi của một yêu cầu, ví dụ «tạo việc»: Guard kiểm JWT → ValidationPipe kiểm DTO → Service kiểm quyền và quy tắc → Prisma trong transaction → PostgreSQL kiểm `CHECK`.

### 3.1.3 Các module backend
- Bảng module (docs/04 §3), gom theo nhóm: nền tảng (Prisma, Auth, Mail), mục và Không gian, vòng Tri–Hành và ôn tập, làm nhóm, thông báo và tác vụ nền, tiện ích (AI, nhập Markdown, xuất dữ liệu), quản trị.

### 3.1.4 Quyết định thiết kế
- Bảng quyết định (docs/04 §4). Chọn 5–6 quyết định hay bị hỏi: một bảng `objects` cho 4 loại (tương ứng mẫu *Single Table Inheritance* của Fowler, 2002), bỏ Tag, Space phẳng, liên kết có loại cố định, PostgreSQL thay vì MongoDB, `.ics` thay vì đồng bộ hai chiều, QD-30.

### 3.1.5 Bảo mật và riêng tư
- docs/04 §5: bcrypt, JWT bắt buộc có secret, khoá tạm sau 5 lần sai, giới hạn tần suất, quên mật khẩu bằng token chỉ lưu bản băm, `helmet`, `ValidationPipe` chống gán thừa trường.
- Phân quyền theo Không gian: `AccessService` với 3 vai trò OWNER / EDITOR / VIEWER; nên có **bảng ma trận quyền** (xem, thêm, sửa, giao việc, bình luận, mời, xoá) — lấy từ docs/14 §9c.
- Riêng tư: quản trị viên chỉ thấy số liệu; bài học đúc kết không lộ qua liên kết chỉ xem; xuất toàn bộ dữ liệu cá nhân.
- Nêu thẳng điểm chưa làm (FR-AUTH-11 → 13), dẫn sang Chương 5.

## 3.2 Mô hình nghiệp vụ

### 3.2.1 Thực thể và quan hệ
- Thực thể (docs/05 §1) và quan hệ (docs/05 §2). Hình **`05_Domain_Model_Hien_Tai.png`**: `Object` trừu tượng với 4 lớp con (giải thích mẫu Single Table Inheritance ở 3.1.4), lớp trung gian cho quan hệ nhiều–nhiều, bội số. **Không dùng** `05_Domain_Model.png` (bản cũ, còn Tag).
- **7 loại liên kết** (docs/05 bảng liên kết): 4 loại người dùng chọn, 3 loại hệ thống tự ghi trong vòng Tri–Hành.

### 3.2.2 Vòng đời và trạng thái
- Vòng đời mục Đang dùng → Lưu trữ → Thùng rác → xoá vĩnh viễn (docs/05 §3); trạng thái, độ ưu tiên của Việc (docs/05 §4).

### 3.2.3 Quy tắc nghiệp vụ
- docs/05 §5: chọn các quy tắc có kiểm thử (cấm vòng phụ thuộc, một mục nhiều Không gian không nhân bản, chỉ chủ mục được xoá...).

### 3.2.4 Thiết kế vòng Tri–Hành
- Hình **`00_Vong_Tri_Hanh.png`** và 8 chức năng L1 → L8 (spec/03).
- Đi sâu 3 điểm: luật «đáng đúc kết» có lý do (L1.2), gợi ý ghi bài học vào ghi chú nào (L1.4), định dạng chèn bài học vào ghi chú (L1.6); thêm hàng chờ đúc kết (L3) và chỉ số vòng (L4).

## 3.3 Thiết kế cơ sở dữ liệu

### 3.3.1 Sơ đồ ERD
- Hình **`06_ERD_Tong_Quan.png`** (21 bảng, 36 khoá ngoại, ký hiệu chân quạ) và bốn hình chi tiết `06_ERD_1_Tai_Khoan` → `06_ERD_4_Vong_Tri_Hanh`. Nói rõ hình sinh tự động từ `schema.prisma` nên luôn khớp CSDL.
- **Không dùng** `06_ERD.png`, `erd-logic.png` (bản cũ 8 bảng, còn Tag).

### 3.3.2 Từ điển dữ liệu
- docs/06 §3: đưa vào chương 5–6 bảng chính (`users`, `spaces`, `objects`, `space_objects`, `object_relations`, `reflections`); các bảng còn lại để phụ lục.

### 3.3.3 Ràng buộc toàn vẹn
- 12 enum (docs/06 §4), 21 ràng buộc `CHECK` (docs/06 §5); lý do kiểm tra ba tầng DTO → Service → `CHECK`; ví dụ cụ thể: `objects_status_only_task` (chỉ Việc có trạng thái), `object_relations_no_self` (không tự liên kết với chính mình).

### 3.3.4 Quản lý thay đổi CSDL
- 19 migration có đánh số (docs/06 §6); migration gỡ cụm trường học (QD-30) là ví dụ thay đổi lớn làm an toàn.

## 3.4 Thiết kế API

### 3.4.1 Quy ước chung
- docs/07 §1: REST, tiền tố `/api/v1`, JWT Bearer, định dạng lỗi thống nhất, phân trang và header `X-Total-Count`, Swagger tại `/api/docs`.

### 3.4.2 Nhóm endpoint
- 109 endpoint (docs/07 §2): bảng số endpoint theo nhóm; mô tả kỹ 3–4 API tiêu biểu (tạo việc, lưu bài học đúc kết, tạo việc từ ghi chú, mời thành viên): request, response, lỗi.

### 3.4.3 Quy tắc nghiệp vụ ở API
- docs/07 §3.

## 3.5 Thiết kế giao diện

### 3.5.1 Nguyên tắc và sơ đồ trang
- docs/08 §1–2: nguyên tắc, sitemap; địa chỉ cũ tự chuyển hướng.

### 3.5.2 Bố cục và luồng chính
- docs/08 §3–4: một thanh bên duy nhất, ô chọn Không gian làm phạm vi (`?space=`); 6 luồng chính.

### 3.5.3 Hệ thống thiết kế
- docs/08 §5: bảng màu sáng/tối, phông Noto Sans, 14 component dùng chung; khả năng truy cập và phím tắt (docs/08 §7).

### 3.5.4 Các màn hình chính
- docs/08 §6: mô tả chức năng từng màn hình; ảnh chụp đặt ở Chương 4 để không trùng.

### 3.5.5 Quá trình thay đổi thiết kế
- docs/08 §8–9: từ wireframe Figma (lưới Dashboard, Kanban riêng) tới một thanh bên và QD-30; nêu lý do mỗi lần đổi. Cho thấy thiết kế có đánh giá và sửa, không làm một lần.

---

*Chương trước: [ch2_analysis.md](ch2_analysis.md) · Chương tiếp theo: [ch4_implementation.md](ch4_implementation.md)*
