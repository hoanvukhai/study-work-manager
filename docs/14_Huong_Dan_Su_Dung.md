# 14 — Hướng dẫn sử dụng Tri Hành

> Dành cho người dùng cuối và cho người chấm khi xem demo. Mọi ví dụ dùng tài khoản mẫu `demo@example.com / Password123!` (chỉ môi trường phát triển).
> Tên sản phẩm: **Tri Hành** — *"Biết để làm, làm để biết."*

---

> **Giao diện mới (02/11/2026): Không gian và hai nhóm chức năng.** Ô chọn **Không gian** nằm ở đầu menu trái (mặc định **Tất cả**). Bên dưới là hai nhóm chức năng: **Công việc** (Việc, Lịch, Ghi chú, Mốc) và **Học tập** (Học hôm nay, Môn học, Cần học, Thời khoá biểu, Ôn tập, Điểm), cuối là **Đúc kết** và **Cài đặt**. Mỗi Không gian tự bật những chức năng cần dùng (xem 4.5). Tên cũ chuyển như sau: Tổng quan → **Hôm nay** (chọn một Không gian thì thành **Tổng quan** của nó); Bảng Kanban → tab **Bảng** trong **Việc**; Lịch trình → **Lịch**; Hộp nhận → **Việc**, ô *Chưa xếp vào Không gian*; Kho tri thức, Bản đồ → **Ghi chú** (tab Thẻ / Bản đồ); Học tập → **Học hôm nay** và **Ôn tập**; Báo cáo tuần, Nhật ký bài học → **Đúc kết**; Hồ sơ, Lưu trữ, Thùng rác → **Cài đặt**. Nút **＋ Thêm** (phím C) là cách duy nhất để tạo mục; ghi chú mở thành trang riêng và mọi thay đổi **tự lưu**. Chi tiết: [spec/10](../spec/10_Khong_Gian_Hai_Module.md).

## 1. Tri Hành là gì, giải thích đơn giản

Hầu hết ứng dụng chỉ làm tốt **một** việc: ghi chú (Notion, Obsidian), quản lý việc (Todoist), hoặc ôn bài (Anki). Hậu quả quen thuộc: việc xong là hết, kinh nghiệm bị bỏ quên; ghi chú thì nằm yên, không ai biến nó thành hành động.

Tri Hành nối ba thứ đó thành **một vòng**:

```
   Ghi chú ──(① Tạo việc)──▶ Việc ──(② Xong thì đúc kết)──▶ Ghi chú
      ▲                                                        │
      └──────────── (③ thẻ ôn)  ──  (④ nhắc ôn trước khi làm) ─┘
```

| Bước | Bạn làm gì | Hệ thống giúp gì |
|---|---|---|
| ① **Áp dụng** | Đọc ghi chú, thấy một dòng cần làm → bôi đen, bấm **＋ Tạo việc** | Việc mới nhớ nó sinh từ ghi chú nào, từ câu nào. Ghi chú vẫn giữ nguyên. |
| ② **Đúc kết** | Xong một việc đáng giá | Hỏi **"Bạn rút ra gì?"**, ghi bài học vào chính ghi chú đã sinh ra việc |
| ③ **Ghi nhớ** | Viết dòng `Câu hỏi :: Trả lời` trong ghi chú | Tự thành thẻ ôn, xếp lịch ôn ngắt quãng (SM-2) |
| ④ **Gợi nhớ** | Sắp làm một việc | Nhắc ôn nhanh các thẻ của ghi chú liên quan *trước khi* làm |

**Ví dụ thật.** Bạn học Docker. Ghi chú "Docker cơ bản" có dòng *"Viết Dockerfile cho backend"* → bôi đen, tạo việc. Làm xong, hệ thống hỏi bạn rút ra gì: *"Base image node:20-alpine nhẹ hơn nhiều. Vì sao nên dùng alpine? :: Image nhỏ, build nhanh."* Bài học nằm trong ghi chú "Docker cơ bản", câu hỏi–đáp thành thẻ ôn, và tuần sau khi bạn sắp làm việc "Chạy docker compose", Tri Hành nhắc ôn thẻ đó.

