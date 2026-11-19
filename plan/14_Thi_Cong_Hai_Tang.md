# 14 — Bản thi công: thiết kế lại hai tầng (Ngoài / Trong)

> **Viết ngày 19/11/2026**, sau khi bàn ở plan/12 (mục 6.1–6.17) và bạn trả lời thêm 6 câu hỏi lúc 15:00–15:10.
> - **Quan hệ với plan khác:** plan/12 mục 6 là phần thiết kế (ý bạn, phân tích). File này là **bản thi công**: làm gì, ở file nào, kiểm tra ra sao. Chỗ nào hai file khác nhau thì **theo file này**. plan/13 là sổ ghi nhận xét khi bạn xem thử. plan/11 (bảo mật) làm sau đợt này.
> - **Cách dùng:** làm lần lượt **H0 → H13**. Mỗi bước có phần **Kiểm tra**; đạt mới sang bước sau. Hai chỗ 👁 là lúc dừng để bạn xem bằng mắt (`npm run dev`); Claude ghi nhận xét vào plan/13 rồi sửa. **Test tự động chỉ chạy một lần ở H12** (test vẫn viết ngay trong từng bước).
> - **Quy tắc khi làm:** không push; mỗi bước một commit, chỉ `git add` đúng file; sau commit đổi tên tệp `.lock` còn sót trong `.git`; **không xoá bảng hay cột** (chỉ thêm); số dòng có thể lệch, tìm theo tên hàm.
> - **Kiểm tra trong máy ảo:** `$HOME/scratch/be/sync.sh` rồi `gen.sh` (sinh Prisma Client khi đổi schema), tsc, jest unit; `$HOME/scratch/fe/sync.sh` rồi tsc. Máy ảo không chạy được CSDL, e2e, Playwright, `next build`.

---

## 1. Mục tiêu

Hệ thống là **một nơi vừa học vừa làm**. Không chia menu theo Học/Làm nữa mà chia **hai tầng** như Firebase, Figma, Canva:

- **Ngoài** (Trang chủ): thấy toàn cảnh mọi Không gian, học và làm cùng lúc.
- **Trong** (một Không gian): làm việc của Không gian đó, chỉ với tính năng nó cần.

**Ba luật** (dùng để quyết mọi chỗ phân vân về sau):
1. Ngoài = gộp mọi Không gian, chỉ xem và dẫn vào; không có tính năng.
2. Trong = một Không gian: lõi luôn có (Tổng quan, Việc, Ghi chú, Lịch), còn lại là tính năng bật/tắt trong Cài đặt Không gian.
3. Mỗi mục thuộc **đúng một** Không gian.

---

## 2. Quyết định đã chốt

| Mã | Quyết định | Ai chốt (19/11) |
|---|---|---|
| HT-01 | Bỏ nhóm Học/Làm trên menu; hệ thống = lõi chung + tính năng | Bạn, 14:35 |
| HT-02 | Hai tầng Ngoài/Trong, mỗi tầng một menu; bỏ ô chọn «Tất cả / Không gian» kiểu bộ lọc | Bạn, 14:45 |
| HT-03 | Menu ngoài: + Thêm, Trang chủ, Không gian, Lịch, Báo cáo tuần, Đã ghim | Bạn, 14:56 |
| HT-04 | Menu trong: ← Trang chủ, tên Không gian ▾ ⚙, + Thêm, Tổng quan, Việc, Ghi chú, Lịch, tính năng đang bật, + Thêm tính năng | Claude chọn, bạn đồng ý 14:56 |
| HT-05 | Lõi luôn có: Tổng quan, Việc, Ghi chú, Lịch (vì 4 loại mục là lõi) | Claude chọn, 14:56 |
| HT-06 | Cách xem luôn có: Bảng Kanban (trong Việc), Bản đồ (trong Ghi chú) | Bạn, 15:05 |
| HT-07 | Tính năng bật theo **từng Không gian**: Mốc, Ôn tập, Tập trung. Thanh tiến độ là tuỳ chọn hiển thị ở tab Chung | Bạn, 14:45 và 15:05 |
| HT-08 | Gợi ý Học/Làm nằm ở **mẫu** lúc tạo Không gian. Tạo Không gian bằng mô tả cho AI: giai đoạn sau | Bạn, 14:56 |
| HT-09 | Thanh phải giống nhau ở hai tầng: Tìm, Thông báo, Cài đặt, Quản trị (admin), Sáng/Tối, Tài khoản. Tập trung là tính năng; đang chạy thì hiện đồng hồ nhỏ trên thanh phải | Bạn, 14:45 |
| HT-10 | Thanh công cụ chỉ có ở trang thật sự cần; bỏ hàng chip bật/tắt (MOD-05) | Bạn, 14:45 |
| HT-11 | Cài đặt hai cấp: Hệ thống (⚙ ở thanh phải) và Không gian (⚙ cạnh tên Không gian) | Bạn, 14:45 |
| HT-12 | Thông báo: một chuông chung; mỗi dòng ghi tên Không gian; ở trong lọc được «Chỉ Không gian này» | Bạn, 14:45 |
| HT-13 | Ở ngoài có trang «Tất cả việc», chỉ là link «Xem tất cả việc →» trên Trang chủ, không lên menu | Bạn, 15:05 |
| HT-14 | Mỗi mục thuộc **đúng một** Không gian (bỏ gán nhiều Không gian). Nối giữa các Không gian dùng liên kết | Bạn, 15:10 |
| HT-15 | Khi đăng ký tạo sẵn một Không gian trắng; là Không gian thường, đổi tên được (không có «Hộp nhận») | Bạn, 15:05 |
| HT-16 | Xoá Không gian = đưa cả Không gian và mục bên trong vào Thùng rác; khôi phục thì mục về theo; dọn Thùng rác mới xoá hẳn | Bạn, 15:10 |

