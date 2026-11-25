# 16 — Bàn giao đợt cuối trước đóng băng (24/11/2026)

> **Dành cho:** người hoặc AI làm tiếp phần còn lại thay Claude (dưới đây gọi là «người làm»). Làm xong, Claude đọc lại từng commit theo mục 9.
> **Vì sao làm, vì sao không:** plan/15 mục 4.3 → 4.11. **Tệp này nói làm thế nào.** Hai bên khác nhau thì theo tệp này.
> **Hạn:** đóng băng tính năng 30/11/2026 (plan/15 mục 1). Hết giờ thì dừng sau mục đang làm dở cho xong, ghi lại ở mục 10.
> **Nhánh:** `bo-cum-truong-hoc`. Bắt đầu từ commit có tệp này (`git log -1 --format=%h -- plan/16_Ban_Giao_Dot_Cuoi.md`).
> **Người chốt:** Hoàn (chủ đồ án). Trước khi giao, Hoàn có thể ghi «Bỏ» ở cột «Chọn» (mục 6). Mục ghi «Bỏ» thì không làm.

## 0. Đọc gì trước

Đọc theo thứ tự, mất khoảng 45 phút:

1. Hết tệp này, nhất là mục 1 (luật) và mục 3 (quy ước).
2. plan/15 mục 1, 2, rồi mục 4 của khu sắp làm.
3. plan/02: các quyết định ở luật 5 (mục 1) và quyết định nhắc trong từng mục.
4. plan/13, bảng CV (CV1 → CV24): cách viết kịch bản test tay.
5. Mã mẫu. Viết giống cách các tệp này viết:

| Muốn làm | Xem mẫu |
|---|---|
| Hàm thuần kèm unit test (backend) | `backend/src/recurrence/recurrence.ts` và `recurrence.spec.ts`; `backend/src/study/cards.ts` |
| Service kiểm chủ sở hữu, báo lỗi tiếng Việt | `backend/src/study/study.service.ts` (`ownDeck`, `addCards`) |
| Lọc trong bộ nhớ, tìm không dấu | `backend/src/library/library.service.ts` (QD-83) |
| DTO kiểm tham số | `backend/src/library/dto/library-query.dto.ts` |
| e2e backend | `backend/test/space-modules.e2e-spec.ts` (ca E-LB-01c), `backend/test/helpers.ts` |
| Migration có chuyển dữ liệu, đổi enum | `backend/prisma/migrations/20261108000000_remove_school_cluster/`, `20261123020000_gop_thu_vien_vao_ghi_chu/`, `20261124010000_bo_mo_ta/` |
| Thanh lọc, danh sách | `frontend/components/screens/LibraryScreen.tsx` |
| ⋯ «Chuyển sang Không gian», «Tạo bản sao ở» | `frontend/app/(dashboard)/notes/[id]/page.tsx` (`menuItems`) |
| Hook có Hoàn tác | `frontend/hooks/useObjects.ts` (`useSetStatusWithUndo`, `useMoveToSpaceWithUndo`, `useCopyWithUndo`, `useTrashWithUndo`) |
| Tự ghi thao tác vào ↶ ↷ | `frontend/components/screens/CalendarScreen.tsx` (hàm `move`), `frontend/components/undo/UndoProvider.tsx` |
| Hộp thoại, hộp xác nhận | `frontend/components/knowledge/NoteCards.tsx`, `frontend/components/ui/Dialog.tsx`, `ConfirmDialog.tsx` |
| Menu ⋯ | `frontend/components/ui/PopMenu.tsx` |
| Tìm không dấu ở giao diện | `frontend/lib/text.ts` (`fold`) |
| Ngày giờ | `frontend/lib/datetime.ts`, `backend/src/common/timezone.ts` |
| Test giao diện | `frontend/e2e/core.spec.ts` (P63 → P73), `frontend/e2e/helpers.ts` |

## 1. Luật bắt buộc

Sai luật thì phải làm lại.

1. **Không** `git push`, không đổi nhánh, không `rebase`, `commit --amend`, `reset --hard`, `push --force`; không xoá nhánh, tag.
2. Mỗi mục (một mã ở mục 6) **một commit**. Mục lớn được chia vài commit, miễn là mỗi commit vẫn chạy được. Hai, ba mục rất nhỏ cùng một khu được gộp một commit, ghi đủ mã ở dòng đầu. Tác giả là Hoan: `git -c user.name=Hoan -c user.email=balaminmau@gmail.com commit -F <tệp message>`. Message theo mẫu ở mục 5.
3. Chỉ `git add` **đúng từng tệp mình sửa**. **Không** dùng `git add -A` hay `git add .`. Repo đang có tệp của người khác chưa commit (`docs/bao-cao/`, `docs/README.md`, `report/README.md`): không sửa, không commit những tệp này.
4. **Không** đọc, in, sửa tệp `.env` ở bất kỳ thư mục nào. Cần biến môi trường mới thì thêm vào `.env.example` và `.env.prod.example` với giá trị giả, rồi ghi nhật ký.
5. **Không mở lại** quyết định đã chốt: QD-41 (không mời, thành viên, bình luận), QD-45 (không tải tệp lên), QD-48 (không «Đang chờ»), QD-53 (không gõ tắt, liên kết do người dùng tự đặt), QD-61 (Thư viện gộp vào Ghi chú), QD-62 (không Google Calendar), QD-63 (ghi chú là trung tâm), QD-66 (bộ thẻ), QD-76 (không còn «mô tả»), QD-78, QD-82, QD-83. Đặc tả mâu thuẫn với quyết định thì theo quyết định, rồi ghi vào mục 10.3. Không tự nghĩ ra hướng khác.
6. Không thêm thư viện npm, trừ khi mục ghi rõ. Không nâng phiên bản thư viện. Không đổi `tsconfig`, eslint, cấu hình build, Playwright.
7. Không sửa migration cũ. Mỗi thay đổi CSDL là một migration mới (mục 3.2).
8. Không sửa `docs/`, `spec/`, `report/`: các thư mục đó viết lại sau đóng băng. Chỉ sửa trong `plan/` như mục 5 nói. Riêng `tools/gen_diagrams.py` sửa khi đổi bảng (mục 3.2).
9. Không làm thêm việc ngoài danh sách. Ý mới ghi vào mục 10.5.
10. Giao diện: không đổi bố cục, màu, kiểu chữ chung (đợt làm đẹp để Hoàn xem bằng mắt trước). Chỉ thêm đúng thứ mục yêu cầu, dùng lại thành phần, lớp CSS và biến màu có sẵn.
11. Tài liệu báo cáo không nêu tên sản phẩm. Tên «Orbit» đang có trong app thì giữ nguyên.
12. Báo đúng sự thật: test nào chưa chạy thì ghi «chưa chạy», đỏ thì ghi «đỏ», kèm lý do.
13. Không chạy `prisma migrate reset`, `prisma db push`, `--force-reset`, `docker compose down -v`: những lệnh này xoá dữ liệu thật của Hoàn.

## 2. Bối cảnh ngắn

Đủ để không làm sai:

- **Đề tài:** «Hệ thống quản lý học tập và công việc cá nhân» (đồ án tốt nghiệp). App tên Orbit.
- **Mã:**
  - `backend/`: NestJS 10, Prisma 5.22, PostgreSQL 16. CSDL chạy trong Docker (`docker compose up -d` ở gốc repo), container `study_work_postgres`, cổng 5435.
  - `frontend/`: Next.js 14 (thư mục `app/`), React 18, TanStack Query 5, CSS Modules, `lucide-react`. Lịch dùng FullCalendar 7, trình soạn ghi chú dùng Tiptap 3.
- **Hai tầng** (plan/14):
  - **Ngoài:** Trang chủ, Không gian, Tất cả việc, Lịch mọi Không gian, Báo cáo tuần, Lưu trữ, Thùng rác. Ở ngoài chỉ tạo Không gian, không thêm mục.
  - **Trong một Không gian** (`?space=<mã>`): khu luôn có là Tổng quan, Công việc, Ghi chú, Thời gian, Bản đồ. Khu Học tập bật tắt được. Tính năng nhỏ bật tắt được: Mốc, Thanh tiến độ (thuộc Công việc), Tập trung (thuộc Thời gian).
- **Mục:**
  - Bảng `objects` chứa mọi mục: `TASK` việc, `NOTE` ghi chú, `EVENT` sự kiện, `DECK` bộ thẻ. Mỗi mục thuộc đúng một Không gian (bảng `space_objects`).
  - Mốc là việc có `kind = MILESTONE`, nối với các việc của nó bằng liên kết `PARENT_OF`.
  - Thẻ ôn ở bảng `flashcards`, thuộc một bộ (`deckId`), có thể ghi ghi chú nguồn (`noteId`).
- **Ghi chú là trung tâm** (QD-63): việc, sự kiện, bộ thẻ chỉ nối với ghi chú (`RELATES_TO`), không nối thẳng với nhau. Riêng khối giờ đi với việc của nó qua `metadata.blockFor`. Liên kết do người dùng tự đặt, không tự sinh (QD-53).
- **Giờ:** mọi giờ theo Việt Nam (UTC+7), ở cả hai phía.
- **Đường dẫn trong app:** luôn qua `spaceUrl(spaceId, path)` (`frontend/lib/space-url.ts`) hoặc `href(path)` của `useScope()`.
- **Bật tắt theo Không gian:**
  - giao diện: `featureOn(space.settings, 'enableReview' | 'enableFocus' | 'enableMilestones' | 'enableProgress')` (`frontend/lib/features.ts`);
  - máy chủ: khoá hợp lệ ở `SPACE_TOOL_KEYS` (`backend/src/space/spaces.service.ts`).
- **Thêm theo khu** (plan/12): nút ＋ của khu nào thêm đúng loại của khu đó. «Thêm nhanh» trên thanh trên mở hộp chọn loại.

## 3. Quy ước

### 3.1 Backend

- Mỗi miền là một module (`backend/src/<miền>/`). Controller mỏng: lấy `@CurrentUser('id') userId`, gọi service. Controller có `@ApiTags('… tiếng Việt')`.
- Mọi truy vấn lọc theo `userId`, không bao giờ trả dữ liệu của người khác. Mục đang dùng là `lifecycle: ACTIVE, deletedAt: null`.
- Lỗi:
  - mục không có, hoặc không phải của mình: `NotFoundException('Không tìm thấy …')` (404, không để lộ là mục đó có tồn tại);
  - dữ liệu sai: `BadRequestException('… tiếng Việt')` (400).
- DTO dùng `class-validator`, câu lỗi tiếng Việt (`{ message: '…' }`); tham số tuỳ chọn có `@IsOptional()`; số trong query có `@Type(() => Number)`. DTO lồng nhau khai `@ApiProperty({ type: () => [X] })` (xem `AddCardsDto` ở `backend/src/study/dto/`).
- Ghi nhiều bảng một lúc thì dùng `prisma.$transaction`.
- Luật tính toán (ngày, lặp, chấm điểm, so khớp…) để trong hàm thuần ở tệp riêng, có unit test `*.spec.ts` đặt cạnh tệp.
- Ngày giờ theo Việt Nam dùng `startOfLocalDay`, `startOfLocalWeek`, `toLocalDateKey` (`backend/src/common/timezone.ts`). Không dùng `getDay()`, `getHours()` trên máy chủ để biết thứ, giờ.
- Chú thích trong mã viết tiếng Việt, nói **vì sao** và mã quyết định (ví dụ «(QD-63)»), không kể lại mã làm gì. Chú thích đầu hàm, đầu thành phần theo kiểu đang có (`/** … */`).
- Không `console.log`. Cần ghi log thì dùng `Logger` của Nest.
- Gửi thư: `MailService.send({ to, subject, text })` (`backend/src/mail/mail.service.ts`). Chưa cấu hình SMTP thì thư chỉ ghi ra log. Lỗi gửi thư không được làm hỏng thao tác chính (bọc `try/catch`).

### 3.2 CSDL, migration

1. Sửa `backend/prisma/schema.prisma`.
2. `cd backend && npx prisma migrate dev --create-only --name <ten_khong_dau>`. Tên tiếng Việt không dấu, nối bằng gạch dưới, như các migration gần đây (`bo_mo_ta`, `vi_tri_ban_do`).
3. Mở `migration.sql` vừa sinh, đọc hết. Thêm phần chuyển dữ liệu **trước** phần đổi kiểu, bỏ cột. Mở đầu tệp bằng chú thích `-- <mã mục> (<ngày>): …` nói migration làm gì.
4. `npx prisma migrate deploy`, rồi `npx prisma generate`.
5. Migration phải chạy được trên CSDL trống (e2e dựng CSDL test từ đầu ở `backend/test/global-setup.js`) và trên CSDL đang có dữ liệu của Hoàn.
6. Prisma báo «drift» hoặc đòi reset thì **dừng**, ghi vào mục 10.4, không reset (luật 13).
7. Đổi bảng thì sửa thêm `tools/gen_diagrams.py` nếu tệp đó liệt kê bảng (nhóm bảng, nhãn tiếng Việt), và ghi nhật ký «ERD đổi: …».

### 3.3 Frontend

- **Trang:** `app/(dashboard)/…/page.tsx` mỏng: `PageHead` cộng một màn hình ở `components/…`. Trang có `useSearchParams` thì bọc `Suspense` như các trang có sẵn.
- **Dữ liệu:**
  - gọi API qua hàm ở `lib/*-api.ts` (dùng `apiRequest`);
  - đọc qua hook ở `hooks/` (TanStack Query);
  - khoá truy vấn là mảng: `['library', params]`, `OBJECTS_QUERY_KEY`, `STUDY_QUERY_KEY`, `['calendar', params]`…;
  - thêm, sửa xong thì `invalidateQueries` đúng khoá (xem `useCreateObject`).
- **CSS:** CSS Modules đặt cạnh thành phần. Chỉ dùng biến màu có sẵn trong `app/globals.css`, ví dụ `--surface`, `--surface-hover`, `--border-subtle`, `--border-strong`, `--text-primary`, `--text-secondary`, `--text-muted`, `--primary-blue`, `--danger`, `--success`, `--warning`, `--tone-learn`, `--radius-md`, `--radius-lg`, `--radius-full`. Không viết màu cứng: nền sáng và nền tối (`[data-theme='dark']`) đều phải đọc được.
- **Biểu tượng:** `lucide-react`, cỡ 13–16. Nút chỉ có biểu tượng phải có `aria-label` và `title` tiếng Việt.
- **Tên để test tìm:**
  - mọi điều khiển có tên đọc được (`aria-label`, `role`, chữ trên nút), vì Playwright tìm bằng `getByRole(…, { name })`;
  - trước khi đổi một chữ đang có, tìm chữ đó trong `frontend/e2e/`; có test dò theo thì giữ nguyên, hoặc sửa test cùng commit.
- **Phím:** không thêm phím tắt một chữ cái (plan/12 7.8). Chỉ thêm Ctrl+K ở DC-1. Không gõ tắt (`[[ ]]`, «/», `::`).
- **`localStorage`:**
  - khoá bắt đầu bằng `orbit.`, đọc ghi trong `try/catch` (trình duyệt có thể chặn);
  - dữ liệu riêng của một tài khoản thì kèm mã người dùng trong khoá và xoá khi đăng xuất.
