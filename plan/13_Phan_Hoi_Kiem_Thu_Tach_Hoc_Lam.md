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
| X2 | Công việc: tab Danh sách, Bảng, Mốc (khi bật Mốc) | Bảng chỉ có một nút thêm (đầu trang); dấu ＋ ở cột mở hộp ＋ Thêm, việc vào đúng cột | Đổi 21/11 tối: xem T1–T5 |
| X3 | Thời gian: tab Lịch, Tập trung | «＋ Thêm vào lịch» ở đầu trang; ＋ ở một ngày điền sẵn hạn; gợi ý xếp lịch chỉ có ở trong | Đổi 21/11 tối: xem T8 |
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

### Test theo từng khu (21/11 tối)

Thứ tự: Công việc → Ghi chú → Thời gian → Học tập → Tổng quan → tầng ngoài (Trang chủ, Tất cả việc, Báo cáo tuần) và Cài đặt (Thư viện đã gộp vào Ghi chú, QD-61). Từ 23/11 23:26: Tổng quan, tầng ngoài, Cài đặt để sau khi làm xong, ổn hết các phần còn lại (K21). Mỗi khu: bạn test và nhận xét → Claude ghi vào đây, đề xuất chỗ sửa và nâng cấp → bạn «ok» → Claude làm, một commit.

Nhận xét:

| # | Khu | Nhận xét của bạn | Xử lý |
|---|---|---|---|
| K1 | Thêm (mọi khu) | Nút ＋ Thêm ở thanh trên: bỏ hoặc đổi cho rõ, đúng ra là «thêm nhanh». Hộp thêm (ảnh 23:15) không ổn vì app đã chia từng phần; phân tích và sửa cả các phần khác | plan/12 «Thêm theo khu» (TK-01 → TK-08), đã làm 21/11 tối |
| K2 | Xoá (mọi khu) | Thùng rác ngoài là để xoá Không gian; bên trong có cần Thùng rác không, xoá mục thì Ctrl+Z hay sao; lịch sử thì nhiều và phức tạp. Vướng vì phần chia sẻ: bỏ hết phần mời, chỉ còn Riêng tư / Công khai, chia sẻ để làm gì thì phân tích sau. Lưu trữ mục bỏ | plan/12 «Xoá, hoàn tác và chia sẻ», QD-41; Đợt 1 bỏ phần mời xong 22/11 |
| K3 | Công việc · Trạng thái | Việc có trạng thái nên có ba mức: nhanh là hai trạng thái (chưa / đã như todolist), 3–4 trạng thái như Bảng, tự đặt tên trạng thái rồi xếp việc vào. Trong Không gian chia nhiều phần như vậy thì mỗi phần có cần «thẻ» riêng như tab Google Docs, sheet Excel không, hay tuỳ phần. Danh sách (todolist) đang chung với Bảng: giữ hay tách? | plan/12 «Trạng thái và thẻ trong Công việc»: chốt 22/11 theo đề xuất (trạng thái tự đặt có 4 nhóm, làm sau; thẻ kiểu sheet vào Kho ý tưởng; Danh sách và Bảng giữ chung một bộ việc) |
| K4 | Thư viện · Tệp | Không nên cho tải tệp, kể cả ảnh, PDF; không dùng thư viện đọc ảnh ra chữ hay AI. Lưu tệp thì lên mạng phải lo thêm chỗ lưu, bảo mật; tận dụng các trang lớn | QD-45, plan/12 «Tệp và khung chi tiết việc»: bỏ hẳn tải tệp, xong 22/11 |
| K6 | Công việc · Khung chi tiết và Bảng (08:17) | (1) Mô tả chỉ để soạn ghi chú, đang không đóng được ô soạn: thiết kế cho hợp lý. (2, 4) Bỏ «Đang chờ» cho đơn giản (dùng khoá, ghi chú hay không cần gì). (3) «Mục liên quan» phải dễ dùng hơn, gõ để tìm không ổn: tạm để sau, nó thuộc quản lý liên quan của từng phần à? (5) Cột tự đặt trong nhóm Đang làm: chọn A | QD-48 bỏ Đang chờ: xong 22/11 (W1–W3). QD-49 cột tự đặt: xong 22/11 (CL1–CL7). Mô tả và Các bước: xong 22/11 (QD-50, S1–S4). Mục liên quan: Kho ý tưởng Y-50, làm khi test Ghi chú |
| K7 | Công việc · Các bước và Bảng (13:25) | (1) ↑ ↓ ở chế độ sửa các bước: để mờ chứ đừng để trống. (2) Cột tự đặt chỉ cần ở Đang làm hay cả 3 nhóm? Cần làm và Xong là chưa làm gì và làm xong, trạng thái nhiều chủ yếu ở Đang làm. (3) Bảng sửa giao diện cho đẹp, hợp lý hơn | (1) xong `03b15c6`. (2) Đồng ý, QD-51 xong 22/11. (3) QD-52 xong 22/11 (CL1–CL7, B1–B6) |
| K8 | Công việc · chốt khu (14:14) | Tính năng khu Công việc đã ổn; giao diện chưa đẹp nhưng để sửa sau. Khu tiếp theo: Ghi chú, gồm cả chỗ nối ghi chú với việc | Khu Công việc xong phần tính năng. Giao diện: để «Đợt làm đẹp giao diện» chung cho mọi khu sau khi test hết (cùng màu, cỡ chữ, nút), không sửa lẻ từng khu. Tiếp: test khu Ghi chú |
| K9 | Ghi chú (14:25, 15:13) | (1) Bỏ phím tắt (bôi đen thành việc, `[[`, `Hỏi :: Đáp`). (2) Danh sách: sao lại có «📁 Test» trên thẻ, lọc theo thẻ ôn? Chức năng nào rõ chức năng đấy, cả bên trong. Chuyển, sao chép ghi chú sang Không gian khác như Công việc. (3) Soạn cho đẹp: Markdown, chữ thuần hay thanh công cụ? (4) Bản đồ trắng: hiện mọi ghi chú, liên kết do mình tự đặt, như Obsidian. Tập trung chức năng chính, liên kết giữa các khu làm sau | (1), (2) QD-53. (3) QD-55: soạn trực quan, lưu Markdown. (4) QD-54 |
| K10 | Ghi chú · nối với việc (23:27) | Thêm trạng thái thì ghi chú thành việc, bỏ thì như cũ? Gộp, ghi chú có trạng thái, bảng trung gian hay lẻ hai bên? | Chọn giữ riêng, nối bằng liên kết (QD-56), «ok» 23:34; N9–N11 |
| K11 | Ghi chú · thêm liên kết (23:43) | Thêm liên kết đang khó; đó chính là tác dụng của bản đồ liên kết; bản đồ phải thuộc menu để xem? | Bản đồ có chế độ Nối (QD-57), «ok cứ tạm thế» 23:44; bản đồ tạm là tab «Bản đồ» của Ghi chú (ra thanh trái ở K12); N12 |
| K12 | Ghi chú · Bản đồ (ảnh 23:50, 23:53) | Bản đồ vẫn ở trong Ghi chú, tưởng phải ở menu? Phải hiện tất cả việc và ghi chú? Nó đi cùng tính năng liên kết nên bắt buộc có? | Đúng cả ba: QD-58, «ok» 23:55; khu «Bản đồ» luôn có, sau Thời gian; sửa dòng chữ lạc ở góc dưới trái; N6, N12 đổi theo, N13 |
| K13 | Bản đồ · chuột lệch (ảnh 00:12) | Đường nét đứt khi nối bị lệch so với chuột | Khung vẽ khớp đúng cỡ khung, sửa cả kéo chấm, kéo nền, phóng to; «ok» 00:17; N14 |
| K14 | Bản đồ · vị trí (00:27) | Sắp xếp lại các chấm rồi tải lại thì mất hết | Lưu vị trí trên máy chủ (QD-59), «ok» 00:33; N15 |
| K15 | Bản đồ · phóng và kéo (00:33) | Hiện phóng xa, kéo xa được tối đa bao nhiêu? Số nào hợp lý? | Đề xuất QD-60, «ok tạm trước» 00:43; N16 |
| K16 | Thư viện (09:59) | Thư viện gồm tài liệu và video có nên gộp vào Ghi chú không? | Gộp hẳn: liên kết, video là ghi chú có nguồn (QD-61), «trước mắt gộp, sau xử lý riêng» 10:02; N17, N18 |
| K17 | Thời gian (10:36, 10:42) | Bắt đầu khu Thời gian: thiết kế lại cho đẹp (tham khảo Google Lịch); bỏ kết nối Google Calendar; việc có hạn, sự kiện khác nhau thế nào, sự kiện có liên kết không | Bỏ Google Calendar: QD-62, «ok» 10:45, T1. Sự kiện nối với ghi chú (cách 2, lịch là nơi quản lý sự kiện): QD-63, «ok» 10:51, T2. Thiết kế lại lịch theo Google Lịch (FullCalendar): QD-64, T3–T8 |
| K18 | Bản đồ (12:08, 12:18, 12:24) | Thêm sự kiện rồi mà bản đồ chưa có; sao không cho hiện luôn? Thiết kế lại bản đồ cho hợp lý: mặc định hiện các mục đã nối với nhau, có «hiện hết»; có ô tìm; nối dễ: bấm một mục, «thêm liên kết», tìm rồi bấm là nối; có thể để sau, khi hoàn thiện giao diện | Sự kiện chưa nối không lên bản đồ là cố ý (QD-63), bản đồ chỉ ghi khi Không gian trống nên dễ tưởng là lỗi. Chốt thiết kế lại Bản đồ (Y-52), «ok» 12:26; phác thảo, «ok» 15:28: QD-65 xong (N6, N12–N14 đổi theo, N19, N20); phần làm đẹp để đợt làm đẹp chung |
| K19 | Thời gian (12:31, 12:33) | Có nên thêm timeline không, hay thế này là đủ? | Thời gian giữ bốn cách xem (Google Lịch cũng không có timeline). Timeline là cách xem việc nên ghi vào Công việc, làm sau, bàn sau (plan/04 Y-53). Bạn coi như test xong khu Thời gian (12:33), chuyển sang sửa Bản đồ (K18, QD-65) |
| K20 | Học tập (ảnh 15:54, 15:59, 16:06, 16:11) | Trang Học tập còn logic cũ, chưa tạo được thẻ; là học tập hay ôn thẻ, quiz? Nên theo kiểu nào (Quizlet, Wayground, Anki…). Sao thẻ lại gắn chặt với ghi chú, tưởng tách riêng và nối bằng liên kết như các phần khác? Tách phần cần trước, phần thêm làm sau nhưng ghi lại; có nên có thư mục chứa nhiều bộ thẻ? | Bộ thẻ là loại mục riêng, nối với ghi chú như việc, sự kiện; bỏ thư mục (Không gian đã là chỗ gom); bộ thẻ lên Bản đồ luôn; «bắt đầu» 16:11: QD-66 xong (L1–L13). Tiếp: «Tạo thẻ» trong trang ghi chú và gợi ý thẻ bằng AI (Y-54), tab «Kiểm tra» (Y-55); phần làm sau ở plan/04 Y-56 → Y-63 |
| K21 | Chung (23:26) | Tạm coi như xong hết; tầng ngoài, Cài đặt, Tổng quan để sau khi xong hết, ổn hết thì quay lại. «Tính năng» bỏ khỏi menu vì thuộc Cài đặt. Tiếp theo: phân tích toàn bộ phần đã ghi để làm sau (làm được nên làm, không nên làm, chi tiết từng tính năng, thêm, bớt), trao đổi rồi chốt | Bỏ «＋ Tính năng» trên thanh biểu tượng và «+ Thêm tính năng» ở thanh trái; bật tắt chỉ ở ⚙ Cài đặt → Tính năng. Test Tổng quan, tầng ngoài, Cài đặt dời tới sau đợt làm tiếp. Phân tích kho ý tưởng: plan/15 |
| K22 | Công việc · lượt 2 (24/11 00:04, 00:10) | Bắt đầu từ Công việc: liệt kê tính năng, vấn đề để làm luôn; thêm cả các mục «hướng phát triển», làm một thể. Hỏi AI dùng loại nào, có phải tự cấp khoá API không | 14 mục: sửa nhỏ (tìm không dấu, thứ tự trong nhóm, dấu ↻, ước lượng gõ «2h», nhóm Đã huỷ, «Xem thêm»: CV1–CV5); dời việc quá hạn; gõ lặp lại; Mốc rõ hơn; ✨ gợi ý các bước; thời gian tập trung của việc; dòng thời gian Gantt; bảng dữ liệu; hoàn tác khi sửa; chọn nhiều việc. Mỗi bước một commit |
| K5 | Công việc · Khung chi tiết việc (ảnh 07:12) | Cái nào giữ, cái nào bỏ: «Chuyển sang» Không gian (thêm sao chép được không), Soạn / Xem (bấm vào là soạn, không bấm là xem), liên kết, «Xem trên bản đồ»; Công việc nên tập trung vào xử lý việc | plan/12 «Tệp và khung chi tiết việc», QD-46, QD-47: xong 22/11 (D1–D9, C1–C3) |

