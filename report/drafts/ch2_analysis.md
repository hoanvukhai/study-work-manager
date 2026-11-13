# Chương 2 — Cơ sở lý thuyết và phân tích yêu cầu

> **Nguồn:** [spec/01 §9](../../spec/01_Tam_Nhin_Va_Nguyen_Tac.md) (cơ sở lý thuyết, bảng so sánh) · [docs/01](../../docs/01_Research.md) §2–5 · [docs/02](../../docs/02_Requirement.md) · [docs/03](../../docs/03_Functional_Analysis.md)
> **Trạng thái:** ⬜ Chưa viết — dàn ý cập nhật 12/11/2026
> **Độ dài gợi ý:** 15–20 trang. Nếu trường yêu cầu một chương cơ sở lý thuyết riêng: tách 2.1–2.2 thành chương mới, các chương sau lùi số.

---

## 2.1 Cơ sở lý thuyết

### 2.1.1 Học từ trải nghiệm và đúc kết
- Chu trình học từ trải nghiệm của **Kolb (1984)**: trải nghiệm → suy ngẫm → khái quát → thử áp dụng. Đối chiếu với vòng Tri–Hành: **Hành** (làm việc) → **Đúc kết** (hỏi «Bạn rút ra gì?») → **Tri** (bài học vào ghi chú) → **Áp dụng** (tạo việc từ ghi chú). Hình: `diagrams/exports/00_Vong_Tri_Hanh.png`.
- **Schön (1983):** suy ngẫm trong lúc làm và sau khi làm → ghi chú tay trong lúc làm, hộp đúc kết khi xong.
- **Rolfe và cộng sự (2001):** ba câu What? So what? Now what? → ba câu gợi ý trong hộp đúc kết.
- **Di Stefano và cộng sự (HBS Working Paper 14-093):** thực nghiệm cho thấy dành ít phút nhìn lại giúp làm tốt hơn. Đọc bản trên SSRN trước khi trích số liệu.

### 2.1.2 Từ ý định tới việc cụ thể
- **Gollwitzer (1999)**, *implementation intentions*: ý định có kế hoạch cụ thể dễ thành hành động hơn → chức năng Áp dụng biến một dòng ghi chú thành việc có hạn, giữ liên kết về nguồn.

### 2.1.3 Ôn tập ngắt quãng và thuật toán SM-2
- Đường cong quên (**Ebbinghaus**); hiệu ứng ôn ngắt quãng (**Cepeda và cộng sự, 2006**); ôn bằng tự kiểm tra hiệu quả hơn đọc lại (**Roediger và Karpicke, 2006**) → thẻ hỏi–đáp sinh từ dòng `Hỏi :: Đáp`.
- **SM-2 (Woźniak, 1990):** hệ số dễ EF, khoảng ôn I(1) = 1, I(2) = 6, I(n) = I(n−1) × EF, cập nhật EF theo điểm 0–5. Trình bày công thức, một ví dụ tính tay 3–4 lượt, rồi chỉ chỗ cài đặt (`backend/src/study/sm2.ts`, docs/09 §4) và unit test tương ứng. Nêu điểm điều chỉnh: giao diện có 4 nút Quên / Khó / Nhớ / Dễ, ánh xạ sang điểm q = 1 / 3 / 4 / 5; EF không xuống dưới 1,3.

### 2.1.4 Ghi chú liên kết và quản lý việc
- Ghi chú tích luỹ, liên kết hai chiều `[[ ]]` (**Ahrens, 2017**) → bản đồ tri thức, liên kết ngược.
- Bảng **Kanban** (Anderson, 2010) → góc nhìn Bảng; nhìn lại cuối tuần (**Allen, 2001**) → Đúc kết tuần.

### 2.1.5 Công nghệ sử dụng (tóm tắt)
- Mỗi công nghệ 3–5 dòng: là gì, vì sao chọn (lấy lý do ở docs/04 §4): Next.js 14 (App Router), NestJS 10, PostgreSQL 16, Prisma 5, JWT và bcrypt, TanStack Query, Docker. Phần chi tiết cách dùng để Chương 4.