Các điểm Claude tự chọn để làm được ngay nằm ở **mục 11**; bạn đổi được bất cứ lúc nào.

---

## 3. Thiết kế chi tiết

### 3.1 Hai tầng và đường dẫn

Giữ kiểu đường dẫn hiện có: **có `?space=` là ở Trong, không có là ở Ngoài**. Không đổi sang `/s/[id]/…` để khỏi sửa mọi trang.

| Trang | Ngoài (không có `?space`) | Trong (`?space=…`) |
|---|---|---|
| `/` | Trang chủ | Tổng quan Không gian |
| `/tasks` | Tất cả việc (không có trên menu) | Việc |
| `/calendar` | Lịch mọi Không gian | Lịch của Không gian |
| `/notes`, `/notes/[id]` | chuyển hướng (xem dưới) | Ghi chú |
| `/milestones`, `/review`, `/focus` | chuyển về `/spaces` | Mốc, Ôn tập, Tập trung (khi bật) |
| `/space-settings` (mới) | chuyển về `/spaces` | Cài đặt Không gian |
| `/spaces`, `/reports`, `/settings`, `/notifications`, `/trash`, `/archive`, `/admin` | chỉ ở ngoài | bỏ `?space`, hiện như ngoài |

- `/notes/[id]` không có `?space` (mở từ tìm kiếm, Trang chủ, thông báo): tải mục rồi thêm `?space=` của chính nó, tức là **mở một mục từ ngoài thì vào trong Không gian của nó**.
- Trang của tính năng đang tắt (vd `/review` khi Ôn tập tắt): về Tổng quan, báo «Tính năng này đang tắt».
- `?space=` sai, không có quyền hoặc Không gian đã vào Thùng rác: về `/`, báo «Không tìm thấy Không gian».
- `/tools` (cũ) → `/space-settings?tab=features` (redirect giữ tham số).
- Đổi Không gian bằng ▾: ở nguyên trang nếu trang đó có ở Không gian kia, không thì về Tổng quan.
- Vào một Không gian thì nhớ nó là «dùng gần nhất» (localStorage, bọc try/catch).

### 3.2 Menu ngoài
```
+ Thêm            C
Trang chủ
Không gian
Lịch
Báo cáo tuần
ĐÃ GHIM
  📁 Đồ án
  📁 Học Docker
```
- «Không gian» mở lưới thẻ. Bấm thẻ hoặc mục đã ghim → vào Tổng quan của Không gian đó.
- Không có Cài đặt, Tập trung ở đây (Cài đặt ở thanh phải, Tập trung là tính năng).

### 3.3 Menu trong
```
← Trang chủ
📁 Đồ án ▾       ⚙
+ Thêm            C
Tổng quan
Việc
Ghi chú
Lịch
TÍNH NĂNG          (chỉ hiện khi có ít nhất một tính năng bật)
  Mốc
  Ôn tập      5
  Tập trung
+ Thêm tính năng   (chỉ chủ Không gian)
```
- ▾ mở danh sách Không gian (đã ghim trước, rồi của mình, rồi chung) và «＋ Tạo Không gian».
- ⚙ mở `/space-settings`. Thành viên không phải chủ chỉ thấy tab Thành viên và nút Rời.
- Nút thu gọn menu (‹ ›) giữ như hiện nay.

### 3.4 Thanh phải (máy tính)
Tìm kiếm · Thông báo · Cài đặt · Quản trị (admin) · … · Sáng/Tối · Tài khoản.
- Đồng hồ Tập trung đang chạy: thêm nút nhỏ `⏱ 18:42` dưới Thông báo; bấm thì về trang Tập trung của Không gian đã bắt đầu. Hết phiên thì ẩn.
- Muốn vậy, trạng thái đồng hồ phải nằm ở layout (`FocusProvider`), không nằm trong trang `/focus` như bây giờ (`Pomodoro.tsx` đang giữ state trong trang nên rời trang là mất).

### 3.5 Thanh công cụ
Chỉ có ở trang cần thao tác:
- Trang ghi chú: ＋ Thêm thẻ (khi Không gian bật Ôn tập), gợi ý thẻ bằng AI (khi máy chủ bật AI).
- Trang Việc: Danh sách / Bảng, khung lọc.
- Lịch: hôm nay, ‹ ›, tuần.

Không có thanh chung cho cả Không gian. Xoá `SpaceToolbar`.

### 3.6 Tính năng của Không gian

| Khoá | Tên | Nhãn | Gắn vào đâu | Mặc định |
|---|---|---|---|---|
| `enableMilestones` | Mốc | Công việc | mục menu Mốc; khối Mốc ở Tổng quan; ô «Mốc của việc này» trong khung chi tiết | tắt |
| `enableReview` | Ôn tập | Học tập | mục menu Ôn tập (số thẻ đến hạn); nút ＋ Thêm thẻ; khối ở Tổng quan; khối trên Trang chủ; thông báo thẻ đến hạn | tắt |
| `enableFocus` (mới) | Tập trung | Chung | mục menu Tập trung; khối phút tập trung ở Tổng quan | tắt |