- **TypeScript chặt:** không thêm `any` (trừ chỗ đã có), không `// @ts-ignore`.

### 3.4 Chữ trên giao diện

- Tiếng Việt thường ngày, câu ngắn. Không dùng thuật ngữ kỹ thuật như «object», «token», «sync».
- Tên mục trong câu đặt trong «»: «Đã xoá «Viết chương 2»».
- Viết dấu theo kiểu cả app đang dùng: «Xoá», «khoá», «hoà», «Huỷ», «Tuỳ».
- Nút hành động là động từ: «Thêm thẻ», «Lưu», «Xoá bộ thẻ». Nút thôi là «Thôi» hoặc «Huỷ», theo chỗ gần đó đang dùng.
- Thông báo xong việc bắt đầu bằng «Đã …», kèm «Hoàn tác» nếu làm ngược lại được.
- Không dùng «!» (trừ chỗ đang có), không thêm emoji mới ngoài ↻ ⏱ ⏰.

### 3.5 Xoá, sửa, Hoàn tác

Theo plan/12 «Xoá, hoàn tác và chia sẻ», QD-42, QD-44:

- Xoá một mục: vào Thùng rác ngay, không hỏi; thông báo có «Hoàn tác» (khoảng 8 giây) và ghi vào ↶ ↷ (`history.push`).
- Chỉ hỏi trước khi xoá vĩnh viễn, xoá Không gian, xoá tài khoản, đăng xuất mọi thiết bị.
- Sửa, dời, đổi trạng thái, chuyển, sao: có Hoàn tác, dùng hook có sẵn (mục 0).

### 3.6 Test

- **Backend unit:** `cd backend && npx jest <tệp>`; cả bộ là `npm test` (hiện 164 ca).
- **Backend e2e** (cần `docker compose up -d`): cả bộ là `npm run test:e2e`; một tệp là `npx jest --config test/jest-e2e.json --runInBand test/<tệp>`.
- **Frontend:** `cd frontend && npx tsc --noEmit -p tsconfig.json` (kiểm cả `e2e/`).
- **Playwright:**
  - chạy backend với giới hạn đăng ký nới ra (PowerShell: `$env:THROTTLE_AUTH_LIMIT=1000; npm run start:dev` trong `backend/`) và frontend (`npm run dev` trong `frontend/`);
  - một ca: `npx playwright test e2e/core.spec.ts -g "P74" --workers=1`;
  - cuối đợt chạy cả bộ: `npx playwright test --workers=1`.
- **Cuối đợt:** `cd frontend && npm run build`; `cd backend && npm run check:build`.
- **Test mới:**
  - không phụ thuộc giờ, thứ lúc chạy: đặt mốc tính từ đầu tuần, hoặc giờ cố định trong ngày;
  - không chờ thật quá 2 giây;
  - tên ca Playwright là `test('P<số> <mô tả> (<mã mục>): …')`, số tiếp theo là **P74**;
  - ca e2e backend có mã ở đầu tên, ví dụ `it('E-CAL-01 …')`;
  - unit test có mã ở đầu tên, ví dụ `it('U-OC-01 …')`.
- **Không** sửa test cho xanh bằng cách nới điều kiện. Test đỏ vì giao diện đã đổi theo một quyết định thì sửa test theo giao diện mới. Test đỏ vì lỗi thì sửa mã.

## 4. Quy trình cho mỗi mục

1. Đọc đặc tả của mục (mục 7) và các tệp nêu trong mục đó.
2. Tìm chỗ khác bị ảnh hưởng bằng `git grep -n "<tên>"`.
3. Làm backend trước (schema, migration → DTO → service → controller → unit test → e2e), rồi tới frontend.
4. `tsc` sạch ở hai phía, unit test xanh. Test của mục chạy được thì chạy.
5. Nếu mở được app: tự đi qua kịch bản test tay của mục.
6. Ghi tài liệu theo mục 5: QD (nếu mục ghi «QD mới»), nhật ký, kịch bản CV, trạng thái ở plan/15.
7. `git status`, rồi `git add <từng tệp>`, rồi commit theo mẫu.
8. Ghi một dòng vào bảng kết quả (mục 10.2).

**Bước 0, trước mục đầu tiên:** chạy cả bộ test một lượt (unit, e2e, Playwright, `npm run build`). Ghi số ca xanh, đỏ và tên ca đỏ vào mục 10.1. Đó là điểm xuất phát để Claude so sánh khi kiểm.

## 5. Mẫu commit, QD, nhật ký, kịch bản test tay

**Commit.** Viết message vào một tệp ngoài repo, rồi `git -c user.name=Hoan -c user.email=balaminmau@gmail.com commit -F <tệp>`:

```
TG-1: lịch hiện đủ các lần lặp

- GET /views/calendar?expand=1 sinh lần dự kiến (virtual, seriesId), tối đa 300 lần mỗi lượt.
- Lịch tải theo khoảng đang xem; lần dự kiến có ↻, bấm mở chuỗi, không kéo được.
- Test: U-OC-01 → 04, E-CAL-01 → 03, P<số>.

Co-Authored-By: <dòng của công cụ bạn dùng, nếu có>
```

- Dòng đầu: `<mã>: <tóm tắt tiếng Việt, chữ thường>`. Nhiều mã thì nối bằng dấu phẩy (`TQ-2, TQ-3: …`).
- Không chép dòng `Claude-Session` của phiên khác.

**QD mới.** Thêm vào cuối `plan/02_Quyet_Dinh.md`. Số tiếp theo là **QD-84**, lấy số khi làm, không giữ chỗ trước. Bảng «Tổng hợp» ở đầu tệp đã ngừng cập nhật từ QD-49, không sửa.

```
## QD-<số> — <tên quyết định> (<ngày>) ✅

- **Chọn gì:** …
- **Vì sao:** …
- **Ảnh hưởng:** tệp, API, migration, test.
- **Hướng phát triển:** … (nếu có)
```

Mục làm xong một quyết định đang 🟨 (QD-32, QD-33, QD-37) thì đổi 🟨 thành ✅ ở tiêu đề quyết định đó, thêm một dòng «Làm <ngày> (plan/16 <mã>)», và sửa câu nào đã cũ.

**Nhật ký** `plan/05_Nhat_Ky.md`. Mỗi ngày một tiêu đề, `## 25/11/2026 — Đợt bàn giao (plan/16)`. Mỗi commit một dòng:

```
- 25/11 09:40: TG-1 lịch hiện đủ các lần lặp (QD-<số>). Đã chạy: tsc, unit, e2e calendar. Chưa chạy: Playwright P<số>.
```

**Kịch bản test tay.** Thêm vào `plan/13_Phan_Hoi_Kiem_Thu_Tach_Hoc_Lam.md`, bảng CV, dòng **CV25** trở đi. Ba cột như CV24: «làm gì» | «phải thấy gì» | để trống cho Hoàn tick. Mỗi mục người dùng nhìn thấy được thì có ít nhất một dòng.

**plan/15.** Trong bảng «Đề xuất» của khu, cột «Đề xuất» của mục đổi thành `✅ (QD-<số>, <ngày>)`, hoặc `✅ sửa (<commit>)` với mục sửa lỗi.

**plan/16.** Chỉ điền mục 10. Không sửa mục 0 → 9. Thấy đặc tả sai thì ghi mục 10.3.

## 6. Danh sách việc

Làm theo thứ tự. Cột «Chọn»: Hoàn ghi «Bỏ» ở mục không muốn làm (mặc định «Làm»). Cỡ: **rất nhỏ** dưới 1 giờ, **nhỏ** vài giờ, **vừa** khoảng một ngày (tính cả test).

**Đợt A: sửa lỗi nhỏ, làm trước (khoảng một ngày)**

| # | Mã | Việc | Khu | Cỡ | Đổi CSDL | QD mới | Chọn |
|---|---|---|---|---|:-:|:-:|---|
| 1 | GC-1 | «Tạo thẻ» ở trang ghi chú chỉ hiện khi Không gian bật Học tập | Ghi chú | rất nhỏ | | | Làm |
| 2 | HC-1 | Mở được bộ thẻ trong Thùng rác; e2e `study` xanh (TD-1) | Học tập | rất nhỏ | | | Làm |
| 3 | TG-5 | Hộp «Thêm vào lịch» không đè giờ kết thúc (TD-3) | Thời gian | rất nhỏ | | | Làm |
| 4 | TD-2 | e2e `reports` không phụ thuộc thứ trong tuần | Kiểm thử | rất nhỏ | | | Làm |
| 5 | TD-4 | Playwright P26 không phụ thuộc giờ chạy | Kiểm thử | rất nhỏ | | | Làm |
| 6 | TQ-1 | Trang chủ, Lịch 3 ngày: «Cả ngày» thay giờ giả | Trang chủ | rất nhỏ | | | Làm |
| 7 | TQ-5 | Sửa chữ cũ; tìm Không gian không dấu | Chung | rất nhỏ | | | Làm |
| 8 | BD-2 | Dòng phụ trang Bản đồ; `/graph` → `/map` | Bản đồ | rất nhỏ | | | Làm |
| 9 | KT-4 | Màu tô khối mã đọc được ở nền tối | Ghi chú | rất nhỏ | | | Làm |
| 10 | TD-6 | Chạy test mới của QD-83 (E-LB-01c, P66 → P73), sửa nếu đỏ | Kiểm thử | nhỏ | | | Làm |
| 11 | TD-5 | Test đỏ còn lại: P23, P39, P46, câu chuyện 2, 4 | Kiểm thử | nhỏ | | | Làm |

**Đợt B: nên làm (khoảng ba, bốn ngày)**

| # | Mã | Việc | Khu | Cỡ | Đổi CSDL | QD mới | Chọn |
|---|---|---|---|---|:-:|:-:|---|
| 12 | KT-1 | Dọn phần còn sót trong CSDL | Kỹ thuật | vừa | có | có | Làm |
| 13 | TG-1 | Lịch hiện đủ các lần lặp | Thời gian | vừa | | có | Làm |
| 14 | TG-4 | Phiên tập trung ghi Không gian; danh sách phiên hôm nay | Thời gian | nhỏ–vừa | có | có | Làm |
| 15 | TG-2 | Đồng hồ Tập trung giữ qua tải lại trang | Thời gian | nhỏ | | có | Làm |
| 16 | TG-3 | Ô «Đang học / làm gì?» gọn | Thời gian | nhỏ | | | Làm |
| 17 | HC-2 | Tab «Kiểm tra» | Học tập | vừa | | có | Làm |
| 18 | HC-3 | Chuyển, sao bộ thẻ sang Không gian khác | Học tập | nhỏ | | | Làm |
| 19 | TQ-2 | Tổng quan, khối Mốc | Tổng quan | nhỏ | | | Làm |
| 20 | TQ-3 | Tổng quan, khối Việc tiếp theo có ô tick | Tổng quan | nhỏ | | | Làm |
| 21 | TQ-4 | Tổng quan, khối Học tập luôn hiện khi bật | Tổng quan | rất nhỏ | | | Làm |
| 22 | BD-1 | Bản đồ: chụm hai ngón để phóng | Bản đồ | nhỏ | | | Làm |
| 23 | CD-4 | Header bảo mật | Bảo mật | rất nhỏ | | QD-37 ✅ | Làm |
| 24 | CD-1 | Phiên đăng nhập: đổi mật khẩu, đăng xuất mọi thiết bị | Bảo mật | vừa | có | QD-32 ✅ | Làm |
| 25 | CD-2 | Luật mật khẩu, thanh độ mạnh | Bảo mật | nhỏ | | có | Làm |
| 26 | CD-3 | Xoá tài khoản | Bảo mật | nhỏ–vừa | | QD-33 ✅ | Làm |
| 27 | TN-1 | Tổng kết tuần qua email (hoặc ẩn công tắc nếu Hoàn ghi «Bỏ») | Thông báo | nhỏ | | có | Làm |
| 28 | TQ-6 | Kịch bản test tay Tổng quan, tầng ngoài, Cài đặt | Tài liệu | nhỏ | | | Làm |

**Đợt C: làm nếu kịp**

| # | Mã | Việc | Khu | Cỡ | Đổi CSDL | QD mới | Chọn |
|---|---|---|---|---|:-:|:-:|---|
| 29 | TG-6 | Báo hết giờ rõ hơn | Thời gian | nhỏ | | | Làm |
| 30 | HC-4 | «Sao chép các thẻ» | Học tập | rất nhỏ | | | Làm |
| 31 | BD-3 | Tổng quan, khối Bản đồ | Tổng quan | nhỏ | | | Làm |
| 32 | CD-5 | Quản trị viên xoá tài khoản người dùng | Bảo mật | nhỏ | | | Làm |
| 33 | DC-1 | Tìm trong Không gian (Ctrl+K) | Dùng chung | vừa | | có (thay QD-34) | Làm |
| 34 | KT-2 | GitHub Actions chạy test | Kỹ thuật | nhỏ | | | Làm |
| 35 | KT-3 | Đo hiệu năng | Kỹ thuật | nhỏ | | | Làm |
| 36 | DC-2 | Nhận «Chia sẻ» từ điện thoại | Dùng chung | nhỏ | | có | Bỏ |

**Sau mục cuối:** chạy cả bộ test như bước 0, `npm run build` (frontend), `npm run check:build` (backend), rồi điền mục 10.

## 7. Đặc tả từng mục

Mỗi mục có: **Vì sao** (vấn đề ở plan/15), **Làm** (tệp, hàm, cách làm), **Test**, **Xong khi** (Claude kiểm theo dòng này).

### Đợt A

#### GC-1 — «Tạo thẻ» chỉ hiện khi Không gian bật Học tập (rất nhỏ)

- **Vì sao:** plan/15 4.5 V4. Không gian tắt Học tập mà nút «Tạo thẻ» vẫn hiện, tạo ra bộ thẻ không thấy ở đâu.
- **Làm:** `frontend/app/(dashboard)/notes/[id]/page.tsx`:
  - lấy Không gian của ghi chú từ `spaces` (`useSpaces`, đã có trong tệp) theo `currentSpaceId`;
  - `const reviewOn = featureOn(sp?.settings, 'enableReview')` (`@/lib/features`);
  - nút «Tạo thẻ» và `NoteCards` chỉ hiện khi `reviewOn`.
- **Test:** thêm vào P68: Không gian không bật Học tập thì `getByRole('button', { name: 'Tạo thẻ', exact: true })` có 0 cái.
- **Xong khi:** tắt Học tập ở Cài đặt Không gian → Tính năng thì nút mất; bật lại thì nút hiện.

#### HC-1 — Mở được bộ thẻ trong Thùng rác (rất nhỏ; sửa TD-1)

- **Vì sao:** `ownDeck` (`backend/src/study/study.service.ts`) tìm bộ với `deletedAt: null`, mà đưa vào Thùng rác có ghi `deletedAt` (`objects.service.ts`, chỗ đổi `lifecycle`). Hậu quả:
  - trang bộ báo «Không tìm thấy» thay cho dòng «Bộ thẻ này đang ở Thùng rác…» (`DeckScreen` đã có sẵn dòng này);
  - thêm thẻ vào bộ đó ra 404 thay vì 400, nên ca e2e `study` «bộ thẻ trong Thùng rác…» đỏ.
