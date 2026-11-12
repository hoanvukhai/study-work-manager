# Chương 4 — Xây dựng, kiểm thử và triển khai

> **Nguồn:** [docs/09](../../docs/09_Implementation.md) · [docs/10](../../docs/10_Testing.md) · [docs/11](../../docs/11_Deployment.md) · [docs/15](../../docs/15_Kiem_Thu_Thu_Cong.md) · [spec/07](../../spec/07_Kiem_Thu_Va_Danh_Gia.md)
> **Trạng thái:** ⬜ Chưa viết — dàn ý cập nhật 12/11/2026
> **Độ dài gợi ý:** 15–20 trang. **Chạy lại toàn bộ kiểm thử trước khi chép số liệu** (lần chạy đầy đủ gần nhất 31/10).

---

## 4.1 Công nghệ và môi trường phát triển

- Bảng công nghệ, phiên bản, vai trò (docs/09 §1); môi trường phát triển và lệnh chạy (docs/11 §2).

## 4.2 Xây dựng backend

### 4.2.1 Cấu trúc mã
- Cây thư mục `backend/src/` rút gọn (docs/09 §2): mỗi module một thư mục controller, service, DTO, test.

### 4.2.2 Xác thực và phân quyền
- Luồng đăng nhập: bcrypt so mật khẩu → đếm lần sai, khoá tạm → cấp JWT; Guard đọc JWT ở mọi API.
- `AccessService`: lấy vai trò của người dùng trong Không gian, lọc dữ liệu theo vai trò (VR1 → VR9 ở spec/06). Kèm một đoạn mã ngắn (10–15 dòng).

### 4.2.3 Thuật toán tự cài đặt
- docs/09 §4 có 11 thuật toán. Chọn 4–5, mỗi cái trình bày: bài toán → cách làm → độ phức tạp → test chứng minh:
  - cấm vòng phụ thuộc (tìm kiếm theo chiều sâu trên đồ thị `DEPENDS_ON`);
  - chấm điểm gợi ý «Hôm nay làm gì?» kèm lý do;
  - SM-2 (đã trình bày lý thuyết ở 2.1.3, ở đây chỉ chỗ cài và test);
  - luật «đáng đúc kết» có lý do;
  - thứ hạng Kanban bằng số thực (chèn giữa hai thẻ không phải đánh số lại);
  - tách câu tiếng Việt khi thêm nhanh (`Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h`).

### 4.2.4 Tác vụ nền và thông báo
- Bộ quét định kỳ (nhắc hạn, bản tin sáng, sinh lần lặp, nhắc đúc kết), chống trùng bằng khoá duy nhất `(user_id, dedupe_key)`; thông báo đẩy Web Push; email qua SMTP.

## 4.3 Xây dựng frontend

### 4.3.1 Cấu trúc mã
- docs/09 §3: App Router, nhóm `(dashboard)`, TanStack Query cho dữ liệu máy chủ, CSS Modules, phạm vi Không gian qua tham số `?space=`.

### 4.3.2 Các màn hình chính
- Ảnh chụp bản sau QD-30 (danh sách ở docs/08 §10 và docs/12 §5), lưu ở `images/ch4/`: Hôm nay; trang Không gian dạng thẻ; thanh bên; Việc (Danh sách, Bảng); khung chi tiết; ghi chú (tạo việc từ dòng chọn); hộp đúc kết; Ôn tập; bản đồ tri thức; Đúc kết tuần; Quản trị. Mỗi ảnh 2–3 câu mô tả và chỉ ra yêu cầu nó đáp ứng.

## 4.4 Kiểm thử

### 4.4.1 Chiến lược
- docs/10 §1: unit cho hàm thuần (thuật toán, múi giờ), API tích hợp chạy trên PostgreSQL thật, Playwright cho luồng giao diện, checklist thủ công.

### 4.4.2 Kết quả kiểm thử tự động
- Số ca hiện có: **197 unit, 244 API tích hợp, 31 Playwright** (docs/12 §1). Sau khi chạy lại, ghi bảng: loại test, số ca, số đạt, thời gian chạy, ngày chạy (docs/10 sinh lại bằng `tools/gen_docs.py`).

### 4.4.3 Các nhóm kiểm thử quan trọng
- docs/10 §3: cách ly dữ liệu giữa người dùng và giữa thành viên (`collab.e2e-spec.ts`), ràng buộc CSDL, quyền quản trị viên không đọc được nội dung, thuật toán.

### 4.4.4 Kiểm thử thủ công
- Checklist docs/15 (M-01 → M-105): tổng hợp số mục đã kiểm, số đạt; liệt kê lỗi tìm thấy và cách sửa (plan/05).

### 4.4.5 Đánh giá với người dùng (nếu làm)
- Đo hiệu năng (spec/07 §3) và khảo sát SUS (spec/07 §6; thang SUS của Brooke, 1996): số người tham gia, điểm trung bình, nhận xét chính.

## 4.5 Triển khai

### 4.5.1 Triển khai bằng Docker Compose
- docs/11 §3–4: ba dịch vụ `db`, `backend`, `frontend`, hai volume `pgdata`, `uploads`; migration tự chạy khi khởi động; biến môi trường. Hình `04_Kien_Truc_Trien_Khai.png` (đã dùng ở 3.1.1, ở đây chỉ nhắc lại).

### 4.5.2 Đưa lên mạng, sao lưu và khôi phục
- docs/11 §5–7: reverse proxy HTTPS, danh sách kiểm tra trước khi đưa lên mạng, sao lưu `pg_dump` và tệp đính kèm, khôi phục.

### 4.5.3 Hạn chế khi vận hành
- docs/11 §8 (bộ quét nền chạy trong tiến trình API nên chỉ chạy một bản backend...).

---

*Chương trước: [ch3_design.md](ch3_design.md) · Chương tiếp theo: [ch5_conclusion.md](ch5_conclusion.md)*
