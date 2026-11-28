# 11 — Kế hoạch sửa đợt 2: hoàn thiện trước khi kiểm thử toàn hệ thống (bản thi công)

> **Cập nhật 21/11/2026:** đã làm **C1** (A13, L8 ở `9aade1d`; U5, U8, A7, A8, A10, A12, Q6, biến môi trường, L6 ở `3bbff05`; L7 và U3 làm trong đợt rà soát `57f9348`; U4 đã xong từ đợt hai tầng) và **C2** (`5aac5a2`, bỏ phần loop vì đã gỡ). e2e mới E-C2-01..03 chưa chạy. Còn lại C3 → C10, làm sau khi bạn test xong và chốt (plan/12 «Thứ tự làm tiếp» bước 6); rà lại từng mục trước khi làm vì nhiều dòng đã cũ (Hôm nay → Trang chủ, Đúc kết đã bỏ).

> **Cập nhật 19/11/2026:** đã tách học khỏi làm. Mọi chỗ trong file này nhắc tới khối/vòng Tri–Hành, Đúc kết, Cần học, `reflectPref`, `/loop/*` đều **bỏ** (code đã gỡ). C2 chỉ còn phần chia sẻ tệp/liên kết cho thành viên. Các mục C1 → C10 còn lại **chưa làm** (đợt bảo mật sau đợt tách). Khi làm, bỏ qua phần loop.


> **Viết ngày 13/11/2026**, đối chiếu code ở commit `3547303` (nhánh `bo-cum-truong-hoc`). Tối 13/11 đã đọc lại từng chỗ sẽ sửa: đường dẫn file, số dòng, tên trường, khoá ngoại, test đang có. Lúc đọc lại phát hiện thêm lỗi **A13**: đổi mật khẩu ở Cài đặt luôn bị API từ chối. **Chưa sửa dòng code nào.**
>
> - **Dành cho ai:** Claude dùng khi sửa code; người dùng đọc để duyệt. Đây là sổ làm việc, không phải tài liệu báo cáo.
> - **Nguồn việc:** tài liệu phân tích «Tri Hành: việc còn thiếu, chỗ cần sửa và hướng phát triển» (claude.ai), dùng lại mã A1–A12, L5–L8, U1–U10, F1–F3, Q1–Q6, D1–D5, P1–P7, T1–T7. Mã mới: A13 (lỗi đổi mật khẩu), T8 (hộp thư dev).
> - **Cách dùng:** làm lần lượt **C0 → C10**. Mỗi bước một commit, có mục **Kiểm tra**; đạt mới sang bước sau. Số dòng `Lxx` là của ngày 13/11, lệch thì tìm theo tên hàm.
> - **Giới hạn máy ảo của Claude:** không có PostgreSQL, không tải được SWC của Next.js. Claude chạy được `tsc` và unit test; `prisma generate` có thể không chạy. **e2e, Playwright, `next build` do người dùng chạy** (mục 7). Có hai mốc người dùng chạy e2e: sau C5 và sau C10.
> - **Sau khi xong:** người dùng kiểm thử toàn hệ thống theo mục 7 (bản tick nằm ở plan/08, phần 6, viết ở bước C10) và báo lỗi theo mã `M-2xx`.

---

## 1. Phạm vi

### 1.1 Làm trong đợt này

| Mã | Việc | Bước |
|---|---|---|
| A13 | Đổi mật khẩu ở Cài đặt luôn lỗi: giao diện gửi sai tên trường | C1 |
| L6 | Tệp xuất dữ liệu thêm thông tin tệp đính kèm, bình luận, các Không gian đã tham gia | C1 |
| L7, U10 | Sửa liên kết `/profile`, `/reports#duc-ket` (có chuyển hướng nhưng không tới đúng tab) và chữ «Báo cáo tuần» | C1 |
| L8, U6 | Một tên «Tri Hành» ở thư, lịch `.ics`, Swagger, tên tệp xuất | C1 |
| U4 | Thanh dưới điện thoại cố định 5 ô | C1 |
| U5 | Trang 404 và trang lỗi | C1 |
| U8 | Cùng tên mục trên điện thoại và máy tính | C1 |
| A7 | Giới hạn độ dài mật khẩu, tên, ảnh đại diện | C1 |
| A8 | Bỏ ảnh đại diện mặc định gọi `dicebear.com`; xoá được ảnh đại diện | C1 (dọn dữ liệu cũ ở migration C4) |
| A10 | Tắt Swagger ở production | C1 |
| A12 | Chỉ nhận địa chỉ đăng ký thông báo đẩy của dịch vụ đẩy đã biết | C1 |
| Q6 | Seed đọc tài khoản admin từ biến môi trường, không chạy ở production | C1 |
| — | `.env.example` bỏ giá trị thật và `JWT_REFRESH_EXPIRES_IN`; `.env.prod.example` đủ biến | C1 |
| L5 | Thành viên Không gian chung xem được tệp, liên kết, khối Tri–Hành của mục người khác; Biên tập viên thêm được tệp (QD-39) | C2 |
| A2 | Đổi hoặc đặt lại mật khẩu thì phiên cũ hết hiệu lực; nút «Đăng xuất khỏi mọi thiết bị» | C3 |
| A9 | Thư báo khi mật khẩu vừa được đổi | C3 |
| A11 | Chặn mật khẩu quá phổ biến; thanh độ mạnh mật khẩu | C3 |
| A1 | Xác thực email khi đăng ký (QD-31) | C4 |
| T8 | Hộp thư dev: chưa có SMTP thì thư được ghi ra thư mục, Playwright và người kiểm thử đọc được | C4 |
| A3, Q3 | Người dùng tự xoá tài khoản; quản trị viên xoá tài khoản | C5 |
| Q1 | Lý do khoá tài khoản, gửi thư khi khoá và mở khoá | C6 |
| Q2 | Quản trị viên gửi link đặt lại mật khẩu | C6 |
| Q5 | Ô «Tình trạng hệ thống» ở trang Quản trị | C6 |
| F1 | Tìm không dấu | C7 |
| U3 | Một hộp tạo mục («＋ Thêm») cho cả Lịch và Kanban | C8 |
| U1 | Hộp «Thuật ngữ» | C8 |
| D2 | Tải lại dữ liệu khi quay lại tab | C8 |
| A6 | Header bảo mật cho frontend | C8 |
| F3 | Thùng rác tự dọn sau 30 ngày | C8 |
| P2 | Seed thêm người dùng thứ hai và Không gian chung | C9 |
| T6 | GitHub Actions chạy test | C9 |

### 1.2 Không làm trong đợt này

| Mã | Lý do | Ghi ở |
|---|---|---|
| U2 khung chi tiết gọn hơn | Sửa lớn ở `ObjectDetailDrawer.tsx` (1.221 dòng), dễ vỡ test giao diện | Hướng phát triển; làm sau bảo vệ nếu còn thời gian |
| U9 danh sách làm quen 4 bước | Cần API đếm tiến độ riêng; giá trị thấp hơn các việc trên | Kho ý tưởng |
| U7 chỗ đặt đồng hồ Tập trung | Đang chạy ở trang Ôn tập và gắn được với một việc; chỉ cần ghi rõ trong docs/14 | C10 |
| D1 phát hiện xung đột khi hai người cùng sửa | Phải sửa luồng tự lưu của ghi chú, rủi ro mất chữ | Hướng phát triển (docs/12 đã ghi) |
| D5 dùng khi mất mạng | Lớn | Hướng phát triển |
| Q4 nhật ký bảo mật | Cần bảng mới, màn hình mới | Hướng phát triển |
| Thành viên tạo liên kết, đúc kết, thẻ ôn trên mục người khác | Giữ của riêng chủ mục (VR7); đợt này chỉ ẩn nút đang hiện mà bấm thì lỗi | — |
| A4, A5 | Chỉ giải thích khi bảo vệ (docs/12) | — |
| T3 đo hiệu năng, P3 HTTPS công khai | Tuỳ chọn ở C9 nếu còn thời gian | C9 |
| T4 khảo sát SUS, T5 test tay, P1 chạy migration | Người dùng làm | Mục 7 |

---

## 2. Quyết định mới

Đã ghi vào plan/02 ngày 13/11 với trạng thái 🟨 (chốt tạm vì người dùng giao cho Claude quyết). Làm xong bước nào thì đổi quyết định tương ứng thành ✅ (C10).

**QD-31 — Xác thực email kiểu «mềm».** Đăng ký xong vẫn dùng app ngay; hệ thống gửi thư có liên kết xác thực, hạn 24 giờ. Tài khoản chưa xác thực:
- không thấy lời mời ở Hôm nay (`GET /invites/mine` trả rỗng) và không bấm «Chấp nhận» được (nhận theo `inviteId` trả 403);
- vẫn nhận được lời mời khi mở đúng liên kết mời (có mã): liên kết chỉ tới hộp thư người được mời, hoặc do chủ Không gian tự đưa;
- không nhận thông báo trong app «Lời mời vào Không gian chung», để không lộ tên Không gian cho người đăng ký trước bằng email của người khác.

Đặt lại mật khẩu thành công thì coi như đã xác thực, vì liên kết đặt lại cũng gửi tới hộp thư đó. Tài khoản có trước bản này coi như đã xác thực. Lý do: chặn đúng rủi ro «đăng ký trước bằng email người khác để nhận lời mời của họ» mà không làm khó người mới; các ca Playwright nhận lời mời bằng liên kết vẫn chạy; demo không cần SMTP.

**QD-32 — Thu hồi phiên bằng số phiên bản trong token.** Bảng `users` thêm `token_version`; JWT mang `tv`. Đổi mật khẩu: tăng `tv`, cấp token mới cho máy đang dùng, máy khác bị đăng xuất. Đặt lại mật khẩu và «Đăng xuất khỏi mọi thiết bị»: tăng `tv`, mọi máy bị đăng xuất. Vẫn chỉ có access token như QD-15; refresh token cùng cookie `HttpOnly` để hướng phát triển. Lý do: một cột, một phép so sánh trong `JwtStrategy`, vốn đã đọc bảng `users` ở mỗi request.

