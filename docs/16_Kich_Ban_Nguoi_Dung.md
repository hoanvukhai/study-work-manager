# 16 — Kịch bản người dùng (đóng vai từ đầu)

> Mục đích: hiểu hệ thống hoạt động ra sao với **từng kiểu người dùng**, từ lúc đăng ký. Khác các kiểm thử cũ dùng dữ liệu nạp sẵn: ở đây nhân vật **tự đăng ký, tự tạo, sửa, xoá** chỉ bằng giao diện, và mỗi bước đều có ảnh chụp (bị lỗi thì có ảnh `NN-LOI.png`).

**Chạy:** `cd frontend && npm run stories` (nhanh) · `npm run stories:watch` (hiện cửa sổ, chạy chậm để xem) · một câu chuyện: `npx playwright test stories -g "Câu chuyện 6"` · ảnh ở `frontend/e2e-stories/<nhân vật>/NN.png`.
**Cần:** CSDL, backend (`THROTTLE_AUTH_LIMIT=1000 node dist/main.js`, đã nạp seed để có tài khoản `admin@example.com / Admin12345!`) và `next start` (chỉ một tiến trình). Mã: `frontend/e2e/stories.spec.ts`, `stories2.spec.ts`, `story-kit.ts`.

## Các kiểu người dùng đã phủ

| # | Nhân vật | Kiểu người dùng | Điểm đặc biệt |
|---|---|---|---|
| 1 | Lan | Người tự học Docker | Tạo Không gian, bật dần Mốc / Cần học / Ôn tập, ghi chú có thẻ ôn |
| 2 | Minh và Hà | Làm đồ án, chia sẻ cho người xem | Mốc, việc, bật Công khai, Hà xem bằng liên kết, về Riêng tư |
| 3 | Phong | Làm tự do, chỉ dùng Công việc | Không thấy gì về học; thùng rác, lưu trữ, đăng xuất rồi vào lại |
| 4 | Bình | Dùng đủ thứ, nhiều Không gian | Đổi qua lại, tìm kiếm, nền tối, báo cáo |
| 5 | Khách | Xem qua liên kết công khai | Không cần tài khoản, thấy nhưng không sửa; liên kết cũ hỏng khi tạo mới; lưu trữ thì tắt |
| 6 | Quản trị viên | Admin | Khoá/mở khoá, thông báo hệ thống, nhật ký; người thường không vào được |
| 7 | Người mới | Mắc lỗi, trang trống, điện thoại | Đăng nhập sai, email trùng, đi qua mọi trang khi trống, màn 390 px |

## Câu chuyện 1 · Lan, tự học Docker, dựng Không gian từ con số 0 và bật dần công cụ

1. Lan đăng ký tài khoản bằng email của mình
2. Lan chưa có gì nên menu chỉ có phần cơ bản: Việc, Lịch, Ghi chú, Đúc kết; chưa có Mốc, Cần học, Ôn tập
3. Lan tạo Không gian «Học Docker» (để trống, không dùng mẫu)
4. Lan vào «Chức năng» và bật Mốc, Cần học, Ôn tập: menu có thêm ba mục
5. Lan thêm việc bằng câu thường «Bài tập chương 3 mai !cao»: tự điền hạn và ưu tiên
6. Lan đánh dấu việc đã xong, rồi mở lại vì bấm nhầm
7. Lan thêm ghi chú có dòng «Câu hỏi :: Trả lời»; ghi chú tự lưu
8. Sang «Ôn tập»: thẻ vừa viết đã nằm trong lượt ôn; Lan chấm «Nhớ»
9. Lan chọn lại «Tất cả» ở ô chọn Không gian và thấy lại toàn bộ

## Câu chuyện 2 · Minh làm đồ án: mốc, việc, rồi chia sẻ chỉ xem cho Hà bằng liên kết

1. Minh đăng ký và tạo Không gian «Đồ án nhóm» từ mẫu «Đồ án / Dự án» (có sẵn việc và ghi chú khởi đầu)
2. Minh thêm mốc «Xong backend» bằng nút ＋ Thêm mốc (hộp «Mốc mới» riêng)
3. Minh thêm việc «Viết module Space», mở nó và gắn vào mốc «Xong backend»
4. Việc «Viết module Space» không bị khoá bởi việc khác, và menu trong có Ghi chú
5. Minh đổi tên việc ngay trong khung chi tiết (tự lưu, không có nút Lưu)
6. Minh bật «Công khai» ở Cài đặt Không gian → Chia sẻ và sao chép liên kết chỉ xem
7. Hà mở liên kết (không đăng nhập): thấy «Đồ án nhóm» và việc của Minh, chỉ xem, không có nút thêm hay sửa
8. Minh thêm việc «Thiết kế giao diện đăng nhập»; Hà tải lại trang liên kết là thấy ngay
9. Minh xoá việc bằng nút thùng rác: việc biến khỏi danh sách và khỏi trang Hà đang xem
10. Minh đổi về «Riêng tư»: Hà tải lại thì liên kết không dùng được nữa

## Câu chuyện 3 · Phong, làm freelance: chỉ dùng phần Công việc, thùng rác, lưu trữ, đăng xuất rồi vào lại

