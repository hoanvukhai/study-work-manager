# 08 — Checklist Kiểm thử Chi tiết Tri Hành

> **Tài liệu kiểm thử thực thi (Execution Checklist)** hợp nhất từ **Doc 14, Doc 15 và Doc 16**.
> - **Khi test:** Tích chọn `[x]` nếu Đạt (Pass), hoặc đánh dấu `[!]` nếu có vấn đề.
> - **Khi có lỗi / muốn sửa / muốn xoá / muốn thêm:** Ghi mã tham chiếu vào cột *Ghi chú* và cập nhật chi tiết sang 📂 [plan/09_So_Tay_Ghi_Chu_Va_Thay_Doi.md](09_So_Tay_Ghi_Chu_Va_Thay_Doi.md).
>
> **Mã quy ước tham chiếu:**
> - 🐛 `BUG-xx`: Lỗi kỹ thuật, sai logic, crash hoặc vỡ giao diện.
> - ✏️ `MOD-xx`: Muốn sửa đổi (câu chữ, màu sắc, vị trí nút, độ rộng, trải nghiệm UX).
> - 🗑️ `DEL-xx`: Muốn xoá / bỏ bớt (nút thừa, trường nhập rườm rà, thông báo gây phiền).
> - 💡 `ADD-xx`: Muốn thêm / ý tưởng mới (tính năng nhỏ muốn bổ sung thêm).
> - ⏳ `TODO-xx`: Việc để lại làm sau / Cần hỏi ý kiến Thầy/Cô (GVHD).

---

## 1. Chuẩn bị môi trường & Tài khoản test

- [x] **Khởi động CSDL PostgreSQL:** Cổng `5435` đang mở (`study_work_db`).
- [x] **Reset & Seed CSDL:** `cd backend && npx prisma migrate reset --force` (Đã nạp dữ liệu mẫu mới ngày 05/11/2026).
- [x] **Chạy Backend:** `npm run start:dev` (cổng `:3001` sẵn sàng).
- [x] **Chạy Frontend:** `cd frontend && npm run dev` (mở trình duyệt `http://localhost:3000`).
- **Tài khoản test chính:**
  - `demo@example.com` / `Password123!` (Dữ liệu mẫu nạp sẵn: Docker, Đồ án, Đại học).
  - `admin@example.com` / `Admin12345!` (Quản trị viên).
  - Tài khoản tự tạo mới theo từng Story.

---

## PHẦN 1 — 7 Câu chuyện nhân vật từ tài khoản trắng (Doc 16)

> *Kiểm tra trải nghiệm người dùng thực tế từ lúc đăng ký tài khoản mới tinh.*