Xem lại phần thêm sau khi sửa:

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| T1 | Công việc · Danh sách: gõ `Nộp chương 2 thứ 6 17h !cao ~2h` vào dòng đầu danh sách | Hiện «→ Nộp chương 2», thẻ hạn thứ 6 17:00, Ưu tiên Cao, 2 giờ; Enter thêm, ô trống lại, vẫn còn con trỏ; dòng «Đã thêm … · Mở» | |
| T2 | Dòng thêm: Hôm nay / Mai / Tuần sau / Chọn ngày…; × trên thẻ hạn | Đặt và bỏ hạn được, ô gõ không mất con trỏ | |
| T3 | Bật Mốc và có một mốc | Dòng thêm có ô Mốc; việc vào đúng mốc («Giao cho» bỏ 22/11) | |
| T4 | Bảng: ＋ ở cột «Đang làm» (tên cũ «Đang thực hiện»), hoặc «＋ Thêm việc» cuối cột | Ô gõ ngay trong cột; việc vào đúng cột; Esc đóng | |
| T5 | Tab Mốc: «＋ Thêm mốc» | Hộp «Mốc mới» (tên, ngày đích, mô tả), không có chip loại | |
| T6 | Ghi chú: «＋ Ghi chú mới», rồi quay lại khi chưa gõ gì | Mở trang viết trống; quay lại thì không có ghi chú nào được tạo | |
| T7 | Ghi chú mới: gõ tên (hoặc gõ nội dung trước) | Tự tạo và lưu, đường dẫn đổi sang /notes/<id>; không có tên thì danh sách ghi «Ghi chú chưa đặt tên» | |
| T8 | Thời gian: «＋ Sự kiện»; ＋ ở một ngày | Hộp «Thêm vào lịch»: Sự kiện (ngày, từ – đến, cả ngày, lặp lại) hoặc Việc có hạn (hạn là ngày đó) | |
| T9 | Thư viện: «＋ Tài liệu» dán liên kết | Tên tự điền theo liên kết (phần tải tệp bỏ 22/11, xem F1, F2) | |
| T10 | ~~Thư viện: kéo thả tệp vào trang~~ | Bỏ 22/11 (QD-45) | |
| T11 | Tổng quan: các nút ＋ ở khối | Mở đúng cách thêm của từng loại | |
| T12 | «Thêm nhanh» ở thanh trên trong từng khu; điện thoại: nút ＋ giữa thanh dưới | Mặc định đúng loại của khu; đổi chip giữ chữ đã gõ; ở khu khác thì báo «Đã thêm vào …» | |
| T13 | ~~Người chỉ xem~~ | Bỏ 22/11: không còn người chỉ xem trong ứng dụng; người xem dùng liên kết công khai (S1–S4) | |

Xem phần chia sẻ sau Đợt 1 (22/11):

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| S1 | Cài đặt Không gian | Còn 4 tab: Chung, Tính năng, Chia sẻ, Lưu trữ & xoá; không còn Thành viên, Hoạt động | |
| S2 | Tab Chia sẻ: chọn «Công khai bằng liên kết» | Hiện liên kết + Sao chép; thanh trên đổi thành «Công khai»; trang Không gian có nhãn 🌐 Công khai, lọc «Công khai» ra đúng | |
| S3 | Bấm cả dòng một bước; rồi nút gạt ✎: sửa chữ, ↑ ↓, ×; Esc khi đang gõ; nút gạt ☑ | Bấm đâu trên dòng cũng tick; chế độ sửa: dòng giữ nguyên dáng, chữ gạch chân mờ, không tick được; Esc về chế độ đánh dấu, không đóng khung, không báo lỗi | |
| S4 | Chọn lại «Riêng tư»; hoặc «Tạo liên kết mới»; hoặc xoá Không gian | Liên kết cũ báo «Liên kết không dùng được»; khôi phục Không gian từ Thùng rác thì liên kết (nếu chưa tạo mới) mở lại | |
| S5 | Danh sách: bấm hơi lệch ra ngoài vòng tick (trên máy tính và điện thoại) | Vẫn tick được (vùng bấm 40×40); bấm vào tên việc thì mở khung chi tiết | |
| S5 | Trang chủ, thêm việc, khung chi tiết việc | Không còn thẻ Lời mời, Việc được giao, ô «Giao cho», bình luận | |

Xem phần xoá sau Đợt 2 (22/11):

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| X1 | Khung chi tiết một việc: nút 🗑; thẻ ở Bảng: nút 🗑; ghi chú: ⋯ → Xoá ghi chú | Xoá ngay, không hộp hỏi; «Đã xoá «…»» kèm Hoàn tác khoảng 8 giây | |
| X2 | Bấm Hoàn tác | Mục trở lại đúng chỗ, báo «Đã khôi phục» | |
| X3 | Thùng rác ở thanh trái (ngoài) | Không gian đã xoá ở trên; mục gom theo Không gian, ghi lúc xoá và «còn N ngày»; Khôi phục, Xoá vĩnh viễn (có hỏi) | |
| X4 | Lưu trữ ở thanh trái | Chỉ còn Không gian đã lưu trữ; mục không còn nút Lưu trữ ở đâu | |
| X5 | Cài đặt Không gian → Lưu trữ & xoá → Xoá Không gian | Vẫn hỏi; xong có Hoàn tác | |

Xem hoàn tác, làm lại sau Đợt 3 (22/11):

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| H1 | Thanh trên trong Không gian (máy tính, điện thoại) | Có ↶ ↷; chưa làm gì thì mờ; di chuột thấy «Hoàn tác: … (Ctrl+Z)» | |
| H2 | Thêm một việc, tick xong, xoá một việc, kéo thẻ ở Bảng; rồi bấm ↶ (hoặc Ctrl+Z) nhiều lần, rồi ↷ (Ctrl+Shift+Z) | Lần lượt quay lại từng bước, báo «Đã hoàn tác: …»; làm lại đúng thứ tự | |
| H3 | Gõ chữ trong ô thêm việc rồi Ctrl+Z | Chỉ xoá chữ vừa gõ, không hoàn tác việc vừa thêm | |
| H4 | Làm vài thao tác ở Không gian A, sang B bấm ↶ | B chưa có gì thì ↶ mờ; về A vẫn hoàn tác được. Tải lại trang thì hết | |

Xem sau khi bỏ tệp (22/11, QD-45). Trước khi test: sao lưu CSDL (`pg_dump`), chạy `npx prisma migrate deploy` (migration `20261122020000_bo_tep_dinh_kem`), rồi xoá tay thư mục `backend/uploads` (Docker prod: volume `uploads`).

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| F1 | Thư viện; «＋ Tài liệu» | Thẻ Tất cả · Liên kết · Video; không còn «Tải tệp lên», kéo thả tệp vào trang không làm gì; hộp thêm có dòng gợi ý để tệp ở Google Drive / OneDrive rồi dán liên kết | |
| F2 | Dán liên kết Google Docs, Drive, YouTube, một trang web thường | Hiện «Nhận ra: Google Docs.»…; tên gợi ý theo dịch vụ («Tài liệu Google Docs»), web thường thì theo đường dẫn; thẻ trong Thư viện và khối Thư viện ở Tổng quan ghi nhãn dịch vụ | |
| F3 | Khung chi tiết một mục; trang một ghi chú (cột phải) | Không còn «Tệp đính kèm» | |
| F4 | Cài đặt → Xuất dữ liệu | Tệp JSON `version: 4`, không còn `attachments` | |