**QD-33 — Xoá tài khoản là xoá hẳn.** Người dùng nhập lại mật khẩu để xoá; dữ liệu và tệp xoá ngay, không có thời gian chờ.
- Không gian chung do người đó tạo bị xoá theo; thành viên giữ các mục của mình.
- Bình luận và hoạt động của người đó ở Không gian người khác cũng mất (khoá ngoại `Cascade`); việc của người khác giao cho người đó thì thành chưa giao (`SetNull`).
- Tài khoản quản trị không tự xoá được. Quản trị viên xoá được tài khoản thường, có nhật ký ghi email (bản ghi người dùng không còn).

Lý do: đơn giản, đáp ứng quyền yêu cầu xoá dữ liệu (Luật 91/2025/QH15); giao diện khuyên tải dữ liệu trước khi xoá.

**QD-34 — Tìm không dấu bằng `unaccent`.** Bật extension `unaccent` của PostgreSQL; tìm bằng một truy vấn lấy id so khớp `unaccent(lower(...))`, rồi đưa danh sách id vào bộ lọc Prisma. Không thêm cột, không thêm trigger. Lý do: dữ liệu mỗi người nhỏ; thêm cột chữ không dấu thì phản hồi API nặng gấp đôi vì Prisma 5.10 chưa có `omit`.

**QD-35 — Một hộp tạo mục.** Lịch và Kanban mở hộp «＋ Thêm» với ngày hoặc cột điền sẵn; xoá `CreateObjectModal`.

**QD-36 — Thùng rác tự dọn sau 30 ngày.** Cron mỗi ngày lúc 00:30 giờ Việt Nam xoá vĩnh viễn các mục nằm trong Thùng rác quá 30 ngày, kèm tệp đính kèm.

**QD-37 — Header bảo mật cho frontend, chưa giới hạn script.** Thêm `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP gồm `frame-ancestors`, `base-uri`, `form-action`. Chưa đặt `script-src` vì Next.js chèn script nội tuyến; CSP có nonce để hướng phát triển.

**QD-38 — Một tên sản phẩm «Tri Hành».** Mọi chỗ người dùng thấy đều dùng «Tri Hành»; backend lấy từ `src/common/brand.ts`. Mã định dạng trong tệp xuất (`study-work-manager-export`) giữ nguyên để tệp cũ vẫn nhận ra được.

**QD-39 — Quyền với tệp đính kèm trong Không gian chung.** Người xem (VIEWER) xem và tải tệp. Biên tập viên (EDITOR) thêm tệp, xoá tệp do mình tải lên. Chủ mục xoá được mọi tệp trên mục của mình. Dung lượng 200 MB tính cho người tải lên, như hiện nay. Lý do: theo đúng cách đã chia quyền sửa mục (`canEdit`); giao diện hiện đã ẩn nút tải lên khi `canEdit` là false.

---

## 3. Giữ nguyên, không làm vỡ

- Không đổi tên hay bỏ trường trong phản hồi API đang có; chỉ thêm trường. Ngoại lệ có chủ đích: tệp xuất lên `version: 2`.
- Toàn bộ ca e2e hiện có (244 khối `it` ngày 13/11) phải xanh sau mỗi bước, trừ ca đổi hành vi có chủ đích (ghi rõ ở bước đó).
- Khoá tạm 15 phút sau 5 lần sai; câu báo khi đăng nhập sai và khi quên mật khẩu giống nhau dù email có hay không: giữ nguyên.
- Không gửi thêm dữ liệu cá nhân ra dịch vụ ngoài.
- Các luật VR1–VR9 ở spec/06: việc cá nhân vẫn cá nhân (thẻ ôn, nhật ký đúc kết, thông báo).

---

## 4. Các bước thi công

### C0 — Điểm khôi phục

1. `git status` sạch. Gắn tag `truoc-dot-sua-2` tại HEAD.
2. Làm tiếp trên nhánh `bo-cum-truong-hoc`: người dùng chưa push và sẽ kiểm thử một lần cho cả hai đợt. Người dùng muốn tách thì tạo nhánh `dot-sua-2` từ đây.
3. Kiểm plan/02 đã có QD-31 → QD-39, plan/README đã có dòng 06 → 11 (ghi ngày 13/11).
4. Ghi mốc: frontend `npx tsc --noEmit`; backend `npx tsc --noEmit -p tsconfig.json` và `npm test`.

**Kiểm tra:** có tag; `tsc` và unit test xanh.

---

### C1 — Việc nhỏ, ít rủi ro

**A13 — đổi mật khẩu ở Cài đặt luôn lỗi** (mới phát hiện 13/11)
- Nguyên nhân: `frontend/lib/auth-context.tsx` L120 gửi `{ currentPassword, newPassword }`, còn `backend/src/auth/dto/change-password.dto.ts` nhận `oldPassword`. `ValidationPipe` bật `forbidNonWhitelisted` nên API trả 400. Chưa có test nào gọi `change-password`, cả e2e lẫn Playwright.
- Sửa: kiểu tham số thành `changePassword(data: { oldPassword: string; newPassword: string })`; `components/settings/ProfileSections.tsx` (khoảng L85) gọi `changePassword({ oldPassword: currentPassword, newPassword })`. Backend giữ tên `oldPassword` (docs/07 và Swagger đang dùng).
- Test: ca e2e và ca Playwright ở C3.

**L6 — tệp xuất dữ liệu** (`backend/src/account/account.service.ts`, hàm `exportData`)
- Thêm vào `Promise.all`:
  - `attachments`: `prisma.attachment.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id, objectId, fileName, mime, sizeBytes, createdAt } })` (không xuất `storageKey`, `sha256`, không kèm nội dung tệp).
  - `comments`: `prisma.comment.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id, objectId, content, createdAt, editedAt, deletedAt } })`.
  - `memberships`: `prisma.spaceMember.findMany({ where: { userId }, select: { spaceId, role, joinedAt, space: { select: { name: true } } } })`.
- `counts` thêm `attachments`, `comments`, `memberships`. `EXPORT_FORMAT_VERSION` 1 → 2.
- Tên tệp `tri-hanh-export-${day}.json` ở hai chỗ: `account.controller.ts` L19 (header tải về) và `frontend/components/notifications/DataExportCard.tsx` L27 (giao diện tự đặt tên khi lưu).
- Test `test/account-export.e2e-spec.ts`: L52 (mẫu tên tệp), L55 (`version` 2), L57 và L70 (`counts` thêm ba khoá); thêm kỳ vọng cho ba mảng mới.

**L7, U10 — liên kết và chữ cũ.** `/profile` và `/reports` đang chuyển hướng (`next.config.js`) tới `/settings` và `/reflect`, nhưng không vào đúng tab.
- `frontend/app/(dashboard)/notifications/page.tsx` L64: câu «ở trang Hồ sơ & Bảo mật» thành liên kết `Link` tới `/settings?tab=notifications`, chữ «Cài đặt → Thông báo».
- `backend/src/notifications/notifications.service.ts` L374: `href: '/reports#duc-ket'` → `'/reflect'`; L500: `${base}/profile` → `${base}/settings?tab=notifications`.
- `frontend/components/loop/ReflectionProvider.tsx` L178: toast thành `Đã để sau — xem lại ở Đúc kết → Tuần này`. Sửa câu tương ứng trong spec/03 L1.7.
- Tìm trong `backend/test` chữ `reports#duc-ket` để sửa kỳ vọng nếu có.

**L8, U6 — một tên sản phẩm**
- Tạo `backend/src/common/brand.ts`: `export const APP_NAME = 'Tri Hành'; export const APP_SLUG = 'tri-hanh';`
- Thay «Study & Work» ở:
  - `auth/auth.service.ts` L216: tiêu đề thư đặt lại mật khẩu;
  - `mail/mail.service.ts` L40: người gửi mặc định `${APP_NAME} <no-reply@localhost>`;
  - `calendar/calendar.service.ts` L82: tên lịch;
  - `calendar/ics.ts` L54: `PRODID:-//Tri Hanh//VI` (chỉ chữ ASCII);
  - `main.ts` L39: tiêu đề Swagger `${APP_NAME} API`;
  - `.env.prod.example` L24: `MAIL_FROM`.
- `calendar/ics.spec.ts` L28 tự truyền tên lịch nên không vỡ; có kiểm `PRODID` thì sửa theo.

**U4 — thanh dưới điện thoại** (`frontend/components/layout/MobileNav.tsx`, 47 dòng)
- Bỏ `useStudyStats`, `visibleNav`, `studyItem`, `study` (L9–L10, L18–L20) và icon `GraduationCap`.
- Năm ô cố định: Hôm nay (đang ở một Không gian thì «Tổng quan»), Việc, nút ＋, Ghi chú, Đúc kết (`/reflect`). Ôn tập, Cần học vẫn vào được từ menu ☰.

**U5 — trang 404 và trang lỗi** (hiện chưa có tệp nào)
- `frontend/app/not-found.tsx`: tiêu đề «Không tìm thấy trang», một câu giải thích, nút «Về Hôm nay» (`href="/"`).
- `frontend/app/(dashboard)/error.tsx` (`'use client'`, nhận `{ error, reset }`): «Đã có lỗi», nút «Thử lại» gọi `reset()`, nút «Về Hôm nay». Nằm trong layout `(dashboard)` nên vẫn còn thanh bên.
- `frontend/app/error.tsx`: như trên, cho các trang ngoài `(dashboard)`.

**U8 — cùng tên mục.** Thanh bên máy tính đã ghi «Cài đặt», «Quản trị»; menu của `Header` (chỉ hiện trên điện thoại và máy tính bảng) còn tên cũ.
- `frontend/components/layout/Header.tsx` L168 «Hồ sơ & Bảo mật» → «Cài đặt»; L180 «Khu vực Quản trị» → «Quản trị».
- `components/settings/ProfileSections.tsx` L110 → «Cài đặt»; `app/(dashboard)/admin/page.tsx` L342 → «Quản trị».

**A7 — giới hạn độ dài** (`backend/src/auth/dto/`)
- `register.dto.ts`: `password` thêm `@MaxLength(72, { message: 'Mật khẩu tối đa 72 ký tự' })`; `fullName` thêm `@MaxLength(100)` (cột là `VarChar(100)`); `avatarUrl` thêm `@IsUrl({ protocols: ['https'], require_protocol: true })` và `@MaxLength(500)`.
- `update-profile.dto.ts`: `avatarUrl` như trên, kèm `@ValidateIf((o) => o.avatarUrl !== '')` để chuỗi rỗng dùng cho việc xoá ảnh.
- `change-password.dto.ts` (`newPassword`), `password-reset.dto.ts` (`newPassword`): thêm `@MaxLength(72)`. Giới hạn 72 byte của bcrypt kiểm thêm ở C3.