---

## 2. Bắt đầu

1. Đăng ký hoặc đăng nhập. Quên mật khẩu: bấm **Quên mật khẩu?** (email chứa liên kết đặt lại; ở chế độ phát triển liên kết được ghi vào log máy chủ).
2. Lần đầu vào **Tổng quan** có thẻ *"Làm quen với Tri Hành trong 30 giây"*. Bấm **Tạo Không gian mẫu «Học một kỹ năng mới»** để có sẵn ghi chú lộ trình và 3 việc nối tiếp. Muốn xem lại: **Hồ sơ → Xem lại hướng dẫn**.
3. Thanh bên trái: **ô chọn Không gian** (đang là *Tất cả*), nút **＋ Thêm**, **Hôm nay**, rồi hai nhóm **Công việc** và **Học tập** (chỉ hiện chức năng đã bật; người chưa dùng học tập sẽ không thấy nhóm Học tập). Con số cạnh *Đúc kết* là số việc đang chờ đúc kết.

## 3. Các khái niệm

| Từ | Nghĩa |
|---|---|
| **Mục** | Thẻ dữ liệu. Có 4 loại: **Việc**, **Ghi chú**, **Sự kiện**, **Tài liệu** (đường dẫn) |
| **Không gian** | Nơi chứa công việc và việc học theo chủ đề do bạn tự tạo (Đại học, Đồ án, Freelance…). Mỗi Không gian tự bật chức năng cần dùng. Một mục nằm được ở nhiều Không gian cùng lúc, không bị nhân bản |
| **Môn học** | Nằm trong một Không gian (ví dụ Không gian *Đại học* có nhiều môn). Có việc, ghi chú, lịch học, thẻ ôn và điểm riêng |
| **Phạm vi** | Đang xem gì: *Tất cả*, một Không gian, hoặc một môn. Nằm trên đường dẫn nên tải lại vẫn giữ; mở lại ứng dụng thì về *Tất cả* |
| **Liên kết** | Dây nối giữa hai mục. 6 loại: Liên quan, Phụ thuộc, Tham chiếu, Mục cha, **Sinh từ**, **Rút ra từ** |
| **Đúc kết** | Ghi lại điều rút ra sau khi làm xong (hoặc *giữa chừng*, bất cứ lúc nào) |
| **Bài học** | Đoạn bạn viết khi đúc kết; nằm trong mục **Bài học thực hành** của một ghi chú |
| **Hàng chờ đúc kết** | Các việc đáng rút kinh nghiệm đã xong trong 30 ngày mà bạn chưa đúc kết hay bỏ qua |

---

## 4. Làm việc hằng ngày

### 4.1 Thêm việc nhanh bằng câu thường (Tổng quan)
Gõ vào ô **Thêm nhanh** rồi Enter. Hệ thống tự hiểu ngày, giờ, ưu tiên, Không gian, ước lượng; bên dưới ô hiện các *chip xem trước* trước khi bạn tạo.

| Gõ | Hiểu là |
|---|---|
| `hôm nay`, `mai`, `kia`, `thứ 6` / `t6`, `chủ nhật` / `cn`, `tuần sau`, `cuối tuần`, `15/11`, `15/11/2026` | Ngày |
| `17h`, `17h30`, `17:30`, `5h chiều`, `9 giờ tối`, `8h sáng` | Giờ |
| `!thấp` `!tb` `!cao` `!gấp` (hoặc `!1`…`!4`) | Ưu tiên |
| `@Đồ_án` hoặc `@"Đồ án"` | Không gian (khớp phần đầu tên, không cần dấu) |
| `~30p`, `~2h`, `~1h30` | Ước lượng thời gian |

Ví dụ: `Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h`. Ngày có mà không có giờ thì hạn là cuối ngày (23:59). Có giờ mà không có ngày: hôm nay (nếu giờ chưa qua) hoặc ngày mai.

