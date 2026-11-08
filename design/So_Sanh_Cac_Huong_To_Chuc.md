# Tổ chức ứng dụng: Không gian và hai module

> Ngày: 02/11/2026 · Bản 3 · **Đã chốt cách B (một Không gian chứa nhiều môn), đặc tả ở [spec/10](../spec/10_Khong_Gian_Hai_Module.md).** Tài liệu này giữ lại làm tư liệu phân tích; khi khác nhau thì theo spec/10.
> Phân tích hướng hai khu trước đó nằm ở [Phan_Tich_Huong_Hai_Khu_Hoc_Lam.md](Phan_Tich_Huong_Hai_Khu_Hoc_Lam.md). Một số phần vẫn dùng được (mục 9).

---

## 1. Mô hình

Giống Firebase: project ở ngoài, bên trong bật các sản phẩm cần dùng.

- **Ở ngoài:** người dùng tạo các **Không gian**.
- **Trong mỗi Không gian:** có **2 module chính**, Công việc và Học tập.
- **Trong mỗi module:** có nhiều **chức năng nhỏ**, người dùng thêm hay bỏ tuỳ ý.
- **Các chức năng liên kết với nhau**, trong một Không gian và cả giữa các Không gian.

**Đây thực ra là QD-03 từ đầu dự án:** "Mỗi Space là một bàn làm việc trống, người dùng tự bật những công cụ cần dùng". Chỉ là ý đó chưa bao giờ hiện rõ thành menu.

**Lý do kỹ thuật cũng ủng hộ:** theo cách mình xếp module, nền tảng chung chiếm khoảng 70% backend, vòng Tri–Hành 21%, riêng học tập 9%. Học tập là một nhóm chức năng trên nền chung, không phải một nửa ứng dụng.

---

## 2. Menu

**Ở ngoài (ô chọn đang là "Tất cả"):**

```text
[ Tất cả ▾ ]
＋ Thêm
Hôm nay
Không gian          danh sách, tạo mới

Công việc
  Việc
  Lịch
  Ghi chú
  Mốc

Học tập
  Học hôm nay
  Cần học
  Thời khoá biểu
  Ôn tập
  Điểm

Đúc kết
```

Mỗi trang gộp dữ liệu từ mọi Không gian, có nhãn tên Không gian.

**Bên trong một Không gian, ví dụ "Đồ án tốt nghiệp":**

```text
[ Đồ án tốt nghiệp ▾ ]
＋ Thêm
Tổng quan

Công việc
  Việc
  Lịch
  Ghi chú
  Mốc

Học tập
  Học hôm nay
  Cần học

＋ Thêm chức năng
Đúc kết
```

Chỉ hiện chức năng đã bật. Không gian chưa bật chức năng học nào thì không có nhóm Học tập. Thứ tự các mục luôn cố định để không phải nhớ lại.

Thanh phải giữ nguyên. Trên điện thoại, ô chọn nằm ở đầu màn hình.

---

## 3. Vì sao giữ tên "Không gian"

- Một môn học không phải "dự án", nên "Không gian" đúng cho cả hai.
- Trước đây mình khuyên bỏ chữ này vì dễ lẫn với "hai khu". Giờ không còn hai khu, nên không còn lẫn.
- Đây là tên đã có trong mã và trong QD-03, không phải đổi 142 chỗ trên giao diện.
- Khi tạo mới, người dùng chọn mẫu "Môn học", "Dự án"… nên vẫn dễ hiểu.

---

## 4. Thêm hay bỏ chức năng

**Đã có sẵn nhiều phần:**
- Cột `settings` của Không gian, danh sách `SPACE_TOOL_KEYS`, hộp "Công cụ hiển thị" trong `SpaceSettingsDialog`.
- Câu "Tắt công cụ chỉ ẩn tab, không xoá dữ liệu" đã có trên giao diện.
- 4 mẫu: Môn học, Đồ án / Dự án, Khách hàng / Freelance, Học một kỹ năng mới.

**Lỗi nhỏ phát hiện được:** các công tắc Kanban, Lịch, Tiến độ hiện chỉ có tác dụng ở trang cũ (`spaces/[id]/classic`, dòng 343–345). Trang Không gian mới chưa đọc chúng, nên bấm tắt không thấy gì đổi. Thiết kế này sẽ sửa luôn.

