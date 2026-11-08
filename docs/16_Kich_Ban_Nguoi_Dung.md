# 16 — Kịch bản người dùng (đóng vai từ đầu)

> Mục đích: hiểu hệ thống hoạt động ra sao với **từng kiểu người dùng**, từ lúc đăng ký. Khác các kiểm thử cũ dùng dữ liệu nạp sẵn: ở đây nhân vật **tự đăng ký, tự tạo, sửa, xoá** chỉ bằng giao diện, và mỗi bước đều có ảnh chụp (bị lỗi thì có ảnh `NN-LOI.png`).

**Chạy:** `cd frontend && npm run stories` (nhanh) · `npm run stories:watch` (hiện cửa sổ, chạy chậm để xem) · một câu chuyện: `npx playwright test stories -g "Câu chuyện 6"` · ảnh ở `frontend/e2e-stories/<nhân vật>/NN.png`.
**Cần:** CSDL, backend (`THROTTLE_AUTH_LIMIT=1000 node dist/main.js`, đã nạp seed để có tài khoản `admin@example.com / Admin12345!`) và `next start` (chỉ một tiến trình). Mã: `frontend/e2e/stories.spec.ts`, `stories2.spec.ts`, `story-kit.ts`.

## Các kiểu người dùng đã phủ

| # | Nhân vật | Kiểu người dùng | Điểm đặc biệt |
|---|---|---|---|
| 1 | Lan | Sinh viên, dùng học tập đầy đủ | Bật chức năng học, môn, lịch học, điểm, ôn tập, nhập sai bị từ chối |
| 2 | Minh và Hà | Làm nhóm | Mốc, Cần học thêm có chờ, mời thành viên, hai người cùng sửa |
| 3 | Phong | Làm tự do, chỉ dùng Công việc | Không thấy gì về học; thùng rác, lưu trữ, đăng xuất rồi vào lại |
| 4 | Bình | Dùng đủ thứ, nhiều Không gian | Đổi qua lại, tìm kiếm, nền tối, báo cáo |
| 5 | Khách | Được mời, chỉ xem | Thấy hết nhưng không sửa; đổi quyền; bị mời ra |
| 6 | Quản trị viên | Admin | Khoá/mở khoá, thông báo hệ thống, nhật ký; người thường không vào được |
| 7 | Người mới | Mắc lỗi, trang trống, điện thoại | Đăng nhập sai, email trùng, đi qua mọi trang khi trống, màn 390 px |

## Câu chuyện 1 · Lan, sinh viên năm hai, dựng không gian học kỳ từ con số 0

1. Lan đăng ký tài khoản bằng email của mình
2. Lan chưa có gì nên menu chỉ có phần chung, KHÔNG có nhóm Học tập
3. Lan tạo Không gian «Đại học» (để trống, không dùng mẫu)
4. Vẫn chưa có chức năng học: Lan vào «Thêm chức năng» và bật Môn học, Thời khoá biểu, Điểm, Ôn tập
5. Lan thêm môn «Cơ sở dữ liệu»: mã CSDL101, 3 tín chỉ, mục tiêu 8,0
6. Lan thử thêm môn nhưng nhập tín chỉ 31: ứng dụng từ chối và nói rõ lý do
7. Lan thêm lịch học: thứ Hai và thứ Tư, 07:30–09:30, từ 07/01 đến 27/01/2030 → báo trước «Sẽ tạo 6 buổi»
8. Lan đổi giờ học sang 13:00–15:00: cả 6 buổi chưa diễn ra đổi theo
9. Lan vào «Điểm», chọn môn và nhập thành phần Chuyên cần 10% (9 điểm), Giữa kỳ 30% (7,5 điểm)
10. Lan thử nhập thêm một thành phần 50%: tổng vượt 100% nên bị từ chối
11. Cuối kỳ Lan được 9 điểm: ứng dụng báo «Đã đạt mục tiêu»
12. Lan sửa lại: cuối kỳ thật ra 6 điểm → hết «đạt mục tiêu»
13. Lan xoá thành phần «Cuối kỳ» vì nhập nhầm
14. Lan chọn môn trong ô «Mọi môn» rồi thêm bài tập: mặc định thuộc đúng môn đang chọn
15. Lan đánh dấu bài tập đã xong, rồi mở lại vì bấm nhầm
16. Lan thêm ghi chú bài giảng có dòng «Câu hỏi :: Trả lời»; ghi chú tự lưu
17. Sang «Ôn tập»: thẻ vừa viết đã nằm trong lượt ôn của môn này; Lan chấm «Nhớ»
18. Lan chọn lại «Đại học» rồi bấm ✕: về «Tất cả» và thấy lại toàn bộ

## Câu chuyện 2 · Minh và Hà làm đồ án nhóm: mốc, cần học thêm, chia sẻ, cùng sửa