### 4.2 Hôm nay làm gì?
Thẻ trên Tổng quan xếp tối đa 5 việc nên làm, **kèm lý do** (hạn gần, ưu tiên cao, đang làm dở, mở khoá việc khác…). Việc bị chặn (đang chờ việc khác) có biểu tượng 🔒.

### 4.3 Kanban và Lịch
- **Kanban:** kéo thẻ giữa các cột; **kéo lên/xuống trong cùng cột để sắp xếp**, thứ tự được nhớ. Kéo sang **Hoàn thành** mà việc đáng đúc kết thì hiện thông báo nhỏ *"Rút kinh nghiệm luôn? [Đúc kết] [Bỏ qua]"* (không chắn màn hình).
- **Lịch tuần/tháng:** việc có hạn và sự kiện. Việc/sự kiện **lặp lại** (hằng ngày, tuần, tháng) tự sinh lần kế tiếp.

### 4.4 Việc phụ thuộc và việc con
Trong khung chi tiết của một việc, mục **Liên kết** cho nối *"phải làm trước"* (hệ thống **không cho nối vòng tròn**) và *việc con* (tiến độ việc cha tự tính). Dời hạn một việc làm các việc đang chờ nó bị trễ thì có cảnh báo.

### 4.5 Không gian, phạm vi và chức năng
- **Chọn phạm vi:** bấm ô ở đầu menu, chọn một Không gian; trang đang xem **giữ nguyên**, chỉ dữ liệu đổi theo. Trên cùng trang có dòng *Đang xem: …* kèm ô **Mọi môn** (nếu Không gian có môn), nút ⋯ (chia sẻ, mục tiêu, hoạt động, lưu trữ, xoá) và ✕ để về *Tất cả*. Báo cáo tuần và Tìm kiếm luôn tính trên toàn bộ.
- **Tạo Không gian:** *＋ Tạo Không gian* trong ô chọn, có thể bắt đầu từ mẫu (Học tập, Đồ án / Dự án, Freelance, Học một kỹ năng mới) hoặc để trống.
- **Thêm / bỏ chức năng:** vào **Thêm chức năng** (menu) trong một Không gian, bật hoặc tắt từng mục (Bảng, Lịch, Ghi chú, Mốc, Môn học, Cần học, Thời khoá biểu, Ôn tập, Điểm). **Tắt chỉ ẩn đi, dữ liệu vẫn giữ.** Thời khoá biểu và Điểm cần bật Môn học trước.
- **Chia sẻ** một Không gian là cho xem và sửa toàn bộ Không gian đó (kể cả điểm và lịch học). Muốn tách riêng thì tạo Không gian khác.

---

## 5. Từ ghi chú sang việc (Áp dụng)

Mở một **Ghi chú** → khung chi tiết:
- **＋ Tạo việc** (cạnh nút *Soạn / Xem*): lấy đoạn đang bôi đen, hoặc dòng chứa con trỏ. Hộp thoại điền sẵn tên (đã bỏ `-`, `[ ]`, `#`…), bạn chọn hạn, ưu tiên, ước lượng, Không gian.
- **＋ Tạo việc từ ghi chú** (khối *Áp dụng*): tạo không cần đoạn trích.
- **＋ Tạo việc từ N dòng - [ ]**: nếu ghi chú có danh sách `- [ ] Bước 1` chưa có việc, tạo tất cả trong một lần; tick *Nối tiếp theo thứ tự* thì bước sau tự chờ bước trước.
- Khối **Áp dụng** cho biết *"Đã áp dụng 2/4"* và liệt kê các việc đã sinh (✓ xong, ◐ đang làm, ○ chưa làm).

> Khác với **Đổi loại mục này** (menu loại ở góc trên): đổi loại *biến* ghi chú thành việc và ghi chú biến mất. **Tạo việc** thì ghi chú vẫn còn.

## 6. Đúc kết: "Bạn rút ra gì?"