**Chức năng và mẫu:**
- Công việc: Việc (luôn có), Lịch, Ghi chú, Mốc.
- Học tập: Cần học, Thời khoá biểu, Ôn tập, Điểm.
- Bảng Kanban là cách xem trong Việc. Bản đồ là cách xem trong Ghi chú.
- Mẫu chỉ là gợi ý ban đầu. Môn học: Việc, Lịch, Ghi chú, Thời khoá biểu, Ôn tập, Điểm. Dự án: Việc, Lịch, Ghi chú, Mốc. Tự học: Việc, Ghi chú, Cần học, Ôn tập. Trống: Việc, Ghi chú.

**Quy tắc:**
- Tắt chỉ ẩn và ngừng nhắc, không xoá dữ liệu. Bật lại là thấy như cũ.
- Chức năng học mặc định **tắt**, để Không gian đang có không tự hiện thêm. Hiện `toolEnabled` chỉ coi `enableReflect` là mặc định tắt, cần mở rộng thêm.

---

## 5. Quyết định lớn nhất: một Không gian to cỡ nào?

**Cách A, mỗi môn hoặc mỗi dự án là một Không gian (mình khuyên).**
- Ví dụ: Cơ sở dữ liệu, Toán rời rạc, Đồ án tốt nghiệp, Web bán hàng.
- Chỉ có một tầng để chọn, không cần thêm ô lọc nào trong trang.
- Chia sẻ theo Không gian đã có sẵn, nên cho nhóm vào một môn mà không lộ các môn khác.
- Dữ liệu gần như giữ nguyên.
- Mất: danh sách có thể dài. Bù bằng tìm kiếm trong ô chọn, ghim, và lưu trữ môn khi hết kỳ. Gom theo học kỳ có thể thêm sau.
- Kéo theo: "Môn học" không còn là một mục trong menu, vì mỗi môn đã là một Không gian. Thời khoá biểu và Điểm ở "Tất cả" gộp từ mọi môn.

**Cách B, một Không gian lớn như "Đại học", bên trong có nhiều môn.**
- Ô chọn ngắn, và "Môn học" là một chức năng thật.
- Nhưng có thêm một tầng: mỗi mục phải gắn với một môn, và mọi trang lại cần ô lọc theo môn. Đây chính là 5 ô lọc mà ô chọn vừa bỏ được.
- Chia sẻ thành quá rộng: mời bạn vào một môn là lộ cả các môn khác, trừ khi viết thêm phần quyền theo môn.
- Tốn thêm khoảng 3–5 ngày.

Không có gì cấm người dùng tạo một Không gian lớn theo cách A, chỉ là bên trong không có tầng môn.

---

## 6. Liên kết

**Trong một Không gian:** việc nối với ghi chú, thẻ ôn nối với ghi chú, việc phụ thuộc việc.

**Giữa các Không gian:** liên kết không phụ thuộc Không gian. Ví dụ ghi chú "Docker cơ bản" ở Học Docker tạo ra việc ở Đồ án. Chip nguồn vẫn hiện, bấm vào thì mở ở khung bên phải. Một mục cũng nằm được ở nhiều Không gian.

**"Cần học thêm":** vì mỗi Không gian có cả hai module, mục cần học nằm ngay trong Không gian đó, ở chức năng Cần học. Ý "ngăn riêng" của bạn trở nên tự nhiên, không cần tạo ngăn đặc biệt:
- Cần học chính là "học cho công việc" của Không gian đó.
- Trong trang Việc có cách xem "Từ việc học", là "làm từ việc học".

**"Tất cả"** khác Firebase: Firebase luôn ở trong một project, còn app này cần "Tất cả" làm mặc định vì Hôm nay phải xem được mọi thứ. Để tránh quên đang chọn gì: đầu trang có dòng "Đang xem", danh sách trống có nút "Xem tất cả", mở app mới luôn về "Tất cả", ＋ Thêm tự điền Không gian đang chọn.

Mục chưa thuộc Không gian nào vẫn ở "Chưa xếp" như hiện nay (QD-04).

---

## 7. Thử bằng tình huống thật

- **Sáng mở app:** "Tất cả" và Hôm nay, đủ cả học lẫn làm.
- **Đầu kỳ:** tạo mỗi môn một Không gian từ mẫu Môn học, nhập lịch học và thành phần điểm.
- **Đang ôn thi:** vào Học hôm nay, hoặc chọn đúng môn đó.
- **Đang làm dự án:** chọn dự án, mọi trang chỉ còn của dự án.
- **Thiếu kiến thức khi đang làm:** bấm "Cần học thêm", mục nằm ngay trong Không gian đó.
- **Đồ án tốt nghiệp vừa học vừa làm:** bật thêm Điểm và Ôn tập trong Không gian đó.
- **Dự án nhóm:** mời vào đúng Không gian đó.
- **Người chỉ đi làm:** không bật chức năng học ở đâu thì không bao giờ thấy nhóm Học tập.
- **Mở rộng sau này:** thêm một chức năng, hoặc thêm một nhóm mới.

