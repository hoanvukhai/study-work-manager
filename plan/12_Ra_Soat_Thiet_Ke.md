# 12 — Rà soát thiết kế từng phần

> **19/11/2026 — ĐÃ LÀM (Phần 2, 5.1–5.3):** bỏ mọi liên kết tự động học↔làm (Áp dụng, Đúc kết, Đang áp dụng, Ôn nhanh trước khi làm, nhắc đúc kết, báo cáo vòng, AI soạn bài học, Cần học). Giữ liên kết thủ công, ghi chú/thẻ/Ôn tập/Tập trung và Việc/Lịch/Kanban/Mốc. Thẻ ôn thuộc về ghi chú, có nút «＋ Thêm thẻ». Menu chia hai nhóm Làm/Học; Tập trung có trang riêng. Chưa xoá bảng/cột trong CSDL. Câu định vị ở mục 1.2/1.3 nói «vòng» là bản cũ.


> Bắt đầu 14/11/2026. Đây **không phải** kiểm lỗi. Hai bên đi qua từng phần để hiểu hệ thống, rồi bàn nên giữ, sửa, bỏ hay thêm gì, cả chức năng lẫn giao diện.
>
> **Cách ghi:**
> - Mỗi ý một dòng, có mã (`1.3` = phần 1, ý 3).
> - Trạng thái: ✅ đã chốt · 🟨 nghiêng về, chờ chốt · ❓ còn mở.
>
> **Các bước sau đó:**
> - Xong 13 phần: Claude đọc lại toàn bộ file này cùng [plan/11](11_Ke_Hoach_Sua_Dot_2.md), phân tích, thiết kế lại một thể, rồi mới sửa code.
> - Kiểm lỗi kỹ ([plan/08](08_Checklist_Kiem_Thu.md), plan/11 §7) để sau khi sửa xong.

## Quy trình

1. Rà soát lần lượt 13 phần, ghi vào file này. Chưa sửa code, trừ lỗi chặn không xem được một phần nào đó.
2. Xong 13 phần: Claude phân tích toàn bộ, viết bản thiết kế lại (gộp plan/11 với file này). Bạn duyệt.
3. Sửa code một đợt theo bản đã duyệt.
4. Kiểm thử: Claude chạy kiểm thử tự động, bạn thử lại các luồng chính.
5. Viết báo cáo.

## Thứ tự 13 phần

| # | Phần | Trạng thái |
|---|---|---|
| 1 | Bức tranh tổng thể: ý tưởng, khái niệm, điều hướng | ✅ xong (1.6 chốt sau phần 8) |
| 2 | Hôm nay, ＋ Thêm, tìm kiếm | 🟨 đang bàn |
| 3 | Ghi chú và Bản đồ | |
| 4 | Việc và khung chi tiết | |
| 5 | Vòng Học – Làm: Áp dụng, Đúc kết (kèm AI) | |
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
| 1.2 | Vòng lặp cũng đang mang tên sản phẩm. Trong báo cáo gọi là **«vòng Học – Làm»** (tên gốc trong spec 31/10) | Đổi | ✅ | Hệ quả của 1.1. Bạn đồng ý 14/11 |
| 1.3 | Định vị: một chỗ chung cho học, làm việc, lưu trữ; dễ dùng; nhiều công cụ nhưng chỉ hiện cái mình bật; các công cụ nối với nhau | Định hướng | ✅ | Ý «các công cụ nối với nhau» (vòng Học – Làm) giữ làm điểm nhấn khi bảo vệ, để trả lời câu «khác gì Notion» |
| 1.4 | Người dùng chính: cá nhân phổ thông, không chuyên ngành, nhiều lứa tuổi. Làm nhóm là phụ | Định hướng | 🟨 | Xác nhận lại ở phần 9 |
| 1.5 | Bốn nguyên tắc cho cả đợt thiết kế lại: (1) ít khái niệm lúc đầu, mở dần; (2) menu không tự đổi; (3) chữ đời thường; (4) không ép quy trình | Nguyên tắc | 🟨 | Rút từ 1.3 và 1.4 |
| 1.6 | Điều hướng, chọn một trong ba: **A'** sửa nhẹ thanh trái hiện tại; **B** thanh trái cố định, tab công cụ trong Không gian, khung phải dùng chung; **C** hai cột trái kiểu Discord | Làm lại | 🟨 | Tạm theo B (bạn đồng ý 14/11): khi xem các phần sau, hình dung mỗi thứ nằm ở thanh trái, tab trong Không gian hay khung phải. Chốt sau phần 8. Chỉ đổi giao diện, không đổi CSDL |
| 1.7 | Tập trung (Pomodoro) giờ chỉ nằm trong trang Ôn tập, mà Ôn tập mặc định tắt, nên gần như không ai thấy | Sửa | 🟨 | Tác dụng phụ của việc bỏ thanh phải ngày 08/11 |
| 1.8 | AI hiện chỉ có ở 3 chỗ: nháp bài học khi đúc kết, gợi ý thẻ ôn từ ghi chú, tóm tắt tuần. Cân nhắc gom vào khung phải | Bàn | ❓ | Bàn ở phần 5 |
| 1.9 | docs/14 ghi 6 loại liên kết, code có 7 (thiếu «Học để làm») | Tài liệu | ✅ | Sửa khi đồng bộ tài liệu |

**Câu định vị (chốt 14/11, dùng cho báo cáo, không có tên sản phẩm):** «Hệ thống là một không gian làm việc cá nhân, gom học tập, công việc và lưu trữ vào một chỗ. Mỗi người tự chọn công cụ cho từng Không gian, và các công cụ nối với nhau: ghi chú thành việc, việc xong thành bài học, bài học thành thẻ ôn.»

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

---

## Phần 2 — Hôm nay, ＋ Thêm, tìm kiếm (14/11)

### Claude nhận xét trước khi xem

- **Được:**
  - «Hôm nay làm gì?» có lý do kèm theo.
  - ＋ Thêm là một chỗ chung cho 4 loại, gõ được câu tiếng Việt thường.
  - Khối nào trống thì tự ẩn.
- Hôm nay có thể hiện tới 10 khối cùng lúc, không rõ khối nào quan trọng nhất.
- Hôm nay (Tất cả) và Tổng quan (một Không gian) là hai trang khác hẳn nhau nhưng dùng chung một mục menu.
- Cú pháp gõ nhanh `!cao @Đồ_án ~2h` mạnh nhưng người phổ thông khó biết, vì ô nhập chỉ gợi ý một ví dụ.
- Dải «Đã làm x/y việc» tính trên mọi việc từ trước tới nay, không phải hôm nay. Dải này cũng chỉ đếm việc của mình, không đếm việc trong Không gian chung.
- Việc và Sự kiện của ngày nằm ở hai khối riêng.
- Tìm kiếm phân biệt dấu: gõ «do an» không ra «Đồ án» (đã có trong plan/11 C7).

### Ý của bạn

(chờ)

### Kết luận và việc cần làm

(chờ)

---

## Ý kiến phát sinh khi bàn phần 2 (19/11)

Sau khi đọc giải thích về Đúc kết, bạn thấy việc học và việc làm **nối qua nhau như hiện tại rất dễ rối**. Bạn muốn:
- bỏ kiểu «học nối với việc làm, việc làm nối với học»;
- xây phần học và phần làm **riêng, cùng nằm trong một Không gian**;
- người dùng tự tạo bên làm, tự tạo bên học, **không đi qua nhau**.

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 5.1 | Tách học và làm thành hai phần độc lập trong một Không gian. Bỏ các bước tự động nối chúng: Tạo việc từ ghi chú (Áp dụng), hộp «Bạn rút ra gì?» (Đúc kết), hàng chờ đúc kết, Cần học «học để làm», nhắc ôn trước khi làm | Làm lại | 🟨 | Bạn đề xuất 19/11. Chờ Claude phân tích tác động (code, kiểm thử, báo cáo) rồi chốt |
| 5.2 | Hệ quả với 1.2 và câu định vị 1.3: «vòng Học – Làm» và câu «các công cụ nối với nhau» phải viết lại nếu chốt 5.1 | Báo cáo | ❓ | Phụ thuộc 5.1 |
| 5.3 | Hệ quả với 1.6: hợp với hướng B, tab trong Không gian chia thành nhóm Làm và nhóm Học. Cũng gần ý QD-25 (hai module trong Không gian, 02/11) | Điều hướng | 🟨 | Phụ thuộc 5.1. Có thể bị thay bằng 6.1 |

## Ý kiến phát sinh 19/11 chiều — gộp Học/Làm, chuyển sang «lõi + tiện ích»

### Ý của bạn
- Chia menu thành nhóm Học và nhóm Làm làm bạn rất khó thiết kế, nhiều chỗ xung đột.
- Tên đề tài không đổi được, chỉ đổi khái niệm: hệ thống là **một nơi vừa làm việc vừa học tập**, không chia hai bên.
- Đưa các tính năng vào Cài đặt, người dùng **tự bật như tiện ích mở rộng (extension)**. Về sau thêm dần tính năng riêng cho học, riêng cho làm; ai cần gì bật nấy.

### Claude phân tích
- Gốc của sự khó chịu: đang xếp **công cụ** theo **mục đích**. Gần như công cụ nào cũng dùng cho cả hai (Việc, Ghi chú, Lịch, Tập trung, Mốc, Báo cáo tuần); chỉ Ôn tập là rõ «học». Nên lần nào thiết kế cũng vướng câu «cái này thuộc bên nào».
- Mục đích học hay làm thuộc về **nội dung**, mà nội dung đã có chỗ: **Không gian** (Học Docker, Đồ án, Freelance).
- Hai trục độc lập: Không gian = để vào đâu; Tiện ích = dùng công cụ gì. Các hướng trước (hai khu, vòng Tri–Hành, nhóm Làm/Học) đều trộn hai trục nên lần nào cũng vỡ.
- Hợp với nguyên tắc 1.5: ít khái niệm lúc đầu, mở dần; menu không tự đổi; không ép quy trình.

### Kết luận và việc cần làm

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 6.1 | Bỏ nhóm Học/Làm trên menu. Hệ thống = lõi chung + tiện ích bật thêm | Làm lại | 🟨 | Thay 5.3 |
| 6.2 | Phần luôn có: xem menu ngoài (6.9), menu trong (6.10), thanh phải (6.11) | Giữ | 🟨 | Sửa 14:45 |
| 6.3 | Tính năng (Cài đặt Không gian → Tính năng): Bảng Kanban, Mốc, Ôn tập, Tập trung, Bản đồ ghi chú, Trợ lý AI, Thanh tiến độ. Mỗi cái có nhãn Học tập / Công việc / Chung | Thêm | 🟨 | Sửa 14:45: dùng chữ «Tính năng» của bạn. Sau này: Thời khoá biểu, Điểm, Theo dõi giờ làm, Khách hàng, Thói quen… |
| 6.4 | Bật **theo từng Không gian**, như Firebase bật sản phẩm cho từng project; dùng tiếp cờ `spaces.settings`, không cần migration. Vào Không gian khác là sang chỗ khác nên menu khác là đúng | Giữ | 🟨 | Sửa 14:45: bỏ đề xuất bật ở cấp tài khoản |
| 6.5 | Học/Làm còn lại dưới dạng gợi ý ở **mẫu lúc tạo Không gian**: Học một kỹ năng → Ôn tập, Tập trung; Dự án → Kanban, Mốc; Trống | Giữ | 🟨 | Sửa 14:45: bỏ câu hỏi lần đầu; mẫu đã có sẵn |
| 6.6 | Thanh công cụ **chỉ có ở trang thật sự cần**: soạn ghi chú (định dạng, ＋ Thêm thẻ khi bật Ôn tập, AI gợi ý khi bật AI), trang Việc (Danh sách/Bảng khi bật Kanban, lọc), Lịch. Bỏ hàng chip bật/tắt (MOD-05) | Bỏ | 🟨 | Sửa 14:45 theo ý bạn |
| 6.7 | Báo cáo: «một lõi chung + hai bộ tiện ích học tập và công việc», kiến trúc tiện ích có điểm gắn | Báo cáo | ❓ | Viết lại 1.2, 1.3 |