### Câu chuyện 1 · Lan (Sinh viên năm 2 — Khởi dựng học kỳ từ con số 0)
- [x] **S1.01** | Đăng ký tài khoản mới bằng email riêng (ví dụ `lan@test.local`). Vào được app, ô chọn ở menu là **Tất cả**. | *Ghi chú:* Tạo nhanh; phần bảo mật chuyên sâu ghi nhận vào `TODO-01` để xử lý riêng sau. Phát hiện lỗi dính khung thông báo ở trang Hôm nay (`BUG-01`, `DEL-01`).
- [x] **S1.02** | Menu bên trái chỉ có phần chung (**Công việc**), hoàn toàn **KHÔNG** có nhóm **Học tập**. | *Ghi chú:* Đạt; nhưng khi mới tạo Không gian trống dễ gây hiểu nhầm vì chưa có chỗ tick bật chức năng ngay (`BUG-03`). Đề xuất bỏ bớt dropdown thừa ở menu (`MOD-03`, `DEL-02`).
- [x] **S1.03** | Bấm ô chọn ➔ **＋ Tạo Không gian** ➔ Đặt tên «Đại học» (để trống, không dùng mẫu). | *Ghi chú:* Đạt; thẻ Không gian đang bị kéo dài ngang 100% (`BUG-02`). Cần thiết kế lại thành khối thẻ trực quan & thanh điều hướng kết hợp Firebase + Figma + Canva (`MOD-01`, `MOD-02`, `ADD-02`).
- [x] **S1.04** | Vào menu Không gian ➔ **Thêm chức năng**: Bật *Môn học, Thời khoá biểu, Điểm, Ôn tập*. Menu lập tức hiện nhóm **Học tập**. | *Ghi chú:* Đạt; cần thêm khu vực «Đã ghim (Pinned)» và «Vừa dùng (Recents)» trên Sidebar để tiện dùng khi nhiều chức năng (`ADD-01`).
- [x] **S1.05** | Vào **Môn học** ➔ **＋ Thêm môn**: «Cơ sở dữ liệu», mã CSDL101, 3 tín chỉ, mục tiêu 8.0. Tạo thành công. | *Ghi chú:* Đạt về chức năng; tuy nhiên phát hiện vấn đề lớn về định hướng: tính năng Môn học (tín chỉ, giảng viên) quá đặc thù cho trường học, cần bỏ/chuyển về mô hình chung cho mọi người dùng (`DEL-03`, `MOD-04`).
- [x] **S1.06** | Thử thêm môn thứ hai với tín chỉ **31**: Hệ thống từ chối và báo lỗi rõ ràng (tối đa 30 tín chỉ). | *Ghi chú:* Đạt (có chặn).
- [!] **S1.07** | Vào **Thời khoá biểu** ➔ **＋ Thêm lịch học**: Môn CSDL, T2 + T4, 07:30–09:30, từ 07/01/2030 đến 27/01/2030. Hộp thoại báo trước *"Sẽ tạo 6 buổi"*; tạo thành công. | *Ghi chú:* Không thấy rõ dòng báo trước; tạo ra 9 buổi và bị lỗi lặp chữ `Cơ sở dữ liệu · Cơ sở dữ liệu`; lưới tuần cố định ở tuần hiện tại nên báo trống (`BUG-04`, `BUG-05`). Dự kiến bỏ trang Thời khoá biểu riêng, gộp vào `Lịch` chung (`DEL-03`).
- [~] **S1.08** | *(Sẽ lược bỏ theo `DEL-03`)* Sửa lịch học trong Thời khoá biểu riêng. | *Ghi chú:* Gộp về trang `Lịch` chung (`/calendar`).
- [x] **S1.09** | Vào **Điểm** ➔ Chọn môn CSDL ➔ Nhập Chuyên cần 10% (9 điểm), Giữa kỳ 30% (7.5 điểm). Hiển thị điểm cần để đạt mục tiêu. | *Ghi chú:* Chỉ báo chưa đủ 100%, câu gợi ý điểm mục tiêu không nổi bật (`BUG-06`). Dự kiến bỏ tính năng Điểm trường học (`DEL-03`).
- [x] **S1.10** | Thử thêm thành phần mới với trọng số 70% (tổng thành 110%): Hệ thống chặn và báo lỗi vượt 100%. | *Ghi chú:* Đạt (có chặn vượt 100%).
- [~] **S1.11** | *(Sẽ lược bỏ theo `DEL-03`)* Nhập thành phần Cuối kỳ 60% (9 điểm) trong trang Điểm. | *Ghi chú:* Bỏ tính năng Điểm trường đại học.
- [~] **S1.12** | *(Sẽ lược bỏ theo `DEL-03`)* Sửa lại điểm Cuối kỳ thành 6.0 điểm. | *Ghi chú:* Bỏ tính năng Điểm trường đại học.
- [~] **S1.13** | *(Sẽ lược bỏ theo `DEL-03`)* Xoá thành phần Cuối kỳ vừa nhập. | *Ghi chú:* Bỏ tính năng Điểm trường đại học.
- [~] **S1.14** | *(Sẽ lược bỏ theo `DEL-02`, `DEL-03`)* Chọn môn CSDL trong ô «Mọi môn» trên thanh `ScopeBar`. | *Ghi chú:* Bỏ tầng lọc Môn học, chỉ dùng tầng Không gian.
- [ ] **S1.15** | Tạo việc mới trong Không gian ➔ Đánh dấu việc đã xong ➔ Bấm mở lại việc: Trạng thái cập nhật chính xác. | *Ghi chú:* (Giữ lại — Kiểm thử luồng Việc cốt lõi).
- [ ] **S1.16** | Tạo Ghi chú mới có dòng `Câu hỏi kiểm tra :: Câu trả lời`; sửa nội dung và kiểm tra **tự lưu** (không cần nút Lưu). | *Ghi chú:* (Giữ lại — Kiểm thử Ghi chú & tự sinh thẻ ôn).
- [ ] **S1.17** | Mở trang **Ôn tập**: Thấy thẻ vừa tạo xuất hiện trong lượt ôn; chấm thử nút **Nhớ** (phím 3). | *Ghi chú:* (Giữ lại — Kiểm thử Flashcard SM-2).
- [ ] **S1.18** | Đổi bộ chọn Không gian về **Tất cả**: Phạm vi trở về **Tất cả**, hiển thị đầy đủ mọi mục. | *Ghi chú:* (Giữ lại — Kiểm thử chuyển phạm vi Không gian).

---