- **Làm:**
  - `ownDeck`: bỏ điều kiện `deletedAt: null`. Không lộ mục đã xoá, vì xoá vĩnh viễn là xoá hẳn dòng.
  - Giữ nhánh `lifecycle !== ACTIVE` → 400 «Bộ thẻ đang ở Thùng rác» trong `addCards`.
  - Rà các hàm khác gọi `ownDeck` (hiện có `getDeck`, `addCards`). `getDeck` trả cả bộ trong Thùng rác; giao diện đã có `inTrash`.
- **Test:**
  - e2e `backend/test/study.e2e-spec.ts`, ca «bộ thẻ trong Thùng rác…»: thêm `GET /study/decks/:id` của bộ đó ra 200 và `lifecycle` là `TRASH`;
  - Playwright P mới: đưa bộ vào Thùng rác qua API (`PATCH /objects/:id/lifecycle` với `{ action: 'TRASH' }`), mở `/review/decks/<id>?space=<mã>` thấy «Bộ thẻ này đang ở Thùng rác», không có nút «Dán nhiều thẻ».
- **Xong khi:** e2e `study` xanh hết; mở bộ trong Thùng rác thấy dòng báo, chỉ xem.

#### TG-5 — Hộp «Thêm vào lịch» không đè giờ kết thúc (rất nhỏ; sửa TD-3)

- **Vì sao:** `EventAdd` (`frontend/components/capture/AddForms.tsx`) có `tidyFrom` chạy khi rời ô «Từ». Hàm này có thể `setTo(...)` đúng lúc người dùng (hoặc Playwright) đang gõ ô «Đến», nên chữ chồng lên nhau («15:0015:0»). P12c và câu chuyện 3 (`frontend/e2e/stories2.spec.ts`) đỏ vì thế.
- **Làm:**
  - thêm state `toTouched`, thành `true` khi người dùng gõ ô «Đến». Giá trị đầu là `true` nếu hộp mở với `endTime` (người dùng vừa kéo chọn một khoảng trên lịch), `false` nếu không;
  - dời giờ kết thúc ngay trong `onChange` của ô «Từ»: giá trị mới đọc ra giờ hợp lệ (`parseTime`) và `!toTouched` thì `setTo(plusHour(f))`;
  - `tidyFrom` (khi rời ô) chỉ chuẩn hoá chữ ô «Từ» (`setFrom(f)`), không đụng ô «Đến»;
  - người dùng đã tự sửa ô «Đến» mà giờ kết thúc không sau giờ bắt đầu: để luật có sẵn báo khi bấm Thêm («Giờ kết thúc phải sau giờ bắt đầu.»).
- **Test:**
  - P12c và câu chuyện 3 xanh mà không phải sửa;
  - thêm vào P12c: gõ «Từ» là 9:00 thì «Đến» thành 10:00; tự gõ «Đến» là 11:30, rồi sửa «Từ» thành 10:00 thì «Đến» vẫn là 11:30.
- **Xong khi:** như phần Test.

#### TD-2 — e2e `reports` không phụ thuộc thứ trong tuần (rất nhỏ)

- **Vì sao:** `backend/test/reports.e2e-spec.ts` đặt «tuần trước» theo ngày chạy:
  - ca «tỉ lệ đúng hạn và so với tuần trước»: `completedAt = bây giờ − 8 ngày`, nên đỏ khi chạy thứ Hai;
  - ca «sửa tiêu đề việc đã xong…»: `bây giờ − 9 ngày`, nên đỏ khi chạy thứ Hai, thứ Ba (rơi vào hai tuần trước).
- **Làm:**
  - `import { startOfLocalWeek } from '../src/common/timezone'`;
  - `const lastWeek = new Date(startOfLocalWeek(new Date()).getTime() - 3 * D)` (giữa tuần trước), dùng cho cả hai ca;
  - rà mọi `Date.now() ± k * D` khác trong tệp, sửa cùng cách nếu còn phụ thuộc thứ.
- **Xong khi:** e2e `reports` xanh, và lập luận được là xanh vào mọi thứ trong tuần (ghi một câu ở nhật ký).

#### TD-4 — Playwright P26 không phụ thuộc giờ chạy (rất nhỏ)

- **Vì sao:** P26 (`frontend/e2e/core.spec.ts`) đặt sự kiện lúc «bây giờ + 1 giờ». Chạy tối Chủ nhật thì sự kiện sang tuần sau, lịch tuần không thấy.
- **Làm:**
  - đổi thành 10:00 hôm nay (`const d = new Date(); d.setHours(10, 0, 0, 0)`);
  - tìm `Date.now() +` trong `frontend/e2e/`: ca nào đặt sự kiện để xem trên lịch tuần mà có thể sang tuần khác thì sửa cùng cách.
- **Xong khi:** P26 xanh; không còn ca nào đặt giờ kiểu đó cho lịch tuần.

#### TQ-1 — Lịch 3 ngày ở Trang chủ ghi «Cả ngày» (rất nhỏ)

- **Vì sao:** khối «Lịch ba ngày» (`frontend/components/today/TodayScreen.tsx`) in `hhmm(at)` cho mọi mục, nên việc chỉ có ngày hiện «23:59», sự kiện cả ngày hiện «00:00».
- **Làm:**
  - thêm vào `frontend/lib/datetime.ts` hàm `timeOfItem(o: { type; dueDate?; startAt?; endAt? }): string | null`:
    - việc có hạn 23:59, hoặc 00:00 (dữ liệu cũ), trả `null`;
    - sự kiện bắt đầu 00:00 và kết thúc 23:59 hoặc không có giờ kết thúc, trả `null`;
    - còn lại trả «HH:MM»;
  - cùng luật với `isDateOnly` và `allDay` ở `TimeCalendar.tsx`; cho `TimeCalendar` dùng chung hàm này thì tốt, không bắt buộc;
  - `TodayScreen`: `null` thì ghi «Cả ngày»; mục «Cả ngày» xếp lên đầu ngày.
- **Test:** Playwright P mới: việc hạn hôm nay chỉ có ngày, cộng một sự kiện 14:00 hôm nay. Khối «Lịch ba ngày» có «Cả ngày» và «14:00», không có «23:59».
- **Xong khi:** như phần Test.

#### TQ-5 — Sửa chữ cũ; tìm Không gian không dấu (rất nhỏ)

- **Làm, chữ đổi đúng như sau:**
  - `frontend/components/layout/Sidebar.tsx` và `SpaceTopBar.tsx`, thuộc tính `title` của nút Thêm nhanh: «Thêm nhanh một việc, ghi chú, sự kiện hoặc liên kết vào Không gian này»;
  - `frontend/components/notifications/DataExportCard.tsx`: «Tải toàn bộ dữ liệu của bạn (Không gian, công việc, ghi chú kể cả liên kết và video, sự kiện, bộ thẻ và thẻ ôn, lịch sử học, phiên tập trung, thông báo, kể cả mục trong Thùng rác) dưới dạng tệp JSON…» (phần sau giữ nguyên);
  - `frontend/components/spaces/SpaceSharePanel.tsx`: «Người xem thấy tên, mục tiêu và các mục đang hoạt động của Không gian này (việc, sự kiện, ghi chú, tên các bộ thẻ). Không bao giờ chia sẻ: nội dung thẻ ôn, thông tin tài khoản và các Không gian khác của bạn. …» (câu cuối giữ nguyên). Kiểm trang chia sẻ (`frontend/app/shared/[token]/page.tsx`) có hiện tên bộ thẻ không; không hiện thì bỏ «tên các bộ thẻ».
- **Làm, tìm không dấu:** `frontend/app/(dashboard)/spaces/page.tsx`: so tên và mục tiêu bằng `fold` (`@/lib/text`) thay cho `toLowerCase`.
- **Trước khi đổi chữ:** `git grep` từng câu cũ trong `frontend/e2e/`. Có test dò theo thì sửa test cùng commit.
- **Xong khi:** `git grep -n "hoặc tài liệu\|bài học đúc kết" frontend/components` không còn kết quả; tìm «do an» ra Không gian «Đồ án».

#### BD-2 — Dòng phụ trang Bản đồ; đường dẫn cũ (rất nhỏ)

- `frontend/app/(dashboard)/map/page.tsx`, `sub`: «Ghi chú, việc, sự kiện và bộ thẻ của Không gian. Mỗi đường là một liên kết bạn tự đặt.»
- `frontend/next.config.js`: `{ source: '/graph', destination: '/map', permanent: false }`, thay dòng `/notes?view=map`. Tham số `?space=` được Next tự giữ.
- **Xong khi:** mở `/graph?space=<mã>` thì tới `/map?space=<mã>`.

#### KT-4 — Màu tô khối mã đọc được ở nền tối (rất nhỏ)

- **Vì sao:** `.tokString`, `.tokNumber`, `.tokKeyword` ở `frontend/components/knowledge/NoteEditor.module.css` và `Markdown.module.css` (QD-83, G-5) dùng màu cứng (`#0a7d4f`, `#b45309`, `#7c3aed`), đọc khó ở nền tối.
- **Làm:**
  - thêm `--code-string`, `--code-number`, `--code-keyword` vào `frontend/app/globals.css`, cả ở `:root` (nền sáng) lẫn `[data-theme='dark']` (nền tối);
  - độ tương phản từ 4.5:1 trở lên so với nền khối mã (`--surface-hover`);
  - hai tệp CSS dùng các biến đó.
- **Xong khi:** không còn mã màu cứng trong hai lớp đó; xem khối mã ở cả hai nền.

#### TD-6 — Chạy test mới của QD-83 (nhỏ)

- e2e `backend/test/space-modules.e2e-spec.ts` ca E-LB-01c, và Playwright P66 → P73. Claude viết các ca này khi không chạy được Playwright, nên chưa chạy lần nào.
- Ca đỏ thì đọc trace (`npx playwright show-trace test-results/<ca>/trace.zip`), tìm nguyên nhân, sửa mã hoặc sửa test theo mục 3.6.
- Mục 10.2 ghi mỗi ca: xanh ngay, hay đỏ vì gì, đã sửa ra sao.

#### TD-5 — Test đỏ còn lại (nhỏ)

- Lần chạy ngày 24/11, các ca sau đỏ mà chưa ai xem nguyên nhân: Playwright P23, P39, P46, câu chuyện 2 (chữ trong thông báo khác), câu chuyện 4 (ảnh đại diện đổi chỗ).
- Với từng ca: chạy riêng (`-g "P23"`), mở trace, tìm nguyên nhân. Giao diện đã đổi theo một QD thì sửa test theo giao diện mới. Lỗi mã thì sửa mã, trong phạm vi nhỏ; sửa lớn thì ghi mục 10.4, không tự làm.
- Mục 10.2 ghi nguyên nhân từng ca.

### Đợt B

#### KT-1 — Dọn phần còn sót trong CSDL (vừa; QD mới)

- **Vì sao:** plan/15 mục 2 (bước 4) và 4.11. Phải xong trước khi vẽ ERD cho báo cáo. Nhiều giá trị, bảng, cột còn từ vòng Tri–Hành, Thư viện, «Đang chờ».
- **Bỏ trong `schema.prisma`:**
  - `enum ObjectType`: `REFERENCE`;
  - `enum ObjectKind`: `LEARNING` (chỉ còn `MILESTONE`);
  - `enum RelationType`: `DEPENDS_ON`, `REFERENCES`, `SPAWNED_FROM`, `LEARNED_FROM`, `LEARN_FOR` (chỉ còn `RELATES_TO`, `PARENT_OF`);
  - `enum ReflectPref`, `ReflectionKind`, `ReflectionSource`; `model Reflection`; `User.reflections`; `Object.reflectPref`, `Object.reflections`, `Object.lessonEntries`;
  - `NotificationSettings.enableUnblocked`, `enableReflect`.
- **Migration `<thời gian>_don_csdl`.** Tạo bằng `--create-only`, rồi **viết lại tay** theo thứ tự dưới đây. SQL Prisma tự sinh cho phần đổi kiểu liệt kê sẽ lỗi vì các ràng buộc CHECK còn nhắc kiểu cũ. Mẫu đã làm một lần: `20261108000000_remove_school_cluster`.
  1. **Chuyển dữ liệu:**
     ```sql
     UPDATE "objects" SET "type" = 'NOTE' WHERE "type" = 'REFERENCE';
     UPDATE "objects" SET "kind" = NULL WHERE "kind" = 'LEARNING';
     DELETE FROM "object_relations" WHERE "relation_type" IN ('DEPENDS_ON', 'LEARN_FOR');
     -- Liên kết cũ còn lại thành liên kết thường. Bỏ bản trùng trước vì (từ, tới, loại) là duy nhất.
     DELETE FROM "object_relations" r
      WHERE r."relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM')
        AND EXISTS (SELECT 1 FROM "object_relations" x
                     WHERE x."from_object_id" = r."from_object_id" AND x."to_object_id" = r."to_object_id"
                       AND x."relation_type" = 'RELATES_TO');
     DELETE FROM "object_relations" r USING "object_relations" k
      WHERE r."relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM')
        AND k."relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM')
        AND r."from_object_id" = k."from_object_id" AND r."to_object_id" = k."to_object_id"
        AND r."id" > k."id";
     UPDATE "object_relations" SET "relation_type" = 'RELATES_TO'
      WHERE "relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM');
     DELETE FROM "notifications" WHERE "type" = 'UNBLOCKED';
     UPDATE "spaces" SET "settings" = "settings" - 'enableKanban' - 'enableCalendar' - 'enableNotes';
     ```
  2. **Bỏ bảng, cột cũ:** `DROP TABLE "reflections";` · `ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_reflect_pref_type", DROP COLUMN "reflect_pref";` · `ALTER TABLE "notification_settings" DROP COLUMN "enable_unblocked", DROP COLUMN "enable_reflect";` · `DROP TYPE "ReflectPref"; DROP TYPE "ReflectionKind"; DROP TYPE "ReflectionSource";`. Bỏ hẳn `objects_reference_has_url` (ràng buộc này nhắc `'REFERENCE'`).
  3. **Bỏ tạm** mọi CHECK của `objects` có nhắc cột `type` hoặc `kind`. Lấy danh sách thật trên CSDL dev bằng `SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'objects'::regclass AND contype = 'c';`. Danh sách Claude đọc được từ các migration (có thể thiếu): `objects_event_has_start`, `objects_status_only_task`, `objects_priority_task_event`, `objects_estimate_only_task`, `objects_recurrence_task_event`, `objects_kind_type`, `objects_body_only_note`, `objects_steps_only_task`. Bỏ cả chỉ mục `objects_user_id_type_idx` và `objects_user_id_kind_idx`. Kiểm tên thật bằng `\d objects`.
  4. **Đổi kiểu** từng enum theo mẫu `CREATE TYPE "X_new" …` → `ALTER COLUMN … TYPE "X_new" USING (col::text::"X_new")` → đổi tên → `DROP TYPE "X_old"`. Áp cho `ObjectType` (`objects.type`), `ObjectKind` (`objects.kind`) và `RelationType` (`object_relations.relation_type`). Cột này có `DEFAULT 'RELATES_TO'`: `DROP DEFAULT` trước khi đổi kiểu, `SET DEFAULT 'RELATES_TO'` sau.
  5. **Thêm lại** đúng các CHECK và chỉ mục đã bỏ ở bước 3, định nghĩa y như cũ (lấy từ kết quả truy vấn ở bước 3).
  6. **Kiểm:**
     - ghi vào nhật ký số liên kết theo loại, trước và sau (`SELECT relation_type, count(*) FROM object_relations GROUP BY 1`);
     - sau khi áp, `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script` phải ra rỗng, nghĩa là CSDL khớp schema;
     - e2e dựng CSDL test từ đầu phải chạy được.