1. Phong đăng ký và tạo Không gian «Khách hàng A» từ mẫu «Khách hàng / Freelance»
2. Phong chỉ làm việc, không học: menu KHÔNG có Cần học, Ôn tập
3. Phong gõ câu thường «Gọi khách xác nhận báo giá mai 9h !cao ~30p»: hạn, ưu tiên, ước lượng tự điền
4. Phong thêm một sự kiện «Họp khách hàng» vào ngày mai 14:00
5. Phong đổi sang cách xem «Bảng» (Kanban): việc nằm ở cột «Cần làm»
6. Phong đánh dấu xong: Không gian freelance bật «nhắc đúc kết» nên được hỏi «Bạn rút ra gì?»; Phong chọn Bỏ qua
7. Phong tắt chức năng «Lịch» của Không gian: mục Lịch biến khỏi menu; bật lại thì quay lại
8. Phong thêm một việc nhầm rồi xoá: không hỏi lại, thông báo «Đã xoá …» có nút Hoàn tác
9. Phong đổi ý sau khi thông báo đã tắt: ra Trang chủ, «Thùng rác» ở thanh trái (mục gom theo Không gian, còn 30 ngày) → Khôi phục; việc quay về danh sách
10. Dự án xong: Phong lưu trữ Không gian (⋯ → Lưu trữ); ô chọn không còn liệt kê nó
11. Phong đăng xuất rồi đăng nhập lại: mọi thứ vẫn còn

## Câu chuyện 4 · Bình, dùng đủ thứ: nhiều Không gian, đổi qua lại, tìm kiếm, nền tối, báo cáo

1. Bình đăng ký, tạo hai Không gian: «Học Docker» (mẫu Học một kỹ năng mới) và «Đồ án tốt nghiệp» (mẫu Đồ án)
2. Ở «Tất cả», menu là một danh sách phẳng, có đủ Mốc, Cần học, Ôn tập của cả hai Không gian
3. Trang «Không gian» liệt kê cả hai thẻ, mỗi thẻ ghi các công cụ đang bật
4. Bình ở trang Việc, đổi qua lại giữa hai Không gian: trang giữ nguyên, danh sách đổi theo
5. Bình thấy «Mốc» còn ở Đồ án nhưng không còn ở Học Docker (mỗi Không gian bật công cụ riêng)
6. Bình tìm «tổng quan» bằng Ctrl+K: ra đúng việc, bấm vào thì mở khung chi tiết
7. Bình mở «Cần học» và «Ôn tập»: trang tải được dù còn trống
8. Bình bật nền tối bằng nút đổi giao diện; tải lại vẫn giữ
9. Bình xem «Đúc kết»: báo cáo tuần và bản đồ ghi chú hiện được, không lỗi

## Câu chuyện 5 · Khách xem qua liên kết công khai: không cần tài khoản, thấy việc và ghi chú nhưng không sửa được gì

1. Khách (chưa có tài khoản) mở liên kết: thấy «Lớp nhóm», việc, mốc và ghi chú của chủ
2. Khách không có ô gõ hay nút thêm nào; bài học đúc kết riêng của chủ không hiện
3. Khách thử vào thẳng bên trong ứng dụng bằng đường dẫn: phải đăng nhập
4. Khách đăng ký tài khoản riêng rồi mở đường dẫn Không gian của chủ: «Không tìm thấy Không gian»
5. Chủ tạo liên kết mới: liên kết cũ báo «Liên kết không dùng được», liên kết mới vẫn mở được; chủ lưu trữ Không gian thì liên kết cũng thôi mở được

## Câu chuyện 6 · Quản trị viên: khoá/mở khoá tài khoản, thông báo hệ thống, nhật ký; người thường không vào được

1. Quản trị viên đăng nhập, bấm «Quản trị» ở thanh bên
2. Admin tìm người dùng theo email: thấy số Không gian và số Mục, nhưng KHÔNG thấy nội dung ghi chú
3. Admin khoá tài khoản đó (có hộp xác nhận)
4. Nạn nhân thử đăng nhập: bị từ chối với thông báo tài khoản bị khoá
5. Admin mở khoá lại
6. Nạn nhân đăng nhập lại được và dữ liệu vẫn nguyên
7. Admin gửi «Thông báo hệ thống» tới tất cả người dùng
8. Nạn nhân mở trang Thông báo và thấy thông báo của admin
9. Admin xem tab «Nhật ký»: có ghi lại việc khoá, mở khoá và gửi thông báo; tab «Thống kê» tải được
10. Người thường gõ địa chỉ /admin: không thấy bảng quản trị

## Câu chuyện 7 · Người mới mắc lỗi và dùng điện thoại: đăng nhập sai, email trùng, mọi trang khi trống, màn hình 390 px

1. Đăng nhập sai mật khẩu: báo lỗi chung, không lộ email có tồn tại hay không
2. Đăng ký bằng email đã có: bị từ chối, vẫn ở trang đăng ký
3. Đăng ký mật khẩu quá ngắn: bị từ chối
4. Đăng ký đúng: vào được, chưa có dữ liệu nên Hôm nay hướng dẫn «Làm quen»
5. Người mới đi qua MỌI trang khi chưa có gì: không trang nào lỗi hay trắng trơn
6. Người mới tạo Không gian đầu tiên từ mẫu «Học một kỹ năng mới»: có sẵn ghi chú Lộ trình và 3 việc nối tiếp
7. Chuyển sang màn hình điện thoại 390×844: ô chọn Không gian ở thanh trên, thanh tab dưới có Hôm nay, Việc, ＋, Ghi chú
8. Trên điện thoại: bấm ＋ thêm một việc rồi thấy nó trong trang Việc
9. Trên điện thoại: nút ☰ mở menu trượt, vào được Cài đặt