### Phân rõ ngoài / trong (19/11 14:45)

**Ý của bạn**
- Phân rõ menu ở ngoài (trang chủ) và ở trong (project), theo kiểu Canva, Figma, Firebase như đã nói trước đây.
- Tính năng chỉ hiện khi vào trong project. Đồng hồ Tập trung là tính năng, không phải thứ của thanh phải.
- Xác định cài đặt nào của hệ thống, cài đặt nào của project; thông báo có cần chia không.
- Hàng chip khi chọn Không gian không phải thanh công cụ, nó thuộc phần tính năng. Thanh công cụ chỉ dành cho tính năng thật sự cần.

**Claude phân tích**
- Đúng là đã nói theo Canva/Figma/Firebase (plan/09 MOD-01, ADD-02; `design/Huong_Thiet_Ke_Giao_Dien_Kieu_Google.md` «khung hai thanh kiểu Firebase»), nhưng mới lấy cái vỏ (lưới thẻ, hai thanh), chưa lấy cấu trúc hai tầng.
- Hiện Không gian là **bộ lọc** trên cùng một menu (ô chọn Tất cả / Không gian). Ba ứng dụng kia coi project là **một nơi để bước vào**. Hệ quả của kiểu bộ lọc: menu đổi khi chọn Không gian; Hôm nay và Tổng quan chung một mục; tính năng không rõ thuộc đâu; bật/tắt nằm ở ba chỗ (trang Chức năng, menu ⋯, hàng chip).
- Ý cho báo cáo: ngoài thấy toàn cảnh học và làm cùng lúc; trong tập trung vào một việc học hoặc một dự án với đúng tính năng nó cần.
- Khi code có thể giữ đường dẫn hiện có (`?space=`): có `?space=` là ở trong, không có là ở ngoài.

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 6.8 | Hai tầng như Firebase/Figma/Canva: **Ngoài** (Trang chủ) và **Trong** (một Không gian), mỗi tầng một menu. Bỏ ô chọn phạm vi «Tất cả / Không gian» kiểu bộ lọc | Làm lại | 🟨 | Thay hướng B ở 1.6 bằng «thanh trái hai chế độ» |
| 6.9 | Menu ngoài: + Thêm, Trang chủ, Không gian, Lịch tổng, Báo cáo tuần, Đã ghim; thế là đủ. Trang chủ: việc và sự kiện hôm nay của mọi Không gian, khối tóm tắt từ tính năng (vd «5 thẻ cần ôn →»), «Xem tất cả việc →». Thùng rác, Lưu trữ ở Cài đặt → Dữ liệu | Làm lại | ✅ | Bạn chốt 14:56 |
| 6.10 | Menu trong: ← Trang chủ, tên Không gian ▾ ⚙, + Thêm, Tổng quan, Việc, Ghi chú, Lịch (luôn có), các tính năng đang bật, «+ Thêm tính năng». Kanban là cách xem trong Việc, Bản đồ là cách xem trong Ghi chú. Không có trang báo cáo riêng: Tổng quan có tiến độ, Báo cáo tuần ở ngoài lọc theo Không gian | Làm lại | ✅ | Bạn để Claude chọn 14:56 |
| 6.11 | Thanh phải giống nhau ở hai tầng: Tìm kiếm, Thông báo, Cài đặt hệ thống, Sáng/Tối, Quản trị (admin), Tài khoản. Tập trung chuyển thành tính năng; khi đang chạy hiện đồng hồ nhỏ trên thanh phải | Đổi | 🟨 | |
| 6.12 | Cài đặt hai cấp. **Hệ thống:** tài khoản, thông báo (kênh, giờ yên lặng, nhắc trước, bản tin), kết nối (.ics, AI), dữ liệu (nhập, xuất, Thùng rác, Lưu trữ), bảo mật. **Không gian:** chung (tên, biểu tượng, mục tiêu, hạn), tính năng, thành viên & chia sẻ, hoạt động, lưu trữ/xoá | Đổi | 🟨 | Gom trang Chức năng và menu ⋯ của Không gian vào Cài đặt Không gian |
| 6.13 | Thông báo: **một chuông chung**. Mỗi dòng ghi tên Không gian; ở trong lọc được «Chỉ Không gian này». Chung: hệ thống, bản tin hằng ngày, lời mời. Của Không gian: sắp hạn, quá hạn, sự kiện, hết bị chặn, được giao, bình luận, nhắc tên, thẻ cần ôn. Nút tắt tiếng từng Không gian để sau | Đổi | 🟨 | |
| 6.14 | Luật lõi: 4 loại mục (Việc, Ghi chú, Sự kiện, Tài liệu) là lõi nên Tổng quan, Việc, Ghi chú, Lịch luôn có; mọi thứ khác là tính năng bật/tắt. Mẫu lúc tạo chọn sẵn tính năng. Bỏ công tắc Ghi chú, Lịch | Chốt | ✅ | Tắt Lịch thì sự kiện của Không gian không có chỗ hiện bên trong |
| 6.15 | Mỗi mục thuộc **đúng một** Không gian. Khi đăng ký tạo sẵn một Không gian trắng thường (không có «Hộp nhận»). Xoá Không gian thì cả Không gian và mục vào Thùng rác | Chốt | ✅ | Sửa 15:10 theo ý bạn; chi tiết ở plan/14 (HT-13 → HT-16) |
| 6.16 | Migration: tạo Không gian trắng cho ai chưa có hoặc còn mục chưa xếp; mục đang ở nhiều Không gian giữ nơi gắn sớm nhất | Kỹ thuật | 🟨 | plan/14 mục 6 |
| 6.17 | Tạo Không gian bằng mô tả: AI chọn mẫu, tính năng và vài việc khởi đầu | Để sau | ⏳ | Giai đoạn sau |

**Ba luật để thiết kế về sau (chốt 19/11)**
1. Ngoài = gộp mọi Không gian, chỉ xem và dẫn vào; không có tính năng.
2. Trong = một Không gian: lõi luôn có, còn lại là tính năng bật/tắt.
3. Mỗi mục thuộc đúng một Không gian.

**Thi công:** xem [plan/14](14_Thi_Cong_Hai_Tang.md) (H0 → H13). Bạn chốt thêm lúc 15:05–15:10: Bảng Kanban và Bản đồ luôn có; có trang «Tất cả việc» qua link trên Trang chủ; mỗi mục thuộc đúng một Không gian; xoá Không gian vào Thùng rác; Không gian trắng thay cho «Hộp nhận».


## Trạng thái thi công (19/11, cuối ngày)

Phần 6 (hai tầng, 6.8 → 6.16) đã làm xong theo `plan/14` (H0 → H13), chờ bạn test một lượt. 6.17 (tạo Không gian bằng AI) để giai đoạn sau. Các phần còn lại của buổi rà soát chưa bàn tới vẫn giữ nguyên.

---

## Phần 7 — Làm lại tầng ngoài: Trang chủ, menu, thêm mục (20/11)

### Ý của bạn
- Ở ngoài, «＋ Thêm» chỉ nên để thêm Không gian (hoặc bỏ hẳn). Thêm việc, ghi chú… làm bên trong.
- Bỏ thẻ «Làm quen».
- Bỏ «.. : ..» vì sẽ thiết kế lại theo hướng khác. Claude hiểu là cú pháp «Câu hỏi :: Trả lời» tạo thẻ ôn trong ghi chú, chờ bạn xác nhận.
- Trang chủ hiện nhiều thứ nhưng không chi tiết, mỗi thứ một phần: Không gian và mục mới sửa gần đây; Lịch chỉ hôm qua, hôm nay, ngày mai hoặc trong tuần; Báo cáo tuần cũng chỉ tóm tắt.
- Hỏi: Báo cáo tuần thuộc Tổng quan hay là trang riêng?
- Không thấy Thùng rác, Lưu trữ, Tất cả việc (chỉ có trong ô tìm kiếm). Có thể bỏ thanh phải, đưa những thứ thiếu sang menu trái vì menu ngoài đang trống.

### Hiện trạng
- ＋ Thêm ở ngoài mở hộp thêm Việc/Ghi chú/Sự kiện/Tài liệu và bắt chọn Không gian (sửa sáng 20/11, `2c8b03c`).
- Báo cáo tuần là trang riêng ở menu ngoài, lọc được theo Không gian (`?only=`). Bên trong Không gian không có báo cáo; Tổng quan chỉ có thanh tiến độ.
- Thùng rác, Lưu trữ nằm ở ⚙ Cài đặt → Dữ liệu và trong Ctrl+K. Tất cả việc là link cuối Trang chủ (HT-13) và lệnh trong Ctrl+K.
- Thanh phải: thêm 01/11, bỏ 08/11 (DEL-02, «rời rạc»), thêm lại 19/11 (`230b95b`, HT-09).

### Claude phân tích
- Trang chủ và Tổng quan nên là cùng một kiểu trang ở hai tầng: các khối tóm tắt, mỗi khối có «Xem tất cả →» sang trang chi tiết. Tổng quan đã theo kiểu này; Trang chủ hiện là danh sách gợi ý dài cộng thẻ hướng dẫn nên trông «chi tiết».
- Menu ngoài chỉ có 4 mục nên trống, trong khi 3 trang hay dùng (Tất cả việc, Lưu trữ, Thùng rác) phải tìm qua Ctrl+K. Đưa vào thanh trái vừa lấp chỗ trống vừa dễ thấy.
- Thanh phải đã hai lần thêm rồi bỏ. Đề xuất chốt luật: mọi điều hướng và công cụ cá nhân ở thanh trái; phía phải chỉ dành cho khung chi tiết mục (trượt ra khi mở). Nội dung rộng thêm khoảng 56 px.
- «Ngoài chỉ tạo Không gian» giống Firebase, Figma: ngoài là sảnh, tạo đồ ở trong phòng. Hệ quả: hộp ＋ Thêm bỏ hẳn ô «Không gian» (luôn là Không gian đang đứng), bỏ «@Đồ_án» khỏi dòng gợi ý.