1. Minh đăng ký và tạo Không gian «Đồ án nhóm» từ mẫu «Đồ án / Dự án» (có sẵn việc và ghi chú khởi đầu)
2. Minh thêm mốc «Xong backend» bằng nút ＋ Thêm mốc
3. Minh thêm việc «Viết module Space», mở nó và gắn vào mốc «Xong backend»
4. Minh nhận ra mình thiếu kiến thức: ở việc đó bấm «Cần học thêm», chọn «chờ học xong»
5. Việc «Viết module Space» giờ bị khoá (đang chờ việc khác); menu có thêm mục «Cần học» tự bật
6. Minh học xong: vào «Cần học» bấm «Đã học xong» → việc gốc được mở khoá
7. Minh đổi tên việc ngay trong khung chi tiết (tự lưu, không có nút Lưu)
8. Hà đã có tài khoản; Minh mời Hà làm Biên tập viên: ⋯ → Chia sẻ & thành viên
9. Hà đăng nhập, thấy thẻ «Lời mời tham gia» và bấm Chấp nhận
10. Hà thấy việc của Minh trong Không gian chung, và thêm việc của riêng mình
11. Hà không phải chủ nên KHÔNG thấy mục «Thêm chức năng»
12. Minh tải lại và thấy việc Hà vừa thêm (cùng một Không gian)
13. Minh xoá việc của chính mình bằng nút thùng rác: việc biến khỏi danh sách

## Câu chuyện 3 · Phong, làm freelance: chỉ dùng phần Công việc, thùng rác, lưu trữ, đăng xuất rồi vào lại

1. Phong đăng ký và tạo Không gian «Khách hàng A» từ mẫu «Khách hàng / Freelance»
2. Phong chỉ làm việc, không học: menu KHÔNG có Môn học, Học hôm nay, Thời khoá biểu, Điểm
3. Phong gõ câu thường «Gọi khách xác nhận báo giá mai 9h !cao ~30p»: hạn, ưu tiên, ước lượng tự điền
4. Phong thêm một sự kiện «Họp khách hàng» vào ngày mai 14:00
5. Phong đổi sang cách xem «Bảng» (Kanban): việc nằm ở cột «Cần làm»
6. Phong đánh dấu xong: Không gian freelance bật «nhắc đúc kết» nên được hỏi «Bạn rút ra gì?»; Phong chọn Bỏ qua
7. Phong tắt chức năng «Lịch» của Không gian: mục Lịch biến khỏi menu; bật lại thì quay lại
8. Phong thêm một việc nhầm rồi bỏ vào thùng rác
9. Phong đổi ý: Cài đặt → Dữ liệu → Thùng rác → Khôi phục; việc quay về danh sách
10. Dự án xong: Phong lưu trữ Không gian (⋯ → Lưu trữ); ô chọn không còn liệt kê nó
11. Phong đăng xuất rồi đăng nhập lại: mọi thứ vẫn còn

## Câu chuyện 4 · Bình, dùng đủ thứ: nhiều Không gian, đổi qua lại, tìm kiếm, nền tối, báo cáo

1. Bình đăng ký, tạo hai Không gian: «Học kỳ 1» (mẫu Học tập) và «Đồ án tốt nghiệp» (mẫu Đồ án)
2. Ở «Tất cả», menu có cả nhóm Công việc lẫn Học tập
3. Trang «Không gian» liệt kê cả hai, mỗi thẻ ghi các chức năng đang bật
4. Bình ở trang Việc, đổi qua lại giữa hai Không gian: trang giữ nguyên, danh sách đổi theo
5. Bình thấy «Mốc» còn ở Đồ án nhưng không còn ở Học kỳ 1 (mỗi Không gian bật chức năng riêng)
6. Bình tìm «giáo trình» bằng Ctrl+K: ra đúng việc, bấm vào thì mở khung chi tiết
7. Bình mở «Học hôm nay» và «Môn học»: trang tải được dù chưa có lịch học
8. Bình bật nền tối bằng nút đổi giao diện; tải lại vẫn giữ
9. Bình xem «Đúc kết»: báo cáo tuần và bản đồ ghi chú hiện được, không lỗi

## Câu chuyện 5 · Khách, được mời với quyền «Chỉ xem»: thấy hết nhưng không sửa được gì

1. Khách đăng nhập và thấy Không gian «Lớp nhóm» trong ô chọn, có nhãn «Chung»
2. Khách thấy việc và môn của chủ
3. Khách KHÔNG có nút ＋ Thêm môn, ＋ Thêm việc, và không có «Thêm chức năng»
4. Khách xem điểm của môn nhưng các ô nhập bị khoá, không có nút Xoá
5. Khách mở một việc: thấy biểu ngữ chỉ xem; menu ⋯ của Không gian chỉ có «Thành viên»
6. Chủ đổi quyền Khách thành «Biên tập viên» → Khách tải lại thì có nút ＋ Thêm việc
7. Chủ «Mời ra» Khách → Khách tải lại thì Không gian biến mất, trang báo không tìm thấy

## Câu chuyện 6 · Quản trị viên: khoá/mở khoá tài khoản, thông báo hệ thống, nhật ký; người thường không vào được

1. Quản trị viên đăng nhập, mở menu tài khoản → «Khu vực quản trị»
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