## 2.2 Khảo sát các ứng dụng hiện có

- Các nhóm công cụ và hạn chế (docs/01 §2): quản lý việc, ghi chú, lịch, học tập, ôn tập.
- **Bảng so sánh tính năng** (spec/01 §9): Todoist, Notion, Obsidian, Anki, RemNote, Capacities/Anytype, Sunsama so với Tri Hành. Bảng hiện là bản nháp: mở từng ứng dụng kiểm chứng từng ô, ghi ngày kiểm tra dưới bảng.
- Kết luận khoảng trống: dùng câu kết luận an toàn ở cuối spec/01 §9, tránh khẳng định «chưa ứng dụng nào làm».

## 2.3 Người dùng và vấn đề

- Nhóm người dùng mục tiêu (docs/01 §3) và persona (docs/01 §4, tóm tắt).
- Vấn đề PP-01 → PP-06 (docs/01 §5), mỗi vấn đề nối tới mục tiêu ở Chương 1.

## 2.4 Yêu cầu chức năng

- Bảng tóm tắt theo nhóm (docs/02 §1): Xác thực; Không gian; Việc, Ghi chú, Sự kiện, Tài liệu; đặt mục vào Không gian; Liên kết; Góc nhìn; Hôm nay; Thông báo; Kế hoạch; Ôn tập; Tri thức; Quản trị; Vòng Tri–Hành; Làm nhóm; Công cụ theo Không gian (Cần học, Mốc); Tiện ích. Mỗi nhóm 2–4 dòng; danh sách FR đầy đủ để phụ lục.
- Bảng liên kết yêu cầu ↔ mục tiêu (đầu docs/02).
- Ghi rõ các FR chưa làm (FR-AUTH-11 → 13: xác thực email, huỷ phiên khi đổi mật khẩu, xoá tài khoản) để khớp với Chương 5.

## 2.5 Yêu cầu phi chức năng

- docs/02 §2: bảo mật, hiệu năng, khả dụng, riêng tư, khả năng bảo trì; quy tắc nghiệp vụ tổng quan (docs/02 §3).

## 2.6 User story

- Chọn 6–10 story tiêu biểu (docs/03 §1), có ít nhất 2 story của vòng Tri–Hành và 1 story làm nhóm.

## 2.7 Use case

### 2.7.1 Biểu đồ use case tổng quan
- Hình **`diagrams/exports/03_UseCase_Tong_Quan.png`** (10 tác nhân, 20 nhóm use case phủ UC-01 → UC-40). Muốn chỉnh bố cục thì mở `diagrams/03_UseCase_Tong_Quan.drawio` bằng draw.io. **Không dùng** `03_UseCase_00_Overview.png` (bản 03/10, thiếu vòng Tri–Hành, làm nhóm, AI).

### 2.7.2 Đặc tả use case tiêu biểu
- 5–6 UC: Đăng nhập (UC-02), Quên mật khẩu (UC-03), Tạo việc (UC-07), Đặt mục vào Không gian (UC-14), một UC Đúc kết và một UC Áp dụng (bảng UC-28 → UC-40, docs/03 §3). Các UC còn lại để phụ lục.

### 2.7.3 Sơ đồ hoạt động
- Đưa vào chương hai sơ đồ của vòng Tri–Hành: **`03_Activity_07_Ap_Dung.png`** (Áp dụng, spec/03 L2) và **`03_Activity_08_Duc_Ket.png`** (Đúc kết, spec/03 L1).
- Các sơ đồ 01 → 06 ở docs/03 §4 (đăng ký, đăng nhập, vòng đời mục, tạo việc, gỡ khỏi Không gian, thông báo) vẽ từ 03/10: mở ra soát lại trước khi dùng, hoặc để phụ lục.

---

*Chương trước: [ch1_overview.md](ch1_overview.md) · Chương tiếp theo: [ch3_design.md](ch3_design.md)*