### Câu chuyện 2 · Minh và Hà (Làm nhóm đồ án — Mốc, Cần học, Chia sẻ, Cùng sửa)
- [ ] **S2.01** | Minh đăng ký tài khoản ➔ Tạo Không gian «Đồ án nhóm» từ mẫu **Đồ án / Dự án** (có sẵn việc và ghi chú mẫu). | *Ghi chú:*
- [ ] **S2.02** | Bật chức năng Mốc (nếu chưa bật) ➔ Bấm **＋ Thêm mốc**: Đặt tên «Xong backend». | *Ghi chú:*
- [ ] **S2.03** | Thêm việc «Viết module Space» ➔ Mở khung chi tiết ➔ Gắn vào mốc «Xong backend». | *Ghi chú:*
- [ ] **S2.04** | Tại việc đó, bấm **Cần học thêm** ➔ Nhập «Học NestJS Guards» ➔ Tick chọn **"Việc này chờ học xong mới làm"**. | *Ghi chú:*
- [ ] **S2.05** | Việc «Viết module Space» lập tức hiện biểu tượng khoá 🔒 (đang chờ việc khác); menu tự xuất hiện mục **Cần học**. | *Ghi chú:*
- [ ] **S2.06** | Vào mục **Cần học** ➔ Bấm **Đã học xong**: App hỏi *"Ghi lại điều vừa học?"*; việc «Viết module Space» tự động được mở khoá. | *Ghi chú:*
- [ ] **S2.07** | Đổi tên việc trực tiếp trong khung chi tiết: Kiểm tra cơ chế tự lưu mượt mà. | *Ghi chú:*
- [ ] **S2.08** | Minh mời Hà (email `ha@test.local`) với vai trò **Biên tập viên** qua menu *⋯ ➔ Chia sẻ & thành viên*. | *Ghi chú:*
- [ ] **S2.09** | Hà đăng nhập bằng email của mình ➔ Thấy thẻ *Lời mời cùng làm* ở Hôm nay ➔ Bấm **Chấp nhận**. | *Ghi chú:*
- [ ] **S2.10** | Hà thấy Không gian «Đồ án nhóm» có nhãn *👥 Chung*, thấy việc của Minh và thêm được việc mới của Hà. | *Ghi chú:*
- [ ] **S2.11** | Hà kiểm tra menu Không gian: Hoàn toàn **KHÔNG** thấy mục *Thêm chức năng* (chỉ chủ sở hữu mới có quyền). | *Ghi chú:*
- [ ] **S2.12** | Minh tải lại trang hoặc kiểm tra danh sách: Thấy việc Hà vừa thêm xuất hiện. | *Ghi chú:*
- [ ] **S2.13** | Minh bấm xoá việc của chính mình vào thùng rác: Việc biến khỏi danh sách của cả hai. | *Ghi chú:*

---

### Câu chuyện 3 · Phong (Làm freelance — Công việc, Thùng rác, Lưu trữ, Phiên làm việc)
- [ ] **S3.01** | Phong đăng ký tài khoản ➔ Tạo Không gian «Khách hàng A» từ mẫu **Freelance**. | *Ghi chú:*
- [ ] **S3.02** | Menu bên trái hoàn toàn tinh gọn: **KHÔNG** có Môn học, Học hôm nay, TKB, Điểm. | *Ghi chú:*
- [ ] **S3.03** | Nhập ô Thêm nhanh: `Gọi khách xác nhận báo giá mai 9h !cao ~30p`: Hạn, giờ, ưu tiên cao và 30p được trích xuất chính xác. | *Ghi chú:*
- [ ] **S3.04** | Thêm sự kiện «Họp khách hàng» vào ngày mai 14:00. | *Ghi chú:*
- [ ] **S3.05** | Chuyển sang tab **Bảng** (Kanban): Thấy thẻ việc nằm ở cột *Cần làm*. | *Ghi chú:*
- [ ] **S3.06** | Kéo sang *Hoàn thành*: Hiện toast đúc kết *"Rút kinh nghiệm luôn?"* ➔ Bấm **Bỏ qua**. | *Ghi chú:*
- [ ] **S3.07** | Tắt chức năng «Lịch»: Mục Lịch biến mất khỏi menu; bật lại thì Lịch xuất hiện trở lại nguyên vẹn dữ liệu. | *Ghi chú:*
- [ ] **S3.08** | Thêm một việc nhầm rồi bấm xoá (chuyển vào Thùng rác). | *Ghi chú:*
- [ ] **S3.09** | Vào **Cài đặt ➔ Dữ liệu ➔ Thùng rác** ➔ Bấm **Khôi phục**: Việc quay trở về đúng danh sách ban đầu. | *Ghi chú:*
- [ ] **S3.10** | Vào menu Không gian ➔ **Lưu trữ**: Không gian biến mất khỏi ô chọn trên cùng. | *Ghi chú:*
- [ ] **S3.11** | Đăng xuất rồi đăng nhập lại: Dữ liệu và trạng thái phiên đăng nhập bảo toàn chính xác. | *Ghi chú:*

