# 06 — Mở rộng

> **Cập nhật 24/11 (QD-76):** danh sách việc con («- [ ]») không còn lấy từ mô tả mà lưu ở cột `steps`; `parseChecklist(description)` dưới đây chỉ còn dùng khi nhập dữ liệu cũ.

> Làm **sau khi lõi L1–L8 xong và test xanh**, theo thứ tự **A → B → C**. Mỗi mục là một đơn vị độc lập: làm xong mục nào thì commit mục đó, không làm dở dang nhiều mục cùng lúc.
> Ước lượng tính theo **buổi** (khoảng nửa ngày làm việc của Claude, đã gồm test và tài liệu).
> Migration của mở rộng đánh số tiếp từ 14 **theo thứ tự thực tế làm**. Tên gợi ý ghi ở từng mục.

| Bậc | Ý nghĩa | Mục | Thứ tự đề xuất |
|---|---|---|---|
| **A** | Rẻ, đúng câu chuyện vòng lặp: **nên làm** | A1–A8 | A1 → A2 → A3 → A8 → A7 → A4 → A6 → A5 |
| **B** | Giá trị cao, trung bình: **làm dần** | B1–B7 | B6 → B1 → B2 → B3 → B4 → B7 → B5 |
| **C** | Lớn: **làm sau cùng nếu còn thời gian**, không kịp thì đưa vào Chương 5 | C1–C6 | C1-lite → C1 → C3 → C4 → C2 → C5 → C6 |

---

## Bậc A

### A1 — Danh sách việc `- [ ]` trong ghi chú → tạo việc hàng loạt

**Mục đích:** ghi chú lộ trình có nhiều dòng `- [ ] …`, bấm một nút để biến các dòng đó thành việc. Ở chế độ Xem, mỗi dòng đã thành việc hiện chip trạng thái sống, nên ghi chú trở thành **bảng tiến độ của lộ trình**.

**Luật:**
- `parseChecklist(description)` (hàm thuần, `loop/spawn-text.ts`) lấy các dòng khớp `/^\s*[-*+]\s+\[( |x|X)\]\s+(.+)$/` → `{ lineIndex, checked, text }`.
- **Khớp dòng với việc đã sinh:** `normalizeExcerpt(stripListPrefix(dòng)) === normalizeExcerpt(stripListPrefix(label))`, so sánh không phân biệt hoa thường.
- Hộp thoại tạo hàng loạt chỉ liệt kê dòng **chưa tick và chưa có việc khớp**; mặc định chọn tất cả; tối đa 20 dòng một lần.
- Tuỳ chọn **"Nối tiếp theo thứ tự"**: dòng sau phụ thuộc (`DEPENDS_ON`) dòng trước.
- **A1b (tuỳ chọn) đồng bộ dấu tick:** ghi chú có bật `metadata.syncChecklist = true` (công tắc trong khối Áp dụng) thì khi việc sinh từ dòng `- [ ] X` chuyển sang Xong, máy chủ sửa đúng dòng đó thành `- [x] X`; mở lại thì về `- [ ] X`. Chỉ sửa khi tìm thấy **đúng một** dòng khớp. Không có hoặc có nhiều dòng khớp thì bỏ qua, không báo lỗi.

**API:** `POST /loop/spawn/batch`
```json
{ "sourceId": "…", "items": [ { "excerpt": "- [ ] Bước 1: …", "title": null } ], "dueDate": null, "spaceIds": null, "chain": true }
```
→ `201 { "created": [ { "id": "…", "title": "…", "relationId": "…" } ] }`. Tất cả trong **một transaction**, lỗi một dòng thì huỷ cả lô.

**Giao diện:** khối Áp dụng có nút `＋ Tạo việc từ {n} dòng - [ ]` (ẩn khi n = 0). `MarkdownView` nhận thêm prop `spawnedByExcerpt: Map<string, {id,title,status,type}>`; bộ hiển thị `li` riêng so khớp chữ của dòng (bỏ danh sách con), khớp thì thêm chip `→ ✓ {title}` bấm được.

**Test:** U-CL-01…06 (parse, khớp, bỏ qua dòng đã tick, gạch đầu dòng `*`/`+`, dòng thụt lề, chữ hoa thường); E-SP-07 (tạo lô + `chain`); E-SP-08 (đồng bộ dấu tick).
**Ước lượng:** 1 buổi.

### A2 — Kho tri thức (`/library`)

**Mục đích:** một trang để duyệt toàn bộ kiến thức (Ghi chú + Tài liệu) kèm số liệu vòng lặp, để thấy kiến thức "đang sống".