- Tuỳ chọn hiển thị ở tab Chung: `enableProgress` «Hiện thanh tiến độ ở Tổng quan».
- Khoá cũ `enableKanban`, `enableCalendar`, `enableNotes` máy chủ vẫn nhận nhưng giao diện **bỏ qua** (Bảng, Lịch, Ghi chú luôn có).
- Mẫu: Trống (không bật gì) · Học một kỹ năng mới (Ôn tập, Tập trung, tiến độ) · Đồ án / Dự án (Mốc, tiến độ) · Khách hàng / Freelance (Mốc).
- Gợi ý đúng lúc: ghi chú có dòng `Hỏi :: Đáp` mà Ôn tập đang tắt → dòng nhỏ «Bật Ôn tập để ôn các thẻ này»; chủ Không gian thấy nút bật nhanh.

### 3.7 Cài đặt

**Hệ thống** (`/settings`, giữ 5 tab): Tài khoản · Thông báo · Kết nối · Dữ liệu (nhập, xuất, Kho lưu trữ, Thùng rác) · Bảo mật.

**Không gian** (`/space-settings?space=…&tab=…`, trang mới):

| Tab | Nội dung | Lấy từ |
|---|---|---|
| Chung | tên, biểu tượng, màu, mô tả, mục tiêu, hạn chót, hiện thanh tiến độ | `SpaceSettingsDialog` (thêm tên, biểu tượng, màu: hiện **chưa có chỗ sửa**) |
| Tính năng | công tắc Mốc, Ôn tập, Tập trung, kèm nhãn và mô tả | trang `/tools` |
| Thành viên & chia sẻ | mời, vai trò, liên kết chỉ xem, rời Không gian | `ShareSpaceDialog` |
| Hoạt động | nhật ký (chỉ Không gian chung) | `ActivityDialog` |
| Lưu trữ & xoá | lưu trữ, xoá (vào Thùng rác) | menu ⋯ (`SpaceActions`) |

- Chỉ chủ đổi được Chung, Tính năng, Lưu trữ & xoá. Thành viên thấy tab Thành viên (xem) và Rời.
- Bỏ menu ⋯ trên Sidebar. «Ghim lên menu» còn ở thẻ trang Không gian và trong danh sách ▾.

### 3.8 Thông báo
- Một chuông ở thanh phải. Mỗi dòng có tên Không gian (khi thông báo gắn với một mục).
- Ở trong: khung thông báo có công tắc «Chỉ Không gian này».
- Loại chung: `SYSTEM`, `DAILY_DIGEST`, `INVITED`. Loại của Không gian: `DEADLINE_SOON`, `OVERDUE`, `EVENT_SOON`, `UNBLOCKED`, `ASSIGNED`, `COMMENTED`, `MENTIONED`, `STUDY_DUE`.
- `STUDY_DUE` chỉ đếm thẻ của Không gian đang bật Ôn tập.
- Tắt tiếng từng Không gian: để sau.

### 3.9 Mỗi mục thuộc đúng một Không gian
- **Tạo mục:** luôn chọn Không gian. Ở trong mặc định là Không gian đang ở; ở ngoài mặc định là Không gian dùng gần nhất, không có thì Không gian cũ nhất của mình. Máy chủ: thiếu `spaceId` thì dùng **Không gian mặc định** = Không gian của mình cũ nhất còn dùng (tạo mới nếu không có).
- **Khung chi tiết mục:** thay cụm «Không gian gắn kết» (nhiều chip + Thêm Không gian) bằng một dòng **«Không gian: 📁 Đồ án ▾»**; chọn khác = **chuyển** sang Không gian đó (có hỏi lại).
- **API:** `POST /objects/:id/spaces/:spaceId` đổi nghĩa thành **chuyển**; `DELETE /objects/:id/spaces/:spaceId` trả 400 «Mục phải thuộc một Không gian. Hãy chuyển sang Không gian khác.»
- Liên kết thủ công giữa mục ở hai Không gian vẫn dùng bình thường.
- Không gian chung: chỉ chủ của mục mới chuyển được, và phải có quyền sửa ở Không gian đích.

### 3.10 Không gian mặc định
- Khi đăng ký: tạo «Không gian của tôi» (📁, không bật tính năng).
- Là Không gian thường: đổi tên, biểu tượng, chia sẻ, bật tính năng được.
- Luôn còn ít nhất **một Không gian của mình đang dùng** (không lưu trữ, không trong Thùng rác): chặn xoá/lưu trữ cái cuối cùng, báo «Bạn cần giữ ít nhất một Không gian».
- Tài khoản cũ: migration tạo cho ai chưa có Không gian nào đang dùng hoặc còn mục chưa xếp (mục 6).