Xem khung chi tiết việc (22/11, QD-46). Trước khi test: `npx prisma migrate deploy` (migration `20261122030000_cha_con_chi_cho_moc`).

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| D1 | Mở một việc | Đầu khung là nhãn «Việc» (bấm không ra gì); dưới tiêu đề một dòng nhỏ tên Không gian; không còn mục «Không gian», «Tệp đính kèm», «Xem trên bản đồ»; nút cuối là «Đóng» | |
| D2 | Nút ⋯ → chọn một Không gian khác | Chuyển ngay, không hộp hỏi; «Đã chuyển «…» sang «…»» có Hoàn tác; bấm Hoàn tác (hoặc ↶) thì về chỗ cũ | |
| D3 | Việc đang thuộc một Mốc → chuyển sang Không gian khác; rồi Hoàn tác | Mốc cũ bớt một việc (x/y đúng), thông báo ghi «đã rời mốc cũ»; hoàn tác thì việc về lại và vào lại mốc | |
| D4 | Mở một Mốc → ⋯ → chuyển | Các việc trong mốc đi theo, thông báo ghi «cùng N việc trong mốc» | |
| D5 | Mô tả có chữ: bấm vào chữ; bấm ra ngoài; Esc | Bấm vào thành ô soạn, con trỏ ở cuối; bấm ra ngoài hoặc Esc thì về dạng xem; bấm vào link hay [[mục]] thì mở, không chuyển sang soạn. Mô tả trống thì ô soạn luôn hiện | |
| D6 | «＋ Thêm bước» gõ 2–3 bước, Enter; tick một bước ở dạng xem | Mỗi bước là một dòng có ô tick; «x/y bước» ở tiêu đề mục; tự lưu; Danh sách và thẻ Bảng ghi «☑ x/y»; thẻ Bảng không hiện các dòng bước trong đoạn trích | |
| D7 | Trang một ghi chú (Xem) có dòng `- [ ] …` | Bấm ô tick được, tự lưu | |
| D8 | ~~«Đang chờ»~~ | Bỏ 22/11 (QD-48), xem W1–W3 | |
| D9 | «Mục liên quan» → «＋ Thêm», chọn ghi chú hoặc tài liệu | Hiện trong danh sách (nhãn Liên quan / Tài liệu), bấm để mở; × để gỡ. Ở việc không có «＋ nhãn» và «Xem trên bản đồ» | |

Xem tạo bản sao (22/11, QD-47):

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| C1 | Nút ⋯ trong khung chi tiết | Hai nhóm: «Chuyển sang Không gian» (các Không gian khác) và «Tạo bản sao ở» (Không gian hiện tại đứng đầu, ghi «đang ở đây») | |
| C2 | Tạo bản sao ở đây cho một việc đang làm, có các bước đã tick, có hạn, lặp lại, thuộc một Mốc | Bản sao tên «… (bản sao)», về Cần làm, các bước bỏ hết tick, giữ hạn, lặp lại, ước lượng và Mốc; bản gốc không đổi. Thông báo có «Mở» (mở bản sao) và «Hoàn tác» (bản sao vào Thùng rác); ↶ cũng bỏ được | |
| C3 | Tạo bản sao sang Không gian khác (việc, ghi chú, tài liệu) | Giữ nguyên tên; không kèm Mốc, Mục liên quan; tài liệu giữ link; sửa bản sao không đổi bản gốc | |

Xem sau khi bỏ «Đang chờ» (22/11, QD-48). Trước khi test: `npx prisma migrate deploy` (migration `20261122040000_bo_dang_cho`).

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| W1 | Khung chi tiết việc; Danh sách; thẻ ở Bảng | Không còn mục «Đang chờ», không còn biểu tượng khoá hay chữ «đang chờ việc khác»; mọi việc đều có ô tick | |
| W2 | Tạo Không gian từ mẫu «Đồ án / Dự án»; Trang chủ → Hôm nay làm gì | Các việc của mẫu đều gợi ý được, không còn mục «bị chặn» | |
| W3 | Cài đặt → Thông báo | Không còn công tắc «Việc được mở khoá» | |

Xem cột tự đặt và Bảng (22/11, QD-49, QD-51, QD-52). Trước khi test: tắt máy chủ, `npx prisma migrate deploy` (migration `20261122050000_cot_tu_dat`, `20261122060000_cot_chi_o_dang_lam`), `npx prisma generate`.

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| CL1 | Bảng của một Không gian bất kỳ | Cần làm · Đang làm · Xong (Đã huỷ ẩn, bật bằng «Hiện cột Đã huỷ» góc phải); không còn nút «Sửa cột»; Cần làm, Xong không có ⋯ (tên cố định) | |
| CL2 | Ô «＋» cuối dải Đang làm → gõ «Chờ thầy xem», Enter; ⋯ của cột → Đổi tên, Sang trái / phải | Dải Đang làm có nhãn «Đang làm» chung, hai cột con nằm trong; tên, thứ tự đổi ngay; trùng tên hoặc quá 40 ký tự thì báo lỗi; đủ 6 cột thì ô «＋» mờ | |
| CL3 | Kéo thẻ sang «Chờ thầy xem»; «＋ Thêm việc» cuối cột đó; rồi ↶ | Việc vào đúng cột, trạng thái là Đang làm; ↶ đưa thẻ về đúng cột cũ | |
| CL4 | Khung chi tiết một việc → ô Trạng thái | Liệt kê các cột theo nhóm (Cần làm / Đang làm… / Xong / Đã huỷ); chọn cột nào thì thẻ sang cột đó | |
| CL5 | Danh sách | Việc ở «Chờ thầy xem» có nhãn «Chờ thầy xem»; tick thì sang Xong; ↶ thì về lại «Chờ thầy xem» | |
| CL6 | ⋯ của cột «Chờ thầy xem» → Xoá cột; rồi ⋯ của cột Đang làm còn lại | Thông báo «việc trong cột chuyển sang «Đang làm»»; việc nằm ở cột Đang làm; cột cuối cùng thì «Xoá cột» mờ | |
| CL7 | Hai Không gian khác nhau; chuyển một việc ở cột riêng sang Không gian kia | Mỗi Không gian bộ cột riêng; việc sang chỗ mới nằm ở cột đầu của cùng nhóm | |
| B1 | Nhìn tổng thể Bảng (máy tính) | Cột là dải nền xám nhạt, không viền; thẻ trắng viền mảnh; không còn hộp lồng hộp; màu theo app (xám, xanh dương, xanh lá) | |
| B2 | Một thẻ có hạn hôm nay / quá hạn, ưu tiên Cao hoặc Khẩn, có các bước, việc lặp | Chỉ hiện tên và một dòng nhãn: «Hôm nay» / «Quá hạn N ngày» (đỏ) / «T6 27/11», cờ Cao / Khẩn cấp, x/y bước, biểu tượng lặp; ưu tiên Thấp, Trung bình không hiện; không còn mô tả và 3 biểu tượng | |
| B3 | Rê chuột vào thẻ → ⋯ | Menu: «Sang «cột»» cho từng cột khác, «Tạo bản sao», «Xoá» (hoàn tác được) | |
| B4 | Điện thoại: mở Bảng | Mỗi lần vuốt một cột; ⋯ luôn hiện trên thẻ; đổi cột bằng ⋯ → «Sang «cột»» (không cần kéo) | |
| B5 | Cột Xong có hơn 10 việc | Hiện 10 việc xong gần nhất, «Hiện thêm N việc» / «Thu gọn»; thả thẻ vào Xong thì thẻ lên đầu | |
| B6 | Cột trống; kéo thẻ qua các cột | Cột trống ghi «Chưa có việc»; cột đang rê tới tô xanh nhạt, có vạch chỗ thả; bỏ kéo giữa chừng thì thẻ không bị mờ mãi | |
| S1 | Mở một việc; gõ mô tả có dấu cách, xuống dòng | Ô soạn to luôn mở, gõ được ngay; dấu cách, Enter không bị mất; không có gợi ý `[[` | |
| S2 | Khối «Các bước»: bấm «＋ Thêm bước», gõ tên, bấm ra ngoài (không Enter); thêm 3 bước, tick một bước | Ô tick tròn, bước xong gạch ngang; «1/3 bước» và thanh tiến độ chạy; ô mô tả không hiện dòng `- [ ]` | |
| S3 | Bấm vào chữ một bước để sửa; xoá hết chữ rồi bấm ra ngoài; × khi rê chuột | Sửa ngay trên dòng; chữ trống là xoá bước; × xoá bước | |
| S4 | Tick hết các bước | Hiện «Đã xong mọi bước · Đánh dấu xong việc»; bấm thì việc sang Xong; Danh sách, thẻ Bảng có nhãn x/y xanh | |

### Thi công xong (19/11)

H0 → H13 đã làm hết, chưa có lần xem nào. Khi test, ghi nhận xét vào hai mục 👁 phía trên (đánh dấu theo mã HT-xx hoặc tên màn hình). Danh sách nên xem kỹ bằng mắt: menu ngoài và menu trong, Trang chủ (thẻ Ôn tập theo Không gian, chip trên sự kiện), Lịch toàn cục, Báo cáo tuần có bộ lọc, khung chi tiết (đổi Không gian), Thùng rác (khối Không gian đã xoá), thông báo (tên Không gian), giao diện điện thoại.