**API:** `GET /loop/library?spaceId=&type=NOTE|REFERENCE&has=lessons|applied|cards&sort=updated|lessons|recentLesson|title&search=&limit=30&offset=0`
```json
{ "total": 42, "items": [ { "id": "…", "type": "NOTE", "title": "Docker cơ bản", "excerpt": "Docker đóng gói…", "updatedAt": "…",
  "spaces": [ { "id": "…", "name": "Học Docker", "icon": "🐳" } ],
  "lessons": 3, "lastLessonAt": "…", "applied": { "done": 2, "total": 3 }, "cards": { "total": 5, "due": 2 } } ] }
```
- `excerpt`: 200 ký tự đầu, đã bỏ ký hiệu Markdown và mục "Bài học thực hành".
- `search` tìm trong tiêu đề và nội dung (`ILIKE`).
- Số liệu nạp theo lô (≤ 6 truy vấn).

**Giao diện:** lưới thẻ giống lăng kính Học; thanh lọc (Không gian, loại, "Có bài học", "Đang áp dụng", "Có thẻ cần ôn"), ô tìm kiếm, sắp xếp. Bấm thẻ thì mở khung chi tiết. Sidebar nhóm HỌC hiện mục "Kho tri thức".
**Test:** E-LB-01…03 (lọc, sắp xếp, cách ly người dùng).
**Ước lượng:** 1 buổi.

### A3 — Nhật ký bài học (`/reflections`) + xuất Markdown

**Mục đích:** xem lại mọi bài học theo dòng thời gian, như một nhật ký học tập; xuất ra file để đưa vào báo cáo hoặc lưu trữ.

**API:**
- Dùng `GET /loop/reflections`, thêm tham số `spaceId` (lọc theo Không gian của mục nguồn) và `objectType`.
- `GET /loop/reflections/export?from=&to=` → `text/markdown; charset=utf-8`, tải về tên `bai-hoc_<from>_<to>.md`:
  ```
  # Nhật ký bài học (26/10/2026 – 01/11/2026)

  ## 31/10/2026

  ### Từ việc: Viết Dockerfile cho backend → Ghi chú: Docker cơ bản
  <nội dung>
  ```

**Giao diện:** nhóm theo ngày (giờ VN), mỗi mục là thẻ (nguồn → ghi chú, nội dung qua `MarkdownView`); bộ lọc khoảng ngày và Không gian; nút `Xuất Markdown`. Sidebar nhóm ĐÚC KẾT hiện mục "Nhật ký bài học".
**Test:** E-RF-14 (lọc), E-RF-15 (xuất đúng định dạng, đúng múi giờ).
**Ước lượng:** 0,5–1 buổi.

### A4 — Nhãn cho liên kết tạo tay (hoàn tất QD-09)

**Mục đích:** khi nối hai mục bằng tay, ghi một dòng "vì sao nối" (ví dụ: *"dùng công thức ở đây"*).
**API:** `PATCH /relations/:id { "label": "…" }` (mới; ≤ 300 ký tự; chuỗi rỗng → `null`). `POST /relations` đã nhận `label` từ lõi.
**Giao diện:** ô "Nhãn (vì sao nối?)" khi thêm liên kết trong khung chi tiết; nhãn hiện mờ dưới mỗi liên kết, bấm để sửa; bản đồ hiện nhãn khi rê chuột lên cạnh.
**Test:** E-RL-01 (sửa nhãn, nhãn quá dài, sửa liên kết của người khác → 404).
**Ước lượng:** 0,5 buổi.

### A5 — Thống kê vòng lặp cho Admin

**Mục đích:** Admin thấy hệ thống có được dùng theo đúng triết lý không, mà vẫn **không đọc nội dung**.
**Dữ liệu:** khối `loop` của `GET /admin/stats` ([04 §3.9](04_API.md)).
**Giao diện:** trang Quản trị thêm biểu đồ cột chồng 14 ngày (đã ghi / bỏ qua), số việc tạo từ ghi chú, số người dùng có đúc kết. Dùng lại cách vẽ biểu đồ đang có.
**Test:** E-AD-01 mở rộng: phản hồi không chứa chuỗi nội dung bài học hay tiêu đề nào.
**Ước lượng:** 0,5 buổi.

### A6 — Hướng dẫn lần đầu