### 3.11 Xoá Không gian vào Thùng rác
- `DELETE /spaces/:id` (chủ): đặt `spaces.deleted_at`; mọi mục của Không gian đang `ACTIVE`/`ARCHIVED` chuyển `TRASH`, ghi `metadata.trashedWithSpace = <spaceId>` và `metadata.lifecycleBefore`. Mục đã ở Thùng rác từ trước giữ nguyên.
- Vì mục chuyển sang `TRASH`, mọi chỗ đang lọc `ACTIVE` tự ẩn chúng, không phải sửa từng truy vấn.
- Thùng rác (`/trash`): thêm khối «Không gian đã xoá» (tên, số mục, ngày xoá) với Khôi phục / Xoá vĩnh viễn. Mục đi theo Không gian **không** hiện riêng trong danh sách mục.
- Khôi phục Không gian: bỏ `deleted_at`; mục có `trashedWithSpace` trở lại `lifecycleBefore`, xoá hai khoá đánh dấu.
- Khôi phục một mục mà Không gian của nó đang trong Thùng rác: 409 «Khôi phục Không gian «X» trước».
- Xoá vĩnh viễn hoặc Dọn sạch Thùng rác: xoá hẳn Không gian và mọi mục của nó, **dùng lại hàm xoá mục** để dọn tệp đính kèm trên đĩa.
- Không gian chung bị xoá: thành viên mất quyền vào ngay; mục do thành viên tạo đi theo Không gian. Hộp xác nhận ghi rõ số mục của thành viên.
- Lưu trữ Không gian giữ như cũ.

### 3.12 Trang ngoài
- **Trang chủ** (`TodayScreen`): lời chào; thẻ Làm quen (viết lại theo hai tầng); lời mời; việc được giao; «Hôm nay làm gì?»; lịch hôm nay; khối **Ôn tập theo Không gian** («Học Docker · 3 thẻ», mỗi dòng dẫn vào `/review?space=`); dải cuối: số việc trong tuần, «Xem tất cả việc →», «Xem báo cáo tuần →». Mỗi dòng việc và sự kiện có chip tên Không gian.
- **Tất cả việc** (`/tasks` ở ngoài): danh sách gộp, lọc theo Không gian và «Giao cho tôi», tìm; không có Bảng; bỏ lọc «Chưa xếp».
- **Lịch** (`/calendar` ở ngoài): tiêu đề «Lịch — mọi Không gian»; mỗi mục có chip hoặc màu Không gian.
- **Báo cáo tuần** (`/reports`): thêm ô lọc Không gian, dùng tham số `?only=` để không lẫn với `?space=`.
- **Không gian** (`/spaces`): thẻ hiện các tính năng đang bật; hộp tạo mới gồm mẫu và 3 công tắc tính năng (bỏ Lịch, Ghi chú, Kanban).

### 3.13 Điện thoại
- Ngoài: thanh trên ☰ · tiêu đề · Tìm · Thông báo; thanh tab dưới: Trang chủ · Không gian · ＋ · Lịch · Báo cáo.
- Trong: thanh trên ← · «Đồ án ▾» · Tìm · Thông báo · ⚙; thanh tab dưới: Tổng quan · Việc · ＋ · Ghi chú · ☰ (menu trượt có Lịch, các tính năng, + Thêm tính năng).
- Menu trượt trên điện thoại vẫn có Cài đặt, Quản trị, Tài khoản, Sáng/Tối (vì thanh phải chỉ có trên máy tính).

---

## 4. Giữ nguyên, không làm vỡ

Làm nhóm (mời, vai trò, chỉ xem, bình luận, giao việc, nhắc tên, hoạt động) · liên kết chia sẻ chỉ xem · đính kèm · nhập Markdown/Obsidian, xuất dữ liệu · việc lặp lại · phụ thuộc việc và «Đang bị chặn» · SM-2 và trang Ôn tập · thông báo trong app, email, đẩy, `.ics` · trang Quản trị · Kho lưu trữ · tìm không dấu và Ctrl+K · khung chi tiết tự lưu · trang ghi chú riêng · Thêm nhanh bằng câu thường.

## 5. Không làm đợt này

- Tạo Không gian bằng mô tả cho AI.
- Tắt tiếng thông báo từng Không gian; công tắc AI riêng cho từng người.
- Xoá bảng/cột cũ (`reflections`, `reflect_pref`, `kind LEARNING`, khoá `enableKanban/Calendar/Notes`).
- Viết lại docs, spec, báo cáo, sơ đồ (đợt sau; bỏ cả «gán nhiều Không gian» và «vòng Học – Làm»).
- Bảo mật plan/11; so sánh với ứng dụng khác.
- Giữ đồng hồ Tập trung khi tải lại trang.

---

## 6. Thay đổi dữ liệu

Một migration: `backend/prisma/migrations/20261120000000_two_tier_spaces/migration.sql`.

**Trước khi chạy (bạn làm trên máy):**
1. Sao lưu: `pg_dump -U postgres -d study_work > backup_truoc_hai_tang.sql` (đổi tên CSDL nếu khác).
2. Xem mục đang nằm ở nhiều Không gian (sau migration chỉ giữ nơi gắn sớm nhất):
```sql
SELECT o.title, count(*) AS so_khong_gian
FROM space_objects so JOIN objects o ON o.id = so.object_id
GROUP BY o.id, o.title HAVING count(*) > 1;
```

