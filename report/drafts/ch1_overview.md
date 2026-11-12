# Chương 1 — Tổng quan đề tài

> **Nguồn:** [docs/01](../../docs/01_Research.md) · đề cương đã nộp cho trường (không nằm trong repo) · [plan/](../../plan/)
> **Trạng thái:** ⬜ Chưa viết — dàn ý cập nhật 12/11/2026
> **Độ dài gợi ý:** 6–8 trang

<!--
  Cách viết: mỗi mục dưới đây ghi lấy ý từ đâu. Viết lại bằng lời của mình, thêm câu nối.
  Nếu đề cương đã nộp có mục nào khác cách sắp xếp ở đây, theo đề cương (hội đồng hay đối chiếu).
-->

## 1.1 Lý do chọn đề tài

- **Bối cảnh** (docs/01 §1): người học vừa học vừa làm, thông tin nằm rải ở nhiều ứng dụng.
- **Vấn đề cụ thể** (docs/01 §5, PP-01 → PP-06): chọn 3–4 vấn đề tiêu biểu, mỗi vấn đề một đoạn ngắn có ví dụ (persona Nam ở docs/01 §4 là ví dụ tốt).
- **Khoảng trống** (docs/01, đoạn «Khoảng trống đề tài nhắm tới» ở §2): mỗi ứng dụng làm tốt một khâu (việc, ghi chú, thẻ ôn) nhưng hiếm ứng dụng nối *làm → rút ra bài học → ôn → làm tiếp*. Đây là lý do có vòng Tri–Hành (OBJ-08).
- Giữ ý chính của mục lý do chọn đề tài trong đề cương để hai bản khớp nhau.

## 1.2 Mục tiêu đề tài

- Phát biểu bài toán (docs/01 §6), viết gọn còn một đoạn.
- Bảng **OBJ-01 → OBJ-10** (docs/01 §7), mỗi mục tiêu kèm vấn đề PP mà nó giải quyết. Chương 5 đánh giá lại theo đúng bảng này.

## 1.3 Đối tượng và phạm vi

### 1.3.1 Đối tượng nghiên cứu
- Cách tổ chức việc và tri thức cá nhân; học từ trải nghiệm (đúc kết); ôn tập ngắt quãng; xây dựng ứng dụng web nhiều tầng.

### 1.3.2 Đối tượng sử dụng
- Nhóm người dùng (docs/01 §3) và ba persona (docs/01 §4): mỗi persona tóm 2–3 câu, bản đầy đủ để phụ lục.

### 1.3.3 Phạm vi thực hiện
- «Thực hiện» và «Không thực hiện» (docs/01 §8).
- Nêu rõ **QD-30**: không làm quản lý học vụ của trường (môn học, thời khoá biểu, điểm) và lý do (docs/12 §3, câu hỏi đầu tiên; [plan/02](../../plan/02_Quyet_Dinh.md)).

## 1.4 Phương pháp thực hiện

- **Quy trình:** khảo sát ứng dụng và người dùng → yêu cầu → thiết kế → làm theo từng đợt → kiểm thử, sửa theo phản hồi ([plan/03](../../plan/03_Lo_Trinh.md), nhật ký [plan/05](../../plan/05_Nhat_Ky.md)).
- **Quyết định có đánh số:** mỗi lần thêm, bỏ hay đổi hướng đều ghi lý do (plan/02, spec/01 §7). Đây là cơ sở trả lời câu hỏi «vì sao làm thế này».
- **Kiểm thử nhiều tầng:** unit cho hàm thuần, API tích hợp trên PostgreSQL thật, Playwright cho giao diện, checklist thủ công (docs/10, docs/15).
- **Công cụ:** Git và GitHub, draw.io, Figma (wireframe giai đoạn đầu), Graphviz (sinh sơ đồ từ mã nguồn), Docker.
- Nếu trường yêu cầu khai báo việc dùng công cụ AI, ghi ở đây đúng phạm vi đã dùng.

## 1.5 Cấu trúc báo cáo

- **Chương 1 — Tổng quan:** lý do, mục tiêu, phạm vi, phương pháp.
- **Chương 2 — Cơ sở lý thuyết và phân tích yêu cầu:** học từ trải nghiệm, ôn tập ngắt quãng, khảo sát ứng dụng hiện có, yêu cầu, use case.
- **Chương 3 — Thiết kế hệ thống:** kiến trúc, mô hình nghiệp vụ, vòng Tri–Hành, cơ sở dữ liệu, API, giao diện.
- **Chương 4 — Xây dựng, kiểm thử và triển khai:** cấu trúc mã, các điểm kỹ thuật, kết quả kiểm thử, triển khai.
- **Chương 5 — Kết luận và hướng phát triển:** đánh giá theo mục tiêu, hạn chế, hướng phát triển.

---

*Chương tiếp theo: [ch2_analysis.md](ch2_analysis.md)*