Xem khu Ghi chú (22–23/11, QD-53 → QD-61). Trước khi test: tắt máy chủ, `npx prisma migrate deploy` (migration `20261122070000_lien_ket_tu_dat`, `20261123010000_vi_tri_ban_do`, `20261123020000_gop_thu_vien_vao_ghi_chu`), `npx prisma generate`; ở frontend chạy `npm install` (thư viện Tiptap).

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| N1 | Trang một ghi chú | Không còn dòng mẹo «Bôi đen…», không còn cột Thẻ ôn bên phải; gõ `[[` không hiện gợi ý; dòng `Hỏi :: Đáp` chỉ là chữ | |
| N2 | Danh sách ghi chú trong một Không gian | Không còn «📁 tên Không gian» trên thẻ, không còn bộ lọc thẻ ôn, nhãn số thẻ; còn ô tìm và sắp xếp | |
| N3 | ⋯ của trang ghi chú → Tạo bản sao ở Không gian này / Không gian khác; Chuyển sang Không gian khác | Bản sao có «(bản sao)» khi cùng Không gian; chuyển xong trang đi theo Không gian mới; thông báo có Hoàn tác | |
| N4 | Ghi chú cũ từng có `[[…]]` | Chữ vẫn còn; liên kết cũ vẫn còn (thành liên kết thường) | |
| N5 | Trang ghi chú → «＋ Thêm liên kết» | Danh sách ghi chú của Không gian hiện ngay (không phải gõ), sửa gần đây trước; chọn thì thành chip; bấm chip mở ghi chú kia, bên kia cũng có chip; × bỏ liên kết | |
| N6 | Thanh trái → «Bản đồ» (QD-58, QD-65) | Mặc định «Đã nối»: chỉ mục có liên kết; dòng «N ghi chú · M việc · K liên kết · còn X mục chưa nối · Hiện tất cả»; «Tất cả» hiện cả mục chưa nối, tải lại vẫn nhớ; Không gian chưa có liên kết nào thì mở ở «Tất cả»; không có Mốc, việc đã huỷ; nút «Ghi chú», «Việc», «Sự kiện» ẩn hiện từng loại; khu Ghi chú không còn tab Bản đồ | |
| N7 | Trang ghi chú: viết, dùng thanh công cụ (kiểu đoạn, đậm, danh sách, tick, liên kết web…), Ctrl+Z | Một chế độ, không còn Soạn / Xem; thấy ngay định dạng; thanh công cụ dính trên khi cuộn; tự lưu | |
| N8 | Mở một ghi chú cũ viết bằng Markdown (`##`, `- [ ]`, `**…**`) | Hiện đúng tiêu đề, ô tick, chữ đậm; sửa xong thì Danh sách, Tổng quan, tìm kiếm vẫn đúng | |
| N9 | Trang ghi chú → «＋ Thêm liên kết» | Hai nhóm Việc · Ghi chú hiện ngay; gõ «chuong» vẫn lọc ra «Chương»; gõ tên rồi «＋ Việc mới «…»» thì có việc mới trong Không gian và chip việc trên ghi chú | |
| N10 | Chip việc trên ghi chú: tick; bấm tên | Tick là đổi trạng thái việc (Danh sách, Bảng cũng đổi; ↶ được); bấm tên mở khung chi tiết ngay trên trang ghi chú, đóng là về ghi chú | |
| N11 | Khung chi tiết một việc → mục «Ghi chú» | Không còn «Mục liên quan» kiểu gõ để tìm; «＋ Ghi chú» chọn từ danh sách; «＋ Ghi chú mới» tạo ghi chú tên theo việc rồi mở trang viết; ghi chú đó có chip việc kèm ô tick | |
| N12 | Bản đồ (QD-65): bấm một ghi chú → khung bên phải → «＋ Nối với…», chọn hai mục liền; × một liên kết; bấm một dòng liên kết; trang ghi chú → «Nối trên bản đồ» | Không còn «Xem \| Nối»; danh sách chọn có nhóm Ghi chú · Việc · Sự kiện, lọc không dấu, chọn xong vẫn mở để nối tiếp; đường hiện ngay, các chấm không nhảy; × bỏ có Hoàn tác; bấm dòng liên kết là chuyển sang mục đó; mở từ trang ghi chú thì ghi chú đó đã được chọn, danh sách mở sẵn; điện thoại: khung ở dưới bản đồ | |
| N13 | Bản đồ có việc (QD-65): bấm một việc; «Mở»; trong khung việc bấm «Nối trên bản đồ»; nối việc với một ghi chú | Khung bên phải có tên, hạn; «Mở» là khung chi tiết ngay trên bản đồ; «Nối trên bản đồ» đóng khung chi tiết, chọn sẵn việc, danh sách chỉ có ghi chú (việc không nối thẳng với việc); trang ghi chú và khung việc cùng thấy liên kết | |
| N14 | Bản đồ (QD-65): chọn một mục rồi bấm chỗ trống, Esc; bấm lại mục đang chọn; chọn một mục sát mép phải; kéo một chấm, kéo nền, cuộn để phóng to; thu phóng cửa sổ | Mục đang chọn có vòng xanh, nó và mục nối với nó rõ, còn lại mờ; chỗ trống, Esc, bấm lại thì bỏ chọn; khung bên phải mở không che mất mục vừa chọn; chấm, nền đi theo chuột; phóng to quanh con trỏ | |
| N15 | Bản đồ: kéo vài chấm rồi tải lại; mở trên máy hoặc trình duyệt khác; thêm một ghi chú mới (nối và không nối); bật tắt «Việc»; «Xếp lại» rồi Hoàn tác | Tải lại, máy khác vẫn đúng chỗ đã kéo; mục mới hiện cạnh mục nó nối (không nối thì ở mép), các chấm cũ không nhảy; bật tắt lọc không làm chấm nhảy; «Xếp lại» xếp cả bản đồ, Hoàn tác về đúng chỗ cũ | |
| N16 | Bản đồ: cuộn chuột, bàn di chuột laptop, nút − / ＋ (cả trên điện thoại); thu nhỏ hết cỡ rồi rê chuột vào một chấm; kéo nền thật xa; kéo một chấm ra ngoài khung | Phóng tối đa 300%, tối thiểu 30% (bản đồ rộng hơn khung thì tới mức vừa khung), nút tắt khi chạm giới hạn; bàn di chuột phóng mượt; dưới 60% không có nhãn, rê chuột thì hiện đúng cỡ; kéo nền không làm mất bản đồ; chấm dừng ở mép khung | |
| N17 | Thanh trái; khu Ghi chú: «＋ Từ liên kết» (dán link YouTube, Google Docs, bài viết), tab Tất cả · Liên kết · Video; Tổng quan; mở đường dẫn cũ `/library`; tài liệu cũ | Không còn mục Thư viện; dán link là có ghi chú, tên gợi ý theo link; thẻ có nhãn nguồn, lọc đúng theo tab; Tổng quan không còn khối Thư viện; `/library` về Ghi chú; tài liệu cũ thành ghi chú có nguồn, còn đủ tên, link, mô tả, liên kết | |
| N18 | Trang một ghi chú → dòng «Nguồn»: thêm link sai, link đúng; sửa; bỏ rồi Hoàn tác; Bản đồ | Link sai thì báo; link đúng hiện nhãn (YouTube, Google Docs…) và tên miền, bấm mở tab mới; bỏ có Hoàn tác; ghi chú có nguồn lên Bản đồ, nối được như ghi chú khác | |
| N19 | Bản đồ (QD-65): ô tìm (gõ không dấu, mũi tên lên xuống, Enter); tìm một mục chưa nối khi đang «Đã nối»; tìm một việc khi đang tắt «Việc» | Danh sách kết quả có cả mục đang ẩn (ghi «chưa nối», «đang ẩn»); chọn là bản đồ đưa tới mục đó, chọn luôn, mục hiện lên; bỏ chọn thì mục chưa nối ẩn lại | |
| N20 | Bản đồ có sự kiện (QD-65): thêm một sự kiện chưa nối; sự kiện lặp hằng tuần đã qua vài lần; «Gợi ý xếp lịch» nhận vài khối giờ | Sự kiện chưa nối nằm trong «Tất cả», tìm là thấy, khung ghi ngày giờ; «＋ Nối với…» của sự kiện chỉ có ghi chú, gõ tên mới thì «＋ Ghi chú mới «…»» tạo và nối luôn; mỗi chuỗi lặp một hình thoi (lần mới nhất), lần đã qua có ghi chú thì vẫn hiện; khối giờ «⏱» không lên bản đồ | |

Xem khu Thời gian (23/11, QD-62 → QD-64). Trước khi test: tắt máy chủ, `npx prisma migrate deploy` (migration `20261123030000_bo_dong_bo_lich`), `npx prisma generate`; ở `frontend` chạy `npm install` (gói FullCalendar, QD-64).

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| T1 | Cài đặt; địa chỉ `.ics` cũ đã thêm ở Google Calendar (nếu có) | Không còn tab «Kết nối», thẻ «Đồng bộ lịch»; địa chỉ cũ trả lỗi, Google Calendar không cập nhật nữa (gỡ lịch đó bên Google) | |
| T2 | Mở một sự kiện → mục «Ghi chú»: chọn ghi chú, «＋ Ghi chú mới»; trang ghi chú → «＋ Thêm liên kết» → nhóm Sự kiện; Bản đồ | Không còn «Mục liên quan» kiểu gõ để tìm; ghi chú mới tên theo sự kiện rồi mở trang viết; trang ghi chú có chip sự kiện xanh lá kèm ngày giờ, bấm mở khung chi tiết; Bản đồ có hình thoi cho sự kiện đã nối, sự kiện chưa nối không hiện; nối trên bản đồ thì việc, sự kiện chỉ nối với ghi chú | |
| T3 | Lịch trong một Không gian: thanh trên, bốn cách xem | Hôm nay ‹ › tên khoảng thời gian (bấm để chọn ngày); Ngày · Tuần · Tháng · Lịch biểu; tải lại vẫn giữ cách xem đã chọn; Ngày, Tuần có hàng «Cả ngày», đường đỏ giờ hiện tại, tự cuộn tới gần giờ hiện tại | |
| T4 | Sự kiện, khối giờ, việc có hạn trên lịch; lọc | Sự kiện là khối xanh lá; khối giờ nhạt, viền đứt; việc là thẻ xanh dương có ô tick, tick là xong (Công việc cũng thấy xong); việc có giờ nằm đúng giờ, chỉ có ngày thì ở hàng «Cả ngày»; bấm mục (ngoài ô tick) mở khung chi tiết; lọc Sự kiện · Việc · Khối giờ | |
| T5 | Bấm một ô trống, kéo chọn một khoảng; hàng «Cả ngày»; ô ngày ở Tháng | Hộp «Thêm vào lịch» điền sẵn ngày giờ (bấm: một tiếng; kéo: đúng khoảng); hàng «Cả ngày»: sự kiện cả ngày; Tháng: ngày đó; có dòng nói rõ việc có hạn hiện cả ở Công việc, sự kiện chỉ ở lịch | |
| T6 | Kéo sự kiện, kéo mép dưới của sự kiện, kéo việc sang ngày khác hoặc vào lưới giờ | Dời giờ, đổi thời lượng, đổi hạn; thông báo có «Hoàn tác»; ↶ (Ctrl+Z) cũng hoàn tác được | |
| T7 | «Gợi ý xếp lịch»; Lịch ở ngoài (mọi Không gian) | Nút trên thanh, mở hộp và gợi ý ngay, nhận xong thì đóng; ở ngoài thấy mục của mọi Không gian kèm tên Không gian, tick, dời được, bấm ô trống không mở hộp thêm, không có «Gợi ý xếp lịch» | |
| T8 | Điện thoại (thu hẹp cửa sổ dưới 768 px); giao diện tối | Lần đầu mở là Lịch biểu; thanh trên xuống dòng gọn; màu lịch theo giao diện tối; hộp «+n nữa» ở Tháng đúng màu | |