**A8 — ảnh đại diện**
- `auth.service.ts` L49: `avatarUrl: dto.avatarUrl || null`. `prisma/seed.ts` L32, L50: bỏ hai ảnh dicebear.
- `updateProfile`: `avatarUrl === ''` thì lưu `null`.
- `ProfileSections.tsx` L54 đang gửi `avatarUrl.trim() || undefined` nên không xoá được ảnh: đổi thành gửi `avatarUrl.trim()` (chuỗi rỗng là xoá). Không có ảnh thì L127–129 đã hiện chữ cái đầu; thanh bên luôn hiện chữ cái đầu.
- Dọn dữ liệu cũ: câu `UPDATE` trong migration C4.

**A10 — Swagger** (`backend/src/main.ts`, khối từ L37)
- Bọc khối Swagger trong `if (process.env.NODE_ENV !== 'production' || process.env.SWAGGER === '1')`. Ảnh Docker đặt `NODE_ENV=production` nên mặc định tắt.
- `docker-compose.prod.yml`: sửa chú thích L4 (đang ghi Swagger ở `/api/docs`), thêm `SWAGGER: ${SWAGGER:-}` vào `environment` của backend.

**A12 — địa chỉ đăng ký thông báo đẩy**
- Tạo `backend/src/push/push-endpoint.ts` (hàm thuần) `isAllowedPushEndpoint(url: string): boolean`. Nhận khi giao thức `https:` và host là `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`, hoặc kết thúc bằng `.notify.windows.com`, `.push.apple.com`.
- `push.service.ts` hàm `subscribe` (L44): không nhận thì `BadRequestException('Địa chỉ đăng ký không thuộc dịch vụ thông báo đẩy được hỗ trợ')`.
- Unit test `push-endpoint.spec.ts`:
  - nhận 4 host hợp lệ;
  - từ chối `http://…`, `https://10.0.0.5/x`, `https://169.254.169.254/`, `https://localhost/`, `https://fcm.googleapis.com.evil.com/`, `https://evil.com/fcm.googleapis.com`.
- e2e `test/extras-b.e2e-spec.ts`: L279 hàm `sub()` đổi `https://push.example.com/${n}` thành `https://fcm.googleapis.com/fcm/send/${n}` (web-push đã được mock, không gọi mạng); sau L285 thêm ca 400 với `https://10.0.0.5/x`.

**Q6 — tài khoản admin của seed** (`backend/prisma/seed.ts` L39–54)
- Ảnh Docker production bỏ `ts-node` (devDependency, `npm prune --omit=dev`) nên không chạy seed được; docs/11 L86 cũng dặn không seed máy chủ thật. Vì vậy chỉ cần:
  - email lấy `process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com'`, mật khẩu lấy `process.env.SEED_ADMIN_PASSWORD ?? 'Admin12345!'`;
  - đầu hàm `main`: `NODE_ENV=production` thì in cảnh báo và dừng.
- Hai biến chỉ thêm vào `backend/.env.example` (để trống, có chú thích); không cần thêm vào bản prod.

**Biến môi trường**
- `backend/.env.example`:
  - `JWT_SECRET` đổi thành chuỗi giữ chỗ (`doi-thanh-chuoi-ngau-nhien-32-byte`) kèm chú thích `openssl rand -hex 32`;
  - xoá `JWT_REFRESH_EXPIRES_IN` (đã kiểm: không chỗ nào dùng);
  - thêm `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SWAGGER` (để trống); `MAIL_OUTBOX_DIR` thêm ở C4.
- `.env.prod.example`: thêm `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_DAILY_LIMIT`, `SWAGGER`, đều để trống, có chú thích. `docker-compose.prod.yml` đã truyền sẵn các biến VAPID và AI vào backend.

**Kiểm tra C1:** backend `tsc` và unit test xanh; frontend `tsc` xanh. Commit «Sửa nhỏ: đổi mật khẩu, tên sản phẩm, liên kết cũ, xuất dữ liệu, thanh điện thoại, trang lỗi».

---

### C2 — Thành viên xem được tệp, liên kết, khối Tri–Hành (L5, QD-39)

Luật áp dụng: VR1 (thấy mục trong Không gian mình tham gia), VR6 (không thấy liên kết tới mục mình không được xem), VR7 (đúc kết, thẻ ôn vẫn của riêng chủ mục).

**Quyền chung** (`backend/src/collab/access.service.ts` hàm `objectAccess` L69)
- `base` thêm `lifecycle` (đã có trong `select`, chỉ chưa trả ra).

**Tệp đính kèm** (`backend/src/attachments/`)
- `attachments.module.ts`: `imports: [CollabCoreModule]`. Service nhận thêm `AccessService`.
- Thay `ownedObject` (L23) bằng `access(userId, objectId, need: 'view' | 'edit')`: gọi `objectAccess`; nếu null, hoặc cần sửa mà `canEdit` false, thì 404 «Không tìm thấy mục».
- `upload` (L29): `access(…, 'edit')`; mục ở Thùng rác vẫn 400. Dung lượng giữ cách tính theo người tải lên (`where: { userId }`); `storageKey` vẫn là `${userId}/…`.
- `list` (L63): `access(…, 'view')`; lấy mọi tệp của mục; mỗi dòng thêm `canDelete: a.userId === userId || acc.isOwner`.
- `open` (L70): tìm tệp theo `id` (bỏ điều kiện `userId`), rồi `access(userId, a.objectId, 'view')`. Giữ kiểm tra đường dẫn L73–74.
- `remove` (L79): tìm theo `id`, `access(…, 'view')`; chỉ người tải lên hoặc chủ mục được xoá, người khác nhận 404.
- `keysOfObjects` (L88): nhánh `trashedOf` đổi thành `{ object: { userId: trashedOf, lifecycle: TRASH } }`. Từ nay có tệp do thành viên tải lên mục của chủ; lọc theo người tải lên sẽ bỏ sót tệp đó khi chủ dọn Thùng rác (`objects.service.ts` L644).
- Frontend:
  - `lib/extras-api.ts` L17 `AttachmentItem` thêm `canDelete: boolean`;
  - `components/objects/AttachmentsSection.tsx` L97: nút xoá chỉ hiện khi `!readOnly && f.canDelete`;
  - nút tải lên giữ điều kiện `!readOnly`: khung chi tiết truyền `readOnly` là «Thùng rác hoặc `canEdit === false`», đúng với QD-39.

**Liên kết** (`backend/src/relation/relations.service.ts` hàm `findByObjectId` L107; `relations.module.ts` thêm `imports: [CollabCoreModule]`)
- Thay `findFirst({ where: { id: objectId, userId } })` bằng `objectAccess`; không có quyền thì 404.
- Sau khi lấy `outgoing`, `incoming`: gom id mục ở đầu kia, lọc các id người xem được thấy:
  ```ts
  prisma.object.findMany({ where: { id: { in: ids }, deletedAt: null, OR: [
    { userId },
    { lifecycle: 'ACTIVE', spaceObjects: { some: { space: { OR: [{ userId }, { members: { some: { userId } } }] } } } },
  ] }, select: { id: true } })
  ```
  Bỏ các liên kết có đầu kia không nằm trong tập này. Áp cho cả chủ mục (an toàn, rẻ). Phản hồi giữ dạng `{ objectId, outgoing, incoming }`.
- Tạo liên kết (`create` L25) giữ chỉ chủ của cả hai mục. Frontend `components/objects/ObjectDetailDrawer.tsx` L1003–1008: nút «Thêm liên kết» (đang hiện cho mọi người, bấm thì lỗi) chỉ hiện khi `object.isOwner !== false`; nút gỡ từng liên kết trong cùng khối cũng vậy.

**Khối Vòng Tri–Hành** (`backend/src/loop/loop-query.service.ts` hàm `objectInfo` L48)
- Không phải chủ mục: gọi `this.access.objectAccess(userId, id)`; có quyền xem thì trả `{ objectId, type, restricted: true }`, không có thì 404. Chủ mục giữ nguyên.
- Frontend:
  - `lib/loop-api.ts` L72 `LoopObjectInfo` thêm `restricted?: boolean`;
  - `components/loop/LoopSection.tsx` L55: gặp `info.restricted` thì hiện một dòng «Đúc kết và ôn tập của mục này chỉ chủ mục xem được.» (hiện tại API trả 404 nên khối biến mất);
  - `ReflectionProvider.tsx` hàm `openFor` (L94–104): gặp `info.restricted` thì thoát, không báo lỗi.

**Test** (`test/collab.e2e-spec.ts`, dùng hàm `team()` ở L21)
1. VIEWER thấy danh sách tệp của mục chủ đặt trong Không gian chung, tải về đúng byte, không tải lên được (404). Người ngoài nhóm: 404.
2. EDITOR tải lên được; xoá được tệp của mình; xoá tệp của chủ thì 404. Chủ xoá được tệp của EDITOR.
3. Chủ chuyển mục vào Thùng rác rồi dọn: tệp do EDITOR tải lên cũng mất khỏi `UPLOAD_DIR`.
4. Liên kết của mục chủ: liên kết tới mục cùng Không gian chung thì thấy; liên kết tới ghi chú riêng của chủ thì không.
5. `GET /loop/objects/:id`: thành viên nhận `restricted: true`; chủ vẫn đủ dữ liệu.

**Kiểm tra C2:** `tsc`, unit test xanh. Commit «Không gian chung: thành viên xem tệp, liên kết; Biên tập viên thêm tệp (VR1, VR6, QD-39)».

---

### C3 — Mật khẩu và phiên đăng nhập (A2, A9, A11)

**Schema và migration**
- `User` thêm `tokenVersion Int @default(0) @map("token_version")`.
- `npx prisma migrate dev --create-only --name session_token_version` (tên tiếng Anh như các migration trước) → `ALTER TABLE "users" ADD COLUMN "token_version" INTEGER NOT NULL DEFAULT 0;`

