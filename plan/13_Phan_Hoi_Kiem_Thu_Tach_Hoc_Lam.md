# 13 — Phản hồi kiểm thử tay sau khi tách học khỏi làm (19/11/2026)

> **19/11 15:10:** menu nhóm Làm/Học và hàng chip công cụ bị thay bởi thiết kế hai tầng ([plan/14](14_Thi_Cong_Hai_Tang.md)). Bảng 9 mục dưới chỉ còn để tham khảo; nhận xét đợt hai tầng ghi ở cuối file.

> Cách làm: Hoàn test từng mục trên giao diện, nói kết quả và nhận xét; Claude ghi vào bảng. Mã: BUG lỗi · MOD sửa · DEL bỏ · ADD thêm · TODO để sau. Chỗ nào chưa test để trống.
> Test tự động đã đạt: backend 203, Playwright core 24, stories 7, `next build`.

| # | Mục kiểm | Kết quả | Nhận xét / mã |
|---|---|:-:|---|
| 1 | Menu trái: nhóm Làm (Việc, Lịch, Mốc) và Học (Ghi chú, Ôn tập), Báo cáo tuần; không có Đúc kết, Cần học | ✅ tạm | 19/11 14:24 bạn chốt tạm xong phần menu. Bạn muốn 2 menu mặc định (trái + phải) và menu thứ 3 là thanh công cụ Không gian. MOD-05: đã làm, chốt tạm, có thể chỉnh sau |
| 2 | Hôm nay: không còn khối Chờ đúc kết, Đang áp dụng, Ôn nhanh | | |
| 3 | Làm xong một việc: không hiện hộp «Bạn rút ra gì?» | | |
| 4 | Ghi chú: ＋ Thêm thẻ tạo dòng `Hỏi :: Đáp` dưới `## Ghi nhớ`, thẻ có trong Ôn tập | | |
| 5 | Tập trung (/focus, nút đồng hồ ở thanh phải): đồng hồ chạy được | | |
| 6 | Báo cáo tuần (/reports): có số liệu, không còn thẻ Vòng Tri–Hành | | |
| 7 | Đường cũ /reflect, /reflections, /learning chuyển về trang còn tồn tại | | |
| 8 | Dữ liệu cũ (bài học, Cần học) vẫn mở được, nhãn «(cũ)»; xuất dữ liệu còn reflections | | |
| 9 | Chức năng của Không gian: không còn Cần học, nhắc đúc kết | | |

## Ý kiến thêm trong lúc dùng

(ghi tại đây)

## Chốt thiết kế 19/11 (MOD-05)

- Mặc định hai menu: **trái** (Hôm nay, Không gian, nhóm Làm, nhóm Học, Báo cáo tuần) và **phải** (thanh hẹp: Tìm kiếm, Thông báo, Tập trung, Cài đặt, Quản trị, sáng/tối, Tài khoản).
- Menu thứ ba chỉ hiện khi đã chọn Không gian: hàng chip bật/tắt công cụ (Bảng Kanban, Lịch, Mốc, Ghi chú, Ôn tập, thanh tiến độ) và liên kết «Chức năng». Bật/tắt chip đổi menu trái ngay.
- Điện thoại giữ như cũ: menu trượt có đủ mục, thanh tab dưới.
- Trợ lý AI trên thanh phải: chưa có chỗ chung nào cho AI nên chưa thêm, để sau (TODO).
- Chưa chạy được test thật; bạn chạy lại Playwright (có thêm P25).

## Đợt hai tầng (plan/14)

### 👁 Xem lần 1 (sau H5)

(ghi tại đây)

### 👁 Xem lần 2 (sau H11)

(ghi tại đây)


### Xem sau rà soát 21/11

Bạn chạy `npm run dev` (backend, frontend), xem từng dòng, ghi kết quả và nhận xét vào cột cuối. Mã chỗ sửa ở plan/12 «Rà soát 21/11».

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| X1 | Vào một Không gian: thanh biểu tượng, thanh trên | Tổng quan · Công việc · Ghi chú · Thư viện · Thời gian (· Học tập khi bật) · Tính năng · Cài đặt; đồng hồ Tập trung ở thanh trên khi bật | |
| X2 | Công việc: tab Danh sách, Bảng, Mốc (khi bật Mốc) | Bảng chỉ có một nút thêm (đầu trang); dấu ＋ ở cột mở hộp ＋ Thêm, việc vào đúng cột | |
| X3 | Thời gian: tab Lịch, Tập trung | «＋ Thêm vào lịch» ở đầu trang; ＋ ở một ngày điền sẵn hạn; gợi ý xếp lịch chỉ có ở trong | |
| X4 | Ghi chú: tab Tất cả, Bản đồ liên kết | Không lẫn tài liệu; mở ghi chú là trang riêng, không nháy khung | |
| X5 | Thư viện: tab Tất cả, Tệp, Video, Liên kết; «＋ Tài liệu» có tải tệp | Tài liệu mở ở khung chi tiết | |
| X6 | Thêm một việc rồi bấm «Mở» ở thông báo nhỏ | Khung chi tiết mở ngay, vẫn ở trong Không gian | |
| X7 | Khung chi tiết: «Xem trên bản đồ»; Mốc, Học tập đang tắt | Bản đồ của đúng Không gian; không có «Thuộc mốc», «Thẻ ôn tập» | |
| X8 | Tổng quan | Khối Việc tiếp theo, Mốc (khi bật), Lịch sắp tới, Ghi chú, Thư viện, Tập trung (khi bật), Học tập (khi có thẻ đến hạn), Tuần này | |
| X9 | Học tập | Chỉ số lượt ôn, không còn phút tập trung | |
| X10 | Không gian chung, đăng nhập người chỉ xem | Không có nút thêm, kéo thả, tick xong; khung chi tiết không có Lưu trữ, Thùng rác, Đổi loại; xem và tải được tệp của chủ | |
| X11 | Không gian chung, đăng nhập Biên tập viên | Tải tệp lên mục của chủ được; chỉ xoá được tệp của mình | |
| X12 | Điện thoại (thu hẹp cửa sổ dưới 768 px) | Không còn nút Tìm; ngăn kéo ☰ một danh sách khu; thanh dưới ghi «Báo cáo tuần» | |
| X13 | Gõ một đường dẫn sai (vd `/abc`) | Trang «Không tìm thấy trang», nút Về Trang chủ | |
| X14 | Cài đặt: xoá ô ảnh đại diện rồi lưu | Ảnh mất, hiện chữ cái đầu | |
| X15 | Trang Thông báo: liên kết cuối trang | Mở Cài đặt → Thông báo | |

Test tự động (bạn chạy, có lỗi thì gửi Claude): backend `npm test`, `npm run test:e2e`; frontend `npm run build`, `npx playwright test` (backend chạy với `THROTTLE_AUTH_LIMIT=1000`).

### Thi công xong (19/11)

H0 → H13 đã làm hết, chưa có lần xem nào. Khi test, ghi nhận xét vào hai mục 👁 phía trên (đánh dấu theo mã HT-xx hoặc tên màn hình). Danh sách nên xem kỹ bằng mắt: menu ngoài và menu trong, Trang chủ (thẻ Ôn tập theo Không gian, chip trên sự kiện), Lịch toàn cục, Báo cáo tuần có bộ lọc, khung chi tiết (đổi Không gian), Thùng rác (khối Không gian đã xoá), thông báo (tên Không gian), giao diện điện thoại.
