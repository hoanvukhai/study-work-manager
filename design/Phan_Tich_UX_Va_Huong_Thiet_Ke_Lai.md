# Phân tích trải nghiệm giao diện và hướng thiết kế lại

> Ngày: 01/11/2026 · Trạng thái: **đề xuất, chờ bạn duyệt** (chưa sửa mã)
> Bản mẫu bấm thử của hướng đề xuất: [`design/prototype/tri-hanh-giao-dien-moi.html`](prototype/tri-hanh-giao-dien-moi.html) (mở bằng trình duyệt)
> Ảnh hiện trạng dùng làm bằng chứng: [`design/exports/truoc-thiet-ke-lai/`](exports/truoc-thiet-ke-lai/)

---

## 0. Kết luận nhanh

1. **Cảm giác "rối" của bạn là đúng và có nguyên nhân rõ.** Màu sắc hay từng nút bấm không phải gốc rễ. Gốc rễ nằm ở **kiến trúc thông tin**, tức là cách chia trang, chia khối và đặt tên. Kiến trúc này được xây chồng qua 4 đợt:
   (1) app quản lý việc + ghi chú (Kanban, Lịch, Hộp nhận, Lưu trữ, Thùng rác),
   (2) ba trụ (Học tập, Bản đồ, Kế hoạch),
   (3) vòng Tri–Hành (Kho tri thức, Nhật ký bài học, Chờ đúc kết…),
   (4) các phần mở rộng (tệp, AI, đẩy, nhập, chia sẻ, nhóm).
   Mỗi đợt **thêm** trang hoặc khối mới, gần như **không bỏ** cái cũ.
2. **Hệ quả đo được:**
   - 11 mục điều hướng.
   - Trang Tổng quan có 14 khối, có việc hiện tới 3 lần.
   - Khung chi tiết có 9–11 phần với 2 kiểu lưu lẫn lộn.
   - Có 10 lối để tạo một mục.
   - Bài học hiện ở 6 nơi, cài đặt nằm ở 4 nơi.
   - Vòng Tri–Hành là điểm khác biệt của đề tài nhưng bị chia nhỏ khắp nơi, nên người dùng **không nhìn thấy vòng**.
3. **Khuyến nghị: xây lại lớp giao diện (hướng B)** quanh vòng Tri–Hành:
   - Chỉ còn 5 điểm đến: **Hôm nay · Việc · Ghi chú · Ôn tập · Đúc kết**, cộng danh sách Không gian.
   - Ghi chú thành **trang tài liệu riêng**. Việc mở **khung xem nhanh tự lưu**.
   - Chỉ còn **một ô "＋ Thêm"** để tạo mục.
4. **Không cần thiết kế lại CSDL.** Mô hình dữ liệu đang đúng với ý tưởng. Chỉ cần chỉnh nhỏ ở phần logic (tự thêm thẻ ôn, tick checklist, bỏ công tắc công cụ theo Không gian). Toàn bộ API và 448 test backend được giữ làm lưới an toàn.
5. **Ước lượng khoảng 12 ngày làm**, xong trước mốc đóng tính năng 30/11. Cách làm: xây trang mới song song, chuyển dần từng phần, xoá trang cũ ở bước cuối.

---

## 1. Cách phân tích

- Chạy app với dữ liệu mẫu và chụp **34 ảnh**:
  - mọi trang, ở máy tính (1440px) và điện thoại (390px);
  - khung chi tiết của cả 3 loại Việc / Ghi chú / Sự kiện;
  - hộp thoại tạo mục, tạo Không gian, bảng lệnh Ctrl+K và ô thêm nhanh.
- Đọc mã giao diện (24 trang, hơn 60 thành phần) và đếm các con số ở mục 2.
- So với tài liệu thiết kế ban đầu: [docs/08](../docs/08_UI_UX_Design.md) và [design/README](README.md) ("Kiến trúc Lần 3", triết lý *Obsidian × Google*), cùng [spec/05](../spec/05_Giao_Dien.md).
- Đánh giá theo các nguyên tắc dễ dùng phổ biến (10 nguyên tắc của Nielsen):
  - nhất quán;
  - nhận ra thay vì phải nhớ;
  - tối giản;
  - dùng ngôn ngữ của người dùng;
  - cho biết trạng thái hệ thống.

---

## 2. Hiện trạng bằng con số