---

### Câu chuyện 4 · Bình (Người dùng nâng cao — Đa Không gian, Tìm kiếm, Dark Mode, Báo cáo)
- [ ] **S4.01** | Tạo 2 Không gian: «Học kỳ 1» (mẫu Học tập) và «Đồ án tốt nghiệp» (mẫu Đồ án). | *Ghi chú:*
- [ ] **S4.02** | Ở phạm vi **Tất cả**, menu hiển thị đầy đủ cả nhóm Công việc lẫn Học tập. | *Ghi chú:*
- [ ] **S4.03** | Mở trang **Không gian**: Liệt kê 2 thẻ Không gian kèm danh sách chức năng đang bật của từng bên. | *Ghi chú:*
- [ ] **S4.04** | Đang ở trang **Việc**, đổi Không gian trong ô chọn: Trang giữ nguyên, dữ liệu lọc theo Không gian mượt mà. | *Ghi chú:*
- [ ] **S4.05** | Mục *Mốc* chỉ xuất hiện khi chọn «Đồ án», tự ẩn khi chọn «Học kỳ 1». | *Ghi chú:*
- [ ] **S4.06** | Bấm `Ctrl + K` ➔ Gõ tìm kiếm từ khoá ➔ Bấm vào kết quả: Khung chi tiết mở ngay lập tức. | *Ghi chú:*
- [~] **S4.07** | *(Sẽ lược bỏ theo `DEL-03`)* Mở «Học hôm nay» và «Môn học» khi chưa có lịch học. | *Ghi chú:* Thay bằng kiểm tra trạng thái trống của `Cần học` và `Ôn tập`.
- [ ] **S4.08** | Bấm nút chuyển giao diện sang **Dark mode**: Tải lại trang (F5) vẫn ghi nhớ giao diện tối; độ tương phản chữ rõ ràng. | *Ghi chú:*
- [ ] **S4.09** | Mở **Đúc kết**: Báo cáo tuần hiển thị số liệu và Bản đồ tri thức tải được sơ đồ liên kết, không crash. | *Ghi chú:*

---

### Câu chuyện 5 · Khách (Quyền Chỉ xem — Bảo mật & Giới hạn thao tác)
- [ ] **S5.01** | Khách được mời vào Không gian «Lớp nhóm» với quyền **Chỉ xem**. Thấy biểu tượng *👥 Chung*. | *Ghi chú:*
- [ ] **S5.02** | Khách thấy được danh sách việc và môn học của chủ phòng. | *Ghi chú:*
- [ ] **S5.03** | Khách **KHÔNG** có nút ＋ Thêm việc, ＋ Thêm môn, và không có nút *Thêm chức năng*. | *Ghi chú:*
- [~] **S5.04** | *(Sẽ lược bỏ theo `DEL-03`)* Khách xem bảng Điểm bị khoá. | *Ghi chú:* Thay bằng kiểm tra Khách không sửa được Ghi chú và không kéo được thẻ Kanban.
- [ ] **S5.05** | Mở khung chi tiết việc: Xuất hiện biểu ngữ thông báo *"Chế độ chỉ xem"*; menu ⋯ chỉ có mục *Thành viên*. | *Ghi chú:*
- [ ] **S5.06** | Chủ Không gian nâng quyền Khách thành **Biên tập viên**: Khách F5 lại trang ➔ Nút ＋ Thêm việc xuất hiện. | *Ghi chú:*
- [ ] **S5.07** | Chủ bấm **Mời ra** với Khách: Khách F5 lại trang ➔ Không gian biến mất ngay, URL cũ báo 404/Không tìm thấy. | *Ghi chú:*

---

