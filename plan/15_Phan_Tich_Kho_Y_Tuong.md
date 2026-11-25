# 15 — Phân tích lại kho ý tưởng và mọi phần «làm sau» (23/11)

> Bạn giao (23/11 23:26, plan/13 K21): phân tích toàn bộ phần đã ghi để làm sau. Gồm: cái gì làm được và nên làm, cái gì không nên làm; chi tiết từng khu; thêm tính năng lớn nhỏ, bớt cái thừa. Claude đề xuất, trao đổi với bạn rồi chốt.
> Nguồn đã rà: plan/04 (A–G, Y-01 → Y-63), plan/11 (C3 → C10), plan/12 (Phần 8 «Để sau», Phần 9, «Thiết kế lại chia sẻ», CT-01, CT-02, «Để sau hẳn»), plan/09 (ADD, TODO), plan/13 (K1 → K21), mục «Còn lại» trong tóm tắt từng khu, docs/12 (hạn chế, hướng phát triển), spec/06 (bậc C), spec/08 (lịch).
> **Trạng thái: đề xuất, chờ bạn chốt.** Chốt xong thì plan/04 ghi kết quả vào từng mục, nhóm «Hướng phát triển» chuyển vào Chương 5.
> **Cập nhật 24/11 tối:** mục 4.3 → 4.11 viết lại theo mẫu 4.2 (đang có, vấn đề, đề xuất, hướng phát triển, không nên làm). Phần nên làm và làm nếu kịp giao cho người khác ở plan/16; Claude kiểm lại sau.

## 1. Thời gian còn lại quyết định gần hết

- Lịch đang ghi ở spec/08 (chưa có ngày chính xác):
  - **Đóng băng tính năng 30/11**.
  - Chụp màn hình 30/11 → 05/12.
  - Nộp quyển khoảng 12/12, bảo vệ sau đó.
  - Mail tuần 12 cũng ghi: tuần tới hoàn thiện quyển báo cáo.
- Trước đóng băng còn các việc bắt buộc không phải tính năng (mục 2), khoảng 3–4 ngày. Phần còn lại **khoảng 2–3 ngày cho tính năng mới**.
- Mỗi mục trong kho được xếp vào một trong năm nhóm:

| Nhóm | Nghĩa |
|---|---|
| **Làm** | Đợt tính năng cuối, theo thứ tự ở mục 3, có vạch cắt theo thời gian |
| **Làm nếu kịp** | Sau nhóm Làm, nếu còn thời gian trước đóng băng (hoặc sau bảo vệ) |
| **Hướng phát triển** | Không làm trong đồ án; viết vào Chương 5 (mục 5) |
| **Bỏ** | Trái quyết định đã chốt, không làm được trên web, hoặc ít giá trị mà làm rối (mục 6) |
| **Đã có** | Đã làm, có khi dưới tên khác: gạch khỏi kho (mục 7) |

- Tiêu chí vào nhóm Làm:
  1. Khép kín câu chuyện của đề tài: ghi chú là trung tâm, nối việc, lịch và học.
  2. Nhỏ hoặc vừa (không quá một ngày), không đổi CSDL lớn.
  3. Thấy rõ khi demo và khi chụp màn hình.
  4. Không cần dịch vụ ngoài phải xin duyệt.
  5. Không mở lại quyết định đã chốt: QD-41 bỏ mời, QD-45 bỏ tệp, QD-53 bỏ gõ tắt, QD-62 bỏ Google Calendar.
- Cỡ: **nhỏ** là vài giờ, **vừa** là khoảng một ngày (tính cả test).

## 2. Việc bắt buộc trước đóng băng (không phải tính năng)

1. **Ngay:** push nhánh `bo-cum-truong-hoc`, gửi mail tuần 12 (đã trễ một ngày).
2. **Đợt làm đẹp giao diện chung** (khoảng 2 ngày): cùng màu, cỡ chữ, nút, khoảng cách ở mọi khu; gộp U2 (khung chi tiết gọn hơn).
3. **Test Tổng quan, tầng ngoài, Cài đặt** (nửa ngày đến một ngày): K21 để sau, nhưng phải xong trước đóng băng.
4. **Dọn CSDL trước khi vẽ lại ERD** (KT-1, mục 4.11, vài giờ).
5. **Chạy đủ test một lượt** (khoảng một ngày): e2e, Playwright, `next build`, `npm run check:build`; sửa ca đỏ.
6. **Sau đóng băng:**
   - Viết lại docs, spec, báo cáo (plan/11 C10, plan/12 bước 7) và chụp màn hình.
   - Khảo sát SUS (spec/07 §6) nếu bạn muốn có số liệu cho Chương 4.
   - Đo hiệu năng (KT-3) cho câu hỏi «chịu được bao nhiêu người».

## 3. Đợt tính năng cuối (đề xuất)

| # | Tính năng | Khu | Mã cũ | Cỡ | Vì sao |
|---|---|---|---|---|---|
| 1 | «Tạo thẻ» ngay trong trang ghi chú, kèm ✨ gợi ý thẻ bằng AI | Học tập ↔ Ghi chú | Y-54, HT-02, AI-02, Y-10, Y-27 | vừa | Nối ghi chú với học, đúng điểm nối đã chốt ở plan/12 Phần 9; máy chủ đã có sẵn phần lớn |
| 2 | Lịch hiện đủ các lần lặp của sự kiện (thời khoá biểu) | Thời gian | KH-05 | vừa | Hiện chỉ thấy lần kế tiếp: lớp học hằng tuần không có ở tuần sau, trông như lỗi |
| 3 | Xem video YouTube ngay trên trang ghi chú, chèn mốc thời gian; dán link thì tự lấy tên, kênh, ảnh bìa | Ghi chú | Y-23, Y-24, Y-13 | vừa | Học từ video là ý chính của tài liệu bạn gửi (plan/04 H2); ghi chú có nguồn video đã có (QD-61) |
| — | *Vạch cắt: chỉ còn 2–3 ngày cho tính năng thì dừng ở đây* | | | | |
| 4 | Tab «Kiểm tra» của Học tập | Học tập | Y-55 | vừa | Trắc nghiệm, đúng sai, gõ đáp án từ bộ thẻ, như Quizlet; chỉ sửa giao diện |
| 5 | «Có nhắc tới»: gợi ý nối khi nội dung ghi chú có tên một mục khác | Ghi chú, Bản đồ | mới (thay TT-02, AI-03, Y-32) | nhỏ | Bản đồ có thêm đường nối mà không phải gõ `[[ ]]`, không cần AI; vẫn do mình bấm nối |
| 6 | Dời việc quá hạn sang hôm nay hoặc mai bằng một chạm | Công việc, Trang chủ | Y-09 | nhỏ | Việc trễ dồn lại là chuyện hằng ngày; có Hoàn tác |

> **24/11:** khu Ghi chú đã làm hết các mục đề xuất ở 4.2 (QD-83); khu Công việc đã làm xong #6 và các mục «nếu kịp» 6, 7, 8 (QD-67 → QD-82).
> **24/11 tối:** #1 (phần không AI), #3, #5, #6 đã làm. #2 → TG-1, #4 → HC-2, giao ở plan/16. «Làm nếu kịp» 1 → DC-1, 2 → CD-1 + CD-2, 3 → CD-3, 4 → CD-4, 5 → KT-2, 9 → HC-3, 12 → BD-1, 13 → DC-2 (plan/16); 6, 7, 8, 10, 11 đã làm (QD-69 → QD-71, QD-83).

**Làm nếu kịp**, theo thứ tự (chi tiết ở mục 4):
1. Tìm trong Không gian (Ctrl+K), tìm không dấu
2. Đăng xuất mọi máy khi đổi mật khẩu, thanh độ mạnh mật khẩu
3. Xoá tài khoản
4. Header bảo mật
5. GitHub Actions chạy test
6. ✨ Gợi ý các bước cho việc
7. Tổng thời gian tập trung của từng việc
8. Dòng thời gian các Mốc
9. Chuyển, sao bộ thẻ sang Không gian khác
10. Lặp đoạn A–B của video
11. Ghi chú hôm nay
12. Chụm hai ngón để phóng Bản đồ
13. Nhận «Chia sẻ» từ điện thoại vào app

## 4. Chi tiết từng khu

### 4.1 Công việc