| Chỉ số | Hiện tại | Ghi chú |
|---|---|---|
| Mục điều hướng cố định | **11** (+5 tiêu đề nhóm + danh sách Không gian) | Tổng quan, Bảng Kanban, Lịch trình, Hộp nhận · Học tập, Bản đồ tri thức, Kho tri thức · Báo cáo tuần, Nhật ký bài học · Kho lưu trữ, Thùng rác |
| Trang trong khu đã đăng nhập | **16** | gồm cả trang chỉ để chuyển hướng (`/unassigned`) |
| Khối trên trang Tổng quan | **14** (16 khi ở nhóm) | lời chào + tiến độ, làm quen, thêm nhanh, hôm nay làm gì, chờ đúc kết, thẻ đến lúc ôn, dở dang, 5 ô số, 2 thẻ dẫn tới Kanban/Lịch, không gian của bạn, công việc gần đây, hạn chót 7 ngày, mẹo |
| Số lần một việc hiện trên Tổng quan | **tới 3** | «Chạy cả hệ thống bằng docker compose»: *Hôm nay làm gì* + *Hạn chót 7 ngày* + *Công việc gần đây* |
| Lối tạo mục mới | **10** | nút Tạo mới/phím C · ô Thêm nhanh · ô Hộp nhận · Kanban (nút + "+" mỗi cột) · Lịch (nút + "+" mỗi ngày) · trang Không gian · Ctrl+K · 3 nút tạo việc từ ghi chú · "Ghi chú mới" trong khung Đúc kết · "Nhận" gợi ý xếp lịch |
| Kiểu giao diện tạo mục | **4** | hộp thoại biểu mẫu, ô gõ câu thường (phải học cú pháp `!cao @Đồ_án ~2h`), ô Hộp nhận có chip loại, hộp thoại tạo việc từ ghi chú |
| Phần trong khung chi tiết | **9** (ghi chú), **11** (việc) | mỗi phần là một hộp viền xếp dọc |
| Nơi hiện bài học | **6** | trong nội dung ghi chú, khối *Bài học*, khối *Vòng Tri–Hành* của việc, *Bài học tuần này*, *Nhật ký bài học*, chip ở *Kho tri thức* |
| Nơi chứa cài đặt | **4** | trang Hồ sơ (8 khối), cài đặt Không gian, nút ở Kanban, tuỳ chọn trong từng mục |
| `style={{…}}` viết thẳng trong mã | **389** | là nguồn gây lệch giao diện giữa các trang |
| File giao diện lớn nhất | 1.200 / 1.048 / 662 dòng | khung chi tiết / trang Không gian / Tổng quan |
| Ô ngày giờ dùng kiểu mặc định của trình duyệt | **16** | hiện kiểu Mỹ `11/03/2026 10:04 AM` (dễ đọc thành 11 tháng 3) |

---

## 3. Tám nguyên nhân gốc

### N1. Xây chồng theo đợt: chỉ thêm, không bớt

Giao diện ban đầu được thiết kế cho một app *quản lý việc và ghi chú*. Dấu vết của hướng cũ vẫn còn rõ:

| Bằng chứng | Ở đâu |
|---|---|
| Thẻ "Mẹo quản lý hiệu quả" vẫn dạy *"dùng nút 🔗 Liên kết để đính kèm tài liệu tham khảo vào từng bài tập"* (ý của thiết kế cũ) | Tổng quan |
| Hộp thoại tạo mới ghi *"Kiến trúc Hybrid Object — Độc lập và liên kết chéo linh hoạt"* (thuật ngữ trong báo cáo, không dành cho người dùng) | Tạo mới |
| Bảng lệnh Ctrl+K ghi tên cũ *"study-work-manager"* và hiện đường dẫn `/inbox`, `/kanban` | Ctrl+K |
| Nút **Huỷ / ✨ Tạo …** dùng lớp CSS cũ `btn-primary`, `btn-secondary` **đã không còn tồn tại** nên hiện như chữ thường | Tạo mục, Tạo Không gian ([ảnh](exports/truoc-thiet-ke-lai/05-hop-thoai-tao.png)) |
| Nhóm điều hướng LÀM / HỌC / ĐÚC KẾT chỉ là **nhãn dán lên các trang cũ**; chính spec/05 cũng mới làm tới mức đó | Sidebar |

### N2. Chia trang theo "công cụ" thay vì theo "việc người dùng cần làm"

- Mỗi trang ứng với một công cụ hoặc một loại dữ liệu:
  - Kanban chỉ có việc;
  - Lịch có việc có hạn và sự kiện;
  - Học tập gồm thẻ ôn, đồng hồ tập trung và biểu đồ;
  - Bản đồ chỉ có liên kết;
  - Kho tri thức có ghi chú và tài liệu.
- Vì vậy người dùng phải biết *công cụ nào đang chứa thứ mình cần*. Trong khi các câu hỏi thật của một sinh viên lại là:
  - *"Hôm nay làm gì?"* → cần xem Tổng quan + Lịch + Kanban.
  - *"Ghi chú môn X của tôi đâu, đã áp dụng tới đâu?"* → cần Kho tri thức + khung chi tiết + Không gian.
  - *"Tuần này học được gì?"* → cần Báo cáo tuần + Nhật ký bài học + Học tập.

### N3. Vòng Tri–Hành, điểm khác biệt của đề tài, bị xé nhỏ

Phần thuộc vòng lặp đang nằm ở **8 chỗ**:
- khối *Vòng Tri–Hành* (khung việc);
- *Áp dụng* + *Bài học* (khung ghi chú);
- *Chờ đúc kết* + *thẻ đến lúc ôn* (Tổng quan);
- thẻ vòng + *Đúc kết tuần* + *Bài học tuần này* (Báo cáo);
- Nhật ký bài học;
- chip ở Kho tri thức;
- bộ lọc ở Bản đồ;
- lăng kính ở Không gian.

Không màn nào cho thấy **cả vòng**. Vì thế phải có thẻ *"Làm quen với Tri Hành trong 30 giây"* để giải thích bằng chữ. Đây là dấu hiệu giao diện chưa tự nói được.

### N4. Cùng một dữ liệu hiện nhiều nơi, mỗi nơi một kiểu và một tên

- **Tổng quan** ([ảnh](exports/truoc-thiet-ke-lai/01-tong-quan.png)):
  - Có 4 danh sách việc (*Hôm nay làm gì*, *Tiếp tục dở dang*, *Hạn chót 7 ngày tới*, *Công việc gần đây*), cộng 5 ô số và thanh tiến độ lặp lại cùng một con số.
  - 2 thẻ dẫn tới Kanban và Lịch, cùng lưới *Không gian của bạn*, lặp lại đúng thanh bên.