### Đề xuất (chốt 20/11 14:33)

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 7.1 | Một thanh trái cho cả hai tầng, bỏ thanh phải. Trên cùng có ô Tìm kiếm (Ctrl K). Cuối thanh: Thông báo, Cài đặt, Sáng/Tối, Tài khoản (Quản trị nếu là admin); đồng hồ Tập trung đang chạy cũng hiện ở đây | Làm lại | ✅ | Thay HT-09. Điện thoại giữ thanh trên và thanh dưới. Bạn chốt 20/11 14:33 |
| 7.2 | Menu ngoài: ＋ Không gian mới, Trang chủ, Không gian, Tất cả việc, Lịch, Báo cáo tuần, Đã ghim; dồn cuối: Lưu trữ, Thùng rác | Đổi | ✅ | Thay HT-03, HT-13. Cài đặt → Dữ liệu chỉ còn Nhập, Xuất |
| 7.3 | Ngoài chỉ tạo Không gian. Thêm mục chỉ ở trong: ＋ Thêm (C) luôn vào Không gian đang đứng, hộp thêm bỏ ô «Không gian». Ở ngoài, Tất cả việc và Lịch không có nút thêm; phím C chỉ nhắc «Vào một Không gian để thêm». Chuyển Không gian vẫn ở khung chi tiết | Đổi | ✅ | Bỏ phần sửa sáng 20/11 (ô chọn bắt buộc, tạo nhanh Không gian trong hộp thêm). Phím C bỏ hẳn (xem 7.8) |
| 7.4 | Bỏ thẻ «Làm quen» và dải cuối Trang chủ. Người mới được hướng dẫn bằng khối trống (vd «Chưa có việc. Vào Không gian của tôi để thêm →») | Bỏ | ✅ | Bạn yêu cầu |
| 7.5 | Trang chủ là các khối tóm tắt, thứ tự cố định, khối rỗng thì ẩn: Lời mời, Được giao (khi có); Hôm nay (≤5 việc, tick xong tại chỗ); Lịch 3 ngày (hôm qua, hôm nay, mai); Không gian gần đây (4 thẻ nhỏ); Mới sửa gần đây (6 mục mọi loại); Tuần này (việc xong, phút tập trung, thẻ đã ôn, so tuần trước); Ôn tập (thẻ đến hạn theo Không gian) | Làm lại | ✅ | Lịch 3 ngày: bạn để Claude chọn. Máy chủ thêm «mục mới sửa» mọi loại và số việc sắp hạn theo Không gian |
| 7.6 | Báo cáo tuần giữ trang riêng (chọn tuần, biểu đồ, tóm tắt AI, lọc theo Không gian). Trang chủ có khối «Tuần này» của mọi Không gian; Tổng quan có khối «Tuần này» của riêng Không gian đó, bấm sang trang báo cáo đã lọc sẵn | Đổi | ✅ | Trả lời câu hỏi «báo cáo thuộc đâu» |
| 7.7 | Bỏ cú pháp «Câu hỏi :: Trả lời». Hướng gợi ý: thẻ ôn là thứ riêng của tính năng Ôn tập (trang Ôn tập có ＋ Thẻ với Mặt trước, Mặt sau); trong ghi chú bôi đen một đoạn → «Tạo thẻ» (thẻ gắn với ghi chú, không ghi gì vào nội dung). Thẻ cũ giữ nguyên | Làm lại | ⏳ | Bạn đồng ý hướng này (20/11 14:33) nhưng làm ở đợt riêng «Chi tiết chức năng» (xem cuối phần). Đụng tới: đồng bộ thẻ khi lưu ghi chú, nút ＋ Thêm thẻ, nhập Markdown, AI gợi ý thẻ, test P3, câu chuyện 1 |
| 7.8 | Bỏ các phím tắt (C mở hộp Thêm, Ctrl+K mở tìm kiếm…) và chữ gợi ý phím tắt. Enter, Esc trong hộp thoại vẫn giữ | Bỏ | ✅ | Bạn yêu cầu 20/11 14:33, «trước hết là thế» |
| 7.9 | Bỏ ô Tìm kiếm khỏi thanh trái (mọi trang trong ô tìm kiếm đã có trên menu). Thông báo chuyển xuống chân thanh, bấm mở trang Thông báo. Tìm việc dùng ô «Tìm việc» trong trang Việc | Bỏ | ✅ | Bạn yêu cầu 20/11 15:27. Sửa luôn lỗi nút thu gọn bị đẩy ra ngoài mép thanh |
| 7.10 | Tên trong app «Orbit», logo hành tinh có quỹ đạo, dòng phụ «Học tập và làm việc» (thanh trái, trang đăng nhập/đăng ký; tab, PWA, email, thông báo đẩy đổi theo). Ngay dưới logo là hàng tài khoản [ảnh, tên ▾] cạnh chuông Thông báo; bấm tên mở bảng: Cài đặt, Quản trị (admin), Giao diện Sáng/Tối/Theo máy, Đăng xuất. Bỏ chân thanh: cuối thanh chỉ còn Lưu trữ, Thùng rác (ở ngoài) và đồng hồ Tập trung khi đang chạy. Thanh thu gọn: ảnh và chuông xếp dọc, bảng mở sang phải | Đổi | ✅ | Bạn chốt 20/11 15:53 (QD-40). Thay phần chân thanh của 7.1, 7.9. Sửa lỗi chuông đè lên tên. Báo cáo, slide vẫn không nêu tên (1.1) |

### Thứ tự làm khi đã chốt
1. 7.1, 7.2, 7.3, 7.4: khung và menu.
2. 7.5, 7.6: Trang chủ, khối «Tuần này» ở Tổng quan, thêm API.
3. 7.7 làm một đợt riêng (đụng máy chủ, nhập dữ liệu, test).

Test tự động chạy một lần sau khi xong cả đợt.

### Ý của bạn khi chốt (20/11 14:33)
- Dùng 1 menu (chỉ thanh trái); bỏ thanh phải vì đã gộp.
- Thẻ ôn: theo hướng Claude gợi ý, nhưng làm ở đợt riêng về chi tiết từng chức năng (thêm, sửa, xoá), vì sau còn phải liệt kê và sửa nhiều.
- Lịch trên Trang chủ: Claude chọn cho hợp lý (chọn 3 ngày: hôm qua, hôm nay, mai; cả tuần xem ở trang Lịch).
- Bỏ các phím tắt. Bỏ tạo ở ngoài: phải vào trong Không gian mới tạo được, ở ngoài chỉ tạo Không gian.

### Ý của bạn về đầu và chân thanh trái (20/11 15:39 → 15:53)
- Dòng giới thiệu dưới tên bị cắt «...» trông xấu, viết ngắn lại. Tìm tên, logo, khẩu hiệu mới; dùng tên tiếng Anh, thử vài cái.
- Ở góc dưới, Thông báo bị đè lên tên. Đề xuất: gộp Cài đặt với tên (bấm ra bảng), Thông báo cạnh tên, đẩy cả khối lên ngay dưới logo; hỏi Sáng/Tối để đâu, có nên dùng bảng bật ra không.
- Chốt (15:53): chọn Orbit; dòng phụ chỉ cần «Học tập và làm việc»; menu làm như Claude đề xuất (mục 7.10).

## Phần 8 — Bên trong Không gian: một phòng làm việc riêng (20/11)

### Ý của bạn
- Vào một Không gian phải thấy như bước vào một không gian làm việc riêng: menu và mọi thứ bên trong khác hẳn bên ngoài, giống Canva, Figma, Firebase.

### Hiện trạng
- Bên trong dùng lại đúng thanh trái của bên ngoài (logo Orbit, hàng tài khoản), chỉ đổi danh sách mục: ← Trang chủ, ô chọn Không gian ▾ ⚙, ＋ Thêm, Tổng quan, Việc, Ghi chú, Lịch, Tính năng. Khung giữ nguyên nên không có cảm giác «vào phòng».
- Màu riêng của Không gian (`space.color`) mới chỉ dùng ở ô biểu tượng trên Tổng quan.

### Canva, Figma, Firebase làm thế nào
- Figma: ngoài là trình duyệt tệp; mở tệp là khung khác hẳn, có thanh điều hướng riêng của tệp ở bên trái, bảng trái ghi tên tệp, dự án, trang, lớp. Lối về là logo Figma → «Back to files»; nhiều người phàn nàn lối này khó thấy.
- Canva: trang chủ có thanh bên riêng; mở thiết kế là trình biên tập với thanh bên gồm các thẻ đổi theo loại thiết kế, thanh trên có tên thiết kế và Chia sẻ; nút Home luôn ở góc trái để về.
- Firebase: ngoài là danh sách dự án; vào dự án thì thanh trái liệt kê sản phẩm theo nhóm, có «Project shortcuts» (sản phẩm hay dùng) và «All products»; tên dự án ▾ ở trên để đổi dự án.
- Điểm chung: (1) bên trong lấy tên và nhận diện của thứ đang mở thay cho nhận diện ứng dụng; (2) menu là công cụ của riêng thứ đó và thêm bớt được; (3) một lối về rõ ở góc trên trái; (4) tài khoản, thông báo lùi về một góc.

### Đề xuất (chốt 20/11 16:23)

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 8.1 | Máy tính, khi ở trong: thay thanh trái bằng thanh biểu tượng hẹp (khoảng 72 px, biểu tượng có chữ nhỏ bên dưới như Canva). Trên cùng «Trang chủ» (logo Orbit nhỏ, lối về luôn thấy); rồi Tổng quan, Việc, Ghi chú, Lịch, các tính năng đang bật, «＋ Tính năng» (chủ); dưới cùng ⚙ Cài đặt Không gian và đồng hồ Tập trung khi đang chạy | Làm lại | ✅ | Ngoài giữ thanh trái hiện tại. Rút kinh nghiệm Figma: lối về phải có chữ, không giấu sau logo |
| 8.2 | Thanh trên của Không gian: ô biểu tượng màu Không gian + tên ▾ (đổi Không gian), nhãn «Chỉ xem» với người xem. Bên phải: ảnh thành viên + «Chia sẻ» (chủ), «＋ Thêm» (trừ người xem), chuông Thông báo, ảnh tài khoản (mở bảng tài khoản như ở ngoài) | Mới | ✅ | Tiêu đề trang (Việc, Ghi chú…) giữ trong nội dung như hiện nay |
| 8.3 | Màu Không gian là màu nhấn bên trong: ô biểu tượng, mục đang chọn ở thanh biểu tượng, nút ＋ Thêm | Mới | ✅ | Đổi màu ở Cài đặt Không gian → Chung |
| 8.4 | Điện thoại: giữ thanh trên và thanh dưới hiện có, thanh trên thêm màu Không gian | Đổi | ✅ | |

### Tham khảo thêm (20/11 16:18, bạn hỏi Notion, Obsidian và app khác)
- Notion: một thanh bên cho mọi thứ; bấm tên workspace ở đầu thanh để đổi workspace, vào cài đặt; Teamspaces chỉ là một mục trong cùng thanh. Không đổi khung khi vào.
- Obsidian: mỗi vault là một thế giới riêng; dải biểu tượng (ribbon) bên trái chứa lệnh hay dùng; đổi vault ở góc dưới trái. Người dùng hay xin cách đổi vault nhanh hơn.
- Slack (thiết kế 2023): dải trái Home, DMs, Activity, Later, More; đổi workspace ở biểu tượng góc trên trái. Bỏ cột workspace luôn hiện làm người dùng nhiều workspace phản đối, Slack phải cho bật lại.
- Trello: mỗi bảng có màu hoặc ảnh nền riêng, ai xem cũng thấy; thanh trái đổi màu theo bảng, có người phàn nàn vì làm nhạt màu điều hướng.
- Jira: từ 1/9/2025 đổi «project» thành «space», tức vùng chứa công việc, đúng ý «Không gian» của mình.

### Ba kiểu

