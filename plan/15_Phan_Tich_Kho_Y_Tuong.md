# 15 — Phân tích lại kho ý tưởng và mọi phần «làm sau» (23/11)

> Bạn giao (23/11 23:26, plan/13 K21): phân tích toàn bộ phần đã ghi để làm sau. Gồm: cái gì làm được và nên làm, cái gì không nên làm; chi tiết từng khu; thêm tính năng lớn nhỏ, bớt cái thừa. Claude đề xuất, trao đổi với bạn rồi chốt.
> Nguồn đã rà: plan/04 (A–G, Y-01 → Y-63), plan/11 (C3 → C10), plan/12 (Phần 8 «Để sau», Phần 9, «Thiết kế lại chia sẻ», CT-01, CT-02, «Để sau hẳn»), plan/09 (ADD, TODO), plan/13 (K1 → K21), mục «Còn lại» trong tóm tắt từng khu, docs/12 (hạn chế, hướng phát triển), spec/06 (bậc C), spec/08 (lịch).
> **Trạng thái: đề xuất, chờ bạn chốt.** Chốt xong thì plan/04 ghi kết quả vào từng mục, nhóm «Hướng phát triển» chuyển vào Chương 5.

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

### 4.3 Thời gian

Đang có:
- Lịch Ngày · Tuần · Tháng · Lịch biểu: kéo thả, bấm ô trống để thêm, lọc.
- «Gợi ý xếp lịch».
- Tập trung: Pomodoro, lịch sử phiên, đồng hồ trên thanh trên.

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| KH-05 | Thời khoá biểu (sự kiện lặp) | **Làm #2** | Dưới đây |
| Y-05 | Pomodoro gắn việc | Đã có | Phiên gắn một mục; tổng phút của từng việc: Làm nếu kịp (4.1) |
| Y-06 | Thói quen, biểu đồ nhiệt | Hướng phát triển | Khu mới theo luật câu 1 (có chuỗi ngày, đánh dấu hằng ngày) |
| Y-08 | Kéo việc vào khung giờ | Đã có phần lớn | Kéo việc vào lưới giờ, khối giờ (QD-64). Kéo việc từ một danh sách bên cạnh vào lịch: Hướng phát triển |
| Y-15 | Chế độ đơn nhiệm, âm thanh nền | Hướng phát triển | |
| Y-17 | AI tự xếp lại lịch khi có việc chen ngang | Hướng phát triển | |
| — | Cách xem Năm | Bỏ | Tháng và Lịch biểu đã đủ |
| — | Giữ lâu để thêm trên điện thoại | Bỏ | Đã có «＋ Sự kiện» |
| TB-K4, KC-02 | Google Calendar (một chiều, nhập lịch) | Bỏ | QD-62. Đồng bộ hai chiều: Hướng phát triển |
| — | Chấm công, thống kê thời gian (plan/12 9.A) | Hướng phát triển | |

**Làm #2 — Lịch hiện đủ các lần lặp (vừa, KH-05).**
- Sự kiện lặp (hằng ngày, tuần, tháng; có hay không có ngày kết thúc) hiện đủ trong khoảng đang xem ở cả bốn cách xem.
- Lần kế tiếp là lần thật, như cũ. Các lần sau là «lần dự kiến»:
  - cùng màu, có dấu ↻;
  - bấm thì mở khung chi tiết của chuỗi (sửa ở đó là sửa cả chuỗi);
  - không kéo thả được.
- Việc lặp giữ như cũ (chỉ lần kế tiếp), để Danh sách, Trang chủ không đầy việc trùng tên.
- Máy chủ:
  - `GET /views/calendar` sinh lần dự kiến bằng `nextOccurrence` (hàm thuần sẵn có), tối đa 200 lần mỗi lượt.
  - Mỗi lần dự kiến ghi `virtual: true` và mã chuỗi.
  - Bản đồ, nhắc lịch, Báo cáo tuần không đổi.
- Test:
  - Unit cho hàm sinh: chuỗi tuần có ngày kết thúc, chuỗi tháng bắt đầu ngày 31.
  - e2e lịch.
  - Playwright P48 xem tuần sau.

### 4.4 Bản đồ