### Câu chuyện 6 · Quản trị viên (Admin — Bảo mật nội dung, Khoá tài khoản, Audit Log)
- [ ] **S6.01** | Đăng nhập tài khoản `admin@example.com / Admin12345!` ➔ Mở menu tài khoản ➔ **Khu vực quản trị**. | *Ghi chú:*
- [ ] **S6.02** | Tìm kiếm người dùng theo email: Xem được số lượng Không gian, số lượng Mục, **nhưng tuyệt đối KHÔNG đọc được nội dung chữ nào trong ghi chú/bài học của người dùng**. | *Ghi chú:*
- [ ] **S6.03** | Bấm nút **Khoá tài khoản** một người dùng (có hộp thoại xác nhận). | *Ghi chú:*
- [ ] **S6.04** | Dùng trình duyệt ẩn danh đăng nhập tài khoản vừa bị khoá: Bị từ chối với thông báo *"Tài khoản đã bị khoá"*. | *Ghi chú:*
- [ ] **S6.05** | Admin bấm **Mở khoá** tài khoản đó. | *Ghi chú:*
- [ ] **S6.06** | Người dùng đăng nhập lại thành công, dữ liệu cá nhân nguyên vẹn 100%. | *Ghi chú:*
- [ ] **S6.07** | Admin soạn và gửi **Thông báo hệ thống** gửi tới tất cả người dùng. | *Ghi chú:*
- [ ] **S6.08** | Người dùng mở chuông Thông báo: Thấy thông báo hệ thống của Admin gửi đến. | *Ghi chú:*
- [ ] **S6.09** | Admin vào tab **Nhật ký** (Audit Logs): Thấy ghi lại đầy đủ lịch sử Khoá, Mở khoá, Gửi thông báo; tab **Thống kê** tải bình thường. | *Ghi chú:*
- [ ] **S6.10** | Dùng tài khoản người dùng thường gõ thẳng đường dẫn `/admin`: Hệ thống chặn và chuyển hướng / báo không có quyền. | *Ghi chú:*

---

### Câu chuyện 7 · Người mới & Kiểm tra Ngoại lệ / Mobile (390px)
- [ ] **S7.01** | Thử đăng nhập sai mật khẩu: Báo lỗi chung *"Email hoặc mật khẩu không đúng"*, không làm lộ email có tồn tại hay không. | *Ghi chú:*
- [ ] **S7.02** | Đăng ký với email đã tồn tại trong hệ thống: Bị từ chối, giữ nguyên form. | *Ghi chú:*
- [ ] **S7.03** | Đăng ký với mật khẩu ngắn (< 6 hoặc 8 ký tự): Bị từ chối với thông báo hướng dẫn. | *Ghi chú:*
- [ ] **S7.04** | Đăng ký thành công: Vào trang Hôm nay có thẻ hướng dẫn *"Làm quen với Tri Hành trong 30 giây"*. | *Ghi chú:*
- [ ] **S7.05** | Duyệt qua toàn bộ menu khi tài khoản chưa có dữ liệu: Mọi trang đều có trạng thái rỗng (Empty State) gọn gàng, không bị lỗi console hay trắng màn hình. | *Ghi chú:*
- [ ] **S7.06** | Bấm nút tạo Không gian từ mẫu **Học một kỹ năng mới**: Sinh ra ghi chú Lộ trình và 3 việc nối tiếp nhau. | *Ghi chú:*
- [ ] **S7.07** | Bật F12 chuyển kích thước màn hình điện thoại (**390 × 844 px**): Ô chọn Không gian chuyển lên header trên; xuất hiện Bottom Bar (Hôm nay, Việc, ＋, Ghi chú, Học tập). | *Ghi chú:*
- [ ] **S7.08** | Trên mobile: Bấm nút **＋** ở giữa thanh dưới ➔ Tạo việc mới thành công và hiển thị ngay trên danh sách. | *Ghi chú:*
- [ ] **S7.09** | Trên mobile: Bấm nút menu `☰` ➔ Mở menu trượt mượt mà, truy cập được Cài đặt và các chức năng khác. | *Ghi chú:*

---

## PHẦN 2 — Vòng lặp lõi Tri – Hành & Các điểm mù (Doc 14 & 15)

> *Dùng tài khoản nạp sẵn `demo@example.com / Password123!`. Tập trung vào các ca chưa ai kiểm bằng mắt (`⬜`).*

