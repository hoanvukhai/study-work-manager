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