**Nội dung migration, theo thứ tự:**
1. `ALTER TABLE spaces ADD COLUMN deleted_at timestamptz;`
2. Tạo «Không gian của tôi» cho người chưa có Không gian nào đang dùng **hoặc** còn mục chưa xếp, rồi gắn các mục chưa xếp vào đó (một câu `WITH … INSERT … RETURNING`, `gen_random_uuid()` có sẵn ở PostgreSQL 16).
3. Bỏ dòng `space_objects` thừa: mỗi mục giữ dòng có `added_at` sớm nhất (`row_number() OVER (PARTITION BY object_id ORDER BY added_at, id)`).
4. `CREATE UNIQUE INDEX "space_objects_object_id_key" ON "space_objects"("object_id");`

**schema.prisma:** `Space` thêm `deletedAt DateTime? @map("deleted_at") @db.Timestamptz`; `SpaceObject` thêm `@@unique([objectId])` (tên chỉ mục theo quy ước Prisma là `space_objects_object_id_key`).

**Sau khi chạy:** `npx prisma migrate dev` phải báo đã đồng bộ, không đòi tạo migration mới. Nếu đòi, gửi Claude nội dung nó đề xuất.

---

## 7. API mới và đổi

| Phương thức | Đường dẫn | Đổi gì |
|---|---|---|
| POST | `/auth/register` | tạo thêm «Không gian của tôi» |
| POST | `/objects` | `spaceId` không bắt buộc; thiếu thì vào Không gian mặc định |
| GET | `/objects?unassigned=true` | luôn trả rỗng (giữ tham số cho khỏi lỗi) |
| POST | `/objects/:id/spaces/:spaceId` | thành **chuyển** sang Không gian này |
| DELETE | `/objects/:id/spaces/:spaceId` | 400: mục phải thuộc một Không gian |
| PATCH | `/objects/:id/lifecycle` (RESTORE) | 409 nếu Không gian của mục đang trong Thùng rác |
| DELETE | `/objects/trash/empty` | dọn cả Không gian đã xoá (và mục của chúng) |
| POST | `/import/markdown` | thiếu `spaceId` thì vào Không gian mặc định |
| GET | `/spaces` | bỏ Không gian đã xoá |
| PATCH | `/spaces/:id` | nhận `enableFocus`; chặn lưu trữ Không gian cuối cùng |
| DELETE | `/spaces/:id` | vào Thùng rác (mềm); chặn Không gian cuối cùng |
| GET | `/spaces/trash` | **mới**: Không gian đã xoá kèm số mục |
| POST | `/spaces/:id/restore` | **mới** |
| DELETE | `/spaces/:id/permanent` | **mới**: xoá hẳn (chỉ khi đang trong Thùng rác) |
| GET | `/reports/weekly?spaceId=` | lọc theo Không gian |
| GET | `/study/due-by-space` | **mới**: số thẻ đến hạn theo từng Không gian bật Ôn tập |
| GET | `/notifications` | mỗi dòng có `space { id, name, icon }` nếu gắn với mục |

Thứ tự route trong `spaces.controller.ts`: `GET trash` phải đứng **trước** `GET :id`.

---

## 8. Các bước thi công

### H0 — Điểm khôi phục
- `git tag truoc-hai-tang` ở commit hiện tại; ghi nhật ký plan/05.
- **Kiểm tra:** `git tag` có tag mới.

### H1 — Máy chủ: khoá Tập trung và mẫu mới
- `backend/src/space/spaces.service.ts`: `SPACE_TOOL_KEYS` thêm `'enableFocus'`.
- `backend/src/space/templates.ts`: settings theo 3.6 (bỏ `enableKanban`, `enableCalendar` khỏi mẫu).
- Test unit: `spaces.service.spec.ts` (giữ `enableFocus`), `templates.spec.ts` (settings mới); e2e `space-modules`/`space-templates` sửa kỳ vọng mẫu.
- **Kiểm tra:** tsc backend (src + test), jest unit.

### H2 — Giao diện nền
- `frontend/lib/features.ts` (mới, thay `lib/tools.ts`): `FEATURES` (khoá, tên, nhãn, mô tả, trang), `featureOn(space, key)`, `OUTSIDE_NAV`, `CORE_NAV`, `insideNav(space)`, `pageFeature(path)`. Sửa mọi chỗ đang import `lib/tools` rồi xoá file cũ.
- `frontend/lib/scope-context.tsx`: thêm `level: 'outside' | 'inside'`; `href()` bỏ `?space` với trang chỉ-ngoài; `switchSpace(id)`; `leave()`; nhớ «dùng gần nhất»; chuyển hướng theo bảng 3.1 (một `useEffect` duy nhất).
- `frontend/next.config.js`: `/tools` → `/space-settings?tab=features`.
- **Kiểm tra:** tsc frontend.

### H3 — Khung hai tầng
- `components/layout/Sidebar.tsx`: hai chế độ (tách `SidebarOutside.tsx`, `SidebarInside.tsx` nếu dài); bỏ ô chọn có «Tất cả», bỏ ⋯ `SpaceActions`.
- `components/layout/SpaceSwitcher.tsx` (mới, từ `SpacePicker.tsx`): ▾ đổi Không gian, không có «Tất cả». Xoá `SpacePicker` nếu không còn dùng.
- `components/layout/RightRail.tsx`: bỏ Tập trung; thêm `FocusIndicator`.
- `components/study/FocusProvider.tsx` (mới): giữ trạng thái đồng hồ (chế độ, giây còn lại, đang chạy, mục, Không gian), tự ghi phiên khi hết giờ; gắn vào `app/(dashboard)/layout.tsx`. `Pomodoro.tsx` chỉ còn là phần hiển thị.
- `app/(dashboard)/layout.tsx`: bỏ `SpaceToolbar`; xoá `SpaceToolbar.tsx` và CSS.
- `components/layout/CommandPalette.tsx`: lối tắt mới (Trang chủ, Không gian, Lịch, Báo cáo tuần, Tất cả việc, Cài đặt, Thùng rác, Kho lưu trữ); chọn ghi chú thì vào Không gian của nó.
- Dọn class CSS không dùng (`prune.py`).
- **Kiểm tra:** tsc; menu ngoài/trong đúng 3.2, 3.3; thanh phải đúng 3.4.