### Vòng lặp Tri – Hành (Ghi chú ➔ Việc ➔ Đúc kết ➔ Thẻ ôn)
- [ ] **M-01** | Trang Hôm nay có thẻ *Chờ đúc kết (1)* với việc *"Viết Dockerfile cho backend"*; menu Đúc kết có huy hiệu `1`. | *Ghi chú:*
- [ ] **M-02** | Bấm **Đúc kết**, viết 2 dòng (có 1 dòng `Hỏi :: Đáp`), chọn *Ghi chú gốc* ➔ Lưu: Toast hiện *"Đã ghi bài học vào «Docker cơ bản» · +1 thẻ ôn"*, huy hiệu biến mất. | *Ghi chú:*
- [ ] **M-03** | Bấm **Mở ghi chú**: Ghi chú có mục *Bài học thực hành* chứa bài mới; khối *Áp dụng* tăng lên 2/3. | *Ghi chú:*
- [ ] **M-04 [⬜]** | **Nút Hoàn tác (Undo):** Sau khi lưu bài học, bấm ngay **[Hoàn tác]** trên toast: Bài học tự xoá khỏi ghi chú, thẻ ôn bị gỡ, việc quay trở lại hàng chờ đúc kết. | *Ghi chú:*
- [ ] **M-05 [⬜]** | **Phím Esc:** Mở khung đúc kết rồi nhấn `Esc`: Khung đúc kết đóng lại, việc vẫn ở hàng chờ, khung chi tiết phía sau không bị đóng theo. | *Ghi chú:*
- [ ] **M-06 [⬜]** | **Bàn phím hoàn toàn:** Dùng `Tab` để di chuyển qua các lựa chọn "Ghi vào", bấm `Ctrl + Enter` để lưu thành công. | *Ghi chú:*
- [ ] **M-07 [⬜]** | Tạo việc có ước lượng 2h ở Hộp nhận, tick Hoàn thành: Khung đúc kết tự bật với lý do *"Việc lớn (ước lượng 2 giờ)"*. | *Ghi chú:*
- [ ] **M-08** | Tại tab Bảng (Kanban), kéo việc đáng đúc kết sang cột Hoàn thành: Hiện toast nhỏ *"Rút kinh nghiệm luôn? [Đúc kết] [Bỏ qua]"*, không chắn màn hình. | *Ghi chú:*
- [ ] **M-09 [⬜]** | **Kéo thả trong cột:** Kéo thay đổi thứ tự thẻ việc lên/xuống trong cùng một cột Kanban ➔ F5 tải lại trang: Thứ tự mới vẫn được giữ nguyên. | *Ghi chú:*
- [ ] **M-10 [⬜]** | Tick hoàn thành liên tiếp 2 việc: Việc thứ hai chỉ hiện toast, không mở đè khung đúc kết thứ hai. | *Ghi chú:*
- [ ] **M-11 [⬜]** | **Bôi đen tạo việc:** Mở ghi chú *Docker cơ bản*, bôi đen một dòng chứa `- [ ] Làm bài tập` ➔ Bấm **＋ Tạo việc**: Hộp thoại lấy đúng tên và đã tự lọc sạch các ký tự `- [ ]` hay `#`. | *Ghi chú:*
- [ ] **M-12 [⬜]** | Đặt con trỏ chuột trong một dòng (không bôi đen) ➔ Bấm **＋ Tạo việc**: Lấy chuẩn xác dòng đó. | *Ghi chú:*
- [ ] **M-13 [⬜]** | Khối Áp dụng ➔ **＋ Tạo việc từ N dòng - [ ]**: Hiện danh sách dòng chưa có việc; tick chọn *Nối tiếp* ➔ Các việc sinh ra tự động nối quan hệ phụ thuộc. | *Ghi chú:*
- [ ] **M-14 [⬜]** | Mở việc vừa tạo: Mục Vòng Tri–Hành ghi rõ *"Sinh từ «Docker cơ bản» — đoạn trích..."*. | *Ghi chú:*
- [ ] **M-15 [⬜]** | **Ôn nhanh trước khi làm:** Mở việc *Chạy cả hệ thống bằng docker compose* (sắp đến hạn): Xuất hiện thẻ *"Ôn nhanh N thẻ từ «Docker cơ bản»"* ➔ Bấm **Ôn ngay** mở phiên ôn; ôn xong thẻ nhắc biến mất. | *Ghi chú:*
- [ ] **M-16 [⬜]** | Trong khung chi tiết việc, đổi tuỳ chọn *Nhắc đúc kết khi xong* thành **Không hỏi** ➔ Tick Hoàn thành: Hoàn toàn không hỏi đúc kết. | *Ghi chú:*
- [ ] **M-18 [⬜]** | Menu Không gian ➔ Cài đặt ➔ Tắt **Nhắc đúc kết**: Mọi việc nhỏ trong Không gian khi xong không bị hỏi. | *Ghi chú:*
- [ ] **M-19** | Mở **Bản đồ tri thức** ➔ Bật công tắc **Chỉ vòng Tri–Hành**: Chỉ hiển thị các cạnh tím (Áp dụng) và xanh lá (Đúc kết), mũi tên đúng chiều. | *Ghi chú:*
- [ ] **M-20** | Mở **Báo cáo tuần**: Thẻ *Vòng Tri–Hành tuần này* có thống kê tỉ lệ đúc kết, số bài học và ghi chú lớn lên nhiều nhất. | *Ghi chú:*
- [ ] **M-26 [⬜]** | Menu đổi loại mục: Thử chuyển 1 Ghi chú thành Việc ➔ Có hộp thoại cảnh báo xác nhận, các liên kết không hợp lệ bị gỡ an toàn. | *Ghi chú:*