- **Khung ghi chú** ([ảnh](exports/truoc-thiet-ke-lai/02-khung-ghi-chu.png)):
  - Khối *Áp dụng 2/3* và *Liên kết liên quan → "Được tạo từ mục này" ×3* là **cùng một dữ liệu**, gọi hai tên khác nhau.
  - Tương tự, *Bài học: rút ra từ Cài Docker Desktop* trùng với *Liên kết → "Rút ra từ" Cài Docker Desktop*.
  - Có hai nút tạo việc trong cùng một khung: *Tạo việc* và *＋ Tạo việc từ ghi chú*.
- **Khung việc** ([ảnh](exports/truoc-thiet-ke-lai/03-khung-viec.png)): *Vòng Tri–Hành: Sinh từ Docker cơ bản* trùng với *Liên kết: Sinh từ Docker cơ bản*.

### N5. Khung chi tiết là "biểu mẫu sửa bản ghi", chưa phải chỗ để làm việc

- Mọi loại mục mở cùng một ngăn kéo dài 1.200 dòng mã, với 9–11 phần xếp dọc, phần nào cũng có hộp viền.
- **Hai kiểu lưu lẫn lộn**:
  - tiêu đề, trạng thái, hạn và nội dung phải bấm **"Lưu thay đổi"**;
  - Không gian, liên kết, nhãn, tệp, người được giao và bình luận thì **lưu ngay**.
  - Trong khi đó, kéo thẻ ở Kanban hay tick ô ở danh sách cũng lưu ngay. Người dùng không chắc thay đổi của mình đã được lưu chưa.
- **Ghi chú**, trái tim của phần "Tri", chỉ là một ô văn bản nhỏ trong ngăn kéo. Muốn xem hay sửa phải bấm chuyển *Soạn/Xem*.
- Checklist lộ trình trong ghi chú vẫn **để trống cả 3 ô** dù khối Áp dụng báo *2/3 đã xong* (chức năng A1b chưa làm).
- Thẻ ôn phải bấm **"Đồng bộ thẻ ôn tập"** bằng tay. Viết `Hỏi :: Đáp` xong mà thẻ chưa có thì người dùng sẽ tưởng là lỗi.

### N6. Lộ khái niệm kỹ thuật và từ ngữ không thống nhất

- **Lộ khái niệm kỹ thuật:**
  - "Kiến trúc Hybrid Object", "Unassigned";
  - ô chọn **6 loại liên kết** (Liên quan đến, Phụ thuộc vào, Tham chiếu tài liệu, Mục cha của, Sinh từ, Rút ra từ);
  - đường dẫn `/inbox` hiện trong Ctrl+K;
  - cú pháp `!cao @Đồ_án ~2h` phải học thuộc: gõ thử *"#Đồ án 90p"* thì hệ thống không hiểu;
  - "Nhắc đúc kết khi xong: Tự động".
- **Một khái niệm, nhiều tên:**

| Khái niệm | Các tên đang dùng |
|---|---|
| Việc | Công việc · Việc · Nhiệm vụ (trong thông báo) |
| Tài liệu | Tài liệu · Tham khảo (Hộp nhận) |
| Mục không thuộc Không gian | Hộp nhận · Không gán · Unassigned |
| Bài học | Đúc kết · Bài học · Rút kinh nghiệm · Rút ra từ |
| Lịch | Lịch · Lịch trình |
| Chữ "Kho" | Kho tri thức (ghi chú) · Kho lưu trữ (mục cất đi) · Kho dữ liệu (nhóm menu): 3 nghĩa khác nhau |
| Chữ "Ghi chú" | loại mục *Ghi chú* **và** ô *Nội dung / Ghi chú* có trong mọi mục |

### N7. Hình thức không nhất quán

- 389 chỗ `style` viết thẳng; 2 hệ nút (thành phần `Button` và lớp CSS cũ đã mất); 3 kiểu cửa sổ (Dialog chung, 2 hộp thoại tự viết riêng, ngăn kéo).
- Ngày giờ hiện kiểu Mỹ, ví dụ `10/31/2026 02:00 PM` hay `11:00 PM`.
- Bài học hiển thị trong hộp **trông như ô nhập** ([ảnh](exports/truoc-thiet-ke-lai/09-nhat-ky-bai-hoc.png)), nên người dùng tưởng sửa được.
- Mỗi dòng ở trang Không gian **luôn hiện 6 nút biểu tượng** (ghim, lên, xuống, liên kết, sửa, xoá) ([ảnh](exports/truoc-thiet-ke-lai/04-khong-gian.png)). Bản xem trước ghi chú hiện **Markdown thô** (`## Lộ trình - [ ] Cài Docker…`).
- Công tắc công cụ theo từng Không gian (Kanban / Lịch / Tiến độ / Đúc kết) làm mỗi Không gian một kiểu khác nhau, ví dụ *Học Docker* không có nút Lịch.
- Sự kiện vẫn có ô "Độ ưu tiên".

### N8. Bản điện thoại chỉ là bản máy tính thu nhỏ

- Trang Tổng quan dài khoảng 3,5 màn hình ([ảnh](exports/truoc-thiet-ke-lai/08-dien-thoai-tong-quan.png)). Phần *"Hôm nay làm gì?"* nằm dưới lời chào, thẻ làm quen và ô thêm nhanh.
- Thanh dưới có Kanban, Lịch trình, Học tập, Hộp nhận nhưng **không có Ghi chú hay Đúc kết**: hai nửa của vòng lặp vắng mặt.
- Khung chi tiết là một biểu mẫu rất dài trên màn hình nhỏ.