- **Backend:** rà bằng `git grep` (lệnh ở «Xong khi»). Chỗ đã biết:
  - `src/object/objects.service.ts`: bỏ hai chỗ nhận `REFERENCE` (gần dòng 43–44 và 315); sửa chú thích «LEARNING là cũ» (gần dòng 24);
  - `src/object/dto/create-object.dto.ts`, `update-object.dto.ts`: câu lỗi thành «Loại đối tượng phải là TASK, NOTE, EVENT hoặc DECK»; sửa chú thích `kind`;
  - `src/relation/dto/create-relation.dto.ts`: `@IsIn(['RELATES_TO', 'PARENT_OF'])`, câu lỗi đổi theo;
  - `src/notifications/notifications.service.ts`: bỏ `UNBLOCKED` và `enableUnblocked` ở `DEFAULT_SETTINGS`; `dto/notifications.dto.ts`: bỏ `enableUnblocked`;
  - `src/account/account.service.ts`: bỏ `reflections` khỏi tệp xuất; `EXPORT_FORMAT_VERSION` 6 → 7;
  - `src/space/spaces.service.ts`: `SPACE_TOOL_KEYS` bỏ `enableKanban`, `enableCalendar`, `enableNotes`;
  - `prisma/seed.ts`: `RelationType.REFERENCES` → `RELATES_TO`; bỏ `enableKanban`, `enableCalendar`;
  - test:
    - `test/account-export.e2e-spec.ts`: `counts` không còn `reflections`; số phiên bản 7;
    - `test/admin.e2e-spec.ts`: dòng `objectsByType.REFERENCE`;
    - `test/api.e2e-spec.ts`: ca tạo «REFERENCE» thành kiểm 400;
    - `test/notifications.e2e-spec.ts`: UNBLOCKED;
    - `test/space-modules.e2e-spec.ts`: E-LK-04 `enableKanban`, `kind: 'LEARNING'`, lọc `kind=LEARNING`, E-LB-01b tạo kiểu cũ;
    - `test/space.e2e-spec.ts`: `sanitizeSettings` với `enableKanban` → khoá còn dùng như `enableMilestones`;
    - `src/space/spaces.service.spec.ts`, `src/object/objects.service.spec.ts` (ca REFERENCE).
- **Frontend:**
  - `lib/objects-api.ts`: `ObjectType` bỏ `'REFERENCE'`; `ObjectKind = 'MILESTONE'`;
  - `lib/relations-api.ts`: `RelationType = 'RELATES_TO' | 'PARENT_OF'`, bỏ nhãn cũ; `lib/extras-api.ts`, `lib/notifications-api.ts`: bỏ `REFERENCE`, `UNBLOCKED`, `enableUnblocked`;
  - `components/capture/CaptureProvider.tsx`: mã hộp thêm «Liên kết» đổi `'REFERENCE'` → `'LINK'`: `CaptureType = 'TASK' | 'NOTE' | 'EVENT' | 'LINK'`, danh sách `TYPES`, bảng khu chứa, `form === 'LINK'`; `app/(dashboard)/notes/page.tsx`: `capture.open({ type: 'LINK', spaceId })`;
  - `components/objects/ObjectDetailDrawer.tsx`: bỏ các nhánh `object.type === 'REFERENCE'`, nhãn «Tài liệu», loại liên kết cũ trong hàm gọi tên liên kết; tạo liên kết luôn là `RELATES_TO`;
  - bảng tên và biểu tượng theo loại: `GraphView.tsx`, `TodayScreen.tsx`, `trash/page.tsx`, `admin/page.tsx`, `shared/[token]/page.tsx`: bỏ `REFERENCE`;
  - `MilestoneField.tsx`: `KIND_LABEL` bỏ `LEARNING`; `NotificationItem.tsx`: bỏ `UNBLOCKED`;
  - `LINK_TYPES` ở `NoteLinks.tsx`, `TaskNotes.tsx`, `GraphScreen.tsx`: chỉ còn `RELATES_TO`;
  - `frontend/e2e/core.spec.ts`: bỏ `enableKanban` trong `settings` của ca «Xoá nhanh».
- **Sơ đồ:** `tools/gen_diagrams.py`: bỏ `reflections` khỏi nhóm bảng (gần dòng 43), nhãn (gần dòng 52), ô «Bài học đúc kết» (gần dòng 291). Ghi nhật ký «ERD: 17 bảng».
- **Test:** unit và e2e cả bộ; Playwright các ca chạm liên kết, ghi chú có nguồn, thông báo, xuất dữ liệu (P3, P12d, P39, P46, P47, P50, P63, P66, câu chuyện 1, 6).
- **Xong khi:** lệnh dưới chỉ còn ra chú thích lịch sử và các test kiểm rằng giá trị cũ bị từ chối (E-LK-02, E-PL-12…). Mỗi chỗ còn lại giải thích ở mục 10.2:
  ```
  git grep -nE "\bREFERENCE\b|\bREFERENCES\b|\bLEARNING\b|Reflection|reflectPref|reflect_pref|UNBLOCKED|enableUnblocked|enableReflect|enableKanban|enableCalendar|enableNotes|DEPENDS_ON|SPAWNED_FROM|LEARNED_FROM|LEARN_FOR" -- backend/src backend/test backend/prisma/schema.prisma backend/prisma/seed.ts frontend/app frontend/components frontend/lib frontend/hooks frontend/e2e tools
  ```

#### TG-1 — Lịch hiện đủ các lần lặp (vừa; QD mới)

- **Vì sao:** plan/15 4.3 V1, V2.
- **Giữ nguyên:**
  - cách sinh lần thật (mỗi lần là một mục; lần sau tạo khi lần trước bắt đầu, ở `recurrence.service.ts`);
  - việc lặp chỉ hiện lần kế tiếp;
  - Bản đồ, nhắc lịch, Báo cáo tuần không đổi;
  - không lưu lần dự kiến vào CSDL.
- **Máy chủ:**
  1. `backend/src/recurrence/recurrence.ts`, hàm thuần mới `occurrencesBetween(base: Date, rule: RecurrenceRule, from: Date, to: Date, opts?: { durationMs?: number; max?: number }): Date[]`:
     - trả các lần **sau** `base` (không gồm `base`) có `t < to` và `t + durationMs > from` (tức là chạm khoảng đang xem);
     - dừng khi vượt `rule.until`, vượt `to`, đủ `max` (mặc định 100), hoặc sau 400 bước;
     - tính bằng `addOnce` cộng từ `base` như `nextOccurrence`, để ngày 31 vẫn giữ đúng.
  2. Unit test trong `recurrence.spec.ts`:
     - U-OC-01: chuỗi hằng tuần có ngày kết thúc: đúng số lần, không lần nào sau `until`;
     - U-OC-02: chuỗi hằng tháng bắt đầu 31/1: 28 hoặc 29/2, 31/3, 30/4;
     - U-OC-03: lần bắt đầu trước `from` mà kéo dài qua `from` vẫn được tính;
     - U-OC-04: `max`.
  3. `backend/src/view/dto/calendar-query.dto.ts`: thêm `expand?: string` với `@IsOptional() @IsIn(['1', 'true'], { message: 'Tham số expand không hợp lệ' })`.
  4. `views.service.ts`, `getCalendar(userId, from, to, spaceId, expand)`; controller truyền `query.expand`. Khi có `expand`, `from` và `to`:
     - lấy thêm «đầu chuỗi»: `type EVENT`, `lifecycle ACTIVE`, `deletedAt null`, `recurrenceSpawned false`, `recurrence` khác `Prisma.DbNull`, `startAt < to`, kèm lọc Không gian, `include` như truy vấn chính;
     - với mỗi đầu chuỗi có luật hợp lệ (`isValidRule`) và không phải khối giờ (`metadata.blockFor`): sinh lần dự kiến bằng `occurrencesBetween(head.startAt, rule, from, to, { durationMs: end − start, max: 100 })`;
     - mỗi lần dự kiến là bản sao của đầu chuỗi với `id: '<mã đầu chuỗi>:<giờ bắt đầu ISO>'`, `startAt`, `endAt` (giữ thời lượng), `virtual: true`, `seriesId: <mã đầu chuỗi>`;
     - tổng tối đa 300 lần dự kiến mỗi lượt;
     - gộp với kết quả chính, xếp theo giờ (sự kiện theo `startAt`, việc theo `dueDate`).
  5. e2e, tệp mới `backend/test/calendar.e2e-spec.ts`:
     - E-CAL-01: sự kiện hằng tuần có ngày kết thúc. Có `expand=1` thì ra đủ số lần; mỗi lần dự kiến có `virtual: true` và `seriesId` bằng mã lần thật. Không có `expand` thì chỉ ra lần thật;
     - E-CAL-02: lọc theo `spaceId`; người khác không thấy; chuỗi đã vào Thùng rác không sinh lần dự kiến;
     - E-CAL-03: chuỗi hằng ngày, khoảng 6 tuần, không vượt 300; `expand=x` ra 400.
- **Giao diện:**
  1. `lib/objects-api.ts`, `AppObject`: thêm `virtual?: boolean; seriesId?: string`.
  2. `lib/views-api.ts`, `getCalendarView`: nhận `expand?: boolean` và gửi `expand=1`. `hooks/useViews.ts`, `useCalendar`: thêm `placeholderData: keepPreviousData` (như `hooks/useAdmin.ts`) để đổi tuần không nháy trắng; nhận thêm `enabled`.
  3. `components/calendar/TimeCalendar.tsx`:
     - prop mới `onRangeChange?: (r: { from: string; to: string }) => void`, gọi từ callback `datesSet` của FullCalendar (types của `@fullcalendar/react` 7.1.5 có `datesSet: (info: DatesSetInfo) => void`; kiểm tên trường ngày đầu, ngày cuối trong types);
     - `toInput`: lần dự kiến `editable: false`, thêm lớp `styles.evVirtual` (mờ hơn một chút);
     - `renderEvent`: sự kiện có `recurrence` hoặc `virtual` có «↻» trước tên (`aria-hidden`, `title="Lặp lại"`);
     - `onEventClick`: mở `obj.seriesId ?? obj.id`.
  4. `components/screens/CalendarScreen.tsx`: bỏ khoảng cố định −180 → +365 ngày. Giữ `range` trong state, cập nhật từ `onRangeChange`. `useCalendar({ ...range, spaceId, expand: true })` chỉ chạy khi đã có `range`. Kéo, đổi thời lượng giữ như cũ.
  5. `TodayScreen.tsx` (Lịch ba ngày) và `SpaceOverview.tsx` (Lịch sắp tới): truyền `expand: true`; bấm thì mở `o.seriesId ?? o.id`.
- **Playwright** P mới:
  - tạo sự kiện qua API: hôm nay 10:00–11:00, `recurrence: { freq: 'WEEKLY', interval: 1 }`;
  - đặt cách xem Tuần bằng `addInitScript` (`localStorage['orbit.calendar.view'] = 'timeGridWeek'`), mở `/calendar?space=<mã>`;
  - bấm «Sau»: thấy sự kiện ở tuần sau, có «↻»;
  - bấm vào: khung chi tiết của sự kiện mở, đúng tên.
- **Test tay (CV):** lớp học hằng tuần tới 20/12: xem 4 tuần tới, Tháng, Lịch biểu; bấm lần dự kiến; đổi giờ ở khung chi tiết thì các tuần sau đổi theo; Trang chủ «Lịch» ngày mai có lớp (nếu ngày mai có).
- **Xong khi:** như phần Test; lần dự kiến không kéo được.

#### TG-4 — Phiên tập trung ghi Không gian; danh sách phiên (nhỏ–vừa; QD mới)

- **Vì sao:** plan/15 4.3 V4, V5.
- **CSDL:**
  - `StudySession` thêm `spaceId String? @map("space_id") @db.Uuid` và quan hệ `space Space? @relation(fields: [spaceId], references: [id], onDelete: SetNull)`; thêm `studySessions StudySession[]` ở `Space`; chỉ mục `@@index([userId, spaceId, createdAt])`;
  - migration `<…>_phien_tap_trung_khong_gian` có bước điền cho phiên cũ: `UPDATE "study_sessions" s SET "space_id" = so."space_id" FROM "space_objects" so WHERE so."object_id" = s."object_id" AND s."space_id" IS NULL;`.
- **Máy chủ:**
  - `CreateSessionDto` (`backend/src/study/dto/`): thêm `spaceId?` (`@IsOptional() @IsUUID('4', …)`); controller truyền vào;
  - `createSession(userId, minutes, objectId?, spaceId?)`:
    - có `spaceId`: kiểm Không gian của người đó, chưa xoá (`space.findFirst({ where: { id, userId, deletedAt: null } })`); không thấy thì 404;
    - không có `spaceId` mà có `objectId`: lấy Không gian của mục;
  - `getStats` (study) và `reports.service.ts` (mọi chỗ lọc phiên theo Không gian): lọc theo `spaceId`, kèm `OR` theo Không gian của mục cho phiên cũ chưa có `space_id`;
  - API mới `GET /study/sessions?spaceId=&from=&to=`:
    - mặc định là hôm nay theo giờ Việt Nam; tối đa 100 phiên, mới trước;
    - trả `[{ id, minutes, createdAt, object: { id, type, title } | null }]`;
    - DTO kiểm `from`, `to` (`IsDateString`), `spaceId` (`IsUUID`).
- **Giao diện:**
  - `lib/study-api.ts`: `createStudySession(minutes, objectId?, spaceId?)`, `getSessions(scope)`; `hooks/useStudy.ts`: `useSessions(scope)`, và `useCreateSession` làm mới `STUDY_QUERY_KEY`;
  - `components/study/FocusProvider.tsx`, `saveSession`: gửi thêm `spaceId: startedInSpace`;
  - `components/study/FocusTab.tsx`:
    - thẻ «Hôm nay»: tổng phút, số phiên;
    - danh sách «Phiên hôm nay»: giờ bắt đầu (`createdAt` trừ số phút), số phút, tên mục hoặc «Không gắn mục». Bấm tên việc thì mở khung chi tiết (`useItemOpener().openItem`); bấm tên ghi chú thì mở trang ghi chú;
    - chưa có phiên: «Chưa có phiên nào hôm nay.»
- **Test:**
  - e2e (`backend/test/study.e2e-spec.ts`):
    - E-FS-01: phiên có `spaceId`, không gắn mục, vẫn được tính ở `GET /study/stats?spaceId=`;
    - E-FS-02: `spaceId` của người khác ra 404;
    - E-FS-03: `GET /study/sessions` chỉ ra phiên hôm nay của mình, đúng Không gian;
  - Playwright P mới: tạo 2 phiên qua API (`POST /study/sessions` có `spaceId`, một phiên có `objectId` là một việc), mở tab Tập trung, thấy «50 phút», «2 phiên» và tên việc.
