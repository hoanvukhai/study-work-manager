# GĐ9 — Vòng Tri–Hành, Đợt 1 (lõi L1–L8 + mở rộng bậc A)

> Ngày: 31/10 → 01/11/2026 · Đặc tả gốc: [`spec/`](../spec/README.md) · Hướng dẫn: [docs/14](../docs/14_Huong_Dan_Su_Dung.md) · Kiểm thử: [docs/15](../docs/15_Kiem_Thu_Thu_Cong.md)

---

## 1. Tóm tắt một đoạn

Đã xây xong **toàn bộ lõi của hướng "Tri Hành"** (8 chức năng L1–L8) và **8 mục mở rộng bậc A** theo đặc tả. Đã commit trên máy, **chưa push**. Máy kiểm đã đạt: **183 unit + 212 test API = 395 test xanh**, bản build backend và frontend đều chạy được, và các luồng chính đã tự xem trên trình duyệt. Chưa làm: mở rộng bậc B, C (xem mục 6) và **kiểm thử thủ công toàn diện** (việc của chúng ta, xem docs/15).

## 2. Đã làm (đối chiếu với spec)

| Mục | Nội dung | Trạng thái |
|---|---|---|
| Migration 13 | `reflections`, 2 loại liên kết `SPAWNED_FROM`/`LEARNED_FROM`, `reflect_pref`, `label`, 3 `CHECK` | ✅ |
| **L1** Đúc kết | Khung "Bạn rút ra gì?", ghi vào ghi chú gốc/khác/mới, bỏ qua, để sau, hoàn tác 10 phút, 3 tầng tuỳ chọn, luật "đáng đúc kết" kèm lý do | ✅ |
| **L2** Áp dụng | Tạo việc từ ghi chú (đoạn bôi đen / dòng hiện tại), khối Áp dụng + tiến độ, luật nối 2 loại liên kết | ✅ |
| **L3** Hàng chờ | API + thẻ Tổng quan + mục "Đúc kết tuần" + huy hiệu Sidebar | ✅ |
| **L4** Chỉ số | Khối `loop` trong báo cáo tuần + thẻ "Vòng Tri–Hành tuần này" | ✅ |
| **L5** Ôn nhanh | `GET /study/due?noteIds=` + thẻ "Ôn nhanh trước khi làm" | ✅ |
| **L6** Nhắc | `REFLECT_EVENT` (sau sự kiện), `REFLECT_WEEKLY` (tối Chủ nhật); bấm thông báo mở thẳng khung đúc kết | ✅ |
| **L7** Lăng kính + bản đồ | Tất cả/Làm/Học, chip huy hiệu, cạnh tím/xanh lá có mũi tên, "Chỉ vòng Tri–Hành" | ✅ |
| **L8** Nhận diện | Tên Tri Hành, nhóm Làm/Học/Đúc kết, mẫu "Học một kỹ năng mới", dữ liệu mẫu Docker + Họp GVHD | ✅ |
| A1 | Tạo việc hàng loạt từ `- [ ]` (một transaction, nối tiếp tuỳ chọn) | ✅ (thiếu 2 phần phụ, xem 4) |
| A2 | Kho tri thức (`/library`) | ✅ |
| A3 | Nhật ký bài học (`/reflections`) + xuất Markdown | ✅ |
| A4 | Nhãn "vì sao nối" cho liên kết | ✅ |
| A5 | Thống kê vòng lặp cho Admin (chỉ số đếm) | ✅ |
| A6 | Hướng dẫn lần đầu | ✅ |
| A7 | Kanban giữ thứ tự kéo thả (migration 14) | ✅ |
| A8 | Thêm nhanh bằng câu tiếng Việt thường | ✅ |

**Số liệu:** 13 bảng · 10 enum · 14 migration · 16 `CHECK` · 73 endpoint · 6 loại liên kết · 11 thuật toán tự cài.

## 3. Bằng chứng

- `npm test` → 17 bộ, **183** đạt. `npm run test:e2e` → 19 bộ, **212** đạt (trên PostgreSQL thật).
- `next build` thành công (22 trang), `nest build` + `node dist/main.js` mở được `/api/docs`.
- Đã tự thao tác trên trình duyệt: đăng nhập → đúc kết một việc → toast có Hoàn tác/Mở ghi chú → ghi chú có bài học + thẻ ôn mới → tạo việc từ ghi chú (Áp dụng 2/4) → báo cáo tuần (100%) → bản đồ vòng lặp → lăng kính Học → thêm nhanh có chip xem trước → Kho tri thức → Kanban kéo thả hiện toast mời đúc kết.

## 4. Quyết định tôi tự đưa ra (bạn có thể đổi) và chỗ lệch spec