---

## 4. Lỗi cụ thể tìm thấy khi rà (sửa được ngay dù chọn hướng nào)

| Mã | Lỗi | Ở đâu |
|---|---|---|
| U-01 | Nút **Huỷ / ✨ Tạo …** không có kiểu vì dùng lớp CSS đã mất | `CreateObjectModal`, `CreateSpaceModal` |
| U-02 | Ngày giờ hiện kiểu Mỹ `mm/dd/yyyy` và 12 giờ AM/PM | 16 ô: khung chi tiết, tạo mới, Nhật ký bài học, giờ yên lặng… |
| U-03 | Một hạn chót sinh **hai** thông báo ("Sắp đến hạn" + "Nhắc nhở hạn chót") | dữ liệu mẫu `prisma/seed.ts` tạo thêm thông báo kiểu cũ |
| U-04 | Câu chữ của hướng cũ và thuật ngữ kỹ thuật (Mẹo, "Hybrid Object", "Unassigned", "study-work-manager") | Tổng quan, Tạo mới, Ctrl+K |
| U-05 | Bản xem trước ghi chú hiện Markdown thô | danh sách ở trang Không gian |
| U-06 | Checklist trong ghi chú không tự tick khi việc sinh ra đã xong (A1b) | khung ghi chú |
| U-07 | Đang tải mà Tổng quan đã hiện "0% · Đã làm 0/0 việc" (sai) thay vì khung chờ | Tổng quan (máy tính và điện thoại) |
| U-08 | Sự kiện có "Độ ưu tiên" | khung sự kiện |
| U-09 | Bài học hiển thị trong hộp giống ô nhập | Báo cáo tuần, Nhật ký bài học |
| U-10 | Thẻ ôn không tự cập nhật khi lưu ghi chú | khung ghi chú |

---

## 5. Có cần thiết kế lại CSDL không? → **Không**

Rà từng thành phần dữ liệu và hỏi: *nó có phải nguyên nhân gây rối không?*

| Thành phần | Có gây rối? | Quyết định |
|---|---|---|
| Bảng `objects` chung cho 4 loại (Hybrid Object) | **Không.** Chính nhờ nó mà một mục xem được ở nhiều nơi và đổi được loại | Giữ |
| 4 loại Việc / Sự kiện / Ghi chú / Tài liệu | Ít. Chỗ rối là giao diện bày cả 4 loại ngang hàng | Giữ. Giao diện gom thành **2 họ**: *Hành* (Việc, Sự kiện) và *Tri* (Ghi chú, Tài liệu) |
| `object_relations` với 6 loại | Rối **khi bắt người dùng tự chọn loại** | Giữ bảng. Giao diện bỏ ô "chọn loại liên kết"; mỗi loại hiện thành một phần có tên tự nhiên: *Việc con*, *Chờ việc*, *Từ ghi chú*, *Đã áp dụng*, *Bài học*, *Nhắc tới* |
| Không gian quan hệ nhiều–nhiều | Hơi | Giữ. Giao diện coi Không gian đầu tiên là "nhà" của mục, các nơi khác hiện là "cũng ở" |
| `reflections` + bài học chép vào ghi chú | Có thể lệch nhau khi sửa ghi chú | Giữ và **nói rõ ý nghĩa**: *ghi chú = kiến thức hiện tại (được phép sửa)*, *nhật ký = lịch sử lúc rút ra*. Hai thứ khác nhau là đúng |
| `flashcards` sinh từ dòng `::` | Rối vì phải đồng bộ bằng tay | Giữ bảng. Đổi logic: **tự thêm** thẻ mới khi lưu; chỉ **hỏi lại** khi sắp xoá thẻ đã có lịch sử ôn |
| `spaces.settings` (công tắc công cụ) | Có | Bỏ dùng ở giao diện (không cần migration) |
| `priority` của Sự kiện | Ít | Ẩn ở giao diện |

**Lý do không đập CSDL:**
- Mô hình đang khớp với ý tưởng của đề tài.
- 21 bảng, các ràng buộc CHECK và 448 test backend đang bảo vệ nó.
- Đổi CSDL kéo theo đổi API, test, spec và báo cáo, tốn thêm ít nhất 1 tuần, mà người dùng gần như không thấy khác biệt nào trên màn hình.

Cái người dùng cảm nhận là **giao diện**, nên sửa đúng ở giao diện.

---

## 6. Ba hướng đi

| | **A. Dọn tại chỗ** | **B. Xây lại lớp giao diện** ✅ khuyến nghị | **C. B + đổi CSDL** |
|---|---|---|---|
| Làm gì | Sửa 10 lỗi ở mục 4; bớt khối trùng ở Tổng quan; thống nhất từ ngữ; ẩn bớt nút | Điều hướng mới 5 mục; trang *Hôm nay*; trang *Việc* gộp Kanban + Lịch; **trang ghi chú riêng**; khung việc tự lưu; **một ô Thêm**; Không gian chia thẻ; gom Cài đặt; thiết kế riêng cho điện thoại | Như B, thêm: gộp Tài liệu vào Ghi chú, tách bài học khỏi nội dung ghi chú, mỗi mục chỉ thuộc một Không gian |
| Thời gian | 3–4 ngày | **~12 ngày** | 18–20 ngày |
| Backend / test | Giữ 100% | Giữ gần 100% (thêm 2–3 điểm nhỏ, mục 7.6) | Sửa nhiều |
| Hết rối? | Đỡ khoảng 30%, vẫn là một tập hợp công cụ | **Có**: mỗi khái niệm một chỗ, vòng lặp thành xương sống | Như B, thêm chút gọn về khái niệm |
| Rủi ro | Thấp | Trung bình (đã có kế hoạch chuyển dần, mục 8) | Cao (khó kịp 30/11) |
| Giá trị cho báo cáo | Ít điểm để trình bày | Câu chuyện *đánh giá → thiết kế lại → kiểm thử* rất hợp cho chương Thiết kế và chương Đánh giá | — |