- **Xong khi:** như phần Test; Báo cáo tuần lọc theo Không gian có phút của phiên không gắn mục.

#### TG-2 — Đồng hồ Tập trung giữ qua tải lại trang (nhỏ; QD mới)

- **Vì sao:** plan/15 4.3 V3.
- **Làm,** trong `components/study/FocusProvider.tsx`:
  - **Lưu:** khoá `orbit.focus.<mã người dùng>` chứa `{ v: 1, focusMinutes, mode, running, endAt, secondsLeft, objectId, startedInSpace, savedEndAt? }`. `endAt` (mili giây) có khi đang chạy, `secondsLeft` có khi tạm dừng. Ghi lại mỗi khi một trong các giá trị này đổi, không ghi mỗi giây. Mã người dùng lấy từ `useAuth().user?.id`; chưa đăng nhập thì không lưu.
  - **Đọc lại** khi gắn vào trang hoặc khi đổi người dùng:
    - đang chạy và `endAt` còn ở tương lai: chạy tiếp, đúng giờ;
    - đã qua `endAt` khi đang tập trung: ghi phiên `focusMinutes` phút **đúng một lần**. Trước khi gọi API thì đặt `savedEndAt = endAt` vào bộ nhớ; đã có `savedEndAt === endAt` thì không ghi nữa. Báo «Đã ghi N phút tập trung», rồi chuyển sang nghỉ với thời gian còn lại `max(0, endAt + 5 phút − bây giờ)`; nghỉ cũng đã hết thì về trạng thái đầu;
    - đã qua `endAt` khi đang nghỉ: về trạng thái đầu.
  - **Đăng xuất:** `logout` ở `lib/auth-context.tsx` xoá mọi khoá `orbit.focus.*`.
  - `Pomodoro.tsx`: đổi dòng gợi ý thành «Đồng hồ vẫn chạy khi bạn sang trang khác hoặc tải lại trang.»
- **Không làm:** đồng bộ giữa nhiều tab (ghi mục 10.5 nếu thấy cần).
- **Test:** Playwright P mới:
  - bật Tập trung, «Bắt đầu», `page.reload()`: nút đồng hồ trên thanh trên vẫn chạy (tên «Đồng hồ tập trung mm:ss»);
  - ghi sẵn bộ nhớ với `endAt` đã qua (`addInitScript`), mở trang: có thông báo «Đã ghi 25 phút tập trung», `GET /study/sessions` có 1 phiên; tải lại lần nữa thì vẫn 1 phiên.
- **Xong khi:** như phần Test.

#### TG-3 — Ô «Đang học / làm gì?» gọn (nhỏ)

- **Vì sao:** plan/15 4.3 V6.
- **Làm,** trong `components/study/Pomodoro.tsx`:
  - thay danh sách phẳng bằng các `<optgroup>`:
    - «Việc»: chưa xong, chưa huỷ, không có Mốc; hạn gần trước, không hạn xuống cuối;
    - «Ghi chú»: mới sửa trước, tối đa 30;
    - «Bộ thẻ»: chỉ khi bật Học tập;
  - lấy dữ liệu bằng `useObjects({ type: 'TASK', plain: true, spaceId })`, `useObjects({ type: 'NOTE', spaceId })`, `useObjects({ type: 'DECK', spaceId }, { enabled: reviewOn })`;
  - bỏ khoảng trắng thừa (`{o.type === 'TASK' ? '' : ''}`);
  - mục đang chọn mà đã xong vẫn giữ trong ô, để không mất lựa chọn của phiên đang chạy.
- **Test:** Playwright (thêm vào P23 hoặc P mới): việc đã xong và Mốc không có trong ô; có nhóm «Việc» và «Ghi chú».
- **Xong khi:** như phần Test.

#### HC-2 — Tab «Kiểm tra» (vừa; QD mới)

- **Vì sao:** plan/15 4.5 V3 (Y-55). Thay «Làm #4» ở plan/15 mục 3.
- **Chỉ sửa giao diện:**
  - không đổi máy chủ, không chấm vào lịch ôn SM-2, không lưu kết quả;
  - dữ liệu lấy bằng `useDecks(spaceId)` và `useDeck(id)` (có `cards` gồm `id`, `front`, `back`);
  - «Mọi bộ thẻ» thì gọi `useQueries` cho từng bộ (tối đa 20 bộ), gộp thẻ.
- **Tệp:**
  - `frontend/lib/quiz.ts`: hàm thuần, không đụng React;
  - `frontend/components/study/QuizTab.tsx`, CSS thêm vào `Study.module.css` hoặc tệp riêng;
  - `app/(dashboard)/review/page.tsx`: tab thứ ba `{ value: 'quiz', label: 'Kiểm tra' }` (`?view=quiz`, đọc `?deck=` để chọn sẵn bộ);
  - `DeckScreen.tsx`: lối «Kiểm tra bộ này» cạnh «Ôn bộ này» (bộ có từ 2 thẻ), tới `/review?view=quiz&deck=<id>`.
- **`lib/quiz.ts`:**
  - `buildQuiz(cards, opts, rng = Math.random): Question[]`:
    - `opts = { types: ('mcq' | 'tf' | 'type')[], askSide: 'front' | 'back', count: number | 'all' }`;
    - trộn thẻ (Fisher–Yates bằng `rng`), lấy `count` thẻ;
    - kiểu câu lần lượt theo `types` (câu 1 kiểu đầu, câu 2 kiểu thứ hai…);
    - không đủ đáp án nhiễu cho trắc nghiệm, hoặc đáp án dài quá 200 ký tự cho «gõ đáp án», thì chuyển sang kiểu khác trong `types`; không còn kiểu nào thì dùng «đúng sai»;
  - `mcq` (trắc nghiệm): 4 lựa chọn là đáp án đúng cộng 3 đáp án nhiễu lấy từ mặt kia của thẻ khác. Đáp án nhiễu khác nhau sau khi `normalizeAnswer`, và khác đáp án đúng. Trộn thứ tự;
  - `tf` (đúng sai): hiện «câu hỏi — đáp án?». Một nửa số lần là đáp án đúng, còn lại là một đáp án nhiễu;
  - `type` (gõ đáp án): `gradeTyped(input, answer): 'right' | 'near' | 'wrong'`:
    - `normalizeAnswer`: NFC, bỏ khoảng trắng đầu cuối, gộp khoảng trắng, chữ thường, bỏ dấu câu cuối (`.,;:!?…`);
    - giống hệt sau chuẩn hoá: `right`;
    - chỉ giống sau khi bỏ dấu tiếng Việt (`fold`): `near`, tức «gần đúng»;
    - còn lại: `wrong`.
- **Màn hình:**
  - **Thiết lập** (`aria-label="Thiết lập bài kiểm tra"`):
    - ô «Bộ thẻ» (các bộ có từ 2 thẻ, thêm «Mọi bộ thẻ» khi có từ 2 bộ);
    - «Số câu»: 10 · 20 · Tất cả;
    - «Kiểu câu»: ba ô tick «Trắc nghiệm», «Đúng / Sai», «Gõ đáp án». «Trắc nghiệm» bị khoá, kèm câu «Cần ít nhất 4 thẻ có đáp án khác nhau», khi bộ không đủ;
    - «Hỏi bằng»: Mặt trước · Mặt sau;
    - nút «Bắt đầu», khoá khi chưa chọn kiểu câu nào.
  - **Làm bài:**
    - «Câu 3/10»; câu hỏi nằm trong vùng `role="region" aria-label="Câu hỏi"`;
    - trắc nghiệm: 4 nút; đúng sai: nút «Đúng», «Sai»; gõ đáp án: ô `aria-label="Đáp án của bạn"`, nút «Kiểm tra» (Enter trong ô cũng kiểm);
    - trả lời xong hiện dòng `role="status"`: «Đúng» / «Sai. Đáp án: …» / «Gần đúng (chỉ khác dấu). Đáp án: …». Trường hợp gần đúng có thêm hai nút «Tính là đúng», «Tính là sai»;
    - nút «Câu tiếp», câu cuối là «Xem kết quả».
  - **Kết quả:**
    - «Đúng 7/10 câu (70 %)»;
    - danh sách câu sai: câu hỏi, đáp án đúng, câu bạn trả lời;
    - nút «Làm lại câu sai» (chỉ các thẻ sai, giữ thiết lập), «Làm bài mới» (về thiết lập), «Ôn bộ này» (khi kiểm một bộ, tới `/review?deck=<id>`).
  - **Chưa có bộ thẻ:** `EmptyState` «Chưa có bộ thẻ nào», có lối sang tab Bộ thẻ.
- **Test,** frontend chưa có bộ unit test nên kiểm bằng Playwright:
  - P mới (1): bộ 4 thẻ «Một → 1», «Hai → 2», «Ba → 3», «Bốn → 4». Chỉ tick «Trắc nghiệm», «Tất cả», «Bắt đầu». Lặp 4 câu: đọc chữ câu hỏi, bấm đáp án tương ứng, thấy «Đúng», «Câu tiếp». Cuối bài thấy «Đúng 4/4»;
  - P mới (2): bộ có thẻ «Thủ đô → Hà Nội», chỉ «Gõ đáp án». Gõ «ha noi» thì thấy «Gần đúng»; «Tính là sai», kết quả có «Làm lại câu sai»;
  - P mới (3): bộ 2 thẻ thì «Trắc nghiệm» bị khoá.
- **Xong khi:** như phần Test; lịch ôn của thẻ không đổi sau khi làm bài (kiểm `dueAt` qua API trước và sau).

#### HC-3 — Chuyển, sao bộ thẻ sang Không gian khác (nhỏ)

- **Vì sao:** plan/15 4.5 V2 (Y-63).
- **Làm,** trong `frontend/components/study/DeckScreen.tsx`:
  - thêm nút ⋯ (`PopMenu`, `label="Thêm tuỳ chọn"`) cạnh tên bộ, làm như `menuItems` của trang ghi chú:
    - «Chuyển sang Không gian»: các Không gian khác, chưa lưu trữ; dùng `useMoveToSpaceWithUndo`;
    - «Tạo bản sao ở»: Không gian hiện tại đứng đầu, ghi «đang ở đây»; dùng `useCopyWithUndo`; sao xong thì mở trang bộ mới;
    - «Xoá bộ thẻ»: chuyển nút xoá đang có vào menu (`danger`, `dividerBefore`);
  - bộ trong Thùng rác thì không có ⋯.
- **Máy chủ:** dùng sẵn `POST /objects/:id/spaces/:spaceId` (chuyển) và `POST /objects/:id/copy` (sao bộ kèm thẻ, lịch ôn mới). Thêm e2e:
  - chuyển bộ sang Không gian khác: thẻ đi theo, `GET /study/decks?spaceId=<mới>` có bộ;
  - sao sang Không gian khác: bộ mới đủ thẻ.
- Chuyển xong, `DeckScreen` tự đổi đường dẫn sang Không gian mới (đã có effect so `deck.spaceId` với `spaceId`).
- **Test:** Playwright P mới:
  - ⋯ → «Chuyển sang «B»»: thông báo có «Hoàn tác», đường dẫn có `space=<B>`;
  - ⋯ → «Tạo bản sao ở «A»»: bộ mới có cùng số thẻ.
- **Xong khi:** như phần Test.

#### TQ-2 — Tổng quan, khối Mốc (nhỏ)

- **Vì sao:** plan/15 4.6 V2.
- **Làm,** trong `frontend/components/spaces/SpaceOverview.tsx`:
  - chỉ mốc chưa xong, chưa huỷ; xếp theo ngày đích, không có ngày đích xuống cuối; tối đa 4;
  - mỗi dòng: tên, «Ngày đích dd/mm · còn N ngày» hoặc «quá hạn N ngày» (`formatDue`, `relativeDue` ở `lib/datetime.ts`), và «x/y việc»;
  - «x/y việc» tính từ `tasks` đã tải: việc có `milestone?.id === m.id`, không tính việc đã huỷ;
  - chuyển `progressOf` từ `components/tasks/MilestoneList.tsx` sang tệp mới `lib/milestones.ts` để hai nơi dùng chung;
  - có mốc đã xong bị ẩn thì cuối khối ghi «N mốc đã xong».
- **Test:** Playwright P mới: hai mốc, một đã xong. Tổng quan chỉ hiện mốc chưa xong, có «0/1 việc» và «1 mốc đã xong».
- **Xong khi:** như phần Test; tab Mốc vẫn chạy như cũ (P56, P65 xanh).

#### TQ-3 — Tổng quan, khối Việc tiếp theo có ô tick (nhỏ)

- **Vì sao:** plan/15 4.6 V3.
- **Làm:**
  - mỗi dòng có ô tick tròn như Danh sách (QD-81). Bấm ô tick là xong (`useSetStatusWithUndo` với `(t, 'DONE', { toast: true })`). Bấm tên thì mở khung chi tiết như cũ;
  - `aria-label` của ô tick: `Xong «<tên>»`;
  - việc quá hạn có chữ «Quá hạn» màu `--danger`;
  - việc vừa tick biến khỏi khối;
  - dùng lại kiểu CSS của khối, không chép CSS của TaskList.
- **Test:** Playwright P mới: tick ở Tổng quan thì việc sang Xong, thông báo có «Hoàn tác»; bấm «Hoàn tác» thì việc quay lại.
- **Xong khi:** như phần Test.

#### TQ-4 — Tổng quan, khối Học tập luôn hiện khi bật (rất nhỏ)

- **Làm:** bật Học tập thì luôn có khối «Học tập»:
  - có thẻ đến hạn: như cũ («N thẻ đến hạn», «Ôn ngay →»);
  - không có thẻ đến hạn: «Không có thẻ đến hạn», dòng «N bộ thẻ» (`useDecks(spaceId)`), lối «Bộ thẻ →» (`/review?view=decks`).
- **Xong khi:** Không gian bật Học tập, chưa có thẻ nào, vẫn thấy khối Học tập ở Tổng quan.

#### BD-1 — Bản đồ: chụm hai ngón để phóng (nhỏ)

- **Vì sao:** plan/15 4.4 V1.
- **Làm,** trong `frontend/components/knowledge/GraphView.tsx`:
  - giữ một `Map<pointerId, { x, y }>` các ngón đang chạm trên nền: cập nhật ở `onBackgroundDown`, `onMove`, `onUp`, và thêm `onPointerCancel`;
  - khi có hai ngón: bỏ kéo nền đang có (`drag.current = null`); tính khoảng cách và điểm giữa (đổi sang toạ độ khung bằng `clientToBox`); mỗi lần di chuyển gọi `zoomAt(giữa.x, giữa.y, khoảngMới / khoảngCũ)` rồi cập nhật khoảng cũ;
  - nhấc một ngón thì thôi chụm, không chuyển thành kéo nền;
  - một ngón hoặc chuột: như cũ. Chụm không làm mất mục đang chọn;
  - SVG đã có `touch-action: none` (`Knowledge.module.css`); kiểm lại.