### H4 — Cài đặt Không gian
- `app/(dashboard)/space-settings/page.tsx` (mới): 5 tab theo 3.7, tab nằm trên `?tab=`.
- Tách phần thân hộp thoại thành khối dùng lại: `SpaceGeneralForm` (từ `SpaceSettingsDialog`, thêm tên/biểu tượng/màu), `SpaceMembersPanel` (từ `ShareSpaceDialog`), `SpaceActivityPanel` (từ `ActivityDialog`), `SpaceDangerPanel` (lưu trữ, xoá), `FeaturesPanel` (từ `/tools`).
- Xoá `app/(dashboard)/tools/page.tsx`; `SpaceActions.tsx` chỉ giữ nếu trang Không gian còn dùng (Ghim).
- Đến H8, nút Xoá vẫn theo kiểu cũ; **chữ trong hộp xác nhận phải đúng kiểu đang chạy**.
- **Kiểm tra:** tsc; chủ thấy 5 tab, thành viên chỉ thấy Thành viên và Rời.

### H5 — Trang trong
- `components/spaces/SpaceOverview.tsx`: Việc, Lịch, Ghi chú luôn hiện; Mốc/Ôn tập/Tập trung theo tính năng; tiến độ theo tuỳ chọn.
- `app/(dashboard)/tasks/page.tsx` (ở trong): Danh sách/Bảng luôn có; bỏ lọc Không gian và «chưa xếp».
- `app/(dashboard)/notes/page.tsx`: Thẻ/Bản đồ luôn có.
- `app/(dashboard)/notes/[id]/page.tsx`: không có `?space` thì thêm Không gian của mục; ＋ Thêm thẻ và gợi ý bật Ôn tập theo 3.6 (`components/study/NoteCards.tsx`).
- `milestones`, `review`, `focus`: chỉ ở trong, dữ liệu theo Không gian; danh sách chọn mục của đồng hồ chỉ lấy mục của Không gian đang ở.
- **Kiểm tra:** tsc.

### 👁 Xem lần 1 (không cần chạy migration)
`npm run dev` ở frontend, backend chạy như thường. Xem: menu ngoài, vào/ra Không gian, ▾ đổi Không gian, ⚙ Cài đặt Không gian, bật Tập trung rồi chạy đồng hồ và chuyển trang, thanh phải. Claude ghi nhận xét vào plan/13 rồi sửa.

### H6 — Dữ liệu
- `backend/prisma/schema.prisma`, `backend/prisma/migrations/20261120000000_two_tier_spaces/migration.sql` theo mục 6.
- `backend/prisma/seed.ts`: mỗi người có Không gian mặc định; không mục nào thiếu hoặc thừa Không gian.
- **Kiểm tra:** `gen.sh` rồi tsc (src + test + seed).

### H7 — Máy chủ: mỗi mục một Không gian
- `space/spaces.service.ts`: `ensureDefault(userId, tx?)`; `findAll`, `findOne` bỏ Không gian đã xoá.
- `auth/auth.service.ts` `register`: tạo «Không gian của tôi».
- `object/objects.service.ts`: `create` thiếu `spaceId` → mặc định; `attachToSpace` → chuyển (xoá dòng cũ, tạo dòng mới trong một transaction, kiểm quyền hai đầu); `removeFromSpace` → 400; `unassigned` → rỗng.
- `import/import.service.ts`: thiếu `spaceId` → mặc định.
- `collab/access.service.ts`: bỏ qua Không gian đã xoá khi tính quyền.
- Test e2e mới `test/one-space.e2e-spec.ts` (mục 9); sửa `api`, `collab` chỗ dùng nhiều Không gian và «chưa xếp».
- **Kiểm tra:** tsc, jest unit.

### H8 — Máy chủ: xoá Không gian vào Thùng rác
- `space/spaces.service.ts`: `remove` → mềm theo 3.11; `listTrash`, `restore`, `purge`; chặn xoá/lưu trữ Không gian cuối cùng.
- `space/spaces.controller.ts`: `GET trash` (trước `:id`), `POST :id/restore`, `DELETE :id/permanent`.
- `object/objects.service.ts`: RESTORE → 409 khi Không gian đang trong Thùng rác; dọn sạch Thùng rác gọi cả `purge` các Không gian đã xoá.
- Test e2e mới `test/space-trash.e2e-spec.ts`; sửa `api`, `collab`, `extras-b` chỗ xoá Không gian.
- **Kiểm tra:** tsc, jest unit.