---

## 7. Hướng đề xuất chi tiết (B)

### 7.1 Bảy nguyên tắc thiết kế (dùng để quyết định mọi chi tiết, và để viết vào báo cáo)

1. **Mỗi khái niệm một chỗ.** Một dữ liệu chỉ có một nơi chính để xem và sửa; nơi khác chỉ dẫn tới đó.
2. **Vòng Tri–Hành là xương sống.** Điều hướng đi theo vòng: *Ghi chú (Tri) → Việc (Hành) → Đúc kết → Ôn tập*.
3. **Màn nào cũng trả lời "làm gì tiếp theo?"** Chỉ giữ khối dẫn tới hành động; bỏ khối trang trí (lời chào to, ô số, mẹo).
4. **Ghi chú là tài liệu, việc là thẻ.** Ghi chú mở thành trang đầy đủ để đọc và viết. Việc mở khung xem nhanh gọn.
5. **Hiện dần.** Mới vào thì chỉ thấy phần cần dùng; lặp lại, người được giao, nhắc đúc kết… nằm sau nút "＋ Thuộc tính".
6. **Dùng lời của người dùng, không dùng lời của CSDL.** Không hiện tên loại liên kết, không có tiếng Anh, không có thuật ngữ kỹ thuật.
7. **Một bộ thành phần, một kiểu ngày giờ, tự lưu ở mọi nơi.** Ngày giờ luôn dạng `T3 03/11 · 10:04`; mọi thay đổi tự lưu và hiện "Đã lưu".

### 7.2 Điều hướng mới

```
┌──────────────────────┐
│ TH  Tri Hành         │
│ ＋ Thêm        (C)   │   ← một nút tạo duy nhất
│──────────────────────│
│ ☀  Hôm nay        3  │   ← việc hôm nay + chờ đúc kết + thẻ đến hạn
│ ✓  Việc              │   ← Danh sách | Bảng | Lịch  (gộp Kanban + Lịch trình + Hộp nhận)
│ ✎  Ghi chú           │   ← Thẻ | Bản đồ             (gộp Kho tri thức + Bản đồ tri thức)
│ ↻  Ôn tập         5  │   ← chỉ còn phiên ôn và chuỗi ngày học
│ ✦  Đúc kết        1  │   ← Tuần này | Nhật ký       (gộp Báo cáo tuần + Nhật ký bài học)
│──────────────────────│
│ KHÔNG GIAN        ＋ │
│ 🎓 Đồ án tốt nghiệp  │
│ 💼 Việc Freelance    │
│ 🐳 Học Docker        │
│──────────────────────│
│ ⚙  Cài đặt           │   ← tài khoản, thông báo, kết nối, dữ liệu (lưu trữ, thùng rác, xuất/nhập)
└──────────────────────┘

Điện thoại:  [ Hôm nay ] [ Việc ] [ ＋ ] [ Ghi chú ] [ Đúc kết ]
```

**Trang cũ chuyển đi đâu**

| Hiện tại | Mới |
|---|---|
| Tổng quan (14 khối) | **Hôm nay** (4 khối, đều dẫn tới hành động) |
| Bảng Kanban · Lịch trình | **Việc** → chế độ *Bảng*, *Lịch* |
| Hộp nhận | **Việc / Ghi chú** → bộ lọc *Chưa xếp* (có số đếm) |
| Học tập (ôn thẻ + đồng hồ + biểu đồ) | **Ôn tập** (chỉ ôn). Đồng hồ tập trung thành nút **▶ Tập trung** ngay trong việc |
| Kho tri thức · Bản đồ tri thức | **Ghi chú** → chế độ *Thẻ*, *Bản đồ* |
| Báo cáo tuần · Nhật ký bài học | **Đúc kết** → thẻ *Tuần này*, *Nhật ký* |
| Kho lưu trữ · Thùng rác | **Cài đặt → Dữ liệu** |
| Hồ sơ & Bảo mật (8 khối trên một trang dài) | **Cài đặt**: Tài khoản · Thông báo · Kết nối · Dữ liệu · Bảo mật |
| Trang Không gian (4 chế độ + lăng kính + 6 nút mỗi dòng) | **Không gian**: Tổng quan · Việc · Ghi chú · Hoạt động |
| Một ngăn kéo chung cho mọi loại | Việc / Sự kiện → **khung xem nhanh**; Ghi chú / Tài liệu → **trang riêng** |
| Hộp thoại Tạo mới + ô Thêm nhanh + ô Hộp nhận + lệnh Ctrl+K | **＋ Thêm** (một ô, tự nhận ngày, Không gian, ưu tiên; bấm chip để chỉnh) |