- **Test:** Playwright khó giả hai ngón. Viết kịch bản test tay CV (điện thoại thật, hoặc chế độ giả cảm ứng của DevTools).
- **Xong khi:** trên điện thoại, chụm hai ngón thì phóng quanh điểm giữa hai ngón; một ngón vẫn kéo được bản đồ.

#### CD-4 — Header bảo mật (rất nhỏ; QD-37 thành ✅)

- **Làm,** trong `frontend/next.config.js`: thêm `async headers()` cho `source: '/(.*)'`:
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
- **Không đặt** `script-src`, `default-src`, `frame-src`: trình phát YouTube (QD-83) là iframe, Next.js chèn script nội tuyến.
- **Kiểm:** `npm run build && npm start`, rồi `curl -I http://localhost:3000/login` thấy đủ năm header; trang ghi chú có video vẫn phát được.
- **Xong khi:** như phần Kiểm; QD-37 đổi thành ✅.

#### CD-1 — Phiên đăng nhập (vừa; QD-32 thành ✅)

- **Vì sao:** plan/15 4.7 V1, V6. Cách làm đã chốt ở QD-32. plan/11 C3 (phần A2, A9) có chi tiết nhưng số dòng đã cũ; theo đặc tả này.
- **CSDL:** `User.tokenVersion Int @default(0) @map("token_version")`; migration `<…>_phien_ban_phien_dang_nhap`.
- **Máy chủ:**
  - `backend/src/auth/auth.service.ts`:
    - `generateToken` nhận `{ id, email, tokenVersion }`, payload là `{ sub, email, tv }`; sửa các chỗ gọi (`register`, `login`);
    - `changePassword`: kiểm mật khẩu cũ như đang làm; một lệnh `update` đổi `passwordHash` và `tokenVersion: { increment: 1 }`; trả `{ message, accessToken }`, token mới mang `tv` mới;
    - `resetPassword`: thêm `tokenVersion: { increment: 1 }` vào lệnh `update` trong transaction;
    - hàm mới `logoutAll(userId)`: tăng `tokenVersion`;
  - `auth.controller.ts`: `POST /auth/logout-all` (cần đăng nhập, `@HttpCode(200)`), trả `{ message: 'Đã đăng xuất khỏi mọi thiết bị' }`;
  - `strategies/jwt.strategy.ts`:
    - `JwtPayload` thêm `tv?: number`; `select` thêm `tokenVersion`;
    - sau phần kiểm khoá tài khoản: `(payload.tv ?? 0) !== user.tokenVersion` thì `UnauthorizedException('Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.')`. Token cũ chưa có `tv` tính là 0, nên không ai bị đăng xuất khi nâng cấp;
    - trả `user` đã bỏ `tokenVersion`;
  - **thư báo:** sau `changePassword` và `resetPassword`, gửi `MailService.send` với tiêu đề «Mật khẩu ${APP_NAME} vừa được đổi». Thư nêu giờ đổi theo giờ Việt Nam và câu «Nếu không phải bạn, hãy dùng Quên mật khẩu ngay.». Bọc `try/catch`.
- **Giao diện:**
  - `lib/auth-context.tsx`: `changePassword` lưu `accessToken` mới vào `localStorage` (khoá `accessToken`); thêm `logoutAll()` gọi API, rồi `logout()` và về `/login`;
  - `components/settings/SessionsCard.tsx` (mới), đặt ở tab Bảo mật ngay sau «Đổi mật khẩu» (`ProfileSections.tsx`): một câu giải thích, nút «Đăng xuất khỏi mọi thiết bị», hỏi lại bằng `ConfirmDialog` («Mọi máy đang đăng nhập, kể cả máy này, sẽ phải đăng nhập lại.»);
  - máy khác bị đăng xuất: `lib/api.ts` đã đưa lỗi 401 về `/login?expired=1`, không phải sửa.
- **Test:**
  - e2e mới `backend/test/auth-session.e2e-spec.ts`:
    - E-AUTH-01: đổi mật khẩu đúng: token cũ gọi `GET /auth/me` ra 401, token mới ra 200; đăng nhập bằng mật khẩu mới được;
    - E-AUTH-02: sai mật khẩu cũ ra 400;
    - E-AUTH-03: đặt lại mật khẩu (lấy token như `test/password-reset.e2e-spec.ts`) thì token cũ ra 401;
    - E-AUTH-04: `POST /auth/logout-all` thì token cũ ra 401;
    - E-AUTH-05: có thư «vừa được đổi» (thay `MailService` như `test/extras-b.e2e-spec.ts`);
  - Playwright P mới: Cài đặt → Bảo mật → đổi mật khẩu. Vẫn ở trang, không bị đẩy ra. Đăng xuất, rồi đăng nhập bằng mật khẩu mới được.
- **Xong khi:** như phần Test; QD-32 đổi thành ✅.

#### CD-2 — Luật mật khẩu, thanh độ mạnh (nhỏ; QD mới)

- **Làm,** theo plan/11 C3 phần A11 (danh sách mật khẩu phổ biến lấy ở đó):
  - `backend/src/auth/password-policy.ts`, hàm thuần `passwordProblem(password, email?)` trả câu lỗi hoặc `null`:
    - dưới 8 ký tự;
    - quá 72 byte UTF-8;
    - thiếu chữ hoặc thiếu số;
    - nằm trong danh sách phổ biến;
    - chứa phần trước @ của email (khi phần đó dài từ 4 ký tự);
  - dùng trong `register`, `changePassword`, `resetPassword` (ném `BadRequestException`);
  - unit test `password-policy.spec.ts`: mỗi luật một ca; `Password123!` hợp lệ;
  - frontend `lib/password-strength.ts`: điểm 0–3, nhãn Yếu · Khá · Mạnh. Hiện thanh dưới ô mật khẩu ở trang đăng ký, đặt lại mật khẩu, đổi mật khẩu. Thêm câu gợi ý «Ít nhất 8 ký tự, có cả chữ và số» dưới ô.
- **Giữ nguyên** placeholder «Tối thiểu 8 ký tự...» vì P1 và câu chuyện 7 dò theo nó.
- **Test cũ không phải sửa:** mật khẩu trong test là `Password123!` (hợp lệ), `1234567` (ca quá ngắn), `sai-mat-khau` (đăng nhập sai). Câu chuyện 7 gõ «123» thì vẫn báo lỗi độ dài.
- **e2e:** đăng ký bằng `12345678` ra 400 «Mật khẩu cần có cả chữ và số».
- **Xong khi:** như phần Test.

#### CD-3 — Xoá tài khoản (nhỏ–vừa; QD-33 thành ✅)

- **Máy chủ:**
  - `DELETE /account` (`backend/src/account/account.controller.ts`); DTO `{ password: string }` (`@IsString`, `@MaxLength(72)`); giới hạn gọi `@Throttle` như các route đăng nhập;
  - sai mật khẩu: 400 «Mật khẩu không đúng»;
  - `role === ADMIN`: 400 «Tài khoản quản trị không tự xoá được»;
  - đúng: `prisma.user.delete`. Mọi bảng tự xoá theo (đã kiểm: các quan hệ tới `User` đều `onDelete: Cascade`; nhật ký quản trị nhắc người này thì thành NULL). Trả `{ message: 'Đã xoá tài khoản và toàn bộ dữ liệu' }`.
- **Giao diện:**
  - `components/settings/DeleteAccountCard.tsx`, đặt cuối tab Bảo mật, viền `--danger`:
    - nói rõ hậu quả: mọi Không gian, mục, thẻ, lịch sử bị xoá vĩnh viễn, không khôi phục được;
    - lối «Tải dữ liệu trước» (`/settings?tab=data`);
    - ô mật khẩu, ô tick «Tôi hiểu sẽ mất toàn bộ dữ liệu»;
    - nút «Xoá tài khoản», khoá tới khi điền đủ; bấm thì hỏi lại bằng `ConfirmDialog`;
  - xoá xong: xoá phiên (`logout`, xoá các khoá `orbit.*`), về `/login?deleted=1`;
  - `app/login/page.tsx` đọc `deleted` (như đang đọc `expired`) và hiện «Tài khoản đã được xoá.».
- **Test:**
  - e2e `backend/test/account-delete.e2e-spec.ts`:
    - E-ACC-01: sai mật khẩu ra 400, tài khoản còn;
    - E-ACC-02: đúng mật khẩu ra 200; token cũ 401; đăng nhập lại 401; Không gian của người đó không còn (đếm bằng `prisma`);
    - E-ACC-03: quản trị viên tự xoá ra 400;
  - Playwright P mới: xoá tài khoản qua giao diện, về trang đăng nhập thấy «Tài khoản đã được xoá».
- **Tài liệu:** QD-33 đổi thành ✅. Sửa các câu nói về Không gian chung, bình luận, tệp đính kèm (đã bỏ theo QD-41, QD-45).
- **Xong khi:** như phần Test.

#### TN-1 — Tổng kết tuần qua email (nhỏ; QD mới)

- **Vì sao:** plan/15 4.8 V1. Công tắc `emailWeekly` có trên giao diện mà không làm gì.
- **Nếu Hoàn ghi «Bỏ»:** chỉ ẩn dòng `emailWeekly` ở `components/notifications/NotificationSettingsCard.tsx`, giữ cột trong CSDL, ghi nhật ký. Không làm phần dưới.
- **Làm:**
  - `backend/src/notifications/notifications.service.ts`, hàm `sendWeeklySummaries(now)`:
    - chỉ chạy khi `now` theo giờ Việt Nam là thứ Hai (so `startOfLocalDay(now)` với `startOfLocalWeek(now)`);
    - với người dùng có `emailWeekly = true`, chưa bị khoá: lấy `ReportsService.getWeekly(userId, 1, now)` (tuần trước). `ReportsModule` export `ReportsService`, `NotificationsModule` import; kiểm không sinh vòng phụ thuộc;
    - tạo thông báo trong app bằng `createOnce({ type: 'WEEKLY_SUMMARY', title: 'Tổng kết tuần', message, dedupeKey: 'WEEKLY_SUMMARY:<ngày đầu tuần trước>' })`; vừa tạo mới thì gửi thư (`sendEmail`);
    - nội dung: «Tuần dd/mm – dd/mm: xong N việc (đúng hạn X %), M lượt ôn thẻ, P phút tập trung.» kèm đường dẫn `/reports`;
  - gọi hàm này trong `scheduledDigest` (07:00 giờ Việt Nam), sau `sendDailyDigest`;
  - frontend: `lib/notifications-api.ts` thêm loại `WEEKLY_SUMMARY`; `NotificationItem.tsx` có biểu tượng cho loại này, bấm thì mở `/reports`.
- **Test:** e2e (`backend/test/notifications.e2e-spec.ts`), gọi `app.get(NotificationsService).sendWeeklySummaries(<một thứ Hai cố định>)`:
  - người bật `emailWeekly`: 1 thông báo và 1 thư (`MailService` giả); gọi lần nữa không thêm;
  - người tắt: không có gì;
  - ngày không phải thứ Hai: không có gì.
- **Xong khi:** như phần Test.

#### TQ-6 — Kịch bản test tay Tổng quan, tầng ngoài, Cài đặt (nhỏ)

- **Làm sau cùng của đợt B,** để kịch bản khớp giao diện đã sửa.
- Viết vào plan/13, bảng CV, cho các phần:
  - Trang chủ: mọi khối;
  - tầng ngoài: Không gian (tìm, lọc, ghim), Tất cả việc, Lịch mọi Không gian, Báo cáo tuần (lọc, tuần trước, AI tóm tắt), Lưu trữ, Thùng rác, Thông báo;
  - Tổng quan: mọi khối, nút ＋ của từng khối, nhãn Công khai;
  - Cài đặt Không gian: Chung, Tính năng, Chia sẻ, Lưu trữ & xoá;
  - Cài đặt tài khoản: bốn tab, gồm cả CD-1 → CD-4 và TN-1 nếu đã làm.
- Mỗi dòng là một thao tác người dùng thấy được. Cột «phải thấy gì» ghi kết quả đúng.
- Không sửa mã trong mục này.

### Đợt C (làm nếu kịp)

#### TG-6 — Báo hết giờ rõ hơn (nhỏ)

- **Làm,** trong `FocusProvider.tsx`, lúc hết giờ tập trung hoặc hết giờ nghỉ:
  - phát tiếng «ting» ngắn bằng Web Audio: `AudioContext`, sóng sin khoảng 880 Hz, 0,2 giây, âm lượng nhỏ; bọc `try/catch`;
  - đổi `document.title` thành «⏰ Hết giờ · <tên cũ>», trả lại tên cũ khi người dùng quay lại tab (`visibilitychange`);
  - trình duyệt đã cho phép thông báo (`Notification.permission === 'granted'`, do thẻ Đẩy ở Cài đặt) thì hiện `new Notification('Hết giờ tập trung', { body: 'Nghỉ 5 phút nhé.' })`. **Không** xin quyền mới;
  - tab Tập trung có ô tick «Âm báo», mặc định bật, nhớ trong `localStorage` (`orbit.focus.sound`).
- **Xong khi:** hết giờ lúc đang ở tab khác thì nghe tiếng và thấy tiêu đề tab đổi.

#### HC-4 — «Sao chép các thẻ» (rất nhỏ)

- **Làm:**
  - trang bộ thẻ có nút «Sao chép các thẻ», cạnh «Dán nhiều thẻ»;
  - chép vào bộ nhớ tạm (`navigator.clipboard.writeText`), mỗi thẻ một dòng «mặt trước⇥mặt sau»; xuống dòng bên trong thẻ đổi thành khoảng trắng;
  - báo «Đã chép N thẻ. Dán được vào Quizlet, Anki hay bảng tính.»;
  - trình duyệt chặn bộ nhớ tạm thì mở hộp có ô chữ chọn sẵn để người dùng tự chép.
- **Xong khi:** dán kết quả vào «Dán nhiều thẻ» của một bộ khác thì ra đủ thẻ.

#### BD-3 — Tổng quan, khối Bản đồ (nhỏ)

- **Làm:** `SpaceOverview.tsx` thêm khối «Bản đồ»:
  - số mục đã nối, số mục chưa nối với gì, lấy từ `GET /knowledge/graph` (hook đang dùng ở `GraphScreen`);
  - lối «Mở bản đồ →».
  - Khối luôn có, vì Bản đồ là khu luôn có.
- **Xong khi:** số trên khối khớp với «Đã nối | Tất cả» trên Bản đồ.

#### CD-5 — Quản trị viên xoá tài khoản (nhỏ)

- **Máy chủ:** `DELETE /admin/users/:id`:
  - không xoá chính mình, không xoá quản trị viên khác (400);
  - ghi nhật ký `DELETE_USER`, chi tiết là email, **trước** khi xoá (sau khi xoá thì `target_user_id` thành NULL).
- **Giao diện:** trang Quản trị có nút «Xoá» cho tài khoản thường; hộp xác nhận bắt gõ lại email, nút xác nhận khoá tới khi gõ đúng.
- **Test:** e2e `admin`: xoá người thường ra 200, nhật ký có `DELETE_USER` kèm email; xoá quản trị viên khác ra 400; người thường gọi ra 403.

#### DC-1 — Tìm trong Không gian (vừa; QD mới, thay QD-34)