| Kiểu | Ví dụ | Mạnh | Yếu |
|---|---|---|---|
| Đổi khung khi vào | Canva, Figma, Firebase, Obsidian | Cảm giác «vào phòng» rõ nhất | Đổi phòng phải ra rồi vào; lối về dễ bị giấu |
| Một khung, đổi ở góc trên | Notion, Slack | Quen tay, đổi nhanh | Ít cảm giác phòng riêng |
| Mỗi phòng một màu | Trello | Rẻ, nhìn là biết đang ở đâu | Màu đậm làm khó đọc |

Chọn: kiểu 1 (đúng ý bạn) + màu của kiểu 3 (chỉ làm màu nhấn, không tô cả nền) + đổi nhanh của kiểu 2 (tên ▾ ở thanh trên, Không gian đã ghim lên đầu).

### Nền móng để sau nâng cấp an toàn (làm cùng đợt)

| Mã | Nội dung | Loại | TT | Ghi chú |
|---|---|---|---|---|
| 8.5 | Ranh giới khung: khung trong (`SpaceShell`) và khung ngoài tách riêng, layout chọn theo tầng; các trang không biết mình nằm trong khung nào | Mới | ✅ | Sau đổi giao diện khung không phải sửa trang |
| 8.6 | Một danh mục công cụ của Không gian (id, nhãn, biểu tượng, đường dẫn, nhóm, cờ tính năng, quyền); thanh biểu tượng, thanh dưới điện thoại, trang «＋ Tính năng» cùng đọc | Đổi | ✅ | Sau thêm công cụ mới, cho ghim, sắp xếp, ẩn chỉ cần thêm dữ liệu |
| 8.7 | Bộ màu Không gian (`--space-accent`, bản nhạt, màu chữ trên nền) tính một lần từ `space.color`, kiểm độ tương phản cho nền sáng và tối | Mới | ✅ | Sau thêm ảnh bìa, chủ đề riêng |
| 8.8 | Một hàm tạo đường dẫn vào Không gian, thay khoảng 16 chỗ đang tự ghép `?space=` | Đổi | ✅ | Sau đổi sang đường dẫn `/s/<id>/…` chỉ sửa một chỗ (cộng chuyển thư mục trang và sửa 33 chỗ trong e2e) |

### Chốt và thi công (20/11 16:23)
- Bạn chốt: trước hết theo hướng ban đầu (8.1–8.4). Nền móng 8.5–8.8 làm luôn vì không đổi giao diện.
- Đã làm: `SpaceShell` (thanh biểu tượng `SpaceRail` + thanh trên `SpaceTopBar`), `HomeShell` cho sảnh và điện thoại; layout chọn khung theo tầng. Danh mục `SPACE_TOOLS` ở `lib/features.ts` + `spaceToolIcons.ts`; màu ở `lib/space-theme.ts` (màu nhấn tự pha cho đủ tương phản ≥ 5:1 trên nền sáng và tối); hàm `spaceUrl()` ở `lib/space-url.ts` thay 14 chỗ tự ghép `?space=`.
- Điện thoại: thanh trên có dải màu Không gian, nút ＋ ở thanh dưới mang màu Không gian; ngăn kéo ☰ dùng chung danh mục công cụ.

### Để sau
- Đường dẫn dạng `/s/<id>/…` như Figma, Firebase.
- Người dùng tự ghim, sắp xếp, ẩn công cụ trên thanh (như Obsidian, Canva, Firebase).
- Ảnh bìa Không gian trên Tổng quan (như Trello).
- Dải biểu tượng các Không gian để đổi một chạm (như cột workspace của Slack).
- Nhớ trang mở gần nhất của từng Không gian.

## Phần 9 — Tính năng lớn, tính năng nhỏ và tiện ích (20/11, chỉ phân tích)

### Ý của bạn
- Thiết kế lại các tính năng lớn; bước này chỉ phân tích. Về sau mọi thứ dựa vào tính năng lớn, tính năng nhỏ thuộc tính năng lớn.
- Ví dụ Mốc thuộc Công việc, mở rộng về sau cũng theo cách đó. Tập trung hiện ở thanh trên.
- Sẽ còn rất nhiều tính năng thêm dần, cần một cách thống nhất để sau này không phải sửa, gộp tính năng nhỏ vào tính năng lớn.

### Hiện trạng
- Thanh biểu tượng trộn hai cấp: phần lõi (Tổng quan, Việc, Ghi chú, Lịch) đứng ngang hàng với ba tính năng bật tắt (Mốc, Ôn tập, Tập trung), dù Mốc chỉ là một loại Việc (`ObjectKind.MILESTONE`) và Tập trung không có loại mục riêng (chỉ ghi `StudySession`, gắn tuỳ ý vào một mục).
- Nhãn nhóm đã có trong code (`FEATURES[].tag`: Công việc, Học tập, Chung) nhưng chưa dùng để xếp chỗ.
- Dữ liệu: 4 loại mục (`TASK`, `NOTE`, `EVENT`, `REFERENCE`), kind `MILESTONE` và `LEARNING` (cũ); thẻ ôn `Flashcard` bắt buộc gắn một mục (`objectId`); phiên tập trung `StudySession`.
- Khoá cài đặt Không gian đang dùng: `enableMilestones`, `enableReview`, `enableFocus`, `enableProgress`; khoá cũ không còn dùng: `enableKanban`, `enableCalendar`, `enableNotes`.

### Mô hình ba lớp
1. **Tính năng lớn (khu):** sở hữu loại mục riêng, có trang riêng; mỗi khu đúng một mục trên thanh biểu tượng.
2. **Tính năng nhỏ:** thuộc đúng một khu; hiện thành tab, trường, hành động hoặc khối trong trang của khu; bật tắt nằm trong nhóm của khu; không bao giờ có mục riêng trên thanh.
3. **Tiện ích dùng chung:** dùng được cho mọi khu; ở thanh trên (＋ Thêm, Tập trung, Thông báo, tài khoản; sau: Tìm, AI) hoặc trong khung chi tiết mục (Liên kết, Bình luận, Tệp, Nhắc, Lặp lại, Lịch sử).

### Năm khu đề xuất

| Khu | Sở hữu | Tính năng nhỏ hiện có | Chừa chỗ cho | Bật tắt |
|---|---|---|---|---|
| Tổng quan | Không có, gom khối của các khu | Tiến độ, Tuần này, Việc sắp hạn | Khối của khu mới | Luôn có |
| Công việc (đổi từ «Việc») | Việc, Mốc | Danh sách, Bảng, Mốc | Dòng thời gian, Việc con, Giao việc, Chấm công | Luôn có; Mốc, Tiến độ bật tắt trong nhóm |
| Ghi chú | Ghi chú, Tài liệu | Thẻ, Bản đồ | Mẫu ghi chú, Bảng trắng | Luôn có |
| Lịch | Sự kiện, cộng mục có ngày của các khu khác | Tuần, Tháng | Gợi ý xếp lịch (CT-02), đồng bộ lịch | Luôn có |
| Học tập (đổi từ «Ôn tập») | Thẻ ôn, lượt ôn | Ôn hôm nay | Bộ thẻ (CT-01), Thống kê, Kiểm tra, Lộ trình | Bật tắt cả khu |

Tiện ích: Tập trung (bật tắt), ＋ Thêm, Thông báo, tài khoản; sau này: Tìm trong Không gian, trợ lý AI.

### Hợp đồng của một khu (7 chỗ cắm)
Mỗi khu khai báo đủ: (1) trang và các tab; (2) loại mục trong ＋ Thêm; (3) khối trên Tổng quan; (4) nguồn cho Lịch (mục có ngày); (5) phần trong Báo cáo tuần; (6) loại thông báo; (7) nhóm trong Cài đặt → Tính năng. Kèm theo: điểm nối sang khu khác phải khai báo rõ (vd Học tập thêm nút «Tạo thẻ» vào Ghi chú; Công việc góp «Tiến độ» cho Tổng quan). Tính năng nhỏ mới chỉ cắm vào chỗ có sẵn của khu, không mở chỗ mới.

Thông báo hiện có xếp theo khu: Công việc (`DEADLINE_SOON`, `OVERDUE`, `UNBLOCKED`, `ASSIGNED`), Lịch (`EVENT_SOON`), Học tập (`STUDY_DUE`), tiện ích (`COMMENTED`, `MENTIONED`, `INVITED`, `DAILY_DIGEST`, `SYSTEM`).

### Luật thêm tính năng (3 câu hỏi)
1. Có loại dữ liệu mới và cần từ 3 cách xem riêng trở lên? → khu mới (hiếm; phải khai đủ 7 chỗ cắm).
2. Là cách xem hoặc thao tác trên dữ liệu của một khu? → tính năng nhỏ của khu đó. Dữ liệu thêm bằng `kind` hoặc trường của loại có sẵn (như Mốc = Việc kind `MILESTONE`), không tạo bảng riêng nếu không cần.
3. Mọi khu đều dùng được? → tiện ích (thanh trên hoặc khung chi tiết mục).

Tính năng nhỏ lớn dần (có loại dữ liệu riêng và từ 3 tab trở lên) mới được nâng thành khu, theo đúng 7 chỗ cắm.

### Thử luật

| Ý tưởng | Thuộc | Vì sao |
|---|---|---|
| Gantt, dòng thời gian | Công việc, tab | Cách xem Việc |
| Việc con, giao việc | Công việc, trường | Thuộc tính của Việc |
| Kiểm tra trắc nghiệm, từ vựng | Học tập, tab hoặc kiểu bộ thẻ | Dựa trên thẻ ôn |
| Mẫu ghi chú, bảng trắng | Ghi chú, tab | Cách tạo, xem ghi chú |
| Thời khoá biểu | Lịch, sự kiện lặp | Sự kiện có lặp |
| Tìm trong Không gian, trợ lý AI | Tiện ích, thanh trên | Dùng cho mọi khu |
| Thói quen hằng ngày | Chỉ là việc lặp → Công việc; có chuỗi ngày, đánh dấu hằng ngày → ứng viên khu mới | Câu hỏi 1 |

### Ảnh hưởng nếu chốt (làm ở đợt sau)
- Danh mục hai cấp trong code: `SPACE_TOOLS` thành danh mục khu, mỗi khu có danh sách tính năng nhỏ và 7 chỗ cắm; thanh biểu tượng chỉ đọc khu, tab trong trang đọc tính năng nhỏ, Cài đặt → Tính năng nhóm theo khu.
- Mốc: trang `/milestones` thành tab trong Công việc (`/tasks?view=milestones`), đường dẫn cũ tự chuyển.
- Tập trung: bỏ khỏi thanh biểu tượng; nút đồng hồ ở thanh trên mở bảng nhỏ (bắt đầu, dừng, chọn việc); trang `/focus` thành Lịch sử tập trung.
- Ôn tập thành khu Học tập; CT-01 làm trong khu này. Thẻ hiện bắt buộc gắn một mục, cần thêm «Bộ thẻ» hoặc cho phép thẻ không gắn ghi chú.
- Khoá cài đặt giữ nguyên trong CSDL, chỉ nhóm lại trong giao diện; dọn khoá cũ không dùng sau.
- Ngoài (sảnh) cũng theo khu: Tất cả việc = Công việc gộp, Lịch = Lịch gộp, khối Ôn tập ở Trang chủ = Học tập gộp.
- Test sẽ đổi: P18, P20 (link Mốc, Tập trung trên thanh), các câu chuyện có Mốc, Ôn tập, Tập trung.