**Sau thiết kế lại (mục tiêu đo được):**
- 11 → **5** mục điều hướng;
- 14 → **4** khối trang chính;
- 10 → **2** lối tạo mục (*＋ Thêm* và dấu *＋* theo ngữ cảnh: cột Bảng, ngày ở Lịch, ghi chú);
- 2 → **1** kiểu lưu;
- 6 → **2** nơi đọc bài học (trong ghi chú và trang Đúc kết);
- 4 → **1** nơi cài đặt.

### 7.3 Các màn hình chính (khung dây)

**① Hôm nay**: trả lời "hôm nay làm gì, học gì, cần đúc kết gì".

```
Chủ nhật, 01/11 · Chào Hoàn                                         [ ＋ Thêm ]
┌ Việc hôm nay (4) ─────────────────────────────┐ ┌ Chờ đúc kết (1) ──────────────┐
│ ○ Khởi tạo Prisma Schema      mai 10:04 · 3h  │ │ ✓ Viết Dockerfile cho backend │
│   Đang làm · mở khoá 1 việc                   │ │   xong hôm qua     [Đúc kết]  │
│ ○ Chạy cả hệ thống bằng docker compose  T3   │ ├ Ôn tập ───────────────────────┤
│   từ «Docker cơ bản» · 2 thẻ nên ôn trước     │ │ 5 thẻ đến hạn · ~3 phút       │
│ ○ Vẽ lại ERD                          T6     │ │ [ Ôn ngay ]                   │
│ ○ Chạy migration và seed              —      │ ├ Đang áp dụng ─────────────────┤
│ 🔒 Viết module Space  chờ «Khởi tạo Prisma…» │ │ Docker cơ bản      ▓▓▓▓░ 2/3  │
├ Lịch hôm nay ─────────────────────────────────┤ │ Góp ý của thầy     ░░░░░ 0/1  │
│ 14:00–15:00  Họp GVHD                          │ └───────────────────────────────┘
└────────────────────────────────────────────────┘
Tuần này: 2 việc xong · 2 bài học · đúc kết 67%                     Xem Đúc kết →
```

- **Bỏ:** lời chào to, ô số, 2 thẻ dẫn đường, lưới Không gian, công việc gần đây, mẹo; *hạn chót 7 ngày* gộp vào *Việc hôm nay* (nhóm "Sắp tới").
- **Người mới** (chưa có dữ liệu): trang hiện 3 bước *Bắt đầu*, kèm nút tạo Không gian mẫu.

**② Khung xem nhanh của Việc**: mở bên phải, **tự lưu**.

```
┌──────────────────────────────────────────────────────┐
│ ○  Chạy cả hệ thống bằng docker compose        ⋯  ✕ │
│ ↳ Từ ghi chú «Docker cơ bản»: "Chạy cả hệ thống…"   │  ← biết vì sao có việc này
│   [ Ôn nhanh 2 thẻ trước khi làm ]                   │
│──────────────────────────────────────────────────────│
│ Trạng thái   ( Cần làm | Đang làm | Xong )           │
│ Hạn          T3 03/11 · 10:04   còn 2 ngày           │
│ Ước lượng    1 giờ 30 phút                           │
│ Ưu tiên      Cao                                     │
│ Không gian   🐳 Học Docker                           │
│ ＋ Thuộc tính (lặp lại, người được giao, nhắc đúc kết)│
│──────────────────────────────────────────────────────│
│ Ghi chép khi làm …                                   │
│ ▸ Chờ việc: «Viết Dockerfile cho backend» ✓          │
│ ▸ Tệp (0)   ▸ Bình luận (0)                          │
│──────────────────────────────────────────────────────│
│ [ ▶ Tập trung 25′ ]               [ ✓ Xong & đúc kết ]│
│ Đã lưu                                               │
└──────────────────────────────────────────────────────┘
```

**③ Trang Ghi chú**: trang đầy đủ, chỗ diễn ra phần "Tri".

```
Ghi chú › 🐳 Học Docker                                         Đã lưu   ⋯
Docker cơ bản
──────────────────────────────────────────────┬───────────────────────────────
Docker đóng gói ứng dụng cùng môi trường…      │ VÒNG TRI–HÀNH
                                               │ Áp dụng      ▓▓▓▓▓▓░░  2/3
## Lộ trình                                    │  ✓ Cài Docker Desktop
☑ Cài Docker Desktop        → ✓ đã làm         │  ✓ Viết Dockerfile
☑ Viết Dockerfile           → ✓ đã làm         │  ○ Chạy cả hệ thống  T3
☐ Chạy cả hệ thống…         → ○ hạn T3         │  [ ＋ Tạo việc ]
                                               │ Bài học      1 lần đúc kết
## Ghi nhớ                                     │  30/10 · từ «Cài Docker…»
Image khác container…? :: …                    │ Thẻ ôn       2 thẻ · 2 đến hạn
                                               │  [ Ôn 2 thẻ ]
## Bài học thực hành                           │ Nhắc tới     2 ghi chú
### 30/10 · Từ việc: Cài Docker Desktop        │ Tệp          0
Trên Windows phải bật WSL 2…                   │
     (bôi đen một dòng → nổi nút [＋ Tạo việc]) │
──────────────────────────────────────────────┴───────────────────────────────
```

- Checklist tự tick theo việc đã sinh, và hiện chip trạng thái ngay trên dòng (A1b).
- Thẻ ôn tự cập nhật khi lưu; chỉ hỏi khi sắp xoá thẻ đã có lịch sử ôn.
- Cột phải là **chỗ duy nhất** thể hiện quan hệ của ghi chú, không còn "Liên kết liên quan" lặp lại.

**④ Việc**: một trang, ba cách xem.

