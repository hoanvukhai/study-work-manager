# 10 — Tổ chức lại theo Không gian và hai module

> Ngày: 02/11/2026 · Trạng thái: **đã hiện thực (02/11/2026)** · Quyết định: QD-25…29 ([01 §7](01_Tam_Nhin_Va_Nguyen_Tac.md#7-quyết-định-thiết-kế-mới-nối-tiếp-plan02)) · Phân tích gốc: [design/So_Sanh_Cac_Huong_To_Chuc.md](../design/So_Sanh_Cac_Huong_To_Chuc.md)
>
> **Thay thế:** [09](09_Giao_Dien_The_He_Moi.md) §2–3 (điều hướng, Hôm nay), [03](03_Vong_Lap_Loi.md) L7 phần lăng kính Làm/Học, [05](05_Giao_Dien.md) phần Không gian. Phần còn lại của spec 01–09 giữ nguyên.

>
> **⚠ Cập nhật 08/11/2026 (QD-30):** cụm trường học đã bị gỡ. Các phần sau **hết hiệu lực**: phạm vi `?course=` (§4, §7.6), bảng `courses`, `grade_items`, cột `course_id`, `series_id` (§8), Môn học, Thời khoá biểu, Điểm, Học hôm nay (§9.1, §9.2, §9.5) và các endpoint môn/điểm/lịch học (§10). Điều hướng nay là một Sidebar duy nhất. Phần Không gian + công tắc, Cần học (§9.3), Mốc (§9.4) vẫn dùng. Xem [plan/10](../plan/10_Ban_Do_Sua_Code.md).
---

## 1. Mục tiêu và phạm vi

**Mục tiêu:** sản phẩm đọc ra được đúng tên đề tài, "quản lý học tập và công việc cá nhân", mà vẫn một khung, dễ dùng, các phần liên kết với nhau. Cách tổ chức giống Firebase: tạo không gian ở ngoài, bên trong bật những chức năng cần dùng.

**Trong phạm vi:** ô chọn không gian và môn, menu theo hai nhóm, bật tắt chức năng, phân hệ Học tập (môn, thời khoá biểu, thi, điểm, cần học, ôn theo môn), mốc dự án, "Cần học thêm".

**Ngoài phạm vi:** xem §16. Riêng **quyền theo từng môn** cố ý chưa làm (QD-27).

---

## 2. Thuật ngữ

| Từ | Nghĩa |
|---|---|
| Không gian | Đơn vị tổ chức do người dùng tạo, ví dụ "Đại học", "Đồ án tốt nghiệp". Trong mã là `spaces`. Chia sẻ theo từng không gian. |
| Module | Công việc hoặc Học tập. Chỉ là **nhóm trong menu**, không phải dữ liệu, không có cột riêng. |
| Chức năng | Một mục trong nhóm, bật tắt theo từng không gian. |
| Môn học | Thuộc đúng một không gian. Trong mã là `courses`. |
| Phạm vi | Đang xem gì: Tất cả, một không gian, hoặc một môn. |
| Buổi học, Thi | Sự kiện có `kind` là `CLASS`, `EXAM`. |
| Mốc, Mục cần học | Việc có `kind` là `MILESTONE`, `LEARNING`. |

---

## 3. Mô hình

```text
Người dùng
└── Không gian
    ├── Công việc: Việc, Lịch, Ghi chú, Mốc
    └── Học tập:   Môn học, Cần học, Thời khoá biểu, Ôn tập, Điểm
                   └── Môn học gom: Việc, Ghi chú, Sự kiện, Tài liệu,
                                    Buổi học, Thi, Thành phần điểm
```

- Một không gian có thể chứa nhiều môn (QD-26). Ví dụ "Đại học" chứa Cơ sở dữ liệu và Toán rời rạc.
- Mục vẫn là `objects`, vẫn nằm được ở nhiều không gian (QD-10, nhiều–nhiều qua `space_objects`). Một mục thuộc **tối đa một môn**.
- Mục chưa thuộc không gian nào vẫn ở "Chưa xếp" (QD-04).
- Liên kết (`object_relations`) không phụ thuộc không gian hay môn, nên nối được giữa các không gian.

---

## 4. Phạm vi xem

**Ba mức, lưu trên đường dẫn (QD-28):**
- Tất cả: không có tham số.
- Một không gian: `?space=<id>`.
- Một môn: `?space=<id>&course=<id>`. Môn luôn đi cùng không gian của nó.

**Quy tắc:**
- SC1. Mở app mới luôn về Tất cả. Tải lại trang thì giữ nguyên, vì nằm trên đường dẫn.
- SC2. Đổi phạm vi thì **ở nguyên trang đang xem**, chỉ dữ liệu đổi theo. Nếu chức năng của trang đang tắt trong không gian mới chọn thì về Tổng quan.
- SC3. Link trong menu giữ phạm vi hiện tại, qua hàm `scopedHref(path)`.
- SC4. Mã không gian hoặc môn không hợp lệ, hoặc không có quyền: bỏ tham số, về Tất cả, báo "Không tìm thấy".
- SC5. Nếu `course` không thuộc `space`, lấy không gian của môn làm đúng.
- SC6. Khung chi tiết mục, tìm kiếm, thông báo **không phụ thuộc phạm vi**. Mở một mục ngoài phạm vi thì mở ở khung bên phải, không đổi phạm vi.

**Tất cả nghĩa là gì:** mục của tôi, cộng các thẻ riêng ở Hôm nay như "Được giao cho tôi". Muốn thấy toàn bộ mục của nhóm thì chọn không gian đó (giữ nguyên `buildWhere`, VR1).

**Chống quên đang chọn:**
- `ScopeBar` ở đầu mọi trang khi có phạm vi: `Đang xem: Đại học › Cơ sở dữ liệu [✕]`. Có ô `Mọi môn ▾` nếu không gian bật Môn học.
- Danh sách trống ghi rõ: `Trong «X» chưa có việc.` kèm nút `Xem tất cả`.
- ＋ Thêm tự điền không gian và môn đang chọn, đổi được.

**Trang theo phạm vi:**

| Trang | Theo không gian | Theo môn |
|---|---|---|
| Tổng quan, Việc, Bảng, Lịch, Ghi chú, Bản đồ | Có | Có |
| Mốc | Có | Không |
| Học hôm nay, Cần học, Thời khoá biểu, Ôn tập, Điểm | Có | Có |
| Đúc kết: Nhật ký bài học | Có | Có |
| Đúc kết: Báo cáo tuần | Không, luôn toàn bộ (VR7), ghi rõ trên trang | Không |

---

## 5. Chức năng và bật tắt

Mở rộng cơ chế có sẵn của QD-03: `spaces.settings`, `SPACE_TOOL_KEYS`, `sanitizeSettings`.

| Chức năng | Nhóm | Khoá | Mặc định |
|---|---|---|---|
| Việc | Công việc | không có, luôn có | bật |
| Bảng (cách xem trong Việc) | Công việc | `enableKanban` | bật |
| Lịch | Công việc | `enableCalendar` | bật |
| Ghi chú | Công việc | `enableNotes` | bật |
| Mốc | Công việc | `enableMilestones` | tắt |
| Thanh tiến độ (trong Tổng quan) | chung | `enableProgress` | bật |
| Nhắc đúc kết | chung | `enableReflect` | tắt |
| Môn học | Học tập | `enableCourses` | tắt |
| Cần học | Học tập | `enableLearning` | tắt |
| Thời khoá biểu | Học tập | `enableTimetable` | tắt, cần Môn học |
| Ôn tập | Học tập | `enableReview` | tắt |
| Điểm | Học tập | `enableGrades` | tắt, cần Môn học |

**Quy tắc:**
- TL1. Tắt **chỉ ẩn mục trong menu của không gian đó**. Không xoá dữ liệu, không đổi nơi khác. Ví dụ tắt Ôn tập thì thẻ của không gian đó vẫn đến hạn ở Tất cả.
- TL2. Chức năng học mặc định tắt để không gian đang có không tự hiện thêm. `toolEnabled` hiện chỉ coi `enableReflect` là mặc định tắt; đổi sang bảng mặc định dùng chung ở `frontend/lib/tools.ts`.
- TL3. Tắt Môn học thì Thời khoá biểu, Điểm và ô `Mọi môn` cũng ẩn.
- TL4. Không gian chưa bật chức năng học nào thì không có nhóm Học tập.
- TL5. Ở Tất cả, một chức năng hiện nếu bật ở ít nhất một không gian mình có vai trò. Riêng Ôn tập hiện thêm khi có ít nhất một thẻ (`study/stats.totalCards > 0`), để thẻ của ghi chú chưa xếp không bị mất lối vào.
- TL6. Việc, Lịch, Ghi chú luôn hiện ở Tất cả.
- TL7. Máy chủ tự bật: `POST /courses` bật `enableCourses`; `POST /loop/need-learning` bật `enableLearning` trên các không gian của mục mới.
- TL8. **Sửa lỗi có sẵn:** các công tắc Kanban, Lịch, Tiến độ hiện chỉ có tác dụng ở trang `classic` (dòng 343–345). Trang mới phải đọc chúng.

**Mẫu** (`SPACE_TEMPLATES`) chỉ là gợi ý ban đầu, giữ nguyên `id`:

| `id` | Tên | Bật thêm |
|---|---|---|
| `course` | Học tập | `enableCourses`, `enableTimetable`, `enableGrades`, `enableReview`, `enableLearning`, `enableReflect`; tắt `enableKanban`. Tạo sẵn 1 môn, các mục của mẫu thuộc môn đó |
| `project` | Đồ án / Dự án | `enableMilestones`, `enableLearning`, `enableReflect` |
| `freelance` | Khách hàng / Freelance | `enableReflect` |
| `skill` | Học một kỹ năng mới | `enableReview`, `enableLearning`, `enableReflect`; tắt `enableCalendar` |

Không dùng mẫu thì tạo không gian trống: chỉ có các mặc định ở bảng trên.

---

## 6. Điều hướng

```text
[ Tất cả ▾ ]             ô chọn không gian
＋ Thêm
Hôm nay                  có phạm vi thì thành "Tổng quan"
Không gian               chỉ hiện ở Tất cả

Công việc
  Việc
  Lịch
  Ghi chú
  Mốc

Học tập
  Học hôm nay
  Môn học
  Cần học
  Thời khoá biểu
  Ôn tập
  Điểm

＋ Thêm chức năng        chỉ hiện trong một không gian
Đúc kết
Cài đặt
```

- Chỉ hiện chức năng đang bật. **Thứ tự luôn cố định.**
- Tiêu đề nhóm thu gọn được, nhớ trong `localStorage`.
- Ô chọn: tìm kiếm khi có từ 8 không gian, `Tất cả`, danh sách không gian (không gian chung có nhãn "Chung"), `＋ Tạo không gian`.
- Nút ⋯ cạnh ô chọn khi đang ở một không gian: Chia sẻ & thành viên, Mục tiêu & hạn, Hoạt động, Lưu trữ, Xoá. Dùng lại các hộp thoại có sẵn. Hộp `SpaceSettingsDialog` bỏ phần công cụ, chỉ còn mục tiêu, hạn và nhắc đúc kết.
- Thanh phải giữ nguyên.
- **Điện thoại:** ô chọn ở `Header`. Thanh tab: Hôm nay, Việc, ＋, Ghi chú, Học tập. Các mục còn lại nằm trong menu trượt.

**Đường dẫn:**

| Trang | Đường dẫn | Ghi chú |
|---|---|---|
| Hôm nay, Tổng quan | `/` | có sẵn |
| Không gian | `/spaces` | mới, danh sách |
| Thêm chức năng | `/tools?space=` | mới |
| Việc | `/tasks?view=list\|board` | bỏ tab Lịch |
| Lịch | `/calendar` | có sẵn, đang ẩn |
| Ghi chú | `/notes?view=cards\|map`, `/notes/[id]` | có sẵn |
| Mốc | `/milestones` | mới |
| Học hôm nay | `/study` | dùng lại đường dẫn, nội dung mới |
| Môn học | `/courses` | mới |
| Cần học | `/learning` | mới |
| Thời khoá biểu | `/timetable` | mới |
| Ôn tập | `/review` | có sẵn |
| Điểm | `/grades` | mới |
| Đúc kết | `/reflect` | có sẵn |

**Đường dẫn cũ:** xoá trang và chuyển hướng trong `next.config`:
- `/spaces/[id]` → `/?space=[id]`, giữ vì nhiều chỗ đang link tới (`CommandPalette`, `InvitesCard`, `invites/[token]`, trang ghi chú, `OnboardingCard`). `?tab=tasks` → `/tasks?space=`, `?tab=notes` → `/notes?space=`.
- `/kanban` → `/tasks?view=board`, `/library` → `/notes`, `/graph` → `/notes?view=map`, `/reports` → `/reflect`, `/reflections` → `/reflect?view=journal`, `/profile` → `/settings`, `/inbox` và `/unassigned` → `/tasks`, `/overview-old` → `/`.
- Xoá `spaces/[id]/classic`. Liên kết email `/reports#duc-ket` và `/?open=<id>` vẫn đúng.
- Bảy tệp `Screen.tsx` chuyển sang `components/screens/` trước khi xoá trang.

---

## 7. Màn hình

### 7.1 Hôm nay (Tất cả)

Giữ các khối hiện có: lời mời, được giao cho tôi, Hôm nay làm gì, Lịch hôm nay, Chờ đúc kết, Ôn tập, Đang áp dụng. Thêm khối **Cần học** khi có mục chưa xong. Lịch hôm nay lấy qua `views/calendar?from&to` (§12).

### 7.2 Tổng quan

**Của không gian** (`?space=`): dựng từ phần Tổng quan của trang `spaces/[id]` hiện tại, thành `components/spaces/SpaceOverview`.
- Đầu trang: tên, mục tiêu, thanh tiến độ (nếu `enableProgress`), hạn, nhãn "Chung".
- Các khối theo chức năng đang bật: Việc tiếp theo, Mốc, Lịch sắp tới, Ghi chú, Thẻ đến hạn, Hoạt động (không gian chung).
- Mỗi khối có "Xem tất cả" dẫn tới trang tương ứng trong phạm vi.

**Của môn** (`?space=&course=`): `components/courses/CourseOverview`.
- Đầu trang: tên môn, mã, tín chỉ, giảng viên, học kỳ.
- Các khối: Việc tiếp theo, Buổi học tiếp theo, Lịch thi, Ghi chú, Thẻ đến hạn, Điểm kèm "cần bao nhiêu để đạt mục tiêu".

### 7.3 Không gian (`/spaces`)

Danh sách thẻ: tên, các chức năng đang bật, tiến độ, nhãn "Chung". Nút `＋ Tạo không gian` mở `CreateSpaceModal` (mẫu hoặc trống). Tạo xong chuyển sang `/?space=<id>`.

### 7.4 Thêm chức năng (`/tools`)

Hai nhóm, mỗi dòng có tên, mô tả, nút Bật/Tắt, lưu ngay. Chỉ chủ không gian sửa được; thành viên chỉ xem. Có câu: `Tắt chỉ ẩn đi, dữ liệu vẫn giữ.`

### 7.5 Công việc

- **Việc:** bỏ ô lọc Không gian, dùng phạm vi. Ô phạm vi còn: Việc của tôi, Được giao cho tôi, Chưa xếp (chỉ ở Tất cả), **Từ việc học** (việc có `SPAWNED_FROM`). Mốc không hiện ở đây. Mục cần học có nhãn "Cần học".
- **Bảng:** bỏ ô lọc riêng. Không có Mốc.
- **Lịch:** bỏ ô lọc riêng. Xanh dương là sự kiện thường, xanh lá là buổi học và thi. Giữ gợi ý xếp lịch.
- **Ghi chú:** bỏ ô lọc riêng ở cả Thẻ và Bản đồ. Thêm lọc "Chưa xếp" ở Tất cả.
- **Mốc:** danh sách việc `kind = MILESTONE`, kèm hạn và tiến độ `x/y việc`. Thêm mốc qua ＋ Thêm. Trong khung chi tiết của Việc có ô "Thuộc mốc", tạo liên kết `PARENT_OF`.

### 7.6 Học tập

- **Học hôm nay** (`/study`): Lịch học hôm nay, mỗi buổi có nút `Ghi chú buổi này` · Ôn tập · Sắp thi, trong 14 ngày, kèm số thẻ đến hạn của môn đó · Việc học sắp hạn, trong 7 ngày · Cần học. Chỉ có việc học.
- **Môn học** (`/courses`): danh sách gom theo học kỳ, mỗi dòng có tên, mã, tín chỉ, tiến độ, buổi tiếp theo, số thẻ đến hạn, điểm. Bấm vào thì đổi phạm vi sang môn đó và về Tổng quan. Khi đang ở một môn: hiện thông tin môn để sửa. `＋ Thêm môn`: chỉ cần tên; ở Tất cả phải chọn không gian. Ở Tất cả có nhãn tên không gian.
- **Cần học** (`/learning`): mục `LEARNING`, nhóm "Đang cần" và "Đã học", có chip `Để làm: <tên việc>`. `＋ Thêm mục cần học`.
- **Thời khoá biểu** (`/timetable`): lưới tuần chỉ gồm buổi học và thi. `＋ Thêm lịch học`, `＋ Thêm lịch thi`. Danh sách các lịch học, có Sửa và Xoá. Xem trước khi tạo: `Sẽ tạo 15 buổi`.
- **Ôn tập** (`/review`): `StudyScreen` có sẵn, nhận phạm vi. Ở Tất cả hoặc một không gian thì có khối "Theo môn" để ôn riêng từng môn.
- **Điểm** (`/grades`): ở Tất cả hoặc một không gian: danh sách môn theo học kỳ, điểm, tín chỉ, mục tiêu, trung bình học kỳ. Ở một môn: bảng thành phần điểm sửa ngay, kèm dòng kết quả ở §9.1. Tổng trọng số khác 100 thì cảnh báo, không chặn.

### 7.7 ＋ Thêm

`CaptureOptions` thêm `courseId`, `kind`.
- Không gian và môn mặc định theo phạm vi.
- Ô Môn chỉ hiện khi không gian đã chọn có môn.
- Các nút ở Cần học, Mốc, Thời khoá biểu mở sẵn loại: `kind = LEARNING`, `MILESTONE`, `EXAM`.
- Thêm nhanh bằng câu thường giữ nguyên.

### 7.8 Khung chi tiết mục

Thêm:
- Ô **Môn học**, khi không gian của mục có môn.
- Nhãn loại: Cần học, Mốc, Buổi học, Thi. Buổi học hiện `Buổi 8` và địa điểm, lấy từ `metadata`.
- Với Việc: nút **Cần học thêm**, ô **Thuộc mốc**.
- Với Buổi học: nút **Ghi chú buổi này**, tạo ghi chú cùng không gian và môn, nối `RELATES_TO`, rồi mở trang ghi chú.
- Khối Vòng Tri–Hành hiện thêm `Để làm: X` và `Đang chờ học: Y`.

---

## 8. Dữ liệu

### 8.1 Thay đổi

```prisma
enum ObjectKind { LEARNING CLASS EXAM MILESTONE }

enum RelationType { /* giữ nguyên */ LEARN_FOR } // from = mục cần học; to = việc cần nó

model Object {
  // thêm
  kind     ObjectKind?
  courseId String?  @map("course_id") @db.Uuid
  seriesId String?  @map("series_id") @db.Uuid   // gom các buổi của một lịch học
  course   Course?  @relation(fields: [courseId], references: [id], onDelete: SetNull)
  @@index([courseId])
  @@index([seriesId])
  @@index([userId, kind])
}

model Course {
  id          String    @id @default(uuid()) @db.Uuid
  spaceId     String    @map("space_id") @db.Uuid
  createdById String?   @map("created_by_id") @db.Uuid
  name        String    @db.VarChar(100)
  code        String?   @db.VarChar(30)
  teacher     String?   @db.VarChar(100)
  credits     Int?
  semester    String?   @db.VarChar(30)
  targetGrade Decimal?  @map("target_grade") @db.Decimal(4, 2)
  archivedAt  DateTime? @map("archived_at") @db.Timestamptz
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.Timestamptz
  space       Space     @relation(fields: [spaceId], references: [id], onDelete: Cascade)
  createdBy   User?     @relation(fields: [createdById], references: [id], onDelete: SetNull)
  objects     Object[]
  gradeItems  GradeItem[]
  @@index([spaceId, archivedAt])
  @@map("courses")
}

model GradeItem {
  id        String   @id @default(uuid()) @db.Uuid
  courseId  String   @map("course_id") @db.Uuid
  name      String   @db.VarChar(100)
  weight    Decimal  @db.Decimal(5, 2)
  score     Decimal? @db.Decimal(5, 2)
  maxScore  Decimal  @default(10) @map("max_score") @db.Decimal(5, 2)
  objectId  String?  @map("object_id") @db.Uuid     // không bắt buộc: bài tập hoặc kỳ thi ứng với thành phần này
  position  Int      @default(0)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz
  course    Course   @relation(fields: [courseId], references: [id], onDelete: Cascade)
  object    Object?  @relation(fields: [objectId], references: [id], onDelete: SetNull)
  @@index([courseId])
  @@map("grade_items")
}

model NotificationSettings {
  // thêm
  enableClass Boolean @default(false) @map("enable_class")
}
```

Tổng 23 bảng. **Không có** cột `area`, `spaces.kind`, `spaces.is_bridge`.

### 8.2 Ràng buộc thêm bằng SQL trong migration

```sql
ALTER TABLE objects ADD CONSTRAINT objects_kind_type CHECK (
  kind IS NULL
  OR (kind IN ('LEARNING','MILESTONE') AND type = 'TASK')
  OR (kind IN ('CLASS','EXAM') AND type = 'EVENT'));
ALTER TABLE objects ADD CONSTRAINT objects_series_class CHECK (series_id IS NULL OR kind = 'CLASS');
ALTER TABLE objects ADD CONSTRAINT objects_class_no_recurrence CHECK (kind IS DISTINCT FROM 'CLASS' OR recurrence IS NULL);
ALTER TABLE courses ADD CONSTRAINT courses_credits_range CHECK (credits IS NULL OR credits BETWEEN 0 AND 30);
ALTER TABLE courses ADD CONSTRAINT courses_target_range CHECK (target_grade IS NULL OR target_grade BETWEEN 0 AND 10);
ALTER TABLE grade_items ADD CONSTRAINT grade_items_weight_range CHECK (weight > 0 AND weight <= 100);
ALTER TABLE grade_items ADD CONSTRAINT grade_items_max_positive CHECK (max_score > 0);
ALTER TABLE grade_items ADD CONSTRAINT grade_items_score_range CHECK (score IS NULL OR (score >= 0 AND score <= max_score));

-- Không gian có ghi chú đã có thẻ thì bật sẵn Ôn tập (TL2 không làm mất lối vào thẻ cũ)
UPDATE spaces SET settings = settings || '{"enableReview": true}'::jsonb
WHERE id IN (SELECT so.space_id FROM space_objects so JOIN flashcards f ON f.object_id = so.object_id);
```

Tên migration: `20261106000000_space_modules`.

### 8.3 Quy tắc

- DR1. Một mục thuộc tối đa một môn.
- DR2. Mục có `course_id` phải nằm trong không gian của môn. Gán môn mà mục chưa ở không gian đó thì tự thêm, cần vai trò OWNER hoặc EDITOR ở đó.
- DR3. Gỡ mục khỏi không gian của môn thì `course_id` về null.
- DR4. Xoá môn: mục giữ nguyên, `course_id` về null, thành phần điểm xoá theo. Buổi học chưa diễn ra do người xoá tạo thì vào Thùng rác.
- DR5. Xoá không gian: môn và điểm xoá theo, mục giữ nguyên theo QD-04. Hộp xác nhận phải ghi rõ số môn sẽ mất. Muốn giữ thì Lưu trữ.
- DR6. `convert-type` phải xoá `kind` và `series_id`, nếu không sẽ vi phạm CHECK.
- DR7. `kind = CLASS` và `series_id` chỉ được tạo qua API thời khoá biểu.
- DR8. Bản lặp (`recurrence.service.ts:39`) giữ `kind` và `course_id`. Khối giờ tạo từ gợi ý (`planning.service.ts:163`) giữ `course_id`.
- DR9. **Bẫy Prisma:** `{ kind: { not: 'CLASS' } }` loại luôn các dòng `kind` là NULL. Phải viết `OR: [{ kind: null }, { kind: { not: 'CLASS' } }]`. Đặt thành hằng dùng chung.

---

## 9. Nghiệp vụ

### 9.1 Điểm (`backend/src/study/grades.ts`, hàm thuần)

```ts
export interface GradeInput { weight: number; score: number | null; maxScore: number }

/** Quy về thang 10. value: trung bình có trọng số trên các thành phần đã có điểm. */
export function computeGrade(items: GradeInput[]): {
  value: number | null;   // làm tròn 2 chữ số
  complete: boolean;      // mọi thành phần đã có điểm và tổng trọng số = 100
  weightDone: number;
  weightAll: number;
};

/** needed = (target × weightAll − Σ(điểm thang 10 × weight)) / trọng số còn lại, làm tròn lên 0,1. */
export function neededForTarget(items: GradeInput[], target: number | null): {
  status: 'NO_TARGET' | 'REACHED' | 'POSSIBLE' | 'IMPOSSIBLE';
  needed?: number;
};

/** Σ(điểm × tín chỉ) / Σ tín chỉ, chỉ tính môn complete và có tín chỉ; không có môn nào thì null. */
export function semesterAverage(courses: { credits: number | null; value: number | null; complete: boolean }[]): number | null;
```

- Không còn trọng số trống: `value >= target` thì `REACHED`, ngược lại `IMPOSSIBLE`.
- `needed <= 0` thì `REACHED`. `needed > 10` thì `IMPOSSIBLE`.
- Ví dụ: chuyên cần 10% đạt 9, giữa kỳ 30% đạt 7,5, cuối kỳ 60% chưa có, mục tiêu 8,0: cần **8,1**.
- Câu hiển thị: `Để đạt mục tiêu 8,0 cần 8,1 điểm ở phần còn lại.` · `Đã đạt mục tiêu.` · `Không còn đủ điểm để đạt mục tiêu.`
- Tổng trọng số một môn không được quá 100 (trả 400). Điểm tổng kết **không lưu**, luôn tính ra.
- Không quy đổi thang 4, vì mỗi trường một khác.

### 9.2 Lịch học (`backend/src/study/timetable.ts`, hàm thuần)

**Tạo sẵn từng buổi thành Sự kiện thật (QD-29)**, không dùng `recurrence`.

```ts
export const MAX_SERIES_SESSIONS = 60;

/** Theo giờ Việt Nam. weekdays: 1 = Thứ hai … 7 = Chủ nhật. */
export function buildSessions(input: {
  weekdays: number[];
  startTime: string;  // "07:30"
  endTime: string;    // "09:30"
  fromDate: string;   // "2026-09-07"
  toDate: string;     // "2026-12-14"
}): { no: number; startAt: Date; endAt: Date }[];
```

- Lỗi 400: giờ kết thúc không sau giờ bắt đầu; từ ngày sau đến ngày; không có buổi nào; quá 60 buổi.
- Mỗi buổi: `type = EVENT`, `kind = CLASS`, `course_id`, `series_id`, cùng không gian của môn, tiêu đề mặc định là tên môn, `metadata = { sessionNo, location }`. Tạo trong một transaction.
- Sửa lịch: chỉ đổi các buổi **chưa diễn ra**. Xoá lịch: các buổi chưa diễn ra vào Thùng rác, buổi đã qua giữ nguyên.
- Sửa hoặc xoá một buổi: như sự kiện thường.
- Thi là sự kiện thường có `kind = EXAM`, nhắc lịch và đúc kết như thường.

**Ba việc phải xử lý vì có nhiều buổi:**
1. **Đúc kết:** `evaluateReflection` thêm luật: `kind = CLASS` và `pref` khác `ALWAYS` thì không đáng đúc kết (`suppressedBy: 'CLASS'`). Đồng thời lọc ngay trong truy vấn của `pending()` và `scanReflect`, vì có giới hạn `cap`: để buổi học lọt vào truy vấn sẽ chiếm chỗ của mục thật.
2. **Nhắc lịch:** `scan` chỉ nhắc buổi học khi `enableClass` bật, mặc định tắt. Thêm dòng trong `NotificationSettingsCard`.
3. **Tìm kiếm:** `CommandPalette` gộp các buổi cùng `seriesId`, chỉ hiện buổi sắp tới gần nhất.

### 9.3 Cần học thêm

`POST /loop/need-learning`:
1. Kiểm tra `objectAccess`: `canEdit`, nguồn là Việc đang hoạt động, chưa xong.
2. Tạo Việc `kind = LEARNING`, thuộc người bấm, nằm trong các không gian của nguồn mà người bấm là OWNER hoặc EDITOR, thừa hưởng ưu tiên. `courseId` nếu có phải thuộc các không gian đó.
3. Tạo liên kết `LEARN_FOR` (mục mới → nguồn).
4. Nếu `wait = true`: tạo `DEPENDS_ON` (nguồn → mục mới), kiểm tra vòng bằng `wouldCreateCycle`. **Chỉ chủ của việc nguồn mới được dùng `wait`**, ngược lại trả 400, vì `onTaskFinished` và `planning` đang tính theo chủ mục.
5. Bật `enableLearning` trên các không gian đó (TL7).

Học xong:
- `ReflectContext` thêm `kind`, `learnFor: { id, title }[]`. `evaluateReflection` thêm lý do `LEARN_FOR`, đứng sau `ALWAYS`: `Bạn vừa học để làm «X». Ghi lại điều vừa học nhé.`
- Việc mở khoá qua `onTaskFinished` có sẵn.

`isLoopLinkAllowed`: `LEARN_FOR` chỉ từ Việc tới Việc. `CreateRelationDto` thêm giá trị và câu lỗi.

### 9.4 Mốc

- Mốc là Việc `kind = MILESTONE`. Việc thuộc mốc nối bằng `PARENT_OF` có sẵn: đã chặn vòng và mỗi việc chỉ có một cha.
- Tiến độ là số việc con đã xong trên tổng số.
- Mốc không hiện trong `TaskList`, `views/kanban`, `planning/overview`, `schedule-suggestions`. Dùng hằng ở DR9.
- Bản này `PARENT_OF` vẫn yêu cầu hai mục cùng chủ.

### 9.5 Kế thừa môn

- `POST /loop/spawn` và `spawn/batch`: thêm `courseId` không bắt buộc. Không truyền và giữ thư mục của nguồn thì kế thừa môn của nguồn. Hành vi hiện có không đổi khi nguồn không có môn.
- `POST /loop/reflections` tạo ghi chú mới: kế thừa môn của mục đúc kết.

---

## 10. API

Đường dẫn cũ giữ nguyên. Tiền tố `/api/v1`.

### 10.1 Đổi

| Endpoint | Thêm |
|---|---|
| `GET /objects` | Lọc `courseId`, `kind`, `spawned=true`. Trả thêm `kind`, `courseId`, `seriesId`, `course {id,name}`. Có `courseId` mà không có `spaceId` thì lấy không gian của môn để áp VR1 |
| `POST /objects` | `kind` (không nhận `CLASS`), `courseId` |
| `PATCH /objects/:id` | `courseId` (hoặc null), `kind` (không đổi được từ hay sang `CLASS`) |
| `DELETE /objects/:id/spaces/:spaceId` | Áp DR3 |
| `PATCH /objects/:id/convert-type` | Áp DR6 |
| `GET /views/kanban` | `courseId`, áp VR1 và VR2, loại Mốc |
| `GET /views/calendar` | `courseId`, `kinds`, áp VR1 và VR2 |
| `PATCH /views/kanban/move` | Kiểm tra theo VR3 |
| `GET /loop/library` | `courseId`, áp VR1 và VR2 |
| `GET /knowledge/graph` | `courseId`, áp VR1 và VR2, thêm cạnh `LEARN_FOR` |
| `GET /study/due` | `spaceId`, `courseId` |
| `GET /study/stats` | `spaceId`, `courseId` cho `dueNow`, `totalCards`; chuỗi ngày vẫn toàn bộ |
| `GET /loop/reflections/pending` | `spaceId` |
| `GET /loop/reflections` | `courseId` |
| `GET /planning/overview`, `schedule-suggestions` | Loại Mốc |
| `POST /loop/spawn`, `spawn/batch` | `courseId` (§9.5) |
| `GET /loop/objects/:id` | Thêm `learnFor`, `learners` |
| `POST /relations` | Nhận `LEARN_FOR` |
| `PATCH /spaces/:id` | Khoá mới trong `SPACE_TOOL_KEYS` |
| `DELETE /spaces/:id` | Áp DR5 |
| `POST /spaces/from-template` | Tạo môn theo mẫu |
| `PATCH /notifications/settings` | `enableClass` |
| `GET /account/export` | Thêm `courses`, `gradeItems` |
| `GET /shared/:token` | Ẩn `kind = CLASS`. Không trả thông tin môn và điểm |

### 10.2 Mới (15 endpoint)

**Môn học**

| Endpoint | Quyền | Ghi chú |
|---|---|---|
| `GET /courses?spaceId=&includeArchived=` | có vai trò | Mỗi môn gồm thông tin, `spaceName`, `tasks {done,total}`, `dueCards`, `nextClassAt`, `grade` |
| `POST /courses` | OWNER, EDITOR | `{spaceId, name, code?, teacher?, credits?, semester?, targetGrade?}`. Áp TL7 |
| `GET /courses/summary?spaceId=` | có vai trò | Trung bình theo học kỳ: `[{semester, credits, average, courses}]` |
| `GET /courses/:id` | có vai trò | Thêm `gradeItems`, `grade`, `needed` |
| `PATCH /courses/:id` | OWNER, EDITOR | Sửa thông tin, `isArchived` |
| `DELETE /courses/:id` | OWNER | Áp DR4 |

**Điểm**

| Endpoint | Quyền | Ghi chú |
|---|---|---|
| `POST /courses/:id/grades` | OWNER, EDITOR | `{name, weight, score?, maxScore?, objectId?}`. Tổng trọng số quá 100 trả 400 |
| `PATCH /grades/:id` | OWNER, EDITOR | Như trên |
| `DELETE /grades/:id` | OWNER, EDITOR | |

**Thời khoá biểu**

| Endpoint | Quyền | Ghi chú |
|---|---|---|
| `GET /courses/:id/timetable` | có vai trò | `[{seriesId, title, weekdays, startTime, endTime, location, total, upcoming, first, last}]` |
| `POST /courses/:id/timetable` | OWNER, EDITOR | `{weekdays, startTime, endTime, fromDate, toDate, title?, location?}`. Trả `{seriesId, created}` |
| `PATCH /timetable/series/:seriesId` | OWNER, EDITOR | `{startTime?, endTime?, title?, location?}`. Chỉ buổi chưa diễn ra. Trả `{updated}` |
| `DELETE /timetable/series/:seriesId` | OWNER, EDITOR | Buổi chưa diễn ra vào Thùng rác. Trả `{trashed}` |

**Liên kết**

| Endpoint | Quyền | Ghi chú |
|---|---|---|
| `POST /loop/need-learning` | sửa được nguồn | `{sourceId, title, wait?, courseId?}`. Trả mục mới |
| `GET /loop/learning?spaceId=&courseId=&status=open\|done` | theo VR1 | Mục `LEARNING` kèm `learnFor` |

**Lỗi:** không có quyền xem trả 404, không lộ sự tồn tại. Chỉ được xem mà ghi trả 403. Dữ liệu sai trả 400, câu tiếng Việt.

---

## 11. Quyền (QD-27)

**Chia sẻ theo không gian, cho quyền trên toàn bộ không gian.** Muốn tách thì tạo không gian khác. Quyền theo từng môn để sau.

| | OWNER | EDITOR | VIEWER |
|---|---|---|---|
| Xem mọi mục, môn, điểm, lịch học | Có | Có | Có |
| Tạo, sửa mục; tạo, sửa môn, điểm, lịch học | Có | Có | Không |
| Xoá môn | Có | Không | Không |
| Bật tắt chức năng, sửa, chia sẻ, lưu trữ, xoá không gian | Có | Không | Không |

- Xoá, đưa vào Thùng rác một mục: chỉ chủ mục (VR4 giữ nguyên).
- VR7 giữ nguyên: thẻ ôn, lượt ôn, báo cáo tuần, thông báo vẫn là của từng người.
- `ShareSpaceDialog` thêm câu: `Thành viên xem được toàn bộ không gian này, gồm cả điểm và lịch học.`

**Sửa lỗi có sẵn (bắt buộc):** VR1 hiện chỉ được áp ở `GET /objects`. `views/kanban`, `views/calendar`, `loop/library`, `knowledge/graph` đang lọc `userId` kể cả khi xem một không gian chung, nên thành viên **chỉ thấy mục của mình** ở Bảng, Ghi chú, Bản đồ. Điều này trái với VR1 và với QD-27.

Cách sửa: thêm hàm dùng chung trong `AccessService` trả điều kiện lọc: có `spaceId` và có vai trò thì bỏ lọc `userId`, ngược lại lọc theo `userId`. Các endpoint trên trả danh sách có không gian thì áp `redactSpaces` (VR2).

---

## 12. Ảnh hưởng tới phần có sẵn

- **Giới hạn 500 mục:** `GET /objects` lấy tối đa `MAX_PAGE_SIZE = 500`, sắp theo ngày tạo. `CalendarScreen` và `TodayScreen` đang lấy hết rồi lọc ở trình duyệt. Với hàng trăm buổi học, mục cũ có thể bị cắt mất. **Phải đổi sang `views/calendar?from&to`.**
- **Frontend phải sửa:** `Sidebar`, `MobileNav`, `Header`, `tasks/page`, `notes/page`, `kanban/Screen`, `calendar/Screen`, `graph/Screen`, `library/Screen`, `study/Screen`, `reflect/page`, `TodayScreen`, `CaptureProvider`, `ObjectDetailDrawer`, `LoopSection`, `CommandPalette`, `SpaceSettingsDialog`, `ShareSpaceDialog`, `CreateSpaceModal`, `NotificationSettingsCard`.
- **Frontend mới:**
  - `lib/scope-context.tsx`: `useScope()`, `scopedHref()`. `useSearchParams` cần `Suspense` trong `(dashboard)/layout.tsx`.
  - `lib/tools.ts`: định nghĩa chức năng, nhóm, đường dẫn, mặc định.
  - `components/layout/SpacePicker`, `ScopeBar`.
  - `components/spaces/SpaceOverview`, `components/courses/*`, `components/timetable/*`, `components/grades/*`.
  - `lib/courses-api.ts`, `hooks/useCourses.ts`.
- **Backend mới:** thêm `courses`, `grades`, `timetable` trong `src/study/`. Thêm `need-learning`, `learning` trong `src/loop/`. Các module khác giữ nguyên chỗ. 9 chỗ gọi ngược ở phân tích trước không bắt buộc sửa trong đợt này.
- **Dữ liệu mẫu (`seed.ts`):** thêm không gian "Đại học" có 2 môn, lịch học, thi, điểm. "Đồ án tốt nghiệp" bật Mốc, có 1 mục cần học nối với việc. Giữ "Việc Freelance", "Học Docker".
- **`OnboardingCard`:** hướng dẫn lần đầu đổi theo mô hình mới: tạo không gian từ mẫu.

---

## 13. Kiểm thử và nghiệm thu

### 13.1 Unit

- `U-GR-01…`: `computeGrade`, `neededForTarget`, `semesterAverage`. Có ví dụ 8,1; đã đạt; không thể đạt; không có mục tiêu; thang điểm khác 10; chưa có điểm nào.
- `U-TT-01…`: `buildSessions`. Đúng thứ, đúng giờ Việt Nam, nhiều thứ trong tuần, ngày biên, lỗi quá 60 buổi, lỗi giờ.
- `U-RF-30…`: buổi học không đáng đúc kết; `ALWAYS` thắng; lý do `LEARN_FOR`.
- `U-TL-01…`: `sanitizeSettings` nhận khoá mới, bỏ khoá lạ.

### 13.2 E2E backend

- `E-CO-01…`: tạo, sửa, lưu trữ, xoá môn; DR1–DR5; không phải thành viên trả 404; VIEWER ghi trả 403.
- `E-GR-01…`: thành phần điểm; tổng trọng số quá 100 trả 400; `grade`, `needed` đúng.
- `E-TT-01…`: tạo lịch ra đủ buổi; sửa và xoá chỉ đụng buổi chưa diễn ra; buổi học không vào hàng chờ đúc kết; không nhắc khi `enableClass` tắt.
- `E-LK-01…`: `need-learning` tạo đúng mục và liên kết; `wait` khoá việc; học xong mở khoá và có thông báo; không phải chủ dùng `wait` trả 400; vòng phụ thuộc trả 400.
- `E-VR-01…`: thành viên thấy mục của người khác ở `views/kanban`, `views/calendar`, `loop/library`, `knowledge/graph`; người ngoài không thấy; không gian riêng bị ẩn (VR2).
- `E-SC-01…`: lọc `courseId`, `kind`, `spawned`; `study/due` theo không gian và môn.
- `E-MG-01`: `convert-type` xoá `kind`, `series_id` (DR6); bản lặp giữ `kind`, `course_id` (DR8); xuất dữ liệu có môn và điểm; trang chia sẻ công khai ẩn buổi học.

**Toàn bộ 205 unit và 247 e2e hiện có phải vẫn xanh.** Chỉ sửa test khi có lý do, và ghi lại lý do.

### 13.3 Giao diện (Playwright)

Sửa P4 (tab trong Không gian), P10 (thanh bên), P14 (tab Lịch), P17 (lọc theo Không gian). Thêm:
- `P18` chọn không gian: ở nguyên trang, danh sách đổi, có `ScopeBar`; bỏ chọn thì về Tất cả; tải lại vẫn giữ.
- `P19` bật tắt chức năng: menu đổi ngay; tắt rồi bật lại, dữ liệu còn nguyên.
- `P20` tạo không gian từ mẫu Học tập, thêm môn, chọn môn: Việc và Ghi chú theo môn.
- `P21` thêm lịch học 15 buổi, hiện trên Thời khoá biểu và Lịch; không vào hàng chờ đúc kết.
- `P22` nhập thành phần điểm, hiện "cần 8,1".
- `P23` "Cần học thêm" có chờ học xong: việc khoá; học xong, hỏi ghi lại; việc mở khoá.
- `P24` thành viên không gian chung thấy mục của chủ ở Bảng và Ghi chú.

### 13.4 Tiêu chí nghiệm thu chung

- [ ] Menu đúng §6, thứ tự cố định, chỉ hiện chức năng đang bật.
- [ ] Không còn ô lọc Không gian riêng ở Việc, Bảng, Lịch, Ghi chú, Bản đồ.
- [ ] Mở app mới luôn về Tất cả; tải lại giữ phạm vi; liên kết cũ `/spaces/<id>` vẫn mở đúng.
- [ ] Tắt chức năng không mất dữ liệu.
- [ ] Không gian đang có không tự hiện thêm chức năng học, trừ Ôn tập khi đã có thẻ.
- [ ] Thành viên thấy toàn bộ không gian ở mọi trang; thẻ ôn và báo cáo vẫn của riêng từng người.
- [ ] Thời khoá biểu đầy đủ không làm ngập hàng chờ đúc kết, thông báo, tìm kiếm.
- [ ] Điện thoại: chọn được không gian, đi được tới mọi chức năng.
- [ ] Các test ở §13.1–13.3 đều xanh, `tsc` và build không lỗi.

---

## 14. Kế hoạch

Mỗi bước xong là dùng được, test xanh, commit riêng. Đơn vị là ngày làm, chỉ để so độ lớn.

1. **Dọn và sửa lỗi có sẵn** (1–2 ngày): xoá trang cũ, chuyển `Screen.tsx`, chuyển hướng; sửa VR1 và VR2 ở §11. Chưa đổi giao diện chính.
2. **Phạm vi và menu** (3 ngày): `scope-context`, `SpacePicker`, `ScopeBar`, `lib/tools.ts`, `Sidebar`, `MobileNav`, Tổng quan không gian, `/spaces`, `/tools`, bỏ 5 ô lọc, sửa TL8, đổi lấy lịch theo khoảng ngày.
3. **Dữ liệu** (2 ngày): migration, DTO, DR1–DR9, kế thừa môn, xuất dữ liệu.
4. **Môn học và Cần học** (3 ngày): API môn, trang Môn học, Tổng quan môn, ô `Mọi môn`, ＋ Thêm và khung chi tiết theo môn, `need-learning`, trang Cần học, lý do `LEARN_FOR`, ôn theo môn.
5. **Thời khoá biểu và Điểm** (3 ngày): API, hàm thuần, 3 việc ở §9.2, trang Thời khoá biểu, trang Điểm, Học hôm nay.
6. **Mốc, mẫu, dữ liệu mẫu** (2 ngày): trang Mốc, ô Thuộc mốc, `SPACE_TEMPLATES`, `seed.ts`, `OnboardingCard`.
7. **Kiểm thử và tài liệu** (2–3 ngày): Playwright, rà điện thoại, tài liệu ở §15.

Tổng khoảng 18 ngày. **Điểm dừng an toàn:** sau bước 2 đã có khung mới; sau bước 4 đã có Môn học và vòng "Cần học thêm".

---

## 15. Tài liệu phải sửa sau khi code

- `docs/14`, `docs/15`: menu và chức năng mới, bảng chuyển đổi đường dẫn.
- `docs/05`, `docs/06`, `docs/08`: màn hình và use case.
- ERD và `docs/03`, `docs/04`: thêm 2 bảng, `kind`, `course_id`, `series_id`, `LEARN_FOR`.
- `docs/10`: chạy lại số liệu test.
- `progress/`: nhật ký từng bước.
- **Báo cáo:** Không gian là đơn vị tổ chức; phân hệ quản lý công việc; phân hệ quản lý học tập; vòng Tri–Hành nối hai phân hệ.

---

## 16. Ngoài phạm vi

**Làm sau nếu còn thời gian, đưa vào Hướng phát triển nếu không kịp:**
- Quyền theo từng môn, chia sẻ riêng một môn (QD-27).
- `DEPENDS_ON` và `PARENT_OF` giữa mục của hai người khác nhau (VR6).
- Thẻ ôn riêng từng người trên ghi chú chung.
- Công tắc tiêu điểm `Tất cả | Học | Làm`.
- Gom không gian theo nhóm, gom môn theo học kỳ trong ô chọn, sắp xếp lại bằng kéo thả.
- Quy đổi điểm sang thang 4.
- Cân bằng thời gian học và làm trong báo cáo tuần.
- Khu thứ ba hoặc nhóm chức năng mới.

---

## 17. Truy vết

| Yêu cầu | Ưu tiên | Mục | Test |
|---|---|---|---|
| FR-SP-01 Tạo, chọn không gian ở đầu menu | Must | §4, §6 | P18 |
| FR-SP-02 Phạm vi Tất cả, không gian, môn trên đường dẫn | Must | §4 | P18, P20 |
| FR-SP-03 Bật tắt chức năng theo không gian, không mất dữ liệu | Must | §5 | U-TL, P19 |
| FR-SP-04 Menu hai nhóm, chỉ hiện chức năng đang bật | Must | §6 | P10, P19 |
| FR-SP-05 Thành viên thấy toàn bộ không gian ở mọi trang | Must | §11 | E-VR, P24 |
| FR-CV-01 Việc, Bảng, Lịch, Ghi chú theo phạm vi | Must | §7.5 | E-SC, P14, P17 |
| FR-CV-02 Mốc và tiến độ mốc | Should | §9.4 | M-70 |
| FR-CV-03 Cách xem "Từ việc học" | Should | §7.5 | E-SC |
| FR-HT-01 Quản lý môn học trong không gian | Must | §7.6, §10.2 | E-CO, P20 |
| FR-HT-02 Mục thuộc môn, kế thừa môn | Must | §8.3, §9.5 | E-CO, E-MG |
| FR-HT-03 Thời khoá biểu tạo sẵn từng buổi | Must | §9.2 | U-TT, E-TT, P21 |
| FR-HT-04 Thành phần điểm, điểm môn, cần bao nhiêu để đạt mục tiêu | Must | §9.1 | U-GR, E-GR, P22 |
| FR-HT-05 Trung bình học kỳ theo tín chỉ | Should | §9.1 | U-GR, E-GR |
| FR-HT-06 Ôn theo không gian và môn | Must | §7.6 | E-SC |
| FR-HT-07 Học hôm nay, đếm ngược thi | Should | §7.6 | M-71 |
| FR-HT-08 Ghi chú buổi này | Should | §7.8 | M-72 |
| FR-LK-01 Cần học thêm, chờ học xong, mở khoá | Must | §9.3 | E-LK, P23 |
| FR-LK-02 Hỏi ghi lại điều vừa học | Must | §9.3 | U-RF, P23 |
| FR-LK-03 Trang Cần học, chip "Để làm" | Must | §7.6 | E-LK |