**A2 — thu hồi phiên**
- `auth.service.ts`: `generateToken` (L246) nhận `(user: { id, email, tokenVersion })`, payload thêm `tv: user.tokenVersion`; sửa hai chỗ gọi ở `register` (L60) và `login` (L117).
- `strategies/jwt.strategy.ts`:
  - `JwtPayload` thêm `tv?: number`; `select` thêm `tokenVersion` (C4 thêm tiếp `emailVerifiedAt`);
  - sau khi kiểm `lockedAt`: `if ((payload.tv ?? 0) !== user.tokenVersion) throw new UnauthorizedException('Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.')`. Token cũ chưa có `tv` coi như 0, nên không ai bị đăng xuất khi nâng cấp;
  - trả `user` đã bỏ `tokenVersion` (`const { tokenVersion, ...safe } = user`).
- `changePassword` (L174): kiểm `dto.oldPassword` như cũ; cập nhật `passwordHash` và `tokenVersion: { increment: 1 }` trong một lệnh `update`; trả `{ message, accessToken }` với token mới.
- `resetPassword` (L228): thêm `tokenVersion: { increment: 1 }` vào lệnh `update` trong transaction.
- Endpoint mới `POST /auth/logout-all` (cần JWT, `@HttpCode(200)`): tăng `tokenVersion`, trả `{ message: 'Đã đăng xuất khỏi mọi thiết bị' }`.
- Frontend:
  - `lib/auth-context.tsx`: `changePassword` lưu `accessToken` trả về vào `localStorage` (khoá `accessToken`); thêm `logoutAll()` gọi API rồi `logout()`;
  - Cài đặt → Bảo mật: thẻ mới `components/settings/SessionsCard.tsx`, nút «Đăng xuất khỏi mọi thiết bị» có hộp xác nhận. Đặt trong `ProfileSections.tsx` sau khối «Đổi mật khẩu» (`show('security')`, L231).

**A9 — thư báo đổi mật khẩu**
- Hàm riêng `notifyPasswordChanged(user)`: gửi thư «Mật khẩu ${APP_NAME} vừa được đổi», nêu giờ đổi theo giờ Việt Nam và câu «Nếu không phải bạn, hãy dùng Quên mật khẩu ngay».
- Gọi sau `changePassword` và `resetPassword`; bọc `try/catch` để lỗi gửi thư không làm hỏng request.

**A11 — chính sách mật khẩu**
- `backend/src/auth/password-policy.ts` (hàm thuần): `passwordProblem(password, email?)` trả câu lỗi hoặc `null`:
  - dưới 8 ký tự → «Mật khẩu phải có ít nhất 8 ký tự»;
  - quá 72 byte UTF-8 (`Buffer.byteLength`) → «Mật khẩu quá dài (tối đa 72 byte)»;
  - thiếu chữ hoặc thiếu số → «Mật khẩu cần có cả chữ và số»;
  - nằm trong danh sách phổ biến (so chữ thường, khớp nguyên chuỗi) → «Mật khẩu này quá phổ biến, hãy chọn mật khẩu khác»;
  - chứa phần trước @ của email (khi phần đó dài từ 4 ký tự) → «Mật khẩu không nên chứa email».
- Danh sách `COMMON_PASSWORDS`: `12345678`, `123456789`, `1234567890`, `password`, `password1`, `password123`, `passw0rd`, `qwerty123`, `qwertyuiop`, `11111111`, `00000000`, `88888888`, `66666666`, `12341234`, `123123123`, `abc12345`, `abcd1234`, `a1234567`, `admin123`, `admin1234`, `iloveyou`, `iloveyou1`, `welcome1`, `letmein1`, `1q2w3e4r`, `1qaz2wsx`, `zaq12wsx`, `matkhau`, `matkhau1`, `matkhau123`, `anhyeuem`, `anhyeuem1`, `yeuem123`, `vietnam1`, `vietnam123`.
- Dùng trong `register`, `changePassword`, `resetPassword` (ném `BadRequestException`).
- Unit test `password-policy.spec.ts`: mỗi luật một ca; `Password123!` (mật khẩu của seed và mọi test) hợp lệ.
- Đã kiểm mật khẩu trong test: backend dùng `Password123!`, `1234567` (ca «quá ngắn»), `sai-mat-khau` (ca «sai mật khẩu»); Playwright dùng `Password123!`. Không phải sửa test nào.
- Frontend `lib/password-strength.ts` (hàm thuần): điểm 0–3, nhãn Yếu / Khá / Mạnh, cùng luật cơ bản với backend. Hiện thanh dưới ô mật khẩu ở trang đăng ký, đặt lại mật khẩu, đổi mật khẩu; câu gợi ý ở trang đăng ký thành «Ít nhất 8 ký tự, có cả chữ và số».

**Test**
- File mới `test/auth-session.e2e-spec.ts` (hiện chưa có e2e nào gọi `me`, `profile`, `change-password`):
  1. Đổi mật khẩu với `oldPassword` đúng: 200, có `accessToken` mới; token cũ gọi `/auth/me` ra 401, token mới ra 200; đăng nhập bằng mật khẩu mới được.
  2. Sai `oldPassword`: 400. Gửi trường lạ `currentPassword`: 400 (đúng lỗi A13).
  3. Đặt lại mật khẩu (lấy token từ thư giả, như `test/password-reset.e2e-spec.ts`): mọi token cũ ra 401.
  4. `POST /auth/logout-all`: token cũ ra 401.
  5. Đăng ký với `12345678` hoặc `matkhau123`: 400 kèm đúng câu lỗi.
  6. Có thư «vừa được đổi»: thay `MailService` bằng `overrideProvider(MailService).useValue(mail)` như `test/extras-b.e2e-spec.ts` L26–37.
- Playwright (`frontend/e2e/tri-hanh.spec.ts`): ca mới «Cài đặt → Bảo mật → đổi mật khẩu → đăng xuất → đăng nhập bằng mật khẩu mới». Ca này bắt được lỗi kiểu A13.

**Kiểm tra C3:** `tsc`, unit test xanh. Commit «Phiên đăng nhập: đổi mật khẩu thì đăng xuất máy khác; chính sách mật khẩu».

---

### C4 — Xác thực email (A1, T8)

**Schema và migration `email_verification`**
- `User` thêm `emailVerifiedAt DateTime? @map("email_verified_at") @db.Timestamptz` và quan hệ `emailVerifications EmailVerification[]`.
- Model mới, theo đúng mẫu `PasswordReset`:
  ```prisma
  model EmailVerification {
    id        String    @id @default(uuid()) @db.Uuid
    userId    String    @map("user_id") @db.Uuid
    tokenHash String    @unique @map("token_hash") @db.VarChar(64)
    expiresAt DateTime  @map("expires_at") @db.Timestamptz
    usedAt    DateTime? @map("used_at") @db.Timestamptz
    createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz

    user User @relation(fields: [userId], references: [id], onDelete: Cascade)

    @@index([userId])
    @@map("email_verifications")
  }
  ```
- Thêm tay vào cuối `migration.sql`:
  ```sql
  -- Tài khoản có trước bản này coi như đã xác thực (QD-31)
  UPDATE "users" SET "email_verified_at" = "created_at" WHERE "email_verified_at" IS NULL;
  -- A8: bỏ ảnh đại diện mặc định gọi dịch vụ ngoài
  UPDATE "users" SET "avatar_url" = NULL WHERE "avatar_url" LIKE 'https://api.dicebear.com/%';
  ```

**T8 — hộp thư dev** (`backend/src/mail/mail.service.ts`, nhánh chưa cấu hình SMTP ở L35)
- Ngoài ghi log như cũ: khi `MAIL_OUTBOX_DIR` có giá trị và `NODE_ENV` khác `production`, ghi mỗi thư thành một tệp `${Date.now()}-${6 ký tự ngẫu nhiên}.json` gồm `{ to, subject, text, at }`. Lỗi ghi tệp chỉ ghi log.
- `backend/.env.example` thêm `MAIL_OUTBOX_DIR=./tmp/mail` kèm chú thích; `.gitignore` thêm `backend/tmp/` (mục NESTJS, L35).
- Unit test: `MAIL_OUTBOX_DIR` trỏ vào thư mục tạm thì có tệp; `NODE_ENV=production` thì không.

**Backend xác thực** (`auth.service.ts`, `auth.controller.ts`, `dto/verify-email.dto.ts`)
- `issueVerification(user)`:
  - đánh dấu đã dùng mọi token cũ chưa dùng;
  - tạo token `randomBytes(32).toString('hex')`, lưu bản băm bằng `hashToken` (L18), hạn 24 giờ (`VERIFY_TOKEN_HOURS = 24`);
  - gửi thư «Xác thực email ${APP_NAME}» kèm `${APP_URL}/verify-email?token=...`.
- `register`: tạo người dùng xong thì gọi `issueVerification`; lỗi gửi thư chỉ ghi log.
- `verifyEmail(token)`: tìm theo bản băm; không có, đã dùng hoặc hết hạn thì 400 «Liên kết xác thực không hợp lệ hoặc đã hết hạn». Hợp lệ thì trong một transaction đặt `emailVerifiedAt = now` (nếu chưa có) và đánh dấu mọi token của người đó đã dùng.
- `resendVerification(userId)`: đã xác thực thì 400 «Email đã được xác thực»; chưa thì `issueVerification`.
- `resetPassword`: lệnh `update` thêm `emailVerifiedAt` bằng giờ hiện tại khi đang rỗng (QD-31). Đọc `emailVerifiedAt` của bản ghi trước, vì Prisma không có «chỉ đặt khi rỗng».
- Endpoint:
  - `POST /auth/verify-email { token }`: công khai, `@Throttle` với `AUTH_LIMIT` như các API đăng nhập (`auth.controller.ts` L13);
  - `POST /auth/resend-verification`: cần JWT, `@Throttle({ default: { limit: 3, ttl: 60000 } })`.
- Thêm `emailVerifiedAt: true` vào bốn chỗ `select` trả người dùng: `register` (L51), `safeUser` của `login` (L108), `getProfile` (L129), `updateProfile` (L161); và `select` của `JwtStrategy`.

**Lời mời** (`backend/src/collab/collab.service.ts`)
- `invite` (L87): thông báo trong app cho `target` (L108–117) chỉ tạo khi `target` đã xác thực; `findFirst` tìm `target` (L91) lấy thêm `emailVerifiedAt`. Thư mời vẫn gửi như cũ.
- `myInvites` (L135): người dùng chưa xác thực thì trả `[]`.
- `accept` (L145): chưa xác thực mà nhận theo `inviteId` thì `ForbiddenException('Hãy xác thực email trước khi nhận lời mời')`. Nhận theo `token` thì vẫn cho (QD-31).