**Mục đích:** người mới hiểu vòng lặp trong 30 giây.
**Hành vi:** lần đầu vào Tổng quan (`localStorage['onboarding:v1']` chưa có, bọc `try/catch`) thì hiện thẻ 3 bước:
1. `Ghi chú → Tạo việc`: bôi đen một dòng trong ghi chú để biến kiến thức thành việc.
2. `Xong việc → Đúc kết`: hệ thống hỏi "Bạn rút ra gì?" và ghi vào ghi chú.
3. `Ôn đúng lúc`: dòng "Hỏi :: Đáp" thành thẻ ôn, được nhắc trước khi cần dùng.

Các nút: `Tạo Không gian mẫu «Học một kỹ năng mới»` (gọi `POST /spaces/from-template`, `templateId = skill`) · `Để sau` · `Không hiện lại`. Trang Hồ sơ có liên kết `Xem lại hướng dẫn`.
**Ước lượng:** 0,5 buổi.

### A7 — Kanban giữ thứ tự kéo thả

**Mục đích:** kéo thả thẻ trong một cột thì thứ tự được giữ lại (đã ghi trong hướng phát triển cũ).

**Dữ liệu** (migration `kanban_rank`): `objects.board_rank DOUBLE PRECISION NULL` + index `(user_id, status, board_rank)`.

**Luật** (hàm thuần `computeRank(before, after)`, `views/rank.ts`):
- Thả giữa A và B → `(rankA + rankB) / 2`.
- Thả lên đầu cột → `rankĐầu − 1`; xuống cuối → `rankCuối + 1`; cột rỗng → `0`.
- Thẻ chưa có rank: lần kéo đầu tiên trong cột đó, máy chủ đánh số lại cả cột 1…n theo thứ tự đang hiển thị.
- Hai rank kề nhau cách < `1e-9` → đánh số lại cả cột.
- Sắp xếp cột: `board_rank ASC NULLS LAST`, rồi thứ tự cũ.

**API:** `PATCH /views/kanban/move { objectId, status, beforeId?, afterId? }`. Phản hồi **giống `PATCH /objects/:id`**, gồm cả `reflection` khi kéo sang Xong, để khung hỏi vẫn hoạt động.
**Test:** U-KB-01…04 (tính rank), E-KB-01 (kéo sang Xong có `reflection`).
**Ước lượng:** 1 buổi.

### A8 — Thêm nhanh bằng câu thường (không cần AI)

**Mục đích:** gõ *"Nộp chương 2 thứ 6 17h !cao @Đồ án ~2h"* thì ra việc có hạn, ưu tiên, Không gian, ước lượng. Đây là **thuật toán tự cài đặt** (đưa vào báo cáo), chạy không cần AI.

**Hàm thuần** `parseQuickAdd(text, now)` trong `backend/src/planning/quick-add.ts`, bản sao ở `frontend/lib/quick-add.ts` để xem trước:

| Thành phần | Cú pháp nhận (không phân biệt hoa thường, có/không dấu) | Kết quả |
|---|---|---|
| Ngày | `hôm nay`/`nay`, `mai`/`ngày mai`, `kia`/`ngày kia`, `thứ 2`…`thứ 7`/`t2`…`t7`, `chủ nhật`/`cn`, `tuần sau` (thứ Hai tuần sau), `cuối tuần` (thứ Bảy), `dd/mm`, `dd/mm/yyyy` | `dueDate` |
| Giờ | `17h`, `17h30`, `17:30`, `5h chiều`, `9 giờ tối`, `8h sáng` (`chiều`/`tối` cộng 12 với 1–11) | Giờ của `dueDate` |
| Ưu tiên | `!thấp`, `!tb`, `!cao`, `!gấp` hoặc `!1`…`!4` | `LOW`/`MEDIUM`/`HIGH`/`URGENT` |
| Không gian | `@Tên` (gạch dưới = khoảng trắng) hoặc `@"Tên có dấu cách"`; khớp tiền tố, bỏ dấu | `spaceId` (Không gian đầu tiên khớp) |
| Ước lượng | `~30p`, `~45ph`, `~2h`, `~1h30` | `estimatedMinutes` |
| Tiêu đề | Phần chữ còn lại, gộp khoảng trắng | `title` |

- **"thứ N":** ngày gần nhất có thứ đó và **≥ hôm nay**. Nếu đúng là hôm nay mà không ghi giờ hoặc giờ đã qua thì cộng 7 ngày.
- **Có ngày, không có giờ** → 23:59 giờ VN.
- **Có giờ, không có ngày** → hôm nay; giờ đã qua thì ngày mai.
- Năm thiếu → năm nay; ngày đã qua hơn 7 ngày → năm sau.