### 6.1 Khi nào được hỏi
Hệ thống **chỉ hỏi khi đáng hỏi** và luôn nói rõ lý do ("Vì sao hỏi"): việc lớn (≥ 60 phút), việc có việc con, việc sinh từ ghi chú, việc nối với ghi chú, đã tập trung Pomodoro lâu, hoặc nằm trong Không gian bật *Nhắc đúc kết*. **Không hỏi** việc lặp hằng ngày, việc con (trừ khi sinh từ ghi chú), việc vặt.

### 6.2 Khung "Đúc kết nhanh"
1. Viết điều rút ra. Dòng `Câu hỏi :: Trả lời` sẽ thành thẻ ôn; gõ `[[` để liên kết tới mục khác.
2. Chọn **Ghi vào**: *Ghi chú gốc* (mặc định nếu việc sinh từ ghi chú), *Ghi chú khác* (tìm theo tên), hoặc *Ghi chú mới*.
3. **Lưu bài học** (Ctrl + Enter). Toast cho biết ghi vào đâu, thêm bao nhiêu thẻ ôn; có **Hoàn tác** (trong 10 phút) và **Mở ghi chú**.
4. **Bỏ qua**: sẽ không hỏi lại việc này (có Hoàn tác). **Để sau** (hoặc Esc): việc vào *hàng chờ*.

Muốn đúc kết một mục bất kỳ lúc nào (kể cả việc chưa xong, sự kiện, tài liệu): khung chi tiết → khối **Vòng Tri–Hành** → **＋ Đúc kết**.

### 6.3 Tắt/bật theo ý bạn (3 tầng)
| Ở đâu | Cách | Tác dụng |
|---|---|---|
| Từng việc/sự kiện | Khung chi tiết → *Nhắc đúc kết khi xong*: Tự động / Luôn hỏi / Không hỏi | Riêng mục đó (việc lặp giữ cho các lần sau) |
| Từng Không gian | Menu Không gian → Cài đặt → **Nhắc đúc kết** (mặc định *tắt*) | Mọi việc/sự kiện trong Không gian |
| Cả tài khoản | Hồ sơ → Cài đặt thông báo → **Nhắc đúc kết** | Tắt khung hỏi và thông báo nhắc |

### 6.4 Hàng chờ, nhắc nhở
- Việc chưa đúc kết xuất hiện ở thẻ **Chờ đúc kết** (Tổng quan) và mục **Đúc kết tuần** (Báo cáo tuần).
- Sau buổi học/họp (Sự kiện đáng đúc kết) hệ thống gửi thông báo *"Ghi lại điều rút ra?"*; tối Chủ nhật 20:00 có thông báo *"Đúc kết tuần"* nếu hàng chờ còn mục. Bấm thông báo mở thẳng khung đúc kết.

---

## 7. Ôn tập và Học tập
- **Học tập:** ôn thẻ theo SM-2: bấm *Hiện đáp án*, chấm **Quên / Khó / Nhớ / Dễ** (phím 1–4). Có Pomodoro (đếm 25 phút, ghi giờ học thật), chuỗi ngày học, thống kê.
- **Ôn nhanh trước khi làm:** trong khung chi tiết của việc sắp đến hạn (≤ 3 ngày), nếu ghi chú liên quan có thẻ đến lúc ôn, hiện thẻ *"Ôn nhanh N thẻ từ «…» trước khi làm"* → **Ôn ngay**.
- Thẻ tạo từ ghi chú: mở ghi chú → *Thẻ ôn tập* → **Đồng bộ thẻ ôn tập** (đã tự chạy khi bạn ghi bài học).

