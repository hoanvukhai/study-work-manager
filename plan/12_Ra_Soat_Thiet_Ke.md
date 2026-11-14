# 12 — Rà soát thiết kế từng phần

> Bắt đầu 14/11/2026. Đây **không phải** kiểm lỗi. Hai bên đi qua từng phần để hiểu hệ thống, rồi bàn nên giữ, sửa, bỏ hay thêm gì, cả chức năng lẫn giao diện.
>
> **Cách ghi:**
> - Mỗi ý một dòng, có mã (`1.3` = phần 1, ý 3).
> - Trạng thái: ✅ đã chốt · 🟨 nghiêng về, chờ chốt · ❓ còn mở.
>
> **Các bước sau đó:**
> - Xong 13 phần: Claude đọc lại toàn bộ file này cùng [plan/11](11_Ke_Hoach_Sua_Dot_2.md), phân tích, thiết kế lại một thể, rồi mới sửa code.
> - Kiểm lỗi kỹ ([plan/08](08_Checklist_Kiem_Thu.md), plan/11 §7) để sau khi sửa xong.

## Thứ tự 13 phần

| # | Phần | Trạng thái |
|---|---|---|
| 1 | Bức tranh tổng thể: ý tưởng, khái niệm, điều hướng | 🟨 đang bàn |
| 2 | Hôm nay, ＋ Thêm, tìm kiếm | |
| 3 | Ghi chú và Bản đồ | |
| 4 | Việc và khung chi tiết | |
| 5 | Vòng lặp: Áp dụng, Đúc kết (kèm AI) | |
| 6 | Ôn tập, Cần học, Mốc, Tập trung | |
| 7 | Lịch | |
| 8 | Không gian và Chức năng | |
| 9 | Làm nhóm, chia sẻ | |
| 10 | Thông báo, lịch .ics, email | |
| 11 | Tệp, Thùng rác, Lưu trữ, xuất nhập | |
| 12 | Tài khoản, Cài đặt, Quản trị | |
| 13 | Điện thoại và giao diện chung | |

---

## Phần 1 — Bức tranh tổng thể (14/11)

### Ý của bạn

**Tên sản phẩm**
- Bạn chưa ưng tên «Tri Hành».
- Trong app thì tạm để. Báo cáo nộp không nêu tên sản phẩm, chỉ nói chung về dự án.
- Ảnh chụp, GitHub để nguyên.

**Muốn người dùng nhớ app vì điều gì**
- Bạn chưa rõ, nhưng muốn như ý định ban đầu: dễ dùng, nhiều người dùng được.
- Là một không gian tự do sáng tạo, không gò bó.
- Được nhớ vì dễ dùng và vì gộp nhiều tiện ích vào một chỗ, thay vì phải dùng nhiều ứng dụng rời.

**Người dùng chính**
- Người dùng phổ thông, không chuyên ngành nào, nhiều lứa tuổi, dễ tiếp cận.
- Cần một chỗ để học, làm việc, lưu trữ đơn giản (người đi làm, học sinh…).
- Không nhắm riêng doanh nghiệp hay một trường học.

**Điều hướng**
- Bạn đang phân vân.
- Bạn nghĩ khi vào Không gian thì cần thêm thanh công cụ (trên, dưới, trái hoặc phải).
- Bạn nhớ trước đây có cả thanh trái và thanh phải, có chỗ cho AI.

**Nhìn chung**
- Hiện tại khá ổn, chỗ nào chưa hợp lý thì sửa dần.