```
Việc                 [ Danh sách | Bảng | Lịch ]   Không gian ▾   Lọc ▾   [ ＋ Thêm việc ]
Quá hạn (0)
Hôm nay (1)      ○ Khởi tạo Prisma Schema …                 mai 10:04   🎓  Khẩn cấp
Tuần này (3)     ○ Chạy cả hệ thống …                       T3          🐳  Cao
                 ○ Vẽ lại ERD                               T6          🎓
Chưa có hạn (1)  ○ Chạy migration và seed                               🎓
Xong gần đây ▸
```

Chế độ *Bảng* (Kanban) và *Lịch* dùng chung bộ lọc. Trang Không gian dùng lại đúng thành phần này, chỉ khác là đã lọc sẵn theo Không gian.

**⑤ Không gian**: như một trang dự án hoặc môn học.

```
🐳 Học Docker   Mục tiêu: chạy được cả hệ thống bằng docker compose · 67% ▓▓▓▓░  👥 Chia sẻ  ⋯
[ Tổng quan ]  [ Việc 3 ]  [ Ghi chú 1 ]  [ Hoạt động ]
Tổng quan:  Việc tiếp theo · Ghi chú chính (Docker cơ bản 2/3) · Bài học gần đây · Thành viên
```

- Bỏ công tắc công cụ theo Không gian: Không gian nào cũng có đủ các thẻ.
- Bỏ 6 nút luôn hiện trên mỗi dòng; thay bằng menu ⋯ (máy tính: hiện khi rê chuột).

**⑥ Đúc kết**: gộp Báo cáo tuần và Nhật ký bài học.

```
Đúc kết                                    [ Tuần này | Nhật ký ]     ‹ 26/10 – 01/11 ›
Vòng tuần này:  67% việc đáng rút kinh nghiệm đã đúc kết · 2 bài học → 2 ghi chú · 4 việc từ ghi chú (2 xong)
Chờ đúc kết (1)   ✓ Viết Dockerfile cho backend · xong hôm qua          [ Đúc kết ] [ Bỏ qua ]
Bài học tuần này  31/10 · Họp GVHD → «Góp ý của thầy»: Thầy muốn thấy số liệu thật…
                  30/10 · Cài Docker Desktop → «Docker cơ bản»: Trên Windows phải bật WSL 2…
Số liệu tuần      Việc xong 2 · Lượt ôn 0 · Tập trung 0 phút · Ngày có học 0/7
```

**⑦ ＋ Thêm**: một ô duy nhất (nút ở thanh bên hoặc phím C).

```
┌──────────────────────────────────────────────────────────┐
│ ( Việc ) ( Ghi chú ) ( Sự kiện ) ( Tài liệu )             │
│ Nộp chương 2 thứ 6 17h                                    │
│ Hiểu là:  📅 T6 06/11 · 17:00 ▾   📁 Đồ án tốt nghiệp ▾   ! Ưu tiên ▾ │
│ ＋ Mô tả, ước lượng…                           [ Thêm ↵ ] │
└──────────────────────────────────────────────────────────┘
```

Câu thường vẫn được phân tích như hiện nay, nhưng kết quả hiện thành **chip bấm chỉnh được**, nên người dùng không cần học cú pháp. Cú pháp `!cao @… ~2h` vẫn dùng được như một cách gõ tắt.

**⑧ Ôn tập · Cài đặt · Điện thoại**
- *Ôn tập:* chỉ còn phiên ôn (thẻ, nút Nhớ / Quên) và chuỗi ngày học. Thẻ nào gắn với việc sắp tới thì ưu tiên ôn trước, như hiện nay.
- *Cài đặt:* 5 thẻ. Kho lưu trữ, Thùng rác, Xuất dữ liệu, Nhập Markdown nằm trong *Dữ liệu*.
- *Điện thoại:* thanh dưới `Hôm nay · Việc · ＋ · Ghi chú · Đúc kết`. Khung việc mở thành tấm trượt từ dưới lên; trang ghi chú hiện toàn màn hình, cột *Vòng Tri–Hành* chuyển xuống cuối trang.

### 7.4 Hệ thống thiết kế

| Hạng mục | Quy ước |
|---|---|
| Phông chữ | **Be Vietnam Pro** (thiết kế riêng cho tiếng Việt, dấu rõ). Dự phòng: Inter, hệ thống |
| Màu | 1 màu chính (xanh). Màu ngữ nghĩa: thành công, cảnh báo, nguy hiểm. Màu 4 loại mục (Việc xanh, Ghi chú cam, Sự kiện lục, Tài liệu tím) **chỉ dùng cho biểu tượng nhỏ**, không tô nền |
| Thành phần dùng chung | Button, IconButton, TextField, Select, **DateTimeField** (`dd/mm/yyyy`, 24 giờ), Popover, Menu, Tabs, Sheet (khung trượt), PropertyRow, Chip, EmptyState, Toast |
| Quy tắc | Tối đa 2 nhãn mỗi dòng. Nút phụ ẩn trong ⋯ hoặc hiện khi rê chuột. Không dùng `style` viết thẳng. Hộp viền chỉ dùng để gom nhóm |
| Thời gian | Kiểu `T3 03/11 · 10:04`; gần thì dùng lời: *hôm nay*, *mai*, *còn 2 ngày*, *quá hạn 1 ngày* |
| Lưu | Tự lưu ở mọi nơi; góc khung hiện `Đang lưu… / Đã lưu`. Thao tác xoá có nút *Hoàn tác* |
| Từ ngữ | Một bảng từ chuẩn: **Việc · Sự kiện · Ghi chú · Tài liệu · Không gian · Đúc kết · Bài học · Thẻ ôn · Chưa xếp · Lưu trữ · Thùng rác** |