- **Vì sao:** plan/15 4.10 V1.
- **Cách tìm:** lọc trong bộ nhớ như `/library` (QD-83), không dùng `unaccent`. Ghi trong QD mới rằng QD-34 đổi sang cách này, và vì sao: dữ liệu mỗi người nhỏ, không cần extension, cùng một cách với `/library`.
- **Máy chủ,** module mới `backend/src/search/` (`search.module.ts`, `search.controller.ts`, `search.service.ts`, `dto/search-query.dto.ts`, `match.ts`, `match.spec.ts`), đăng ký ở `app.module.ts`:
  - `GET /search?q=&spaceId=`: `q` bắt buộc, 2–100 ký tự; `spaceId` bắt buộc. Không gian không phải của mình thì 404;
  - nạp mục đang dùng của Không gian (`select` gồm `id`, `type`, `title`, `body`, `kind`, `status`, `dueDate`, `startAt`, `updatedAt`; tối đa 3.000, mới sửa trước);
  - nạp thẻ của các bộ đang dùng trong Không gian (`front`, `back`, `deckId`, tên bộ; tối đa 3.000);
  - so khớp không dấu bằng hàm thuần ở `match.ts`, có unit test:
    - `fold` như `library.service.ts`;
    - điểm: tên bắt đầu bằng từ khoá > một từ trong tên bắt đầu bằng từ khoá > tên chứa từ khoá > nội dung chứa từ khoá; bằng điểm thì mới sửa trước;
    - đoạn trích khoảng 60 ký tự mỗi bên quanh chỗ khớp trong nội dung, cắt từ chữ thường (bỏ ký hiệu Markdown như `plainExcerpt`). Lưu ý: bỏ dấu làm lệch vị trí ký tự, nên giữ bảng đổi vị trí giữa chuỗi gốc và chuỗi đã bỏ dấu;
  - trả `{ groups: [{ type: 'TASK' | 'NOTE' | 'EVENT' | 'DECK' | 'CARD', total, items: [{ id, title, snippet?, deckId?, kind?, status? }] }] }`, mỗi nhóm tối đa 8 mục. Mốc nằm trong nhóm Việc, có `kind`.
- **Giao diện:**
  - `lib/search-api.ts`; `components/search/SearchDialog.tsx` và CSS (dùng `Dialog`);
  - mở bằng nút «Tìm» trên `SpaceTopBar` (biểu tượng `Search`, chữ «Tìm», `aria-label="Tìm trong Không gian (Ctrl+K)"`), nút kính lúp trên thanh trên điện thoại khi đang trong Không gian (`components/layout/Header.tsx`), hoặc Ctrl+K (⌘K trên Mac);
  - hộp và phím Ctrl+K đặt trong một `SearchProvider` mới ở `app/(dashboard)/layout.tsx`, ngay cạnh `CaptureProvider` (tức là bên trong `ItemOpenerProvider`, để dùng được `useItemOpener`). Không đặt trong `SpaceShell`, vì trên điện thoại trong Không gian vẫn dùng `HomeShell`. Chỉ bật khi đang ở trong Không gian (`useScope().level === 'inside'`). Bỏ qua phím khi con trỏ đang ở ô nhập, ô chữ, `select` hay trình soạn (`[contenteditable]`);
  - trong hộp:
    - ô `aria-label="Tìm trong Không gian"`; đợi 250 ms sau lần gõ cuối mới tìm; từ 2 ký tự;
    - kết quả gom nhóm theo thứ tự Việc · Ghi chú · Sự kiện · Bộ thẻ · Thẻ, mỗi nhóm có tiêu đề và số;
    - `role="listbox"`, mỗi kết quả là `role="option"`; ↑ ↓ chọn, Enter mở;
    - không có kết quả: «Không tìm thấy gì cho «…»»;
  - mở kết quả:
    - việc, sự kiện: `useItemOpener().openItem(id)` (`components/objects/ItemOpener.tsx`), mở khung chi tiết ngay tại trang;
    - ghi chú: `href('/notes/<id>')`;
    - bộ thẻ: `href('/review/decks/<id>')`;
    - thẻ: `href('/review/decks/<deckId>')`.
- **Test:**
  - unit `match.spec.ts` (U-SR-01 → 04: không dấu, thứ tự điểm, đoạn trích có dấu, ký tự đặc biệt);
  - e2e `backend/test/search.e2e-spec.ts`:
    - E-SR-01: «giao trinh» ra ghi chú «Giáo trình…»; «DO AN» ra việc «Đồ án»;
    - E-SR-02: thẻ khớp ở mặt sau;
    - E-SR-03: Không gian của người khác ra 404; `q` một ký tự ra 400;
  - Playwright P mới: Ctrl+K mở hộp, gõ không dấu, Enter mở đúng ghi chú. Đang gõ trong trình soạn ghi chú mà bấm Ctrl+K thì hộp không mở.
- **Xong khi:** như phần Test.

#### KT-2 — GitHub Actions chạy test (nhỏ)

- **Làm:** tệp mới `.github/workflows/ci.yml`, chạy khi `push` và `pull_request`:
  - **job `backend`:**
    - service `postgres:16`: `POSTGRES_PASSWORD` giống `backend/test/global-setup.js`, `POSTGRES_DB=study_work_test`, cổng `5435:5432`, có health check;
    - các bước: `actions/checkout`, `actions/setup-node` (Node 20, cache npm theo `backend/package-lock.json`), `npm ci`, `npx prisma generate`, `npx tsc --noEmit -p tsconfig.json`, `npm test`, `npm run test:e2e` (đặt `CI=true`);
  - `backend/test/global-setup.js`: thêm nhánh `if (process.env.CI)`, bỏ qua hai lệnh `docker exec` (CSDL đã có nhờ `POSTGRES_DB`), chỉ chạy `npx prisma migrate deploy`. Nhánh máy phát triển giữ nguyên;
  - **job `frontend`:** `npm ci`, `npx tsc --noEmit -p tsconfig.json`, `npm run build` với `NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1`;
  - Playwright không chạy trong CI (cần cả hệ thống chạy thật).
- **Xong khi:** tệp hợp lệ (kiểm bằng `actionlint` nếu có, hoặc đọc kỹ). Chạy thật trên GitHub sau khi Hoàn push; ghi vào mục 10.2 là «chưa chạy trên GitHub».

#### KT-3 — Đo hiệu năng (nhỏ; số liệu cho báo cáo)

- **Làm:** tệp mới `backend/test/perf.e2e-spec.ts`, chỉ chạy khi có `PERF=1` (`const run = process.env.PERF === '1' ? describe : describe.skip;`), để bộ e2e thường không chậm đi:
  - dựng một người dùng, một Không gian với khoảng 2.000 mục bằng `prisma.object.createMany`: khoảng 1.200 việc, 500 ghi chú, 200 sự kiện (có vài chuỗi lặp), 100 bộ thẻ, mỗi bộ 10 thẻ; thêm 1.000 liên kết;
  - đo 20 lần mỗi API, lấy trung vị và p95: `GET /objects?spaceId`, `/library?spaceId`, `/views/calendar?…&expand=1` (một tháng), `/knowledge/graph?spaceId`, `/study/due?spaceId`, `/reports/weekly` (tên route thật lấy từ controller), API Trang chủ đang gọi;
  - in bảng bằng `console.table`. Chỉ kiểm mã trả về 200; ngưỡng thời gian rộng (dưới 2.000 ms) để bắt chậm bất thường, không làm test chập chờn.
- **Chạy:** `PERF=1 npx jest --config test/jest-e2e.json --runInBand test/perf.e2e-spec.ts` (PowerShell: `$env:PERF=1; …`). Chép bảng kết quả vào nhật ký, kèm cấu hình máy.
- **Xong khi:** có bảng số trong nhật ký.

#### DC-2 — Nhận «Chia sẻ» từ điện thoại (nhỏ; QD mới)

- **Vì sao:** plan/15 4.10 V2 (Y-41).
- **Làm:**
  - `frontend/app/manifest.ts` thêm `share_target: { action: '/share', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } }`. Kiểu `MetadataRoute.Manifest` chưa có trường này thì ép kiểu ngay tại chỗ, kèm chú thích vì sao;
  - trang mới `frontend/app/(dashboard)/share/page.tsx` (cần đăng nhập, như các trang khác):
    - đọc `title`, `text`, `url`. Liên kết là `url`, không có thì lấy liên kết `http(s)` đầu tiên trong `text`. Tên là `title`, không có thì lấy phần chữ còn lại; liên kết YouTube mà chưa có tên thì lấy tên video (`fetchVideoTitle`, `lib/youtube.ts`);
    - hiện: ô tên, ô chọn Không gian (chỉ Không gian chưa lưu trữ; mặc định là Không gian dùng gần nhất), nút «Lưu thành ghi chú»;
    - lưu là tạo `NOTE` có `url`, rồi chuyển sang trang ghi chú đó. Không có liên kết thì phần chữ thành nội dung ghi chú;
  - chưa đăng nhập: trang đưa về đăng nhập, nội dung chia sẻ mất. Chấp nhận, ghi hạn chế ở QD.
- **Test:** Playwright P mới: mở `/share?title=Bài%20hay&url=https://example.com/x`, chọn Không gian, «Lưu thành ghi chú». Tới trang ghi chú, dòng «Nguồn» ghi example.com. Thêm: `GET /manifest.webmanifest` có `share_target`.
- **Test tay (CV):** cài app trên Android, chia sẻ một video YouTube vào app.
- **Xong khi:** như phần Test.

## 8. Không giao trong đợt này

| Việc | Vì sao |
|---|---|
| Đợt làm đẹp giao diện chung (plan/15 mục 2, bước 2) | Hoàn xem bằng mắt trước, ghi nhận xét, rồi mới sửa (cách làm đã thống nhất) |
| Mọi việc về AI (QD-77) | Bàn riêng |
| Đưa lên mạng có HTTPS, khảo sát SUS | Chờ Hoàn chốt (plan/15 mục 8) |
| Viết lại `docs/`, `spec/`, báo cáo (`docs/bao-cao/`) | Sau đóng băng; `docs/bao-cao/` do một phiên khác viết, chưa commit, cập nhật theo `docs/bao-cao/18_Bo_Sung_Va_Sua_Doi.md` |
| Các mục «Hướng phát triển», «Không nên», «Bỏ» ở plan/15 | Đã quyết là không làm trong đồ án |
| Sửa chỗ QD-83 làm khác đặc tả (đầu plan/15 4.2), mã GC-2 | Chờ Hoàn test rồi chọn giữ hay sửa |
| Push nhánh, gửi mail tuần | Hoàn tự làm |

## 9. Claude kiểm lại thế nào

Người làm tự kiểm theo danh sách này trước khi báo xong.

1. **Lịch sử git:**
   - `git log --oneline <commit đầu>..HEAD`: mỗi mục có commit, message đúng mẫu, tác giả Hoan;
   - nhánh chưa push (`git status -sb` ghi «ahead»).
2. **Từng commit** (`git show --stat <commit>`):
   - chỉ các tệp của mục đó;
   - không có `docs/bao-cao/`, `docs/README.md`, `report/README.md`, `.env`;
   - không có tệp tạm, tệp `.bak`.
3. **Chạy lại:** `tsc` hai phía, jest unit backend; đọc migration mới (dữ liệu trước, kiểu sau; chạy được trên CSDL trống).
4. **Đọc diff theo «Xong khi»** của từng mục: đủ ý, đúng tệp, không làm thêm ngoài đặc tả.
5. **Quy ước:**
   - chữ tiếng Việt đúng mục 3.4 (dấu «», kiểu «Xoá»);
   - nút có `aria-label`; biến màu thay màu cứng;
   - không `any`, `console.log`, thư viện mới;
   - chú thích nói vì sao, kèm mã QD.
6. **Test mới:** có đủ ca nêu trong mục; không phụ thuộc giờ chạy; không nới điều kiện của test cũ.
7. **Tài liệu:** QD mới đúng mẫu; QD-32, QD-33, QD-37 đã đổi trạng thái; nhật ký mỗi commit một dòng; kịch bản CV có cho mọi mục người dùng thấy được; plan/15 đã đổi trạng thái; mục 10 đã điền.
8. **So điểm xuất phát (10.1) với lần chạy cuối:** không ca nào từ xanh thành đỏ.
9. **Chỗ cần Hoàn chạy** (e2e, Playwright, `next build` nếu người làm chưa chạy được): Claude ghi lại để Hoàn chạy, rồi sửa theo kết quả.

## 10. Phần người làm điền khi xong

### 10.1 Điểm xuất phát (bước 0)

Chạy ngày 24/11/2026 (thứ Ba), lúc 22:30–22:47 (giờ Việt Nam), từ commit `5b0538e`:

| Bộ test | Xanh | Đỏ | Tên ca đỏ |
|---|---|---|---|
| Backend unit | 164 | 0 | — (21/21 bộ xanh; `tsc` hai phía sạch) |
| Backend e2e | 224 | 2 | `reports.e2e-spec.ts` («sửa tiêu đề việc đã xong không làm dịch chuyển…», TD-2); `study.e2e-spec.ts` («bộ thẻ trong Thùng rác…», HC-1). Ghi chú: `space-modules` gồm `E-LB-01c` đã xanh |
| Playwright | 61 | 18 | `P3`, `P39`, `P42`, `P59`, `P55`, `P41`, `P46`, `P13`, `P23`, `P26`, `P35`, `P63`, `P65`, `P66`, `P69`, `P71`, `Câu chuyện 2`, `Câu chuyện 4` (tổng 79 ca; `P12c` và `Câu chuyện 3` xanh lúc 22:40) |
| `npm run build` (frontend) | Đạt | 0 | — (dựng 23/23 trang) |

### 10.2 Kết quả từng mục

