# 07 — Kiểm thử và đánh giá

> Nguyên tắc: **235 test cũ phải luôn xanh** (NFR-LOOP-05). Mỗi chức năng xong đi kèm unit test (hàm thuần) và e2e test (API trên PostgreSQL thật, CSDL `study_work_test` như hiện có). Mã test (U-, E-, M-) được nhắc tới ở 03, 04, 06.

---

## 1. Unit test (hàm thuần, không cần CSDL)

| Tệp | Mã | Nội dung |
|---|---|---|
| `src/loop/reflect-rules.spec.ts` | U-RF-01…18 | Đúng 18 dòng ví dụ ở [03 L1.2](03_Vong_Lap_Loi.md#l12-luật-đáng-đúc-kết--evaluatereflection) |
| | U-RF-19…23 | `reflectionState`: có WRITTEN → REFLECTED (kể cả khi việc chưa xong); chỉ SKIPPED → SKIPPED; TODO → NOT_YET; REFERENCE → NOT_NEEDED; sự kiện chưa kết thúc → NOT_YET |
| | U-RF-24…27 | `formatMinutes`: 45 → `45 phút`, 60 → `1 giờ`, 90 → `1 giờ 30 phút`, 600 → `10 giờ`; cắt tiêu đề 60 ký tự kèm "…" |
| | U-ST-01…04 | `suggestTarget`: nguồn Ghi chú → APPEND_SOURCE; chỉ nguồn Tài liệu + có ghi chú liên kết → APPEND_OTHER; không có gì → NEW_NOTE với tiêu đề `Bài học: …` cắt 255; nhiều nguồn → lấy nguồn mới nhất |
| `src/loop/lesson.spec.ts` | U-LS-01 | `buildLessonEntry`: định dạng `### dd/MM/yyyy · Từ việc: …`; nhãn đúng cho EVENT, REFERENCE; `[[ ]]` trong tiêu đề bị đổi thành `[ ]` |
| | U-LS-02 | `appendLesson`: mô tả rỗng → chỉ có mục + bài học |
| | U-LS-03 | Chưa có mục → nối mục vào cuối |
| | U-LS-04 | Mục ở cuối → bài học thêm vào cuối |
| | U-LS-05 | Mục ở giữa, sau đó là `## Ghi nhớ` → bài học chèn **trước** `## Ghi nhớ` |
| | U-LS-06 | `removeLessonBlock` gỡ đúng khối, giữ các khối khác |
| | U-LS-07 | Gỡ khối cuối cùng → xoá luôn dòng tiêu đề mục |
| | U-LS-08 | Thân bài học bị sửa → `removed: false`, văn bản giữ nguyên |
| | U-LS-09 | Đầu vào `\r\n` được chuẩn hoá; kết quả không có dòng trống thừa và không có xuống dòng cuối |
| | U-LS-10 | `buildLessonBody`: hạ tiêu đề `#`/`##`/`###` thành `####`; ghi chép kèm theo có nhãn đúng loại |
| `src/loop/spawn-text.spec.ts` | U-SP-01…08 | `extractTaskTitle`: gạch đầu dòng, ô tick, số thứ tự, tiêu đề markdown, `[[ ]]`, đậm bao toàn chuỗi, nhiều dòng → dòng đầu, cắt 255 ở ranh giới từ; `normalizeExcerpt` gộp khoảng trắng và cắt 300 |
| `src/loop/loop-metrics.spec.ts` | U-RP-01…05 | `computeLoopStats`: tỉ lệ làm tròn; `doneEligible = 0` → `reflectionRate = null`; `notesEnriched` đếm khác nhau; `topNotes` tối đa 3, sắp giảm dần; mục chỉ có SKIPPED tính vào `skipped` |
| `src/notifications/rules.spec.ts` (thêm) | U-NT-01…04 | `isWeeklyReflectTime`: Chủ nhật 19:59 → false, 20:00 → true; thứ Hai 00:30 giờ VN (tức Chủ nhật 17:30 UTC) → false; `eventEndedAt` khi không có `endAt` |
| `src/space/templates.spec.ts` (thêm) | U-TP-01 | Mẫu `skill` hợp lệ: khoá `spawnedFrom` trỏ tới ghi chú có trong mẫu; phụ thuộc không tạo vòng |

---

## 2. E2E test (API thật)

Tệp mới trong `backend/test/`. Dùng các hàm trợ giúp sẵn có để tạo người dùng và đăng nhập.

### `loop-reflect.e2e-spec.ts`

| Mã | Kịch bản | Kỳ vọng |
|---|---|---|
| E-RF-01 | Việc 90 phút, `PATCH status=DONE` | Phản hồi có `reflection.prompt = true`, lý do `BIG`, gợi ý `NEW_NOTE` |
| E-RF-02 | Việc 15 phút không liên kết, `DONE` | **Không có** trường `reflection` |
| E-RF-03 | Việc sinh từ ghi chú, ghi `APPEND_SOURCE` có một dòng `Q :: A` | 201; mô tả ghi chú có mục + bài học đúng định dạng; `cards.created = 1`; có liên kết `LEARNED_FROM`; `GET /loop/objects/:taskId` → `state = REFLECTED` |
| E-RF-04 | `NEW_NOTE` với việc nằm ở 2 Không gian | Ghi chú mới nằm đúng 2 Không gian đó, tiêu đề `Bài học: …` |
| E-RF-05 | `SKIPPED` | Lần `DONE` sau (mở lại rồi xong) không còn `reflection`; không có trong hàng chờ |
| E-RF-06 | Các lỗi kiểm tra ở 03 L1.5 (mỗi lỗi một test) | Đúng mã và đúng `message` nguyên văn |
| E-RF-07 | Hoàn tác `APPEND_SOURCE` trong 10 phút | Mô tả về như cũ; dòng `reflections` và liên kết bị xoá; thẻ ôn bị gỡ |
| E-RF-08 | Hoàn tác sau 10 phút (giả lập bằng cách sửa `created_at` trong CSDL) | 409 `Đã quá 10 phút…` |
| E-RF-09 | Hàng chờ: 3 việc đáng đúc kết, 1 đã bỏ qua, 1 xong cách đây 31 ngày | `total = 3`, sắp `doneAt` giảm dần, phân trang đúng |
| E-RF-10 | Việc lặp `reflectPref = NEVER` xong | Lần kế tiếp có `reflectPref = NEVER` |
| E-RF-11 | Tài khoản `enableReflect = false` | `DONE` không có `reflection`; hàng chờ vẫn trả dữ liệu |
| E-RF-12 | Đúc kết thủ công khi việc còn `IN_PROGRESS`, sau đó `DONE` | `DONE` không có `reflection` (đã đúc kết) |
| E-RF-13 | Ghi chú đích làm vượt 100.000 ký tự | 400; ghi chú, liên kết, `reflections` **không đổi** (toàn vẹn) |
| E-RF-16 | **Cách ly:** người B đúc kết việc của A, hoặc ghi vào ghi chú của A | 404 |
| E-RF-17 | Hoàn tác `NEW_NOTE` | Ghi chú vào Thùng rác, không bị xoá vĩnh viễn |

### `loop-spawn.e2e-spec.ts`

| Mã | Kịch bản | Kỳ vọng |
|---|---|---|
| E-SP-01 | Tạo việc từ ghi chú, có đoạn trích, không gửi `spaceIds` | Việc nằm đúng các Không gian của ghi chú; liên kết `SPAWNED_FROM` có `label` |
| E-SP-02 | `type = EVENT` thiếu `startAt` | 400 (thông báo của tạo sự kiện) |
| E-SP-03 | Nguồn là Việc; nguồn ở Thùng rác | 400 đúng thông báo |
| E-SP-04 | `POST /relations` sai ma trận (`SPAWNED_FROM` Ghi chú → Ghi chú; `LEARNED_FROM` Việc → Ghi chú) | 400 đúng nguyên văn |
| E-SP-05 | `GET /loop/objects/:noteId` sau khi tạo 3 việc, xong 1, huỷ 1 | `applied = { done: 1, total: 2 }` |
| E-SP-06 | `GET /loop/badges?spaceId` | Đúng `pending`, `lessons`, `applied`; Không gian của người khác → 404 |
| E-SP-09 | Đổi loại một việc có `SPAWNED_FROM` sang Ghi chú | `removedLoopLinks = 1`; `reflectPref` về `AUTO` |
| E-SP-10 | Không gửi `title`, chỉ gửi `excerpt = "- [ ] **Viết** test"` | Tiêu đề `**Viết** test` (theo L2.2) |

### `loop-report.e2e-spec.ts`

| Mã | Kịch bản | Kỳ vọng |
|---|---|---|
| E-RP-01 | Dữ liệu cố định 6 việc đáng đúc kết (4 đã ghi, 1 bỏ qua, 1 chờ) | Khối `loop` đúng từng trường; `vsPreviousWeek.lessonsWritten` đúng |
| E-RP-02 | Việc xong 23:30 Chủ nhật giờ VN và 00:30 thứ Hai giờ VN | Rơi vào đúng tuần |

### `loop-notify.e2e-spec.ts` (gọi thẳng hàm quét của service với `now` giả lập)

| Mã | Kịch bản | Kỳ vọng |
|---|---|---|
| E-NT-01 | Sự kiện trong Không gian bật nhắc, kết thúc 1 giờ trước | Đúng **một** thông báo `REFLECT_EVENT`; chạy quét lần hai không thêm |
| E-NT-02 | Đúc kết sự kiện đó | Thông báo được đánh dấu đã đọc |
| E-NT-03 | Chủ nhật 20:05 giờ VN, hàng chờ = 2 | Một `REFLECT_WEEKLY` với `n = 2`; chạy lại không thêm |
| E-NT-04 | `enableReflect = false` hoặc đang giờ yên lặng | Không có thông báo |

### Bổ sung vào tệp có sẵn

| Mã | Tệp | Kịch bản |
|---|---|---|
| E-AD-01 | `admin.e2e-spec.ts` | `GET /admin/stats` có khối `loop`; chuỗi JSON **không chứa** nội dung bài học hay tiêu đề ghi chú nào đã tạo trong test |
| E-EX-01 | `account-export.e2e-spec.ts` | Xuất dữ liệu có `reflections` và `relations[].label` |
| E-ST-01 | `study.e2e-spec.ts` | `GET /study/due?noteIds=` chỉ trả thẻ của các ghi chú đó; id của người khác bị bỏ qua |
| E-TP-01 | `space-templates.e2e-spec.ts` | Mẫu `skill`: 1 ghi chú, 3 việc nối `SPAWNED_FROM` có `label`, 2 phụ thuộc, `settings.enableReflect = true` |

---

## 3. Đo hiệu năng (NFR-LOOP-01)

- Tạo tệp `test/loop-perf.e2e-spec.ts`, **chỉ chạy khi `PERF=1`** (mặc định bỏ qua để bộ test không chậm).
- Seed 2.000 mục (1.200 việc, 500 ghi chú, 300 sự kiện), 1.500 liên kết, 300 dòng `reflections`.
- Đo trung bình 10 lần gọi: `PATCH` sang `DONE` < 50 ms chênh lệch so với khi bỏ phần tính khung hỏi; `GET /loop/reflections/pending` < 300 ms; `GET /loop/badges` (Không gian 300 mục) < 200 ms.
- Ghi kết quả vào `docs/10` (mục hiệu năng) khi viết báo cáo.

---

## 4. Checklist kiểm thử thủ công (buổi test chung: bạn + Claude + Gemini)

> Chạy trên dữ liệu mẫu (`npx prisma migrate reset --force`), tài khoản `demo@example.com`. Đánh dấu Đạt/Lỗi và ghi lỗi vào `plan/01_Hien_Trang.md`.

| Mã | Bước | Kỳ vọng |
|---|---|---|
| M-01 | Tổng quan | Thẻ "Chờ đúc kết" có "Viết Dockerfile cho backend"; Sidebar "Báo cáo tuần" có huy hiệu |
| M-02 | Bấm "Đúc kết" ở thẻ đó, viết 2 dòng (có 1 dòng `::`), lưu vào ghi chú gốc | Toast báo `+1 thẻ ôn`; mở ghi chú "Docker cơ bản" thấy bài học mới dưới "Bài học thực hành" |
| M-03 | Bấm Hoàn tác ngay trên toast | Bài học biến mất; mục quay lại hàng chờ |
| M-04 | Mở khung đúc kết, nhấn Esc | Đóng, không mất dữ liệu đã có, mục vẫn chờ |
| M-05 | Chỉ dùng bàn phím: Tab qua các lựa chọn "Ghi vào", Ctrl+Enter để lưu | Làm được hết |
| M-06 | Tạo việc 2 giờ, tick Xong ở Hộp nhận | Khung đúc kết bật lên, có lý do "Việc lớn…" |
| M-07 | Kéo một việc đáng đúc kết sang cột Xong (Kanban) | Chỉ hiện toast có nút "Đúc kết" |
| M-08 | Xong hai việc liên tiếp khi khung hỏi đang mở | Việc thứ hai chỉ hiện toast |
| M-09 | Ghi chú "Docker cơ bản", chế độ Soạn: bôi đen một dòng, bấm "＋ Tạo việc" | Tên việc điền sẵn đúng; tạo xong khối Áp dụng tăng tổng số |
| M-10 | Đặt con trỏ trong một dòng (không bôi đen), bấm "＋ Tạo việc" | Lấy đúng dòng đó |
| M-11 | Mở việc vừa tạo | Khối "Vòng Tri–Hành" hiện "Sinh từ «Docker cơ bản» — "…"" |
| M-12 | Việc "Chạy cả hệ thống bằng docker compose" (sắp hạn) | Có thẻ "Ôn nhanh … thẻ"; ôn xong thẻ biến mất |
| M-13 | Đổi "Nhắc đúc kết khi xong" thành "Không hỏi", rồi tick Xong | Không hỏi |
| M-14 | Trang Không gian "Học Docker": chuyển Tất cả / Làm / Học | Đếm đúng; ở Học thì Kanban/Lịch bị mờ; thẻ ghi chú có chip bài học và tiến độ áp dụng |
| M-15 | Cài đặt Không gian: bật/tắt "Nhắc đúc kết" | Việc nhỏ trong Không gian đó được hỏi/không được hỏi |
| M-16 | Bản đồ tri thức: bật "Chỉ vòng Tri–Hành" | Chỉ còn cạnh tím/xanh lá có mũi tên đúng chiều; có chú giải |
| M-17 | Báo cáo tuần | Thẻ "Vòng Tri–Hành tuần này" có số liệu hợp lý; mục "Đúc kết tuần" và "Bài học tuần này" hiển thị đúng |
| M-18 | Tạo Không gian từ mẫu "Học một kỹ năng mới" | Có ghi chú lộ trình, 3 việc sinh từ lộ trình, phụ thuộc nối tiếp |
| M-19 | Tắt "Nhắc đúc kết" trong cài đặt thông báo | Không còn khung hỏi; huy hiệu Sidebar ẩn |
| M-20 | Tên "Tri Hành" + khẩu hiệu ở Sidebar, trang đăng nhập, tiêu đề tab | Đúng |
| M-21 | Đăng nhập Admin, xem thống kê | Chỉ có số đếm vòng lặp, không có chữ nội dung |
| M-22 | Điện thoại (Chrome giả lập 390px): mở khung đúc kết, tạo việc từ ghi chú | Tấm toàn màn hình, nút không bị che |
| M-23 | Chế độ tối | Màu tím/xanh lá đọc rõ; chip có chữ |
| M-24 | Chuyển một ghi chú có việc sinh ra thành Việc (menu `…`) | Có câu nhắc "Muốn giữ ghi chú?…"; liên kết vòng lặp không hợp lệ bị gỡ |
| M-25 | Sự kiện "Họp GVHD" (seed): bấm thông báo nhắc đúc kết (nếu có) hoặc bấm "＋ Đúc kết" | Ghi được vào ghi chú "Góp ý của thầy…" |

---

## 5. Kịch bản demo khi bảo vệ (5–7 phút)

> Mục tiêu: hội đồng **thấy được cả vòng** trên dữ liệu thật. Nên dùng chính dữ liệu đồ án của bạn.

1. **(Tri)** Mở Không gian "Học Docker" → ghi chú "Docker cơ bản": lý thuyết, lộ trình, thẻ ôn. Câu nói: *"Kiến thức ở đây không nằm yên."*
2. **(① Áp dụng)** Bôi đen dòng "Chạy cả hệ thống bằng docker compose" → `＋ Tạo việc` → việc xuất hiện trong Kanban, có liên kết "Sinh từ".
3. **(Hành)** Kéo việc sang Xong → toast "Rút kinh nghiệm luôn?" → `Đúc kết`.
4. **(② Đúc kết)** Viết: *"Phải chờ CSDL sẵn sàng rồi mới chạy migrate."* và *"Vì sao backend lỗi khi compose up? :: CSDL chưa sẵn sàng; dùng healthcheck + depends_on."* → lưu vào ghi chú gốc → toast `+1 thẻ ôn`.
5. Mở lại ghi chú: mục "Bài học thực hành" lớn thêm; "Đã áp dụng 3/3".
6. **(③ Ghi nhớ)** Trang Học tập: thẻ mới có trong lượt ôn.
7. **(④ Gợi nhớ đúng lúc)** Mở một việc sắp hạn: thẻ "Ôn nhanh 3 thẻ trước khi làm".
8. **Bản đồ** → bật "Chỉ vòng Tri–Hành": thấy rõ các vòng tím → xanh lá.
9. **Báo cáo tuần:** tỉ lệ đúc kết, số bài học, ghi chú "lớn lên" nhiều nhất.
10. Kết: *"Mỗi việc xong là một bài học; mỗi bài học quay lại giúp làm việc sau tốt hơn."* Nếu được hỏi về riêng tư: Admin chỉ thấy số đếm (có test chứng minh).

**Chuẩn bị dự phòng:** quay sẵn video màn hình của kịch bản này (phòng mất mạng hoặc máy lỗi); có sẵn bản seed để `migrate reset` nhanh.

---

## 6. Khảo sát người dùng (đánh giá thực nghiệm cho Chương 4/5)

**Mục tiêu:** có số liệu trả lời câu hỏi hay gặp *"Đã có ai dùng thử chưa?"*.

- **Người tham gia:** 5–8 sinh viên (bạn cùng lớp/khoá), ẩn danh.
- **Thời lượng:** 30–40 phút mỗi người, có thể làm từ xa (chia sẻ màn hình).
- **Chuẩn bị:** tài khoản mới cho từng người (đăng ký trên bản Docker chạy local hoặc máy chủ thử); không dùng dữ liệu thật của họ.

**Nhiệm vụ** (ghi lại: hoàn thành có/không, thời gian, số lần cần gợi ý):

| # | Nhiệm vụ |
|---|---|
| T1 | Tạo Không gian từ mẫu "Học một kỹ năng mới" cho một kỹ năng bạn thích |
| T2 | Viết vào ghi chú "Lộ trình" một dòng mới rồi tạo việc từ dòng đó |
| T3 | Đánh dấu Xong một việc và ghi một bài học (có một dòng `Hỏi :: Đáp`) vào ghi chú gốc |
| T4 | Ôn thẻ vừa tạo ở trang Học tập |
| T5 | Mở bản đồ tri thức, chỉ xem vòng Tri–Hành |
| T6 | Xem báo cáo tuần và cho biết tỉ lệ đúc kết của mình |

**Bảng hỏi SUS** (Brooke, 1996). Bản dịch tiếng Việt do tác giả tự dịch, ghi rõ trong báo cáo. Thang 1 (Rất không đồng ý) đến 5 (Rất đồng ý):
1. Tôi nghĩ tôi sẽ muốn dùng hệ thống này thường xuyên.
2. Tôi thấy hệ thống phức tạp một cách không cần thiết.
3. Tôi thấy hệ thống dễ sử dụng.
4. Tôi nghĩ tôi sẽ cần người hỗ trợ kỹ thuật mới dùng được hệ thống này.
5. Tôi thấy các chức năng của hệ thống được kết hợp tốt với nhau.
6. Tôi thấy hệ thống có quá nhiều chỗ không nhất quán.
7. Tôi nghĩ hầu hết mọi người sẽ học cách dùng hệ thống này rất nhanh.
8. Tôi thấy hệ thống rất rườm rà khi dùng.
9. Tôi cảm thấy rất tự tin khi dùng hệ thống.
10. Tôi cần học nhiều thứ trước khi dùng được hệ thống này.

**Tính điểm SUS:** câu lẻ lấy `điểm − 1`, câu chẵn lấy `5 − điểm`; cộng lại rồi nhân 2,5 → thang 0–100. Thường lấy khoảng 68 làm mốc trung bình (kiểm tra lại nguồn mốc này trước khi trích).

**Câu hỏi riêng về vòng lặp** (thang 1–5):
- V1. Câu hỏi "Bạn rút ra gì?" giúp tôi nhìn lại công việc vừa làm.
- V2. Khung đúc kết xuất hiện đúng lúc, không gây phiền.
- V3. Tạo việc từ ghi chú giúp tôi biến kiến thức thành hành động cụ thể.
- V4. Tôi muốn tiếp tục dùng cách "làm xong thì đúc kết" sau buổi thử.

**Câu hỏi mở:** (1) Bạn thích điều gì nhất? (2) Điều gì cần cải thiện?

**Báo cáo kết quả:**
- Bảng tỉ lệ hoàn thành và thời gian trung bình theo nhiệm vụ.
- Điểm SUS trung bình, nhỏ nhất, lớn nhất.
- Trung bình V1–V4.
- Tóm tắt ý kiến mở theo nhóm.
- **Nêu rõ hạn chế:** mẫu nhỏ, thời gian dùng ngắn, người tham gia là bạn bè nên có thể thiên lệch.

Bảng hỏi làm bằng Google Form; dữ liệu thô lưu ở `report/references/khao_sat/`, **không ghi tên người tham gia**.