**Frontend**
- `app/verify-email/page.tsx` (trang công khai, ngoài `(dashboard)`): đọc `token` trên địa chỉ, gọi API, hiện đang kiểm / thành công / lỗi, nút «Mở ứng dụng». Đang đăng nhập thì gọi `refreshUser()` để tải lại `/auth/me`.
- `components/today/VerifyEmailBanner.tsx`: chèn vào `TodayScreen.tsx` trong `styles.stack` (L65), trước `OnboardingCard`, khi `user.emailVerifiedAt` rỗng. Nội dung: «Xác thực email để nhận lời mời cùng làm. Thư đã gửi tới {email}.» và nút «Gửi lại».
- `lib/auth-context.tsx`: kiểu `User` (L11) thêm `emailVerifiedAt?: string | null`.
- Cài đặt → Tài khoản: dòng trạng thái «Đã xác thực», hoặc «Chưa xác thực · Gửi lại thư».

**Seed:** mọi người dùng mẫu có `emailVerifiedAt: new Date()`.

**Test backend**
- `test/loop-helpers.ts` hàm `newUser` (L27): sau khi đăng ký, đặt `emailVerifiedAt` qua `app.get(PrismaService)` (cần import `PrismaService`). Tham số thứ hai `{ verified = true } = {}` để tắt khi cần. Chỉ `collab` và `space-modules` dùng lời mời, cả hai đều đi qua helper này; các file tự gọi `/auth/register` không dùng lời mời.
- File mới `test/email-verify.e2e-spec.ts`, thay `MailService` như extras-b:
  1. Đăng ký thì có thư chứa liên kết; `/auth/me` có `emailVerifiedAt: null`.
  2. Gửi token đúng thì 200; `/auth/me` có ngày xác thực.
  3. Dùng lại token: 400. Token sai: 400. Token hết hạn (sửa `expiresAt` về quá khứ): 400.
  4. Đã xác thực mà gửi lại thư: 400.
  5. Chưa xác thực: `GET /invites/mine` trả `[]`, không có thông báo «Lời mời vào Không gian chung»; `POST /invites/accept { inviteId }` ra 403; `POST /invites/accept { token }` ra 201 (hoặc 200, theo controller).
  6. Đặt lại mật khẩu xong thì `emailVerifiedAt` có giá trị.

**Test Playwright** (backend phải chạy với `MAIL_OUTBOX_DIR`)
- `frontend/e2e/helpers.ts`:
  - `latestMail(email, subjectPart)` đọc thư mục `process.env.E2E_MAIL_OUTBOX ?? '../backend/tmp/mail'`, lấy thư mới nhất đúng người nhận; không thấy thì báo «Hãy chạy backend với MAIL_OUTBOX_DIR»;
  - `verifyEmail(request, email)` lấy token trong thư, gọi `POST /auth/verify-email`.
- Hai ca đang dùng thẻ «Lời mời tham gia» ở Hôm nay phải xác thực trước:
  - `tri-hanh.spec.ts` ca P7 (L92–108): gọi `verifyEmail(request, guest.email)` trước `signIn`;
  - `stories.spec.ts` câu chuyện Minh và Hà (L164–187): thêm bước «Hà mở thư xác thực», tức `latestMail` rồi `page.goto` liên kết, trước bước Hà đăng nhập.
- Ca nhận lời mời bằng liên kết (`stories2.spec.ts` L224–225, `tri-hanh.spec.ts` L118, L138) không phải sửa.
- Ca mới: đăng ký → thấy banner → mở liên kết trong thư → banner biến mất.

**Kiểm tra C4:** `tsc`, unit test xanh. Trên máy người dùng: `migrate dev` chạy được; đăng ký mới thấy banner; liên kết trong `backend/tmp/mail` xác thực được. Commit «Xác thực email khi đăng ký; hộp thư dev».

---

### C5 — Xoá tài khoản (A3, Q3)

**Đã kiểm khoá ngoại:** mọi quan hệ trỏ tới `User` là `Cascade`, trừ `Object.assignee` và `AdminAuditLog.target` là `SetNull`. Xoá bản ghi `users` là đủ, không cần xoá tay bảng nào.

**Backend**
- File mới `backend/src/account/account-deletion.service.ts`, hàm `deleteUser(userId)`:
  1. Gom khoá tệp: `prisma.attachment.findMany({ where: { OR: [{ userId }, { object: { userId } }] }, select: { storageKey: true } })`. Gồm tệp người đó tải lên ở bất kỳ đâu, và tệp người khác tải lên mục của người đó.
  2. `prisma.user.delete({ where: { id: userId } })`.
  3. Sau khi xoá: `attachments.removeFiles(keys)`, rồi xoá thư mục `${uploadRoot()}/${userId}` bằng `fs.promises.rm(..., { recursive: true, force: true })` (`uploadRoot` ở `attachments.service.ts` L15).
- `account.module.ts`: `imports: [AttachmentsModule]`; `providers`, `exports` thêm `AccountDeletionService`.
- `account.controller.ts`: `@Delete()` tức `DELETE /account`. DTO `DeleteAccountDto { password: string }` (`@IsString`, `@MaxLength(72)`); `@Throttle` với `AUTH_LIMIT`. Repo đã có `DELETE` kèm thân JSON (`DELETE /push/subscriptions`).
  - Kiểm mật khẩu bằng `bcrypt.compare`, sai thì 400 «Mật khẩu không đúng».
  - Tài khoản quản trị thì 400 «Tài khoản quản trị không tự xoá được».
  - Thành công trả `{ message: 'Đã xoá tài khoản và toàn bộ dữ liệu' }`.
- Quản trị: `DELETE /admin/users/:id`.
  - Không xoá chính mình, không xoá admin khác: 400.
  - Ghi nhật ký `DELETE_USER` (`detail` là email) qua `audit()` (`admin.service.ts` L176) **trước** khi xoá, vì sau đó `target_user_id` thành NULL.
  - `admin.module.ts` import `AccountModule`.

**Frontend**
- `components/ui/ConfirmDialog.tsx` thêm hai prop tuỳ chọn: `children` (nội dung chèn giữa mô tả và nút) và `confirmDisabled`. C6 dùng lại.
- Thẻ mới `components/settings/DeleteAccountCard.tsx` ở Cài đặt → Bảo mật, viền đỏ, đặt cuối:
  - Hậu quả: mọi dữ liệu và tệp bị xoá vĩnh viễn; Không gian chung bạn tạo bị xoá, thành viên giữ mục của họ; bình luận của bạn ở Không gian người khác cũng mất.
  - Liên kết «Tải dữ liệu trước» tới `/settings?tab=data`.
  - Ô mật khẩu, ô tick «Tôi hiểu sẽ mất toàn bộ dữ liệu», nút «Xoá tài khoản», rồi hộp xác nhận.
  - Xoá xong: xoá phiên, chuyển `/login?deleted=1`. Trang đăng nhập (đang đọc `expired` ở L29) đọc thêm `deleted` và hiện «Tài khoản đã được xoá».
- Trang Quản trị (`app/(dashboard)/admin/page.tsx`, ô thao tác L114–120): thêm nút «Xoá» cho tài khoản thường (không phải mình, không phải admin). Hộp xác nhận bắt gõ lại email, nút xác nhận bị khoá tới khi gõ đúng. `lib/admin-api.ts` thêm `deleteUser(id)`.

**Test**
- File mới `test/account-delete.e2e-spec.ts`:
  1. Sai mật khẩu: 400, tài khoản còn.
  2. Đúng mật khẩu: 200; token cũ ra 401; đăng nhập lại ra 401 với câu chung.
  3. Không gian chung của người bị xoá biến mất: thành viên gọi `GET /spaces/:id` ra 404; mục riêng của thành viên vẫn còn; việc thành viên được người đó giao không còn (`Cascade` theo chủ việc).
  4. Tệp đính kèm bị xoá khỏi `UPLOAD_DIR`: cả tệp của người đó lẫn tệp thành viên tải lên mục của người đó.
  5. Admin tự xoá: 400.
- `test/admin.e2e-spec.ts`: admin xoá người dùng thường được 200, nhật ký có `DELETE_USER` kèm email; xoá admin khác ra 400; người thường gọi ra 403.

**Kiểm tra C5:** `tsc`, unit test xanh. **Mốc 1: người dùng chạy `npm run test:e2e`.** Commit «Xoá tài khoản cho người dùng và quản trị viên».

---

### C6 — Công cụ quản trị (Q1, Q2, Q5)

- **Q1 — lý do khoá** (`admin.service.ts` `setLocked` L71):
  - `PATCH /admin/users/:id/lock` nhận thân tuỳ chọn `LockUserDto { reason?: string }` (`@IsOptional`, `@MaxLength(200)`).
  - `detail` của nhật ký là `email — lý do`, cắt còn 255 ký tự (cột `VarChar(255)`).
  - Gửi thư cho người bị khoá (kèm lý do nếu có) và khi được mở khoá. `MailService` là module toàn cục nên tiêm thẳng. Lỗi gửi thư chỉ ghi log.
  - Frontend: hộp xác nhận khoá có ô «Lý do (không bắt buộc)» (dùng `children` của `ConfirmDialog`).
- **Q2 — gửi link đặt lại mật khẩu:**
  - `POST /admin/users/:id/send-reset`: tài khoản đang khoá thì 400 «Tài khoản đang bị khoá»; ngược lại gọi `authService.forgotPassword(email)` và ghi nhật ký `SEND_RESET`.
  - `admin.module.ts` import `AuthModule` (đã export `AuthService`).
  - Frontend: nút «Gửi link đặt lại» trong ô thao tác, có hộp xác nhận.