### Cần bạn chốt (lượt 1)
- Đổi nhãn «Việc» → «Công việc», «Ôn tập» → «Học tập» trên thanh? → ✅ đồng ý (17:00)
- Mốc thành tab trong Công việc? → ✅ đồng ý (17:00)
- Tập trung lên thanh trên? → bạn chỉnh lại, xem 9.A
- Ghi chú giữ thành khu riêng? → được, nhưng phải xác định rõ vì sẽ thêm rất nhiều, xem 9.B

### Ý của bạn (20/11 17:00)
- Ghi lại phần «Thử luật» (bảng trên) làm luật chung.
- Tập trung: thanh trên chỉ là chỗ đếm giờ; Tập trung thuộc quản lý thời gian. Bật tính năng lên, bấm thì đồng hồ chạy trên thanh; còn quản lý vẫn nằm trong khu của nó.
- Ghi chú sẽ thêm rất nhiều: bảng biểu, sơ đồ tư duy, vẽ; chụp hoặc thêm tài liệu rồi lấy chữ ra để ghi chú, làm việc, học; video YouTube (thêm vào thư viện, vừa xem vừa ghi chú, học…); AI cho tất cả những thứ đó, tóm tắt tài liệu; thông báo qua Zalo, Messenger, Telegram; và nhiều thứ khác.
- Sơ đồ ba lớp chưa dễ hiểu; cách hiện tại là ổn: bấm từng khu thì mở trang của khu, quản lý bên trong; thiết kế chi tiết từng khu làm sau.

### 9.A — Khu «Thời gian»: Lịch + Tập trung
- Tập trung là tính năng nhỏ của khu **Thời gian** (quản lý thời gian), cùng với Lịch. Khu có tab Lịch (Tuần, Tháng; thời khoá biểu là sự kiện lặp) và tab Tập trung (khi bật): cài giờ Pomodoro, lịch sử phiên, thống kê phút. Sau này: chấm công, thống kê thời gian.
- Thanh trên chỉ có nút đồng hồ khi Tập trung đang bật: bấm là đếm giờ ngay trên thanh, bấm lần nữa mở bảng nhỏ (tạm dừng, dừng, chọn việc đang làm, «Quản lý» dẫn vào tab Tập trung).
- Thành luật chung (chỗ cắm thứ 8): một khu được gửi lên thanh trên **một nút nhanh**; phần quản lý luôn nằm trong khu.

### 9.B — Tách «Ghi chú» (tự viết) và «Thư viện» (lấy về)
- **Ghi chú** = thứ mình tự viết, tự tạo. Mỗi ghi chú có một kiểu: Văn bản, Bảng, Sơ đồ tư duy, Bản vẽ (tạo bằng ＋ Thêm → Ghi chú → chọn kiểu). Tab: Tất cả, Bản đồ liên kết (đổi tên từ «Bản đồ» cho khỏi lẫn với sơ đồ tư duy).
- **Thư viện** = thứ lấy từ ngoài vào: tệp (PDF, Word, ảnh chụp), video (YouTube), liên kết web. Tab: Tất cả, Tệp, Video, Liên kết. Mở một mục: trình xem (đọc PDF, phát video) + ghi chú kèm (video thì ghi theo mốc thời gian) + nút Lấy chữ, Tóm tắt, Tạo ghi chú, Tạo việc, Tạo thẻ.
- Theo luật: Thư viện có loại dữ liệu riêng (`REFERENCE`, «Tài liệu», đã có trong CSDL) và từ 3 cách xem trở lên → đủ điều kiện thành khu. Ghi chú giữ `NOTE`, kiểu ghi chú thêm bằng một trường, không tạo bảng mới.
- Thư viện là khu luôn có (để các tài liệu cũ không bị ẩn).

### 9.C — AI, thông báo ngoài, cấp tài khoản
- **AI** là tiện ích có hai mặt: (1) nút Trợ lý trên thanh trên, hỏi về cả Không gian; (2) nút AI trong từng khu, mỗi khu tự khai nút của mình: Tóm tắt tài liệu, video (Thư viện); Tóm tắt ghi chú (Ghi chú); Gợi ý thẻ (Học tập); Chia nhỏ việc (Công việc).
- **Thông báo qua Zalo, Messenger, Telegram** không phải khu mà là **kênh nhận** của tiện ích Thông báo, đặt ở cấp tài khoản: Cài đặt → Thông báo → Kênh nhận (cùng email, thông báo đẩy). Mỗi Không gian chỉ chọn có báo hay không.
- Thêm **câu hỏi 0** vào luật: thứ thuộc về người dùng (kênh thông báo, tích hợp, hồ sơ, giao diện) → Cài đặt tài khoản ở ngoài; thứ thuộc về nội dung trong phòng → khu trong Không gian.

### Lưu ý khả thi (kiểm 20/11)
- Telegram dễ nhất: bot không nhắn trước được, người dùng bấm Start một lần để liên kết, sau đó gửi bình thường.
- Zalo: phải qua ZNS của Official Account; OA phải được Zalo duyệt, mẫu tin cũng được duyệt trước khi gửi. Nặng với đồ án.
- Messenger: chỉ nhắn tự do trong 24 giờ sau khi người dùng nhắn trang; ngoài 24 giờ phải dùng nhãn tin, và từ 10/2/2026 Meta bỏ bớt vài nhãn. Nhắc hạn sau một ngày khó làm.
- YouTube: API chính thức chỉ tải phụ đề khi người dùng có quyền sửa video đó. Muốn tóm tắt video người khác phải tự chuyển giọng nói thành chữ, hoặc người dùng dán phụ đề.

### Bố cục bên trong sau lượt 2 (chốt 20/11 23:46)
- Thanh trái: Tổng quan · Công việc (Danh sách, Bảng, Mốc) · Ghi chú (Tất cả, Bản đồ liên kết) · Thư viện (Tất cả, Tệp, Video, Liên kết) · Thời gian (Lịch, Tập trung) · Học tập (Ôn hôm nay, Bộ thẻ) · dưới cùng Cài đặt Không gian.
- Thanh trên: tên ▾ · ＋ Thêm · đồng hồ (khi bật Tập trung) · Trợ lý AI (sau) · chuông · tài khoản.
- Khung chi tiết khi mở một mục: liên kết · bình luận · tệp · nhắc · lặp lại · lịch sử.
- Luôn có: Tổng quan, Công việc, Ghi chú, Thư viện, Thời gian. Bật tắt: khu Học tập; trong khu: Mốc, Tiến độ (Công việc), Tập trung (Thời gian).
- Cập nhật 23/11 (QD-58): «Bản đồ» ra khỏi Ghi chú, thành khu riêng luôn có, đứng sau Thời gian (ghi chú và việc, nối bằng liên kết tự đặt); Ghi chú chỉ còn danh sách.
- Cập nhật 23/11 (QD-61): Thư viện gộp vào Ghi chú; liên kết, video là ghi chú có nguồn (tab Tất cả | Liên kết | Video). Thanh trái còn Tổng quan · Công việc · Ghi chú · Thời gian · Bản đồ · Học tập (khi bật).

### Thử luật thêm với ý của bạn

| Ý tưởng | Thuộc |
|---|---|
| Bảng biểu, sơ đồ tư duy, vẽ | Ghi chú, kiểu ghi chú |
| Chụp, thêm tài liệu | Thư viện, mục Tệp |
| Lấy chữ từ ảnh, PDF | Thư viện, nút trên tài liệu; chữ lấy được thành Ghi chú, Việc hoặc Thẻ qua điểm nối |
| Video YouTube, vừa xem vừa ghi | Thư viện, mục Video; ghi chú theo mốc thời gian |
| Tóm tắt tài liệu, video | Tiện ích AI, nút trong Thư viện |
| Thông báo qua Zalo, Messenger, Telegram | Kênh nhận của Thông báo, Cài đặt tài khoản |

### Kho ý tưởng (20/11 tối)
- Bạn gửi thêm hai tài liệu (xu hướng 2025–2026; học từ YouTube, tài liệu và AI). Đã gom cùng các ý ở phần này vào `04_Kho_Y_Tuong.md` mục H (Y-01 → Y-40), nguyên văn ở `plan/y-tuong/`. Để phân tích sau; trước mắt hoàn thành phần chức năng cơ bản, phân tích xong thì làm thêm dần.

### Cần bạn chốt (lượt 2) → đã chốt 20/11 23:46
- Gộp Lịch và Tập trung thành khu «Thời gian» (tab Lịch, Tập trung)? → ✅ («nếu bạn thấy ok»)
- Tách «Thư viện» (lấy về) khỏi «Ghi chú» (tự viết)? → ✅. Bạn hỏi thêm: phần soạn thảo có tách riêng không, có gồm ghi chú không. Trả lời: hai lớp khác nhau. **Khu Ghi chú** là nơi chứa mọi thứ mình tự viết (văn bản, bảng, sơ đồ tư duy, bản vẽ, nhật ký ngày), giữ tên «Ghi chú». **Trình soạn thảo** là tiện ích dùng chung (lớp 3), cùng một khung viết dùng ở Ghi chú, ở ghi chú cạnh video/tài liệu trong Thư viện, ở mô tả việc, ở mặt thẻ ôn. Ghi chú viết khi xem video vẫn là ghi chú của khu Ghi chú, chỉ hiện cạnh video và gắn liên kết với video.
- Kênh nhận thông báo ở Cài đặt tài khoản? → ✅ về chỗ đặt; **chưa làm kênh nào** (bạn dặn chưa làm thông báo gì).
- Không còn câu hỏi bắt buộc nào ở Phần 9. Bốn mâu thuẫn trong kho ý tưởng (plan/04 H4) để lúc lấy ý ra làm mới bàn.

### 9.D — Bật tắt ở đâu, dùng ở đâu (21/11, bạn hỏi)
- **Cài đặt Không gian → Tính năng** chỉ chứa công tắc và là chỗ bật tắt duy nhất, cả khu lẫn tính năng nhỏ, xếp theo khu: Công việc (luôn có: Mốc, Thanh tiến độ) · Ghi chú, Thư viện (luôn có) · Thời gian (luôn có: Tập trung) · Học tập (bật tắt cả khu). «＋ Tính năng» trên thanh biểu tượng mở trang này.
- **Bên trong khu** là nơi tính năng nhỏ hiện ra, được dùng và chỉnh cách chạy (vd giờ Pomodoro ở tab Tập trung, không ở Cài đặt).
- Lý do một chỗ: trước 19/11 công tắc nằm ở ba chỗ (trang Chức năng, menu ⋯, hàng chip) và bị rối (6.8).

## Thứ tự làm tiếp (chốt 21/11, sửa 21/11 08:30)

Cách báo: Claude đề xuất sửa gì, bạn nói «ok» mới sửa; báo **trước khi sửa** (sửa gì, ở màn hình nào) và **sau khi sửa** (đã đổi gì, xem ở đâu, còn gì chưa làm); mỗi bước một commit.

21/11 08:30 bạn đổi thứ tự: «sửa lại hết luôn, tính năng mới chưa cần; bạn test hết sau khi sửa, rồi sửa theo ý mình; ổn tất cả mới cho tính năng mới vào».