Đang có:
- Danh sách (ô tick), Bảng (cột tự đặt ở Đang làm), Mốc.
- Trong việc: Các bước, lặp lại, ưu tiên, ước lượng, mục «Ghi chú».
- Thêm bằng câu thường; chuyển, sao; Hoàn tác.

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| KH-01 | Việc phụ thuộc | Bỏ | Đã làm rồi bỏ (QD-48): việc phải chờ để ở cột tự đặt. Chương 5 ghi một dòng |
| KH-02 | Việc con | Đã có | «Các bước» (QD-46, QD-50) |
| KH-03 | «Hôm nay làm gì?» | Đã có | Khối Hôm nay ở Trang chủ (`planning/scoring.ts`) |
| KH-04 | Tự xếp lịch | Đã có | «Gợi ý xếp lịch» |
| KH-05 | Lặp lại | Đã có | Lịch chưa hiện các lần sau: Làm #2 (4.3) |
| KH-06 | Cảnh báo quá tải | Đã có | Trang chủ: «7 ngày tới đang quá tải» |
| KH-07 | Dời hạn có cảnh báo dây chuyền | Bỏ | Không còn phụ thuộc |
| Y-02 | Bảng dữ liệu kiểu bảng tính | ✅ Đã làm (QD-74, 24/11) | Trước để Hướng phát triển; bạn chốt làm luôn |
| Y-05 (phần việc) | Thời gian thật đã làm cho từng việc | Làm nếu kịp | Dưới đây |
| Y-09 | Dời việc quá hạn một chạm | **Làm #6** | Dưới đây |
| Y-19 | Gợi ý việc theo mức năng lượng | Bỏ | Thêm một trường phải điền, ít giá trị |
| Y-33 | AI chia việc lớn thành các bước | Làm nếu kịp | Dưới đây |
| Y-46 | Hoàn tác sửa tên, hạn, ưu tiên | ✅ Đã làm (QD-72, 24/11) | Trước để Hướng phát triển; bạn chốt làm luôn |
| Y-48 | Nhiều bảng việc kiểu sheet | Bỏ | Trùng vai Không gian (phân tích 22/11) |
| Y-49 | «Đang chờ» | Bỏ | QD-48 |
| Y-51 | `[[ ]]` trong mô tả việc | Bỏ | Từ QD-76 không còn mô tả; nối ghi chú bằng mục «Ghi chú» (QD-78) |
| Y-53 | Dòng thời gian | ✅ Đã làm: Gantt (QD-75); dải ở tab Mốc (QD-69) bỏ ở QD-82 vì trùng | Thêm ngày bắt đầu cho việc (QD-74) |

**Làm #6 — Dời việc quá hạn một chạm (nhỏ, Y-09).**
- Ở khối Hôm nay của Trang chủ và ở Danh sách, việc quá hạn có nút «→ Hôm nay», «→ Mai».
- Có thêm «Dời tất cả sang hôm nay» cho cả nhóm việc quá hạn.
- Giữ giờ của hạn (17:00 vẫn là 17:00). Việc lặp chỉ dời lần này.
- Thông báo «Đã dời N việc» kèm Hoàn tác (cả ↶).
- Máy chủ: thêm `POST /objects/reschedule` (nhiều việc trong một giao dịch).

**Làm nếu kịp:**
- ✅ (QD-70) **✨ Gợi ý các bước (nhỏ, Y-33).** Trong khối «Các bước» của khung chi tiết, AI gợi ý 3–6 bước từ tên việc và các bước đang có (từ QD-76 không còn mô tả). Bạn chọn rồi mới thêm. **Sẽ làm lại ở QD-77** (xem lại AI hay thuật toán hay kết hợp, giới hạn đọc, thời hạn chờ, hoàn lượt khi lỗi). Dùng chung bật tắt, giới hạn lượt, lời báo trước khi gửi của AI.
- ✅ (QD-71) **Thời gian thật của việc (nhỏ, Y-05).** Khung chi tiết ghi «Đã tập trung 2 giờ 15 phút (4 phiên)». Lấy từ các phiên Tập trung gắn với việc đó (đã có).
- ✅ (QD-69) **Dòng thời gian các Mốc (vừa, bản đầu của Y-53).** Tab Mốc có thêm một dải ngang từ hôm nay tới hạn xa nhất, mỗi Mốc một chấm kèm x/y việc xong, quá hạn tô đỏ. Không đổi máy chủ.

### 4.2 Ghi chú (phân tích lại 24/11; đã làm hết ở QD-83)

> **Trạng thái 24/11 15:24:** bạn chọn làm hết. Đã làm: G-1, #3 + Y-25, #1, #5, G-2, G-3 + Y-04, G-4, G-5, G-6 (QD-83). Chờ bạn test rồi báo sửa, xoá.
>
> **Chỗ QD-83 làm khác đặc tả bên dưới** (rà lại 24/11 tối, để bạn xem khi test; sửa hay giữ thì bạn chọn, plan/16 GC-2):
> - G-1: lọc theo một việc dùng `?task=<mã>` (đặc tả ghi `?for=`); «Xem tất cả» hiện từ 1 ghi chú (đặc tả: từ 2); thẻ hiện tối đa 3 mục đã nối (đặc tả: 2); chưa có sắp xếp «Mới tạo»; chưa nhớ lựa chọn Thẻ | Danh sách.
> - #3: trình phát nằm trên ghi chú (chưa chia hai cột trên màn hình rộng, chưa thu gọn được); mốc chèn dạng liên kết «⏱ m:ss» tới `youtu.be/<mã>?t=` (đặc tả: `[12:34](#t=754)`); tên video lấy thẳng từ trình duyệt (oEmbed), chưa lấy tên kênh, tab Video chưa có ảnh bìa; video bị tắt nhúng chưa có dòng «Mở trên YouTube» riêng.
> - #1: đoạn bôi đen vào Mặt sau (đặc tả: Mặt trước); chỉ bộ mới tạo được tự nối với ghi chú; chưa có «Mở bộ» sau khi thêm; **nút hiện cả khi tắt Học tập (lỗi, plan/16 GC-1)**.
> - #5: so cụm chữ, chưa so trọn từ; tên từ 4 ký tự (đặc tả: 3); «×» chỉ ẩn trong lần xem này; nối từ gợi ý chưa có Hoàn tác.
> - G-3: chọn mẫu ở nút «Ghi chú từ mẫu» của khu Ghi chú (đặc tả: hàng mẫu trên trang viết mới); chưa gợi «Biên bản họp» khi viết từ sự kiện.
> - G-4: mục lục là ô thu gọn ở đầu ghi chú (đặc tả: cột bên).

> Bạn giao (24/11 14:57): rà hết tính năng và vấn đề của khu Ghi chú, chia đã có, nên làm, làm nếu kịp, không làm, không nên làm; bạn chọn rồi mới làm.
> Từ QD-76 ghi chú thay cho mô tả nên khu này nặng hơn trước: một việc có thể có vài ghi chú, cần tìm và đọc được nhanh. Bạn đã nói trước (24/11): «việc đọc các ghi chú thì thiết kế lọc… của trang ghi chú sau».
> Nguồn đã rà: code trang Ghi chú, trang một ghi chú, `NoteEditor`, `NoteLinks`, `NoteSource`, `library.service`; plan/04 (Y-01 → Y-63, HT, AI, KC), plan/12 (5.1, 7.7, Phần 9 «9.A», «9.B»), plan/13 (K9 → K12, K16, N1 → N20), QD-53 → QD-61, QD-76, QD-78; mục 4.2 cũ (giữ phần chi tiết ở cuối).

**Đang có**
- **Trang danh sách:** thẻ ghi chú (tên, đoạn trích, nhãn nguồn, ngày sửa); ô tìm trong tên và nội dung; sắp xếp Mới sửa · Theo tên; tab Tất cả · Liên kết · Video; 24 thẻ một trang. Ở ngoài Không gian thì gom mọi Không gian, thẻ ghi tên Không gian.
- **Trang một ghi chú:**
  - trình soạn trực quan, lưu Markdown (QD-55): kiểu đoạn, đậm, nghiêng, gạch, mã, ba kiểu danh sách, trích dẫn, khối mã, kẻ ngang, liên kết web, hoàn tác; tự lưu, có «● Đã lưu»;
  - dòng «Nguồn»: liên kết, video, tệp ở Drive (QD-61);
  - dòng «Liên kết»: ghi chú, việc (tick ngay trên ghi chú), sự kiện, bộ thẻ; «＋» chọn từ danh sách, «＋ Việc mới» (QD-54, 56, 63, 66); «Nối trên bản đồ»;
  - ⋯: Chuyển sang Không gian, Tạo bản sao ở, Xoá (có Hoàn tác).