**Giao diện:** ô `＋ Thêm nhanh` ở Tổng quan và Hộp nhận, cùng một chế độ trong bảng lệnh `Ctrl+K`. Trong lúc gõ hiện chip xem trước (📅 ngày giờ, ❗ ưu tiên, 📁 Không gian, ⏱ ước lượng). `Enter` thì tạo; `Shift+Enter` thì mở biểu mẫu đầy đủ đã điền sẵn.
**Test:** U-QA-01…24 (mỗi cú pháp ở bảng; ranh giới nửa đêm; thứ trùng hôm nay; `@` không khớp; nhiều ngày cùng lúc → lấy cái đầu).
**Ước lượng:** 1–1,5 buổi.

---

## Bậc B

### B1 — Trợ lý AI có người duyệt (QD-13)

**Nguyên tắc:** mặc định **tắt** (không có khoá API thì ẩn mọi nút AI); **chỉ chạy khi người dùng bấm**; hiện rõ nội dung sẽ gửi đi; **không bao giờ tự lưu**, mọi kết quả là bản nháp để người dùng sửa; giới hạn lượt mỗi ngày; Admin chỉ thấy số lượt.

**Hạ tầng** (`backend/src/ai/`):
- Giao diện `AiProvider { complete(system: string, user: string, opts: { json?: boolean; maxTokens: number }): Promise<string> }`, hai bản cài đặt `anthropic.provider.ts` và `gemini.provider.ts` (gọi HTTP bằng `fetch`, không thêm SDK).
- Biến môi trường: `AI_PROVIDER` (`none` | `anthropic` | `gemini`, mặc định `none`), `AI_API_KEY`, `AI_MODEL` (ví dụ `claude-haiku-5-5`), `AI_DAILY_LIMIT` (30), `AI_TIMEOUT_MS` (20000).
- Migration `ai_usage`: bảng `ai_usage(user_id, day_key CHAR(10), count INT)`, khoá chính `(user_id, day_key)`, `day_key` theo giờ VN.
- **Khi bắt đầu code phần này: tra tài liệu API mới nhất của nhà cung cấp đã chọn** (tên model, định dạng request).

**Endpoint:**

| Endpoint | Đầu vào gửi cho AI | Kết quả (đã kiểm tra hợp lệ) |
|---|---|---|
| `GET /ai/status` | — | `{ enabled, remainingToday }` |
| `POST /ai/lesson-draft { objectId }` | Tiêu đề, mô tả (≤ 4.000 ký tự), tên việc con, tiêu đề + 2.000 ký tự đầu của ghi chú gốc | `{ draft }`: 2–5 câu, có thể kèm 1–3 dòng `Hỏi :: Đáp` |
| `POST /ai/cards { noteId }` | Nội dung ghi chú (≤ 8.000 ký tự) | `{ cards: [{ front ≤ 200, back ≤ 500 }] }`, tối đa 10, không chứa `::` bên trong |
| `POST /ai/parse-task { text }` | Câu người dùng gõ + danh sách tên Không gian | Như kết quả A8. AI tắt thì dùng A8. |
| `POST /ai/weekly-summary { offset }` | Số liệu báo cáo tuần (không gửi nội dung bài học) | `{ paragraph }` ≤ 120 từ |

- Yêu cầu JSON có lược đồ chặt. Trả sai lược đồ → 502 `AI trả lời không hợp lệ, hãy thử lại`.
- Lỗi khác: 503 `Chưa cấu hình AI`, 429 `Hết lượt AI hôm nay ({n} lượt)`, 504 `AI phản hồi quá lâu`.

**Giao diện:**
- `✨ Gợi ý` trong `ReflectDialog`: ô trống thì điền vào; ô đã có chữ thì hỏi trước rồi nối xuống dưới.
- `✨ Đề xuất thẻ ôn` trong khung chi tiết Ghi chú: danh sách có ô chọn, bấm `Thêm vào ghi chú` thì nối các dòng `Hỏi :: Đáp` vào cuối mục `## Ghi nhớ` (chưa có thì tạo mục).
- `✨ Tóm tắt tuần` trong Báo cáo tuần.
- Lần đầu dùng hiện thông báo: `Nội dung bạn chọn sẽ được gửi tới dịch vụ AI ({nhà cung cấp}) để tạo gợi ý. Không có gì được lưu nếu bạn không bấm Lưu.`