### H9 — Máy chủ: báo cáo, ôn tập, thông báo theo Không gian
- `reports`: `spaceId` tuỳ chọn ở DTO và `getWeekly`/`core` (việc theo Không gian của mục, phút tập trung theo mục của phiên, thẻ ôn theo ghi chú).
- `study`: `dueBySpace(userId)` + `GET /study/due-by-space` (chỉ Không gian bật Ôn tập, gồm cả Không gian chung).
- `notifications`: `list` trả `space`; `scanUser` đếm `STUDY_DUE` chỉ ở Không gian bật Ôn tập.
- `account` xuất dữ liệu: kèm `deletedAt` của Không gian.
- Test e2e thêm vào `reports`, `study`, `notifications`.
- **Kiểm tra:** tsc, jest unit.

### H10 — Trang ngoài
- `components/today/TodayScreen.tsx`, `OnboardingCard.tsx`, `components/planning/TodayPlan.tsx` theo 3.12 (máy chủ trả thêm tên Không gian nếu `TodayPlan` chưa có).
- `app/(dashboard)/tasks/page.tsx` ở ngoài = Tất cả việc; `components/tasks/TaskList.tsx` bỏ `unassigned`.
- `app/(dashboard)/calendar/page.tsx`, `components/screens/CalendarScreen.tsx`: tiêu đề, chip Không gian.
- `components/screens/ReportsScreen.tsx`: ô lọc `?only=`.
- `app/(dashboard)/spaces/page.tsx`, `components/spaces/CreateSpaceModal.tsx`: tính năng thay công cụ.
- `hooks/useStudy.ts`, `lib/study-api.ts`: `useDueBySpace`.
- **Kiểm tra:** tsc.

### H11 — Thêm nhanh, khung chi tiết, thông báo, Thùng rác, điện thoại
- `components/capture/CaptureProvider.tsx`: bắt buộc chọn Không gian, mặc định theo 3.9, bỏ «Chưa xếp».
- `components/objects/ObjectDetailDrawer.tsx`: dòng «Không gian: … ▾» (chuyển, có hỏi lại); bỏ chip và nút gỡ.
- `components/screens/LibraryScreen.tsx`: một tên Không gian.
- `components/notifications/NotificationItem.tsx`, `NotificationBell.tsx`, `app/(dashboard)/notifications/page.tsx`: tên Không gian; «Chỉ Không gian này» khi ở trong.
- `app/(dashboard)/trash/page.tsx`, `hooks/useSpaces.ts`, `lib/spaces-api.ts`: khối Không gian đã xoá, khôi phục, xoá vĩnh viễn; hộp xác nhận xoá Không gian theo 3.11.
- `components/layout/Header.tsx`, `MobileNav.tsx`: hai chế độ theo 3.13.
- **Kiểm tra:** tsc.

### 👁 Xem lần 2 (cần chạy migration trước)
1. Sao lưu và chạy câu kiểm tra ở mục 6.
2. `cd backend` → `npx prisma migrate dev` → `npm run start:dev`.
3. `cd frontend` → `npm run dev`.
Xem: Trang chủ, Tất cả việc, Lịch, Báo cáo lọc theo Không gian, Thêm nhanh ở ngoài, chuyển một việc sang Không gian khác, xoá rồi khôi phục một Không gian, thông báo có tên Không gian, giao diện điện thoại (thu nhỏ cửa sổ). Claude ghi nhận xét vào plan/13 rồi sửa.

### H12 — Test tự động (bạn chạy một lần)
1. `cd backend` → `npm test` → `npm run test:e2e`.
2. `cd frontend` → `npm run build`.
3. Chạy backend (`$env:THROTTLE_AUTH_LIMIT=1000`, `node dist/main.js`) và frontend (`npm run start`), rồi `npx playwright test e2e/core.spec.ts` và `npx playwright test stories`.
Gửi Claude lỗi theo từng phần; chỉ chạy lại phần lỗi.

### H13 — Tài liệu và dọn plan
- plan/12: đánh dấu mục 6 đã làm; plan/13: chốt nhận xét; plan/05: nhật ký; plan/02: thêm quyết định HT-01 → HT-16; README: mô tả hai tầng, bỏ «gán đa ngữ cảnh».
- Ghi rõ: docs, spec, báo cáo, sơ đồ để đợt viết lại.

---

## 9. Test cần sửa và viết

**Backend unit:** `spaces.service.spec.ts` (`enableFocus`, `ensureDefault`), `templates.spec.ts` (settings mới).

**Backend e2e mới:**
- `one-space.e2e-spec.ts`: E-OS-01 đăng ký có «Không gian của tôi»; E-OS-02 tạo mục không có `spaceId` → vào Không gian mặc định; E-OS-03 gắn sang Không gian khác = chuyển (chỉ còn một dòng); E-OS-04 gỡ → 400; E-OS-05 `unassigned=true` → rỗng.
- `space-trash.e2e-spec.ts`: E-ST-01 xoá → mục biến khỏi `/objects`, lịch, Hôm nay, tìm kiếm; E-ST-02 khôi phục → mục về đúng trạng thái cũ, mục đã ở Thùng rác từ trước vẫn ở đó; E-ST-03 khôi phục mục của Không gian đã xoá → 409; E-ST-04 xoá vĩnh viễn và dọn sạch → mất hẳn, tệp đính kèm bị xoá khỏi đĩa; E-ST-05 thành viên mất quyền khi chủ xoá; E-ST-06 xoá hoặc lưu trữ Không gian cuối cùng → 400.