Xem khu Học tập (23/11, QD-66). Trước khi test: tắt máy chủ, `npx prisma migrate deploy` (migration `20261123040000_loai_muc_bo_the`, `20261123050000_bo_the`), `npx prisma generate`; ở `frontend` chạy `npm install` nếu chưa chạy sau QD-64.

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| L1 | Mở khu Học tập ở Không gian đã có thẻ cũ (vd dữ liệu mẫu) | Hai tab «Ôn hôm nay» · «Bộ thẻ»; thẻ cũ nằm trong bộ cùng tên ghi chú, bộ nối với ghi chú đó; thẻ đang đến hạn vẫn đến hạn | |
| L2 | Tab «Bộ thẻ» → «＋ Bộ thẻ», gõ tên, Enter (hoặc «Tạo»); thử Esc, «Huỷ» | Sang trang bộ mới, con trỏ ở ô mặt trước; Esc, «Huỷ» thì thôi; ↶ hoàn tác được việc tạo bộ | |
| L3 | Trang bộ: gõ mặt trước, Enter; gõ mặt sau, Enter; Tab; Shift+Enter | Enter ở mặt trước sang mặt sau; Enter ở mặt sau là thêm, hai ô trống, con trỏ về mặt trước để gõ tiếp; Shift+Enter xuống dòng; thẻ mới nằm trên cùng, ghi «Mới» | |
| L4 | «Dán nhiều thẻ»: chép vài dòng hai cột từ Excel, Google Sheets hoặc Quizlet (Xuất); gõ dòng «A - B»; thêm một dòng không có dấu cách hai mặt | Báo «Sẽ thêm N thẻ · bỏ qua M dòng…», xem trước 3 thẻ đầu; thêm xong có thông báo kèm «Hoàn tác» (bỏ cả lượt vừa thêm) | |
| L5 | Một thẻ: bút chì (sửa, Enter lưu, Esc thôi), ⇄ đảo mặt, thùng rác rồi «Hoàn tác» | Sửa ngay trên dòng; đảo mặt đổi chỗ hai mặt (mặt sau dài quá 500 ký tự thì nút mờ); xoá có Hoàn tác, thẻ về đúng chỗ, giữ lịch ôn | |
| L6 | Trang bộ: bấm tên để đổi; mục «Ghi chú» (＋ Ghi chú, ＋ Ghi chú mới, Nối trên bản đồ); «Xoá bộ thẻ» rồi Hoàn tác; Thùng rác | Đổi tên ngay; ghi chú nối với bộ, trang ghi chú cũng thấy; xoá bộ thì về danh sách bộ, Hoàn tác thì bộ trở lại đủ thẻ; trong Thùng rác bộ thẻ có biểu tượng riêng, khôi phục được | |
| L7 | Danh sách bộ | Sửa gần đây trước; mỗi bộ ghi «N thẻ · M đến hạn · K mới» và thanh «% đã thuộc» (thẻ có khoảng ôn từ 21 ngày); nút «Ôn» khi bộ có thẻ | |
| L8 | Tab «Ôn hôm nay»: ôn vài thẻ (Hiện đáp án; Quên · Khó · Nhớ · Dễ) | Thẻ đã học đến hạn trước, rồi thẻ mới theo thứ tự thêm; chip tên bộ, «Thẻ mới», lý do ưu tiên (việc sắp đến hạn); dưới mỗi nút là lúc thẻ quay lại; thẻ có ghi chú nguồn thì có «Mở ghi chú «…»»; số trên tab là số thẻ cần ôn hôm nay | |
| L9 | Dán 30 thẻ mới vào một bộ rồi ôn | Hôm nay chỉ 20 thẻ mới (báo «tối đa 20 thẻ mới mỗi ngày»); ôn riêng một bộ cũng tính chung 20 của Không gian; hôm sau có thêm 20 | |
| L10 | Trang bộ → «Ôn bộ này»; «Ôn mọi bộ»; đổi tab | Chỉ thẻ của bộ đó, tiêu đề «Ôn bộ «…»»; «Ôn mọi bộ» về ôn cả Không gian; đổi tab thì thôi ôn riêng bộ | |
| L11 | Bản đồ có bộ thẻ (đã nối và chưa nối ghi chú): bấm một bộ; «＋ Nối với…»; «Mở» | Bộ thẻ là hình lục giác tím, có nút «Bộ thẻ» (chỉ khi Không gian có bộ thẻ); dòng đếm thêm «· N bộ thẻ»; danh sách nối của bộ thẻ chỉ có ghi chú, của ghi chú có thêm nhóm «Bộ thẻ»; «Mở» sang trang bộ | |
| L12 | Trang ghi chú → dòng «Liên kết»; rồi tắt Học tập ở Cài đặt Không gian | Chip bộ thẻ màu tím, bấm là sang trang bộ; «＋» có nhóm «Bộ thẻ»; Học tập tắt thì bộ thẻ không hiện ở trang ghi chú, Bản đồ; mở trang bộ thì báo tính năng đang tắt | |
| L13 | Nhập .md có dòng «Hỏi :: Đáp»; Trang chủ (thẻ «Học tập theo Không gian»); thông báo «thẻ cần ôn» | Nhập xong có một bộ cùng tên ghi chú, nối với ghi chú; số thẻ cần ôn ở Trang chủ và trong thông báo tính cả thẻ mới trong giới hạn 20 | |

Xem khu Công việc lượt 2 (24/11, K22). Không có migration ở bước sửa nhỏ.