**Test:** nhà cung cấp được giả lập (mock); U-AI-01…05 (kiểm tra JSON thẻ, cắt độ dài, loại `::`); E-AI-01 (tắt → 503); E-AI-02 (vượt lượt → 429); E-AI-03 (cách ly: không gửi được ghi chú của người khác → 404).
**Ước lượng:** 2 buổi.

### B2 — PWA và thông báo đẩy

**Mục đích:** cài ứng dụng lên màn hình chính; nhận nhắc hạn, nhắc đúc kết **ngay cả khi không mở web**.

- **Frontend:** `app/manifest.ts` (tên `Tri Hành`, `short_name: 'Tri Hành'`, icon 192/512, màu chủ đạo); `public/sw.js` xử lý `push` (hiện `title`, `body`, `tag = dedupeKey`) và `notificationclick` (mở hoặc focus `data.url`). Chỉ đăng ký service worker khi người dùng bật đẩy.
- **Migration `push_subscriptions`:** `push_subscriptions(id, user_id FK cascade, endpoint TEXT UNIQUE, p256dh TEXT, auth TEXT, user_agent VARCHAR(200), fail_count INT DEFAULT 0, created_at, last_success_at)`.
- **Biến môi trường:** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:`…); thư viện `web-push`.
- **API:** `GET /push/public-key` · `POST /push/subscriptions { endpoint, keys: { p256dh, auth } }` (theo `endpoint`, có rồi thì gán lại cho người dùng hiện tại) · `DELETE /push/subscriptions { endpoint }` · `POST /push/test`.
- **Gửi:** mỗi khi `NotificationsService` tạo thông báo (đã qua giờ yên lặng), gửi tới mọi đăng ký của người dùng. Payload `{ title, body: message, url, tag }`, trong đó `url` lấy theo `data` (ví dụ `/?open=<id>&reflect=1`). Lỗi 404/410 thì xoá đăng ký; lỗi khác tăng `fail_count`, tới 5 thì xoá.
- **Giao diện:** Hồ sơ → công tắc `Thông báo đẩy trên thiết bị này`. iPhone chỉ nhận được khi đã "Thêm vào Màn hình chính" (iOS 16.4 trở lên), nên ghi dòng hướng dẫn. Đẩy cần HTTPS (localhost vẫn được).
- **Test:** U-PS-01 (tạo payload); E-PS-01…03 (đăng ký, huỷ, cách ly); kiểm thủ công trên Android/Chrome.
- **Ước lượng:** 1,5 buổi.

### B3 — Tệp đính kèm

- **Migration `attachments`:** `attachments(id, user_id, object_id FK cascade, file_name VARCHAR(255), mime VARCHAR(100), size_bytes INT, storage_key VARCHAR(100) UNIQUE, sha256 CHAR(64), created_at)` + `CHECK (size_bytes > 0 AND size_bytes <= 10485760)`.
- **Lưu trữ:** đĩa cục bộ `UPLOAD_DIR` (mặc định `./uploads`; Docker dùng volume `uploads`). Đường dẫn `<userId>/<uuid>`; **không bao giờ dùng tên gốc trên đĩa**.
- **Giới hạn:** 10 MB/tệp, 200 MB/người dùng, 20 tệp/mục. Chỉ nhận: pdf, png, jpeg, webp, gif, txt, md, csv, docx, xlsx, pptx, zip. Ảnh và pdf kiểm tra thêm chữ ký đầu tệp (magic bytes).
- **API:** `POST /objects/:id/attachments` (multipart `file`, throttle 10 lần/phút) · `GET /objects/:id/attachments` · `GET /attachments/:id/download` (`Content-Disposition: attachment; filename*=UTF-8''…`) · `GET /attachments/:id/view` (chỉ ảnh/pdf, header `Content-Security-Policy: sandbox`) · `DELETE /attachments/:id`.
- **Vòng đời:** xoá vĩnh viễn mục thì xoá tệp sau khi CSDL commit (lỗi xoá tệp chỉ ghi log). Xuất dữ liệu chỉ kèm **danh sách** tệp, giao diện ghi rõ điều này.
- **Giao diện:** khung chi tiết có mục `Tệp đính kèm`: vùng kéo thả, danh sách (biểu tượng, dung lượng, tải về, xoá qua `ConfirmDialog`), ảnh có hình thu nhỏ.
- **Test:** E-AT-01…06 (tải lên/xuống, sai loại, quá cỡ, vượt hạn mức, cách ly, xoá mục kéo theo tệp).
- **Ước lượng:** 1,5 buổi.

### B4 — Gợi ý xếp lịch (KH-04)

**Hàm thuần** `planBlocks(tasks, busy, opts)` (`planning/schedule.ts`):
- **Việc được xét:** chưa xong, có `estimatedMinutes`, không bị chặn bởi việc phải làm trước.
- **Thứ tự:** theo điểm của `scoring.ts` (dùng lại).
- **Khoảng trống:** trong `opts.days` ngày tới, giới hạn mỗi ngày `[dayStart, dayEnd]` (mặc định 08:00–22:00 giờ VN), trừ các khoảng bận (Sự kiện, khối đã đặt).
- Mỗi khối dài 25–120 phút (việc dài thì chia nhỏ), nghỉ 10 phút giữa các khối, phải **trước hạn chót**.
- **Kết quả:** `{ blocks: [{ taskId, start, end, reason }], unplaced: [{ taskId, reason }] }`. `reason` ví dụ `Hạn 03/11, còn trống chiều 01/11`, `Không đủ chỗ trước hạn`.

**API:**
- `GET /planning/schedule-suggestions?days=7&dayStart=08:00&dayEnd=22:00`
- `POST /planning/schedule-suggestions/accept { blocks }`: tạo Sự kiện `⏱ {tên việc}` nối `RELATES_TO` với việc, `metadata.blockFor = taskId`, cùng Không gian với việc.

**Giao diện:** trang Lịch có nút `Gợi ý xếp lịch` → các khối gợi ý hiện mờ; nút `Nhận tất cả` / nhận từng khối / `Bỏ`.
**Test:** U-PB-01…10.
**Ước lượng:** 1,5 buổi.

### B5 — Email

- Bản tin sáng (07:00 giờ VN, cùng nội dung `DAILY_DIGEST`) và nhắc đúc kết tối Chủ nhật, gửi qua email **nếu đã cấu hình SMTP và người dùng bật**.
- **Migration `email_prefs`:** `notification_settings.email_digest BOOLEAN DEFAULT false`, `email_weekly BOOLEAN DEFAULT false`.
- Mẫu HTML đơn giản, tiếng Việt, có nút mở ứng dụng (`APP_URL`). Chân email có liên kết tới `/profile#thong-bao` để tắt.
- **Test:** E-ML-01 (bật/tắt; SMTP chưa cấu hình thì ghi log như chế độ dev hiện có).
- **Ước lượng:** 0,5–1 buổi.