**Backend e2e cần sửa:** `api` (lọc chưa xếp; xoá Không gian giữ mục), `collab` (mục ở hai Không gian; xoá Không gian chung), `extras-b` (chỗ xoá Không gian), `space`, `space-modules`, `space-templates` (khoá công cụ, mẫu), `account-export` (đếm Không gian +1), `admin` (`spacesCount` +1), `reports`, `study`, `notifications` (thêm ca theo Không gian).

**Playwright `core.spec.ts`:**
- Sửa: P1, P2, P4, P10, P14, P17, P18, P19, P20, P21, P22.
- Bỏ: P23 (nhóm Học/Làm), P25 (hàng chip).
- Mới: P26 vào/ra Không gian (← Trang chủ, ▾ ở nguyên trang); P27 bật Tập trung trong Cài đặt Không gian → có mục menu, đồng hồ chạy tiếp khi sang trang khác, thanh phải có ⏱; P28 xoá Không gian → Thùng rác → khôi phục; P29 chuyển một việc sang Không gian khác; P30 Trang chủ: ôn tập theo Không gian và «Xem tất cả việc».

**Câu chuyện:** `story-kit.ts` (`createSpace`, `scopePicker` → ▾, `viewAll` → về Trang chủ, `quickAdd` chọn Không gian); câu chuyện 1 → 7 ở các bước nhắc «Tất cả», «Chức năng», «Tập trung», «Hôm nay», «Chưa xếp», Thùng rác.

---

## 10. Rủi ro và cách tránh

| Rủi ro | Cách tránh |
|---|---|
| Migration bỏ chỗ gắn thứ hai của mục đang ở nhiều Không gian | Chạy câu kiểm tra ở mục 6 và sao lưu `pg_dump` trước; dữ liệu hiện chủ yếu là dữ liệu mẫu |
| Migration viết tay lệch với schema (máy ảo không chạy được CSDL) | Đặt tên theo quy ước Prisma; bạn chạy `npx prisma migrate dev`, báo nếu nó đòi tạo migration mới |
| Mục của Không gian đã xoá lọt ra ngoài | Mục chuyển `TRASH` nên chỗ lọc `ACTIVE` tự ẩn; E-ST-01 kiểm danh sách, lịch, Hôm nay, tìm kiếm |
| Nhiều test đổi cùng lúc | Viết test ngay trong từng bước; chạy một lần ở H12 theo thứ tự; lỗi nào sửa nấy |
| Đường dẫn cũ, trang đã đánh dấu | Luật chuyển hướng ở 3.1 và redirect `/tools` |
| Chủ xoá Không gian chung làm mất mục của thành viên | Hộp xác nhận ghi rõ số mục của thành viên; khôi phục được từ Thùng rác |
| `?space` lẫn với lọc ở Báo cáo | Báo cáo dùng `?only=` |
| Đồng hồ Tập trung mất khi tải lại trang | Chấp nhận đợt này (mục 5) |

---

## 11. Điểm Claude tự chọn (bạn đổi được)

| # | Điểm | Chọn | Lý do |
|---|---|---|---|
| 1 | Tên Không gian trắng tạo khi đăng ký | «Không gian của tôi» | Bạn để người dùng tự sửa sau |
| 2 | Không gian mới tạo trống | Không bật tính năng nào | Ít khái niệm lúc đầu; mẫu bật sẵn |
| 3 | Không gian cuối cùng | Không xoá, không lưu trữ được | Luôn có chỗ cho mục mới |
| 4 | Thêm nhanh ở ngoài | Vào Không gian dùng gần nhất, chọn lại được | Đỡ phải chọn mỗi lần |
| 5 | Trợ lý AI | Giữ như hiện nay (máy chủ bật là có), không là tính năng Không gian | Là chuyện gửi dữ liệu ra ngoài, thuộc người dùng |
| 6 | Mục thành viên tạo trong Không gian chung khi chủ xoá Không gian | Đi theo Không gian vào Thùng rác | Mục thuộc Không gian |
| 7 | Nhãn menu ngoài | «Trang chủ», «Lịch» (tiêu đề trang ghi «mọi Không gian») | Chữ đời thường |
| 8 | Điện thoại | Như 3.13 | Bạn xem ở 👁 lần 2 |

---

## 12. Tiến độ

- [x] H0 Điểm khôi phục
- [x] H1 Máy chủ: khoá Tập trung, mẫu mới
- [x] H2 Giao diện nền
- [x] H3 Khung hai tầng
- [x] H4 Cài đặt Không gian
- [x] H5 Trang trong
- [ ] 👁 Xem lần 1 (bỏ qua theo ý bạn 19/11 15:24: làm hết rồi bạn test một lượt)
- [x] H6 Dữ liệu
- [x] H7 Mỗi mục một Không gian
- [x] H8 Xoá Không gian vào Thùng rác
- [x] H9 Báo cáo, ôn tập, thông báo theo Không gian
- [x] H10 Trang ngoài
- [x] H11 Thêm nhanh, chi tiết, thông báo, Thùng rác, điện thoại
- [ ] 👁 Xem lần 2 (gộp vào lượt test cuối)
- [x] H12 Test tự động (đã VIẾT và qua `tsc`; **chưa chạy**: máy ảo không có Postgres, bạn chạy ở máy của bạn)
- [x] H13 Tài liệu