1. [x] Sửa lỗi đổi mật khẩu (A13) và tên cũ còn sót (L8), 21/11.
2. [x] (21/11, chưa chạy e2e) Dựng khung các khu theo Phần 9: đổi tên Công việc, Học tập; Mốc thành tab; khu Thời gian (Lịch, Tập trung, đồng hồ trên thanh trên); khu Thư viện từ tài liệu đang có; «Bản đồ liên kết»; Cài đặt → Tính năng xếp theo khu (9.D).
3. [x] (21/11) Rà soát và sửa phần đang có, không thêm tính năng mới: xem «Rà soát 21/11» ngay dưới; cùng đợt làm plan/11 C1 (phần còn lại) và C2.
4. [ ] Bạn test hết: xem giao diện theo plan/13 «Xem sau rà soát 21/11», chạy test tự động (unit, e2e, build, Playwright); Claude sửa ca đỏ. 21/11 tối bạn bắt đầu test theo từng khu (Công việc trước, thứ tự ở plan/13 «Test theo từng khu»); nhận xét đầu tiên về cách thêm → «Thêm theo khu» ngay dưới.
5. [ ] Bạn sửa theo ý muốn (nhận xét ghi ở plan/13, Claude làm theo).
6. [ ] Ổn hết mới cho tính năng mới vào: đợt chi tiết từng khu (CT-01 thẻ ôn kiểu mới, kiểu ghi chú, chi tiết Thư viện); plan/11 C3 → C9 (rà lại trước khi làm).
7. [ ] Viết lại docs, spec, báo cáo, sơ đồ, checklist plan/08 theo thiết kế mới (gồm plan/11 C10).

Để sau hẳn: kho ý tưởng (Y-01 → Y-44), kênh thông báo, tiện ích trình duyệt, tạo Không gian bằng AI.

## Rà soát 21/11 — sửa phần đang có (không thêm tính năng)

Claude đọc lại code từng khu sau bước 2, tìm chỗ lỗi hoặc không khớp thiết kế. Commit `57f9348`, `3bbff05`, `5aac5a2`. Chỗ ghi «Claude chọn» là quyết định nhỏ Claude tự đưa ra; bạn muốn khác thì nói.

| Mã | Chỗ chưa ổn | Đã sửa |
|---|---|---|
| R-01 | Bấm «Mở» sau khi thêm việc, sự kiện, tài liệu trong một Không gian bị đẩy ra Trang chủ ngoài. Liên kết `?open=` chỉ chạy ở Trang chủ | Khung chi tiết dùng chung (`ItemOpener`): «Mở» mở ngay tại chỗ; `?open=` chạy ở mọi trang, giữ Không gian |
| R-02 | Tài liệu lúc mở khung chi tiết (Thư viện), lúc mở trang Ghi chú (ô tìm kiếm, liên kết `[[…]]`) | Luật mở: ghi chú mở trang riêng; việc, sự kiện, tài liệu mở khung chi tiết. `/notes/<id>` của mục khác chuyển về trang khu của nó kèm khung chi tiết |
| R-03 | «Xem trên bản đồ» (khung chi tiết), «Xem toàn bộ bản đồ» đưa về trang Không gian vì mất `?space` | Giữ Không gian của mục |
| R-04 | Tạo ghi chú trong Không gian: khung nháy ra ngoài rồi vào lại | Đường dẫn ghi chú kèm Không gian |
| R-05 | Người chỉ xem vẫn thấy «＋ Ghi chú», nút thêm và dấu ＋ ở Bảng, «＋ Thêm việc đầu tiên», kéo thả thẻ, tick xong | Ẩn hoặc khoá |
| R-06 | Khung chi tiết hiện Lưu trữ, Thùng rác, Khôi phục, Đổi loại, Thêm/gỡ liên kết cho cả người không phải chủ mục (bấm thì lỗi «Không tìm thấy mục»); nút xoá thẻ ở Bảng cũng vậy | Chỉ chủ mục thấy |
| R-07 | Ở ngoài, «Tất cả việc» lọc theo một Không gian trống hiện «＋ Thêm việc đầu tiên» (trái 7.3) | Chỉ hiện ở trong |
| R-08 | Bảng và Lịch dùng hộp tạo cũ; Bảng có hai nút thêm (U3) | Dùng chung ＋ Thêm (dấu ＋ ở cột điền sẵn trạng thái, ở ngày điền sẵn hạn 09:00); bỏ hộp tạo cũ. Lịch có nút «＋ Thêm vào lịch» ở đầu trang như các khu khác (Claude chọn) |
| R-09 | Gợi ý xếp lịch hiện ở Lịch ngoài và tạo sự kiện từ ngoài (trái 7.3, CT-02) | Chỉ ở trong, chỉ xếp việc của Không gian đó; giờ bận vẫn tính mọi sự kiện |
| R-10 | Loại mục lúc «Công việc», «Tham khảo», lúc «Việc», «Tài liệu» | Việc · Ghi chú · Sự kiện · Tài liệu (khu là «Công việc») |
| R-11 | Ngăn kéo điện thoại để Học tập dưới tiêu đề «Tính năng», máy tính để chung hàng các khu | Một danh sách khu như thanh biểu tượng |
| R-12 | Máy tính đã bỏ ô tìm kiếm (7.9) nhưng điện thoại còn nút Tìm | Bỏ trên điện thoại (Claude chọn, theo 7.9 và U8); tìm trong từng khu |
| R-13 | Học tập hiện «Phút tập trung», cột 7 ngày cộng lượt ôn với phút tập trung | Học tập chỉ đếm lượt ôn; phút tập trung ở tab Tập trung của Thời gian (Claude chọn, mỗi tính năng nhỏ thuộc một khu) |
| R-14 | Khung chi tiết hiện «Thẻ ôn tập» khi Học tập tắt, «Thuộc mốc» khi Mốc tắt | Ẩn theo công tắc của Không gian chứa mục |
| R-15 | Tổng quan: khối Ghi chú lẫn tài liệu; Thư viện không có khối | Khối Ghi chú chỉ ghi chú; thêm khối Thư viện (Claude chọn) |
| R-16 | Liên kết cũ (L7): «Hồ sơ & Bảo mật» (/profile), email «tắt email này» (/profile), thông báo «Đến lúc ôn tập» dẫn tới /review khi đang ở ngoài nên về trang Không gian, lời mời ghi «Mở Hộp thư» | Cài đặt → Thông báo; thông báo ôn tập về Trang chủ (khối Học tập); lời mời nói rõ ở Trang chủ |
| R-17 | Khung chi tiết gắn cách mép phải 56 px (chỗ của thanh phải đã bỏ) | Gắn sát mép phải |
| R-18 | e2e P5 mở `/notes?view=map` không có Không gian nên bị đưa về trang Không gian | Mở bên trong một Không gian |

Cùng đợt (plan/11): C1 phần còn lại (U5, U8, A7, A8, A10, A12, Q6, biến môi trường, L6) và C2 (L5). Xem ghi chú đầu plan/11.

## Thêm theo khu (21/11 tối)

Bạn test khu Công việc, nhận xét đầu tiên về «Thêm» (plan/13 K1): nút ＋ Thêm ở thanh trên nên bỏ hoặc đổi cho rõ (đúng ra là «thêm nhanh»); hộp thêm dùng chung cho bốn loại không hợp khi app đã chia khu; sửa cả các phần khác.

Chỗ chưa ổn của hộp cũ: đang ở Công việc vẫn chọn được Ghi chú, Sự kiện, Tài liệu (thêm xong mục chạy sang khu khác); một hộp cho bốn loại nên ô nào cũng chung chung, ô riêng bị giấu sau «＋ Mô tả, ước lượng…»; hướng dẫn nói hai lần; ô Hạn bắt gõ cả ngày giờ, không có Hôm nay / Mai / Tuần sau; thêm xong hộp đóng; muốn gắn Mốc, giao việc phải mở chi tiết. Mốc dùng chung hộp có chip Việc/Ghi chú; Lịch «＋ Thêm vào lịch» lại thêm Việc hạn 09:00.

Đã chốt (bạn trả lời «ok theo ý bạn» cả ba):
1. Nút thanh trên đổi thành «Thêm nhanh», không bỏ: thêm được từ mọi trang trong Không gian; trên điện thoại là nút ＋ giữa thanh dưới.
2. Lịch thêm Sự kiện là mặc định, có lựa chọn «Việc có hạn».
3. «＋ Ghi chú mới» mở thẳng trang viết, không hỏi tên trước.

Nguyên tắc: mỗi loại có một cách thêm riêng; thêm ở khu nào ra loại của khu đó, hiện ngay tại chỗ; «Thêm nhanh» là chỗ duy nhất chọn loại (mặc định loại của khu đang đứng, chip nào mở đúng cách thêm của loại đó); thêm xong ở lại chỗ cũ, chỉ báo «Đã thêm vào …» khi mục nằm ở khu khác; ngoài sảnh vẫn chỉ tạo Không gian. (Người chỉ xem không còn từ 22/11, QD-41.)

| Mã | Chỗ | Cách thêm mới |
|---|---|---|
| TK-01 | Công việc · Danh sách | Dòng «Thêm việc…» ở đầu danh sách, bỏ nút «＋ Thêm việc» ở đầu trang. Gõ như nói, Enter là thêm, ô vẫn mở để gõ tiếp, hiện «Đã thêm «…» · Mở». Thẻ nhỏ: Hạn (Hôm nay · Mai · Tuần sau · Chọn ngày…, giờ không bắt buộc; hạn đang đặt có × để bỏ), Ưu tiên, ước lượng (từ «~2h»), Mốc (khi bật); «Giao cho» bỏ từ 22/11 (QD-41). «→ tên» cho thấy tên việc sau khi máy hiểu câu gõ; cú pháp xem ở biểu tượng ⓘ |
| TK-02 | Công việc · Bảng | ＋ ở đầu cột hoặc «＋ Thêm việc» cuối cột mở ô gõ ngay trong cột (trừ Đã huỷ), trạng thái theo cột; Esc hoặc bấm ra ngoài khi ô trống thì đóng |
| TK-03 | Công việc · Mốc | Hộp «Mốc mới»: tên, ngày đích, mô tả |
| TK-04 | Ghi chú | «＋ Ghi chú mới» mở `/notes/new`: chưa gõ thì chưa có gì trên máy chủ; gõ chữ đầu tiên thì tạo ghi chú và đổi đường dẫn sang `/notes/<id>` không tải lại trang. Không gõ tên thì lưu tên «Ghi chú chưa đặt tên», ô tên vẫn trống |
| TK-05 | Thời gian · Lịch | «＋ Sự kiện» (thay «＋ Thêm vào lịch») và ＋ ở một ngày mở hộp «Thêm vào lịch»: Sự kiện (tên, ngày, từ – đến hoặc cả ngày, lặp lại) hoặc Việc có hạn (hạn là ngày đó, không bấm ngày thì hôm nay) |
| TK-06 | Thư viện | Hộp «Tài liệu mới»: Dán liên kết · Tải tệp lên (chọn hoặc kéo thả); tên tự điền theo liên kết hoặc tên tệp, sửa được. Kéo thả tệp vào cả trang Thư viện: mỗi tệp thành một tài liệu |
| TK-07 | Tổng quan | ＋ ở khối Việc tiếp theo, Mốc, Lịch sắp tới, Ghi chú, Thư viện mở đúng cách thêm của loại đó |
| TK-08 | Thanh trên, nút ＋ điện thoại, ngăn kéo | «Thêm nhanh»: chip Việc · Ghi chú · Sự kiện · Tài liệu; mặc định theo khu (Ghi chú → Ghi chú, Thời gian → Sự kiện, Thư viện → Tài liệu, còn lại → Việc); chữ đã gõ mang sang khi đổi chip; Ghi chú gõ tên rồi mở trang viết |