### B6 — Test giao diện tự động (Playwright)

- Thư mục `frontend/e2e/`, cấu hình `playwright.config.ts` với `baseURL` lấy từ biến môi trường. Mỗi test tự đăng ký người dùng mới qua API.
- **Luồng:**
  - P1 đăng ký/đăng nhập.
  - P2 tạo việc 90 phút → Xong → khung đúc kết → lưu vào ghi chú mới → ghi chú có bài học.
  - P3 bôi đen dòng trong ghi chú → Tạo việc → khối Áp dụng hiện 0/1.
  - P4 lăng kính Làm/Học.
  - P5 bản đồ, bật "Chỉ vòng Tri–Hành".
  - P6 Báo cáo tuần có thẻ vòng lặp.
- Chạy: `npx playwright test`, khi dev server và CSDL test đang chạy.
- **Ước lượng:** 1 buổi. Nên làm **sớm nhất trong bậc B** để giữ an toàn cho các phần sau.

### B7 — Nhập Markdown / Obsidian

- `POST /import/markdown` (multipart): nhiều tệp `.md`, `.txt` **hoặc** một `.zip` (≤ 5 MB; giải nén thật tổng ≤ 20 MB; ≤ 2000 mục), kèm `spaceId` tuỳ chọn; tổng một lần tải lên ≤ 25 MB, tối đa 500 ghi chú, 10 lần / phút (QD-98, QD-100). Chữ đọc theo UTF-8, hoặc UTF-16 khi tệp có BOM.
- Mỗi tệp thành một Ghi chú: tiêu đề lấy `# H1` đầu tiên hoặc tên tệp; nội dung bỏ phần YAML front-matter; tệp rỗng thì bỏ qua.
- Tạo xong **tất cả** thì chạy `syncMentions` cho từng ghi chú (hai lượt, để `[[ ]]` giữa các tệp nhập trỏ được tới nhau), sau đó `syncCards`.
- **An toàn zip:** chỉ đọc trong bộ nhớ, không ghi ra đĩa; bỏ qua đường dẫn chứa `..`, đường dẫn tuyệt đối (chống zip slip) và tệp ẩn; chỉ lấy `.md`, `.txt`; đếm theo số byte giải nén thật (`common/zip-safe`), không tin kích thước khai báo. Không nhận `.docx` (đổi Word sang Markdown mất định dạng; Trợ lý AI đọc được Word).
- **Kết quả:** `{ created, skipped: [{ file, reason }] }`.
- **Test:** E-IM-01…04 (E-IM-03 «bom zip», E-IM-04 `.txt`).
- **Ước lượng:** 1 buổi.