Đang có: ghi chú, việc, sự kiện, bộ thẻ; vị trí được lưu; «Đã nối | Tất cả»; ô tìm; khung bên phải với «＋ Nối với…» (QD-58 → QD-66).

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| TT-01 | Backlink | Đã có | Liên kết hai chiều, hai bên đều thấy |
| TT-04 | Bản đồ tri thức | Đã có | |
| TT-05 | Bản đồ quanh một mục | Đã có | Chọn một mục: nó và mục nối với nó rõ, còn lại mờ |
| — | Bản đồ mọi Không gian (tầng ngoài) | Hướng phát triển | Xem lại khi test tầng ngoài (K21) |
| — | Chụm hai ngón để phóng | Làm nếu kịp (nhỏ) | Đã có nút − / ＋ |
| — | Nhiều đường nối hơn mà không phải nối tay từng cái | Làm #5 (4.2) | |

### 4.5 Học tập

Đang có (QD-66):
- Bộ thẻ: tab «Ôn hôm nay» · «Bộ thẻ».
- Trong một bộ: thêm bằng Enter, dán nhiều dòng, đảo mặt.
- Ôn theo SM-2, tối đa 20 thẻ mới mỗi ngày.
- Bộ thẻ trên Bản đồ và trang ghi chú.

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| HT-01 | Ôn ngắt quãng SM-2 | Đã có | Đổi sang FSRS: Hướng phát triển (Y-57) |
| HT-02, Y-10 | Thẻ từ ghi chú | Bộ thẻ (QD-66) + **Làm #1** | |
| HT-03 | Pomodoro | Đã có | Ở khu Thời gian |
| HT-04 | Thống kê | Đã có bản cơ bản | Chi tiết: Hướng phát triển (Y-58) |
| HT-05 | Tiến độ khoá học | Đã có | Mốc kèm thanh tiến độ |
| HT-06 | Ôn theo ngữ cảnh | Đã có | Việc sắp đến hạn kéo thẻ của ghi chú nối với nó lên trước |
| Y-16 | AI gia sư, phản biện | Hướng phát triển | |
| Y-54 | «Tạo thẻ» trong ghi chú, AI gợi ý | **Làm #1** | Dưới đây |
| Y-55 | Kiểm tra | **Làm #4** | Dưới đây |
| Y-56 | Ngày thi, lộ trình ôn | Hướng phát triển | Có thể lấy ngày từ sự kiện «thi» nối với ghi chú của bộ |
| Y-57 | FSRS | Hướng phát triển | |
| Y-58 | Thống kê theo bộ, dự báo | Hướng phát triển | |
| Y-59 | Chế độ «Học» cho thẻ mới | Hướng phát triển | |
| Y-60 | Ô «Nhóm» cho bộ thẻ | Bỏ | Khi nào một Không gian có quá nhiều bộ thì xem lại |
| Y-61 | Thêm nhanh thẻ từ thanh trên | Hướng phát triển | |
| Y-62 | Giới hạn thẻ mới riêng từng bộ | Hướng phát triển | |
| Y-63 | Chuyển, sao bộ thẻ | Làm nếu kịp (nhỏ) | Máy chủ đã sao được bộ kèm thẻ; chỉ thiếu ⋯ trên trang bộ |

**Làm #1 — «Tạo thẻ» trong trang ghi chú, ✨ gợi ý thẻ (vừa, Y-54).**
- **Nút.** Trên trang ghi chú (khi Không gian bật Học tập), thanh công cụ có nút «Tạo thẻ». Bôi đen một câu rồi bấm thì câu đó vào mặt trước.
- **Hộp «Tạo thẻ từ «tên ghi chú»».**
  - Hai ô Mặt trước, Mặt sau. Phím như trang bộ: Enter ở mặt trước sang mặt sau, Enter ở mặt sau là thêm rồi gõ tiếp.
  - Ô chọn bộ: bộ đã nối với ghi chú lên đầu, rồi các bộ khác trong Không gian, cuối cùng «＋ Bộ mới «tên ghi chú»».
  - Thẻ ghi ghi chú nguồn. Bộ chưa nối thì tự nối với ghi chú.
  - Thêm xong báo «Đã thêm thẻ vào «Bộ» · Mở bộ».