- **Tạo ghi chú:** «＋ Ghi chú mới» (trang viết trống, chưa gõ thì không lưu); «＋ Từ liên kết»; «＋ Ghi chú mới» từ việc, sự kiện, bộ thẻ, nối sẵn (QD-78); Thêm nhanh; nhập .md, Obsidian (Cài đặt → Dữ liệu).
- **Nơi khác:** Bản đồ; khối Ghi chú ở Tổng quan; trang chia sẻ chỉ xem; xuất toàn bộ dữ liệu; Thùng rác.

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Tìm ghi chú phải gõ đúng dấu: «giao trinh» không ra «Giáo trình» (máy chủ so `contains`), trong khi Danh sách việc tìm không dấu được (CV1) | Sửa trong G-1 (nhỏ) |
| V2 | Từ QD-76 mỗi việc có thể có vài ghi chú, nhưng danh sách ghi chú không cho biết ghi chú nối với việc nào, không lọc được theo việc | G-1 |
| V3 | Thẻ to, 24 thẻ một trang: nhiều ghi chú nhỏ của việc làm danh sách dài, khó dò | G-1 (dạng danh sách gọn) |
| V4 | Ghi chú của việc đã xong vẫn nằm lẫn với ghi chú đang dùng | G-1 (lọc «Chưa nối», chip việc xong tô mờ) |
| V5 | Muốn đọc ghi chú của việc thì phải rời khung việc sang trang ghi chú | G-2 |
| V6 | Video YouTube chỉ là liên kết: mở tab khác để xem rồi quay lại ghi | #3 |
| V7 | Lỗi lưu đè nội dung trống ngay khi mở một ghi chú (P3) | Đã sửa (`45a4f21`), cần test lại |
| V8 | Chưa thử kỹ trên điện thoại: thanh công cụ, dòng «Liên kết» dài | Test trong đợt làm đẹp giao diện (mục 2) |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| G-1 | Tìm và lọc ghi chú: «Nối với» (Tất cả · Việc · Sự kiện · Bộ thẻ · Chưa nối), lọc theo một việc; thẻ hiện các mục đã nối; dạng Thẻ hoặc Danh sách gọn; sắp xếp thêm «Mới tạo»; tìm không dấu | **Nên làm, ưu tiên 1** | vừa | Cách đọc ghi chú sau QD-76. Chi tiết dưới đây |
| #3 | Video YouTube trên trang ghi chú, chèn mốc thời gian, tự lấy tên video (Y-23, Y-24, Y-13) | **Nên làm** | vừa | Giữ như mục cũ (chi tiết cuối mục) |
| #1 | «Tạo thẻ» ngay trong trang ghi chú (Y-54, HT-02, Y-10, Y-27) | **Nên làm**, phần không AI | vừa | Chi tiết ở 4.5. ✨ gợi ý thẻ để QD-77 |
| #5 | «Có nhắc tới»: gợi ý nối khi nội dung có tên một mục khác | **Nên làm** | nhỏ | Giữ như mục cũ |
| G-2 | Đọc ghi chú ngay trong khung việc, sự kiện: bấm ▾ ở chip ghi chú thì nội dung thả xuống (chỉ đọc), «Mở trang» để sửa | Làm nếu kịp | nhỏ–vừa | Cùng kiểu thả xuống như các bước ở Danh sách (QD-81) |
| G-3 | Mẫu ghi chú: Biên bản họp, Ghi chú bài giảng, Đề cương | Làm nếu kịp (trước: Hướng phát triển) | nhỏ | Chọn mẫu ở trang viết mới; ghi chú mới từ sự kiện gợi sẵn «Biên bản họp» |
| Y-04 | Ghi chú hôm nay | Làm nếu kịp | nhỏ | Giữ như mục cũ |
| G-4 | Mục lục cho ghi chú dài: các tiêu đề ở cột bên, bấm để nhảy tới | Làm nếu kịp | nhỏ | Đề cương, bài giảng dài |
| G-5 | Tô màu khối mã theo ngôn ngữ | Làm nếu kịp | nhỏ | Sinh viên CNTT ghi code; Markdown giữ nguyên dạng ` ```js ` |
| G-6 | Tải một ghi chú về tệp .md; bản in gọn (Ctrl+P) | Làm nếu kịp (trước: Hướng phát triển) | nhỏ | Làm trên trình duyệt, không đổi máy chủ |
| Y-25 | Lặp đoạn A–B của video | Làm nếu kịp, sau #3 | nhỏ | Giữ như mục cũ |
| Y-01 | Bảng, công thức, kéo khối | Hướng phát triển | | Bảng phải đổi cách lưu Markdown, dễ mất chữ nếu làm sát đóng băng |
| Y-11, Y-38 | Bảng trắng, vẽ, sơ đồ tư duy | Hướng phát triển | | Nặng |
| Y-26, Y-28, Y-29 | Tóm tắt video, video → việc, «giải thích đoạn này» | Hướng phát triển | | Cùng QD-77 |
| Y-30, Y-13 (trang web thường) | Đọc sạch bài viết, lấy tên trang web | Hướng phát triển | | Máy chủ tải trang lạ phải chống SSRF |
| Y-47 | Nhập PDF, Word thành ghi chú | Hướng phát triển | | QD-45 |
| Y-32, AI-03 | Gợi ý liên kết theo nghĩa | Hướng phát triển | | Cùng QD-77; #5 lo phần không AI |
| Y-16, AI-05 | Hỏi đáp trên ghi chú của mình | Hướng phát triển | | Cùng QD-77 |
| G-7 | Lịch sử phiên bản, khôi phục bản cũ | Hướng phát triển | | Phải lưu thêm từng bản |
| Y-45 | Chia sẻ một ghi chú (không lộ cả Không gian) | Hướng phát triển | | plan/12 «Thiết kế lại chia sẻ» |
| D1 | Hai người cùng sửa một ghi chú | Hướng phát triển | | Phải sửa luồng tự lưu, rủi ro mất chữ |
| G-8 | Ảnh trong ghi chú | Hướng phát triển | | QD-45 không lưu tệp; nhúng ảnh từ link ngoài thì ảnh chết, lộ địa chỉ người xem |
| KC-02 | Xuất mọi ghi chú ra .md (một tệp nén) | Hướng phát triển | | G-6 lo phần một ghi chú |
| TT-02 | `[[ ]]` và mọi kiểu gõ tắt | **Không nên** | | QD-53: liên kết do mình bấm đặt |
| HT-02 | «Hỏi :: Đáp» tự thành thẻ | **Không nên** | | QD-53; #1 thay |
| G-9 | Nhãn #tag, thư mục lồng nhau | **Không nên** | | Trùng vai Không gian và liên kết; thêm một cách xếp thứ ba làm rối; G-1 lọc theo liên kết thay |
| G-10 | Lệnh «/» để chèn khối | **Không nên** | | Trùng thanh công cụ, lại là một kiểu gõ tắt |
| G-11 | Cỡ chữ, màu chữ tuỳ ý | **Không nên** | | QD-55: Markdown không lưu được, ghi chú dễ rối |
| G-12 | Tự biến dòng tick trong ghi chú thành việc | **Không nên** | | plan/12 5.1, QD-53; đã có «＋ Việc mới» ở dòng «Liên kết» |
| Y-12 | Nhúng một khối vào nhiều trang, trang tổng hợp | Bỏ | | Nặng, ít cần |
| Y-31, Y-39 | PDF, chụp tài liệu lấy chữ | Bỏ | | QD-45, K4 |
| — | Tách lại Thư viện | Giữ gộp | | QD-61; chỉ tách khi có trình đọc tài liệu |

**Thứ tự đề xuất** (nhớ đóng băng 30/11, mục 1–2):
1. **Nên làm:** G-1 → #3 → #1 → #5.
2. **Làm nếu kịp:** G-2, G-3, Y-04, G-6, G-4, G-5, Y-25.

**G-1 — Tìm và lọc ghi chú (vừa).**
- **Thanh lọc** trên danh sách:
  - ô tìm không dấu («giao trinh» ra «Giáo trình»), như Danh sách việc;
  - «Nối với ▾»: Tất cả · Việc · Sự kiện · Bộ thẻ · Chưa nối;
  - sắp xếp: Mới sửa · Mới tạo · Theo tên;
  - nút gạt Thẻ | Danh sách (danh sách: mỗi ghi chú một dòng gọn, đoạn trích ngắn); nhớ lựa chọn trên máy.
- **Thẻ và dòng ghi chú hiện các mục đã nối**: chip việc, sự kiện, bộ thẻ (tối đa 2, còn lại «+N»); việc đã xong thì chip mờ.
- **Lọc theo một việc**: `/notes?for=<mã>` hiện dòng «Ghi chú của việc «…»» kèm × để bỏ lọc. Khối «Ghi chú» trong khung việc, sự kiện, trang bộ thẻ có «Xem tất cả» khi có từ 2 ghi chú.
- **Máy chủ**: `/library` nhận `linked` (`task`, `event`, `deck`, `none`) và `linkedTo=<mã>`, trả thêm `links` (tên, loại, đã xong chưa); tìm không dấu bằng cách so chữ đã bỏ dấu. Không đổi CSDL.
- **Test**: e2e library (lọc, tìm không dấu, `links`); Playwright lọc theo việc, «Xem tất cả» từ khung việc.

**G-2 — Đọc ghi chú ngay trong khung việc (nhỏ–vừa).**
- Chip ghi chú trong khối «Ghi chú» có ▾: bấm thì nội dung ghi chú thả xuống ngay dưới (chỉ đọc, đúng định dạng), bấm lại để gập; «Mở trang» để sửa.
- Đọc nội dung bằng `GET /objects/:id` khi mở, không tải sẵn.

**G-3 — Mẫu ghi chú (nhỏ).**
- Trang viết mới có hàng «Bắt đầu từ mẫu: Biên bản họp · Ghi chú bài giảng · Đề cương», bấm là điền khung (tiêu đề nhỏ, danh sách); gõ chữ là hàng mẫu ẩn đi.
- Ghi chú mới từ một sự kiện (QD-78) gợi sẵn «Biên bản họp» có ngày giờ của sự kiện.
- Mẫu cố định trong code (Markdown), chưa cho tự tạo mẫu (Hướng phát triển).

**Làm #3 — Video YouTube trên trang ghi chú (vừa, Y-23, Y-24).**
- **Trình phát.** Ghi chú có nguồn là video YouTube thì có trình phát (bản youtube-nocookie). Điện thoại: trình phát ở trên cùng. Màn hình rộng: video bên trái, ghi chú bên phải. Thu gọn được trình phát.
- **Mốc thời gian.** Nút «⏱ Mốc» trên thanh công cụ chèn giờ đang xem, dạng `[12:34]`, vào chỗ con trỏ. Trong ghi chú, mốc hiện như chip giờ; bấm là video tua tới đúng giây đó. Mốc lưu trong Markdown dạng liên kết `[12:34](#t=754)`, mở ở app khác vẫn đọc được.
- **Tự lấy thông tin video.** Dán link YouTube («＋ Từ liên kết» hoặc dòng «Nguồn») thì tự điền tên video và ghi tên kênh. Tab Video có ảnh bìa. Máy chủ chỉ gọi oEmbed của YouTube (đúng một địa chỉ, có hạn giờ): không cần khoá API, không tải trang tuỳ ý.
- **Video không cho nhúng.** Chủ kênh tắt nhúng thì hiện «Mở trên YouTube».
- **Test.** e2e dùng oEmbed giả. Playwright P52 chèn mốc, kiểm chip mốc, khung phát; không cần mạng, không phát thật.

**Làm #5 — «Có nhắc tới» (nhỏ, mới).**
- Dưới dòng «Liên kết» của trang ghi chú hiện «Có nhắc tới: Docker · Viết báo cáo», mỗi tên có nút «Nối».
- Một mục được gợi ý khi:
  - là ghi chú, việc, sự kiện hay bộ thẻ cùng Không gian;
  - tên của nó xuất hiện nguyên cụm trong nội dung (không phân biệt hoa thường, không dấu vẫn khớp, khớp trọn từ, tên từ 3 ký tự);
  - chưa nối, và không phải chính ghi chú đó.
- Tối đa 5 gợi ý.
- Bấm «Nối» thì thành liên kết như chọn ở «＋», có Hoàn tác. «×» ẩn riêng gợi ý đó (nhớ trên máy).
- Không tự nối (giữ QD-53: liên kết do mình đặt), không AI.
- Tính ngay trên trình duyệt từ danh sách đã tải sẵn, không đổi máy chủ.

**Chi tiết các mục nhỏ đã có từ trước:**
- **Lặp đoạn A–B (nhỏ, Y-25).** Đặt điểm A, điểm B trên thanh dưới trình phát rồi lặp. Làm sau #3.
- **Ghi chú hôm nay (nhỏ, Y-04).** Nút «Ghi chú hôm nay» ở khu Ghi chú: mở ghi chú tên «Nhật ký 24/11/2026» của Không gian, chưa có thì tạo.

### 4.3 Thời gian (phân tích lại 24/11 tối; giao ở plan/16)

> Bạn giao (24/11 20:43): viết tiếp các khu còn lại như 4.2 (đang có, vấn đề, nên làm, làm nếu kịp, không làm, không nên làm), rồi giao cho người khác làm theo một tệp bàn giao (plan/16); Claude kiểm lại sau.
> Nguồn đã rà: `calendar/page.tsx`, `CalendarScreen`, `TimeCalendar`, `FocusProvider`, `Pomodoro`, `FocusTab`, `AddForms` (hộp «Thêm vào lịch»), `views.service` (`getCalendar`), `recurrence.ts`, `recurrence.service`, `study.service` (phiên tập trung), `reports.service`; QD-62 → QD-64, QD-71; plan/13 K17, K19; Playwright P12c, P23, P26, P47, P48.

**Đang có**
- **Lịch** (QD-64): Ngày · Tuần · Tháng · Lịch biểu (nhớ cách xem; điện thoại lần đầu là Lịch biểu); Hôm nay ‹ ›, bấm tên khoảng để chọn ngày; lọc Sự kiện · Việc · Khối giờ; bấm hoặc kéo chọn ô trống để thêm (hộp «Thêm vào lịch»: Sự kiện hoặc Việc có hạn); kéo để dời, kéo mép để đổi thời lượng, có Hoàn tác; việc có hạn có ô tick.
- **Sự kiện lặp** hằng ngày, tuần, tháng, có hoặc không có ngày kết thúc. Lần sau được tạo khi lần trước bắt đầu (bộ quét 15 phút).
- **Gợi ý xếp lịch** (khối giờ cho việc), chỉ trong Không gian.
- **Lịch mọi Không gian** ở tầng ngoài: chỉ xem, có chip tên Không gian.
- **Sự kiện nối với ghi chú** (QD-63), lên Bản đồ (QD-65).
- **Tập trung** (khi bật): Pomodoro 15 · 25 · 45 · 60 phút, nghỉ 5 phút, gắn một việc hoặc ghi chú; đồng hồ trên thanh trên chạy tiếp khi đổi trang; «Phút tập trung 7 ngày qua»; khung việc ghi «Đã tập trung …» (QD-71); Báo cáo tuần có phút tập trung.

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Sự kiện lặp chỉ hiện lần kế tiếp: lớp học hằng tuần không có ở tuần sau, trông như mất lịch (KH-05) | ✅ (QD-85, 25/11) |
| V2 | Lịch tải một lần khoảng −6 tháng → +1 năm tính từ lúc mở trang: lùi, tiến xa hơn thì trống. Nếu vẽ thêm lần lặp mà vẫn tải cả 18 tháng thì một sự kiện hằng ngày đã hơn 500 lần | ✅ (QD-85, 25/11) |
| V3 | Đồng hồ Tập trung mất khi tải lại trang (chính trang ghi «sẽ mất nếu tải lại trang»), phiên đang chạy không được ghi | ✅ (QD-87, 25/11) |
| V4 | Phiên tập trung không chọn việc nào thì không thuộc Không gian nào: tab Tập trung, khối Tập trung ở Tổng quan, Báo cáo tuần lọc theo Không gian đều không tính (máy chủ chỉ lọc theo Không gian của mục gắn với phiên) | ✅ (QD-86, 25/11) |
| V5 | Tab Tập trung chỉ có một con số: không xem được hôm nay đã làm những phiên nào, cho việc gì | ✅ (QD-86, 25/11) |
| V6 | Ô «Đang học / làm gì?» liệt kê mọi việc và ghi chú của Không gian, cả việc đã xong, đã huỷ, Mốc; không nhóm, không xếp; tên có khoảng trắng thừa ở đầu | ✅ (25/11) |
| V7 | Hộp «Thêm vào lịch»: gõ ô «Từ» rồi sang ngay ô «Đến» thì ô «Đến» có thể bị tự đổi đè lên chữ đang gõ (đổi lúc rời ô «Từ»). Làm đỏ Playwright P12c và câu chuyện 3 («15:0015:0») | ✅ sửa (TG-5, `c13a3ca`) |
| V8 | Hết giờ khi đang ở tab khác: chỉ có thông báo nhỏ trong trang, dễ không biết | TG-6 (nếu kịp) |
| V9 | Playwright P26 phụ thuộc giờ chạy: sự kiện đặt lúc «bây giờ + 1 giờ», chạy tối Chủ nhật thì sang tuần sau | ✅ sửa (TD-4, `f40dc14`) |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| TG-1 | Lịch hiện đủ các lần lặp («lần dự kiến» có ↻), tải theo khoảng đang xem (KH-05) | ✅ (QD-85, 25/11) | vừa | Lần dự kiến không lưu vào CSDL; bấm là mở chuỗi; không kéo được |
| TG-2 | Đồng hồ Tập trung giữ qua tải lại trang | ✅ (QD-87, 25/11) | nhỏ | Lưu trên máy theo từng tài khoản; hết giờ lúc trang đang đóng thì vẫn ghi phiên, đúng một lần |
| TG-3 | Ô «Đang học / làm gì?» gọn: việc chưa xong (không có Mốc), ghi chú, bộ thẻ; có nhóm, có thứ tự | ✅ (25/11) | nhỏ | Chỉ sửa giao diện |
| TG-4 | Phiên tập trung ghi Không gian; tab Tập trung có «Hôm nay: N phút · M phiên» và danh sách phiên | ✅ (QD-86, 25/11) | nhỏ–vừa | Thêm cột `space_id` cho `study_sessions`, thêm `GET /study/sessions` |
| TG-5 | Sửa hộp «Thêm vào lịch» tự đổi giờ kết thúc đè lên chữ đang gõ | ✅ sửa (`c13a3ca`) | rất nhỏ | P12c, câu chuyện 3 |
| TG-6 | Báo hết giờ rõ hơn: tiếng «ting» ngắn, tiêu đề tab «⏰ Hết giờ», thông báo của trình duyệt nếu đã cho phép | Làm nếu kịp | nhỏ | Không cần tệp âm thanh; không xin quyền mới |
| Y-06 | Thói quen, biểu đồ nhiệt | Hướng phát triển | | Khu mới (luật câu 1 ở plan/12 Phần 9) |
| Y-15 | Chế độ đơn nhiệm, âm thanh nền | Hướng phát triển | | |
| Y-08 | Kéo việc từ danh sách bên cạnh vào lịch | Hướng phát triển | | Đã kéo được việc có hạn trên lưới giờ |
| Y-17 | AI xếp lại lịch khi có việc chen ngang | Hướng phát triển | | Cùng QD-77 |
| — | Sửa riêng một lần của chuỗi lặp («chỉ lần này», «lần này và các lần sau») | Hướng phát triển | | Cần mã chuỗi và ngoại lệ trong CSDL |
| — | Tuỳ chỉnh giờ nghỉ, nghỉ dài sau 4 phiên | Hướng phát triển | | |
| — | Chấm công, thống kê thời gian theo việc, theo Không gian (plan/12 9.A) | Hướng phát triển | | TG-4 là bước đầu |
| — | Đồng bộ hai chiều Google Calendar | Hướng phát triển | | QD-62 |
| TB-K4, KC-02 | Google Calendar một chiều, nhập tệp `.ics` | **Không nên** | | QD-62 vừa bỏ |
| — | Cách xem Năm; giữ lâu để thêm trên điện thoại | **Không nên** | | Tháng, Lịch biểu và «＋ Sự kiện» đã đủ |
| — | Dòng thời gian (timeline) trong khu Thời gian | **Không nên** | | Đã có ở Công việc (QD-75, QD-82); Thời gian xếp theo giờ trong ngày |
| — | Kéo thả lần dự kiến | **Không nên** | | Kéo một lần mà đổi cả chuỗi dễ nhầm; muốn đổi thì mở chuỗi |
| — | Tạo sẵn mọi lần lặp thành mục thật trong CSDL | **Không nên** | | Danh sách, Bản đồ, nhắc lịch đầy mục trùng tên; khó sửa cả chuỗi |

**Thứ tự đề xuất:** TG-5 (sửa lỗi) → TG-1 → TG-4 → TG-2 → TG-3 → TG-6 (nếu kịp). Đặc tả: plan/16 mục 7.

### 4.4 Bản đồ (phân tích lại 24/11 tối; giao ở plan/16)

> Nguồn đã rà: `map/page.tsx`, `GraphScreen`, `GraphView`, `MapItemPanel`, `knowledge.service`, `next.config.js` (đường dẫn cũ); QD-54, QD-57 → QD-60, QD-65, QD-78; plan/13 K11 → K15, K18, N12 → N20.

**Đang có**
- Ghi chú (chấm tròn), việc (ô vuông), sự kiện (hình thoi), bộ thẻ (lục giác, khi bật Học tập); không có Mốc và việc đã huỷ.
- Vị trí lưu trên máy chủ (QD-59); «Xếp lại» có Hoàn tác.
- «Đã nối | Tất cả» (nhớ lựa chọn); bật tắt từng loại; ô tìm không dấu, chọn là đưa tới mục đó.
- Bấm một mục: nó và mục nối với nó rõ, còn lại mờ; khung bên phải: Mở, các liên kết (× bỏ, có Hoàn tác), «＋ Nối với…», «＋ Ghi chú mới».
- Chế độ nối `?from=<mã>` từ trang ghi chú, khung việc, sự kiện, trang bộ thẻ (QD-78).
- Phóng 30–300 %, nút − / ＋, cuộn chuột, bàn di chuột.

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Điện thoại không chụm hai ngón để phóng được: hai ngón thành kéo nền | ✅ (25/11) |
| V2 | Dòng phụ của trang còn ghi «Ghi chú và việc của Không gian» (thiếu sự kiện, bộ thẻ) | ✅ sửa (BD-2, `1248a3b`) |
| V3 | Đường dẫn cũ `/graph` chuyển tới `/notes?view=map` (không còn); đúng ra là `/map` | ✅ sửa (BD-2, `1248a3b`) |
| V4 | Tổng quan không có khối Bản đồ, trong khi mỗi khu có một khối ở Tổng quan (plan/12 Phần 9) | BD-3 (nếu kịp) |
| V5 | Chưa có bản đồ mọi Không gian ở tầng ngoài | Hướng phát triển |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| BD-1 | Chụm hai ngón để phóng, giữ kéo một ngón như cũ | ✅ (25/11) | nhỏ | Dùng sự kiện con trỏ sẵn có, không thêm thư viện |
| BD-2 | Sửa dòng phụ; `/graph` → `/map` | ✅ sửa (`1248a3b`) | rất nhỏ | |
| BD-3 | Khối «Bản đồ» ở Tổng quan: số mục đã nối, chưa nối, «Mở bản đồ →» | Làm nếu kịp | nhỏ | Dùng `GET /knowledge/graph` sẵn có |
| — | Bản đồ mọi Không gian | Hướng phát triển | | Xem lại khi làm tầng ngoài |
| — | Gom cụm theo chủ đề, tìm đường đi giữa hai mục | Hướng phát triển | | |
| Y-32, AI-03 | Gợi ý nối theo nghĩa | Hướng phát triển | | Cùng QD-77; «Có nhắc tới» (QD-83) lo phần không AI |
| — | Tự nối theo nội dung | **Không nên** | | QD-53: liên kết do mình đặt |
| — | Nối việc với việc, sự kiện với việc | **Không nên** | | QD-63: ghi chú là trung tâm |
| — | Bản đồ 3D, mô phỏng vật lý chạy liên tục | **Không nên** | | Nặng máy; chấm tự nhảy làm mất chỗ đã xếp (QD-59) |

**Thứ tự đề xuất:** BD-2 → BD-1 → BD-3 (nếu kịp).

### 4.5 Học tập (phân tích lại 24/11 tối; giao ở plan/16)

> Nguồn đã rà: `review/page.tsx`, `StudyScreen`, `ReviewSession`, `DeckList`, `DeckScreen`, `NoteCards` (QD-83), `study.service`, `objects.service` (Thùng rác); QD-66, QD-83; plan/13 K20, L1 → L13; e2e `study`.

**Đang có**
- **Bộ thẻ** (loại mục `DECK`, QD-66), nối với ghi chú; lên Bản đồ; chip ở trang ghi chú.
- **Ôn hôm nay:** SM-2; thẻ đến hạn trước, thẻ của ghi chú nối với việc sắp đến hạn lên đầu, rồi thẻ mới (tối đa 20 thẻ mới mỗi ngày mỗi Không gian); ôn một bộ (`?deck=`); thẻ có ghi chú nguồn thì mở được ghi chú.
- **Bộ thẻ:** số thẻ · đến hạn · mới · % đã thuộc; «＋ Bộ thẻ».
- **Trang một bộ:** đổi tên, mục «Ghi chú», thêm bằng Enter, «Dán nhiều thẻ» (Tab hoặc « - »), đảo mặt, sửa, xoá có Hoàn tác, «Ôn bộ này», xoá bộ vào Thùng rác.
- **Thống kê:** thẻ cần ôn, đã ôn hôm nay, chuỗi ngày học, 7 ngày gần nhất.
- **«Tạo thẻ» ở trang ghi chú** (QD-83, chưa có AI). Trang chủ có khối «Học tập theo Không gian».

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Bộ thẻ trong Thùng rác mở ra «Không tìm thấy» thay vì dòng «Bộ thẻ này đang ở Thùng rác»: máy chủ tìm bộ với `deletedAt: null` (`ownDeck`), mà xoá vào Thùng rác có ghi `deletedAt`. Thêm thẻ vào bộ đó ra 404 thay vì 400, nên e2e `study` đỏ | ✅ sửa (HC-1, `14c1591`) |
| V2 | Chưa chuyển hay sao bộ thẻ sang Không gian khác trên giao diện (máy chủ đã làm được) | ✅ (25/11) |
| V3 | Chỉ có ôn kiểu lật thẻ, chưa tự kiểm tra được (Y-55) | ✅ (QD-88, 25/11) |
| V4 | Nút «Tạo thẻ» ở trang ghi chú hiện cả khi Không gian tắt Học tập: tạo ra bộ thẻ mà không thấy ở đâu (lỗi của QD-83) | ✅ sửa (GC-1, `813008b`) |
| V5 | Không lấy thẻ ra được để dán sang Quizlet, Anki, bảng tính (có «Dán nhiều thẻ» mà không có chiều ngược lại) | HC-4 (nếu kịp) |
| V6 | Khối Học tập ở Tổng quan biến mất khi không có thẻ đến hạn | ✅ (25/11) |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| HC-1 | Mở được bộ thẻ trong Thùng rác (chỉ xem); thêm thẻ vào đó báo «Bộ thẻ đang ở Thùng rác» | ✅ sửa (`14c1591`) | rất nhỏ | e2e `study` xanh lại |
| HC-2 | Tab «Kiểm tra»: trắc nghiệm, đúng sai, gõ đáp án; chấm điểm; làm lại câu sai (Y-55) | ✅ (QD-88, 25/11) | vừa | Chỉ sửa giao diện, không đổi lịch ôn. Thay «Làm #4» ở mục 3 |
| HC-3 | ⋯ trên trang bộ thẻ: Chuyển sang Không gian, Tạo bản sao ở (Y-63) | ✅ (25/11) | nhỏ | Như trang ghi chú |
| HC-4 | «Sao chép các thẻ» (mỗi dòng «mặt trước ⇥ mặt sau») | Làm nếu kịp | rất nhỏ | Chiều ngược của «Dán nhiều thẻ» |
| HC-5 | ✨ Gợi ý thẻ bằng AI trong hộp «Tạo thẻ» | Để QD-77 | | Không giao trong đợt này |
| Y-56 | Ngày thi, lịch ôn dồn trước ngày thi | Hướng phát triển | | |
| Y-57 | FSRS | Hướng phát triển | | |
| Y-58 | Thống kê theo bộ, dự báo số thẻ | Hướng phát triển | | |
| Y-59 | Chế độ «Học» cho thẻ mới | Hướng phát triển | | |
| Y-61, Y-62 | Thêm nhanh thẻ; giới hạn thẻ mới riêng từng bộ | Hướng phát triển | | |
| — | Lưu kết quả Kiểm tra, xem tiến bộ | Hướng phát triển | | |
| — | Ảnh, âm thanh trong thẻ; đọc to | Hướng phát triển | | QD-45 không lưu tệp |
| — | Phím tắt khi ôn (Space lật, 1–4 chấm) | Hướng phát triển | | Bạn đã bỏ phím tắt (plan/12 7.8); xem lại khi bàn chung về phím tắt |
| Y-16 | Gia sư AI | Hướng phát triển | | QD-77 |
| Y-60 | Thư mục, nhóm bộ thẻ | **Không nên** | | Không gian đã là chỗ gom (QD-66) |
| Y-18 | Điểm, huy hiệu, bảng xếp hạng | **Không nên** | | Lạc hướng của app (đã bỏ huy hiệu) |
| — | Điểm Kiểm tra tính vào lịch ôn SM-2 | **Không nên** | | Trộn hai việc, làm lịch ôn sai |
| — | Nhập tệp `.apkg`, `.csv` | **Không nên** | | QD-45; «Dán nhiều thẻ» đã nhận dữ liệu chép từ Excel, Quizlet |

**Thứ tự đề xuất:** HC-1 → HC-2 → HC-3 → HC-4 (nếu kịp).

### 4.6 Tổng quan, Trang chủ, tầng ngoài (phân tích lại 24/11 tối; giao ở plan/16)

> K21: phần này để test sau cùng. Đợt bàn giao sửa các lỗi đọc mã thấy được và viết sẵn kịch bản test tay (TQ-6) để bạn test.
> Nguồn đã rà: `SpaceOverview`, `TodayScreen`, `WeekSummary`, `spaces/page.tsx`, `Sidebar`, `SpaceTopBar`, `SpaceSharePanel`, `SpaceFeaturesPanel`, `DataExportCard`, `ReportsScreen`; plan/12 Phần 7, Phần 8; plan/14.

**Đang có**
- **Trang chủ** (tầng ngoài): Hôm nay (gợi ý việc, dời việc quá hạn một chạm, cảnh báo quá tải), Lịch 3 ngày, Không gian gần đây, Mới sửa gần đây, Tuần này, Học tập theo Không gian.
- **Tầng ngoài:** Không gian (tìm, lọc Đã ghim · Công khai, ghim), Tất cả việc, Lịch mọi Không gian, Báo cáo tuần (lọc `?only=`, AI tóm tắt), Đã ghim, Lưu trữ, Thùng rác. Ở ngoài chỉ tạo Không gian.
- **Tổng quan một Không gian:** đầu trang (biểu tượng, tên, mục tiêu, thanh tiến độ khi bật, hạn, nhãn Công khai); khối Việc tiếp theo, Mốc (khi bật), Lịch sắp tới, Ghi chú, Tập trung (khi bật), Học tập (khi có thẻ đến hạn), Tuần này; mỗi khối có ＋ và «Xem tất cả».
- **Cài đặt Không gian:** Chung, Tính năng (Mốc, Thanh tiến độ, Tập trung, Học tập), Chia sẻ (Riêng tư / Công khai bằng liên kết), Lưu trữ & xoá.
- Đã có từ trước: Y-34 (Báo cáo tuần), ADD-01 (Đã ghim, Không gian gần đây), ADD-02 (Cài đặt Không gian, Quản trị trên thanh).

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Trang chủ, khối Lịch 3 ngày: việc chỉ có ngày hiện «23:59», sự kiện cả ngày hiện «00:00» | ✅ sửa (TQ-1, `cef67a8`) |
| V2 | Tổng quan, khối Mốc: lấy 4 mốc bất kỳ, kể cả mốc đã xong; không ghi x/y việc, «còn N ngày» như tab Mốc (QD-82) | ✅ (25/11) |
| V3 | Tổng quan, khối Việc tiếp theo: bấm là mở khung, không tick được như Danh sách (QD-81); việc quá hạn không có nhãn | ✅ (25/11) |
| V4 | Tổng quan, khối Học tập: chỉ hiện khi có thẻ đến hạn; bật Học tập mà chưa có thẻ thì không có lối vào | ✅ (25/11) |
| V5 | Chữ cũ còn sót: «Thêm nhanh … hoặc tài liệu» (thanh trên, thanh trái); «tài liệu» ở Cài đặt → Dữ liệu; «tài liệu», «bài học đúc kết» ở tab Chia sẻ | ✅ sửa (TQ-5, `0a4bd7a`) |
| V6 | Trang Không gian: tìm phải gõ đúng dấu | ✅ sửa (TQ-5, `0a4bd7a`) |
| V7 | Chưa test tay Tổng quan, tầng ngoài, Cài đặt (K21) | TQ-6: viết sẵn kịch bản để bạn test |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| TQ-1 | Lịch 3 ngày ghi «Cả ngày» thay cho giờ giả | ✅ sửa (`cef67a8`) | rất nhỏ | |
| TQ-2 | Khối Mốc: mốc chưa xong, theo ngày đích, x/y việc, «còn N ngày» | ✅ (25/11) | nhỏ | Dùng chung hàm với tab Mốc |
| TQ-3 | Khối Việc tiếp theo: ô tick, nhãn «Quá hạn» | ✅ (25/11) | nhỏ | Như Danh sách |
| TQ-4 | Khối Học tập luôn hiện khi bật | ✅ (25/11) | rất nhỏ | |
| TQ-5 | Sửa chữ cũ; tìm Không gian không dấu | ✅ sửa (`0a4bd7a`) | rất nhỏ | |
| TQ-6 | Kịch bản test tay Tổng quan, tầng ngoài, Cài đặt (plan/13, bảng CV) | **Nên làm** | nhỏ | Chỉ tài liệu |
| BD-3 | Khối Bản đồ ở Tổng quan | Làm nếu kịp | nhỏ | 4.4 |
| Y-14 | Nghi thức đầu ngày (3 mục tiêu), cuối ngày (tổng kết) | Hướng phát triển | | |
| — | Tự ghim, sắp xếp, ẩn công cụ trên thanh; nhớ trang mở gần nhất của từng Không gian; tạo Không gian bằng AI; Đã ghim đồng bộ giữa các máy | Hướng phát triển | | |
| U9, — | Danh sách làm quen 4 bước; ảnh bìa Không gian; dải biểu tượng Không gian; đường dẫn `/s/<id>/` | **Không nên** (đã Bỏ) | | |
| — | Thêm mục ngay ở tầng ngoài | **Không nên** | | Luật hai tầng: ngoài chỉ tạo Không gian |
| — | Kéo thả sắp xếp khối ở Tổng quan, Trang chủ | **Không nên** | | Thêm cài đặt, ít giá trị cho đồ án |

**Thứ tự đề xuất:** TQ-1, TQ-5 (sửa nhỏ) → TQ-2 → TQ-3 → TQ-4 → TQ-6 (sau khi các mục khác xong, để kịch bản khớp giao diện).

### 4.7 Cài đặt, tài khoản, bảo mật (phân tích lại 24/11 tối; giao ở plan/16)

> Nguồn đã rà: `settings/page.tsx`, `ProfileSections`, `NotificationSettingsCard`, `auth.service`, `jwt.strategy`, `account.service`, `admin`, `next.config.js`; QD-32, QD-33, QD-37; plan/11 C3, C5, C8 (A6).

**Đang có**
- Tài khoản (họ tên, ảnh đại diện bằng đường dẫn, email chỉ xem); Thông báo (các loại, giờ yên lặng, đẩy, email); Dữ liệu (xuất JSON, nhập .md, Obsidian); Bảo mật (đổi mật khẩu).
- Đăng ký, đăng nhập, quên mật khẩu qua email, khoá tạm khi sai nhiều lần; phiên 7 ngày; giới hạn số lần gọi API; Thùng rác tự dọn sau 30 ngày.
- Quản trị: khoá, mở khoá, thống kê, thông báo hệ thống, nhật ký.

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Đổi mật khẩu mà máy khác vẫn đăng nhập (token cũ còn hạn 7 ngày); không có «Đăng xuất khỏi mọi thiết bị» | ✅ (QD-32, 25/11) |
| V2 | Mật khẩu chỉ cần 8 ký tự: «12345678», «password» vẫn được | ✅ (QD-89, 25/11) |
| V3 | Chưa xoá được tài khoản | ✅ (QD-33, 25/11) |
| V4 | Frontend chưa có header bảo mật (chống nhúng trang vào khung, đoán kiểu tệp) | ✅ (QD-37, 25/11) |
| V5 | Công tắc «Gửi nhắc tổng kết tuần qua email» có trên giao diện nhưng máy chủ không gửi gì | ✅ (QD-90, 25/11) |
| V6 | Chưa có test nào cho đổi mật khẩu | ✅ (QD-32, 25/11) |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| CD-1 | Đổi mật khẩu thì máy khác bị đăng xuất; «Đăng xuất khỏi mọi thiết bị»; đặt lại mật khẩu thì mọi máy bị đăng xuất; thư báo vừa đổi mật khẩu | ✅ (QD-32, 25/11) | vừa | QD-32; plan/11 C3 (đã cũ một phần) |
| CD-2 | Luật mật khẩu: có chữ và số, chặn mật khẩu quá phổ biến, không chứa email; thanh độ mạnh | ✅ (QD-89, 25/11) | nhỏ | plan/11 C3 (A11) |
| CD-3 | Xoá tài khoản: nhập lại mật khẩu; quản trị viên không tự xoá | ✅ (QD-33, 25/11) | nhỏ–vừa | QD-33; plan/11 C5 (bỏ phần tệp, thành viên) |
| CD-4 | Header bảo mật | ✅ (QD-37, 25/11) | rất nhỏ | QD-37 |
| CD-5 | Quản trị viên xoá tài khoản người dùng | Làm nếu kịp | nhỏ | QD-33 |
| C4 | Xác thực email | Hướng phát triển | | Cần máy gửi thư thật |
| C6 | Lý do khoá, gửi link đặt lại từ trang Quản trị, tình trạng hệ thống | Hướng phát triển | | |
| TODO-01, Q4 | 2FA, đăng nhập Google, cookie HttpOnly kèm refresh token, danh sách thiết bị, nhật ký bảo mật | Hướng phát triển | | |
| D2 | Tải lại dữ liệu khi quay lại tab | Hướng phát triển | | Đang tắt có chủ ý để không đè chữ đang gõ |
| U1 | Hộp «Thuật ngữ» | **Không nên** (đã Bỏ) | | |
| — | Tải ảnh đại diện lên máy chủ | **Không nên** | | QD-45 |
| — | Đổi email ngay trong Cài đặt | **Không nên** (lúc này) | | Phải xác thực email mới; làm cùng C4 |
| C9 · P3 | Đưa lên mạng có HTTPS | Chờ bạn (mục 8) | | |

**Thứ tự đề xuất:** CD-4 → CD-1 → CD-2 → CD-3 → CD-5 (nếu kịp).

### 4.8 Thông báo (rà lại 24/11 tối)

**Đang có**
- Chuông trong app; thông báo đẩy (PWA); bản tin buổi sáng (trong app, email nếu bật).
- Các loại: sắp đến hạn, quá hạn, sự kiện sắp bắt đầu, thẻ cần ôn, bản tin, thông báo hệ thống.

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Công tắc «Gửi nhắc tổng kết tuần qua email» (`emailWeekly`) không làm gì: máy chủ chưa từng gửi thư tuần | ✅ (QD-90, 25/11) |
| V2 | Kiểu thông báo cũ `UNBLOCKED`, cột `enable_unblocked`, `enable_reflect` còn trong CSDL | ✅ sửa (KT-1, `5b63e8b`) |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| TN-1 | «Tổng kết tuần» gửi thật vào sáng thứ Hai (tuần trước: việc xong, đúng hạn, lượt ôn, phút tập trung), kèm thông báo trong app | ✅ (QD-90, 25/11) | nhỏ | Không muốn thì chỉ ẩn công tắc |
| TB-01, TB-02, TB-03, TB-06 | Nhắc hạn, quá hạn, bản tin, đến lúc ôn | Đã có | | |
| TB-K1, TB-K2, TB-K3 | Trong app, đẩy, email | Đã có | | |
| TB-04 | Được mở khoá | Bỏ | | Không còn phụ thuộc; dọn ở KT-1 |
| TB-05 | Quá tải tuần | Bỏ | | Đã có ở Trang chủ; thêm thông báo dễ thành phiền |
| TB-07 | Báo cáo cuối tuần | → TN-1 | | Trang Báo cáo tuần đã có |
| TB-08 | Thùng rác sắp tự dọn | Bỏ | | Thùng rác đã ghi «còn N ngày» |
| TB-09 | Quản trị gửi thông báo hệ thống theo nhóm | Hướng phát triển | | Cùng C6 |
| TB-10 | Thông báo nhóm | Bỏ | | QD-41 |
| TB-K4 | Google Calendar | Bỏ | | QD-62 |
| TB-K5, Y-40 | Telegram, Zalo, Messenger | Telegram: Hướng phát triển. Zalo, Messenger: **Không nên** | | Zalo: tài khoản OA và mẫu tin phải được duyệt. Messenger: chỉ nhắn trong 24 giờ sau khi người dùng nhắn |
| — | «Sắp mất chuỗi ngày ôn» | Hướng phát triển | | |

### 4.9 AI (giữ nguyên, cập nhật trạng thái 24/11 tối)

> Mọi việc về AI để QD-77 (bàn riêng). Đợt bàn giao không đụng tới AI.

Đang có: bật tắt, giới hạn lượt mỗi ngày, báo trước khi gửi; tóm tắt tuần; ✨ gợi ý các bước (QD-70); máy chủ đã có gợi ý thẻ (`POST /ai/cards`).

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| AI-01 | Gõ câu thường thành việc | Đã có | Không cần AI |
| AI-02 | Thẻ ôn từ ghi chú | ✅ phần không AI (QD-83); ✨ gợi ý thẻ để QD-77 | |
| AI-03 | Gợi ý liên kết | ✅ «Có nhắc tới» không AI (QD-83); bản AI: Hướng phát triển | |
| AI-04 | Tóm tắt tuần | Đã có | |
| AI-05, Y-16 | Hỏi đáp trên dữ liệu của mình, gia sư | Hướng phát triển | |
| Y-33 | Chia việc thành các bước | ✅ (QD-70), làm lại ở QD-77 | |
| Y-36 | Chatbot toàn trang | **Không nên** | Giữ nguyên tắc: AI là nút trong từng khu, người dùng duyệt (QD-13) |
| Y-21 (phần AI) | Tự điền khoá AI của mình | **Không nên** | Giới hạn lượt chung đã đủ cho đồ án |

### 4.10 Dùng chung: tìm kiếm, chia sẻ, ra ngoài trang web (rà lại 24/11 tối)

**Vấn đề đang thấy**

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| V1 | Muốn tìm phải vào từng khu (Danh sách việc, Ghi chú, Bản đồ); không tìm chung được. plan/12 7.9 bỏ ô tìm cũ vì phím tắt một chữ cái bắt nhầm khi gõ, không phải vì không cần tìm | DC-1 (nếu kịp) |
| V2 | App cài trên điện thoại (PWA) chưa nhận «Chia sẻ» từ YouTube, trình duyệt | DC-2 (nếu kịp) |

**Đề xuất**

| Mã | Ý tưởng | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| DC-1 | Tìm trong Không gian: nút «Tìm» trên thanh trên, Ctrl+K; kết quả gom theo Việc · Ghi chú · Sự kiện · Bộ thẻ · Thẻ; tìm không dấu (TT-03, Y-03, C7) | Làm nếu kịp | vừa | Lọc trong bộ nhớ như `/library` (QD-83) thay cho `unaccent` (QD-34 đổi khi làm) |
| DC-2 | Nhận «Chia sẻ» từ điện thoại (Y-41) | Làm nếu kịp, để cuối | nhỏ | Khó thử trên máy tính |
| NH-01 → NH-05 | Mời, giao việc, bình luận, lịch sử, cập nhật tức thì | Bỏ | | QD-41. Cùng sửa thời gian thực: Hướng phát triển |
| Y-45 | Chia sẻ theo mục đích (trang tiến độ cho thầy, một ghi chú, sao chép Không gian mẫu, lịch chỉ xem) | Hướng phát triển | | plan/12 «Thiết kế lại chia sẻ» |
| Y-20 | Phòng học chung | Bỏ | | Cần thời gian thực |
| Y-42 | Tiện ích Chrome | Hướng phát triển | | |
| Y-43, Y-44 | App điện thoại, app máy tính | Bỏ | | PWA đã cài được như app |
| Y-21, D5 | Dùng khi mất mạng | Hướng phát triển | | |
| Y-37 | Chụp khung hình video | Bỏ | | Trình duyệt chặn |
| KC-04, Y-07 | Thuộc tính tuỳ biến | Hướng phát triển | | QD-01 |
| Y-18 | Game hoá | Bỏ | | |
| Y-22 | Chọn một hướng định vị | Dùng cho báo cáo | | «Ghi chú là trung tâm, nối học và làm» |
| — | Phím tắt một chữ cái để mở tìm | **Không nên** | | Bắt nhầm khi gõ (plan/12 7.8); chỉ Ctrl+K |

### 4.11 Kỹ thuật, kiểm thử, dọn dẹp (rà lại 24/11 tối; giao ở plan/16)

| Mã | Việc | Đề xuất | Cỡ | Ghi chú |
|---|---|---|---|---|
| KT-1 | Dọn phần còn sót trong CSDL (danh sách ngay dưới bảng) | ✅ (QD-84, 25/11) | vừa | plan/16 |
| KT-2 | GitHub Actions chạy test | Làm nếu kịp | nhỏ | Như C9 · T6 |
| KT-3 | Đo hiệu năng (chạy khi cần, in bảng thời gian) | Làm nếu kịp (cho báo cáo) | nhỏ | |
| KT-4 | Màu tô khối mã (QD-83, G-5) dễ đọc ở nền tối | ✅ sửa (`90df730`) | rất nhỏ | Biến màu tương phản ≥ 4.5:1 cả hai nền |
| TD-1 → TD-6 | Test đỏ đã biết và test chưa chạy lần nào (danh sách dưới) | ✅ sửa (`14c1591`, `c13a3ca`, `21020e3`, `f40dc14`, `f393a3c`, `bf07db2`) | | |
| — | Tách bộ quét nền (cron) khỏi API; lưu tệp lên dịch vụ lưu trữ | Hướng phát triển | | docs/12 đã ghi |
| — | Thêm Jest, Vitest cho frontend | **Không nên** (lúc này) | | Đổi cấu hình sát đóng băng; Playwright đã thử giao diện |
| — | `git gc`, xoá `.git/stale-*` | Bạn làm trên máy | | |

**KT-1 gồm:** `REFERENCE` trong loại mục; `LEARNING` trong phân loại việc; các loại liên kết cũ `DEPENDS_ON`, `REFERENCES`, `SPAWNED_FROM`, `LEARNED_FROM`, `LEARN_FOR` (chỉ còn `RELATES_TO`, `PARENT_OF`); bảng `reflections` cùng các kiểu `ReflectPref`, `ReflectionKind`, `ReflectionSource` và cột `objects.reflect_pref` (còn từ vòng Tri–Hành); cột `notification_settings.enable_unblocked`, `enable_reflect`; ràng buộc `objects_reference_has_url`; thông báo loại `UNBLOCKED`; các khoá cài đặt cũ `enableKanban`, `enableCalendar`, `enableNotes`; ở giao diện, mã «REFERENCE» của hộp thêm «Liên kết» đổi thành «LINK».

**Test đỏ và test chưa chạy:**
- **TD-1:** e2e `study` (bộ thẻ trong Thùng rác 404 thay vì 400): đã sửa ở HC-1 (`14c1591`).
- **TD-2:** e2e `reports`: hai ca đặt «tuần trước» bằng «bây giờ − 8 ngày», «− 9 ngày», nên đỏ khi chạy thứ Hai, thứ Ba: đã sửa ở TD-2 (`21020e3`).
- **TD-3:** Playwright P12c, câu chuyện 3 (ô giờ «15:0015:0»): đã sửa ở TG-5 (`c13a3ca`).
- **TD-4:** Playwright P26 phụ thuộc giờ chạy: đã sửa ở TD-4 (`f40dc14`).
- **TD-5:** Playwright P23, P39, P46, câu chuyện 2 (chữ trong thông báo), câu chuyện 4 (ảnh đại diện đổi chỗ) — kèm P3, P13, P35, P41, P42, P55, P59, P63, P65 từ lần chạy xuất phát: đã xem nguyên nhân và sửa ở TD-5 (`bf07db2`, FocusProvider, trang ghi chú chờ đồng bộ `?space=`, TaskAdd hoãn thu gọn khi blur, Bản đồ `?from=` căn theo khung có bảng chọn, cùng vài selector test lệch sau QD-42/QD-81).
- **TD-6:** test mới của QD-83 chưa chạy lần nào: e2e E-LB-01c; Playwright P66 → P73: đã chạy và xanh hết ở TD-6 (`f393a3c`).


## 5. Hướng phát triển (gom sẵn cho Chương 5)

- **Học tập:**
  - Ngày thi và lịch ôn dồn trước ngày thi (Y-56)
  - FSRS (Y-57)
  - Thống kê theo bộ, dự báo số thẻ (Y-58)
  - Chế độ «Học» cho thẻ mới (Y-59)
  - Giới hạn thẻ mới theo bộ (Y-62)
  - Thêm nhanh thẻ (Y-61)
  - Lưu kết quả Kiểm tra
  - Gia sư AI, hỏi đáp trên ghi chú của mình (Y-16, AI-05)
- **Công việc:**
  - Phụ thuộc giữa việc (đã thử, QD-48)
  - Thuộc tính tuỳ biến (KC-04)
- **Ghi chú:**
  - Bảng, công thức, sơ đồ tư duy, bảng trắng (Y-01, Y-11, Y-38)
  - Mẫu ghi chú
  - Nhập PDF, Word (Y-47)
  - Đọc sạch bài viết, bôi, trích (Y-30)
  - Tóm tắt video, giải thích tại giây đang xem (Y-26, Y-29)
  - Tạo việc từ ghi chú bằng AI (Y-28)
  - Gợi ý liên kết theo nghĩa (Y-32)
  - Xuất ghi chú ra Markdown
  - Tách lại Thư viện khi có trình đọc tài liệu
- **Thời gian:**
  - Thói quen và biểu đồ nhiệt (Y-06)
  - Chế độ đơn nhiệm, âm thanh nền (Y-15)
  - Kéo việc từ danh sách vào lịch (Y-08)
  - AI xếp lại lịch (Y-17)
  - Chấm công
  - Đồng bộ hai chiều với Google Calendar
- **Trang chủ, Không gian:**
  - Nghi thức đầu, cuối ngày (Y-14)
  - Tự sắp xếp công cụ trên thanh
  - Nhớ trang mở gần nhất
  - Bản đồ mọi Không gian
  - Tạo Không gian bằng AI
- **Thông báo:**
  - Telegram (Y-40)
  - Email cuối tuần (TB-07)
  - «Sắp mất chuỗi»
  - Thông báo hệ thống từ quản trị (TB-09)
- **Chia sẻ, cộng tác:**
  - Chia sẻ theo mục đích (Y-45)
  - Cùng sửa thời gian thực, phát hiện xung đột khi hai người cùng sửa (NH, D1)
- **Tài khoản, bảo mật:**
  - Xác thực email (C4)
  - 2FA, đăng nhập Google, cookie HttpOnly kèm refresh token, danh sách thiết bị, nhật ký bảo mật (TODO-01, Q4)
  - Công cụ quản trị (C6)
  - Tải lại khi quay lại tab mà không đè chữ đang gõ (D2)
- **Nền tảng:**
  - Dùng ngoại tuyến (Y-21, D5)
  - Tiện ích Chrome (Y-42)
  - Tách cron khỏi API
  - Lưu tệp lên dịch vụ lưu trữ nếu cho tải tệp lại

## 6. Bỏ (và lý do)

- **Trái quyết định đã chốt:**
  - NH-01 → NH-05, TB-10 (QD-41 bỏ mời)
  - KH-01, KH-07, TB-04, Y-49 (QD-48 bỏ phụ thuộc)
  - TB-K4, nhập lịch Google (QD-62)
  - Y-31, Y-39, đọc và bôi trên PDF (QD-45, K4: không tải tệp, không đọc chữ từ ảnh)
  - TT-02, Y-51 (QD-53, QD-50: bỏ gõ tắt; thay bằng «Có nhắc tới»)
- **Không làm được hoặc quá nặng trên web:**
  - Y-35 tải video, chuyển giọng nói thành chữ (điều khoản YouTube, chi phí)
  - Y-37 chụp khung hình (trình duyệt chặn)
  - Y-40 Zalo (OA, mẫu tin phải được duyệt), Messenger (chỉ nhắn trong 24 giờ)
  - Y-43 app điện thoại, Y-44 app máy tính (PWA đã cài được)
  - Tách link tài nguyên trong mô tả video (cần khoá YouTube Data API)
- **Ít giá trị mà làm rối:**
  - Y-12 nhúng khối, trang tổng hợp
  - Y-18 game hoá
  - Y-19 mức năng lượng
  - Y-20 phòng học chung
  - Y-36 chatbot toàn trang
  - Y-48 bảng kiểu sheet (trùng Không gian)
  - Y-60 nhóm bộ thẻ (khi cần mới xem lại)
  - TB-05 thông báo quá tải
  - TB-08 thông báo Thùng rác
  - U1 hộp Thuật ngữ
  - U9 làm quen 4 bước
  - P2 seed Không gian chung
  - Cách xem Năm
  - Giữ lâu để thêm trên điện thoại
  - Đường dẫn `/s/<id>/`
  - Ảnh bìa Không gian
  - Dải biểu tượng Không gian
  - Tự điền khoá AI

## 7. Đã có (gạch khỏi kho)

- **Kế hoạch:** KH-02 (Các bước), KH-03, KH-04, KH-05, KH-06
- **Học tập:** HT-01, HT-03, HT-04 (bản cơ bản), HT-05, HT-06
- **Tri thức:** TT-01, TT-04, TT-05
- **AI:** AI-01, AI-04
- **Thông báo:** TB-01, TB-02, TB-03, TB-06, TB-K1, TB-K2, TB-K3
- **Khác:** KC-01, KC-02 (nhập .md, xuất dữ liệu), KC-03, KC-05, KC-06
- **Kho Y:** Y-05 (phiên gắn việc), Y-08 (phần lớn), Y-34, Y-50, Y-52
- **Việc cũ:**
  - plan/11: U3, F3
  - plan/09: ADD-01, ADD-02
  - plan/12: CT-01 (thành bộ thẻ, QD-66), CT-02 («Gợi ý xếp lịch» chỉ trong Không gian, QD-64)

## 8. Cần bạn chốt

1. **Ngày đóng băng tính năng và ngày nộp quyển thật** là khi nào? spec/08 đang giả định 30/11 và khoảng 12/12. Câu trả lời quyết định vạch cắt ở mục 3.
2. **Đợt tính năng cuối** (mục 3): đồng ý 6 mục và thứ tự này không? Có mục nào ở «Làm nếu kịp» bạn muốn đưa lên? Ví dụ: Tìm trong Không gian, Xoá tài khoản cho chương bảo mật.
3. **Nhóm Bỏ** (mục 6): có mục nào bạn muốn giữ lại thành hướng phát triển không?
4. **Đưa app lên mạng có HTTPS** (C9 · P3) cho buổi bảo vệ, hay demo trên máy là đủ?
5. ~~**Khu Ghi chú** (4.2): chọn mục nào làm~~ Đã chọn làm hết (24/11 15:24, QD-83). Còn: xem «Chỗ QD-83 làm khác đặc tả» ở đầu 4.2 khi test.
6. **Đợt bàn giao** (plan/16, 24/11 tối): trước khi gửi, ghi «Bỏ» ở cột «Chọn» (plan/16 mục 6) cho mục không muốn làm. Ba chỗ cần ý bạn nhất:
   - TN-1: gửi thật thư tổng kết tuần, hay chỉ ẩn công tắc;
   - DC-1: có làm ô tìm chung (Ctrl+K) không; nếu làm thì đổi QD-34 sang lọc trong bộ nhớ như `/library`;
   - KT-1: bỏ luôn các loại liên kết cũ (`REFERENCES`, `SPAWNED_FROM`…), không chỉ danh sách cũ ở mục 4.11.
