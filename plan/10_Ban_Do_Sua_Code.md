# 10 — Bản đồ sửa code: bỏ cụm trường học & gom điều hướng (bản thi công)

> **Viết ngày 08/11/2026.** Đã đối chiếu từng file với code trên máy (commit `7c09bd8` ngày 01/11, cộng 163 file chưa commit).
>
> - **Quan hệ với plan 09:** plan 09 vẫn là sổ ghi phản hồi khi kiểm thử. File này **thay mục 2 (bản đồ sửa code) và mục 4 (bảng mã)** của plan 09. Chỗ nào hai file khác nhau thì theo file này. Những chỗ plan 09 ghi sai nằm ở [mục 7](#7-đính-chính-plan-09).
> - **Cách dùng:** làm lần lượt **B0 → B7**. Mỗi bước có phần **Kiểm tra**; đạt mới sang bước sau. Mỗi bước là một commit riêng để dễ quay lại.
> - **Số dòng `Lxx`** là số dòng tại ngày 08/11. Sửa vài chỗ là lệch, nên tìm theo **tên hàm/biến** ghi kèm.

---

## 1. Tóm tắt phạm vi

Bỏ hẳn cụm "trường học" của spec/10 (môn học, thời khoá biểu, điểm, học hôm nay) ở **cả giao diện, API và CSDL**. Gom điều hướng về **một Sidebar**.

| | Hiện tại | Sau khi sửa |
|---|---|---|
| Bảng CSDL | 23 | 21 (bỏ `courses`, `grade_items`) |
| Migration | 18 | 19 (thêm `remove_school_cluster`) |
| Cột bị bỏ | | `objects.course_id`, `objects.series_id`, `notification_settings.enable_class` |
| `ObjectKind` | LEARNING, CLASS, EXAM, MILESTONE | LEARNING, MILESTONE |
| Công tắc của Không gian | 11 khoá | 8 khoá (bỏ `enableCourses`, `enableTimetable`, `enableGrades`) |
| API | | Bỏ 13 endpoint `/courses…`, `/grades…`, `/timetable…`; bỏ tham số `courseId` ở mọi API; bỏ `kinds` ở `GET /views/calendar` |
| Trang | | Bỏ `/courses`, `/timetable`, `/grades`, `/study` (chuyển hướng sang trang chung) |
| Điều hướng (màn hình rộng) | Sidebar + ScopeBar + Rail (3 nơi) | 1 Sidebar. Trên điện thoại vẫn là Header + MobileNav như cũ |
| Mẫu Không gian | `course`, `project`, `freelance`, `skill` | `skill`, `project`, `freelance` |

**Giữ nguyên (lõi đồ án):** Không gian và công tắc bật/tắt, Việc/Bảng Kanban, Lịch, Ghi chú, Mốc, Cần học, Ôn tập SM-2, Đúc kết, Pomodoro, chia sẻ và cộng tác, Quản trị.

---

## 2. Quyết định cần chốt trước khi code

Cột "Khuyến nghị" là phương án tài liệu này đang theo. Muốn đổi ô nào thì sửa ngay trong bảng trước khi làm B1.

| Mã | Câu hỏi | Khuyến nghị | Lý do |
|---|---|---|---|
| **D1** | Buổi học (`CLASS`) đang có trong CSDL xử lý thế nào? | **Chuyển vào Thùng rác** (`deleted_at = NOW()`) rồi bỏ `kind` | Nếu giữ thành Sự kiện thường, hàng chục buổi sẽ bị nhắc lịch và vào hàng chờ đúc kết (trước đây bị chặn bằng `NOT_CLASS`). Máy dev sẽ `migrate reset` và seed lại nên không mất gì. |
| **D2** | Lịch thi (`EXAM`) cũ? | **Giữ thành Sự kiện thường** (`kind = NULL`) | Ít, vẫn có ý nghĩa với người dùng, không gây nhắc tràn. |
| **D3** | Ghi chú "luôn có" hay vẫn là công tắc? | **Giữ công tắc `enableNotes`** (mặc định bật) như hiện tại | Plan 09 ghi "luôn có" nhưng code đang là công tắc. Giữ nguyên để khỏi sửa backend và test. |
| **D4** | `enableProgress` (thanh tiến độ), plan 09 bỏ sót | **Giữ** | Đang dùng ở Tổng quan Không gian (`SpaceOverview.tsx` L54). |
| **D5** | Pomodoro đặt ở đâu khi bỏ Rail? | **Chỉ ở trang Ôn tập**, vì `StudyScreen` đã có sẵn | Không phải làm thêm, Sidebar gọn hơn. |
| **D6** | Mã mẫu Không gian | **Giữ mã `project`, `freelance`, `skill`**, chỉ bỏ `course` | Plan 09 đổi `freelance` thành `work`, như vậy phải sửa test mà không được gì. |
| **D7** | "Đã ghim / Vừa dùng" lưu ở đâu? | **localStorage, theo từng người dùng.** Làm "Đã ghim"; "Vừa dùng" để tuỳ chọn | Không phải thêm cột hay migration. |
| **D8** | Nút Thành viên / Cài đặt Không gian (đang nằm ở ScopeBar) chuyển đi đâu? | **Nút ⋯ cạnh ô chọn Không gian** trên Sidebar | Một chỗ duy nhất, luôn thấy khi đang ở trong một Không gian. |

---

## 3. Những thứ GIỮ: không được xoá nhầm

Mấy chỗ dưới đây có chữ "study" hoặc "course" trong tên, nhưng là phần lõi:

| Chỗ | Vì sao phải giữ | Việc cần làm |
|---|---|---|
| `backend/src/study/`: `study.controller.ts`, `study.service.ts`, `sm2.ts`, `cards.ts`, `study.spec.ts`, `dto/study.dto.ts` | Thẻ ôn SM-2, API `/study/*` (due, review, stats, sessions, sync-cards) | Chỉ bỏ tham số `courseId` |
| `StudyModule` | `ImportModule` và `LoopModule` cần `StudyService` | Chỉ bỏ `CoursesController`, `CoursesService` |
| `CoursesService.enableTool()` (courses.service.ts L137–144) | `loop/learning.service.ts` L54 gọi để tự bật «Cần học» | **Chuyển** sang `space/space-tools.ts` trước khi xoá (B1.3) |
| `frontend/hooks/useCourses.ts`: `useLearning`, `useNeedLearning` (L88–95) và `useRefresh` (L44–49) | Trang Cần học, Hôm nay, khung chi tiết việc đang dùng | **Chuyển** sang `hooks/useLearning.ts` trước khi xoá (B2.1) |
| `frontend/components/courses/Courses.module.css` | Dùng chung cho các trang `learning`, `milestones`, `spaces`, `tools` và `StudyFields` | **Chuyển** sang `components/ui/Page.module.css` (B2.1) |
| `frontend/components/study/`: `ReviewSession`, `Pomodoro`, `NoteCards`, `Study.module.css` | Trang Ôn tập, trang ghi chú, khung chi tiết | Giữ. Chỉ xoá `StudyDashCard.tsx` (không ai dùng, còn trỏ `/study`) |
| `frontend/components/screens/StudyScreen.tsx` | **Đây chính là nội dung trang `/review`** | Giữ; bỏ khối "thẻ theo môn" |
| `frontend/lib/study-api.ts`, `hooks/useStudy.ts` | API thẻ ôn | Bỏ `courseId` |
| `ObjectKind.LEARNING`, `MILESTONE`; quan hệ `LEARN_FOR`, `PARENT_OF` | Cần học, Mốc | Giữ nguyên |

---

## 4. Các bước thi công

### B0 — Điểm khôi phục (bắt buộc)

1. Commit toàn bộ hiện trạng trên `main` (163 file đang chưa commit), ví dụ "Trạng thái trước khi bỏ cụm trường học". Gắn tag `truoc-bo-truong-hoc` rồi push.
2. Tạo nhánh `bo-cum-truong-hoc` và làm B1–B7 trên nhánh này. Xong và kiểm thử đạt mới gộp về `main`.
3. Nếu muốn giữ dữ liệu đã nhập khi test tay thì `pg_dump` CSDL dev. Không cần thì chấp nhận `migrate reset` ở B1.

**Kiểm tra:** `git status` sạch; GitHub có tag `truoc-bo-truong-hoc`.

---

### B1 — Backend và CSDL

#### B1.1 `backend/prisma/schema.prisma`

| Dòng | Sửa |
|---|---|
| L60–65 `enum ObjectKind` | Chỉ còn `LEARNING`, `MILESTONE`; sửa chú thích L60 |
| L104 `User.coursesCreated` | Xoá |
| L148 `Space.courses` | Xoá |
| L178–181 trong `model Object` | Giữ `kind`; xoá `courseId`, `seriesId`; sửa chú thích L178 |
| L190–191 | Xoá quan hệ `course`, `gradeItems` |
| L210–211 | Xoá `@@index([courseId])`, `@@index([seriesId])` |
| L217–238 `model Course`, L241–258 `model GradeItem` | Xoá cả hai model |
| L390–391 `NotificationSetting.enableClass` | Xoá (kèm dòng chú thích) |

#### B1.2 Migration mới `remove_school_cluster`

```bash
cd backend
npx prisma migrate dev --create-only --name remove_school_cluster   # chỉ sinh file, chưa chạy
# → sửa tay migration.sql vừa sinh theo (1)–(4) bên dưới
npx prisma migrate dev                                               # áp vào CSDL dev + generate
npx prisma migrate reset                                             # máy dev: chạy lại toàn bộ + seed (nếu không tự seed: npm run prisma:seed)
```

Phải sửa tay vì hai lý do. Prisma không biết 3 ràng buộc CHECK viết tay ở migration `20261106000000_space_modules`. Và dữ liệu phải chuyển **trước** khi bỏ giá trị enum, nếu không lệnh đổi kiểu cột sẽ lỗi.

```sql
-- (1) ĐẦU FILE — dữ liệu (theo D1, D2)
UPDATE "objects" SET "deleted_at" = NOW() WHERE "kind" = 'CLASS' AND "deleted_at" IS NULL;
UPDATE "objects" SET "kind" = NULL WHERE "kind" IN ('CLASS', 'EXAM');
UPDATE "spaces" SET "settings" = "settings" - 'enableCourses' - 'enableTimetable' - 'enableGrades';

-- (2) ĐẦU FILE — bỏ các CHECK viết tay dính CLASS/series (CHECK của courses, grade_items tự mất khi DROP TABLE)
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_kind_type";
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_series_class";
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_class_no_recurrence";

-- (3) GIỮA FILE — phần Prisma tự sinh, giữ nguyên, chỉ soát cho đủ:
--   đổi enum "ObjectKind": tạo "ObjectKind_new" (LEARNING, MILESTONE) → đổi kiểu cột → đổi tên → bỏ kiểu cũ
--   bỏ khoá ngoại objects_course_id_fkey, courses_*_fkey, grade_items_*_fkey
--   bỏ chỉ mục objects_course_id_idx, objects_series_id_idx
--   objects: DROP COLUMN course_id, series_id;  notification_settings: DROP COLUMN enable_class
--   DROP TABLE grade_items;  DROP TABLE courses

-- (4) CUỐI FILE — ràng buộc mới: phân loại chỉ dùng cho Việc
ALTER TABLE "objects" ADD CONSTRAINT "objects_kind_type" CHECK ("kind" IS NULL OR "type" = 'TASK');
```

#### B1.3 Chuyển `enableTool`

- Tạo `backend/src/space/space-tools.ts` với hàm `enableSpaceTools(prisma, userId, spaceId, keys)`. Thân hàm chép nguyên `CoursesService.enableTool` (courses.service.ts L137–144).
- `loop/learning.service.ts`: bỏ import `CoursesService` (L6) và tham số constructor (L17). Ở L54 gọi `enableSpaceTools(this.prisma, userId, sid, ['enableLearning'])`.

#### B1.4 Xoá file

- `src/study/courses.controller.ts`, `courses.service.ts`, `grades.ts`, `grades.spec.ts`, `timetable.ts`, `timetable.spec.ts`, `dto/course.dto.ts`
- `src/study/study.module.ts`: bỏ `CoursesController`, `CoursesService` khỏi `controllers`, `providers`, `exports`

#### B1.5 Sửa các file còn lại

| File (`backend/src/…`) | Chỗ (L) | Sửa |
|---|---|---|
| `common/kinds.ts` | L12–13 | Xoá `NOT_CLASS`, `NOT_MILESTONE_OR_CLASS`; giữ `withoutKinds`, `NOT_MILESTONE` |
| `object/objects.service.ts` | L18; L36–44 `assertKindFits`; L69; L71–75; L137; L209–210; L239; L269, 292, 310; L340–345; L347–353; L410; L420–425; L576–577; L644 | `NOT_MILESTONE_OR_CLASS` → `NOT_MILESTONE`. `assertKindFits` chỉ còn luật "phân loại chỉ dùng cho Việc". Bỏ chặn tạo/đổi `CLASS`. Bỏ mọi xử lý `courseId`: kiểm môn, tự thêm vào Không gian của môn, lọc theo môn, `course: { select… }`, rời môn khi gỡ khỏi Không gian. Bỏ `seriesId: null` khi đổi loại mục |
| `object/dto/create-object.dto.ts` | L60–68 | Sửa chú thích `kind`; xoá `courseId` |
| `object/dto/update-object.dto.ts` | L66–76 | Sửa chú thích; xoá `courseId` |
| `object/dto/query-objects.dto.ts` | L12, L16–20 | Xoá `courseId`; chú thích `plain` chỉ còn "bỏ Mốc" |
| `collab/access.service.ts` | L59–63 `resolveSpace` | Xoá hàm. 6 chỗ gọi (knowledge, learning, loop-query, objects, views ×2) dùng thẳng `spaceId` |
| `view/views.service.ts` | L25–34 `getKanban`; L69–116 `getCalendar` | Bỏ `courseId`; bỏ tham số `kinds` và đoạn lọc L100–105 |
| `view/views.controller.ts` | L19, L33 | Bỏ `courseId`, `kinds` |
| `view/dto/calendar-query.dto.ts`, `view/dto/kanban-query.dto.ts` | L18–20; L10 | Xoá `courseId`, `kinds` |
| `knowledge/knowledge.controller.ts`, `knowledge/knowledge.service.ts` | L14, 24; L6, 78–87 | Bỏ `courseId`; bỏ `NOT_CLASS` (L85) |
| `loop/dto/loop.dto.ts` | L71, 81, 95, 131, 174, 242, 286 | Xoá 7 trường `courseId` |
| `loop/learning.service.ts` | L6, 17, 39–41, 46, 54, 60, 71, 77 | Bỏ kiểm môn, `courseId`, `course` trong select; `enableTool` theo B1.3 |
| `loop/loop-query.service.ts` | L9, 237, 244 | Bỏ import `NOT_CLASS` (đang thừa), bỏ `courseId` |
| `loop/loop.controller.ts` | L64 | Bỏ `courseId` |
| `loop/reflect-rules.ts` | L8, 28, 42, 98 | `ObjKind` chỉ còn `LEARNING`, `MILESTONE`; bỏ `suppressedBy: 'CLASS'` và luật ở L98 |
| `loop/reflection-context.service.ts` | L4, 182, 191, 193 | Bỏ `NOT_CLASS`, `courseId` |
| `loop/reflections.service.ts` | L55, 124, 226, 268–271 | Bỏ `courseId` (ghi chú bài học mới không còn kế thừa môn) |
| `loop/spawn.service.ts` | L20, 37, 44, 65, 87, 100 | Bỏ kế thừa `courseId` khi tạo việc từ ghi chú |
| `notifications/notifications.service.ts`, `notifications/dto/notifications.dto.ts` | L12, 39, 280; L71 | Bỏ `enableClass` (giá trị mặc định, điều kiện lọc, DTO) |
| `planning/planning.service.ts` | L151, 163 | Bỏ `courseId` khi tạo khối giờ làm |
| `recurrence/recurrence.service.ts` | L50 | Bỏ `courseId` khi sinh bản lặp |
| `account/account.service.ts` | L12, 27–28, 42–43, 46–47 | Bỏ `courses`, `gradeItems` khỏi gói xuất dữ liệu và `counts` |
| `study/study.service.ts`, `study/dto/study.dto.ts` | L13–16, 76, 162; L27 | Bỏ `courseId` khỏi phạm vi |
| `space/spaces.service.ts` | L19, 21, 23; L57–67; L70–74; L91–94; L108 | Bỏ 3 khoá khỏi `SPACE_TOOL_KEYS`. `listTemplates` trả thêm `settings`. `createFromTemplate` nhận `overrides.settings` và dùng `sanitizeSettings(overrides.settings ?? {}, tpl.settings ?? {})` (phục vụ BUG-03). Bỏ phần tạo môn |
| `space/dto/create-space.dto.ts` | `CreateFromTemplateDto` (từ L35) | Thêm `settings?` (`@IsOptional()`, `@IsObject()`) |
| `space/spaces.controller.ts` | L28–34 | Truyền thêm `settings: dto.settings` |
| `space/templates.ts` | L26–27; L34–68 | Xoá trường `course?` và cả mẫu `course` |

#### B1.6 Mẫu Không gian (MOD-04, phần backend)

- Còn 3 mẫu, xếp theo thứ tự `skill` (🎯 Học một kỹ năng mới), `project` (🎓 Đồ án / Dự án), `freelance` (💼 Khách hàng / Freelance).
- Giữ nguyên `settings` của từng mẫu. Rà câu chữ cho không còn chữ "môn".

#### B1.7 `backend/prisma/seed.ts`

- Xoá L14 (`import { buildSessions, vnDateKey } …`).
- Trong khối 6d (L427–506):
  - **Giữ** L428–431 (bật Ôn tập, Cần học cho «Học Docker») và L495–505 (Mốc «Xong backend», mục Cần học «Học quan hệ trong Prisma» ở «Đồ án tốt nghiệp»).
  - **Xoá** L432–494: Không gian «Đại học», 2 môn, điểm, lịch học, lịch thi, ghi chú 3NF.
  - Sửa chú thích L427 và câu log L506.
- Kết quả: `demo@example.com` có đúng 3 Không gian là «Đồ án tốt nghiệp», «Việc Freelance», «Học Docker».

#### B1.8 Test backend

| File | Sửa |
|---|---|
| `src/study/grades.spec.ts`, `src/study/timetable.spec.ts` | Xoá (đã gồm trong B1.4) |
| `src/space/templates.spec.ts` L52 | `['course', 'project', 'freelance']` → `['project', 'freelance', 'skill']` |
| `test/space-modules.e2e-spec.ts` | **Xoá** E-CO-01…06, E-GR-01…02, E-TT-01…04, E-VR-03, E-SC-04. **Viết lại** E-CO-07 thành ca "phân loại chỉ dùng cho Việc; đổi loại mục thì bỏ phân loại". **Sửa** E-LK-02 (bỏ ý "môn học phải cùng Không gian"), E-SC-01 (bỏ lọc theo môn và `CLASS`), E-MG-01 (bản lặp chỉ còn giữ phân loại), E-MG-02 (xuất dữ liệu không còn môn/điểm; bỏ ý "trang chia sẻ ẩn buổi học"). Đổi tên `describe` ở L7. **Giữ** E-LK-01…04, E-VR-01…02, E-SC-02…03 |
| `test/account-export.e2e-spec.ts` L57, L70 | Bỏ `courses: 0, gradeItems: 0` khỏi `counts` |
| `test/loop-spawn.e2e-spec.ts` L213–214 | `templateId: 'course'` → `'skill'` |
| `test/space-templates.e2e-spec.ts` L74–75, L90 | `'course'` → `'skill'`; sửa kỳ vọng tên và số mục theo mẫu `skill` |

**Kiểm tra B1:**

- `npx prisma validate` và `npx tsc --noEmit` không lỗi.
- `npm test` pass hết. Số test giảm khoảng 20 vì xoá `grades.spec`, `timetable.spec` và các ca của mẫu `course`.
- `npm run test:e2e` (cần CSDL test) pass hết.
- Sau `migrate reset`, seed chạy hết và log không còn "Đại học".
- Tìm sót, phải ra **0 kết quả**:
  `grep -rnE "[Cc]ourse|GradeItem|gradeItem|[Tt]imetable|seriesId|enableClass|ObjectKind\.(CLASS|EXAM)|'CLASS'|'EXAM'" src prisma/schema.prisma prisma/seed.ts test`

---

### B2 — Frontend: gỡ cụm trường học

#### B2.1 Chuyển trước, xoá sau

1. Tạo `hooks/useLearning.ts`. Chuyển `useLearning`, `useNeedLearning` từ `useCourses.ts` (L88–95), kèm `useRefresh` (L44–49, bỏ `COURSES_KEY` khỏi danh sách). Bỏ tham số `courseId` của `useLearning`. Sửa import ở `app/(dashboard)/learning/page.tsx` L8, `components/objects/StudyFields.tsx` L9, `components/today/TodayScreen.tsx` L7.
2. `git mv components/courses/Courses.module.css components/ui/Page.module.css`. Sửa import ở `learning/page.tsx` L13, `milestones/page.tsx` L12, `spaces/page.tsx` L11, `tools/page.tsx` L10, `StudyFields.tsx` L14. Sửa chú thích L1.

#### B2.2 Xoá

| Xoá | Ghi chú |
|---|---|
| `app/(dashboard)/courses/`, `grades/`, `timetable/`, `study/` | 4 trang |
| `components/courses/CourseDialog.tsx`, `CourseOverview.tsx`, `TimetableDialogs.tsx` | Sau B2.1 thì xoá luôn thư mục `components/courses/` |
| `hooks/useCourses.ts`, `lib/courses-api.ts` | Sau B2.1 |
| `lib/session-note.ts` | Chỉ dùng cho nút "Ghi chú buổi này" |
| `components/study/StudyDashCard.tsx` | Không ai dùng, còn trỏ `/study` |

#### B2.3 `lib/scope-context.tsx`: bỏ phạm vi "môn"

- Bỏ `?course=`: xoá import L6, L10; xoá `rawCourse`, `orphanCourse`, `courses`, `course` (L44–51); xoá xử lý `course` trong `build` (L56–61) và các nhánh môn trong `useEffect` (L76–84). Kiểu dữ liệu (L19, L21) và giá trị trả về (L113–114) không còn `courseId`, `course`.
- `href(path, over?)` chỉ còn `over.spaceId`. `select(spaceId?)` bỏ tham số thứ hai.
- URL cũ có `&course=…` tự bị bỏ qua, không lỗi.
- Đổi kiểu xong thì chạy `npx tsc --noEmit`. Trình biên dịch sẽ chỉ ra **mọi** chỗ còn dùng `courseId` hoặc `select(x, undefined)`; sửa hết theo B2.5.

#### B2.4 `lib/tools.ts`

- Bỏ `enableCourses`, `enableTimetable`, `enableGrades` khỏi `ToolKey` (L4–15), `TOOL_DEFAULTS` (L18–30) và `TOOLS` (L48–59). Còn 8 khoá: Kanban, Lịch, Ghi chú, Mốc, Cần học, Ôn tập (công cụ) và Thanh tiến độ, Nhắc đúc kết (tuỳ chọn).
- Nhãn: `enableKanban` đổi "Bảng" thành **"Bảng Kanban"**. `enableReflect` vẫn là **"Nhắc đúc kết"**: trang Đúc kết luôn hiện, công tắc này chỉ bật/tắt lời nhắc.
- Trường `group` đổi từ `'work' / 'study' / 'common'` sang `'tool' / 'option'`, dùng cho trang `/tools` và `/spaces`.
- Gộp `WORK_NAV` và `STUDY_NAV` (L71–85) thành **một** mảng `NAV` phẳng, theo thứ tự Việc, Lịch, Ghi chú, Mốc, Cần học, Ôn tập. Xoá các mục `study`, `courses`, `timetable`, `grades` và `STUDY_TOOLS` (L87).
- `visibleNav()` (L97–110) trả về `NavItem[]`, không còn `{ work, study }`. `anyStudyOrTool` (L112–119) bỏ nhánh `id === 'study'`. `requires` giữ lại được nhưng không còn mục nào dùng.
- `navForPath` (L121–123) dùng `NAV`.

#### B2.5 Sửa các file còn lại

| File (`frontend/…`) | Chỗ (L) | Sửa |
|---|---|---|
| `app/(dashboard)/page.tsx` | L5, 8, 10–11 | Chỉ bỏ nhánh `CourseOverview`. **Giữ** `spaceId → SpaceOverview`, còn lại là `TodayScreen` |
| `app/(dashboard)/tasks/page.tsx` | L16, 32, 35, 50 | Phụ đề đổi thành *"Mọi việc cần làm, xem dạng danh sách hoặc bảng Kanban."*; bỏ `courseId` |
| `app/(dashboard)/calendar/page.tsx` | L11 | Phụ đề đổi thành *"Việc có hạn và sự kiện của bạn trong tuần."* |
| `app/(dashboard)/learning/page.tsx` | L21, 26, 34, 54 | Bỏ `courseId`; bỏ hiện tên môn (L54) |
| `app/(dashboard)/tools/page.tsx` | L36–78 | Một trang công tắc: dòng "Việc: luôn có" đứng đầu, rồi nhóm **Công cụ** (Bảng Kanban, Lịch, Ghi chú, Mốc, Cần học, Ôn tập) và nhóm **Tuỳ chọn** (Thanh tiến độ, Nhắc đúc kết). Bỏ nhóm "Học tập" và "Dùng chung" |
| `app/(dashboard)/spaces/page.tsx` | L22, 38 | Phụ đề bỏ chữ "môn"; đổi điều kiện lọc `t.group !== 'common'` theo trường mới (làm lại toàn trang ở B5) |
| `components/capture/CaptureProvider.tsx` | L8, 19–21, 94–95, 141, 156, 265–277, 299 | Bỏ ô «Môn học» và mọi `courseId`. Câu gợi ý L299 bỏ "một Lịch thi", chỉ còn Mốc và mục Cần học |
| `components/objects/StudyFields.tsx` | L8, 16, 19, 30, 42, 47, 49–50, 95–111, 140–153 | Bỏ phần buổi học (`CLASS`, "Ghi chú buổi này"), ô «Môn học», nhãn `CLASS`/`EXAM`. **Giữ** «Cần học thêm» và «Thuộc mốc» |
| `components/objects/CreateObjectModal.tsx` | L21, 39, 105 | Bỏ `courseId` |
| `components/tasks/TaskList.tsx` | L32, 39, 50, 84–85, 110 | Bỏ `courseId` và tên môn |
| `components/screens/CalendarScreen.tsx` | L23, 26, 33, 116 | Bỏ `courseId`; sửa chú thích L26 |
| `components/screens/KanbanScreen.tsx` · `LibraryScreen.tsx` · `GraphScreen.tsx` | L26, 36 · L31, 43, 50 · L27, 35 | Bỏ `courseId` |
| `components/screens/StudyScreen.tsx` (nội dung trang Ôn tập) | L8, 21–24, 58, 61–74 | Bỏ `useCourses` và khối «Ôn theo môn»; giữ `ReviewSession` và `Pomodoro` |
| `components/study/ReviewSession.tsx` | L27–28 | Bỏ `courseId` |
| `components/spaces/SpaceOverview.tsx` | L11, 35, 166–187 | Xoá thẻ «Môn học». Không cần thẻ thay thế vì đã có thẻ Ghi chú, Mốc, Ôn tập |
| `components/spaces/SpaceActions.tsx` | L18, 72 | Bỏ `courseCount` và câu "môn học… sẽ mất theo" |
| `components/spaces/SpaceSettingsDialog.tsx` | L19, 74 | Câu hướng dẫn đổi thành "bật/tắt Bảng Kanban, Lịch, Mốc, Ôn tập… ở trang «Chức năng»" |
| `components/layout/CommandPalette.tsx` | L55–67 | Bỏ đoạn `useMemo` gộp buổi học theo `seriesId`; dùng thẳng `found` |
| `components/layout/MobileNav.tsx` | L17–30 | Bỏ mục "Học tập" (`/study`). Thay bằng "Ôn tập" (`/review`) khi `visibleNav()` có Ôn tập; không có thì giữ "Đúc kết" |
| `components/notifications/NotificationBell.tsx` | L21, 26 | Thông báo `STUDY_DUE` mở `/review` thay cho `/study` |
| `components/notifications/NotificationSettingsCard.tsx` | L23, 29 | Xoá dòng `enableClass`; nhãn nhắc đúc kết bỏ chữ "buổi học" |
| `components/screens/ReflectionsScreen.tsx` | L60 | "sau mỗi việc, buổi học, buổi họp" → "sau mỗi việc, sự kiện, buổi họp" |
| `components/today/TodayScreen.tsx` | L41 | Sửa chú thích (DEL-01 làm ở B3) |
| `components/layout/Sidebar.tsx` | L6–27, 40–51, 60, 65, 68, 108–125, 160–161 | Tạm thời bỏ icon và biến của môn, dùng `NAV` phẳng. Làm lại hẳn ở B4 |
| `lib/objects-api.ts` | L8–9, 55–57, 84, 107, 120–122, 138 | `ObjectKind` chỉ còn `LEARNING`, `MILESTONE`; bỏ `courseId`, `seriesId`, `course` |
| `lib/views-api.ts`, `hooks/useViews.ts` | L33–36, 45–47, 53–54; L12–15, 19 | Bỏ `courseId`, `kinds` |
| `lib/knowledge-api.ts`, `hooks/useKnowledge.ts` | L27–30; L6–9 | Bỏ `courseId` |
| `lib/study-api.ts`, `hooks/useStudy.ts` | L52–54; L19, 25 | Bỏ `courseId` |
| `lib/loop-api.ts`, `hooks/useLoop.ts` | L46, 144–146, 156, 201, 244, 250; L28–30 | Bỏ `courseId`; `suppressedBy` bỏ `'CLASS'` |
| `lib/notifications-api.ts` | L44 | Xoá `enableClass` |
| `next.config.js` | trong `redirects()`, sau L30 | Thêm 4 chuyển hướng: `/study` → `/review`, `/timetable` → `/calendar`, `/courses` → `/spaces`, `/grades` → `/spaces`. Tham số `?space=` được giữ nguyên |

**Kiểm tra B2:**

- `npx tsc --noEmit` chỉ còn 4 lỗi cũ ở `e2e/stories2.spec.ts` (sửa ở B6).
- `npm run build` thành công.
- Tìm sót, phải ra **0 kết quả**:
  `grep -rnE "[Cc]ourse|[Tt]imetable|seriesId|enableClass|'CLASS'|'EXAM'|Môn học|môn học|Thời khoá biểu|buổi học|Lịch thi|'/study'" app components hooks lib`
- Mở thử `/study?space=…`, `/timetable`, `/courses`, `/grades`: mỗi trang tự chuyển đúng chỗ.

---

### B3 — Sửa lỗi giao diện nhỏ

| Mã | File | Sửa |
|---|---|---|
| **BUG-01** | `components/today/TodayScreen.tsx` (L65–68), `components/today/Today.module.css` | Bọc 4 khối đầu trang (`OnboardingCard`, `OpenFromUrl`, `InvitesCard`, `AssignedToMeCard`) trong `<div className={styles.stack}>`, với `.stack { display: flex; flex-direction: column; gap: 16px; margin-bottom: 16px }` và `.stack:empty { display: none }`. Để sửa lệch cột, tính `hasSide = learning.length > 0 \|\| (stats?.dueNow ?? 0) > 0 \|\| (applying?.items.length ?? 0) > 0`. Khi `hasSide` sai thì không vẽ cột phải và dùng `.gridSingle { grid-template-columns: 1fr }`. *(Code không có class `.invited`, `.assigned`, `colSide` như plan 09 ghi. Hai khung lời mời và việc được giao dùng `.invitesCard` trong `components/spaces/Collab.module.css`.)* |
| **DEL-01** | `TodayScreen.tsx` L70–77 | Xoá khối `.empty`, vì `OnboardingCard` đã hướng dẫn người mới |
| **BUG-02** | `components/ui/Page.module.css` (L5 của file cũ) | `.grid` đổi `repeat(auto-fit, minmax(300px, 1fr))` thành `repeat(auto-fill, minmax(260px, 1fr))`. `.grid` dùng chung cho Cần học, Mốc, Chức năng, nên sửa xong phải mở lại cả 3 trang để xem |
| **BUG-03** | `components/spaces/CreateSpaceModal.tsx`, `lib/spaces-api.ts` (`SpaceTemplateInfo` L87) và backend ở B1.5 | Thêm khối **Công cụ** gồm các công tắc Bảng Kanban, Lịch, Ghi chú, Mốc, Cần học, Ôn tập. Chọn mẫu thì điền sẵn theo `template.settings`; chọn "Trống" thì theo `TOOL_DEFAULTS`. Gửi `settings` cả khi tạo trống lẫn tạo từ mẫu. Thêm `settings` vào `SpaceTemplateInfo`. Hai nút `className="btn-secondary"` và `"btn-primary"` (L349, L356) đổi sang component `Button` như các trang khác |

**Kiểm tra B3:**

- Tài khoản mới có Onboarding, lời mời và việc được giao: 3 khung cách đều nhau.
- Tài khoản không có Cần học/Ôn tập: khung chính rộng hết.
- `/spaces` chỉ có 1 Không gian: thẻ không kéo hết chiều ngang.
- Tạo Không gian trống và tắt «Lịch» ngay lúc tạo: vào trong không thấy mục Lịch.

---

### B4 — Một Sidebar duy nhất (DEL-02, MOD-02, MOD-03, ADD-01, ADD-02, BUG-04)

#### B4.1 Tách ra trước khi xoá Rail

| Từ | Sang | Ghi chú |
|---|---|---|
| `Rail.tsx` L17–30, hook `useCommandPalette` | `components/layout/useCommandPalette.ts` | Thêm tham số `enabled`, chỉ bắt Ctrl+K khi màn hình rộng. Trên điện thoại `Header` đã tự bắt Ctrl+K (Header.tsx L34–42), nếu không sẽ mở 2 hộp tìm kiếm |
| `Rail.tsx` L32–80, `AccountMenu` | `components/layout/AccountMenu.tsx` | Thêm `side: 'up'` để mở lên trên từ chân Sidebar. Ở Sidebar menu này chỉ cần tên, email, Đăng xuất |
| `NotificationBell.tsx` (khung `.dropdown` đang neo `right: 0`) | Thêm prop `align` (`left` hoặc `right`, mặc định `right`) | Sidebar dùng `left` để khung thông báo không tràn ra ngoài màn hình |

#### B4.2 Cấu trúc Sidebar mới (màn hình rộng)

```
┌───────────────────────────────────┐
│ TH  Tri Hành                   ⟨  │  logo + nút thu gọn (chuyển từ chân lên)
│ [▾ 🐳 Học Docker          ] [⋯]   │  SpacePicker + SpaceActions (ADD-02, D8)
│ [🔍 Tìm kiếm      Ctrl K] [🔔 2]  │  CommandPalette + NotificationBell
│ [＋ Thêm                     C]   │
│ ☀ Hôm nay  (hoặc Tổng quan)       │
│ ▦ Không gian                      │  luôn hiện (hiện đang bị ẩn khi ở trong một KG)
│ ĐÃ GHIM                           │  ADD-01, ẩn khi chưa ghim gì
│   🎓 Đồ án tốt nghiệp             │
│ ✓ Việc                            │  NAV phẳng (MOD-03), lọc bằng visibleNav()
│ 📅 Lịch                           │
│ 📄 Ghi chú                        │
│ 🚩 Mốc                            │
│ 💡 Cần học                        │
│ 🔄 Ôn tập                     3   │
│ ✨ Đúc kết                    2   │  luôn hiện
│ 🎚 Chức năng                      │  chỉ khi ở một KG và là chủ
│ ───────────────────────────────── │
│ ⚙ Cài đặt                         │
│ 🛡 Quản trị                       │  chỉ ADMIN (ADD-02)
│ (VH) Vũ Khải Hoàn ▴         [☾]   │  AccountMenu (mở lên) + Sáng/Tối
└───────────────────────────────────┘
```

- **Thu gọn:** chỉ còn icon. Mục ghim hiện icon của Không gian, ô tìm kiếm thành nút icon, giữ tooltip `title` như hiện tại.
- **Điện thoại:** Sidebar vẫn là menu trượt với cùng danh sách. Ô tìm kiếm, chuông và tài khoản trong Sidebar **chỉ hiện trên màn hình rộng**, vì Header đã có sẵn.

#### B4.3 File

| File | Sửa |
|---|---|
| `components/layout/Sidebar.tsx` | Dựng lại theo B4.2. Bỏ `group()` có mũi tên thu/mở và khoá `nav-groups-closed` (L53, L72–89) (MOD-03). Bỏ điều kiện `!space &&` ở link Không gian (L157). Chuyển nút thu gọn từ chân (L179–185) lên cạnh logo. Thêm Đã ghim, Tìm kiếm, Chuông, Cài đặt, Quản trị, Tài khoản, Sáng/Tối |
| `components/layout/Sidebar.module.css` | BUG-04: `.navContainer` (L57–64) giảm `gap` từ 20px xuống 12px, thêm `scrollbar-width: thin`. Gộp hai khối `.footer` đang trùng (L194 và L382) |
| `app/(dashboard)/layout.tsx` | Bỏ import và thẻ `<ScopeBar />` (L9, L24), `<Rail />` (L7, L29) |
| Xoá | `components/layout/ScopeBar.tsx`, `ScopeBar.module.css`, `Rail.tsx`, `Rail.module.css`, `components/notifications/NotificationsPanel.tsx` (chỉ Rail dùng, và nó dùng chung CSS của Rail) |
| Mới: `lib/pinned-spaces.ts` | Đọc/ghi `localStorage['pinned-spaces:<userId>']` (mảng id, tối đa 5), bọc `try/catch`; hook `usePinnedSpaces()` |
| `components/spaces/SpaceActions.tsx` | Thêm mục "Ghim lên menu / Bỏ ghim" |
| `components/layout/SpacePicker.tsx` | (Tuỳ chọn "Vừa dùng") sắp danh sách theo lần mở gần nhất |

**Kiểm tra B4:**

- Màn hình 1366×768 và 1280×720: Sidebar không hiện thanh cuộn, đủ chữ «Hôm nay»/«Tổng quan».
- Ctrl+K mở đúng một hộp tìm kiếm. Chuông mở danh sách không bị tràn.
- Tài khoản ADMIN thấy «Quản trị», người thường không thấy.
- Đang ở trong một Không gian vẫn thấy mục «Không gian». Nút ⋯ mở được Thành viên, Chức năng, Lưu trữ, Xoá.
- Ghim một Không gian: hiện ở Sidebar, tải lại trang vẫn còn.
- Màn hình 390px: menu trượt đủ mục, không có ô tìm kiếm trùng với Header.

---

### B5 — Trang Không gian dạng thẻ (MOD-01)

Sửa `app/(dashboard)/spaces/page.tsx`. Kiểu riêng của trang đặt ở `components/spaces/Spaces.module.css`.

- **Thanh trên:** tiêu đề, ô **Tìm Không gian**, bộ lọc **Tất cả · Đã ghim · Chung nhóm**, nút **＋ Tạo Không gian**.
- **Mỗi thẻ:**
  - Dải màu và biểu tượng (`space.color`, `space.icon`).
  - Tên, mục tiêu (nếu có), số mục (`_count.spaceObjects`, đã có sẵn), chip các công cụ đang bật, huy hiệu "Chung".
  - Chân thẻ: 📌 Ghim và ⋯ (`SpaceActions`).
- **Lưới:** theo BUG-02 (thẻ rộng khoảng 260–320px, không bị kéo dãn khi chỉ có 1–2 thẻ).
- **Không thêm API mới.** Đếm riêng Việc/Ghi chú để sau; nếu cần thì thêm vào `GET /spaces`.

**Kiểm tra B5:**

- Với 0, 1, 2 và 7 Không gian, trang đều hiển thị gọn.
- Tìm và lọc đúng.
- Bấm thẻ thì vào Tổng quan Không gian.
- Nền tối vẫn đọc rõ.

---

### B6 — Kiểm thử tự động

| File | Sửa |
|---|---|
| `frontend/e2e/tri-hanh.spec.ts` | Xoá P20, P21, P22 (L333–383). Viết lại P10 (từ L148): menu phẳng, không có nhóm, luôn có mục «Không gian» |
| `frontend/e2e/stories.spec.ts` | Viết lại Câu chuyện 1 (L18–191) theo bản mới ở docs/16. Câu chuyện 2: có thể đổi tên việc "Viết module Space và Course" (L259–312) cho khỏi dính chữ |
| `frontend/e2e/stories2.spec.ts` | **Câu chuyện 3** (L40–41): bỏ kiểm các mục trường học, chỉ kiểm chưa bật thì không có «Cần học». **Câu chuyện 4** (L140–195): «Học kỳ 1» dùng mẫu Học tập đổi sang mẫu «Học một kỹ năng mới»; bỏ các bước «Học hôm nay», «Môn học», «Thời khoá biểu». **Câu chuyện 5** (L223–254): dữ liệu của chủ phòng dùng việc, ghi chú, Mốc thay cho môn và điểm; kiểm Khách không sửa được ghi chú, không kéo được Kanban, không có «＋ Thêm» và «Chức năng». **Câu chuyện 7** (L404): bỏ `/study`, `/courses`, `/timetable`, `/grades` khỏi danh sách trang. Sửa luôn 4 lỗi `tsc` cũ của file này |
| Backend | Đã làm ở B1.8 |

**Kiểm tra B6:**

- `cd frontend && npx tsc --noEmit` ra 0 lỗi.
- `npm run test:e2e` và `npm run stories` pass hết.
- Backend `npm test` và `npm run test:e2e` pass hết.

---

### B7 — Tài liệu

| File | Sửa |
|---|---|
| `plan/02_Quyet_Dinh.md` | Thêm **QD-30 — Bỏ cụm trường học (Môn học, Thời khoá biểu, Điểm, Học hôm nay); gom về một Sidebar** (08/11). Ghi QD-26, QD-29 là "đã thay bằng QD-30" |
| `spec/10_Khong_Gian_Hai_Module.md` | Thêm khung ghi chú đầu file. Các phần về môn học, thời khoá biểu, điểm **hết hiệu lực từ QD-30**: phạm vi `?course=` ở §4, §7.6, phần `courses`/`grade_items`/`series_id` ở §8, §9.1, §9.2, §9.5 và các endpoint môn/điểm/TKB ở §10. Phần Không gian + công tắc, Cần học (§9.3), Mốc (§9.4) vẫn dùng |
| `spec/01_Tam_Nhin_Va_Nguyen_Tac.md` L170–181 | Ghi chú QD-26 và QD-29 đã bị thay |
| `docs/14_Huong_Dan_Su_Dung.md` | Sửa L8 (giao diện mới), L45 (thuật ngữ Môn học), L82, L119, L139. Xoá mục 7b (L128–132) |
| `docs/15_Kiem_Thu_Thu_Cong.md` | Mục 3.4 (từ L128): bỏ M-75, M-79, M-81, M-82, M-85, M-87, M-89, M-90 và các ca môn/TKB/điểm khác. Thêm ca cho Sidebar mới, Đã ghim, tạo Không gian kèm công cụ |
| `docs/16_Kich_Ban_Nguoi_Dung.md` | Viết lại Câu chuyện 1 (L20–40) thành **«Lan tự học Docker từ con số 0»**: tạo Không gian từ mẫu Học kỹ năng → ghi chú có `- [ ]` và `Hỏi :: Đáp` → bôi đen tạo việc → làm xong thì đúc kết → Ôn tập. Bỏ các bước trường học ở Câu chuyện 3 (L60), 4 (L79), 5 |
| `plan/08_Checklist_Kiem_Thu.md` | Câu chuyện 1: giữ S1.01–S1.03 (đã test), đánh dấu S1.04–S1.14 "đã bỏ theo QD-30", viết các bước S1 mới. Sửa S3.02, S4.07, S5.02–S5.04 |
| `docs/02_Requirement.md` L248 | FR-EXT-03: mẫu là Học kỹ năng, Đồ án/Dự án, Freelance |
| `docs/10_Testing.md` L290, 294, 585 | Đổi tên mẫu; cập nhật số test sau B6 |
| `README.md` L16 | Ví dụ Không gian đổi thành "Đồ án, Học Docker, Freelance…" |
| `docs/06_Database_Design.md`, `docs/07_API_Design.md` | Rà lại. Hai file này chưa ghi bảng `courses`, nên chỉ cần cập nhật số bảng và migration nếu có ghi |
| `plan/05_Nhat_Ky.md` | Thêm mục nhật ký: bỏ cụm trường học, một Sidebar |
| `plan/09_So_Tay_Ghi_Chu_Va_Thay_Doi.md` | Đánh dấu trạng thái các mã; thêm dòng "Bản thi công: xem plan/10" |
| `design/*.md` | Giữ nguyên. Đây là tài liệu lịch sử, dùng khi viết phần "quá trình đổi hướng" trong báo cáo |

---

## 5. Bảng mã (tra nhanh)

| Mã | Nội dung | Bước | File chính | Trạng thái |
|---|---|:---:|---|:---:|
| **DEL-03** | Bỏ cụm trường học ở cả UI, API, CSDL | B1, B2 | xem B1, B2 | `[x]` |
| **BUG-05**, **BUG-06** | Lỗi trang Thời khoá biểu và trang Điểm | B2 | tự hết khi xoá trang | `[x]` |
| **BUG-01** | 3 khung đầu trang Hôm nay dính nhau, lệch cột | B3 | `TodayScreen.tsx`, `Today.module.css` | `[x]` |
| **DEL-01** | Bỏ khối `.empty` trùng ở Hôm nay | B3 | `TodayScreen.tsx` | `[x]` |
| **BUG-02** | Thẻ Không gian bị kéo hết chiều ngang | B3 | `components/ui/Page.module.css` | `[x]` |
| **BUG-03** | Tạo Không gian không chọn được công cụ; nút dùng class cũ | B3 (+B1.5) | `CreateSpaceModal.tsx`, `spaces.service.ts` | `[x]` |
| **DEL-02** | Bỏ ScopeBar và Rail | B4 | `layout.tsx`, `ScopeBar.tsx`, `Rail.tsx` | `[x]` |
| **MOD-02** | Gom điều hướng về một Sidebar | B4 | `Sidebar.tsx`, `AccountMenu.tsx`, `useCommandPalette.ts` | `[x]` |
| **MOD-03** | Menu phẳng, bỏ nhóm thu/mở | B2.4, B4 | `tools.ts`, `Sidebar.tsx` | `[x]` |
| **BUG-04** | Sidebar tràn dọc, hiện thanh cuộn | B4 | `Sidebar.module.css` | `[x]` |
| **ADD-01** | Đã ghim (Vừa dùng tuỳ chọn) | B4, B5 | `lib/pinned-spaces.ts`, `Sidebar.tsx`, `spaces/page.tsx` | `[x]` |
| **ADD-02** | Quản trị và Cài đặt Không gian (⋯) trên Sidebar | B4 | `Sidebar.tsx` | `[x]` |
| **MOD-01** | Trang Không gian dạng thẻ | B5 | `spaces/page.tsx`, `Spaces.module.css` | `[x]` |
| **MOD-04** | Mẫu Không gian và câu chữ theo hướng chung | B1.6, B2.5 | `backend/src/space/templates.ts`, các trang có phụ đề | `[x]` |
| **MOD-05** *(mới)* | Thanh dưới điện thoại và thông báo ôn tập trỏ `/review`; chuyển hướng 4 trang cũ | B2.5 | `MobileNav.tsx`, `NotificationBell.tsx`, `next.config.js` | `[x]` |
| **TODO-01** | Bảo mật nâng cao cho đăng ký/đăng nhập | | `auth/` | Để sau |
| **TECH-01** | Trang mở chậm lần đầu ở `npm run dev` | | | Đã rõ |

---

## 6. Tiêu chí hoàn thành chung

1. **Backend:** `prisma validate`, `tsc`, `npm test`, `npm run test:e2e` đều đạt.
2. **Frontend:** `tsc` 0 lỗi (kể cả thư mục e2e), `npm run build` đạt, `npm run test:e2e` đạt.
3. **Tìm sót:** hai lệnh ở B1 và B2 đều ra 0 kết quả.
4. **Dữ liệu mẫu:** sau `migrate reset` và seed, `demo@example.com` có 3 Không gian. Không màn hình nào còn chữ "môn", "thời khoá biểu", "điểm" theo nghĩa trường học.
5. **Chạy tay:** kịch bản demo 10 bước (plan/08 Phần 5) chạy trơn.
6. **Tài liệu:** B7 xong. Mỗi bước B1–B7 là một commit riêng.

---

## 7. Đính chính plan 09

Những chỗ dưới đây plan 09 ghi chưa đúng với code. Không chép các chỗ này vào báo cáo.

- `SPACE_TEMPLATES` nằm ở `backend/src/space/templates.ts`, không phải `frontend/lib/tools.ts`. Hàm `settingsFromSpace` không tồn tại.
- "7 công cụ" thực tế là 8 khoá (plan 09 bỏ sót `enableProgress`). Công tắc "Đúc kết" là **nhắc** đúc kết; trang Đúc kết thì luôn có.
- Mục 2.2, điểm 7 ("luôn hiện TodayScreen"): làm vậy sẽ mất trang Tổng quan Không gian. Chỉ được bỏ nhánh `CourseOverview`.
- BUG-01: không có class `.invited`, `.assigned`, `colSide`.
- CaptureProvider: chữ "Lịch thi" nằm ở câu gợi ý L299, không phải placeholder L210–215.
- Số dòng: Sidebar có 198 dòng; ScopeBar có 62 dòng (plan 09 ghi 132); `tools/page.tsx` có 81 dòng và chia 3 nhóm.
- Seed: Không gian tên «Đại học» (không phải «Đại học — HK1»), nằm ở L427–506.
- Test e2e: không có `stories-extended.spec.ts`; tên thật là `stories2.spec.ts`.
- Mục 3B: không có quan hệ `APPLIED_AS`; việc tạo từ ghi chú dùng `SPAWNED_FROM`. Ghi chú tự lưu sau **800 ms**, không phải 600 ms.
- Còn thiếu: toàn bộ phần backend/CSDL, `MobileNav.tsx`, link `/study` trong `NotificationBell`, chuyển hướng trang cũ, test e2e, tài liệu 14 và 15. Thiếu cả cảnh báo về những file không được xoá nguyên cụm (mục 3 ở trên).

---

### Bổ sung sau khi thi công

- 12/11: commit «B2/B4 bổ sung» gỡ công tắc `enableClass` còn sót ở `NotificationSettingsCard.tsx` (API đã bỏ trường này), sửa chữ còn nhắc môn học, buổi học, lịch thi, và đưa phần đầu Sidebar ra ngoài vùng cuộn để khung thông báo không bị cắt.
- `backend/src/share/share.service.ts` cũng dùng `NOT_CLASS`; đã gỡ ở B1 (bản đồ B1 không ghi file này).
- Rail bị xoá nên đồng hồ Pomodoro chỉ còn ở trang Ôn tập.

## 8. Rủi ro và cách tránh

| Rủi ro | Cách tránh |
|---|---|
| Lệnh đổi enum lỗi vì còn dòng `CLASS`/`EXAM` hoặc còn CHECK cũ | Làm đúng thứ tự (1)–(4) ở B1.2; chạy thử trên bản sao CSDL trước |
| Xoá nhầm phần thẻ ôn vì tên có chữ "study" | Đối chiếu bảng ở mục 3 trước khi xoá |
| Sửa `.grid` trong `Page.module.css` làm lệch trang khác | Mở lại Cần học, Mốc, Chức năng sau B3 |
| Ctrl+K mở hai hộp tìm kiếm | Chỉ bắt phím ở Sidebar khi màn hình rộng (B4.1) |
| Link cũ (đánh dấu trang, thông báo đã gửi) trỏ tới trang đã xoá | Chuyển hướng trong `next.config.js` và sửa `NotificationBell` (B2.5) |
| Sót chỗ dùng `courseId` sau khi đổi `scope-context` | Chạy `npx tsc --noEmit` ngay sau B2.3, sửa đến khi hết lỗi |