### 7.5 Bản đồ phần mã

- **Giữ (tái dùng logic):**
  - `KanbanBoard`, `WeeklyCalendar`, `GraphView`;
  - `ReflectDialog`, `SpawnDialog`, `ReviewSession`;
  - các hook `use*` và `lib/*-api.ts`;
  - `ReflectionProvider`, `Toast`, `CommandPalette` (chỉ sửa câu chữ).
- **Viết mới:**
  - khung ứng dụng (`AppShell`, `Sidebar`, `MobileNav`);
  - các trang `/` (Hôm nay), `/tasks`, `/notes`, `/notes/[id]`, `/reflect`, `/review`, `/settings`;
  - `TaskPanel` (thay `ObjectDetailDrawer` cho việc và sự kiện);
  - `NotePage` + `LoopRail`;
  - `CaptureBox` (thay `CreateObjectModal`, `QuickAddBar`, ô Hộp nhận);
  - `SpaceHub`;
  - bộ thành phần ở mục 7.4.
- **Xoá ở bước cuối:** các trang và thành phần cũ đã được thay. Đường dẫn cũ chuyển hướng sang trang mới (ví dụ `/kanban` → `/tasks?view=board`), để liên kết trong thông báo và email cũ vẫn mở được.

### 7.6 Backend cần thêm hoặc chỉnh (đều nhỏ)

1. Tự thêm thẻ ôn khi lưu ghi chú; trả về danh sách thẻ *sắp bị xoá* để giao diện hỏi lại.
2. A1b: tick hoặc bỏ tick dòng `- [ ]` khi việc sinh từ dòng đó đổi trạng thái (đã có trong spec/06).
3. *(Tuỳ chọn)* `GET /home`: gộp dữ liệu trang Hôm nay vào một lần gọi (hiện cần khoảng 6 truy vấn).
4. Sửa dữ liệu mẫu để không tạo thông báo trùng (U-03).

Không cần migration CSDL.

---

## 8. Kế hoạch thực hiện (nếu chọn B)

| Giai đoạn | Nội dung | Ngày |
|---|---|---|
| 0 | Sửa nhanh U-01…U-10 trên giao diện cũ (dù sao cũng cần) | 0,5 |
| 1 | Nền: font, token màu, bộ thành phần, `DateTimeField` tiếng Việt, khung ứng dụng mới với 5 mục (trang cũ vẫn mở được) | 2 |
| 2 | Trang **Việc** (Danh sách / Bảng / Lịch) + **TaskPanel** tự lưu + **＋ Thêm** | 3 |
| 3 | Trang **Ghi chú** (Thẻ / Bản đồ) + **trang ghi chú riêng** (cột Vòng Tri–Hành, bôi đen để tạo việc, checklist tự tick) | 3 |
| 4 | **Hôm nay**, **Đúc kết**, **Ôn tập**, **Không gian** (4 thẻ) | 2 |
| 5 | **Cài đặt**, rà điện thoại, xoá trang cũ, chuyển hướng đường dẫn cũ, cập nhật Playwright, chụp ảnh "sau", cập nhật docs/14 và 15 | 1,5 |
| | **Tổng** | **~12 ngày** → xong khoảng 15–17/11, còn ~2 tuần đệm trước mốc 30/11 |

**Giữ an toàn khi làm:**
- Backend gần như không đổi, nên 448 test backend vẫn là lưới an toàn.
- Mỗi giai đoạn chạy Playwright (viết lại theo luồng mới) và tự kiểm tra trên điện thoại 390px.
- Làm xong giai đoạn nào thì commit giai đoạn đó; trang cũ chỉ xoá ở giai đoạn 5.
- Mỗi giai đoạn xong, bạn có thể dùng thử ngay.

---

## 9. Ảnh hưởng tới tài liệu và báo cáo

- [spec/05](../spec/05_Giao_Dien.md) sẽ được thay bằng **spec/09 — Giao diện thế hệ mới**, viết sau khi bạn duyệt hướng.
- [docs/08 UI/UX](../docs/08_UI_UX_Design.md) viết lại theo bản mới. [docs/14](../docs/14_Huong_Dan_Su_Dung.md) và [docs/15](../docs/15_Kiem_Thu_Thu_Cong.md) cập nhật theo màn hình mới.
- **Báo cáo** có thêm một mục *Đánh giá khả dụng và thiết kế lại*, gồm:
  - ảnh trước/sau (thư mục `exports/truoc-thiet-ke-lai/` đã lưu sẵn);
  - bảng số liệu ở mục 2 và mục 7.2;
  - 7 nguyên tắc ở mục 7.1.
  Sau khi làm xong, khảo sát SUS (spec/07) sẽ cho số liệu thật để so sánh.

---

## 10. Cần bạn quyết định

1. **Chọn hướng:** A / **B (khuyến nghị)** / C.
2. **Tên 5 mục:** *Hôm nay · Việc · Ghi chú · Ôn tập · Đúc kết*. Hay bạn thích *Kế hoạch* thay *Việc*, *Tri thức* thay *Ghi chú*?
3. **Phông chữ Be Vietnam Pro:** đồng ý không?
4. **Giữ trang cũ** (ẩn khỏi menu) tới khi bạn test xong rồi mới xoá: mặc định là có.