## 7b. Học tập: môn, thời khoá biểu, điểm, cần học
- **Môn học:** thêm môn trong Không gian đã bật *Môn học* (chỉ cần tên; mã môn, tín chỉ, giảng viên, học kỳ, điểm mục tiêu để trống được). Bấm vào môn để xem **Tổng quan của môn**: việc, buổi học tiếp theo, lịch thi, ghi chú, thẻ đến hạn, điểm.
- **Thời khoá biểu:** *＋ Thêm lịch học* → chọn môn, các thứ trong tuần, giờ, từ ngày đến ngày (tối đa 60 buổi; hộp thoại báo trước *Sẽ tạo N buổi*). Mỗi buổi là một sự kiện riêng nên nghỉ một buổi thì xoá riêng buổi đó. Sửa hoặc xoá lịch chỉ đụng các buổi **chưa diễn ra**. Buổi học mặc định **không nhắc lịch** và **không hỏi đúc kết** (bật nhắc ở Cài đặt → Thông báo). *＋ Thêm lịch thi* để thêm kỳ thi.
- **Học hôm nay:** lịch học hôm nay (nút *Ghi chú buổi này* tạo ghi chú gắn với buổi), thẻ đến hạn, kỳ thi sắp tới kèm số thẻ chưa thuộc, việc học sắp hạn, mục cần học.
- **Điểm:** nhập các thành phần (ví dụ Chuyên cần 10%, Giữa kỳ 30%, Cuối kỳ 60%); điểm môn tự tính, kèm câu như *"Để đạt mục tiêu 8,0 cần 8,1 điểm ở phần còn lại"*. Tổng trọng số không được quá 100%. Trung bình học kỳ tính theo tín chỉ trên các môn đã đủ điểm.
- **Cần học thêm:** đang làm một việc mà thiếu kiến thức → mở việc → **Cần học thêm**, đặt tên điều cần học. Có thể chọn *Việc này chờ học xong mới làm* (chỉ chủ của việc đặt được). Mục học nằm ở **Cần học**; bấm **Đã học xong** thì app hỏi *"Ghi lại điều vừa học?"* và việc chờ nó được mở khoá.
- **Mốc:** việc đánh dấu là mốc của dự án (bật chức năng *Mốc*); gắn việc vào mốc ở ô *Thuộc mốc* trong khung chi tiết, tiến độ mốc là số việc con đã xong.

## 8. Xem lại và tìm kiến thức
| Màn hình | Dùng để |
|---|---|
| **Tổng quan Không gian** | Chọn một Không gian ở đầu menu: việc tiếp theo, mốc, lịch sắp tới, ghi chú, môn học, thẻ đến hạn (chỉ khối của chức năng đang bật) |
| **Kho tri thức** | Duyệt mọi ghi chú/tài liệu kèm số bài học, tiến độ áp dụng, thẻ cần ôn; lọc, tìm kiếm, sắp xếp |
| **Nhật ký bài học** | Dòng thời gian mọi bài học; lọc theo ngày và Không gian; **Xuất Markdown** để lưu hoặc đưa vào báo cáo |
| **Bản đồ tri thức** | Chấm = mục, đường = liên kết. Tím có mũi tên = *Áp dụng* (ghi chú → việc); xanh lá = *Đúc kết* (việc → ghi chú). Bật **Chỉ vòng Tri–Hành** để chỉ thấy vòng lặp |
| **Báo cáo tuần** | Việc xong, đúng hạn, ôn tập, và thẻ **Vòng Tri–Hành tuần này** (tỉ lệ đúc kết, số bài học, ghi chú "lớn lên" nhiều nhất) |

Mỗi liên kết tạo tay có thể ghi **nhãn "vì sao nối"**: ở mục *Liên kết liên quan* bấm *＋ nhãn*.

---

## 9. Thông báo, lịch, dữ liệu cá nhân
- **Chuông thông báo:** sắp đến hạn, quá hạn, sự kiện sắp diễn ra, bản tin sáng 07:00, đến lúc ôn, việc được mở khoá, nhắc đúc kết. Có **giờ yên lặng** và công tắc từng loại (Hồ sơ).
- **Lịch Google/điện thoại:** Hồ sơ → *Đồng bộ lịch* cho địa chỉ `.ics` riêng (có thể tạo lại nếu lộ).
- **Tải dữ liệu của bạn:** Hồ sơ → *Xuất dữ liệu* (JSON, không có mật khẩu/token).
- **Quản trị viên** (`admin@example.com / Admin12345!`): quản lý tài khoản, xem thống kê tổng hợp, gửi thông báo hệ thống. **Không** đọc được nội dung cá nhân của bất kỳ ai.