TK-02, TK-05 thay R-08 (Bảng, Lịch dùng chung hộp ＋ Thêm). Học tập («＋ Thẻ») làm khi tới khu Học tập (CT-01). Lặp lại, mô tả và các trường ít dùng vẫn ở khung chi tiết.

Code: `components/capture/` (`CaptureProvider` có `quick()` và `open()`; `TaskAdd`; `AddForms` gồm Sự kiện, Mốc, Tài liệu, Ghi chú), trang `/notes/[id]` nhận `new`, `lib/datetime.ts` thêm `dayToIso`, `parseTime`. e2e: sửa P9–P12, P30, P31, câu chuyện 1, 2, 3, 5, 7 và `quickAdd` trong `story-kit`; thêm P11b (Bảng), P12b (Ghi chú mới), P12c (Lịch), P12d (Thư viện). Chưa chạy.

## Xoá, hoàn tác và chia sẻ (22/11)

Bạn test khu Công việc, hỏi: Thùng rác ở ngoài là để xoá Không gian, vậy bên trong có cần Thùng rác không, xoá mục thì làm sao (Ctrl+Z?), có nên có lịch sử để quay về; khó vì vướng phần chia sẻ. Sau khi phân tích (Notion, Google Docs, Trello, Todoist, Figma), bạn chốt:

1. **Bỏ hẳn phần mời** (QD-41): không còn lời mời, thành viên, vai trò, giao việc, bình luận, nhật ký hoạt động. Chia sẻ chỉ còn **Riêng tư** / **Công khai** (liên kết chỉ xem, không cần tài khoản). Chia sẻ để làm gì thì thiết kế lại sau (mục dưới).
2. **Bên trong Không gian không có Thùng rác riêng.** Xoá là xoá ngay, không hỏi; hiện thông báo «Đã xoá … · Hoàn tác» vài giây. Có nút ↶ ↷ ở góc thanh trên và Ctrl+Z / Ctrl+Shift+Z (Ctrl+Y) để hoàn tác, làm lại trong phiên (tải lại trang là hết). Không làm lịch sử phiên bản: mỗi lần sửa đều lưu thì quá nhiều, phức tạp.
3. **Thùng rác ở ngoài giữ như cũ** (mục đã xoá và Không gian đã xoá), thêm: gom theo Không gian; tự xoá hẳn sau 30 ngày (QD-36).
4. **Bỏ Lưu trữ cho từng mục**, chỉ còn Lưu trữ cả Không gian.

Thi công ba đợt, mỗi đợt một commit; bạn test sau: Đợt 1 bỏ phần mời (xong 22/11), Đợt 2 xoá ngay kèm Hoàn tác, Thùng rác, bỏ Lưu trữ mục (xong 22/11), Đợt 3 nút ↶ ↷ và Ctrl+Z (xong 22/11).

### Đợt 1 — Bỏ phần mời (xong 22/11)

- **Dữ liệu:** migration `20261122000000_bo_moi_chi_con_lien_ket`: mục, thẻ ôn, tệp do thành viên tạo trong Không gian của người khác chuyển về chủ Không gian (không mất gì); xoá thông báo loại mời, giao việc, bình luận, nhắc tên; bỏ bảng `space_members`, `space_invites`, `comments`, `activities`, cột `objects.assignee_id`, `spaces.is_shared`. **Sao lưu CSDL (`pg_dump`) trước khi chạy `prisma migrate deploy`.**
- **Backend:** `collab` thay bằng `access/AccessService` (chỉ chủ; không phải của mình thì 404). Bỏ `assigneeId`, `assignedToMe` (gửi lên là 400 vì DTO chặn trường lạ). `GET /spaces`, `GET /spaces/:id` có `isPublic`. Liên kết công khai thôi mở khi Không gian ở Thùng rác (trước chỉ chặn khi lưu trữ). Tệp xuất dữ liệu bản 3, không còn bình luận và thành viên.
- **Frontend:** Cài đặt Không gian còn 4 tab: Chung, Tính năng, **Chia sẻ**, Lưu trữ & xoá. Tab Chia sẻ có hai lựa chọn Riêng tư / Công khai bằng liên kết; liên kết chỉ hiện một lần lúc tạo (máy chủ chỉ giữ bản băm), cần gửi lại thì «Tạo liên kết mới». Thanh trên: nút «Chia sẻ» (thành «Công khai» khi đang công khai). Trang Không gian: bộ lọc «Công khai» thay «Chung nhóm», nhãn 🌐 Công khai trên thẻ. Bỏ trang `/invites`, thẻ Lời mời và Việc được giao ở Trang chủ, «Giao cho» khi thêm việc, bình luận và người được giao ở khung chi tiết, khối Hoạt động ở Tổng quan, mọi chỗ «Chỉ xem».
- **Kiểm thử:** backend e2e bỏ `collab.e2e-spec.ts`, sửa E-VR-01/02 (chỉ chủ; `/invites`, `/members`, `/comments` trả 404), thêm E-SH-03 (cờ `isPublic`, Thùng rác tắt liên kết). Playwright: P7 (bật Công khai, mở liên kết, về Riêng tư), P8 (4 tab, lọc Công khai) thay P7–P9 cũ; bỏ P24; câu chuyện 2 thành «Minh chia sẻ chỉ xem cho Hà», câu chuyện 5 thành «Khách xem qua liên kết». Chưa chạy (máy ảo không có Postgres); tsc và jest đơn vị qua.
- **Còn lại:** docs/02–15 vẫn nhắc phần mời; sửa khi viết báo cáo.

### Đợt 2 — Xoá ngay kèm Hoàn tác, Thùng rác, bỏ Lưu trữ mục (xong 22/11)

- **Xoá (QD-42):** khung chi tiết (nút 🗑 «Xoá mục này»), thẻ ở Bảng, menu ⋯ của ghi chú («Xoá ghi chú») xoá ngay, không hỏi; thông báo «Đã xoá «…»» có **Hoàn tác** 8 giây. Một chỗ làm: `useTrashWithUndo` trong `hooks/useObjects.ts`. Bỏ hộp «Xoá việc?» ở Bảng. Xoá Không gian vẫn hỏi, xong có Hoàn tác. Xoá vĩnh viễn, dọn sạch vẫn hỏi.
- **Thùng rác ngoài:** «Không gian đã xoá» ở trên, rồi mỗi Không gian một khối «Đã xoá trong …» (mới xoá lên trên); mỗi dòng ghi lúc xoá và «còn N ngày». Nút «Dọn sạch» hiện cả khi chỉ có Không gian đã xoá (trước chỉ hiện khi có mục).
- **Tự dọn 30 ngày (QD-36):** cron 00:30 giờ Việt Nam, `ObjectsService.purgeExpiredTrash` xoá hẳn Không gian và mục quá 30 ngày kèm tệp.
- **Bỏ Lưu trữ mục (QD-43):** migration `20261122010000_bo_luu_tru_muc` (mục đang lưu trữ về bình thường; bỏ cột `objects.archived_at`, giá trị `ARCHIVED`). `ARCHIVE` trả 400; khôi phục luôn về bình thường. Bỏ nút Lưu trữ ở khung chi tiết và menu ghi chú; trang «Lưu trữ» chỉ còn Không gian, không còn tab.
- **Kiểm thử:** e2e E-ST-07 (tự dọn), sửa E-ST-02, api, calendar-feed, knowledge, notifications; unit test vòng đời. Playwright P33 (xoá không hỏi, Hoàn tác, Bảng), P34 (Thùng rác gom theo Không gian, Lưu trữ chỉ Không gian); câu chuyện 2, 3 bấm «Xoá mục này». Chưa chạy.

### Đợt 3 — Hoàn tác / Làm lại trong phiên (xong 22/11)

- **Nút và phím (QD-44):** ↶ ↷ ở thanh trên của Không gian (máy tính và điện thoại), di chuột thấy «Hoàn tác: Xoá «…» (Ctrl+Z)». Ctrl+Z (⌘Z) hoàn tác; Ctrl+Shift+Z hoặc Ctrl+Y làm lại. Đang gõ trong ô chữ hay có hộp thoại đang mở thì phím để cho ô / hộp, không đụng tới thao tác của ứng dụng. Hoàn tác xong báo «Đã hoàn tác: …» và làm mới các danh sách.
- **Thao tác ghi vào:** thêm (ô thêm việc, hộp Sự kiện, Mốc, Tài liệu: hoàn tác là đưa vào Thùng rác, làm lại là khôi phục, giữ nguyên mã mục), xoá (hoàn tác là khôi phục), tick xong / mở lại ở Công việc và Trang chủ (việc lặp vừa sinh lần sau thì hoàn tác bỏ luôn lần đó), kéo thẻ ở Bảng (về đúng cột và chỗ cũ; thẻ kề đã đổi thì về cuối cột). Sửa trong khung chi tiết, ghi chú chưa ghi vào (ô gõ đã có hoàn tác chữ riêng).
- **Phạm vi:** mỗi Không gian một chồng riêng (tối đa 30 thao tác), tầng ngoài một chồng; chỉ trong bộ nhớ, tải lại trang là hết. Nút «Hoàn tác» trên thông báo xoá dùng đúng chồng này (hoàn tác đúng mục đó, kể cả khi đã sang Không gian khác).
- **Code:** `components/undo/UndoProvider.tsx` (chồng, phím tắt), `UndoButtons.tsx`; `hooks/useObjects.ts`: `useTrashWithUndo`, `useSetStatusWithUndo`, `createdEntry`, `useCreateObject({ undoable: true })`; Bảng truyền chỗ cũ (`from`) khi kéo.
- **Kiểm thử:** Playwright P35 (thêm, tick, xoá, kéo thẻ; Ctrl+Z trong ô gõ; tải lại là hết). Chưa chạy.

### Thiết kế lại chia sẻ (để sau, chỉ ghi lại)

Trước khi làm lại, trả lời «chia sẻ để làm gì»; mỗi mục đích cần một kiểu khác nhau:

| Mục đích | Ai xem | Cần gì |
|---|---|---|
| Thầy hướng dẫn xem tiến độ đồ án | Một người cố định, xem nhiều lần | Liên kết chỉ xem như hiện nay là đủ; thêm trang tiến độ gọn (mốc, % việc, việc trễ), ẩn ghi chú nháp |
| Chia sẻ một ghi chú (bài tổng hợp) | Bạn bè, lớp | Liên kết cho **một mục**, không lộ cả Không gian |
| Không gian làm mẫu | Người khác muốn dùng lại cách tổ chức | «Sao chép về tài khoản của tôi»: chép cấu trúc, tính năng bật, việc mẫu |
| Chia sẻ lịch | Người cần biết giờ bận | Lịch `.ics` chỉ xem (đã có đăng ký lịch), có thể ẩn tên sự kiện |
| Cùng làm thật | Nhóm | Cần sửa đồng thời (khoá hoặc gộp khi hai người cùng sửa ghi chú), quyền, thông báo. Nặng, ngoài phạm vi đồ án |

## Trạng thái và thẻ trong Công việc (22/11, chỉ phân tích)