### Kết luận và việc cần làm

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 1.1 | Tên «Tri Hành» chỉ để tạm trong app. Tên nằm ở một hằng số `APP_NAME`, đổi lúc nào cũng được. Báo cáo và slide không nêu tên sản phẩm, gọi theo tên đề tài hoặc «hệ thống» | Đổi | ✅ | Sửa lại QD-22. Tên đang có trong: `report/drafts` (ch1, ch2, ch3, ch5), `report/README.md`, docs 01–05, 07–09, 12, 14, 15, sơ đồ use case và `00_Vong_Tri_Hanh` |
| 1.2 | Vòng lặp cũng đang mang tên sản phẩm. Trong báo cáo đặt tên trung tính, đề xuất **«vòng Học – Làm»** (tên gốc trong spec 31/10) | Đổi | ❓ | Hệ quả của 1.1 |
| 1.3 | Định vị: một chỗ chung cho học, làm việc, lưu trữ; dễ dùng; nhiều công cụ nhưng chỉ hiện cái mình bật; các công cụ nối với nhau | Định hướng | 🟨 | Ý «các công cụ nối với nhau» (vòng Học – Làm) giữ làm điểm nhấn khi bảo vệ, để trả lời câu «khác gì Notion» |
| 1.4 | Người dùng chính: cá nhân phổ thông, không chuyên ngành, nhiều lứa tuổi. Làm nhóm là phụ | Định hướng | 🟨 | Xác nhận lại ở phần 9 |
| 1.5 | Bốn nguyên tắc cho cả đợt thiết kế lại: (1) ít khái niệm lúc đầu, mở dần; (2) menu không tự đổi; (3) chữ đời thường; (4) không ép quy trình | Nguyên tắc | 🟨 | Rút từ 1.3 và 1.4 |
| 1.6 | Điều hướng, chọn một trong ba: **A'** sửa nhẹ thanh trái hiện tại; **B** thanh trái cố định, tab công cụ trong Không gian, khung phải dùng chung; **C** hai cột trái kiểu Discord | Làm lại | ❓ | Claude nghiêng về B. Chỉ đổi giao diện, không đổi CSDL. Tạm xem các phần sau theo B, chốt sau phần 8 |
| 1.7 | Tập trung (Pomodoro) giờ chỉ nằm trong trang Ôn tập, mà Ôn tập mặc định tắt, nên gần như không ai thấy | Sửa | 🟨 | Tác dụng phụ của việc bỏ thanh phải ngày 08/11 |
| 1.8 | AI hiện chỉ có ở 3 chỗ: nháp bài học khi đúc kết, gợi ý thẻ ôn từ ghi chú, tóm tắt tuần. Cân nhắc gom vào khung phải | Bàn | ❓ | Bàn ở phần 5 |
| 1.9 | docs/14 ghi 6 loại liên kết, code có 7 (thiếu «Học để làm») | Tài liệu | ✅ | Sửa khi đồng bộ tài liệu |

### Claude nhận xét trước khi xem

- Có quá nhiều khái niệm cho người mới: Mục, Không gian, Phạm vi, 7 loại liên kết, Đúc kết, Bài học, Hàng chờ, Cần học, Mốc, Ôn tập, Thẻ, Chức năng.
- Điểm khác biệt (vòng lặp) bị chìm:
  - Trên menu, nó chỉ là một mục «Đúc kết» giữa hơn 10 mục khác.
  - Không gian trống mới tạo tắt sẵn Ôn tập.
- Menu tự ẩn hiện khi đổi Không gian. «Hôm nay» cũng đổi tên thành «Tổng quan».
- Phần phụ (Mốc, Cần học, Tập trung, AI, nhóm, chia sẻ, push, .ics) đứng ngang hàng phần lõi.

### Lịch sử điều hướng (vì sao giờ chỉ còn một thanh)

- **01/11:**
  - Bỏ thanh trên, thêm **thanh phải** gồm: tài khoản, tìm kiếm, thông báo, Tập trung, sáng/tối.
  - Khung chi tiết mục gắn bên phải (`4d664a0`, `013ec56`).
- **08/11:**
  - Bỏ thanh phải và thanh phạm vi theo mục DEL-02 trong plan/09, gom hết về một thanh trái (`2f2d3d0`, B4).
  - Lý do ghi lúc đó: thanh phải «rời rạc», chỉ là các nút lẻ.
- **Hiện tại:**
  - Khung chi tiết mục vẫn gắn bên phải trên máy tính.
  - AI chưa bao giờ nằm ở thanh phải.