- **Q5 — tình trạng hệ thống:** `GET /admin/status` trả:
  ```json
  { "database": "ok", "mail": { "configured": true },
    "push": { "configured": false },
    "ai": { "enabled": true, "provider": "gemini", "dailyLimit": 30, "usedToday": 3 },
    "serverTime": "…", "uptimeSeconds": 1234 }
  ```
  - `database`: chạy `SELECT 1`, lỗi thì `"error"`.
  - `mail`: `MailService.isConfigured` (đã có). `push`: `PushService.isConfigured` (đã có); `admin.module.ts` import `PushModule`.
  - `ai`: thêm `AiService.overview()` trả `enabled`, `provider`, `dailyLimit`, và `usedToday` là tổng `ai_usage.count` có `dayKey = toLocalDateKey(new Date())` (cùng hàm `used()` đang dùng). `ai.module.ts` thêm `exports: [AiService]`; `admin.module.ts` import `AiModule`.
  - Không trả khoá bí mật nào.
  - Frontend: thẻ «Tình trạng hệ thống» đầu trang Quản trị, mỗi dịch vụ một dòng có chấm xanh hoặc xám.
- `lib/admin-api.ts`: `lockUser(id, reason?)`, `sendReset(id)`, `getSystemStatus()`; nhãn nhật ký (L25–26) thêm `DELETE_USER: 'Xoá tài khoản'`, `SEND_RESET: 'Gửi link đặt lại mật khẩu'`.
- **Test** (`test/admin.e2e-spec.ts`):
  1. Khoá có lý do: nhật ký chứa lý do, có thư gửi đi.
  2. `send-reset` tạo một dòng `password_resets`; nhật ký có `SEND_RESET`; tài khoản đang khoá thì 400.
  3. `status` có đủ khoá và không chứa giá trị `AI_API_KEY`.
  4. Người thường gọi ra 403.

**Kiểm tra C6:** `tsc`, unit test xanh. Commit «Quản trị: lý do khoá, gửi link đặt lại mật khẩu, tình trạng hệ thống».

---

### C7 — Tìm không dấu (F1)

