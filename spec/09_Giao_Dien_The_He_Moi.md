# 09 — Giao diện thế hệ mới (thay thế spec/05 phần điều hướng và bố cục)

> Ngày: 01/11/2026 · Trạng thái: **đã hiện thực** (giai đoạn 1–2) · Gốc: [design/Phan_Tich_UX_Va_Huong_Thiet_Ke_Lai.md](../design/Phan_Tich_UX_Va_Huong_Thiet_Ke_Lai.md) · Bản mẫu: [design/prototype](../design/prototype/tri-hanh-giao-dien-moi.html)

> **Từ 02/11/2026:** §2 (điều hướng) và §3 (Hôm nay) sẽ được thay bằng [spec/10](10_Khong_Gian_Hai_Module.md) khi code xong. Các mục còn lại vẫn áp dụng.

Chỉ đổi **lớp giao diện**. Backend, CSDL và 448 test backend giữ nguyên (thêm 2 hành vi nhỏ ở §8).

## 1. Nguyên tắc (dùng để quyết định mọi chi tiết)

1. Mỗi khái niệm một chỗ. 2. Vòng Tri–Hành là xương sống điều hướng. 3. Màn nào cũng trả lời "làm gì tiếp theo". 4. Ghi chú là tài liệu, việc là thẻ. 5. Hiện dần (thuộc tính ít dùng nằm sau nút). 6. Dùng lời người dùng, không dùng lời CSDL. 7. Một bộ thành phần, một kiểu ngày giờ, một kiểu lưu (tự lưu).

## 2. Điều hướng

| Mục | Đường dẫn | Chứa |
|---|---|---|
| Hôm nay | `/` | việc hôm nay + lịch hôm nay · chờ đúc kết · ôn tập · ghi chú đang áp dụng |
| Việc | `/tasks?view=list\|board\|cal` | Danh sách (nhóm theo hạn) · Bảng (Kanban) · Lịch |
| Ghi chú | `/notes?view=cards\|map`, `/notes/[id]` | Thẻ (Kho tri thức) · Bản đồ · trang ghi chú riêng |
| Ôn tập | `/review` | phiên ôn thẻ, chuỗi ngày học, đồng hồ tập trung |
| Đúc kết | `/reflect?view=week\|journal` | Báo cáo tuần + vòng Tri–Hành · Nhật ký bài học |
| Không gian | `/spaces/[id]?tab=overview\|tasks\|notes\|activity` | tổng quan · việc · ghi chú · hoạt động (chỉ Không gian chung) |
| Cài đặt | `/settings?tab=account\|notifications\|connect\|data\|security` | tài khoản · thông báo · kết nối · dữ liệu (kèm Lưu trữ, Thùng rác) · bảo mật |

Thanh bên: nút **＋ Thêm** → 5 mục → danh sách Không gian → Cài đặt. Điện thoại: `Hôm nay · Việc · ＋ · Ghi chú · Đúc kết`.
Cách xem (`view`, `tab`) lưu trên URL nên tải lại hoặc gửi liên kết vẫn giữ nguyên.

**Đường dẫn cũ** (`/kanban`, `/calendar`, `/library`, `/graph`, `/reports`, `/reflections`, `/study`, `/profile`, `/inbox`, `/archive`, `/trash`, `/overview-old`, `/spaces/[id]/classic`) vẫn mở được nhưng không còn trên menu; sẽ xoá sau khi người dùng test xong. Liên kết trong thông báo/email (`/?open=<id>`, `/reports#duc-ket`) vẫn đúng.

## 3. Hôm nay
Chỉ các khối dẫn tới hành động: Hôm nay làm gì (TodayPlan) · Lịch hôm nay · Chờ đúc kết · Ôn tập (khi có thẻ đến hạn) · Đang áp dụng (ghi chú có việc sinh ra). Thêm: lời mời, việc được giao, giới thiệu lần đầu. Bỏ: lời chào to, 5 ô số, 2 thẻ dẫn đường, lưới Không gian, "Công việc gần đây", mẹo.

## 4. Trang ghi chú `/notes/[id]`
- Tiêu đề lớn, **tự lưu sau 800 ms** (và khi rời trang); trạng thái "Đang lưu… / ● Đã lưu / Chưa lưu được".
- Chế độ **Xem / Soạn** (mặc định Xem khi đã có nội dung). Bôi đen (hoặc chọn trong ô soạn) → nút nổi **＋ Tạo việc** mở `SpawnDialog`.
- Cột phải "Vòng Tri–Hành": Áp dụng (việc đã sinh + tiến độ), Bài học, Thẻ ôn, Tệp. Quan hệ của ghi chú chỉ hiện ở đây.
- Người chỉ xem (C1) chỉ đọc.

## 5. Khung chi tiết của Việc/Sự kiện (ngăn kéo)
Giữ `ObjectDetailDrawer` nhưng đổi cách lưu: **tự lưu 800 ms sau khi ngừng sửa**, lưu nốt khi đóng; bỏ nút "Lưu thay đổi"; nút cuối là **Xong**; trạng thái "Đang lưu…/● Đã lưu". Ngày giờ dùng `DateTimeInput`.

## 6. ＋ Thêm (`CaptureProvider`)
Một hộp duy nhất (nút ＋, phím C, ＋ ở Việc/Ghi chú/Không gian). Chọn loại (Việc/Ghi chú/Sự kiện/Tài liệu) và gõ. Với **Việc**: gọi `POST /planning/quick-add/preview` (chờ 300 ms) rồi **điền sẵn các ô Hạn, Không gian, Ưu tiên, Ước lượng**; ô nào người dùng đã tự chỉnh thì không bị ghi đè. Tạo Ghi chú thì chuyển sang `/notes/[id]`.

## 7. Thành phần dùng chung
`PageHead`, `ViewTabs` (+ `useViewParam`), `DateTimeInput` (gõ `06/11/2026 17:00`, `6/11 17h`, hoặc chọn từ lịch; 24 giờ), `lib/datetime`: `formatDue` ("T3 03/11 · 10:04"), `relativeDue` ("mai", "còn 2 ngày", "quá hạn 1 ngày"), `dueGroup`, `formatMinutes`. Phông **Be Vietnam Pro**. Từ chuẩn: Việc · Sự kiện · Ghi chú · Tài liệu · Không gian · Đúc kết · Bài học · Thẻ ôn · Chưa xếp · Lưu trữ · Thùng rác.

## 8. Hành vi backend đi kèm
1. **A1b (mặc định bật):** việc sinh từ dòng `- [ ] X` xong → dòng thành `- [x] X`; mở lại → bỏ tick. Chỉ sửa khi khớp **đúng một** dòng (`syncChecklistLine`).
2. **Thẻ ôn tự thêm/cập nhật** khi lưu ghi chú. Việc **xoá** thẻ vẫn chỉ qua "Đồng bộ" (tránh mất lịch sử ôn).

## 9. Chưa làm
Xoá hẳn các trang cũ · khung xem nhanh riêng cho Việc (hiện dùng ngăn kéo tự lưu) · chip trạng thái sống ngay trên dòng checklist ở chế độ Xem · cột phải ghi chú gọn lại trên điện thoại · rà điện thoại từng màn · cập nhật docs/14, 15 chi tiết theo menu mới (đã có bảng chuyển đổi ở docs/14).

## 10. Kiểm thử
Playwright P1–P15 (`frontend/e2e`), e2e backend `auto-sync.e2e-spec.ts` (E-SP-20, E-ST-20), unit `checklist-sync.spec.ts` (U-CL-04/05).