| # | Xem gì | Kỳ vọng | Nhận xét |
|---|---|---|---|
| CV1 | Danh sách → ô «Tìm việc»: gõ «chuong», «erd»; gõ một chữ chỉ có trong mô tả | Gõ không dấu vẫn ra «Chương…»; không phân biệt hoa thường; tìm cả trong mô tả | |
| CV2 | Vài việc cùng hạn (hoặc chưa có hạn) khác ưu tiên | Cùng hạn thì Khẩn cấp, Cao lên trước; cùng ưu tiên thì việc mới thêm lên trước | |
| CV3 | Việc lặp lại ở Danh sách và Bảng | Có dấu ↻; rê chuột thấy «Hằng tuần», «2 ngày một lần», «…, đến 31/12/2026» | |
| CV4 | Khung chi tiết việc → «Ước lượng thời gian»: gõ «2h», «1h30», «45 phút», «1,5h», «abc» | Dưới ô ghi «= 2 giờ», «= 1 giờ 30 phút»…; ra khỏi ô thì thành «2h», «1h30», «45p»; «abc» báo chưa hiểu, đóng khung thì giữ giá trị cũ và báo một dòng | |
| CV5 | Huỷ một việc (Trạng thái → Đã huỷ); có hơn 20 việc xong | Cuối Danh sách có «▸ Đã huỷ (n)», mở ra thấy việc, bấm vòng tròn là mở lại; «Xong gần đây» hiện 20 việc, «Xem thêm (n việc nữa)» hiện tiếp | |
| CV6 | Danh sách có vài việc quá hạn (một việc lặp hằng tuần): nút đầu nhóm «Quá hạn», nút 📅 ở từng việc; Trang chủ → khối Hôm nay | Đầu nhóm «Dời N việc sang hôm nay» (không gồm việc lặp); 📅 của việc thường: «Sang hôm nay», «Sang mai», giữ giờ; 📅 của việc lặp: «Bỏ qua lần này», thông báo ghi lần sau, lần sau đúng thứ cũ; mỗi lần có Hoàn tác (cả ↶); Trang chủ có cùng nút 📅 | |
| CV7 | Ô thêm việc: gõ «Họp nhóm mỗi thứ 2 9h», «Ôn từ vựng hằng ngày», «Gặp thầy mỗi 2 tuần», «Tưới cây 3 ngày một lần»; bấm × trên chip ↻ | Dòng xem trước có chip «↻ Hằng tuần», «↻ 2 tuần một lần»…; thêm xong có dấu ↻, hạn đúng (thứ Hai 9:00; không ghi ngày thì hôm nay); × thì thêm như việc thường | |
| CV8 | Bật Mốc, tạo 2–3 mốc có hạn (một mốc đã quá hạn), gắn vài việc; mở tab Mốc | Có dải thời gian: mỗi mốc một chấm kèm «x/y», mốc quá hạn màu đỏ; bấm chấm thì mốc mở ra; ▸ xem việc của mốc, tick xong được, «＋ Thêm việc vào mốc» thêm thẳng vào mốc; Danh sách ghi tên mốc cạnh việc | |
| CV9 | (Máy chủ có khoá AI) mở một việc, ví dụ «Viết báo cáo tuần», bấm «✨ Gợi ý các bước»; bỏ chọn một bước rồi bấm Thêm | Lần đầu có lời báo gửi nội dung đi; hiện 3–6 bước, chọn sẵn hết; Thêm chỉ thêm bước đã chọn vào cuối Các bước, không trùng bước đã có; số lượt AI còn lại giảm. Không có khoá AI thì không thấy nút | |
| CV10 | Bật Tập trung, chạy một phiên ngắn có chọn một việc; xong phiên thì mở việc đó | Dưới ô Ước lượng có «Đã tập trung … (n phiên)»; việc chưa có phiên thì không có dòng này | |
| CV11 | Mở một việc, đổi tên rồi đổi hạn (chờ «● Đã lưu» mỗi lần); đóng khung, bấm ↶ hai lần rồi ↷ | Rê chuột lên ↶ thấy «Hoàn tác: Đổi hạn «…»»; lần ↶ đầu trả lại hạn cũ, lần hai trả lại tên cũ; ↷ làm lại | |
| CV12 | Danh sách → «Chọn nhiều»; bấm một việc, giữ Shift bấm việc thứ ba; thử Ưu tiên, Dời hạn «Chọn ngày…», Mốc, Xong; mỗi lần bấm ↶; cuối cùng «Thôi chọn» | Chọn được một đoạn; thanh thao tác ghi «Đã chọn N việc»; mỗi thao tác có một thông báo kèm Hoàn tác, một lần ↶ trả lại cả nhóm; Xong, Xoá, Chuyển xong thì bỏ chọn; điện thoại: thanh nằm trên thanh điều hướng | |
| CV13 | Tab «Bảng tính»: sửa tên, ưu tiên, ước lượng «1h30», ngày bắt đầu, hạn ngay trong ô; bấm tiêu đề cột để xếp; lọc; đặt ngày bắt đầu sau hạn; mở một việc xem ô «Ngày bắt đầu» | Lưu ngay khi rời ô hoặc Enter, ↶ trả lại từng lần sửa; xếp xuôi rồi ngược; ngày bắt đầu sau hạn thì báo và không lưu; khung chi tiết có «Ngày bắt đầu» trên «Hạn chót» | |
| CV14 | Đặt ngày bắt đầu cho vài việc (Bảng tính), bật Mốc; mở tab «Dòng thời gian»; kéo một thanh, kéo đầu phải, kéo một chấm; chọn thanh bấm →; đổi thang Tuần ↔ Tháng; bấm ↶ | Thanh từ ngày bắt đầu tới hạn, chấm cho việc chỉ có hạn, nhóm theo mốc kèm hình thoi; kéo thả và phím mũi tên dời đúng số ngày, giữ giờ; mỗi lần có thông báo kèm Hoàn tác; bấm không kéo thì mở khung chi tiết | |
| CV15 | Mở một việc: không còn ô «Mô tả»; thêm vài bước, tick, sửa chữ; đóng rồi mở lại; sao chép việc; bấm ↶ sau khi sửa bước | Các bước giữ nguyên sau khi mở lại; bản sao có bước chưa tick; ↶ trả lại bước cũ; Không gian, Mốc, Sự kiện, Bộ thẻ cũng không còn ô mô tả | |
| CV16 | Ở một việc: «＋ Ghi chú mới», chưa gõ gì rồi «← Về việc»; lại «＋ Ghi chú mới», gõ tên; «Nối trên bản đồ», bấm một ghi chú để nối, bấm lại để bỏ nối, bấm ↶ ở thông báo; «Xong»; làm lại với một việc đã huỷ; mở một Mốc | Chưa gõ thì không có ghi chú nào; gõ tên thì ghi chú nối sẵn với việc; thanh «Đang nối» hiện đúng tên; việc đã huỷ vẫn nằm trên bản đồ khi nối; Mốc không có nút «Nối trên bản đồ» | |
| CV17 | Tính năng nhỏ «Mốc»: đọc gợi ý ở Cài đặt → Tính năng; mở tab Mốc khi chưa có mốc nào | Giải thích rõ Mốc là cột mốc có ngày đích, có ví dụ cụ thể | |
| CV18 | Danh sách: bấm vào một dòng việc; bấm «Hoàn tác» trên thông báo; bấm ✎ cuối dòng; bấm nhãn «x/y ▾» của việc có bước, tick vài bước, ☑ | ✎ sửa chữ một bước, bấm ↶, bấm nhãn lần nữa; tick hết rồi «Đánh dấu xong việc»; thử «Chọn nhiều»; thử trên điện thoại | Bấm dòng là tick xong, có thông báo kèm Hoàn tác, không mở khung; ✎ mở khung chỉnh sửa; các bước thả xuống ngay dưới dòng, rộng bằng cả khối, đẩy dòng dưới xuống, mặc định tick; ↶ trả đúng lần đổi trước; đang chọn nhiều thì bấm dòng là chọn | |
| CV19 | Không gian mới, bật Mốc (chưa có mốc nào): gõ một việc ở dòng thêm việc, ô «Mốc» → «＋ Thêm mốc…», thêm mốc rồi Enter; mở ✎ việc đó xem ô «Thuộc mốc»; sang Bảng; sang tab Mốc, mở mốc; bấm «Xem các mốc trên Dòng thời gian →» | Ô «Mốc» có ngay cả khi chưa có mốc; thêm xong mốc được chọn sẵn, việc gắn vào mốc; Bảng ghi tên mốc; tab Mốc không còn dải chấm, mỗi mốc ghi «còn N ngày» và x/y việc; khung của mốc chỉ có Ngày đích, Trạng thái, Ghi chú, Việc trong mốc | |
| CV20 | Khu Ghi chú: gõ «giao trinh» vào ô tìm (ghi chú có tên «Giáo trình…»); đổi ô «Nối với» sang «Chưa nối với gì», «Có nối với việc»; bấm nút dạng danh sách; mở một việc có ghi chú rồi bấm «Xem tất cả» | Tìm ra ghi chú dù thiếu dấu; thẻ ghi tên việc đã nối; lọc đúng; danh sách gọn một dòng một ghi chú; «Xem tất cả» mở khu Ghi chú có dòng «Ghi chú nối với «tên việc»» và ✕ bỏ lọc | |
| CV21 | Tạo ghi chú, dán link YouTube ở dòng «Nguồn»; xem video, bấm «Chèn mốc thời gian» ở giây khác nhau, bấm một mốc trong ghi chú; bấm A rồi B ở hai thời điểm | Tên video tự thành tiêu đề (nếu chưa đặt tên); mốc ⏱ m:ss chèn tại con trỏ; bấm mốc video nhảy tới đúng giây; đoạn A–B lặp, ✕ bỏ lặp | |
| CV22 | Ở một ghi chú: bôi đen một đoạn, bấm «Tạo thẻ», gõ Mặt trước, «Thêm thẻ» hai lần; vào khu Học tập xem bộ thẻ | Bộ thẻ mới tên theo ghi chú, có 2 thẻ, nối với ghi chú; ghi chú ghi số thẻ | |
| CV23 | Viết ghi chú nhắc tên một việc (gõ không dấu cũng được); bấm gợi ý «Có nhắc tới»; mở khung việc, bấm ▸ ở chip ghi chú | Gợi ý hiện, bấm thì nối và gợi ý biến mất; ▸ thả nội dung ghi chú xuống trong khung việc, «Mở ghi chú để sửa →» sang trang ghi chú | |
| CV24 | Khu Ghi chú: «Ghi chú từ mẫu» chọn «Biên bản họp»; bấm «Hôm nay» hai lần; viết ghi chú có 3 tiêu đề và một khối mã; mở «Mục lục»; ⋯ → «Tải về (.md)» | Mẫu điền sẵn tiêu đề kèm ngày và các mục; «Hôm nay» lần sau mở lại đúng ghi chú; mục lục cuộn tới tiêu đề; mã tô màu; tệp .md có dòng # tiêu đề | |
| CV25 | Không gian đang tắt Học tập: mở một ghi chú; vào Cài đặt Không gian → Tính năng bật Học tập rồi mở lại ghi chú đó | Khi tắt Học tập thì không có nút «Tạo thẻ»; bật lại thì nút hiện ở đầu trang ghi chú (GC-1) | |
| CV26 | Đưa một bộ thẻ vào Thùng rác rồi mở lại trang bộ thẻ đó | Hiện dòng «Bộ thẻ này đang ở Thùng rác. Khôi phục ở Thùng rác để dùng tiếp.», không có nút «Dán nhiều thẻ» hay ô thêm thẻ (HC-1) | |
| CV27 | Mở hộp «＋ Sự kiện»: gõ «Từ» thành 9:00; tự sửa «Đến» thành 11:30 rồi quay lại sửa «Từ» thành 10:00 | Lúc đầu «Đến» tự thành 10:00; sau khi tự sửa «Đến» rồi sửa «Từ» thì «Đến» vẫn giữ 11:30, không bị đè (TG-5) | |
| CV28 | Tạo một việc hạn hôm nay chỉ chọn ngày (không giờ) và một sự kiện lúc 14:00 hôm nay; mở Trang chủ, xem khối «Lịch» | Việc chỉ có ngày hiện «Cả ngày» và nằm trên sự kiện «14:00», không còn hiện «23:59» hay «00:00» (TQ-1) | |
| CV29 | Ở trang Không gian, gõ không dấu «do an» vào ô «Tìm Không gian»; rê chuột lên nút «Thêm nhanh», mở Cài đặt → Dữ liệu và Cài đặt Không gian → Chia sẻ | Tìm ra Không gian «Đồ án …»; các đoạn mô tả dùng «liên kết», «bộ thẻ và thẻ ôn», không còn chữ «tài liệu» hay «bài học đúc kết» (TQ-5) | |
| CV30 | Vào trang Bản đồ và thử gõ đường dẫn cũ `/graph?space=<mã>` trên thanh địa chỉ | Dòng phụ dưới tiêu đề Bản đồ ghi «Ghi chú, việc, sự kiện và bộ thẻ của Không gian. Mỗi đường là một liên kết bạn tự đặt.»; `/graph?space=<mã>` chuyển thẳng sang `/map?space=<mã>` (BD-2) | |
| CV31 | Mở ghi chú có khối mã (`const a = 12; // ghi chú`) rồi bật Giao diện «Tối» ở menu tài khoản | Chuỗi, số, từ khoá trong khối mã sáng rõ, dễ đọc trên nền tối và vẫn giữ màu rõ khi quay về nền sáng (KT-4) | |
| CV32 | Tạo sự kiện lặp hằng tuần (vd lớp học tới 20/12); bấm «Sau» qua 4 tuần tới, đổi sang Tháng và Lịch biểu; thử kéo lần dự kiến; bấm vào lần dự kiến rồi đổi giờ; mở Trang chủ xem «Lịch» ngày mai | Thấy đủ các lần dự kiến (mờ hơn, có ↻), không kéo được; bấm lần nào cũng mở đúng khung của chuỗi, đổi giờ thì các tuần sau đổi theo; Trang chủ ngày mai hiện sự kiện nếu trúng lịch (TG-1) | |
| CV33 | Vào Không gian bật Tập trung, chạy hoặc ghi một phiên không chọn việc và một phiên có chọn một việc; mở tab Tập trung rồi mở Báo cáo tuần lọc theo Không gian đó | Thẻ «Hôm nay» cộng đủ cả hai phiên («… phút», «2 phiên»); danh sách «Phiên hôm nay» hiện giờ bắt đầu–kết thúc, tên việc (bấm mở khung chi tiết) và «Không gắn mục»; Báo cáo tuần lọc theo Không gian tính đủ phút phiên không gắn mục (TG-4) | |
| CV34 | Vào tab Tập trung bấm «Bắt đầu», tải lại trang (F5); sau đó thử đặt đồng hồ ngắn/đợi hết giờ khi đóng tab rồi mở lại app, tải lại thêm lần nữa | Sau F5 đồng hồ vẫn đếm tiếp đúng số phút/giây; nếu hết giờ khi đóng tab thì lúc mở lại thấy «Đã ghi N phút tập trung», chuyển sang nghỉ nếu chưa quá 5 phút, và tải lại lần nữa không ghi trùng phiên (TG-2) | |
| CV35 | Trong Không gian bật Tập trung (và thử bật/tắt Học tập): mở tab Tập trung hoặc bảng đồng hồ trên thanh trên, bấm vào ô «Đang học / làm gì?» | Danh sách chia nhóm «Việc» (chỉ việc đang mở, hạn gần trước, không có Mốc hay việc đã xong), «Ghi chú», và «Bộ thẻ» (chỉ hiện khi bật Học tập); không có khoảng trắng thừa ở đầu tên (TG-3) | |
| CV36 | Vào Học tập → tab «Kiểm tra» (hoặc bấm «Kiểm tra bộ này» từ một bộ ≥ 2 thẻ): thử bộ 2 thẻ xem ô Trắc nghiệm; chạy bài Trắc nghiệm với bộ ≥ 4 thẻ; chạy bài Gõ đáp án và nhập thiếu dấu (vd «ha noi») → «Tính là sai» → «Làm lại câu sai» | Bộ < 4 đáp án khác nhau khoá «Trắc nghiệm»; trả lời trắc nghiệm/gõ thiếu dấu chấm đúng/gần đúng; kết quả hiện câu sai và «Làm lại câu sai» chạy lại đúng các thẻ sai; lịch ôn của thẻ không đổi (HC-2) | |
| CV37 | Ở trang một bộ thẻ (đang hoạt động): bấm nút `⋯` cạnh tên bộ, chọn «Chuyển sang Không gian» khác rồi chọn «Tạo bản sao ở» Không gian ban đầu; mở thử một bộ đang ở Thùng rác | Chuyển xong đường dẫn đổi sang `?space=<mới>`, thông báo có «Hoàn tác»; sao xong mở ngay bộ mới có đủ số thẻ với lịch mới; bộ trong Thùng rác không hiện nút `⋯` (HC-3) | |
| CV38 | Không gian bật Mốc có 1 mốc đã xong và 1 mốc đang mở có ngày đích kèm 1 việc chưa xong: mở Tổng quan Không gian | Khối Mốc chỉ hiện mốc đang mở, có «Ngày đích … · còn N ngày · 0/1 việc» và dòng cuối «1 mốc đã xong»; tab Mốc vẫn hoạt động như cũ (TQ-2) | |
| CV39 | Tổng quan Không gian có một việc quá hạn và một việc sắp tới trong khối «Việc tiếp theo»: bấm ô tick tròn cạnh việc rồi bấm «Hoàn tác» trên thông báo | Việc quá hạn hiện nhãn «Quá hạn» màu đỏ; bấm ô tick thì việc sang Xong và biến khỏi khối kèm thông báo Hoàn tác; bấm Hoàn tác thì việc quay lại (TQ-3) | |
| CV40 | Mở Tổng quan một Không gian có bật Học tập nhưng chưa có thẻ nào đến hạn; thử bật xong tắt Học tập rồi quay lại Tổng quan | Khi bật Học tập dù 0 thẻ đến hạn vẫn thấy khối «Học tập» ghi «Không có thẻ đến hạn», «0 bộ thẻ» và lối «Bộ thẻ →» sang tab Bộ thẻ; khi tắt Học tập thì khối ẩn đi (TQ-4) | |
| CV41 | Mở trang Bản đồ trên điện thoại thật (hoặc chế độ giả cảm ứng trên DevTools): chọn sẵn một mục, đặt một ngón kéo nền, rồi đặt hai ngón chụm/mở và nhấc dần từng ngón | Một ngón vẫn kéo được bản đồ; chụm hai ngón thì phóng/thu mượt quanh điểm giữa hai ngón và không làm mất mục đang chọn; nhấc bớt một ngón không bị nhảy kéo nền (BD-1) | |
| CV42 | Đăng nhập trên hai trình duyệt (hoặc tab ẩn danh): ở máy A vào Cài đặt → Bảo mật đổi mật khẩu rồi sang máy B tải lại; sau đó bấm «Đăng xuất khỏi mọi thiết bị» trên máy A | Máy A đổi mật khẩu xong giữ nguyên phiên (thao tác tiếp bình thường), sau khi tự đăng xuất thì đăng nhập lại được bằng mật khẩu mới; máy B bị đăng xuất về `/login?expired=1`; bấm «Đăng xuất khỏi mọi thiết bị» hỏi lại rồi đăng xuất cả máy hiện tại (CD-1) | |
| CV43 | Ở trang Đăng ký (hoặc Đổi mật khẩu / Đặt lại mật khẩu): gõ «12345678», «matkhau123», rồi «MatKhauMoi2026!» | Dưới ô mật khẩu hiện gợi ý «Ít nhất 8 ký tự, có cả chữ và số» và thanh độ mạnh đổi từ «Yếu» sang «Khá»/«Mạnh»; gửi «12345678» hay «matkhau123» bị máy chủ từ chối với câu lỗi tiếng Việt rõ ràng (CD-2) | |
| CV44 | Tạo một tài khoản thử nghiệm: vào Cài đặt → Bảo mật → mục «Xoá tài khoản», bấm «Tải dữ liệu trước», quay lại điền mật khẩu, tick xác nhận, bấm «Xoá tài khoản» rồi xác nhận trong hộp thoại; thử đăng nhập lại | Khi chưa điền đủ nút bị khoá; xác nhận xong chuyển về `/login?deleted=1` kèm thông báo «Tài khoản đã được xoá.»; đăng nhập lại bằng email cũ báo sai thông tin; tài khoản quản trị không thấy hoặc không tự xoá được (CD-3) | |
| CV45 | Cài đặt → Thông báo bật «Gửi nhắc tổng kết tuần qua email», kích hoạt quét sáng thứ Hai (hoặc kiểm trên log máy chủ / hộp thư SMTP nếu đã cấu hình) rồi mở chuông thông báo và bấm vào mục «Tổng kết tuần» | Sáng thứ Hai nhận đúng 1 thông báo «Tổng kết tuần» (và 1 thư nếu có SMTP / thấy log dev trên máy chủ), không gửi lặp trong ngày và không gửi vào ngày khác; bấm vào thông báo mở trang `/reports` (TN-1) | |
| CV46 | Vào Trang chủ (tầng ngoài): xem từng khối Hôm nay, Lịch 3 ngày, Không gian gần đây, Mới sửa gần đây, Tuần này, Học tập theo Không gian; bấm nút dời một việc quá hạn sang hôm nay | Việc gợi ý rõ, dời việc quá hạn một chạm có Hoàn tác; Lịch 3 ngày hiện việc chỉ có ngày ở đầu ngày với chữ «Cả ngày»; các Không gian gần đây và thẻ Học tập chỉ liệt kê Không gian đang bật Học tập | |
| CV47 | Mở các trang tầng ngoài Không gian, Tất cả việc (`/tasks`) và Lịch mọi Không gian (`/calendar`): tìm Không gian không dấu, lọc «Đã ghim» / «Công khai», ghim một Không gian, thêm việc từ ngoài vào một Không gian | Tìm và lọc Không gian đúng; Việc và Lịch ở ngoài có chip tên Không gian, bấm vào chip hoặc dòng mở đúng khung/Không gian (TQ-6) | |
| CV48 | Vào Báo cáo tuần (`/reports`): chuyển qua lại tuần này ↔ tuần trước, lọc theo một Không gian có phiên tập trung không gắn mục, bấm «Tóm tắt tuần» (nếu máy chủ có khoá AI) | Số việc xong, đúng hạn, lượt ôn, phút tập trung cập nhật theo tuần và Không gian (tính cả phiên không gắn mục theo TG-4); AI tóm tắt hiện hộp báo trước lần đầu và trả tóm tắt gọn (TQ-6) | |
| CV49 | Kiểm tra Đã ghim, Lưu trữ (`/archive`), Thùng rác (`/trash`) và trang Thông báo (`/notifications`): ghim rồi bỏ ghim một mục; đưa Không gian vào Lưu trữ rồi bỏ lưu trữ; xoá tạm một việc/ghi chú/bộ thẻ rồi vào Thùng rác khôi phục và xoá hẳn; mở Thông báo lọc Chưa đọc | Ghim hiện ở thanh bên và trang Đã ghim; Lưu trữ ẩn Không gian khỏi danh sách chính và khôi phục lại nguyên vẹn; Thùng rác ghi «còn N ngày», khôi phục được cả bộ thẻ, xoá hẳn hỏi xác nhận; Thông báo lọc đúng Chưa đọc / Chỉ Không gian này và đánh dấu đã đọc (TQ-6) | |
| CV50 | Mở Tổng quan một Không gian đã bật đủ Mốc, Thanh tiến độ, Tập trung, Học tập (và có mục tiêu, hạn, việc quá hạn, sự kiện lặp, ghi chú): rà tất cả các khối tóm tắt | Đầu trang có biểu tượng, tên, mục tiêu, thanh `x/y việc · z%`, hạn và nhãn «Công khai» nếu bật; Việc tiếp theo có ô tick «Xong «…»» và nhãn «Quá hạn»; Mốc chỉ hiện mốc mở kèm `x/y việc`, ngày đích, «N mốc đã xong»; Lịch sắp tới hiện cả lần lặp; Tập trung hiện phút; Học tập luôn hiện dù 0 thẻ đến hạn; Tuần này khớp Báo cáo (TQ-6) | |
| CV51 | Trên Tổng quan Không gian: bấm từng nút ＋ (`＋ Thêm việc`, `＋ Thêm mốc`, `＋ Sự kiện`, `＋ Ghi chú mới`) và từng liên kết «Xem tất cả →», «Xem lịch →», «Bấm giờ →», «Bộ thẻ →» | Mỗi nút ＋ mở đúng hộp thoại tạo mới gắn sẵn Không gian (riêng Ghi chú mở trang viết mới); các liên kết dẫn đúng khu và tab tương ứng trong cùng Không gian (TQ-6) | |
| CV52 | Vào Cài đặt Không gian → tab Chung và Tính năng: đổi tên, biểu tượng, màu, mục tiêu, hạn; lần lượt tắt rồi bật lại Mốc, Thanh tiến độ, Tập trung, Học tập | Tên và giao diện đầu trang/thanh bên đổi ngay; tắt tính năng nào thì tab, khối Tổng quan, nút đồng hồ trên thanh trên và nút «Tạo thẻ» (khi tắt Học tập) ẩn theo, bật lại hiện đầy đủ (TQ-6) | |
| CV53 | Vào Cài đặt Không gian → tab Chia sẻ và Lưu trữ & xoá: bật công khai rồi mở liên kết ở cửa sổ ẩn danh, sau đó tắt chia sẻ mở lại; thử Lưu trữ và đưa vào Thùng rác một Không gian nháp | Liên kết công khai chỉ xem được thông tin Không gian đó (không sửa được); tắt chia sẻ xong đường dẫn ẩn danh báo không còn chia sẻ; Lưu trữ chuyển Không gian sang `/archive`, Xoá chuyển sang `/trash` và khôi phục được (TQ-6) | |
| CV54 | Vào Cài đặt tài khoản (`/settings`) → các tab Tài khoản, Thông báo, Dữ liệu: đổi họ tên/ảnh; đổi giờ nhắc trước, giờ yên lặng, bật/tắt thông báo đẩy và email (gồm Tổng kết tuần); bấm Tải xuống dữ liệu (JSON) và thử Nhập ghi chú `.md` | Họ tên/ảnh cập nhật ở menu tài khoản; cài đặt thông báo lưu ngay; tệp JSON tải về có tên `tri-hanh-export-YYYY-MM-DD.json`; nhập `.md` tạo ghi chú (và thẻ nếu có `::`) vào đúng Không gian (TQ-6) | |
| CV55 | Vào Cài đặt tài khoản → tab Bảo mật và kiểm tra header bảo mật (DevTools F12 → tab Network hoặc `curl -I /login`): kiểm thanh độ mạnh, đổi mật khẩu, «Đăng xuất khỏi mọi thiết bị», «Xoá tài khoản» | Thanh độ mạnh cập nhật đúng; đổi mật khẩu giữ phiên hiện tại và thu hồi máy khác; đăng xuất mọi thiết bị hỏi lại rồi đăng xuất; xoá tài khoản chuyển về `/login?deleted=1`; phản hồi HTML có đủ 5 header bảo mật `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` (TQ-6) | |
| CV56 | Vào tab Tập trung, bấm thử tuỳ chọn «Âm báo» và tải lại trang; chạy phiên ngắn rồi chuyển sang tab trình duyệt khác chờ hết giờ, sau đó quay lại tab | Ô «Âm báo» mặc định bật và nhớ qua tải lại trang; lúc hết giờ phát tiếng «ting» nhẹ, tiêu đề tab đổi thành «⏰ Hết giờ · …» (kèm thông báo trình duyệt nếu đã cấp quyền trước đó), quay lại tab thì tiêu đề trở về như cũ (TG-6) | |
| CV57 | Mở một bộ thẻ có ít nhất 2 thẻ (gồm thẻ mặt sau nhiều dòng), bấm «Sao chép các thẻ»; sang một bộ khác mở «Dán nhiều thẻ» và dán kết quả vào; thử thêm trường hợp trình duyệt chặn quyền clipboard | Báo «Đã chép N thẻ. Dán được vào Quizlet, Anki hay bảng tính.»; dán vào bộ khác ra đủ thẻ với mặt trước và mặt sau cách nhau bằng Tab (xuống dòng bên trong thành khoảng trắng); nếu bị chặn clipboard thì mở hộp thoại chọn sẵn để tự chép bằng Ctrl+C (HC-4) | |
| CV58 | Mở Tổng quan một Không gian có ít nhất 2 mục đã nối với nhau và 1 mục chưa nối (kể cả khi bật/tắt Học tập); bấm «Mở bản đồ →» rồi đối chiếu dòng đếm trên Bản đồ | Khối «Bản đồ» luôn hiện trên Tổng quan, ghi đúng «N mục đã nối» và «M mục chưa nối với gì» (khớp số mục trên Bản đồ ở chế độ Đã nối / Tất cả); bấm «Mở bản đồ →» mở đúng `/map` của Không gian (BD-3) | |
| CV59 | Đăng nhập bằng tài khoản Quản trị (`/admin`): kiểm tra hàng của chính mình, tài khoản Admin khác và một tài khoản thường; bấm «Xoá» ở tài khoản thường, thử gõ sai email rồi gõ đúng email và bấm «Xoá vĩnh viễn»; mở tab «Nhật ký» | Chính mình và tài khoản Admin khác không có nút «Xoá»; hộp xác nhận khoá nút «Xoá vĩnh viễn» cho tới khi gõ đúng email; xoá xong tài khoản biến mất, đăng nhập lại không được và tab Nhật ký ghi «Xoá tài khoản — <email>» (CD-5) | |
| CV60 | Vào một Không gian có việc, ghi chú, sự kiện, bộ thẻ và thẻ ôn: bấm Ctrl+K (hoặc nút «Tìm» trên thanh trên / kính lúp trên điện thoại), gõ không dấu một tên có dấu (vd «giao trinh» hoặc chữ chỉ có ở mặt sau thẻ), dùng ↑ ↓ và Enter; mở một ghi chú và thử bấm Ctrl+K khi con trỏ đang trong trình soạn | Kết quả gom nhóm Việc · Ghi chú · Sự kiện · Bộ thẻ · Thẻ kèm đoạn trích giữ nguyên dấu; Enter mở đúng khung chi tiết việc/sự kiện, trang ghi chú hoặc bộ thẻ; bấm Ctrl+K khi đang gõ trong ô soạn thảo ghi chú không mở hộp tìm; tìm chuỗi không có kết quả hiện «Không tìm thấy gì cho «…»» (DC-1) | |
| CV61 | (QD-93 S-1) Mở Swagger `/api/docs` hoặc DevTools, gửi `PATCH /objects/<mã ghi chú>` với `url` là `javascript:alert(1)`; sau đó đặt nguồn bình thường cho một ghi chú, bật công khai Không gian và mở liên kết chia sẻ ở cửa sổ ẩn danh | API trả 400 «chỉ nhận liên kết bắt đầu bằng http:// hoặc https://»; liên kết bình thường vẫn bấm mở được ở trang ghi chú, Bản đồ, khung việc và trang chia sẻ | |
| CV62 | (QD-93 S-2) Mở Trợ lý AI: đính kèm một tệp Word `.docx` bình thường, một ảnh `.jpg`, rồi một tệp văn bản đổi đuôi thành `.png`; thử bấm đính kèm liên tục hơn 12 lần trong một phút | `.docx` và ảnh đọc được như trước; tệp giả ảnh bị báo «không phải ảnh PNG, JPG hoặc WEBP hợp lệ»; quá 12 lần/phút bị báo thử lại sau | |
| CV63 | (QD-93 S-7) Ở trang «Quên mật khẩu», nhập email có thật rồi gửi hai lần liền; đợi hơn 1 phút gửi lần nữa; nhập một email không có tài khoản | Cả ba lần đều cùng một thông báo; hộp thư (hoặc log máy chủ khi chưa có SMTP) chỉ nhận thư lần 1 và lần 3; email không có thật không nhận gì | |
| CV64 | (QD-93 S-4, S-8) Ở backend chạy `npx ts-node src/cli/create-admin.ts admin2@test.local --name "Admin 2"`, nhập mật khẩu hai lần, đăng nhập `/admin`; khoá rồi mở khoá một tài khoản thường đang đăng nhập ở cửa sổ khác | Script tạo được quản trị viên (mật khẩu yếu bị từ chối); tài khoản bị khoá văng ra đăng nhập; sau khi mở khoá phải đăng nhập lại mới dùng tiếp | |
| CV65 | (QD-94) Đăng ký tài khoản mới bằng giao diện; xem Trang chủ; mở log backend (chưa có SMTP) hoặc hộp thư, mở liên kết `/verify-email?token=…` ở một tab khác; quay lại tải lại Trang chủ và Cài đặt → Tài khoản | Trang chủ có thẻ «Xác thực email của bạn» (bấm «Gửi lại thư» ngay thì báo đợi 1 phút; «Để sau» ẩn thẻ); trang xác thực báo «Đã xác thực …», thanh địa chỉ không còn token; sau đó thẻ nhắc và dòng «Chưa xác thực» biến mất | |
| CV66 | (QD-94) Mở lại đúng liên kết xác thực vừa dùng; bật «Gửi bản tin buổi sáng qua email» cho một tài khoản chưa xác thực | Liên kết dùng lần hai báo «không hợp lệ hoặc đã hết hạn»; Cài đặt → Thông báo ghi «Thư qua email chỉ gửi tới địa chỉ đã xác thực» kèm nút gửi lại | |
| CV67 | (QD-95) Đặt `GOOGLE_CLIENT_ID` (xem QD-95 «Cách bật»), khởi động lại backend, mở trang Đăng nhập và Đăng ký; bấm nút Google bằng một tài khoản Google chưa có trong app | Có nút Google dưới dòng «hoặc»; đăng nhập xong vào thẳng Trang chủ, không có thẻ nhắc xác thực; Cài đặt → Tài khoản ghi «Đã liên kết với tài khoản Google», Bảo mật hiện «Đặt mật khẩu» | |
| CV68 | (QD-95) Với tài khoản chỉ có Google: bấm «Gửi thư đặt mật khẩu», đặt mật khẩu qua liên kết, đăng xuất rồi đăng nhập lại bằng email và mật khẩu | Thư tới đúng email; đăng nhập bằng mật khẩu được; Bảo mật đổi lại thành form «Đổi mật khẩu» | |
| CV69 | (QD-95) Đăng ký bằng email + mật khẩu một địa chỉ Gmail của bạn mà KHÔNG xác thực; sau đó bấm nút Google bằng chính Gmail đó | Vào được cùng tài khoản (dữ liệu cũ còn); mật khẩu cũ không đăng nhập được nữa; hộp thư nhận thư «đã được nối với Google» | |
| CV70 | (QD-95) Tài khoản chỉ có Google: Cài đặt → Bảo mật → Xoá tài khoản ngay sau khi đăng nhập (gõ lại email); thử thêm một tài khoản khác sau hơn 10 phút | Trong 10 phút xoá được; quá 10 phút báo «hãy đăng xuất rồi đăng nhập lại bằng Google» | |
| CV71 | (QD-96) Vào `/admin`, xoá một tài khoản thường: gõ đúng email nhưng nhập sai mật khẩu của mình; rồi nhập đúng | Sai mật khẩu báo «Mật khẩu không đúng», tài khoản chưa bị xoá, vẫn ở trang Quản trị; đúng thì xoá được, Nhật ký có DELETE_USER | |
| CV72 | (QD-97) Cài đặt → Bảo mật → «Bật xác thực hai lớp»: quét mã QR bằng Google Authenticator (hoặc Microsoft Authenticator) trên điện thoại, nhập mã 6 số; bấm «Tải về (.txt)» | Ứng dụng trên điện thoại thêm được tài khoản Orbit kèm email; bật xong thẻ ghi «Đang bật»; tệp `ma-khoi-phuc.txt` có 10 mã | |
| CV73 | (QD-97) Đăng xuất, đăng nhập lại bằng mật khẩu; nhập một mã sai, rồi mã đang hiện trong ứng dụng; nếu đã bật Google thì thử thêm nút Google | Sau mật khẩu hiện ô «Mã xác thực»; mã sai báo lỗi, không bị đưa về «phiên đăng nhập đã hết hạn»; mã đúng vào Trang chủ; đăng nhập Google cũng phải nhập mã | |
| CV74 | (QD-97) Đăng nhập bằng một mã khôi phục trong tệp đã tải; đăng xuất rồi dùng lại đúng mã đó | Lần đầu vào được; lần hai báo mã không đúng hoặc đã dùng | |
| CV75 | (QD-97) Đặt `ADMIN_REQUIRE_2FA=1` ở backend, khởi động lại; vào `/admin` bằng admin chưa bật xác thực hai lớp; bật rồi vào lại; cuối cùng tắt ở Cài đặt → Bảo mật | Chưa bật: danh sách và thống kê không tải được, dòng nhắc ở đầu trang chỉ tới Cài đặt → Bảo mật; bật xong dùng bình thường; tắt phải đúng cả mật khẩu và mã | |
| CV76 | (QD-98) Ở backend chạy `npm install` rồi `npm audit --omit=dev`; khởi động backend, đăng nhập bằng một tài khoản đã có từ trước | Không còn mức cao, nghiêm trọng (còn 7 mức trung bình thuộc `@nestjs/*`, `file-type`); tài khoản cũ đăng nhập được (băm mật khẩu cũ vẫn đúng) | |
| CV77 | (QD-98) Cài đặt → Dữ liệu → nhập vài tệp `.md` và một tệp `.zip` như thường; thử chọn cùng lúc nhiều tệp tổng hơn 25 MB | Nhập như trước; quá 25 MB báo «Tổng dung lượng tải lên tối đa 25 MB», không tạo ghi chú nào | |
| CV78 | (QD-98) Mở `http://localhost:3000/_next/image?url=%2Ficon.svg&w=64&q=75`; DevTools → Network xem header của Trang chủ; mở liên kết đặt lại mật khẩu trong thư rồi đặt mật khẩu mới | Đường dẫn ảnh trả 404; không có header `X-Powered-By`; thanh địa chỉ chỉ còn `/reset-password` mà vẫn đặt được mật khẩu | |
| CV79 | (QD-100) Cài đặt → Dữ liệu → nhập một tệp `.txt` soạn bằng Notepad (lưu một lần kiểu UTF-8, một lần kiểu UTF-16 LE); rồi một tệp `.zip` có cả `.md`, `.txt` và một ảnh | Mỗi tệp `.txt` thành một ghi chú, tiêu đề là tên tệp, tiếng Việt đúng dấu; trong zip chỉ `.md`, `.txt` được nhập, ảnh bị bỏ qua | |

