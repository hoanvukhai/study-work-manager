# spec/ — Đặc tả "Tri Hành": vòng lặp Học ⇄ Làm

> Viết ngày: 31/10/2026 · Phiên bản: **1.0 (dùng để code)**
> Đề tài chính thức (giữ nguyên): *Hệ thống quản lý học tập và công việc cá nhân*
> Tên sản phẩm: **Tri Hành** — khẩu hiệu *"Biết để làm, làm để biết."* (xem [01 §1](01_Tam_Nhin_Va_Nguyen_Tac.md#1-tên-và-định-vị))

---

## 1. Thư mục này là gì

Bộ đặc tả cho hướng đi mới của dự án: biến ba trụ (Kế hoạch – Học tập – Tri thức) thành **một vòng lặp khép kín**, trong đó *kiến thức được chia thành việc để làm*, *việc làm xong được đúc kết lại thành kiến thức*, và *kiến thức được ôn đúng lúc sắp cần dùng*.

**Thứ tự ưu tiên khi có mâu thuẫn:**

```
spec/  >  mã nguồn hiện có  >  docs/ (01–13)  >  report/
```

- Khi code: **làm theo spec/**. Chỗ nào docs/ nói khác thì ghi lại để sửa docs sau (danh sách ở [08 §4](08_Lo_Trinh_Va_Tai_Lieu.md#4-sửa-tài-liệu-và-báo-cáo-sau-khi-code)).
- Spec không nhắc tới → giữ nguyên như hiện tại (mã nguồn + docs cũ).
- `plan/` vẫn là sổ tay hằng ngày (nhật ký, quyết định, việc cần làm).
- Khi viết báo cáo: lấy spec/ làm khung, docs/ chỉ là tư liệu.

## 2. Mục lục

| File | Nội dung | Đọc khi |
|---|---|---|
| [01_Tam_Nhin_Va_Nguyen_Tac.md](01_Tam_Nhin_Va_Nguyen_Tac.md) | Tên, định vị, vòng Tri–Hành, thuật ngữ, nguyên tắc, phạm vi, quyết định mới QD-18…29, cơ sở lý thuyết | Cần hiểu "vì sao" |
| [02_Mo_Hinh_Du_Lieu.md](02_Mo_Hinh_Du_Lieu.md) | Thay đổi CSDL: enum, cột, bảng `reflections`, CHECK, ma trận liên kết, migration 13, seed | Code migration / backend |
| [03_Vong_Lap_Loi.md](03_Vong_Lap_Loi.md) | 8 chức năng lõi L1–L8: luồng, luật, hàm thuần, trường hợp biên, tiêu chí nghiệm thu | Code nghiệp vụ |
| [04_API.md](04_API.md) | Endpoint mới và endpoint đổi: request, response, lỗi | Code controller / `lib/*-api.ts` |
| [05_Giao_Dien.md](05_Giao_Dien.md) | Điều hướng, màn hình, component, wireframe, câu chữ | Code frontend |
| [06_Mo_Rong.md](06_Mo_Rong.md) | Mở rộng bậc A (nên làm), B (chọn làm), C (hướng phát triển) | Sau khi lõi xong |
| [07_Kiem_Thu_Va_Danh_Gia.md](07_Kiem_Thu_Va_Danh_Gia.md) | Unit/e2e test, checklist thủ công, kịch bản demo, khảo sát người dùng (SUS) | Test và chuẩn bị bảo vệ |
| [08_Lo_Trinh_Va_Tai_Lieu.md](08_Lo_Trinh_Va_Tai_Lieu.md) | Lịch theo đợt, điều kiện "xong", sửa docs/báo cáo, rủi ro | Lên kế hoạch |
| [09_Giao_Dien_The_He_Moi.md](09_Giao_Dien_The_He_Moi.md) | Giao diện mới (5 mục, ＋ Thêm, trang ghi chú, tự lưu) — **thay spec/05 phần điều hướng**; §2–3 bị 10 thay | Code frontend |
| [10_Khong_Gian_Hai_Module.md](10_Khong_Gian_Hai_Module.md) | Tổ chức lại kiểu Firebase: Không gian ở ngoài, hai module Công việc và Học tập, bật tắt chức năng, môn học, thời khoá biểu, điểm, cần học — **phần môn học, thời khoá biểu, điểm đã gỡ theo QD-30 (08/11)** | Đã hiện thực, một phần hết hiệu lực |

## 3. Quy ước mã

| Mã | Nghĩa | Ở đâu |
|---|---|---|
| `FR-LOOP-xx` | Yêu cầu chức năng của vòng lặp | 03 (mỗi chức năng), bảng tổng ở §4 dưới đây |
| `BR-LOOP-xx` | Luật nghiệp vụ | 03 |
| `NFR-LOOP-xx` | Yêu cầu phi chức năng | 03 §0 |
| `L1`…`L8` | Chức năng lõi | 03 |
| `A1`…, `B1`…, `C1`… | Mở rộng bậc A/B/C | 06 |
| `U-xx-nn`, `E-xx-nn`, `M-nn` | Unit test, e2e test, kiểm thử thủ công | 07 |
| `QD-18`… | Quyết định thiết kế mới (nối tiếp `plan/02`) | 01 §7 |
| Must / Should / Could | Mức ưu tiên (MoSCoW) như `docs/02` | khắp nơi |

## 4. Bảng truy vết (yêu cầu → chức năng → API → màn hình → test)

| Yêu cầu | Ưu tiên | Chức năng | API chính | Giao diện | Test |
|---|---|---|---|---|---|
| FR-LOOP-01 Hỏi "Bạn rút ra gì?" khi việc đáng đúc kết vừa xong | Must | L1 | `PATCH /objects/:id` (trường `reflection`) | `ReflectDialog`, toast Kanban | U-RF-*, E-RF-01/02/11/12 |
| FR-LOOP-02 Ghi bài học vào ghi chú gốc / khác / mới; bỏ qua; để sau | Must | L1 | `POST /loop/reflections` | `ReflectDialog` | E-RF-03…06 |
| FR-LOOP-03 Bài học chèn vào mục "Bài học thực hành"; `[[ ]]` và `::` hoạt động | Must | L1 | (như trên) | `MarkdownView` | U-LS-*, E-RF-03 |
| FR-LOOP-04 Lưu nhật ký đúc kết + liên kết "Rút ra từ" | Must | L1 | (như trên) | `LoopSection` | E-RF-03 |
| FR-LOOP-05 Đúc kết thủ công bất kỳ lúc nào (Việc/Sự kiện/Tài liệu) | Should | L1 | `POST /loop/reflections` (`source: MANUAL`) | `LoopSection` | E-RF-12 |
| FR-LOOP-06 Hoàn tác đúc kết trong 10 phút | Should | L1 | `POST /loop/reflections/:id/undo` | Toast "Hoàn tác" | U-LS-06…08, E-RF-07 |
| FR-LOOP-07 Tuỳ chọn nhắc: theo mục, theo Không gian, theo tài khoản | Should | L1 | `PATCH /objects/:id`, `PATCH /spaces/:id`, `PATCH /notifications/settings` | Drawer, `SpaceSettingsDialog`, `NotificationSettingsCard` | U-RF-*, E-RF-10/11 |
| FR-LOOP-08 Hàng chờ đúc kết 30 ngày | Must | L3 | `GET /loop/reflections/pending` | Thẻ Tổng quan, Báo cáo tuần, huy hiệu Sidebar | E-RF-09 |
| FR-LOOP-09 Tạo việc/sự kiện từ ghi chú (giữ ghi chú, lưu đoạn trích) | Must | L2 | `POST /loop/spawn` | `SpawnDialog` | U-SP-*, E-SP-01…04 |
| FR-LOOP-10 Ghi chú hiện việc đã sinh + tiến độ áp dụng; việc hiện ghi chú gốc + bài học | Must | L2 | `GET /loop/objects/:id` | `LoopSection` | E-SP-05 |
| FR-LOOP-11 Chỉ số vòng lặp trong Báo cáo tuần | Must | L4 | `GET /reports/weekly` (khối `loop`) | `LoopReportCard` | U-RP-*, E-RP-01/02 |
| FR-LOOP-12 Nhắc đúc kết sau sự kiện và cuối tuần | Should | L6 | (bộ quét thông báo) | Chuông thông báo | E-NT-01…04 |
| FR-LOOP-13 Lăng kính Làm / Học trong Không gian | Should | L7 | `GET /loop/badges` | Trang Space | E-SP-06, M-14 |
| FR-LOOP-14 Bản đồ hiện 2 loại liên kết vòng lặp, lọc "chỉ vòng Tri–Hành" | Should | L7 | `GET /knowledge/graph` | `GraphView` | M-16 |
| FR-LOOP-15 Ôn nhanh thẻ của ghi chú gốc trước khi làm việc sắp hạn | Should | L5 | `GET /study/due?noteIds=` | `QuickReviewCard` | E-ST-01 |
| FR-LOOP-16 Mẫu "Học một kỹ năng mới" + dữ liệu mẫu minh hoạ vòng lặp | Should | L8 | `POST /spaces/from-template` | `CreateSpaceModal` | E-TP-01 |
| FR-LOOP-17 Tên sản phẩm, khẩu hiệu, điều hướng nhóm Làm / Học / Đúc kết | Could | L8 | — | Sidebar, đăng nhập | M-20 |
| FR-LOOP-18 Luật nối cho 2 loại liên kết mới | Must | L2 | `POST /relations` | Drawer | E-SP-04 |

## 5. Trạng thái thực hiện

Đánh dấu `[x]` khi xong (code + test + tài liệu sinh tự động chạy lại). Chi tiết lịch ở [08](08_Lo_Trinh_Va_Tai_Lieu.md).

**Lõi (bắt buộc)** — ✅ xong 01/11/2026 (xem [progress/GD9](../progress/GD9_Vong_Tri_Hanh_Dot_1.md))
- [x] Migration 13 + schema (02)
- [x] L1 Đúc kết (Hành → Tri)
- [x] L2 Áp dụng: tạo việc từ ghi chú (Tri → Hành)
- [x] L3 Hàng chờ đúc kết
- [x] L4 Chỉ số vòng lặp trong Báo cáo tuần
- [x] L5 Ôn nhanh trước khi làm (Nhớ → Hành)
- [x] L6 Nhắc đúc kết bằng thông báo
- [x] L7 Lăng kính Làm/Học + bản đồ vòng lặp
- [x] L8 Nhận diện, điều hướng, mẫu, dữ liệu mẫu

**Mở rộng bậc A (nên làm)** — ✅ xong 01/11/2026: A1 checklist → việc (chưa có A1b: tự tick `- [x]`, và chip trong chế độ Xem) · A2 Kho tri thức · A3 Nhật ký bài học · A4 Nhãn liên kết · A5 Thống kê Admin · A6 Hướng dẫn lần đầu · A7 Kanban giữ thứ tự · A8 Thêm nhanh bằng câu thường (phân tích ở máy chủ, không có bản sao ở frontend)

**Mở rộng bậc B (làm dần)** — ✅ xong 01/11/2026 trừ B6 (cần tải Chromium): B1, B2, B3, B4, B5, B7; kèm C1-lite chia sẻ chỉ xem (xem [progress/GD9_Dot_2_Bac_B.md](../progress/GD9_Dot_2_Bac_B.md)) — B1 Trợ lý AI có duyệt · B2 PWA + thông báo đẩy · B3 Tệp đính kèm · B4 Gợi ý xếp lịch · B5 Email · B6 Test giao diện Playwright (✅ 31/10: `frontend/e2e`, 6 luồng P1–P6, chạy `npm run test:e2e`) · B7 Nhập Markdown/Obsidian

**Mở rộng bậc C (lớn — làm sau cùng nếu còn thời gian)** — C1 Cộng tác nhóm (✅ 31/10/2026, bản 1: thành viên + lời mời, 3 vai trò, giao việc, bình luận `@Tên`, nhật ký hoạt động, thông báo, tự tải lại 30 giây; chưa có SSE, thẻ ôn riêng từng người, VR6 — xem [progress/GD9_Dot_3_C1.md](../progress/GD9_Dot_3_C1.md)) · C2 Thuộc tính tuỳ biến · C3 Bảo mật nâng cao · C4 FSRS · C5 Hỏi đáp trên dữ liệu của mình (AI) · C6 Dùng ngoại tuyến. Phần nào không kịp làm thì đưa vào Chương 5 (Hướng phát triển) — đặc tả đã đủ để viết.

**Tổ chức lại theo Không gian ([10](10_Khong_Gian_Hai_Module.md))** — ✅ đã hiện thực 02/11/2026 (xem [progress/GD10](../progress/GD10_Khong_Gian_Hai_Module.md))

> Quyết định ngày 31/10/2026 (bạn trả lời): theo hướng vòng lặp; dùng tên sản phẩm **Tri Hành**, giữ tên đề tài; ngày nộp chính xác chưa có (lịch ở 08 tạm giả định); **làm cả các phần mở rộng, kể cả cộng tác nhóm, làm dần theo thứ tự A → B → C**.