---

## 9b. Tính năng mở rộng (bậc B)

| Tính năng | Ở đâu | Cách dùng |
|---|---|---|
| **Tệp đính kèm** | Khung chi tiết của mọi mục → *Tệp đính kèm* | Kéo tệp vào vùng nét đứt hoặc **Thêm tệp**. Nhận pdf, ảnh, docx, xlsx, pptx, txt, md, csv, zip; tối đa 10 MB/tệp, 20 tệp/mục, 200 MB/người. Ảnh và pdf có nút 👁 xem ngay; tất cả có nút tải. Hệ thống kiểm tra nội dung thật của tệp (không tin đuôi tên). Xoá vĩnh viễn mục thì tệp cũng bị xoá |
| **Gợi ý xếp lịch** | **Lịch trình** → *Gợi ý xếp lịch* | Bấm **Gợi ý cho 7 ngày tới**: hệ thống đặt các việc có *ước lượng thời gian* vào chỗ trống 08:00–22:00, trước hạn chót, bỏ qua việc đang bị chặn; chia khối 25–120 phút, nghỉ 10 phút. Tick khối nào muốn → **Nhận** để tạo sự kiện "⏱ tên việc" |
| **Trợ lý AI có duyệt** | Khung *Đúc kết* (✨ Gợi ý), thẻ ôn của ghi chú (✨ Đề xuất thẻ ôn), Báo cáo tuần (✨ Tóm tắt) | **Mặc định tắt** — chỉ hiện khi quản trị cấu hình AI. AI chỉ soạn **bản nháp**; bạn đọc, sửa rồi mới lưu, không có gì tự lưu. Có giới hạn lượt mỗi ngày. Báo cáo tuần chỉ gửi *số liệu*, không gửi nội dung bài học hay tiêu đề |
| **Thông báo đẩy + cài ứng dụng** | **Hồ sơ → Thông báo đẩy trên thiết bị này** | Bấm **Bật thông báo đẩy** để nhận nhắc hạn, nhắc đúc kết khi không mở web. Cài như ứng dụng: menu trình duyệt → *Cài đặt Tri Hành* (iPhone: Safari → Chia sẻ → Thêm vào Màn hình chính) |
| **Email** | **Hồ sơ → Cài đặt thông báo** | Bật *Gửi bản tin buổi sáng qua email* / *Nhắc Đúc kết tuần*. Cần máy chủ đã cấu hình SMTP; chưa cấu hình thì chỉ ghi log |
| **Nhập Markdown / Obsidian** | **Hồ sơ → Nhập ghi chú từ Markdown** | Chọn nhiều tệp `.md` hoặc một `.zip` (ví dụ nén thư mục Obsidian). Tiêu đề lấy từ `#` đầu tiên hoặc tên tệp; `[[liên kết]]` giữa các tệp tự nối; `Hỏi :: Đáp` thành thẻ ôn; bỏ qua tệp ẩn (`.obsidian/`) |
| **Chia sẻ chỉ xem** | Trang Không gian → menu **⋯ → Chia sẻ & thành viên** (mục *Liên kết chỉ xem*) | Tạo liên kết bí mật; ai có liên kết xem được các mục đang hoạt động của Không gian (không cần đăng nhập, không sửa được). **Không** chia sẻ bài học đúc kết, thẻ ôn, tài khoản. Tạo liên kết mới sẽ thu hồi liên kết cũ; có nút **Thu hồi** |

## 9c. Cùng làm trong một Không gian (nhóm đồ án, lớp)

Không gian của bạn vẫn **riêng tư** cho tới khi bạn mời ai đó.