---

## 8. Cơ sở dữ liệu và API

**Thêm:**
- Bảng `courses` (nối 1–1 với Không gian, không bắt buộc): mã môn, giảng viên, tín chỉ, học kỳ, điểm mục tiêu.
- Bảng `grade_items`: thành phần điểm.
- `objects.kind`: `LEARNING`, `CLASS`, `EXAM`, `MILESTONE`. Có lại `LEARNING` vì một Không gian giờ có cả việc làm lẫn việc học.
- `objects.series_id`: gom các buổi học.
- Loại liên kết `LEARN_FOR`.
- Khoá mới trong `settings`, không cần sửa bảng.

Tổng 23 bảng.

**Không cần:** cột `area`, trigger, `spaces.kind`, `spaces.is_bridge`, chuyển dữ liệu cũ.

**API:** thêm lọc theo Không gian cho vài endpoint còn thiếu (`study/due`, `study/stats`, `planning/overview`, `views/summary`), khoảng 11 endpoint mới. 7 endpoint đã lọc được sẵn. Đường dẫn cũ không đổi, nên dự kiến test backend hiện có vẫn chạy được (chưa thử).

**Giao diện:** thêm ngữ cảnh chung cho ô chọn, bỏ 5 ô lọc lẻ, thu trang Không gian còn phần Tổng quan. Playwright phải sửa phần menu và các kịch bản dùng tab trong trang Không gian.

---

## 9. Giữ gì từ phân tích trước

**Vẫn dùng nguyên:**
- Điểm theo thành phần, và tính "cần bao nhiêu điểm cuối kỳ để đạt mục tiêu".
- Lịch học tạo sẵn từng buổi, kèm 3 việc phải xử lý: đúc kết, nhắc lịch, tìm kiếm.
- Vòng "Cần học thêm" và quy tắc cho dự án chung.
- Mốc là Việc có `kind = MILESTONE`, nối bằng `PARENT_OF`.

**Bỏ:** nút chuyển khu, hai bộ menu, cột `area`, "Chuyển sang khu kia", "Lưu thành kiến thức", trang Môn học và trang Dự án riêng, ngăn đặc biệt.

---

## 10. Cái mất, nói thật

- **Tách bạch yếu hơn hai khu:** ở "Tất cả", các trang có cả học lẫn làm, tuy có nhãn.
- **Có một trạng thái ẩn là ô chọn:** đã có cách giảm, nhưng vẫn cần thử với người dùng thật.
- **Menu đổi theo Không gian:** thứ tự cố định nên đỡ lạ, nhưng vẫn là điều phải làm quen.
- **Danh sách Không gian có thể dài** nếu mỗi môn là một Không gian.

---

## 11. Kế hoạch

Đơn vị là ngày làm, chỉ để so độ lớn.

1. **Đặc tả `spec/10`, quyết định QD-25:** 1 ngày.
2. **Dọn:** xoá khoảng 2.000 dòng trang cũ, chuyển các `Screen.tsx` vào `components`: 1 ngày.
3. **Menu, ô chọn, bật tắt chức năng, Tổng quan, điện thoại:** 3 ngày.
4. **Nền cho Học tập:** bảng, API, test: 2 ngày.
5. **Chức năng Học tập:** Học hôm nay, Cần học, Thời khoá biểu, Ôn theo Không gian, Điểm: 4 ngày.
6. **Liên kết:** Cần học thêm, chip nguồn: 1–2 ngày.
7. **Mốc:** 1 ngày.
8. **Kiểm thử và tài liệu:** 2–3 ngày.

Tổng khoảng 16 ngày.

---

## 12. Cách kể trong báo cáo

- **Không gian** là đơn vị tổ chức, người dùng tự tạo và tự chọn chức năng.
- **Phân hệ quản lý công việc:** Việc, Lịch, Ghi chú, Mốc.
- **Phân hệ quản lý học tập:** Cần học, Thời khoá biểu, Ôn tập, Điểm.
- **Vòng Tri–Hành** nối hai phân hệ.

Khớp tên đề tài "Hệ thống quản lý học tập và công việc cá nhân", và giữ được QD-03, QD-04, QD-18.

---

## 13. Câu hỏi còn mở

1. Một Không gian to cỡ nào: mỗi môn, mỗi dự án là một Không gian (mục 5, cách A), hay một Không gian lớn chứa nhiều môn?