| Mã | Commit | Xong? | Test đã chạy (kết quả) | Test chưa chạy | Ghi chú |
|---|---|---|---|---|---|
| GC-1 | `813008b` | Xong | `tsc` sạch, Playwright P68 (xanh) | — | Ẩn «Tạo thẻ» khi tắt Học tập |
| HC-1 | `14c1591` | Xong | `tsc` sạch, unit 164/164, e2e `study` (10/10), Playwright P74 (xanh) | — | Sửa TD-1 |
| TG-5 | `c13a3ca` | Xong | `tsc` sạch, Playwright P12c, Câu chuyện 3 (xanh) | — | Sửa TD-3 |
| TD-2 | `21020e3` | Xong | `tsc` sạch, e2e `reports` (7/7 xanh) | — | Dùng `startOfLocalWeek(now) - 3 ngày` |
| TD-4 | `f40dc14` | Xong | `tsc` sạch, Playwright P26 (xanh) | — | Đặt 10:00 hôm nay; các `Date.now() +` khác (P47, P49, P60, P56, P14, P32, `stories2:64`) không xem lịch tuần nên giữ nguyên |
| TQ-1 | `cef67a8` | Xong | `tsc` sạch, Playwright P32, P75 (xanh) | — | «Lịch ba ngày» ghi «Cả ngày» |
| TQ-5 | `0a4bd7a` | Xong | `git grep` sạch, `tsc` sạch, Playwright P21, Câu chuyện 5 (xanh) | — | Giữ «tên các bộ thẻ» ở tab Chia sẻ vì trang chia sẻ thật sự hiện bộ thẻ |
| BD-2 | `1248a3b` | Xong | `tsc` sạch, Playwright P22 (xanh) | — | Đổi dòng phụ Bản đồ và `/graph` → `/map` |
| KT-4 | `90df730` | Xong | `tsc` sạch, Playwright P72 (xanh) | — | Biến `--code-string/number/keyword` tương phản ≥ 5.4:1 sáng, ≥ 7.2:1 tối |
| TD-6 | `f393a3c` | Xong | `E-LB-01c`, `tsc`, Playwright P66 → P73 (xanh) | — | `E-LB-01c`, `P67`, `P68`, `P70`, `P72`, `P73` xanh ngay; `P66` đỏ do `ObjectDetailDrawer` chưa gọi `onClose()` trước `router.push` (đã sửa); `P69` và `P71` đỏ do trùng selector thiếu `exact: true` (đã sửa) |
| TD-5 | `bf07db2` | Xong | `tsc` sạch, Playwright 14 ca còn đỏ (xanh hết), cả bộ 81/81 (xanh) | — | Sửa 4 lỗi (`FocusProvider`, `notes/[id]`, `TaskAdd`, `GraphScreen`/`GraphView`) + cập nhật selector `P55`, `P59`, Câu chuyện 2, Câu chuyện 4 |
| **Cuối đợt A** | — | **Xong** | Backend: `tsc` sạch, unit 164/164, e2e 226/226, `build` + `check:build` (79 đường dẫn); Frontend: `tsc` sạch, `next build` (23/23), Playwright **81/81** | — | 0 hồi quy so với điểm xuất phát 10.1 (e2e 224/226 → 226/226; Playwright 61/79 → 81/81, thêm P74, P75) |
| KT-1 | `5b63e8b` | Xong | `migrate diff` rỗng, `git grep` sạch, `tsc` hai phía, unit 164/164, full e2e 226/226, `build` + `check:build` (79 đường dẫn), Playwright 11/11 (`P3`, `P12d`, `P33`, `P39`, `P46`, `P47`, `P50`, `P63`, `P66`, Câu chuyện 1 & 6) | — | ERD còn 17 bảng, v7. `git grep` chỉ còn ca test kiểm từ chối giá trị cũ (`templates.spec.ts`, `api`, `notifications`, `planning`, `space-modules`) và phần sơ đồ/tài liệu cũ ở `tools/gen_diagrams.py`, `tools/gen_docs.py` |
| TG-1 | `e07e7f9` | Xong | `tsc` hai phía, unit 168/168 (`U-OC-01 → 04`), e2e `calendar` 3/3 (`E-CAL-01 → 03`), Playwright `P76`, `P48`, `P12c`, `P26`, `P32` (xanh) | — | QD-85; sửa `renderEvent` kiểm `obj?.recurrence` an toàn khi FullCalendar vẽ khung chọn tạm (`selectMirror`) |
| TG-4 | `95d791d` | Xong | `tsc` hai phía, unit 168/168, e2e `study` + `reports` 19/19 (`E-FS-01 → 03`), Playwright `P77`, `P23`, Câu chuyện 4 (xanh) | — | QD-86; migration `20261125010000_phien_tap_trung_khong_gian` (`migrate diff` rỗng), lọc cả phiên cũ chưa có `space_id` |
| TG-2 | `c97308b` | Xong | `tsc` frontend sạch, Playwright `P78`, `P23`, `P77` (xanh) | — | QD-87; dùng `hydratedUser` state để effect lưu không ghi đè trước khi đọc lại dưới StrictMode; ghi `savedEndAt` trước khi gọi API |
| TG-3 | `9f96571` | Xong | `tsc` frontend sạch, Playwright `P79`, `P23`, `P77`, `P78` (xanh) | — | Tách `FocusTargetSelect` dùng chung ở `Pomodoro` và `FocusButton`; ẩn việc xong/Mốc, xếp hạn sớm trước |
| HC-2 | `d695263` | Xong | `tsc` frontend sạch, Playwright `P80`, `P74` (xanh) | — | QD-88; `lib/quiz.ts` + `QuizTab.tsx`, không chạm lịch ôn SM-2, lối «Kiểm tra bộ này» |
| HC-3 | `1e7eef5` | Xong | `tsc` hai phía, e2e `study` 12/12, Playwright `P81`, `P74`, `P80` (xanh) | — | Menu ⋯ trên `DeckScreen` (Chuyển, Tạo bản sao mở trang mới, Xoá); làm mới cache `['study']` |
| TQ-2 | `bf3af91` | Xong | `tsc` frontend sạch, Playwright `P82`, `P56`, `P65` (xanh) | — | Tách `progressOf` vào `lib/milestones.ts`, khối Mốc Tổng quan lọc mốc mở và đếm mốc xong |
| TQ-3 | `566825a` | Xong | `tsc` frontend sạch, Playwright `P83`, `P82` (xanh) | — | Khối Việc tiếp theo ở Tổng quan thêm ô tick «Xong «…»» có Hoàn tác và nhãn «Quá hạn» |
| TQ-4 | `80e6e9b` | Xong | `tsc` frontend sạch, Playwright `P84`, `P83`, Câu chuyện 4 (xanh) | — | Khối Học tập ở Tổng quan luôn hiện khi bật dù chưa có thẻ đến hạn |
| BD-1 | `efa7558` | Xong | `tsc` frontend sạch, Playwright `P42`, `P22`, `P63` (xanh) | Test cảm ứng thật (`CV41`) | Chụm hai ngón phóng quanh điểm giữa, bỏ kéo nền khi chụm/nhấc một ngón |
| CD-4 | `23aa8bd` | Xong | `npm run build` (23/23), `curl -I /login` (5 header), Playwright `P67` (xanh) | — | QD-37 → ✅; thêm 5 header trong `next.config.js` |
| CD-1 | `7e7f8c7` | Xong | `tsc` hai phía, e2e `auth-session` + `password-reset` 13/13 (`E-AUTH-01 → 05`), Playwright `P85`, `P1` (xanh) | — | QD-32 → ✅; migration `20261125020000_phien_ban_phien_dang_nhap` (`migrate diff` rỗng), `SessionsCard` |
| CD-2 | `943f715` | Xong | `tsc` hai phía, unit 173/173, e2e 14/14, Playwright `P1`, `P85`, Câu chuyện 7 (xanh) | — | QD-89; `passwordProblem` (35 mật khẩu phổ biến) và `PasswordStrengthBar` |
| CD-3 | `3055fa8` | Xong | `tsc` hai phía, e2e `account-delete` 3/3 (`E-ACC-01 → 03`), Playwright `P86`, `P85` (xanh) | — | QD-33 → ✅; `DELETE /account`, `DeleteAccountCard`, `logout('/login?deleted=1')` |
| TN-1 | `dae88e2` | Xong | `tsc` hai phía, e2e `notifications` 19/19 (xanh) | Test mail SMTP thật | QD-90; `sendWeeklySummaries` sáng thứ Hai VN + `NotificationBell`/`NotificationItem` |
| TQ-6 | `f332280` | Xong | — (chỉ tài liệu) | Test tay `CV46 → CV55` | Bổ sung 10 ca kiểm thử tay Tổng quan, tầng ngoài, Cài đặt (gồm cả CD-1..4, TN-1) |
| **Cuối đợt B** | — | **Xong** | Backend: `tsc` sạch, unit 173/173 (22 bộ), e2e 241/241 (27 bộ), `build` + `check:build` (81 đường dẫn); Frontend: `tsc` sạch, `next build` (23/23 trang), Playwright 91/92 + sửa selector `P50` (xanh 1/1) | — | 0 hồi quy; `P50` đỏ do dòng 1012 chưa mở `⋯` («Thêm tuỳ chọn») theo `HC-3`, đã sửa selector và chạy lại `P50` xanh (`9979fb3`) |
| TG-6 | `2a142f5` | Xong | `tsc` frontend sạch, Playwright `P23`, `P77`, `P78` (xanh) | Test âm thanh thật (`CV56`) | Âm báo 880 Hz (`orbit.focus.sound`), tiêu đề «⏰ Hết giờ · …» trả lại khi quay lại tab, `Notification` nếu đã cấp quyền |
| HC-4 | `a97faba` | Xong | `tsc` frontend sạch, Playwright `P87`, `P74`, `P81` (xanh) | — | Chép `mặt trước ⇥ mặt sau`, hộp chọn sẵn khi chặn clipboard |
| BD-3 | `ea0493c` | Xong | `tsc` frontend sạch, Playwright `P88`, `P82`, `P83`, `P84` (xanh) | — | Khối «Bản đồ» luôn hiện trên Tổng quan, khớp số mục Đã nối / Chưa nối của Bản đồ |
| CD-5 | `aada355` | Xong | `tsc` hai phía, `admin.e2e-spec.ts` 26/26, Playwright `P89` & `Câu chuyện 6` (xanh) | — | `DELETE /admin/users/:id`, nhật ký `DELETE_USER` giữ email trước khi cascade xoá, hộp xác nhận nhập email |
| DC-1 | `f5f0393` | Xong | `tsc` hai phía, unit `177/177` (`U-SR-01 → 04`), e2e `search` 3/3 (`E-SR-01 → 03`), `check:build` (83 đường dẫn), Playwright `P90` (xanh) | Test trên điện thoại (`CV60`) | QD-91 (thay QD-34); lọc không dấu trong bộ nhớ, `SearchProvider` bảo vệ `[contenteditable]` |
| KT-2 | `c9ee1dc` | Xong | Kiểm cấu trúc YAML, chạy lại `search.e2e-spec.ts` cục bộ (3/3 xanh) | **Chưa chạy trên GitHub** | Chạy thật trên GitHub Actions sau khi Hoàn push; sửa `global-setup.js` bỏ `docker exec` khi `CI=true` |
| KT-3 | `62ed170` | Xong | `tsc` sạch, e2e thường bỏ qua sạch (`1 skipped`), `PERF=1` đạt 10/10 API < 2.000 ms (trung vị 9,4–164,6 ms) | — | Số liệu 2.000 mục và cấu hình máy ghi trong `plan/05_Nhat_Ky.md` |
| DC-2 | — | Bỏ | — | — | Hoàn chốt bỏ ngày 25/11 |
| **Cuối đợt C (tổng kết)** | — | **Xong 35/36** | Backend: `tsc` sạch, unit **177/177** (23 bộ), e2e **248/248** (28 bộ xanh, `perf` tự động bỏ qua khi không đặt `PERF=1`), `build` + `check:build` (**83** đường dẫn); Frontend: `tsc` sạch, `next build` (**23/23** trang), Playwright **96/96** (`--workers=1`) | Kiểm tra thật: GitHub Actions CI (`KT-2`), SMTP (`TN-1`, `CD-1`), cảm ứng (`CV41`), âm báo (`CV56`), điện thoại (`CV60`), test tay (`CV25 → CV60`) | **0 hồi quy** so với 10.1 (e2e 224/226 → 248/248; Playwright 61/79 → 96/96; thêm `P74 → P90`) |

### 10.3 Chỗ làm khác đặc tả (và vì sao)

- **TD-4:** ngoài sửa giờ của P26 sang 10:00 hôm nay, đã sửa thêm `TimeCalendar.module.css` (`.space` đổi sang `flex: 0 1 auto; max-width: 45%` và `.title` thêm `flex: 1 1 auto`), vì khi không gian có tên dài ở Lịch ngoài (chế độ Tuần), `.space { flex: none }` ép tiêu đề sự kiện ngắn về chiều rộng `0px` nên Playwright báo `hidden`.
- **TD-5:** ngoài rà sửa các selector cũ trong test (`P55`, `P59`, Câu chuyện 2, Câu chuyện 4), đã sửa 4 lỗi thật phát hiện từ trace: (1) `FocusProvider` thêm trạng thái `started` để bấm «Tạm dừng» dưới 500ms không làm `pristine` đóng mất bảng (`P23`); (2) `notes/[id]/page.tsx` giữ `<Skeleton>` khi `scopeId !== ownSpaceId` trong lúc `router.replace` gắn `?space=` để không remount `HomeShell` → `SpaceShell` giữa lúc thao tác (`P3`, `P13`, `P39`, `P41`, `P46`); (3) `TaskAdd` hoãn thu gọn `variant="row"` 150ms khi rời ô để thao tác bấm dòng việc bên dưới không trượt giữa `mousedown` và `mouseup` (`P35`, `P65`); (4) `GraphScreen`/`GraphView` giữ sẵn `scope`/`selectedId` từ `?from=` và đo khung thực trong `fitSignal` (kèm đọc `v` mới nhất trong effect dịch `selectedId`) để các nút vừa khung có bảng bên phải (`P42`, `P63`).
- **HC-3:** commit phụ `9979fb3` cập nhật selector dòng 1012 của `P50` (mở «Thêm tuỳ chọn» → `menuitem` «Xoá bộ thẻ») sau khi `HC-3` đưa nút «Xoá bộ thẻ» vào menu `⋯`.
- **TN-1:** theo chốt ngày 25/11 của Hoàn, tạo thông báo `WEEKLY_SUMMARY` trong app kèm gửi `MailService` trỏ `/reports` (môi trường dev chưa cấu hình SMTP nên `MailService` ghi log, có SMTP sẽ gửi email thật).
- **DC-2:** bỏ theo chốt ngày 25/11 của Hoàn.

### 10.4 Việc dừng giữa chừng, câu hỏi cho Hoàn hoặc Claude

- **Đã hoàn tất 35/36 mục** trước đóng băng trên nhánh `bo-cum-truong-hoc` (chưa push): Đợt A **11/11**, Đợt B **17/17**, Đợt C **7/8** (chỉ bỏ `DC-2` theo ý Hoàn). Tất cả commit đều đứng tên Hoan, không đụng `docs/README.md`, `report/README.md`, `docs/bao-cao/`, `spec/`, hay `.env`.
- **Chờ Hoàn chạy / kiểm tra thực tế và Claude kiểm lại theo mục 9:**
  1. `KT-2`: đẩy nhánh lên GitHub để kiểm chứng workflow `.github/workflows/ci.yml` chạy thật trên GitHub Actions.
  2. Mail SMTP thật (`TN-1`, `CD-1`): thử bật SMTP ở môi trường triển khai để kiểm thư «Tổng kết tuần» và thư cảnh báo «Mật khẩu Tri Hành vừa được đổi».
  3. Thiết bị thật / trình duyệt: chụm hai ngón cảm ứng trên Bản đồ (`CV41`), âm thanh báo hết giờ Web Audio và đổi tiêu đề tab khi chuyển sang tab khác (`CV56`), giao diện hộp tìm chung trên màn hình điện thoại (`CV60`), và rà lại toàn bộ kịch bản test tay `CV25 → CV60` trong `plan/13`.
  4. Claude kiểm tra từng commit theo mục 9 của tệp này và chốt với Hoàn việc push nhánh.

### 10.5 Đề xuất thêm (không tự làm)

- (Trống — đã giao đúng phạm vi 35/36 mục theo plan/16; các hướng phát triển tiếp theo giữ nguyên ở `plan/15` mục 5.)