| Việc cần làm | Cách làm |
|---|---|
| **Mời bạn cùng nhóm** | Trang Không gian → **⋯ → Chia sẻ & thành viên** → nhập email, chọn vai trò → **Mời**. Hệ thống gửi email (hoặc hiện liên kết để bạn gửi) có hiệu lực 7 ngày |
| **Nhận lời mời** | Đăng nhập bằng **đúng email được mời** → thẻ *Lời mời cùng làm* ở **Tổng quan** → **Chấp nhận** (hoặc mở liên kết trong email) |
| **Vai trò** | *Chủ*: mọi quyền. *Biên tập viên*: xem, thêm mục, sửa mọi mục trong Không gian, giao việc, bình luận. *Chỉ xem*: xem và bình luận |
| **Giao việc** | Mở một việc trong Không gian chung → **Người được giao**. Người đó nhận thông báo và thấy thẻ *Việc được giao cho tôi* ở Tổng quan |
| **Bình luận** | Khung chi tiết → *Bình luận*. Gõ `@Tên` để nhắc một thành viên. Chỉ tác giả sửa/xoá bình luận của mình |
| **Xem ai làm gì** | **⋯ → Hoạt động gần đây** |
| **Rời nhóm / mời ra** | Thành viên: **Chia sẻ · thành viên → Rời nhóm**. Chủ: nút **Mời ra** cạnh tên. Mất quyền ngay lập tức |

**Cái gì là chung, cái gì vẫn riêng?**
- Chung: các mục nằm trong Không gian chung (cả nhóm thấy, người có quyền sửa được), bình luận, nhật ký hoạt động.
- Vẫn riêng: Tổng quan "Hôm nay làm gì?", báo cáo tuần, thẻ ôn và lượt ôn, thông báo, nhật ký đúc kết. Việc người khác bấm *Xong* **không** hiện khung đúc kết cho họ — chỉ chủ việc được hỏi.
- Mục của bạn nằm thêm trong Không gian riêng khác: nhóm chỉ thấy phần nằm trong Không gian chung.
- **Lưu ý:** bài học bạn ghi vào *ghi chú đang chia sẻ* thì cả nhóm đọc được.
- Chỉ chủ mục được lưu trữ, bỏ vào Thùng rác, đổi loại hoặc xoá mục. Mục vào Thùng rác thì nhóm không còn thấy.
- Người chỉ xem vẫn mở được khung chi tiết nhưng bị từ chối khi lưu (có biểu ngữ báo).
- Các màn hình chung (Kanban, Lịch, Tổng quan) chỉ hiện việc của bạn và việc được giao cho bạn. Muốn xem mục của cả nhóm hãy vào trang Không gian.

## 10. Phím tắt
| Phím | Việc |
|---|---|
| `Ctrl + K` | Tìm kiếm / bảng lệnh |
| `C` | Tạo mục mới |
| `Esc` | Đóng hộp thoại; trong khung đúc kết = *Để sau* |
| `Ctrl + Enter` | Lưu bài học / tạo việc |
| `1`–`4`, `Space` | Chấm thẻ / hiện đáp án khi ôn |

## 11. Gặp vấn đề?
| Hiện tượng | Cách xử lý |
|---|---|
| Không thấy khung đúc kết khi xong việc | Việc đó không "đáng đúc kết" (xem 6.1). Mở **＋ Đúc kết** thủ công, hoặc đặt *Nhắc đúc kết = Luôn hỏi* |
| Hoàn tác báo "Ghi chú đã được sửa…" | Bạn đã sửa đúng đoạn bài học; hãy tự xoá đoạn đó trong ghi chú |
| Hoàn tác báo "Đã quá 10 phút" | Hoàn tác chỉ có hiệu lực 10 phút; sửa/xoá đoạn trực tiếp trong ghi chú |
| Nút *Tạo việc từ N dòng - [ ]* không hiện | Mọi dòng `- [ ]` đã có việc, đã tick, hoặc ghi chú chưa lưu (lưu rồi mở lại) |
| Bản đồ trống | Bật lại các loại mục, hoặc bỏ *Ẩn mục chưa có liên kết* |
| Quên mật khẩu admin/demo trên máy dev | Chạy lại `npx prisma migrate reset --force` (xoá sạch dữ liệu dev, nạp lại mẫu) |