---

## PHẦN 3 — Tính năng Mở rộng Bậc A & B (Tệp, NLP, Xếp lịch, Chia sẻ)

### Bậc A: Thêm nhanh NLP & Tri thức
- [ ] **M-30 [⬜]** | Ô Thêm nhanh: Gõ `Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h` ➔ Các chip xem trước hiện đúng thứ Sáu 17:00, ưu tiên Cao, Không gian Đồ án, ước lượng 2h ➔ Nhấn Enter tạo thành công. | *Ghi chú:*
- [ ] **M-31 [⬜]** | Thử các cú pháp NLP khác: `mai`, `17h` (không ngày), `15/11`, `cuối tuần`: Kết quả bóc tách ngày giờ chuẩn xác theo Doc 14 §4.1. | *Ghi chú:*
- [ ] **M-32 [⬜]** | Màn hình **Ghi chú** (Kho tri thức): Lọc theo *Có bài học*, tìm kiếm từ khoá, sắp xếp thẻ hoạt động đúng. | *Ghi chú:*
- [ ] **M-33 [⬜]** | Màn hình **Đúc kết ➔ Nhật ký bài học**: Chọn khoảng ngày, bấm **Xuất Markdown** ➔ Tải về file `.md` đúng cấu trúc bài học. | *Ghi chú:*
- [ ] **M-34 [⬜]** | Trong phần Liên kết liên quan ➔ Bấm **＋ nhãn** ➔ Nhập "dùng công thức ở đây" ➔ Enter: Nhãn lưu lại và tải lại trang vẫn còn. | *Ghi chú:*

### Bậc B: Xếp lịch, Tệp đính kèm, Chia sẻ chỉ xem
- [ ] **M-50 [⬜]** | Vào **Lịch ➔ Gợi ý xếp lịch ➔ Gợi ý cho 7 ngày tới**: Hệ thống gợi ý các khối thời gian cho việc có ước lượng ➔ Tick chọn một khối ➔ Bấm **Nhận**: Tạo thành công sự kiện `⏱ Tên việc` trên Lịch. | *Ghi chú:*
- [ ] **M-51 [⬜]** | Khung chi tiết ➔ **Tệp đính kèm**: Kéo thả 1 file ảnh (`.png`) và 1 file PDF vào: Tải lên thành công, nút con mắt 👁 xem trước được trực tiếp, tải về không bị lỗi tên tiếng Việt. | *Ghi chú:*
- [ ] **M-52 [⬜]** | **Kiểm tra an toàn file:** Thử tải lên file thực thi `.exe`, hoặc đổi đuôi file `.exe`/`.txt` thành `.png`: Hệ thống phát hiện nội dung thật và từ chối kèm thông báo rõ ràng. | *Ghi chú:*
- [ ] **M-53 [⬜]** | Bỏ mục chứa tệp vào Thùng rác rồi bấm **Xoá vĩnh viễn**: File vật lý trong thư mục `backend/uploads/` được dọn dẹp sạch sẽ. | *Ghi chú:*
- [ ] **M-54 [⬜]** | Cài đặt ➔ **Nhập ghi chú từ Markdown**: Chọn vài file `.md` có cú pháp `[[liên kết]]`: Nhập thành công và liên kết hiển thị trên Bản đồ. | *Ghi chú:*
- [ ] **M-55 [⬜]** | Nén 1 folder Obsidian thành `.zip` rồi nhập: Hệ thống tự động bỏ qua folder ẩn `.obsidian/`. | *Ghi chú:*
- [ ] **M-56 [⬜]** | Menu Không gian ➔ **Chia sẻ & thành viên ➔ Tạo liên kết chỉ xem**: Mở link trong tab ẩn danh ➔ Xem được mục công khai nhưng **KHÔNG** thấy bài học đúc kết cá nhân; bấm **Thu hồi link** thì link hết hạn ngay. | *Ghi chú:*
- [ ] **M-62 [⬜]** | Bình luận trong việc: Gõ `@Tên_người_dùng` ➔ Người được nhắc nhận thông báo chuông; chỉ tác giả mới có quyền sửa/xoá bình luận của mình. | *Ghi chú:*
- [ ] **M-63 [⬜]** | Giao việc cho thành viên khác: Người nhận thấy việc xuất hiện trong danh sách *Việc được giao cho tôi*. | *Ghi chú:*
- [ ] **M-65 [⬜]** | Thành viên B bấm hoàn thành một việc của thành viên A: B không bị hiện khung đúc kết; việc đó vẫn xuất hiện ở hàng chờ đúc kết của A. | *Ghi chú:*