---

## Bậc C

### C1 — Cộng tác nhóm (QD-23)

**Mục đích:** chia sẻ một Không gian cho bạn cùng nhóm đồ án hoặc lớp: cùng xem/sửa mục, giao việc, bình luận, xem hoạt động. **Không phá mô hình cá nhân:** Không gian riêng vẫn riêng.

#### C1-lite — Chia sẻ chỉ xem bằng liên kết (làm trước, 1 buổi)
- **Migration `space_share_links`:** `space_share_links(id, space_id FK cascade, token_hash CHAR(64), created_at, revoked_at)`.
- **API:** `POST /spaces/:id/share-link` → `{ url }` (token ngẫu nhiên 32 byte, chỉ lưu băm SHA-256, giống cách đặt lại mật khẩu) · `DELETE /spaces/:id/share-link` · `GET /shared/:token` (công khai, throttle) → Không gian + các mục `ACTIVE` (tiêu đề, loại, trạng thái, hạn, nội dung ghi chú). **Không** trả `reflections`, thẻ ôn hay thông tin tài khoản.
- **Trang `/shared/[token]`:** chỉ đọc, `noindex`, ghi rõ `Được chia sẻ bởi {tên hiển thị}`.

#### C1 đầy đủ
**Dữ liệu** (migration `collaboration`):
- `space_members(space_id, user_id, role SpaceRole{OWNER,EDITOR,VIEWER}, joined_at)`, khoá chính `(space_id, user_id)`. Khi chia sẻ lần đầu thì tạo dòng OWNER cho chủ Không gian.
- `space_invites(id, space_id, email, role, token_hash CHAR(64), invited_by, expires_at (7 ngày), accepted_at, created_at)`; mỗi email chỉ có một lời mời đang chờ trong một Không gian.
- `objects.assignee_id UUID NULL` FK users (SetNull) + `CHECK (assignee_id IS NULL OR type = 'TASK')`.
- `comments(id, object_id FK cascade, user_id, content TEXT ≤ 5000, created_at, edited_at, deleted_at)`.
- `activities(id, space_id FK cascade, actor_id, object_id NULL (SetNull), action VARCHAR(40), data JSONB, created_at)` + index `(space_id, created_at DESC)`.
- `spaces.is_shared BOOLEAN DEFAULT false`.

**Luật quyền (VR):**

| Mã | Luật |
|---|---|
| VR1 | Người dùng **thấy** mục O nếu O là của mình, **hoặc** O nằm trong một Không gian mà mình là thành viên |
| VR2 | Thành viên chỉ thấy **vị trí** (gán Không gian) của O trong các Không gian mình tham gia; Không gian riêng của chủ O bị ẩn |
| VR3 | **Sửa** O: chủ O, hoặc EDITOR/OWNER của một Không gian chung chứa O |
| VR4 | **Lưu trữ / Thùng rác / xoá** O: chỉ chủ O. **Gỡ O khỏi Không gian chung:** EDITOR trở lên |
| VR5 | **Tạo mục** trong Không gian chung: EDITOR trở lên; mục mới thuộc người tạo |
| VR6 | **Nối liên kết:** cần quyền sửa mục `from` và quyền xem mục `to`; người xem không thấy liên kết tới mục mình không được xem |
| VR7 | Phần **cá nhân giữ cá nhân**: "Hôm nay làm gì?", báo cáo tuần, thẻ ôn và lượt ôn, thông báo, nhật ký `reflections`. Bản 1: thẻ ôn từ ghi chú chung chỉ chủ ghi chú ôn được. Bản 2: bảng trạng thái thẻ riêng cho từng người. |
| VR8 | **Bài học ghi vào ghi chú chung thì cả nhóm thấy chữ** ("bài học chung của nhóm"). `ReflectDialog` cảnh báo: `Ghi chú này đang chia sẻ với {n} người.` |
| VR9 | Admin vẫn chỉ thấy số đếm |

**Cách làm:** thêm `AccessService` với `visibleObjectWhere(userId)`, cụ thể là `{ OR: [{ userId }, { spaceObjects: { some: { space: { members: { some: { userId } } } } } }] }`, cùng `canView`/`canEdit`/`canManage`. Thay các chỗ đang lọc `userId` khi truy cập **qua Không gian**. Các trang chung (Kanban, Lịch, Tổng quan) mặc định chỉ hiện `của tôi + được giao cho tôi`.