- Migration `unaccent_search`: `CREATE EXTENSION IF NOT EXISTS unaccent;`. Ảnh `postgres:16-alpine` (dev và prod) và `postgres:16` (CI) đều có sẵn. Luật mặc định của `unaccent` đổi được cả «đ» thành «d».
- `backend/src/common/search.ts`: `escapeLike(term)` thoát `\`, `%`, `_`; có unit test.
- `backend/src/object/objects.service.ts` (thư mục `object`, số ít): hàm riêng `searchIds(userId: string, term: string): Promise<string[]>`, dùng `$queryRaw` với `Prisma.sql`:
  ```sql
  SELECT o.id FROM objects o
  WHERE (o.user_id = ${userId}::uuid OR EXISTS (
          SELECT 1 FROM space_objects so JOIN spaces s ON s.id = so.space_id
          WHERE so.object_id = o.id AND (s.user_id = ${userId}::uuid OR EXISTS (
            SELECT 1 FROM space_members m WHERE m.space_id = s.id AND m.user_id = ${userId}::uuid))))
    AND (unaccent(lower(o.title)) LIKE ${pattern} ESCAPE '\'
         OR unaccent(lower(coalesce(o.description, ''))) LIKE ${pattern} ESCAPE '\')
  LIMIT 2000
  ```
  - `pattern` tạo bằng SQL: `'%' || unaccent(lower(${escaped})) || '%'`.
  - Bộ lọc quyền của Prisma vẫn chạy sau đó, nên truy vấn này chỉ cần thu hẹp, không cần đúng tuyệt đối.
- `buildWhere` (L190, hàm đồng bộ) nhận thêm tham số `searchIds?: string[]`. Có tìm kiếm thì dùng `id: { in: searchIds }` thay cho khối `OR` theo `title`, `description` (L214–219). `countAll` (L232) và `findAllRaw` (L241) tính `searchIds` trước khi gọi `buildWhere`.
- `loop/loop-query.service.ts` hàm `library` (L243–246): dùng cùng `searchIds`.
- Tìm người dùng ở trang Quản trị (`admin.service.ts` `listUsers`) giữ nguyên.
- **Test** (`test/objects-list.e2e-spec.ts`):
  1. Ghi chú «Giáo trình Đồ án»: tìm `giao trinh` ra, tìm `DO AN` ra.
  2. Việc «Đường đi»: tìm `duong` ra.
  3. Tìm `50%` chỉ ra mục có đúng chữ «50%».
  4. Mục của người khác không bao giờ ra; mục trong Không gian chung mình tham gia thì ra.
  5. Header `X-Total-Count` khớp số mục tìm được.

**Kiểm tra C7:** `tsc`, unit test xanh. Commit «Tìm không dấu bằng unaccent».

---

### C8 — Giao diện và dữ liệu (U3, U1, D2, A6, F3)

**U3 — một hộp tạo mục**
- `components/capture/CaptureProvider.tsx`:
  - `CaptureOptions` (L15) thêm `status?: TaskStatus`;
  - `save()` (L145) thêm `...(type === 'TASK' && initial.status && { status: initial.status })`. `CreateObjectDto` đã nhận `status` (`backend/src/object/dto/create-object.dto.ts` L28).
- `components/screens/CalendarScreen.tsx`: `handleAddTaskOnDate` (L57) gọi `capture.open({ type: 'TASK', dueDate: localInputToIso(`${dateStr}T09:00`) ?? undefined, spaceId: selectedSpaceId })`. Giờ 09:00 giống `CreateObjectModal` (L48); `localInputToIso` ở `lib/datetime.ts`.
- `components/screens/KanbanScreen.tsx`: `handleAddTaskInColumn` (L85) gọi `capture.open({ type: 'TASK', status, spaceId: selectedSpaceId || undefined })`.
- Hai màn hình bỏ `showCreateModal`, `targetDateStr`, `createInitialStatus` và khối `<CreateObjectModal …>` (Lịch L113, Kanban L169) kèm toast riêng. Hộp «＋ Thêm» đã có toast «Đã thêm…», và `useCreateObject` đã làm mới `objects`, `kanban`, `calendar`.
- Xoá `components/objects/CreateObjectModal.tsx` (chỉ hai màn hình này dùng), cùng tệp CSS riêng nếu chỉ nó dùng.

**U1 — Thuật ngữ**
- `components/help/GlossaryDialog.tsx` liệt kê 13 khái niệm:

  | Khái niệm | Giải thích |
  |---|---|
  | Không gian | Nơi gom mọi thứ của một chủ đề (một đồ án, một khách hàng, một kỹ năng). Một mục nằm được ở nhiều Không gian |
  | Việc | Điều cần làm, có trạng thái, hạn, độ ưu tiên |
  | Ghi chú | Nội dung viết bằng Markdown; nối ghi chú khác bằng `[[Tên ghi chú]]` |
  | Sự kiện | Việc có giờ bắt đầu, như cuộc họp hay buổi học |
  | Tài liệu | Một đường dẫn tham khảo |
  | Hôm nay | Trang gợi ý nên làm gì trước, kèm lý do |
  | Áp dụng | Tạo việc từ một dòng trong ghi chú; việc nhớ nó sinh từ ghi chú nào |
  | Đúc kết | Xong việc thì ghi lại điều rút ra; bài học được chèn vào ghi chú |
  | Bài học | Đoạn đúc kết nằm trong mục «Bài học thực hành» của ghi chú |
  | Cần học | Điều phải học trước khi làm một việc; việc có thể chờ tới khi học xong |
  | Mốc | Việc lớn gom các việc con, có thanh tiến độ |
  | Ôn tập | Thẻ hỏi–đáp sinh từ dòng `Hỏi :: Đáp` trong ghi chú, hẹn ngày ôn theo SM-2 |
  | Vòng Tri–Hành | Biết (ghi chú) → làm (việc) → đúc kết → biết thêm |

- Mở từ ba chỗ:
  - `components/layout/AccountMenu.tsx` (thanh bên máy tính): mục «Thuật ngữ» trước «Đăng xuất» (L40);
  - menu của `Header.tsx` (điện thoại);
  - khối «Hướng dẫn làm quen» ở Cài đặt (`ProfileSections.tsx` L213–229).

**D2 — tải lại khi quay lại tab** (`lib/query-provider.tsx`)
- `staleTime: 30_000`, `refetchOnWindowFocus: true`. Giữ `retry: 1`.

**A6 — header bảo mật** (`frontend/next.config.js`, cạnh `redirects()`)
- Thêm `async headers()`, áp cho `source: '/(.*)'`:
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
- Không đặt `script-src`, `default-src`, `object-src` (QD-37). Bỏ `object-src` vì trang blob mở tệp PDF đính kèm (`AttachmentsSection.tsx` L37, `window.open`) thừa hưởng CSP của trang tạo ra nó. Đã kiểm: frontend không dùng `<iframe>`, `<embed>`, `<object>`.

**F3 — Thùng rác tự dọn**
- `objects.service.ts`: hằng `TRASH_RETENTION_DAYS = 30`; thêm `private readonly logger = new Logger(ObjectsService.name)` nếu chưa có.
- Hàm `purgeOldTrash(now = new Date())`:
  - mốc cắt là `now − 30 ngày`;
  - lấy id các mục `lifecycle = TRASH` có `deletedAt < mốc cắt`, gom khoá tệp bằng `keysOfObjects({ objectIds })`;
  - `deleteMany` theo các id đó, xoá tệp, ghi log số mục đã dọn.
- `@Cron('30 17 * * *', { timeZone: 'UTC' })` (00:30 giờ Việt Nam) gọi `purgeOldTrash`, bọc `try/catch` như `scheduledDigest` (`notifications.service.ts` L193).
- `app/(dashboard)/trash/page.tsx`: dòng phụ đề (L108) thêm «Mục ở đây tự xoá vĩnh viễn sau 30 ngày».
- Test e2e: hai mục trong Thùng rác, sửa `deletedAt` về 31 ngày và 29 ngày trước; gọi `app.get(ObjectsService).purgeOldTrash()`; mục 31 ngày mất cùng tệp đính kèm, mục 29 ngày còn.

**Kiểm tra C8:** frontend `tsc` xanh; không còn tệp nào import `CreateObjectModal`. Commit «Một hộp tạo mục, thuật ngữ, tải lại khi quay lại tab, header bảo mật, Thùng rác tự dọn».

---

### C9 — Dữ liệu mẫu và CI (P2, T6; T3, P3 tuỳ chọn)

**P2 — seed làm nhóm** (`backend/prisma/seed.ts`)
- Người dùng thứ hai `ban.nhom@example.com`, mật khẩu `Password123!`, tên «Nguyễn Thu Hà», đã xác thực.
- Là Biên tập viên (`SpaceMember` role `EDITOR`) của «Đồ án tốt nghiệp» (`thesisSpace`, L62); đặt `isShared: true` cho Không gian đó.
- Một việc trong Không gian đó do demo tạo, giao cho Hà (`assigneeId`), có một bình luận của Hà và một tệp đính kèm nhỏ (ghi tệp vào `UPLOAD_DIR` như `attachments.service.ts` L47–50).
- Một ghi chú của Hà nằm trong Không gian chung; hai dòng `activities` (tạo mục, bình luận).
- In thông tin đăng nhập như hai tài khoản kia.
- Seed đang dọn dữ liệu cũ của demo (L56–59) và Không gian của demo (xoá luôn thành viên). Thêm bước dọn mục, thông báo của Hà để chạy lại nhiều lần không trùng.

**T6 — GitHub Actions** (`.github/workflows/ci.yml`, repo chưa có thư mục `.github`)
- Chạy khi push và pull request.
- Job `backend`:
  - service `postgres:16` với `POSTGRES_PASSWORD` giống `docker-compose.yml`, `POSTGRES_DB=study_work_test`, cổng `5435:5432`;
  - các bước: `actions/checkout`, `actions/setup-node` (Node 20, cache npm theo `backend/package-lock.json`), `npm ci`, `npx prisma generate`, `npx tsc --noEmit -p tsconfig.json`, `npm test`, `npm run test:e2e`.
- `backend/test/global-setup.js`: thêm nhánh `if (process.env.CI)` bỏ qua hai lệnh `docker exec` (CSDL đã có nhờ `POSTGRES_DB`), chỉ chạy `npx prisma migrate deploy`. Nhánh máy phát triển giữ nguyên.
- Job `frontend`: `npm ci`, `npx tsc --noEmit`, `npm run build` (đặt `NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1`).
- Playwright không chạy trong CI (cần cả hệ thống chạy thật); ghi rõ trong docs/10.
- README thêm huy hiệu `https://github.com/hoanvukhai/study-work-manager/actions/workflows/ci.yml/badge.svg`.

**T3 (tuỳ chọn) — đo hiệu năng:** `backend/test/loop-perf.e2e-spec.ts` theo spec/07 §3 (2.000 mục, ngưỡng 200–300 ms cho 3–4 API chính), in bảng thời gian.

**P3 (tuỳ chọn) — HTTPS:** `deploy/Caddyfile` (tên miền lấy từ biến môi trường, Caddy tự cấp chứng chỉ) và `docker-compose.https.yml` chồng lên bản prod, đặt Caddy trước frontend và backend. Ghi vào docs/11 §5–6.

**Kiểm tra C9:** người dùng chạy seed hai lần không lỗi; workflow chạy xanh trên GitHub sau khi push. Commit «Seed làm nhóm; CI chạy test».

---

### C10 — Tài liệu sau khi code

- **Sinh lại:**
  - `python tools/gen_docs.py` cho docs/06 và 07; docs/10 sinh sau khi người dùng chạy đủ test.
  - `python tools/gen_diagrams.py`: trước khi chạy, thêm `email_verifications` vào nhóm `1_Tai_Khoan` trong `GROUPS`, chú thích «Mã xác thực email» trong `CAPTION`; thêm UC-41 → UC-45 vào `UC_ROWS`.
- **docs/02:** FR-AUTH-11 → 13 chuyển «đã làm»; thêm FR cho đăng xuất mọi thiết bị, chính sách mật khẩu, lý do khoá, gửi link đặt lại, tình trạng hệ thống, tìm không dấu, Thùng rác tự dọn, quyền tệp trong Không gian chung.
- **docs/03:**
  - UC-41 Xác thực email
  - UC-42 Đăng xuất khỏi mọi thiết bị
  - UC-43 Xoá tài khoản
  - UC-44 Quản trị viên gửi link đặt lại mật khẩu
  - UC-45 Xem tình trạng hệ thống
- **docs/04:** mục Bảo mật thêm token version, xác thực email, header frontend, chặn SSRF ở thông báo đẩy; bảng quyết định thêm QD-31 → QD-39.
- **docs/05:** thuộc tính mới của `User`; thực thể `EmailVerification`.
- **docs/09:** điểm kỹ thuật mới: thu hồi phiên bằng token version, tìm `unaccent`, cron dọn Thùng rác, hộp thư dev.
- **docs/11:** bảng biến môi trường (`SWAGGER`, `MAIL_OUTBOX_DIR`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`); mục CI; cập nhật §6 «Trước khi đưa lên mạng» và §8 «Hạn chế».
- **docs/12:**
  - số liệu: 22 bảng, 22 migration, 116 endpoint, số ca test mới;
  - các câu hỏi về đăng ký trùng email, đổi mật khẩu, xoá dữ liệu nay có câu trả lời mới;
  - mục 4 bỏ các hạn chế đã sửa.
- **docs/14:**
  - xác thực email, đăng xuất mọi thiết bị, xoá tài khoản;
  - thuật ngữ, tìm không dấu, Thùng rác 30 ngày;
  - tệp xuất có gì;
  - quyền tệp theo vai trò (QD-39);
  - đồng hồ Tập trung ở trang Ôn tập (U7).
- **docs/15:** chép các ca M-201 → M-229 (mục 7.3) vào một mục mới.
- **docs/16:** câu chuyện 2, bước 8–9: Hà xác thực email trước khi thấy lời mời.
- **plan/08:**
  - thêm «PHẦN 6 — Đợt sửa 2» với M-201 → M-229, cùng định dạng `- [ ] **M-201** | … | *Ghi chú:*`;
  - S2.08–S2.09 thêm bước Hà xác thực email;
  - mục chuẩn bị thêm tài khoản `ban.nhom@example.com` và `MAIL_OUTBOX_DIR`;
  - PHẦN 5 bước 9 «Báo cáo tuần» thành «Đúc kết → Tuần này».
- **README, báo cáo, plan:**
  - README: tính năng mới, số ca test, huy hiệu CI;
  - dàn ý Chương 5: bảng mục tiêu và hạn chế;
  - plan/02: QD-31 → QD-39 thành ✅;
  - plan/05: ghi nhật ký.

**Kiểm tra C10:** không còn liên kết hỏng (đoạn kiểm liên kết đã dùng ngày 12/11); `tools/gen_diagrams.py` chạy không cảnh báo. Commit «Tài liệu sau đợt sửa 2».

---

## 5. Migration mới

Tên tiếng Anh như 19 migration đang có; dấu thời gian do `prisma migrate dev` tự đặt.

| Thứ tự | Tên | Nội dung |
|---|---|---|
| 20 | `…_session_token_version` (C3) | `users.token_version` |
| 21 | `…_email_verification` (C4) | `users.email_verified_at`, bảng `email_verifications`, coi người dùng cũ đã xác thực, xoá ảnh dicebear |
| 22 | `…_unaccent_search` (C7) | `CREATE EXTENSION IF NOT EXISTS unaccent` |

Sau đợt sửa: 22 bảng, 22 migration.

## 6. API mới và đổi

| API | Bước | Ghi chú |
|---|---|---|
| `POST /auth/verify-email` | C4 | Mới. Công khai, có giới hạn tần suất |
| `POST /auth/resend-verification` | C4 | Mới. Cần JWT, 3 lần/phút |
| `POST /auth/logout-all` | C3 | Mới. Cần JWT |
| `POST /auth/change-password` | C3 | Đổi: trả thêm `accessToken`; giao diện gửi đúng `oldPassword` (A13, C1) |
| `GET /auth/me`, `POST /auth/login`, `POST /auth/register`, `PATCH /auth/profile` | C4 | Đổi: thêm `emailVerifiedAt` |
| `POST /invites/accept`, `GET /invites/mine` | C4 | Đổi: chưa xác thực thì chỉ nhận được bằng `token` |
| `DELETE /account` | C5 | Mới. Thân `{ password }` |
| `GET /account/export` | C1 | Đổi: thêm `attachments`, `comments`, `memberships`, `version: 2` |
| `DELETE /admin/users/:id` | C5 | Mới |
| `PATCH /admin/users/:id/lock` | C6 | Đổi: nhận `{ reason? }` |
| `POST /admin/users/:id/send-reset` | C6 | Mới |
| `GET /admin/status` | C6 | Mới |
| `GET /objects?search=`, `GET /loop/library?search=` | C7 | Đổi: không phân biệt dấu |
| `GET /objects/:id/attachments`, `GET /attachments/:id/view`, `GET /attachments/:id/download` | C2 | Đổi: thành viên có quyền xem dùng được; danh sách có `canDelete` |
| `POST /objects/:id/attachments` | C2 | Đổi: chủ mục và Biên tập viên |
| `DELETE /attachments/:id` | C2 | Đổi: người tải lên hoặc chủ mục |
| `GET /relations/object/:objectId` | C2 | Đổi: thành viên dùng được, lọc mục không được xem |
| `GET /loop/objects/:id` | C2 | Đổi: thành viên nhận `restricted: true` |
| `POST /push/subscriptions` | C1 | Đổi: chỉ nhận máy chủ đẩy đã biết |

Tổng endpoint theo cách đếm của docs/07: 109 → 116.

---

## 7. Kiểm thử toàn hệ thống (người dùng làm sau C10)

### 7.1 Chuẩn bị

1. Lấy code mới; `docker compose up -d` (PostgreSQL dev, cổng 5435).
2. `backend/.env` thêm dòng `MAIL_OUTBOX_DIR=./tmp/mail`. Chưa cấu hình SMTP thì mọi thư (xác thực, đặt lại mật khẩu, thông báo) nằm trong `backend/tmp/mail/*.json`, đồng thời in ra log backend.
3. Backend: `npm ci`, `npx prisma migrate reset` (xoá dữ liệu dev, chạy 22 migration, seed), `npm run start:dev`.
4. Frontend: `npm ci`, `npm run dev`.
5. Tài khoản seed (đều đã xác thực): `demo@example.com` / `Password123!`, `ban.nhom@example.com` / `Password123!`, `admin@example.com` / `Admin12345!`.

### 7.2 Kiểm thử tự động

| Lệnh | Ở đâu | Kỳ vọng |
|---|---|---|
| `npm test` | `backend` | Xanh hết |
| `npm run test:e2e` | `backend` | Xanh hết (244 khối cũ và các ca mới) |
| `npx playwright test` | `frontend` (backend chạy với `MAIL_OUTBOX_DIR`, frontend đang chạy) | Xanh hết |
| `npm run build` | `backend`, `frontend` | Không lỗi |
| `python tools/gen_docs.py` | gốc repo, sau khi lưu kết quả test như docstring | docs/10 có số liệu mới |

### 7.3 Kiểm thử tay các thay đổi

| Mã | Bước | Kỳ vọng |
|---|---|---|
| M-201 | Đăng ký tài khoản mới | Vào Hôm nay thấy banner «Xác thực email»; `backend/tmp/mail` có thư kèm liên kết |
| M-202 | Mở liên kết xác thực | Trang báo thành công; banner biến mất; Cài đặt → Tài khoản ghi «Đã xác thực» |
| M-203 | Mở lại liên kết đã dùng | Báo liên kết không hợp lệ hoặc đã hết hạn |
| M-204 | Mời một tài khoản chưa xác thực vào Không gian | Người đó không thấy lời mời ở Hôm nay, không có thông báo trong app; mở liên kết trong thư mời thì nhận được |
| M-205 | Cài đặt → Bảo mật → Đổi mật khẩu, rồi đăng xuất và đăng nhập bằng mật khẩu mới | Báo thành công; đăng nhập được (trước đây luôn lỗi, A13) |
| M-206 | Đăng nhập cùng tài khoản ở hai trình duyệt A, B; đổi mật khẩu ở A | A vẫn dùng tiếp; B bị đưa về trang đăng nhập ở thao tác kế tiếp; có thư «mật khẩu vừa được đổi» |
| M-207 | Cài đặt → Bảo mật → Đăng xuất khỏi mọi thiết bị | Cả A và B về trang đăng nhập |
| M-208 | Đăng ký với `12345678`, rồi `matkhau123` | Báo lỗi đúng luật; thanh độ mạnh đổi khi gõ |
| M-209 | Một tài khoản chưa xác thực: Quên mật khẩu → đặt lại | Các phiên cũ bị đăng xuất; tài khoản thành đã xác thực |
| M-210 | Xoá tài khoản: nhập sai mật khẩu, rồi nhập đúng | Sai: báo lỗi. Đúng: về trang đăng nhập có câu báo; đăng nhập lại thất bại; thành viên Không gian chung người đó tạo không còn thấy Không gian |
| M-211 | Quản trị: khoá một người kèm lý do, rồi mở khoá | Nhật ký ghi lý do; có hai thư |
| M-212 | Quản trị: gửi link đặt lại mật khẩu | Có thư; nhật ký có «Gửi link đặt lại mật khẩu» |
| M-213 | Quản trị: xem «Tình trạng hệ thống» | CSDL ok; email, AI, thông báo đẩy đúng với cấu hình `.env` |
| M-214 | Quản trị: xoá tài khoản một người dùng thường (gõ lại email) | Biến khỏi danh sách; nhật ký có «Xoá tài khoản» kèm email |
| M-215 | Tìm `giao trinh`, `do an` (Ctrl+K và ô tìm ở trang Việc) | Ra «Giáo trình…», «Đồ án…» |
| M-216 | Đăng nhập `ban.nhom`, mở việc được giao trong «Đồ án tốt nghiệp» | Thấy và tải được tệp; thêm được tệp; chỉ xoá được tệp mình thêm; thấy liên kết tới mục trong Không gian chung, không thấy liên kết tới ghi chú riêng của demo; không có nút «Thêm liên kết»; khối Vòng Tri–Hành ghi «chỉ chủ mục xem được» |
| M-217 | Lịch: bấm ＋ ở một ngày. Kanban: bấm ＋ ở cột «Đang làm» | Đều mở hộp «＋ Thêm»; việc mới hạn 09:00 đúng ngày, nằm đúng cột |
| M-218 | Điện thoại (DevTools 390px) | Thanh dưới luôn 5 ô: Hôm nay, Việc, ＋, Ghi chú, Đúc kết; menu trên ghi «Cài đặt», «Quản trị», «Thuật ngữ» |
| M-219 | Gõ `/khong-co-trang` | Trang 404 có nút «Về Hôm nay» |
| M-220 | Bấm thông báo «Đúc kết tuần»; ở trang Thông báo bấm liên kết cài đặt; đóng hộp đúc kết bằng Esc | Mở `/reflect`; mở Cài đặt → Thông báo; toast «xem lại ở Đúc kết → Tuần này» |
| M-221 | Cài đặt → Dữ liệu → Tải dữ liệu | Tệp `tri-hanh-export-…json`, có `version: 2`, `attachments`, `comments`, `memberships` |
| M-222 | Xem thư đặt lại mật khẩu; tải tệp `.ics` | Đều ghi «Tri Hành» |
| M-223 | Mở Thùng rác | Có dòng «tự xoá vĩnh viễn sau 30 ngày» |
| M-224 | Menu tài khoản → Thuật ngữ | Hộp 13 khái niệm |
| M-225 | Bật thông báo đẩy trên Chrome (localhost, đã có khoá VAPID) | Đăng ký được, «Gửi thử» nhận được |
| M-226 | Hai trình duyệt: `ban.nhom` thêm việc vào Không gian chung; trình duyệt kia rời tab hơn 30 giây rồi quay lại | Danh sách tự tải lại, thấy việc mới |
| M-227 | Chạy bản Docker production | `/api/docs` trả 404 khi chưa đặt `SWAGGER=1`; trang có header `X-Frame-Options: DENY` |
| M-228 | Đăng nhập `ban.nhom@example.com` | Thấy «Đồ án tốt nghiệp» với vai trò Biên tập viên, có thẻ «Việc được giao cho tôi» |
| M-229 | Ở mỗi thẻ của Cài đặt, sửa và lưu một lần: tên, xoá ảnh đại diện, thông báo, giờ yên lặng, liên kết lịch, nhập Markdown | Không thẻ nào báo lỗi (bắt các lỗi kiểu A13: giao diện gửi sai trường) |

### 7.4 Hồi quy (các phần không sửa vẫn chạy)

- Kịch bản demo 5–7 phút ở spec/07 §5, chạy từ đầu tới cuối.
- plan/08 phần 1–5; docs/15 §3.2 (M-99 → M-105) và §3.3.
- Luồng chính: tạo đủ 4 loại mục; kéo thẻ Kanban; Lịch tuần/tháng; Áp dụng; Đúc kết, Hoàn tác; Ôn tập SM-2; Cần học, Mốc; bản đồ tri thức; chia sẻ chỉ xem; nhập Markdown; trợ lý AI (nếu có khoá).
- Báo lỗi theo mã, ví dụ «M-210: thành viên vẫn thấy Không gian sau khi chủ xoá tài khoản», kèm ảnh màn hình hoặc log.

---

## 8. Rủi ro và cách tránh

| Rủi ro | Cách tránh |
|---|---|
| Không chạy được e2e trong máy ảo, lỗi dồn tới cuối | Viết test cùng lúc với code; người dùng chạy e2e ở mốc C5 và cuối đợt |
| `prisma generate` không chạy trong máy ảo nên `tsc` báo thiếu trường mới | Sửa schema xong thử `npx prisma generate`; không được thì ghi lại và để kiểm kiểu trên máy người dùng |
| Xác thực email làm vỡ test có mời thành viên | Helper `newUser` mặc định đã xác thực; hai ca Playwright dùng thẻ lời mời thì xác thực qua hộp thư dev; ca nhận bằng liên kết không đổi |
| Quên đặt `MAIL_OUTBOX_DIR` khi chạy Playwright | Helper báo lỗi rõ ràng; mục 7.1 bước 2 ghi sẵn |
| Banner xác thực làm lệch locator ở Hôm nay | Tài khoản Playwright mới đều chưa xác thực: chạy cả bộ Playwright một lần sau C4, sửa locator nếu vỡ |
| Biên tập viên tải tệp làm lệch dung lượng hoặc sót tệp khi dọn | Dung lượng vẫn tính theo người tải lên; `keysOfObjects` đổi sang lọc theo chủ mục; có test dọn Thùng rác |
| Xoá tài khoản vướng khoá ngoại | Đã kiểm: mọi quan hệ tới `User` là `Cascade` hoặc `SetNull`; test xoá người có đủ loại dữ liệu |
| Tìm kiếm chậm khi dữ liệu lớn | `LIMIT 2000` và lọc theo người dùng trước; hướng phát triển: chỉ mục `pg_trgm` |
| Header bảo mật chặn chức năng | Không đặt `script-src`, `object-src`; kiểm tệp PDF đính kèm vẫn mở được |
| Đổi mật khẩu làm người dùng tự đăng xuất | Trả token mới cho máy đang dùng; frontend lưu ngay |
| Thùng rác tự dọn xoá nhầm | Chỉ xoá `lifecycle = TRASH` có `deletedAt` quá 30 ngày; có test 29 và 31 ngày |

---

## 9. Tiến độ

- [ ] C0 Điểm khôi phục
- [ ] C1 Việc nhỏ (A13, L6, L7, L8, U4, U5, U8, A7, A8, A10, A12, Q6, biến môi trường) — **21/11 đã làm A13, L8** (tên là «Orbit», `APP_SLUG = 'orbit'`; giữ mã `format` của tệp xuất và UID sự kiện `.ics`). Chưa có test cho đổi mật khẩu, vẫn để ở C3
- [ ] C2 Thành viên xem tệp, liên kết; Biên tập viên thêm tệp (L5, QD-39)
- [ ] C3 Phiên và mật khẩu (A2, A9, A11)
- [ ] C4 Xác thực email, hộp thư dev (A1, T8)
- [ ] C5 Xoá tài khoản (A3, Q3) — mốc người dùng chạy e2e
- [ ] C6 Quản trị (Q1, Q2, Q5)
- [ ] C7 Tìm không dấu (F1)
- [ ] C8 Giao diện, dữ liệu (U3, U1, D2, A6, F3)
- [ ] C9 Seed, CI (P2, T6; T3, P3 tuỳ chọn)
- [ ] C10 Tài liệu
- [ ] Người dùng kiểm thử toàn hệ thống (mục 7)