---

## PHẦN 4 — Kiểm tra Chung: Giao diện, Mobile 390px & Phím tắt

- [ ] **M-40 [⬜]** | Giả lập Mobile (Chrome DevTools 390px): Mở thử khung đúc kết, tạo việc từ ghi chú, danh sách thẻ: Nút bấm không bị tràn lề, vùng cuộn hoạt động tốt. | *Ghi chú:*
- [ ] **M-41 [⬜]** | Kiểm tra chế độ **Giao diện sáng (Light mode)**: Màu tím/xanh lá của vòng Tri–Hành đọc rõ nét, chip trạng thái không bị mất tương phản chữ. | *Ghi chú:*
- [ ] **M-42** | Kiểm tra chế độ **Giao diện tối (Dark mode)**: Nền tối dịu mắt, đường liên kết trên bản đồ hiển thị rõ ràng. | *Ghi chú:*
- [ ] **M-43 [⬜]** | Điều hướng bằng bàn phím: Bấm phím `Tab` qua các nút bấm, ô nhập liệu đều có viền focus dễ nhìn thấy. | *Ghi chú:*
- [ ] **M-44 [⬜]** | Kiểm tra CRUD cơ bản cho cả 4 loại mục: Việc (Task), Ghi chú (Note), Sự kiện (Event), Tài liệu (Reference) hoạt động đồng bộ. | *Ghi chú:*
- [ ] **M-46 [⬜]** | Cách ly dữ liệu: Đăng nhập 2 tài khoản trên 2 trình duyệt độc lập ➔ Tài khoản A hoàn toàn không thấy bài học, hàng chờ hay ghi chú riêng của tài khoản B. | *Ghi chú:*

---

## PHẦN 5 — Kịch bản Diễn tập Demo 5–7 phút (Bảo vệ ĐATN)

> *Tập dượt trơn tru 10 bước vàng để demo cho hội đồng chấm:*

- [ ] **Bước 1 (Tri):** Mở Không gian *Học Docker* 🐳 ➔ Mở ghi chú *Docker cơ bản* (cho thấy lý thuyết, checklist hành động và thẻ ôn): *"Kiến thức ở đây không nằm yên"*.
- [ ] **Bước 2 (Áp dụng):** Bôi đen dòng *"Chạy cả hệ thống bằng docker compose"* ➔ Bấm **＋ Tạo việc** ➔ Việc nằm trong danh sách/Kanban và nhớ nguồn gốc sinh ra.
- [ ] **Bước 3 (Hành):** Kéo việc sang cột Hoàn thành ➔ Toast xuất hiện *"Rút kinh nghiệm luôn?"* ➔ Bấm **Đúc kết**.
- [ ] **Bước 4 (Đúc kết):** Nhập 1 bài học rút ra + 1 dòng câu hỏi thẻ ôn `Vì sao... :: Bởi vì...` ➔ Nhấn **Lưu bài học** ➔ Toast báo `+1 thẻ ôn`.
- [ ] **Bước 5 (Kiểm chứng):** Mở lại ghi chú *Docker cơ bản*: Phần *Bài học thực hành* dày thêm kiến thức thực chiến, tiến độ *Áp dụng* tăng lên 3/3.
- [ ] **Bước 6 (Ghi nhớ):** Mở trang **Ôn tập**: Thẻ vừa tạo xuất hiện trong lượt ôn thuật toán ngắt quãng SM-2.
- [ ] **Bước 7 (Gợi nhớ):** Mở một việc sắp đến hạn trong tuần: Hiện thẻ thông minh *"Ôn nhanh trước khi làm"*.
- [ ] **Bước 8 (Bản đồ):** Mở **Bản đồ tri thức** ➔ Bật *Chỉ vòng Tri–Hành*: Thấy rõ mạng lưới chu trình Tím (Áp dụng) ➔ Xanh lá (Đúc kết).
- [ ] **Bước 9 (Báo cáo):** Mở **Báo cáo tuần**: Trình bày biểu đồ năng suất, tỉ lệ đúc kết và ghi chú phát triển mạnh nhất.
- [ ] **Bước 10 (Bảo mật):** Chuyển sang tài khoản `admin`: Chứng minh Admin chỉ quản lý số lượng và vận hành, hoàn toàn không xem trộm được nội dung ghi chú người dùng.

---
*Lưu ý: Mọi ghi chú chi tiết, lỗi phát sinh, ý kiến muốn sửa/xoá/thêm xin ghi vào [plan/09_So_Tay_Ghi_Chu_Va_Thay_Doi.md](09_So_Tay_Ghi_Chu_Va_Thay_Doi.md).*