**API:**
- `POST /spaces/:id/invites { email, role }` (gửi email bằng MailService) · `POST /invites/accept { token }`
- `GET /spaces/:id/members` · `PATCH /spaces/:id/members/:userId { role }` · `DELETE /spaces/:id/members/:userId` (rời nhóm / mời ra)
- `PATCH /objects/:id { assigneeId }` (người được giao phải là thành viên)
- `GET`/`POST /objects/:id/comments` · `PATCH`/`DELETE /comments/:id` (chỉ tác giả)
- `GET /spaces/:id/activity?limit=50&before=`

**Thông báo mới** (TB-10): `INVITED`, `ASSIGNED`, `COMMENTED`, `MENTIONED` (gõ `@tên` trong bình luận).

**Cập nhật dữ liệu:** bản 1 tự tải lại mỗi 30 giây ở trang Không gian chung (`refetchInterval`); bản 2 dùng luồng sự kiện máy chủ (SSE, `/events`).

**Giao diện:** nút `Chia sẻ` ở đầu trang Không gian (hộp thoại thành viên + mời bằng email + liên kết chỉ xem); dãy ảnh đại diện thành viên; ô chọn người được giao trong khung chi tiết việc; mục `Bình luận` trong khung chi tiết (mục ở Không gian chung); tab `Hoạt động`; bộ lọc `Được giao cho tôi`.

**Test:** ma trận cách ly e2e (người xem không sửa được; người ngoài nhận 404; vị trí riêng bị ẩn; EDITOR không xoá được mục của người khác; rời nhóm thì mất quyền ngay).
**Ước lượng:** 2–3 tuần. Chỉ làm khi A và B đã xong sớm; nếu không, làm C1-lite và đưa C1 vào Chương 5.

### C2 — Thuộc tính tuỳ biến (thay cho Tag)
- **Dữ liệu:** `property_defs(id, user_id, space_id NULL, name, type {TEXT, NUMBER, DATE, SELECT, CHECKBOX}, options JSONB, position)`; `property_values(object_id, def_id, value JSONB)`, khoá chính `(object_id, def_id)`.
- Lọc và hiển thị cột trong kiểu xem danh sách; Không gian có bộ thuộc tính riêng (ví dụ "Môn học" có "Số tín chỉ").
- **Ước lượng:** 1–1,5 tuần.

### C3 — Bảo mật nâng cao
- **Cookie `HttpOnly` + làm mới token xoay vòng:** bảng `refresh_tokens(id, user_id, token_hash, family_id, expires_at, revoked_at, replaced_by)`; dùng lại token cũ thì thu hồi cả họ token. Chống CSRF bằng `SameSite=Lax` cộng token kép cho các lệnh thay đổi dữ liệu.
- **Xác thực hai lớp TOTP:** `users.totp_secret` (mã hoá bằng khoá trong biến môi trường), mã dự phòng lưu băm; đăng nhập thêm bước 2.
- **Ước lượng:** 1 tuần.

### C4 — FSRS thay cho SM-2 (tuỳ chọn theo người dùng)
- Cài thuật toán FSRS dạng hàm thuần, chọn được SM-2/FSRS trong cài đặt. Migration thêm `flashcards.stability`, `difficulty`. So sánh tỉ lệ nhớ hai thuật toán trong báo cáo tuần.
- **Phải lấy công thức và tham số từ nguồn chính thức (dự án open-spaced-repetition)** khi làm.
- **Ước lượng:** 1 tuần.

### C5 — Hỏi đáp trên dữ liệu của mình (AI-05)
- Cần B1. Dùng tiện ích `pgvector` cho PostgreSQL; bảng `note_embeddings(note_id, chunk_index, content, embedding VECTOR(n))`.
- `POST /ai/ask { question }`: lấy k đoạn gần nhất rồi trả lời **kèm trích dẫn ghi chú**. Chỉ tìm trong dữ liệu của chính người dùng.
- **Ước lượng:** 1–2 tuần.

### C6 — Dùng ngoại tuyến
- Service worker lưu sẵn khung ứng dụng; hàng đợi tạo/sửa trong IndexedDB khi mất mạng, có mạng lại thì đồng bộ. Xung đột xử lý theo `updatedAt` (bản sửa sau thắng, báo cho người dùng).
- **Ước lượng:** 1–2 tuần.