| # | Quyết định / lệch | Lý do |
|---|---|---|
| 1 | **A8 phân tích câu ở máy chủ** (một bản duy nhất, có 24 unit test); giao diện chỉ gọi `/planning/quick-add/preview` để hiện chip | Spec định viết hai bản (backend + frontend). Hai bản dễ lệch nhau; một bản dễ test và dễ giải thích |
| 2 | **Kanban thả thẻ đi qua `PATCH /views/kanban/move`** (không gọi `PATCH /objects` trực tiếp nữa) | Phát hiện lỗi: `KanbanBoard` cũ gọi API thô nên phản hồi `reflection` không bao giờ tới giao diện → toast mời đúc kết **sẽ không bao giờ hiện** trên Kanban. Sửa cùng lúc với A7 |
| 3 | Không làm **A1b** (tick `- [x]` tự động trong ghi chú khi việc xong) và **chip trong chế độ Xem** của Markdown | Rủi ro sửa nội dung người dùng; khối *Áp dụng* đã cho thấy tiến độ từng dòng. Để lại bậc B nếu muốn |
| 4 | Ô thêm nhanh **chưa** có `Shift+Enter` mở biểu mẫu đầy đủ và **chưa** nằm trong `Ctrl+K` | Giảm phạm vi; chỉ ở Tổng quan |
| 5 | Sửa **bố cục bản đồ**: thêm trọng lực + giới hạn tầm lực đẩy | Dữ liệu mới có nhiều cụm rời nhau, bố cục cũ đẩy các cụm ra tận biên (thu nhỏ 10%) |
| 6 | Cạnh Áp dụng/Đúc kết vẽ **cong về hai phía** khi cùng một cặp | Hai cạnh ngược chiều chồng lên nhau, không phân biệt được mũi tên |
| 7 | Hộp thoại mới nổi **trên** khung chi tiết (`z-index` 1300) và **Esc** chỉ đóng hộp thoại, không đóng luôn khung phía sau | Lỗi thấy khi chạy thật |
| 8 | Hàng chờ giới hạn **500 ứng viên** xét mỗi lần, Kho tri thức **1.000 mục** | Bảo vệ hiệu năng; chưa đo thực tế với dữ liệu lớn |
| 9 | Chưa viết `test/loop-perf.e2e-spec.ts` (đo hiệu năng, spec/07 §3) | Để làm cùng đợt kiểm thử |
| 10 | Chưa có Playwright (B6) | Bậc B |

## 5. Lỗi đã gặp và cách xử lý (cho mục "khó khăn" của báo cáo)

| Lỗi | Nguyên nhân | Xử lý |
|---|---|---|
| Backend build xong nhưng không chạy (lần 1 ngày 31/10, lặp lại với DTO mới) | Plugin Swagger của Nest sinh `require` đường dẫn tuyệt đối khi DTO có kiểu lồng nhau (`X \| null`, `X[]`) | Khai báo rõ `@ApiProperty({ type: () => … })`. **Test xanh không bắt được**; vì vậy luôn chạy `node dist/main.js` (DoD) |
| Toast đúc kết không bao giờ hiện trên Kanban | `KanbanBoard` gọi API thô, bỏ qua phản hồi | Đổi sang endpoint `move` + hook có xử lý khung hỏi |
| Bản đồ bị thu nhỏ còn 10% | Lực đẩy tác động ở mọi khoảng cách, nhiều cụm rời nhau | Giới hạn tầm lực đẩy + tăng trọng lực |
| Hộp thoại "Tạo việc" nằm sau khung chi tiết | Cùng `z-index` 1000 | Thêm thuộc tính `zIndex` cho `Dialog` |
| Giao diện Next hỏng sau khi chạy `next build` rồi `next dev` | Hai chế độ dùng chung thư mục `.next` | Tắt dev, xoá `.next`, bật lại |
| `prisma generate` báo lỗi | Backend đang chạy giữ khoá file engine (Windows) | Tắt backend trước khi sinh lại |

## 6. Chưa làm (đúng thứ tự bạn đặt: xem/test → sửa theo ý bạn → mở rộng → báo cáo)

- **Mở rộng bậc B** ([spec/06](../spec/06_Mo_Rong.md)): B1 trợ lý AI có duyệt, B2 PWA + thông báo đẩy, B3 tệp đính kèm, B4 gợi ý xếp lịch, B5 email, B6 test giao diện Playwright, B7 nhập Markdown/Obsidian.
- **Bậc C:** cộng tác nhóm (C1), thuộc tính tuỳ biến, 2FA/cookie HttpOnly, FSRS, hỏi đáp trên dữ liệu, ngoại tuyến.
- **Kiểm thử thủ công** (docs/15 §3): đặc biệt **điện thoại 390 px**, **chế độ sáng**, bôi đen trong ô soạn, luồng "Ghi chú khác/Ghi chú mới" của khung đúc kết, nút tạo ở hướng dẫn lần đầu, tải Markdown, sửa nhãn liên kết.
- **Tài liệu cũ chưa viết lại theo hướng mới:** `docs/01, 03, 04, 05, 08` và sơ đồ draw.io (ERD, Domain Model vẫn bản cũ); `report/drafts/*` vẫn là khung trống. Đã có: `docs/02` (nhóm FR-LOOP), `docs/06/07/10` (sinh tự động), `docs/09`, `docs/12` (số liệu), `docs/14`, `docs/15`, README.
- **Việc của bạn:** push lên GitHub (tôi không push), tra trùng tên "Tri Hành", có ngày nộp quyển chính xác thì báo để chỉnh lịch, gửi mail tuần (nội dung ở [spec/08 §6](../spec/08_Lo_Trinh_Va_Tai_Lieu.md)).

## 7. Đề xuất bước kế tiếp

1. Bạn đọc [docs/14](../docs/14_Huong_Dan_Su_Dung.md) (10 phút) rồi chạy checklist [docs/15 §3](../docs/15_Kiem_Thu_Thu_Cong.md) cùng Gemini; ghi lỗi vào `plan/01`.
2. Gửi tôi danh sách lỗi và những chỗ bạn muốn đổi (câu chữ, luật "đáng đúc kết", màu, bố cục…).
3. Tôi sửa, rồi làm tiếp bậc B theo thứ tự: B6 (test giao diện) → B1 (AI có duyệt) → B2 → B3 → B4 → B7 → B5, mỗi mục một commit.
4. Từ 15/11 chỉ sửa lỗi và viết báo cáo; đóng băng tính năng 30/11 (lịch ở [spec/08](../spec/08_Lo_Trinh_Va_Tai_Lieu.md)).