Ý của bạn (plan/13 K3): việc có trạng thái nên có ba mức: nhanh là hai trạng thái (chưa / đã, như todolist); vừa là 3–4 trạng thái như Bảng; phức tạp là tự đặt tên trạng thái rồi xếp việc vào. Và: trong Không gian chia nhiều phần như vậy thì mỗi phần có cần «thẻ» riêng như tab trong Google Docs, sheet trong Excel không, hay tuỳ phần.

**Hiện có:** mỗi việc có 4 trạng thái cố định (Cần làm, Đang làm, Xong, Đã huỷ). Danh sách là mức hai trạng thái (ô tick; «Đang làm» chỉ là nhãn nhỏ). Bảng là mức 3–4 (3 cột, Đã huỷ ẩn). Chưa có tự đặt. Backend dựa vào Xong / Huỷ ở 26 chỗ trong 9 tệp: ngày hoàn thành, việc lặp, nhắc hạn, gợi ý Trang chủ, việc chờ việc khác, Báo cáo tuần, % tiến độ, Mốc x/y việc, lịch `.ics`.

**Đề xuất: một mô hình, không phải ba chế độ.** Trạng thái tự đặt theo Không gian, nhưng mỗi trạng thái thuộc một trong 4 nhóm cố định: Chưa làm · Đang làm · Xong · Huỷ (Jira, Linear, Notion làm vậy). Ví dụ Đồ án: Cần làm (Chưa làm); Đang viết, Chờ thầy xem (Đang làm); Xong (Xong). Danh sách vẫn là ô tick: tick là sang trạng thái đầu của nhóm Xong, bỏ tick là về trạng thái đầu của nhóm Chưa làm; trạng thái riêng hiện thành nhãn. Bảng mặc định 3 cột như nay, có «Sửa cột» ngay trên Bảng (đổi tên, thêm, xếp lại, xoá; việc của cột bị xoá chuyển sang cột khác). Không có bước chọn chế độ: ai chỉ cần todo thì không thấy phần tự đặt. Kỹ thuật: bảng `task_statuses` (Không gian, tên, nhóm, thứ tự, màu) và `objects.status_id`; cột `status` cũ giữ làm nhóm nên 26 chỗ trên không phải sửa.

**Thẻ — hai nghĩa:**
- (a) Cách xem cùng một bộ việc: Danh sách · Bảng · Mốc. Đã có; khu nào có nhiều cách nhìn thì có thẻ (Thời gian: Lịch · Tập trung; Thư viện: Tất cả · Tệp · Video · Liên kết; Ghi chú: Thẻ · Bản đồ), không bắt buộc mọi khu.
- (b) Nhiều bảng việc riêng trong một Không gian, như sheet Excel: mỗi thẻ chứa việc khác nhau, bộ cột riêng. Chưa nên làm: trùng vai với Không gian (người dùng phân vân «Không gian mới hay thẻ mới?», đúng lý do bỏ Tag ở QD-01); thêm một tầng mà Trang chủ, Lịch, Báo cáo đều phải biết. Chia việc thành nhóm đã có Mốc; nếu cần thêm thì «Phần» trong danh sách (như Todoist). Để Kho ý tưởng, xem lại khi có trường hợp thật.

**Cần bạn trả lời:** «thẻ» là (a) hay (b); có trường hợp thật nào cần hai bộ cột khác nhau trong cùng một Không gian không.

**Chốt 22/11:** giữ như đề xuất trên: trạng thái tự đặt theo Không gian, mỗi trạng thái thuộc một trong 4 nhóm cố định (đã làm 22/11 theo cách A: các cột nằm cạnh nhau, gom dưới nhãn nhóm; QD-49); thẻ kiểu sheet (b) vào Kho ý tưởng. Bạn hỏi thêm Danh sách (todolist) đang chung với Bảng thì giữ hay tách: **giữ chung một bộ việc**, Danh sách và Bảng chỉ là hai cách xem (tick ở Danh sách thì thẻ sang cột Xong và ngược lại). Tách thành hai kho thì việc bị nhân đôi, Trang chủ, Lịch, nhắc hạn, Báo cáo tuần phải gộp hai nguồn, và trạng thái tự đặt không còn chỗ khớp. Phần làm riêng là cách vào: Danh sách là thẻ mặc định, chỉ có ô tick, không hiện chữ «trạng thái» hay «cột»; ai không cần nhiều trạng thái thì không phải mở Bảng.

**Sửa 22/11 (13:31):** cột tự đặt chỉ ở nhóm Đang làm (QD-51); Cần làm, Xong, Đã huỷ mỗi nhóm một cột, tên cố định. Giao diện Bảng làm lại (QD-52).

## Tệp và khung chi tiết việc (22/11)

Nhận xét plan/13 K4, K5. Bạn «ok» cả ba phần; mỗi phần một commit.

### Bỏ tải tệp (QD-45, xong 22/11)

Bỏ hẳn, kể cả ảnh và PDF; không làm OCR hay AI đọc tệp. Lý do và ảnh hưởng ở QD-45. Thư viện: Tất cả · Liên kết · Video; «＋ Tài liệu» chỉ dán liên kết, nhận ra YouTube, Google Docs / Sheets / Slides / Drive, OneDrive, Dropbox, GitHub (`lib/link-source.ts`) để gợi ý tên và ghi nhãn. Tài liệu cũ chưa có link ghi «Chưa có link», chỉ nằm ở thẻ Tất cả.

### Khung chi tiết việc (QD-46, xong 22/11)

Nguyên tắc (bạn nêu, Claude đồng ý): khu Công việc tập trung vào xử lý việc. Khung chi tiết mở được từ nhiều nơi (Trang chủ, Lịch, Tất cả việc…) nên phải đủ để xử lý một việc ở đâu cũng được; thứ của khu khác (bản đồ, ghi chú, tài liệu) chỉ hiện thành lối đi sang. Khung dùng chung cho mọi loại mục nhưng mỗi loại hiện phần riêng, nên bỏ ở khung Việc không làm mất phần đó bên Ghi chú.

| Phần | Chốt | Lý do |
|---|---|---|
| «Việc ▾» (đổi thành Ghi chú, Sự kiện, Tài liệu) | Bỏ (mọi loại), chỉ còn nhãn | Đổi loại làm mất trạng thái, hạn, lặp lại; mục nhảy sang khu khác. Tạo nhầm thì xoá (có hoàn tác) rồi tạo lại |
| Không gian + «Chuyển sang…» | Giữ, thu vào nút ⋯ cạnh 🗑; dưới tiêu đề chỉ còn tên Không gian | Cần khi tạo nhầm chỗ (nhất là thêm nhanh từ Trang chủ); ít dùng nên không chiếm một mục |
| Trạng thái, Ưu tiên, Hạn chót, Lặp lại, Ước lượng | Giữ | Phần cốt lõi; ước lượng dùng cho gợi ý xếp lịch và tải việc |
| Mốc | Giữ | Nhóm việc, tiến độ x/y |
| Nội dung (Soạn / Xem) | Bỏ hai nút (mọi loại trong khung): không bấm là xem, bấm vào là soạn, bấm ra ngoài là xem | Như bạn nói. «Xem» là hiện định dạng (đậm, danh sách, link, ô tick); lúc soạn thấy ký hiệu thô. Trang viết ghi chú riêng giữ nguyên |
| Việc con (liên kết «Mục cha của») | Thay bằng **Các bước** (bạn chọn b): dòng `- [ ] …` trong mô tả là một bước, tick được ở dạng xem; ô «＋ Thêm bước»; đếm «x/y bước» ở khung, dòng Danh sách, thẻ Bảng | Mốc → Việc → Việc con là 3 tầng, rối; bước nhỏ chỉ cần tick. Không thêm bảng mới |
| «Phụ thuộc vào» | Thành dòng riêng «Đang chờ»: chọn việc khác, × để bỏ | Là xử lý việc; Gợi ý đã dùng để bỏ việc bị chặn |
| «Liên quan đến», «Tham chiếu tài liệu» | Đổi tên mục thành **Mục liên quan**: danh sách gọn, bấm để mở, × để gỡ, «＋ Thêm» tự chọn loại liên kết. Ở khung Việc bỏ nhãn «vì sao nối» | Là của Ghi chú, Thư viện; «Liên kết» giờ là link web ở Thư viện nên đổi tên cho khỏi lẫn |
| «Xem trên bản đồ» | Bỏ ở khung Việc (Ghi chú giữ) | Nút chỉ nhảy sang bản đồ của khu Ghi chú |
| Tệp đính kèm | Bỏ (QD-45) | |
| Nút «Xong» cuối khung | Đổi thành «Đóng» | Nó chỉ đóng khung (đã tự lưu sau 0,8 giây) nhưng dễ tưởng là đánh dấu việc Xong |

Lỗi tìm thấy khi đọc code: chuyển việc sang Không gian khác thì việc vẫn bị tính vào Mốc của Không gian cũ (x/y sai), ở chỗ mới lại không thấy mốc. Sửa: chuyển thì tự gỡ khỏi mốc; chuyển một Mốc thì các việc của mốc đi theo. Bỏ hộp «Bạn chắc chưa?», thay bằng thông báo có Hoàn tác (và ↶). Khi có trạng thái tự đặt (K3) thì chuyển sang trạng thái đầu cùng nhóm.

### Tạo bản sao (QD-47, xong 22/11)

Bạn hỏi thêm: chuyển hay sao chép. Mặc định vẫn là **Chuyển** (mục đích chính là sửa chỗ đặt nhầm; nếu sao chép thì bản ở chỗ nhầm còn lại, việc bị đếm hai lần ở Trang chủ, Báo cáo tuần, nhắc hạn hai lần). Thêm lệnh riêng **«Tạo bản sao…»** ở nút ⋯: chọn Không gian đích, mặc định là chỗ hiện tại; dùng khi muốn tái dùng (vd «Nộp báo cáo tuần» cho nhiều môn). Bản sao là mục riêng, sửa bên này không đổi bên kia. Chép: tên (cùng Không gian thì thêm «(bản sao)»), mô tả, các bước (bỏ hết tick), ưu tiên, ước lượng, hạn, lặp lại; trạng thái về Cần làm. Không chép: Mốc (trừ khi cùng Không gian), Đang chờ, Mục liên quan, thời gian đã ghi. Hoàn tác được.

## Đợt riêng — Chi tiết chức năng (thêm, sửa, xoá)

Gom các việc cần liệt kê lại từng chức năng: tạo, sửa, xoá ra sao, ở màn hình nào. Chưa lên lịch.

| Mã | Nội dung | Nguồn |
|---|---|---|
| CT-02 | Gợi ý xếp lịch («đặt khối giờ») đang nằm ở trang Lịch, kể cả Lịch ngoài, và tạo sự kiện vào Không gian của từng việc. Với luật «ngoài chỉ tạo Không gian», cân nhắc chuyển vào trong và chỉ xếp việc của Không gian đó | 7.3 (20/11) |
| CT-01 | Thẻ ôn: bỏ cú pháp «Câu hỏi :: Trả lời». Thẻ là phần riêng của Ôn tập: trang Ôn tập có «＋ Thẻ» (Mặt trước, Mặt sau); trong ghi chú bôi đen một đoạn → «Tạo thẻ» (gắn với ghi chú, không ghi vào nội dung). Thẻ cũ giữ nguyên | 7.7 |