- **«✨ Gợi ý thẻ»** (khi AI đang bật):
  - Lần đầu báo nội dung nào được gửi đi.
  - AI trả 5–10 cặp hỏi đáp từ nội dung ghi chú.
  - Bạn tick chọn, sửa nhanh từng cặp, rồi «Thêm N thẻ» (có Hoàn tác).
  - Ghi chú có video (Làm #3) thì gợi ý theo ghi chú bạn viết lúc xem.
- **Máy chủ.** Đã có `POST /study/decks/:id/cards` (nhận `noteId`) và `POST /ai/cards`. Thêm `POST /study/decks`: tạo bộ và nối với ghi chú trong một giao dịch, để không sót nửa chừng.
- **Test.** e2e study (tạo bộ kèm ghi chú); Playwright P51.

**Làm #4 — Tab «Kiểm tra» (vừa, Y-55).**
- **Vị trí.** Học tập có thêm tab thứ ba «Kiểm tra».
- **Tuỳ chọn bài:**
  - Chọn một bộ hoặc mọi bộ của Không gian.
  - Số câu: 10 · 20 · tất cả.
  - Kiểu câu: trắc nghiệm 4 lựa chọn, đúng sai, gõ đáp án; trộn được.
  - Hỏi bằng mặt trước hay mặt sau.
- **Trắc nghiệm.** Đáp án nhiễu lấy từ mặt sau của thẻ khác trong bộ. Bộ dưới 4 thẻ thì chỉ có đúng sai và gõ đáp án.
- **Gõ đáp án.** Không phân biệt hoa thường, bỏ dấu cách thừa. Chỉ sai dấu tiếng Việt thì báo «gần đúng» và để bạn tự chấm.
- **Cuối bài.** Điểm, các câu sai kèm đáp án đúng, nút «Làm lại câu sai» và «Ôn các thẻ này» (sang Ôn hôm nay của bộ).
- **Không đổi lịch ôn.** Kiểm tra để tự đánh giá, không chấm SM-2. Bản đầu không lưu kết quả (lưu điểm gần nhất: Hướng phát triển).
- **Cách làm, test.** Chỉ sửa giao diện, dùng `GET /study/decks/:id` sẵn có. Phần tạo câu hỏi tách thành hàm riêng để kiểm trong jsdom. Playwright P53.

### 4.6 Tổng quan, Trang chủ, tầng ngoài (để sau theo K21)

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| Y-14 | Nghi thức đầu ngày (3 mục tiêu), cuối ngày (tổng kết) | Hướng phát triển | Xem lại khi test tầng ngoài |
| Y-34 | Tổng kết tuần bằng AI | Đã có | Báo cáo tuần |
| ADD-01 | Đã ghim, Vừa dùng | Đã có | Đã ghim ở thanh trái, Không gian gần đây ở Trang chủ |
| ADD-02 | Quản trị, Cài đặt Không gian ra thanh trái | Đã có, theo cách khác | Cài đặt Không gian ở cuối thanh biểu tượng; Quản trị ở menu tài khoản đầu thanh trái (plan/12 7.10) |
| U9 | Danh sách làm quen 4 bước | Bỏ | Đã bỏ thẻ Làm quen |
| — | Đường dẫn `/s/<id>/` | Bỏ | Không cần |
| — | Tự ghim, sắp xếp, ẩn công cụ trên thanh | Hướng phát triển | |
| — | Ảnh bìa Không gian | Bỏ | Ít giá trị |
| — | Dải biểu tượng các Không gian (kiểu Slack) | Bỏ | Đã có ô đổi Không gian ▾ và Đã ghim |
| — | Nhớ trang mở gần nhất của từng Không gian | Hướng phát triển | |
| — | Tạo Không gian bằng AI (plan/12 «Để sau hẳn») | Hướng phát triển | Đã có Không gian mẫu |

### 4.7 Cài đặt, tài khoản, bảo mật

Đang có:
- Đăng ký, đăng nhập, quên mật khẩu, đổi mật khẩu.
- Xuất dữ liệu.
- Giới hạn số lần gọi API.
- Thùng rác tự dọn sau 30 ngày.
- Quản trị: khoá, mở khoá, thống kê.

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| C3 (A2, A9, A11) | Đổi mật khẩu thì đăng xuất máy khác; «Đăng xuất khỏi mọi thiết bị»; thư báo; thanh độ mạnh, chặn mật khẩu quá phổ biến | Làm nếu kịp (nhỏ đến vừa) | QD-32; docs/12 đang ghi là hạn chế |
| C4 (A1, T8) | Xác thực email | Hướng phát triển | Cần máy gửi thư thật khi chạy |
| C5 (A3, Q3) | Xoá tài khoản | Làm nếu kịp (nhỏ đến vừa) | QD-33: gõ lại email để xác nhận, gợi ý xuất dữ liệu trước, xoá hẳn |
| C6 (Q1, Q2, Q5) | Lý do khoá, gửi link đặt lại, tình trạng hệ thống | Hướng phát triển | Cùng TB-09 |
| C7 (F1) | Tìm không dấu | Làm nếu kịp | Đi cùng «Tìm trong Không gian» (4.10) |
| C8 · U1 | Hộp «Thuật ngữ» | Bỏ | Chữ trong app đã là chữ thường ngày |
| C8 · D2 | Tải lại dữ liệu khi quay lại tab | Hướng phát triển | Đang tắt có chủ ý để không đè chữ đang gõ |
| C8 · A6 | Header bảo mật cho frontend | Làm nếu kịp (rất nhỏ) | QD-37 |
| C8 · U3, F3 | Một hộp thêm; Thùng rác tự dọn | Đã có | «Thêm theo khu», QD-36 |
| C9 · P2 | Seed người dùng thứ hai, Không gian chung | Bỏ | Không còn Không gian chung (QD-41) |
| C9 · T6 | GitHub Actions chạy test | Làm nếu kịp (nhỏ) | Có PostgreSQL chạy kèm để chạy e2e |
| C9 · T3 | Đo hiệu năng | Cho báo cáo (mục 2) | |
| C9 · P3 | Đưa lên mạng có HTTPS | Hỏi bạn (mục 8) | Tuỳ bạn có muốn demo bằng địa chỉ thật |
| KC-06 | Quên mật khẩu qua email | Đã có | |
| TODO-01, Q4 | 2FA, đăng nhập Google, cookie HttpOnly kèm refresh token, danh sách thiết bị, nhật ký bảo mật | Hướng phát triển | |

### 4.8 Thông báo

Đang có:
- Chuông trong app; thông báo đẩy (PWA); bản tin email.
- Các loại: sắp đến hạn, quá hạn, sự kiện sắp bắt đầu, thẻ cần ôn, bản tin.

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| TB-01, TB-02, TB-03, TB-06 | Nhắc hạn, quá hạn, bản tin, đến lúc ôn | Đã có | |
| TB-K1, TB-K2, TB-K3 | Trong app, đẩy, email | Đã có | |
| TB-04 | Được mở khoá | Bỏ | Không còn phụ thuộc; dọn mã `UNBLOCKED` (KT-1) |
| TB-05 | Quá tải tuần | Bỏ | Đã có ở Trang chủ; thêm thông báo dễ thành phiền |
| TB-07 | Báo cáo cuối tuần | Hướng phát triển (email cuối tuần) | Trang Báo cáo tuần đã có |
| TB-08 | Thùng rác sắp tự dọn | Bỏ | Thùng rác đã ghi «còn N ngày» |
| TB-09 | Quản trị gửi thông báo hệ thống | Hướng phát triển | Cùng C6 |
| TB-10 | Thông báo nhóm | Bỏ | QD-41 |
| TB-K4 | Google Calendar | Bỏ | QD-62 |
| TB-K5, Y-40 | Telegram, Zalo, Messenger | Telegram: Hướng phát triển. Zalo, Messenger: Bỏ | Zalo: tài khoản OA và mẫu tin phải được duyệt. Messenger: chỉ nhắn trong 24 giờ sau khi người dùng nhắn |
| — | «Sắp mất chuỗi ngày ôn» | Hướng phát triển | |

### 4.9 AI

Đang có: bật tắt, giới hạn lượt mỗi ngày, báo trước khi gửi; tóm tắt tuần; máy chủ đã có gợi ý thẻ (`POST /ai/cards`).

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| AI-01 | Gõ câu thường thành việc | Đã có | Không cần AI |
| AI-02 | Thẻ ôn từ ghi chú | **Làm #1** | |
| AI-03 | Gợi ý liên kết | Làm #5 (không AI); bản AI: Hướng phát triển | |
| AI-04 | Tóm tắt tuần | Đã có | |
| AI-05, Y-16 | Hỏi đáp trên dữ liệu của mình, gia sư | Hướng phát triển | |
| Y-33 | Chia việc thành các bước | Làm nếu kịp (4.1) | |
| Y-36 | Chatbot toàn trang | Bỏ | Giữ nguyên tắc: AI là nút trong từng khu, người dùng duyệt (QD-13) |
| Y-21 (phần AI) | Tự điền khoá AI của mình | Bỏ | Giới hạn lượt chung đã đủ cho đồ án |

### 4.10 Dùng chung: tìm kiếm, chia sẻ, ra ngoài trang web

| Mã | Ý tưởng | Đề xuất | Ghi chú |
|---|---|---|---|
| TT-03, Y-03 | Tìm toàn cục, phím Ctrl+K | Làm nếu kịp (vừa) | Dưới đây |
| NH-01 → NH-05 | Mời, giao việc, bình luận, lịch sử, cập nhật tức thì | Bỏ | QD-41. Cùng sửa thời gian thực: Hướng phát triển |
| Y-45 | Chia sẻ theo mục đích (trang tiến độ cho thầy, một ghi chú, sao chép Không gian mẫu, lịch chỉ xem) | Hướng phát triển | plan/12 «Thiết kế lại chia sẻ» |
| Y-20 | Phòng học chung | Bỏ | Cần thời gian thực, ngoài phạm vi |
| Y-41 | Nhận «Chia sẻ» từ điện thoại (PWA) | Làm nếu kịp (nhỏ) | Dưới đây |
| Y-42 | Tiện ích Chrome | Hướng phát triển | |
| Y-43, Y-44 | App điện thoại, app máy tính | Bỏ | PWA đã cài được như app |
| Y-21, D5 | Dùng khi mất mạng | Hướng phát triển | |
| Y-37 | Chụp khung hình video | Bỏ | Trình duyệt chặn; chỉ làm được bằng tiện ích |
| KC-04, Y-07 | Thuộc tính tuỳ biến | Hướng phát triển | QD-01 đã ghi |
| Y-18 | Game hoá | Bỏ | Lạc hướng của app |
| Y-22 | Chọn một hướng định vị | Dùng cho báo cáo | Đề xuất: «ghi chú là trung tâm, nối học và làm» |

**Làm nếu kịp — Tìm trong Không gian (vừa, TT-03, Y-03, C7).**
- **Mở ô tìm.** Ô tìm trên thanh trên của Không gian; phím Ctrl+K cũng mở. Không bắt phím khi đang gõ chữ. Mâu thuẫn ở plan/04 H4 hết: 7.8 bỏ phím một chữ cái vì bắt nhầm khi gõ, còn Ctrl+K thì không bắt nhầm.
- **Kết quả.** Gom theo loại: việc, ghi chú, sự kiện, bộ thẻ, thẻ. Mũi tên chọn, Enter mở đúng chỗ của từng loại.
- **Máy chủ.** Tìm không dấu bằng `unaccent` của PostgreSQL (QD-34): «chuong» ra «Chương».

**Làm nếu kịp — Nhận «Chia sẻ» từ điện thoại (nhỏ, Y-41).**
- Đã cài app (PWA) trên Android: ở YouTube hay trình duyệt bấm «Chia sẻ» → app → chọn Không gian → thành ghi chú có nguồn.
- Khó thử trên máy tính, nên để cuối.

### 4.11 Kỹ thuật, dọn dẹp trước báo cáo

| Mã | Việc | Đề xuất | Ghi chú |
|---|---|---|---|
| KT-1 | Dọn phần còn sót trong CSDL | Bắt buộc trước khi vẽ ERD (mục 2) | Xem danh sách ngay dưới bảng |
| KT-2 | GitHub Actions | Làm nếu kịp | Như C9 · T6 |
| KT-3 | Đo hiệu năng | Cho báo cáo | |
| — | Tách bộ quét nền (cron) khỏi API; lưu tệp lên dịch vụ lưu trữ | Hướng phát triển | docs/12 đã ghi |
| — | `git gc`, xoá `.git/stale-*` | Bạn làm trên máy | |

KT-1 gồm: `REFERENCE` trong loại mục, `LEARNING` trong phân loại việc, bảng `reflections` cùng các kiểu `ReflectPref`, `ReflectionKind`, `ReflectionSource` (còn từ vòng Tri–Hành), loại thông báo `UNBLOCKED`, các khoá cài đặt cũ `enableKanban`, `enableCalendar`, `enableNotes`.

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
5. **Khu Ghi chú** (4.2, thêm 24/11): chọn mục nào làm trong G-1, #3, #1, #5 và nhóm «Làm nếu kịp»; có mục «Không nên» hay «Hướng phát triển» nào bạn muốn đổi không?
