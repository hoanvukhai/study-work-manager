# 05 — Nhật ký làm việc

> Ghi ngắn sau mỗi buổi làm: **làm gì · gặp vấn đề gì · xử lý thế nào · việc tiếp theo**.
> Mục "Vấn đề & cách xử lý" là nguyên liệu cho phần "Khó khăn và giải pháp" trong Chương 4 của báo cáo.

---

## Mẫu

```markdown
### DD/MM/YYYY — GĐx
- **Đã làm:** ...
- **Vấn đề & cách xử lý:** ...
- **Tiếp theo:** ...
```

---

### 09/10/2026 — Đánh giá tổng thể
- **Đã làm:** Đọc toàn bộ `docs/`, `backend/`, `frontend/`, sơ đồ, wireframe. Lập bộ sổ tay `plan/` (hiện trạng, quyết định, lộ trình, kho ý tưởng).
- **Vấn đề & cách xử lý:**
  - Tài liệu có nhiều chỗ mâu thuẫn do thiết kế đổi 3 lần (Lần 1 → Lần 3) mà chưa dọn hết → liệt kê thành các mục DOC-xx, sẽ sửa dần cuối mỗi giai đoạn.
  - Tính năng cốt lõi (gán nhiều Space) có API nhưng chưa có giao diện → đưa vào GĐ2.
  - Đã chốt bỏ Tag (QD-01); Space lồng nhau chốt tạm bỏ (QD-02).
- **Tiếp theo:** Chốt các quyết định còn chờ trong `02_Quyet_Dinh.md`, đánh giá các ý tưởng trong `04_Kho_Y_Tuong.md`, rồi bắt đầu GĐ0.

---

### 12/10/2026 — GĐ0 (Phiên 01)
- **Đã làm:** 
  - Khởi tạo thư mục theo dõi nhanh `progress/` (`00_Tong_Quan.md`, `GD0_Don_Nen.md`).
  - Cập nhật Prisma Schema theo các quyết định kiến trúc: bỏ `Tag`, bỏ `Space.parentId` (xóa triệt để SEC-01), thêm User `role` & `lockedAt` (QD-11), chuyển Space sang `archivedAt` và thêm `settings`/`goal`/`dueDate` (QD-03), cho phép `status`/`priority` nullable và thêm `archivedAt` cho Object (QD-05, QD-07), thêm các index hiệu năng (TECH-09). Sinh Prisma client thành công.
  - Viết lại `seed.ts` chuẩn TypeScript với bcrypt: 2 user (Demo + Admin), 4 loại Object, mô phỏng gán multi-space.
  - Sửa các lỗi nghiêm trọng backend: BUG-06 (loại bỏ `type`/`lifecycle` khỏi API update), SEC-02 (bỏ fallback JWT), SEC-03 (mật khẩu tối thiểu 8), SEC-06 (validate Event thời gian và Reference URL), BUG-07 (gói create Object + space vào transaction), BUG-05 (sửa logic Calendar OR), BUG-11 (ẩn mục Thùng rác khỏi liên kết), BUG-14 (bổ sung Event vào Dashboard), TECH-06 (hỗ trợ cả `/views/summary` và `/dashboard/summary`).
  - Thêm `AllExceptionsFilter` chuẩn hóa định dạng lỗi theo doc 07 (TECH-04), tích hợp Swagger tại `/api/docs` (TECH-03).
  - Dựng khung test Jest + `ts-jest`, viết 10 unit test cho ObjectsService và SpacesService — chạy xanh 10/10 tests (TECH-02).
  - Cả Backend và Frontend biên dịch build 100% thành công không có lỗi.
- **Vấn đề & cách xử lý:**
  - `@nestjs/swagger` cài mặc định kéo bản v12 dành cho NestJS 12 dẫn tới xung đột peer dependencies với NestJS 10 -> Cài đặt chỉ định `@nestjs/swagger@^7.4.2` tương thích hoàn hảo.
  - Jest ban đầu báo lỗi do thiếu cấu hình `ts-jest` trong `package.json` -> Đã bổ sung cấu hình module chuẩn của NestJS.
- **Tiếp theo:** Bước vào GĐ1 — Xây dựng bộ giao diện nền (Component dùng chung, CSS Modules, Responsive và TanStack Query).

---

### 12/10/2026 — GĐ1 (Phiên 02)
- **Đã làm:**
  - Hoàn thiện toàn bộ hệ thống Design Tokens màu sắc (Google Neutral Light & Google Dark theo Doc 08) trong `globals.css` cùng `ThemeProvider` tự động ghi nhớ tùy chọn vào `localStorage`.
  - Xây dựng trọn bộ 13 UI Components dùng chung (`frontend/components/ui/`): `Button`, `Input`, `Textarea`, `Select`, `DatePicker`, `Dialog`, `ConfirmDialog`, `Toast` (hỗ trợ Hoàn tác - Undo), `Badge`, `DropdownMenu`, `Tabs`, `EmptyState`, `Skeleton`.
  - Cài đặt `@tanstack/react-query@^5.28.4`, thiết lập `ReactQueryProvider` và viết toàn bộ các hook: `useSpaces`, `useObjects`, `useViews`.
  - Bố cục Responsive hoàn chỉnh: Sidebar thu gọn thành ngăn kéo trên mobile, Header gọn gàng, thanh điều hướng đáy `MobileNav` cho thiết bị di động `<= 768px`.
  - Loại bỏ hoàn toàn `confirm()` và `alert()` nguyên thủy (UI-03), thay thế bằng `ConfirmDialog` và `Toast`.
  - Sửa lỗi **BUG-01** (chuyển sang soft delete vào Thùng rác thay vì xóa cứng mất dữ liệu) và **BUG-02** (xóa trên Kanban gọi backend API thay vì chỉ xóa client-only).
  - Tích hợp phím tắt nhanh (UI-10): `C` tạo mới đối tượng, `Ctrl+K` mở tìm kiếm toàn cục, nút chuyển sáng/tối (UI-09).
  - Tái cấu trúc toàn bộ các trang: Dashboard, Kanban, Lịch, Chi tiết Space, Đăng nhập, Đăng ký sang CSS Modules và TanStack Query.
  - Cập nhật tài liệu tiến độ chi tiết `progress/GD1_Giao_Dien_Nen.md` và `progress/00_Tong_Quan.md`.
- **Vấn đề & cách xử lý:**
  - `Next.js 14` kiểm tra chặt chẽ kiểu type trong các component modal -> Chuẩn hóa các interface Props của `CreateObjectModal`, `ConfirmDialog`, `ObjectRelationsModal` hỗ trợ linh hoạt các biến thể props và alias.
  - Xung đột kiểu dữ liệu `priority: null` với enum `Priority` trên Kanban board -> Bổ sung kiểm tra an toàn `task.priority ? PRIORITY_CONFIG[task.priority] : null`.
- **Kết quả:**
  - `npm run build` Frontend: **Exit code 0 (100% thành công không lỗi)**.
  - `npm run build` Backend: **Exit code 0 (100% thành công không lỗi)**.
  - `npm test` Backend: **10/10 PASS**.
- **Tiếp theo:** Bước vào **GĐ2 — Hoàn thiện lõi còn thiếu** (Drawer chi tiết đối tượng trượt từ phải sang, gán nhiều Space, Thùng rác, Lưu trữ, Hộp nhận).

---

### 12/10/2026 — GĐ2 (Phiên 03)
- **Đã làm:**
  - **Backend:**
    - TECH-05: Tối ưu `getDashboardSummary` bằng truy vấn CSDL trực tiếp (đếm `count`, giới hạn `take: 6..8`), không nạp toàn bộ Task vào bộ nhớ.
    - QD-04: Thêm tham số `unassigned?: boolean` vào DTO và lọc `spaceObjects: { none: {} }` cho Hộp nhận.
    - QD-06: Viết DTO và endpoint `PATCH /objects/:id/convert-type` chuyển đổi linh hoạt giữa 4 loại Object (`TASK`, `NOTE`, `EVENT`, `REFERENCE`).
    - BUG-03: Viết endpoint `DELETE /objects/trash/empty` dọn sạch thùng rác và xóa triệt để liên kết quan hệ.
    - FR-AUTH-06, FR-AUTH-07: Viết DTO và các endpoint `PATCH /auth/profile` (cập nhật họ tên, avatar) và `POST /auth/change-password` (đổi mật khẩu bcrypt, tối thiểu 8 ký tự).
    - Viết thêm 2 unit test (Test 8 & Test 9) trong `objects.service.spec.ts` cho `convertType` và `emptyTrash` -> **12/12 unit tests PASS 100%**.
  - **Frontend:**
    - Cập nhật `AuthContext` với `updateProfile` và `changePassword`.
    - Viết hook `useRelations` (`useObjectRelations`, `useCreateRelation`, `useDeleteRelation`).
    - Xây dựng **`ObjectDetailDrawer` (UI-07)** trượt mượt mà từ cạnh phải: sửa trực tiếp, gán/gỡ nhiều Space dạng chip (tính năng cốt lõi), dropdown "Chuyển thành..." (QD-06), danh sách liên kết chéo 2 chiều kèm ô tìm kiếm đối tượng (BUG-11, BUG-15), quản lý vòng đời (Lưu trữ, Thùng rác có Hoàn tác, Khôi phục, Xoá vĩnh viễn).
    - Xây dựng **`CommandPalette` (UI-04)** tìm kiếm toàn cục `Ctrl+K` tức thì cả Không gian và Đối tượng kèm điều hướng bàn phím.
    - Xây dựng các trang mới:
      - `/inbox` (Hộp nhận - QD-04) với thanh nhập nhanh (Quick Add).
      - `/trash` (Thùng rác - BUG-03) với Dọn sạch thùng rác, Khôi phục (giữ nguyên Space cũ) và Xoá vĩnh viễn.
      - `/archive` (Kho Lưu trữ - BUG-08) tách 2 tab: Đối tượng đã lưu trữ & Không gian đã lưu trữ.
      - `/profile` (Hồ sơ & Bảo mật - FR-AUTH-06, 07) cập nhật thông tin cá nhân và đổi mật khẩu.
    - Nâng cấp các màn hình hiện có:
      - Dashboard (UI-06, BUG-14): thanh nhập nhanh, khu vực "Tiếp tục dở dang" có hiệu ứng pulse dot, click mở Drawer.
      - Kanban (BUG-10): nút chuyển đổi cột Đã hủy (`CANCELLED`), click mở Drawer.
      - Lịch trình (BUG-04, BUG-05): bộ chuyển đổi chế độ xem Tuần / Tháng, hiển thị cả Task và Event trải dài, click mở Drawer.
      - Chi tiết Không gian: tích hợp mở Drawer cho Danh sách, Lưới thẻ, Kanban, Lịch trình.
      - Sidebar & MobileNav: cập nhật đường dẫn tới `/inbox`, `/archive`, `/trash`, `/profile`.
  - Cập nhật tài liệu: `progress/GD2_Loi_Chuc_Nang.md`, `progress/00_Tong_Quan.md`, `plan/05_Nhat_Ky.md`.
- **Vấn đề & cách xử lý:**
  - Route tĩnh `trash/empty` trong NestJS nếu đặt sau route động `:id` sẽ bị nhầm lẫn `id = "trash"` -> Đã đặt `@Delete('trash/empty')` lên trước `@Delete(':id')`.
  - Type `ButtonProps` ban đầu chưa có variant `'outline'` mà chỉ có `'secondary'` -> Bổ sung `'outline'` vào `ButtonProps` và CSS Module alias với `.secondary`.
  - Next.js type check yêu cầu option cho toast undo khớp interface -> Mở rộng `ToastActionOptions` hỗ trợ cả `action: { label, onClick }` và `onUndo` linh hoạt.
- **Kết quả:**
  - `npm test` Backend: **12/12 PASS (100% xanh)**.
  - `npm run build` Backend: **Exit code 0 (100% thành công)**.
  - `npm run build` Frontend: **Exit code 0 (100% thành công, 13/13 static routes)**.
- **Tiếp theo:** Bước vào **GĐ3 — Thông báo & Quản trị Admin**.


---

### 24/10/2026 — Rà soát & sửa lỗi sau GĐ2
- **Đã làm:** Commit GĐ0–GĐ2 (3 commit). Sửa lỗi múi giờ (Drawer + Lịch), phiên đăng nhập 7 ngày + xử lý 401, bỏ 2 modal cũ, lịch cuộn ngang trên mobile. Backend: migration thật + CHECK theo loại, `@@unique([userId, dedupeKey])`, khôi phục Thùng rác về đúng trạng thái, chỉ xoá vĩnh viễn mục trong Thùng rác, Event/Reference bắt buộc trường chính, đăng nhập không lộ trạng thái khoá, Dashboard bỏ việc đã huỷ, filter lỗi không lộ chi tiết CSDL, bỏ controller trùng. Thêm 20 test API (cách ly dữ liệu A/B…). Viết `plan/06_Giao_Viec_Cho_Gemini.md`.
- **Vấn đề & cách xử lý:**
  - CSDL dev đang chạy vẫn là schema cũ (còn `tags`, chưa có `role`) vì schema mới chưa từng được áp → sao lưu `pg_dump` rồi dựng lại bằng migration + seed.
  - Lỗi múi giờ do dùng `toISOString()` (UTC) để hiển thị → thêm `frontend/lib/datetime.ts`, cấm dùng cách cũ.
  - Test unit (CSDL giả) không bắt được lỗi giao diện/ràng buộc CSDL → thêm test API chạy trên CSDL thật `study_work_test`.
- **Tiếp theo:** Thông báo + Admin (giao Gemini, `plan/06`); tự kiểm thử thủ công trên trình duyệt trước khi tick các mục "Kiểm thử" của GĐ1–GĐ2.

---

### 25/10/2026 — GĐ4 Trụ Kế hoạch
- **Đã làm:** `backend/src/planning/` (graph.ts phát hiện vòng, scoring.ts chấm điểm, `GET /planning/overview`); luật quan hệ: DEPENDS_ON/PARENT_OF chỉ giữa Task, cấm vòng, một việc chỉ một việc cha; thêm `estimatedMinutes` (migration + CHECK chỉ Task). Giao diện: thẻ "Hôm nay làm gì?" ở Dashboard (kèm lý do, mức quá tải, danh sách việc bị chặn), 🔒 trên Kanban, khối "Kế hoạch" trong Drawer (chặn bởi, mở khoá, việc cha/con + tiến độ), hỏi xác nhận khi đánh dấu xong việc còn bị chặn, hiện lỗi cụ thể khi nối vòng.
- **Kiểm chứng:** 14 unit test thuật toán + 7 test API; chạy thật trên trình duyệt, thẻ gợi ý hiện đúng lý do trên dữ liệu seed.
- **Chưa làm:** thông báo "được mở khoá", việc lặp lại, cảnh báo dây chuyền khi dời hạn.

---

### 25/10/2026 — GĐ5 Trụ Học tập
- **Đã làm:** Backend `src/study/`: `sm2.ts` (SM-2 theo bản gốc: cập nhật hệ số dễ rồi mới tính khoảng cách; Quên → hiện lại sau 10 phút), `cards.ts` (tách thẻ `Câu hỏi :: Trả lời`, tính chuỗi ngày), `study.service.ts` (đồng bộ thẻ giữ nguyên tiến độ, danh sách đến hạn có ưu tiên ngữ cảnh, ôn thẻ, phiên học, thống kê), `common/timezone.ts` (giờ VN dùng chung). Bảng mới `flashcards`, `flashcard_reviews`, `study_sessions` + CHECK. Giao diện: trang `/study` (ôn thẻ bằng phím Space/1–4, Pomodoro, thống kê 7 ngày), khối "Thẻ ôn tập" trong Drawer của Note, thẻ nhắc ôn trên Dashboard, mục "Học tập" ở Sidebar/MobileNav.
- **Vấn đề & cách xử lý:** bản SM-2 đầu tiên dùng hệ số dễ *cũ* để tính khoảng cách, lệch với bài gốc (SuperMemo-2) → test chuỗi Dễ-Dễ-Dễ phát hiện (16 vs 17 ngày) và sửa theo bản gốc.
- **Kiểm chứng:** 16 unit test (SM-2, tách thẻ, chuỗi ngày, múi giờ) + 10 test API (kể cả cách ly dữ liệu, thẻ của Note trong Thùng rác không hiện, ôn theo ngữ cảnh). Chạy thật trên trình duyệt: ôn thẻ bằng bàn phím, hiện lý do ngữ cảnh. **Chưa tự kiểm** khối "Thẻ ôn tập" trong Drawer và Pomodoro trên giao diện.

---

### 25/10/2026 — GĐ6 Trụ Tri thức
- **Đã làm:** Backend `src/knowledge/` (`mentions.ts` tách `[[Tiêu đề]]`, `syncMentions` tự tạo/xoá liên kết RELATES_TO có cờ `auto`, `GET /knowledge/graph`); cột mới `object_relations.auto`. Giao diện: ô gõ có gợi ý khi gõ `[[` (↑↓ Enter Esc), chip liên kết trong nội dung, nhãn Backlink trong Drawer, nút "Xem trên bản đồ", trang `/graph` (bố cục Fruchterman–Reingold tự viết, phóng/dịch/kéo nút, lọc Space + loại, tìm, ẩn mục chưa liên kết, chế độ xem quanh một mục 1–3 bước).
- **Vấn đề & cách xử lý:** bố cục lần đầu tràn ra ngoài khung nhìn (ít nút nên lực đẩy quá lớn) → thêm bước tự căn vừa khung và nút "Căn lại". Liên kết tự sinh không được xoá liên kết tạo tay → cờ `auto` + `skipDuplicates`.
- **Kiểm chứng:** 5 unit test + 9 test API (kể cả cách ly dữ liệu, mục Thùng rác/Lưu trữ không lên bản đồ). Chạy thật: bản đồ hiện đúng 8 mục, bấm chấm mở khung chi tiết, gõ `[[` hiện gợi ý và chèn đúng. **Chưa tự kiểm:** kéo thả nút, phóng to bằng cuộn, màn hình điện thoại.

---

### 25/10/2026 — GĐ3 (phần 1) Thông báo
- **Đã làm:** `backend/src/notifications/`: bảng `notification_settings` (+CHECK), quét mỗi 5 phút (sắp hạn / quá hạn / sự kiện / thẻ cần ôn), bản tin buổi sáng 07:00 giờ VN, chống trùng bằng `@@unique([userId, dedupeKey])`, giờ yên lặng (vắt qua nửa đêm), thông báo "được mở khoá" chỉ khi mọi tiền đề xong, dọn nhắc hạn khi Task xong/huỷ/Thùng rác/Lưu trữ, `broadcast()` cho Admin. Giao diện: chuông có số chưa đọc (poll 60s), danh sách thả xuống, trang `/notifications`, thẻ cài đặt trong `/profile`.
- **Vấn đề & cách xử lý:** 2 test giờ yên lặng ban đầu viết kỳ vọng sai (23:30 UTC = 06:30 VN; 00:00 UTC = đúng 07:00 VN) → sửa test, code đúng. Header đã mất chuông từ lúc làm lại giao diện → thêm `NotificationBell`.
- **Kiểm chứng:** 9 unit test luật + 15 test API (không trùng khi quét lại, đổi hạn thì báo lại, tắt loại, khoá, giờ yên lặng, cách ly dữ liệu, broadcast). Chạy thật: chuông hiện "1 chưa đọc", danh sách thả xuống đúng.
- **Chưa làm:** kênh ngoài app (trình duyệt/email/.ics/Telegram — GĐ7). **Chưa tự kiểm:** trang `/notifications`, thẻ cài đặt, đánh dấu đã đọc/xoá trên giao diện.

---

### 25/10/2026 — GĐ3 (phần 2) Admin + hoàn thiện Space
- **Đã làm — Admin:** `backend/src/admin/`: `RolesGuard` + `@Roles('ADMIN')` (vai trò đọc lại từ CSDL mỗi request nên hạ quyền có hiệu lực ngay), danh sách tài khoản có tìm kiếm/phân trang, khoá/mở khoá (không tự khoá mình, không khoá Admin khác), thống kê tổng hợp + 14 ngày (giờ VN), thông báo hệ thống, bảng `admin_audit_logs`. Giao diện `/admin` 4 tab (bảng tự chuyển thành thẻ trên mobile), mục "Khu vực Quản trị" ở Header đã bật lại.
- **Đã làm — Space:** `GET /spaces/:id` trả `progress {done,total}` (bỏ việc huỷ + Thùng rác); `PATCH /spaces/:sid/objects/:oid` (ghim/vị trí); `POST /spaces/:id/reorder`; `settings` chỉ nhận cờ `enableKanban|enableCalendar|enableProgress` kiểu boolean. Giao diện: mục tiêu, hạn chót, thanh tiến độ, ghim 📌, nút ↑↓, hộp thoại "Mục tiêu, hạn chót & công cụ" (tắt Kanban/Lịch thì ẩn tab).
- **Vấn đề & cách xử lý:** test sắp xếp ban đầu fail do hàm trợ giúp trong test để `...spaceObjects` ghi đè `id` của mục (bản ghi gán cũng có `id`) — sửa test, code đúng. Header đã mất mục Admin từ trước (đang tắt bằng `false &&`) → bật lại sau khi có trang.
- **Kiểm chứng:** 22 test API Admin (gồm test **không lộ tiêu đề/nội dung/URL/tên Space** qua mọi API admin, và Admin không đọc được dữ liệu người khác qua API thường) + 10 test API Space; tổng **94 test API + 56 unit test** xanh. Chạy thật: ghim và đổi thứ tự đúng; tắt Kanban ẩn tab; trang Admin hiện danh sách + thống kê.
- **Chưa tự kiểm bằng mắt:** nút Khoá/Mở khoá và hộp xác nhận trong `/admin`, form gửi thông báo hệ thống, hiển thị `/admin` trên điện thoại. **Chưa làm:** kéo thả để sắp xếp (đang dùng nút ↑↓), mẫu Space dùng chung, công cụ Ôn tập/Bản đồ theo Space.

---

### 31/10/2026 — Đổi hướng: vòng Tri–Hành + viết bộ đặc tả `spec/`
- **Bối cảnh:** sau khi đối chiếu các đoạn chat với Gemini/Claude khác, chốt hướng mới: ba trụ không đứng riêng mà nối thành vòng **Làm → Đúc kết → Ôn → Làm** (Kolb). Tên sản phẩm **Tri Hành**, giữ nguyên tên đề tài. Cộng tác nhóm có làm nhưng xếp cuối (bậc C).
- **Đã làm:** viết `spec/` gồm 9 tệp (tầm nhìn, dữ liệu, 8 chức năng lõi L1–L8, API, giao diện, mở rộng A/B/C, kiểm thử + khảo sát SUS, lộ trình). Ghi quyết định QD-18…24 vào `02_Quyet_Dinh.md`. Đưa bộ sinh tài liệu từ thư mục tạm vào repo (`tools/gen_docs.py`, đường dẫn tương đối) và chạy thử: docs 06/07/10 sinh ra **giống hệt** bản đã commit; 82 unit + 153 e2e vẫn xanh.
- **Vấn đề & cách xử lý:** Jest `--outputFile` không tự tạo thư mục → ghi chú trong DoD (spec/08 §2). `print` tiếng Việt của Python lỗi trên console Windows → chạy `python -X utf8`. CSDL dev đang tắt → bật tạm để chạy e2e rồi tắt lại.
- **Tiếp theo:** Đợt 1 (01–08/11) làm lõi L1–L8 theo `spec/08 §1`.

---

### 01/11/2026 — Đợt 1 hướng Tri Hành: lõi L1–L8 + mở rộng bậc A
- **Đã làm:** toàn bộ lõi theo `spec/` (migration 13, module `loop`, khung đúc kết, tạo việc từ ghi chú, hàng chờ, báo cáo, ôn nhanh, nhắc, lăng kính + bản đồ, nhận diện Tri Hành, dữ liệu mẫu) và bậc A (A1–A8 trừ A1b); migration 14 cho Kanban giữ thứ tự. Chi tiết ở `progress/GD9_Vong_Tri_Hanh_Dot_1.md`.
- **Vấn đề & cách xử lý:** (1) plugin Swagger lại sinh `require` tuyệt đối với DTO lồng nhau → khai báo `@ApiProperty({type})`; test xanh không bắt được nên luôn chạy `node dist/main.js`. (2) `KanbanBoard` gọi API thô nên toast đúc kết không bao giờ hiện → chuyển sang endpoint `views/kanban/move` (kết hợp A7). (3) bố cục bản đồ đẩy cụm rời ra biên → trọng lực + giới hạn tầm lực đẩy. (4) hộp thoại bị khung chi tiết che, Esc đóng cả hai → `zIndex` + bỏ qua Esc khi có hộp thoại. (5) `next build` rồi `next dev` làm hỏng `.next` → xoá `.next`.
- **Kiểm chứng:** 183 unit + 212 e2e đều đạt; `next build` đạt; chạy thật trên trình duyệt các luồng chính. **Chưa kiểm bằng mắt:** điện thoại, chế độ sáng, bôi đen trong ô soạn, vài nút (xem `docs/15 §3`).
- **Tiếp theo:** bạn đọc `docs/14`, chạy checklist `docs/15`, gửi danh sách lỗi/ý muốn đổi → sửa → bậc B (B6 → B1 → B2 → B3 → B4 → B7 → B5).

---

### 01/11/2026 — Đợt 2: mở rộng bậc B + chia sẻ chỉ xem
- **Đã làm:** B4 xếp lịch, B5 email, B7 nhập Markdown, B3 tệp đính kèm, B1 AI có duyệt (mặc định tắt), B2 PWA + thông báo đẩy, C1-lite chia sẻ chỉ xem; migration 15–16. Chi tiết: `progress/GD9_Dot_2_Bac_B.md`.
- **Vấn đề & cách xử lý:** tên tệp tiếng Việt vỡ do multer đọc latin1 → giải mã lại UTF-8; plugin Swagger sập backend với mảng DTO lồng nhau (lần 3) → khai báo `@ApiProperty` + thêm `npm run check:build` dựng thật Swagger từ dist; `prisma generate` bị khoá file bởi backend treo → tắt tiến trình.
- **Kiểm chứng:** 202 unit + 229 e2e đạt; `next build` đạt; đã xem trên trình duyệt phần gợi ý xếp lịch. Chưa thử: tải tệp bằng kéo thả, AI/SMTP/VAPID thật.
- **Chưa làm:** B6 (cần tải Chromium), C1 đầy đủ, C2–C6.

## 31/10/2026 (tối) — B6 + C1 bản 1

- **B6** xong: Playwright (`frontend/e2e`, 9 luồng P1–P9), Chromium đã cài (được duyệt).
- **Gemini**: model mặc định `gemini-2.0-flash` đã bị Google ngừng → đổi `gemini-3.5-flash-lite`; thử thật 3 chức năng AI đều chạy (khoá chỉ dùng qua biến môi trường, không lưu file).
- Sửa giao diện điện thoại trang Không gian; ẩn mục *Bài học thực hành* khỏi trang chia sẻ công khai.
- **C1 bản 1** xong (xem `progress/GD9_Dot_3_C1.md`): 16 e2e cách ly; tổng 245 e2e + 203 unit + 9 Playwright qua.

## 01/11/2026 — Thiết kế lại giao diện (hướng B)

- Phân tích UX → `design/Phan_Tich_UX_Va_Huong_Thiet_Ke_Lai.md`; bản mẫu HTML; người dùng chọn hướng B.
- Đã làm: khung 5 mục, ＋ Thêm, trang Việc/Ghi chú/Đúc kết/Ôn tập/Cài đặt (tab), trang ghi chú riêng, Hôm nay gọn, Không gian chia thẻ, khung chi tiết tự lưu, ô ngày giờ kiểu Việt, phông Be Vietnam Pro; backend: tự tick checklist + tự thêm thẻ ôn. Xem `spec/09`.
- Chưa xoá trang cũ (chờ người dùng test).

## 08/11/2026 — Bỏ cụm trường học, gom về một Sidebar (QD-30)

- Quyết định **QD-30**: gỡ Môn học, Thời khoá biểu, Điểm, Học hôm nay (UI, API, CSDL). Bản thi công: `plan/10_Ban_Do_Sua_Code.md`. Nhánh `bo-cum-truong-hoc`, điểm khôi phục: tag `truoc-bo-truong-hoc`.
- B1 backend + migration `remove_school_cluster`; B2 frontend (chuyển hướng 4 đường dẫn cũ); B3 sửa lỗi giao diện nhỏ (Hôm nay, thẻ Không gian, chọn công cụ khi tạo Không gian); B4 một Sidebar duy nhất (bỏ ScopeBar, Rail; thêm Đã ghim); B5 trang Không gian dạng thẻ; B6 sửa Playwright; B7 tài liệu.
- Lưu ý: bản thi công đã quên `share.service.ts` (còn dùng `NOT_CLASS`), phát hiện nhờ `tsc` và đã sửa. Đồng hồ Pomodoro không còn ở thanh phải, chỉ còn trong trang Ôn tập.
- Chưa chạy được ở máy ảo: `prisma migrate`, e2e backend, Playwright, `npm run build`. Cần chạy trên máy của em.

## 12/11/2026 — Phân tích việc còn lại, sửa tài liệu

- Phân tích toàn bộ code và tài liệu, ghi thành tài liệu «Tri Hành: việc còn thiếu, chỗ cần sửa và hướng phát triển» (claude.ai). Việc nên làm trước: xác thực email, huỷ phiên cũ khi đổi mật khẩu, xoá tài khoản, tìm không dấu, đo hiệu năng, khảo sát SUS, viết báo cáo.
- Sửa nốt phần QD-30 còn sót: công tắc «Nhắc từng buổi học» gửi trường đã xoá nên API từ chối; chữ còn nhắc môn học, buổi học, lịch thi; menu thả xuống của chuông bị vùng cuộn Sidebar cắt mất.
- Tài liệu: sinh lại docs/06, 07 (bộ sinh bỏ ràng buộc đã xoá); viết lại docs/08, 12; cập nhật docs/01, 02, 03, 04, 05, 09, 11, 14, README.
- Phát hiện khi đọc code: thành viên Không gian chung không xem được tệp đính kèm, liên kết, thẻ ôn, vòng Tri–Hành của mục do người khác tạo (các service chỉ lọc theo chủ mục); spec/06 VR6 về liên kết chưa làm. File xuất dữ liệu chưa có tệp đính kèm và bình luận.
- Sơ đồ sinh từ mã nguồn bằng `tools/gen_diagrams.py` (Graphviz): ERD tổng quan 21 bảng và 4 ERD chi tiết, kiến trúc triển khai, vòng Tri–Hành (thay bản draw.io cũ 8 bảng). Dàn ý 5 chương báo cáo viết lại theo bản hiện tại, Chương 2 thêm cơ sở lý thuyết, bổ sung tài liệu tham khảo. Sửa docs/14 phần làm nhóm (thẻ «Việc được giao cho tôi» ở Hôm nay, phạm vi Không gian chung).

## 13/11/2026 — Vẽ nốt sơ đồ, rà thêm bảo mật

- `tools/gen_diagrams.py` sinh thêm: Use Case tổng quan (10 tác nhân, 20 nhóm use case phủ UC-01 → UC-40, kèm file `.drawio` để sửa), Domain Model (`Object` trừu tượng và 4 lớp con), sơ đồ hoạt động Áp dụng và Đúc kết (hai làn Người dùng / Hệ thống). docs/03, 05, 12, diagrams/README và dàn ý báo cáo trỏ tới hình mới.
- Rà bảo mật phần chưa xem (chỉ ghi nhận, chưa sửa code): địa chỉ đăng ký thông báo đẩy nhận mọi URL https, kể cả IP nội bộ (nên chỉ nhận máy chủ đẩy đã biết); thư đặt lại mật khẩu, tên lịch .ics, Swagger còn tên cũ «Study & Work». Tệp đính kèm, liên kết chỉ xem, nhập zip, token lịch, email dạng chữ thuần: ổn.
- Tối: viết bản thi công đợt sửa 2 [`11_Ke_Hoach_Sua_Dot_2.md`](11_Ke_Hoach_Sua_Dot_2.md) (C0 → C10, kèm danh sách kiểm thử M-201 → M-229) và 9 quyết định QD-31 → QD-39, chốt tạm vì được giao tự quyết. Chưa sửa code.
- Đọc lại từng chỗ sẽ sửa thì phát hiện thêm **A13**: đổi mật khẩu ở Cài đặt luôn bị API trả 400, vì giao diện gửi `currentPassword` còn API nhận `oldPassword` (bật `forbidNonWhitelisted`). Chưa có test nào gọi API này; đã đưa vào C1 kèm ca e2e và Playwright ở C3.


## 19/11/2026 — Tách học khỏi làm

- Backend (c4518b0): gỡ module `loop`, thêm `/library`, bỏ nhắc đúc kết, viết lại e2e. Frontend (2414d30): bỏ Đúc kết/Cần học/Áp dụng, menu nhóm Làm/Học, trang Tập trung, «＋ Thêm thẻ», test Playwright đổi theo.
- Chưa chạy được trong máy ảo: migrate, e2e, Playwright, `next build` (không có Postgres). Cần chạy trên máy: `npx prisma generate`, `npm run test:e2e`, Playwright, `npm run build`.
- Xoá plan 06, 07, 10 (đã xong). Plan 11 còn nguyên phần bảo mật, chưa làm.


## 19/11/2026 (chiều) — Thiết kế lại hai tầng Ngoài/Trong (HT-01 → HT-16)

- Làm hết H0 → H13 trong một lượt theo ý bạn (không dừng giữa chừng), bản thi công `plan/14`. Điểm khôi phục: tag `truoc-hai-tang`. Nhánh `bo-cum-truong-hoc`, chưa push.
- Backend: mỗi mục thuộc đúng một Không gian (`space_objects.object_id` duy nhất; gắn = chuyển; gỡ báo 400); Không gian mặc định «Không gian của tôi» (tạo khi đăng ký hoặc lazy); xoá Không gian mềm (`spaces.deleted_at`, mục vào Thùng rác kèm `metadata.trashedWithSpace`), `GET /spaces/trash`, `POST /spaces/:id/restore`, `DELETE /spaces/:id/permanent`; không xoá/lưu trữ Không gian cuối cùng; tính năng theo Không gian: `enableMilestones`, `enableReview`, `enableFocus` (+ tuỳ chọn `enableProgress`), Việc/Ghi chú/Lịch/Bản đồ luôn có; báo cáo, ôn tập, thông báo, gợi ý kế hoạch đều theo Không gian (`spaceId`, `/study/due-by-space`). Migration `20261120000000_two_tier_spaces`.
- Frontend: Sidebar hai chế độ (ngoài: Trang chủ, Không gian, Lịch, Báo cáo tuần, Đã ghim; trong: ← Trang chủ, ▾ đổi Không gian, ⚙, Tổng quan, Việc, Ghi chú, Lịch, tính năng đang bật), Cài đặt Không gian (Chung, Tính năng, Thành viên & chia sẻ, Hoạt động, Lưu trữ & xoá), Trang chủ gom mọi Không gian (chip tên Không gian, Ôn tập theo Không gian), hộp Thêm bắt buộc có Không gian, khung chi tiết một dòng «Không gian» (đổi = chuyển, có hỏi lại), Thùng rác có khối «Không gian đã xoá», thông báo ghi tên Không gian và lọc «Chỉ Không gian này».
- Test: e2e backend thêm `one-space`, `space-trash`, `by-space` và sửa các file cũ; Playwright core P1–P30, stories 1–7 viết lại theo hai tầng. Chỉ chạy được `tsc` và jest unit trong máy ảo; e2e backend, Playwright, `next build` cần chạy ở máy bạn.
- Hoãn: bảo mật plan/11, viết lại docs/spec/báo cáo/sơ đồ theo hai tầng, tạo Không gian bằng AI, tắt tiếng từng Không gian, dọn cột cũ trong CSDL, giữ đồng hồ tập trung khi tải lại trang.

## 20/11/2026 — Thêm nhanh buộc chọn Không gian

- Theo ý bạn: hộp ＋ Thêm không còn tự gán Không gian mặc định. Đang ở trong Không gian nào thì chọn sẵn Không gian đó; ở ngoài thì phải chọn, hoặc chọn «＋ Tạo Không gian mới…» rồi gõ tên (tạo xong mới thêm mục). Chưa chọn thì nút Thêm bị khoá. Hộp «Thêm việc» ở Lịch/Bảng cũng buộc chọn. Test: P30 viết lại, thêm P31.
- Server vẫn giữ lối dự phòng (không gửi spaceId thì vào Không gian mặc định) cho API/nhập dữ liệu.

## 20/11/2026 (chiều) — Làm lại tầng ngoài (plan/12 Phần 7)

- Một thanh trái duy nhất, bỏ thanh phải (7.1): Tìm kiếm và Thông báo ở đầu, Cài đặt, Quản trị, Sáng/Tối, Tài khoản ở chân, đồng hồ Tập trung hiện ở chân khi đang chạy. Menu ngoài thêm Tất cả việc, Lưu trữ, Thùng rác (7.2); Cài đặt → Dữ liệu chỉ còn Nhập, Xuất.
- Ở ngoài chỉ tạo Không gian (7.3): nút «＋ Không gian mới» (cả thanh dưới điện thoại); hộp ＋ Thêm bỏ ô chọn Không gian, luôn thêm vào Không gian đang đứng; Tất cả việc, Lịch ngoài không còn nút thêm. Bỏ phần sửa sáng nay (`2c8b03c`).
- Bỏ phím tắt (7.8): C, Ctrl+K, Space và 1–4 ở trang Ôn tập.
- Trang chủ làm lại (7.4–7.6): bỏ thẻ Làm quen và dải link cuối; các khối Hôm nay (5 việc, tick xong tại chỗ), Lịch 3 ngày, Không gian gần đây, Mới sửa gần đây, Tuần này, Ôn tập. Tổng quan thêm khối «Tuần này» của Không gian, bấm sang Báo cáo tuần đã lọc. API `/dashboard/summary` thêm `recentItems`, `recentSpaces` xếp theo hoạt động (kể cả Không gian được mời) kèm `dueSoon`; sửa lỗi đếm cả Không gian đã xoá.
- Thẻ ôn (7.7) để sang đợt riêng «Chi tiết chức năng» (plan/12, CT-01). Ghi thêm CT-02 (gợi ý xếp lịch ở Lịch ngoài).
- Test: e2e backend `home` (E-HOME-01, 02); Playwright P9–P12, P16 sửa, P10, P30, P31 viết lại, thêm P32; stories 3, 4, 6, 7 và `quickAdd` đổi theo. Chưa chạy e2e, Playwright, build (chờ bạn xem bằng mắt rồi chạy một lượt cuối).

## 20/11/2026 (chiều, sau) — Bỏ ô tìm kiếm; tên Orbit và khối tài khoản (plan/12 7.9, 7.10)

- 7.9: bỏ ô Tìm kiếm khỏi thanh trái (mọi trang đã có trên menu; điện thoại vẫn còn kính lúp ở thanh trên); sửa lỗi nút thu gọn bị dòng giới thiệu đẩy ra ngoài mép.
- 7.10 (QD-40): tên trong app đổi thành «Orbit», dòng phụ «Học tập và làm việc», logo hành tinh có quỹ đạo (`components/brand/OrbitMark.tsx`, `public/icon.svg`, tab trình duyệt dùng `icon.svg`). Email, thông báo đẩy lấy tên từ `backend/src/common/brand.ts`.
- Ngay dưới logo là hàng tài khoản [ảnh, tên ▾] cạnh chuông Thông báo; bấm tên mở bảng Cài đặt, Quản trị (admin), Giao diện Sáng/Tối/Theo máy, Đăng xuất. Bỏ hẳn chân thanh (hết lỗi chuông đè lên tên). Giao diện thêm lựa chọn «Theo máy» (đổi theo hệ điều hành).
- Test: P1, P10, P16 và câu chuyện 4, 6 sửa theo bảng tài khoản; e2e backend `extras-b` đổi tên mong đợi thành «Orbit». `tsc` sạch cả hai phía, jest unit 143/143. Chưa chạy e2e, Playwright, build.

## 20/11/2026 (chiều muộn) — Khung riêng bên trong Không gian (plan/12 Phần 8)

- Theo ý bạn: vào một Không gian là vào «phòng riêng», khác hẳn sảnh ngoài (đối chiếu Canva, Figma, Firebase; tham khảo thêm Notion, Obsidian, Slack, Trello, Jira).
- Máy tính, ở trong: thanh biểu tượng hẹp (Trang chủ có chữ ở trên cùng; Tổng quan, Việc, Ghi chú, Lịch, tính năng đang bật, ＋ Tính năng; dưới cùng Cài đặt Không gian, đồng hồ Tập trung) và thanh trên (biểu tượng màu + tên ▾ để đổi Không gian, nhãn Chỉ xem; thành viên, Chia sẻ, ＋ Thêm, chuông, tài khoản). Màu Không gian làm màu nhấn và dải mỏng ở mép trên. Ở ngoài giữ thanh trái cũ.
- Nền móng: khung ngoài/trong tách riêng, layout chọn theo tầng; một danh mục công cụ dùng chung; bộ màu Không gian tính một lần có kiểm độ tương phản; một hàm `spaceUrl()` cho mọi đường dẫn vào trong (sau đổi sang `/s/<id>/…` chỉ sửa một chỗ).
- Test: P9, P10, P12, P30, P31, câu chuyện 3 và `story-kit` (scopePicker, quickAdd, thêm spaceBar) đổi theo thanh trên. `tsc` sạch. Chưa chạy e2e, Playwright, build.

## 20/11/2026 (tối) — Phân tích tính năng lớn, nhỏ; gom kho ý tưởng

- plan/12 Phần 9: mô hình ba lớp (khu, tính năng nhỏ, tiện ích), luật thêm tính năng (câu hỏi 0–3, 8 chỗ cắm). Bạn chốt: đổi «Việc» → «Công việc», «Ôn tập» → «Học tập»; Mốc thành tab trong Công việc. Chờ chốt lượt 2: khu «Thời gian» (Lịch + Tập trung, thanh trên chỉ có đồng hồ), tách «Thư viện» (lấy về) khỏi «Ghi chú» (tự viết), kênh thông báo ở Cài đặt tài khoản.
- Gom hai tài liệu bạn gửi và các ý ở Phần 9 vào `04_Kho_Y_Tuong.md` mục H (Y-01 → Y-40), giữ nguyên văn ở `plan/y-tuong/`. Đánh dấu chỗ trùng ý cũ và bốn mâu thuẫn cần bàn. Chưa đụng code.
- 23:46: chốt Phần 9 lượt 2 — khu «Thời gian» (Lịch + Tập trung), tách «Thư viện» khỏi «Ghi chú» (trình soạn thảo là tiện ích dùng chung), kênh thông báo đặt ở Cài đặt tài khoản nhưng chưa làm. Ghi phân tích tiện ích trình duyệt, app điện thoại, app máy tính vào plan/04 H6 (Y-41 → Y-44).

## 21/11/2026 — Chốt thứ tự làm tiếp; sửa đổi mật khẩu, tên cũ

- Đọc lại plan/12, 13, 14, 11, 09, 02; chốt thứ tự 7 bước ở plan/12 «Thứ tự làm tiếp». Từ nay mỗi bước báo trước và sau khi sửa. Ghi 9.D: Cài đặt → Tính năng chỉ chứa công tắc, xếp theo khu; dùng và chỉnh ở trong khu.
- Bước 1: A13 (Cài đặt → Đổi mật khẩu luôn bị API từ chối vì giao diện gửi `currentPassword`, máy chủ nhận `oldPassword`) → giao diện gửi `oldPassword`. L8: «Study & Work» → «Orbit» ở tiêu đề thư đặt lại mật khẩu, người gửi thư mặc định, tên lịch, `PRODID`, tên tệp `orbit.ics`, tên tệp xuất `orbit-export-…json`, tiêu đề Swagger, chân hộp tìm kiếm, `MAIL_FROM` mẫu. e2e `account-export` đổi mẫu tên tệp. `tsc` sạch hai phía, jest unit 143/143.
- Bước 2 (dựng khung khu): đổi «Việc» → «Công việc», «Ôn tập» → «Học tập» (giữ «Tất cả việc», «thẻ cần ôn», tiêu đề buổi «Ôn tập»). Mốc thành tab trong Công việc (`/milestones` chuyển về `/tasks?view=milestones`). Khu «Thời gian» (`/calendar`): tab Lịch · Tập trung; nút đồng hồ ở thanh trên (bấm lần 1 bắt đầu ngay, lần 2 mở bảng nhỏ); bỏ «Tập trung» khỏi thanh biểu tượng (`/focus` chuyển về tab). Khu «Thư viện» (`/library`): tab Tất cả · Tệp · Video · Liên kết, «＋ Tài liệu» liên kết không bắt buộc, có tải tệp; Ghi chú không còn hiện tài liệu, tab «Tất cả» và «Bản đồ liên kết». Cài đặt → Tính năng xếp theo khu (`KHU_GROUPS`), Thanh tiến độ chuyển vào đó. Backend: `kind` cho tài liệu, bỏ bắt buộc `url`. Sửa core, stories, stories2 theo tên mới. `tsc` sạch hai phía, jest thư viện 3/3; e2e chưa chạy (chạy một lượt ở bước 5).
- Quy tắc làm việc: Claude đề xuất sửa gì, bạn nói «ok» mới sửa; báo trước và sau khi sửa; mỗi bước một commit.

## 21/11/2026 (sáng) — Rà soát và sửa phần đang có

- 08:30 bạn đổi thứ tự: sửa hết phần đang có, chưa thêm tính năng mới; bạn test hết rồi sửa theo ý; ổn mới thêm tính năng mới. Ghi ở plan/12 «Thứ tự làm tiếp».
- Rà code từng khu, sửa 18 chỗ (plan/12 «Rà soát 21/11», R-01 → R-18): khung chi tiết dùng chung và `?open=` ở mọi trang; luật mở (ghi chú mở trang, mục khác mở khung chi tiết); giữ Không gian khi mở bản đồ, ghi chú; quyền người chỉ xem và người không phải chủ mục; Bảng, Lịch dùng chung ＋ Thêm (bỏ `CreateObjectModal`); gợi ý xếp lịch chỉ ở trong (backend nhận `spaceId`); tên loại mục; ngăn kéo điện thoại; bỏ tìm kiếm trên điện thoại (bỏ `CommandPalette`); Học tập chỉ đếm lượt ôn; khối Thư viện ở Tổng quan; liên kết cũ.
- plan/11 C1 phần còn lại: trang 404, trang lỗi; giới hạn độ dài; bỏ ảnh dicebear, xoá được ảnh đại diện; Swagger tắt ở production; kiểm địa chỉ thông báo đẩy (unit test mới); seed đọc admin từ biến môi trường; biến môi trường mẫu; tệp xuất version 2.
- plan/11 C2: thành viên xem được tệp, liên kết của mục trong Không gian chung; Biên tập viên tải tệp lên; e2e collab E-C2-01..03.
- `tsc` sạch hai phía (kể cả test, seed); jest unit backend 158/158. e2e, Playwright, build chưa chạy (máy ảo không có PostgreSQL). Danh sách xem ở plan/13 «Xem sau rà soát 21/11».

## 21/11/2026 (tối) — Test theo khu; thêm theo khu

- Bạn bắt đầu test theo từng khu, Công việc trước (thứ tự ở plan/13 «Test theo từng khu»). Hỏi lại «Ghi chú hay Soạn thảo»: giữ khu «Ghi chú»; trình soạn thảo là tiện ích dùng chung, như đã chốt 20/11 23:46.
- Nhận xét đầu tiên về cách thêm (plan/13 K1). Claude phân tích; bạn chốt cả ba «ok theo ý bạn»: «Thêm nhanh» ở thanh trên; Lịch thêm Sự kiện là mặc định, có «Việc có hạn»; «＋ Ghi chú mới» mở thẳng trang viết.
- Làm theo plan/12 «Thêm theo khu» (TK-01 → TK-08), hai commit: (1) Việc và Thêm nhanh; (2) Ghi chú, Sự kiện, Tài liệu, Tổng quan, e2e. Thêm P11b, P12b, P12c, P12d. `tsc` frontend sạch (gồm e2e); e2e, Playwright, build chưa chạy.

## 22/11/2026 — Xoá, hoàn tác và chia sẻ; Đợt 1 bỏ phần mời

- Bạn hỏi Thùng rác bên trong, Ctrl+Z, lịch sử (plan/13 K2). Claude phân tích (Notion, Google Docs, Trello, Todoist, Figma), rồi phân tích có nên giữ chia sẻ. Bạn chốt: bỏ hết phần mời, chỉ còn Riêng tư / Công khai, chia sẻ để làm gì thì phân tích sau; bên trong không có Thùng rác, xoá ngay kèm «Hoàn tác», nút ↶ ↷ và Ctrl+Z trong phiên; Thùng rác ngoài giữ, gom theo Không gian, tự dọn 30 ngày; bỏ Lưu trữ mục. Ghi ở plan/12 «Xoá, hoàn tác và chia sẻ», QD-41. Bạn giao làm cả ba đợt, test sau.
- Đợt 1 (bỏ phần mời): migration trả mục về chủ Không gian rồi bỏ bảng thành viên, lời mời, bình luận, hoạt động; module `collab` thay bằng `access` (chỉ chủ); `isPublic` ở danh sách Không gian; liên kết công khai tắt khi Không gian ở Thùng rác. Frontend: tab «Chia sẻ» (Riêng tư / Công khai), nút Chia sẻ / Công khai ở thanh trên, lọc «Công khai»; bỏ trang lời mời, giao việc, bình luận, hoạt động, mọi chỗ «Chỉ xem». Sửa e2e backend và Playwright (P7, P8, câu chuyện 2, 5). Trước commit có tag `truoc-bo-moi`. `tsc` sạch hai phía, jest unit 158/158; e2e, Playwright chưa chạy.
- Đợt 2 (xoá, Thùng rác, Lưu trữ): xoá ở khung chi tiết, Bảng, ghi chú là xoá ngay kèm «Hoàn tác» (`useTrashWithUndo`), bỏ hộp hỏi ở Bảng; Thùng rác gom theo Không gian, ghi «còn N ngày»; cron tự dọn sau 30 ngày (QD-36); bỏ Lưu trữ từng mục (migration bỏ `archived_at`, `ARCHIVED`), trang Lưu trữ chỉ còn Không gian. QD-42, QD-43. e2e E-ST-07, Playwright P33, P34. `tsc` sạch hai phía.
- Đợt 3 (hoàn tác, làm lại): `UndoProvider` giữ mỗi Không gian một chồng trong bộ nhớ; nút ↶ ↷ ở thanh trên (máy tính, điện thoại), Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (bỏ qua khi đang gõ, khi có hộp thoại). Ghi thêm, xoá, tick xong / mở lại, kéo thẻ ở Bảng; nút «Hoàn tác» trên thông báo xoá dùng chung. QD-44, Playwright P35.

## 22/11/2026 (sáng) — Bỏ tải tệp; khung chi tiết việc; tạo bản sao

- Bạn chốt K3 theo đề xuất (trạng thái tự đặt có 4 nhóm, làm sau; thẻ kiểu sheet vào Kho ý tưởng Y-48) và giữ Danh sách chung một bộ việc với Bảng. Nhận xét K4: không cho tải tệp, kể cả ảnh, PDF, vì lên mạng phải lo chỗ lưu và bảo mật; tận dụng Google Drive… Nhận xét K5: khung chi tiết việc giữ gì, bỏ gì; chuyển hay sao chép. Bạn «ok» cả ba (plan/12 «Tệp và khung chi tiết việc»), việc con chọn «Các bước».
- Commit 1 (QD-45): bỏ module `attachments`, migration `20261122020000_bo_tep_dinh_kem` xoá bảng `attachments`; Thư viện còn Tất cả · Liên kết · Video, loại `other` cho tài liệu chưa có link; «＋ Tài liệu» chỉ dán liên kết, nhận ra Google Docs, Drive, YouTube… (`lib/link-source.ts`); xuất dữ liệu phiên bản 4. e2e: E-AT-01..04 thay bằng E-AT-05, sửa E-ST-04, E-ST-07, E-LB-01b, xuất dữ liệu; Playwright P12d. `tsc` sạch hai phía; jest unit 157/157.
- Commit 2 (QD-46): khung chi tiết việc. Bỏ đổi loại (cả API `convert-type`); ⋯ → chuyển Không gian không hỏi, có Hoàn tác (`useMoveToSpaceWithUndo`), việc rời Mốc cũ, Mốc kéo theo việc của nó (sửa lỗi Mốc x/y sai sau khi chuyển); mô tả bấm để sửa; «Các bước» (`lib/steps.ts`, ô tick trong `MarkdownView`, đếm ở Danh sách và Bảng); «Đang chờ», «Mục liên quan»; «Xong» → «Đóng». Backend: `PARENT_OF` chỉ từ Mốc tới việc cùng Không gian; migration `20261122030000_cha_con_chi_cho_moc`; seed đổi việc con thành các bước. Test: unit 8, 8b; e2e E-PL-10, E-PL-11, E-OS-08, sửa E-CO-07, E-LK-04, đổi loại 404; Playwright P27, P36, câu chuyện 1, 2. `tsc` sạch hai phía; jest unit 158/158.
- Commit 3 (QD-47): «Tạo bản sao ở» trong nút ⋯ (Không gian hiện tại đứng đầu); API `POST /objects/:id/copy` (tên thêm «(bản sao)» khi cùng Không gian, các bước bỏ tick, việc về Cần làm, giữ Mốc khi cùng Không gian, không chép Đang chờ, Mục liên quan); `useCopyWithUndo` (thông báo có «Mở», «Hoàn tác», ghi vào ↶). Test: unit `copy.spec`; e2e E-CP-01..03; Playwright P37.

## 22/11/2026 (trưa) — Bỏ «Đang chờ»; cột tự đặt

- Nhận xét K6 (08:17): mô tả chỉ để soạn ghi chú và phải đóng được ô soạn; bỏ «Đang chờ»; «Mục liên quan» thiết kế lại sau (Y-50); cột tự đặt chọn cách A (các cột nằm cạnh nhau, gom dưới nhãn nhóm).
- Commit 4 (QD-48): bỏ «Đang chờ» ở cả giao diện và máy chủ (khoá, cảnh báo dời hạn, thông báo mở khoá, danh sách bị chặn ở gợi ý, chuỗi phụ thuộc của mẫu, `planning/graph.ts`); API không nhận DEPENDS_ON; migration `20261122040000_bo_dang_cho` đổi liên kết chờ cũ thành «Liên quan». Test: E-PL-12..14 thay các test phụ thuộc, thông báo mở khoá, mẫu, gợi ý xếp lịch; unit planning, mẫu; Playwright P36 và hai câu chuyện.
- Commit 5 (QD-49, máy chủ): module `column` (cột tự đặt theo Không gian, 4 nhóm cố định), migration `20261122050000_cot_tu_dat`; tạo cột mặc định khi tạo Không gian (cả «Không gian của tôi» khi đăng ký, tạo từ mẫu); `columnId` ở tạo / sửa việc và kéo thẻ; chuyển Không gian về cột đầu nhóm; xuất dữ liệu phiên bản 5. Test: unit U-CL-01..07, e2e E-CL-01..08, sửa xuất dữ liệu, unit Không gian. `tsc` sạch; jest unit 158/158.
- Commit 6 (QD-49, giao diện): Bảng vẽ theo cột của Không gian, cột cùng nhóm gom dưới nhãn «Nhóm … · N cột»; «Sửa cột» (`ColumnEditor`: thêm, đổi tên, ↑ ↓, xoá); ô Trạng thái ở khung chi tiết liệt kê cột theo nhóm; Danh sách ghi tên cột riêng; thêm việc ngay trong cột tự đặt; hoàn tác tick, kéo thẻ trả về đúng cột; tên mặc định thống nhất Cần làm · Đang làm · Xong · Đã huỷ. Playwright P38, sửa P11b. `tsc` frontend sạch.

- Commit 7 (QD-50): nhận xét 12:27 kèm lời khuyên của một AI khác về ô tick «Các bước»: lời khuyên đúng, chọn phương án 1 (tách giao diện, vẫn lưu trong mô tả). Khung chi tiết: «Mô tả» chỉ ghi chú, có «Thu gọn»; «Các bước» khối riêng có thanh tiến độ, sửa, xoá từng bước, gợi ý đánh dấu xong; nhãn bước ở Danh sách, Bảng. Playwright P36. `tsc` frontend sạch.
- Các lần sửa QD-50 sau khi bạn xem (12:42 → 13:13): mô tả gõ được dấu cách, xuống dòng; mô tả của việc chỉ để soạn, bỏ `[[ ]]` (Y-51); «Các bước» hai chế độ với nút gạt ☑ | ✎, một dạng dòng; sửa lỗi `removeChild` khi Esc gỡ ô đang gõ. Lỗi máy chủ «Unknown argument columnId» là do Prisma client chưa sinh lại: tắt máy chủ, `npx prisma migrate deploy`, `npx prisma generate`.

## 22/11/2026 (chiều) — Cột chỉ ở Đang làm; giao diện Bảng

- Nhận xét 13:25: ↑ ↓ ở chế độ sửa các bước để mờ thay vì để trống (xong, `03b15c6`); hỏi cột tự đặt nên cho cả 3 nhóm hay chỉ Đang làm; muốn Bảng đẹp, hợp lý hơn. Mình đồng ý chỉ Đang làm, phân tích Bảng (khung lồng khung, thẻ rối, hai chỗ thêm việc, màu đặt cứng, cột Xong dài mãi, điện thoại không kéo được); bạn bảo cứ làm (13:31).
- Commit QD-51: cột tự đặt chỉ ở nhóm Đang làm (máy chủ, migration `20261122060000_cot_chi_o_dang_lam`, «Sửa cột» chỉ còn Đang làm). `tsc` sạch hai phía; jest unit 159/159.
- Commit QD-52: Bảng làm lại theo bản phác (dải cột, thẻ gọn, ⋯ trên thẻ có «Sang «cột»», sửa cột Đang làm ngay trên Bảng, cột Xong 10 việc gần nhất); bỏ «Sửa cột». Playwright P33, P38. `tsc` frontend sạch.

## 22/11/2026 (chiều) — Khu Ghi chú

- Nhận xét 14:25 (K9): bỏ phím tắt; nhãn «📁 Test» và lọc theo thẻ ôn trên danh sách là thừa, chức năng nào rõ chức năng đấy; chuyển / sao chép ghi chú như Công việc; chọn cách soạn (Markdown, chữ thuần hay thanh công cụ); bản đồ trắng. Mình phân tích, đề xuất; bạn «ok» (15:13) và chốt bản đồ: hiện mọi ghi chú, liên kết do mình tự đặt, như Obsidian.
- Commit QD-53: ghi chú chỉ để viết (bỏ phím tắt, thẻ ôn khỏi Ghi chú, nhãn thừa; ⋯ chuyển / sao chép). `tsc` sạch hai phía.
- Commit QD-54: bản đồ chỉ ghi chú (mọi ghi chú, liên kết tự đặt), dòng «Liên kết» trên trang ghi chú. `tsc` sạch hai phía.
- Commit QD-55: trình soạn ghi chú trực quan (Tiptap, lưu Markdown), một chế độ, thanh công cụ. Đã thử chuyển Markdown qua lại và chạy thử trình soạn trong jsdom. `tsc` sạch. Cần `npm install` ở frontend.

## 22/11/2026 (tối) — Mail tuần 12; nối ghi chú với việc

- Viết mail báo cáo tuần 12 theo mẫu cũ (kế hoạch tuần tới: hoàn thiện quyển báo cáo), lưu ở `meeting/Tong_Hop_Email_Bao_Cao.md`.
- Bạn hỏi nối ghi chú với việc: gộp theo trạng thái, ghi chú có trạng thái, bảng trung gian hay lẻ hai bên (K10). Mình phân tích, chọn giữ riêng và nối bằng liên kết; bạn «ok».
- Commit QD-56: dòng «Liên kết» trên ghi chú có việc (tick, hạn, mở khung chi tiết tại chỗ, «＋ Việc mới»); mục «Ghi chú» trong khung chi tiết việc. `tsc` sạch.
- Nhận xét 23:43: thêm liên kết đang khó; bản đồ là để nối. Commit QD-57: chế độ Nối trên bản đồ, «Nối trên bản đồ» từ trang ghi chú, tab «Bản đồ». `tsc` sạch.

## 22–23/11/2026 (đêm) — Bản đồ thành khu riêng

- Nhận xét 23:50 (ảnh) và 23:53 (K12): bản đồ vẫn nằm trong Ghi chú, tưởng phải ở menu; phải hiện cả việc lẫn ghi chú; nó đi cùng tính năng liên kết nên bắt buộc có. Mình đồng ý cả ba, đề xuất QD-58 kèm sửa dòng chữ lạc ở góc dưới trái (hai lớp CSS trùng tên); bạn «ok» 23:55.
- Commit QD-58: khu «Bản đồ» trên thanh trái, luôn có (ghi chú chấm tròn, việc ô vuông; bấm việc mở khung chi tiết tại chỗ; hai việc không nối thẳng); «Nối trên bản đồ» ở cả khung chi tiết việc; Ghi chú chỉ còn danh sách. `tsc` sạch hai phía; jest unit 159/159.
- Nhận xét 00:12 (ảnh): đường nét đứt khi nối bị lệch so với chuột. Nguyên nhân: khung vẽ cố định 1000×700 trong khung màn hình rộng hơn (hình thu nhỏ, đặt giữa) mà vị trí chuột tính như hình kéo dãn hết khung; cùng lỗi làm kéo chấm, kéo nền, phóng to không bám chuột. Bạn «ok» 00:17. Sửa: khung vẽ khớp đúng cỡ khung (đo bằng ResizeObserver, 1 đơn vị = 1 điểm ảnh), đổi toạ độ chuột tính cả lề; bản đồ dùng hết bề ngang. Thử trong jsdom với khung 1380×575: đầu đường nét đứt trùng chuột (lệch 0). `tsc` sạch.
- Nhận xét 00:27 (K14): sắp xếp lại các chấm rồi tải lại thì mất. Mình đề xuất lưu vị trí trên máy chủ (QD-59); bạn «ok» 00:33, hỏi thêm giới hạn phóng to và kéo (K15).
- Commit QD-59: bảng `map_positions` (migration `20261123010000_vi_tri_ban_do`), lưu khi kéo, mục mới tự đặt không làm chấm cũ nhảy, lọc chỉ ẩn hiện, «Xếp lại» có Hoàn tác. Thử trong jsdom (tự đặt lần đầu, kéo, mục mới, bật tắt lọc, Xếp lại). `tsc` sạch hai phía; jest unit 160/160 (thêm 8c).
- Bạn hỏi 00:33 (K15): phóng to, kéo xa được tối đa bao nhiêu, số nào hợp lý. Mình phân tích và đề xuất; bạn «ok tạm trước» 00:43.
- Commit QD-60: tối đa 300%, tối thiểu 30% (thấp hơn khi chưa vừa khung), dưới 60% ẩn nhãn, cuộn theo độ dài, kéo nền giữ giữa khung trong vùng bản đồ, kéo chấm trong khung, nút − / % / ＋. Thử trong jsdom (một nấc ×1,149; chạm 300%, 30%; bàn di chuột ×1,0056; kéo nền dừng ở 3/4 khung; chấm dừng cách mép 20). `tsc` sạch.

## 23/11/2026 (sáng) — Gộp Thư viện vào Ghi chú

- Bạn hỏi 09:59 (K16): Thư viện (tài liệu, video) có nên gộp vào Ghi chú. Mình phân tích ba cách (giữ hai khu, thành tab, gộp hẳn), chọn gộp hẳn: liên kết, video là ghi chú có nguồn. Bạn «trước mắt gộp, sau xử lý riêng» 10:02.
- Commit QD-61: migration `20261123020000_gop_thu_vien_vao_ghi_chu` (tài liệu thành ghi chú có nguồn, đánh dấu `tuThuVien`; `REFERENCES` thành liên kết thường), bỏ khu Thư viện, dòng «Nguồn» trên trang ghi chú, tab «Tất cả | Liên kết | Video», «＋ Từ liên kết», Thêm nhanh «Liên kết», `/library` về Ghi chú. `tsc` sạch hai phía; jest unit 160/160.

## 23/11/2026 (sáng) — Bắt đầu khu Thời gian

- Bạn mở khu Thời gian (10:36, kèm ảnh Google Lịch: Tuần, Ngày, Tháng, Năm, Lịch biểu): thiết kế lại cho đẹp; có nên giữ tích hợp lịch ngoài; việc có hạn và sự kiện khác nhau thế nào. Mình phân tích (lưới giờ, bốn chế độ, FullCalendar; ba hướng đồng bộ; việc có hạn là một mục hiện hai chỗ, sự kiện chỉ ở Thời gian). Bạn nói rõ (10:42): muốn bỏ kết nối Google Calendar; hỏi sự kiện có liên kết không. «ok» bỏ (10:45).
- Commit QD-62: bỏ đồng bộ lịch `.ics` (module `calendar`, tab «Kết nối» của Cài đặt), migration `20261123030000_bo_dong_bo_lich`. `tsc` sạch hai phía; jest unit 153/153.
- Bạn hỏi (10:45): sự kiện nối với ghi chú thì có phải làm khu quản lý sự kiện như Công việc không. Mình trả lời: lịch là nơi quản lý sự kiện (không có trạng thái nên không cần Danh sách, Bảng; Lịch biểu đóng vai danh sách). Bạn «ok» cách 2 (10:51).
- Commit QD-63: sự kiện nối với ghi chú (mục «Ghi chú» trong khung sự kiện, chip sự kiện trên trang ghi chú, nhóm «Sự kiện» khi thêm liên kết, hình thoi trên Bản đồ chỉ cho sự kiện đã nối). `tsc` sạch hai phía.
- Commit QD-64: thiết kế lại lịch bằng FullCalendar (Ngày · Tuần · Tháng · Lịch biểu, lưới giờ có hàng «Cả ngày» và đường «bây giờ», việc có ô tick, bấm hoặc kéo chọn ô trống để thêm đúng giờ, kéo để dời hay đổi thời lượng có Hoàn tác, lọc Sự kiện · Việc · Khối giờ, «Gợi ý xếp lịch» thành nút mở hộp). Thêm gói `@fullcalendar/react`, `temporal-polyfill`. `tsc` sạch; chạy thử trong jsdom: bốn cách xem, tick, mở khung chi tiết, lọc, nhớ cách xem, cách tính giờ mới khi kéo, dựng được trên máy chủ. Playwright P48 mới (bạn chạy).
- Bạn hỏi (12:08, 12:18) sao thêm sự kiện mà bản đồ chưa có: do QD-63 chỉ hiện sự kiện đã nối với ghi chú. Bạn đề xuất (12:24) thiết kế lại Bản đồ: mặc định chỉ mục đã nối, «Tất cả», ô tìm, bấm mục rồi «＋ Nối với…» tìm và nối. Mình đồng ý, thêm chi tiết (sự kiện hiện đủ trừ khối giờ và các lần đã qua của sự kiện lặp chưa nối; dòng «Còn N mục chưa nối»; bỏ chế độ «Xem | Nối»). «ok» 12:26: làm thành QD-65 ngay sau khi test xong khu Thời gian (plan/13 K18, plan/04 Y-52).
- Bạn hỏi (12:31) có nên thêm timeline: giữ khu Thời gian bốn cách xem; timeline là cách xem việc, ghi vào Công việc, làm sau, bàn sau (plan/04 Y-53). Bạn coi như test xong khu Thời gian (12:33), chuyển sang sửa Bản đồ.

## 23/11/2026 (chiều) — Thiết kế lại Bản đồ

- Bạn coi như test xong khu Thời gian (12:33), chuyển sang sửa Bản đồ. Mình phác thảo (ô tìm, «Đã nối | Tất cả», khung bên phải với «＋ Nối với…»), bạn «ok» 15:28.
- Commit QD-65: máy chủ trả sự kiện như việc (trừ khối giờ, lần đã qua của sự kiện lặp chưa nối ghi chú), kèm hạn, giờ bắt đầu; bỏ chế độ «Xem | Nối»; ô tìm ra cả mục đang ẩn; mặc định «Đã nối», nhớ lựa chọn; khung bên phải (Mở, Liên kết, ＋ Nối với…). `tsc` sạch hai phía; jest unit 153/153; chạy thử trong jsdom: chọn mục làm mờ mục khác, đưa tới mục, khung hẹp lại vẫn thấy mục đang chọn, danh sách nối đúng luật (việc, sự kiện chỉ nối với ghi chú), tạo ghi chú mới. Playwright P5, P42, P43 viết lại, P49 mới (bạn chạy).

## 23/11/2026 (chiều tối) — Làm lại khu Học tập

- Bạn gửi ảnh trang Học tập (15:54): còn logic cũ, chưa tạo được thẻ; hỏi là học tập hay ôn thẻ, quiz; nên làm theo kiểu nào (Quizlet, Wayground, Anki…). Mình phân tích các app, đề xuất bộ thẻ, ôn hôm nay, kiểm tra. Bạn hỏi (15:59) sao thẻ lại gắn chặt với ghi chú, tưởng tách riêng và nối bằng liên kết như các phần khác: sửa đề xuất, bộ thẻ là loại mục riêng nối với ghi chú. Bạn (16:06): tách phần cần trước, phần thêm làm sau nhưng phải ghi lại; hỏi có nên có thư mục chứa nhiều bộ. Bạn chốt (16:11): bỏ thư mục, bộ thẻ lên Bản đồ luôn, phần nào làm luôn được thì làm, còn lại ghi lại để khi quay lại đọc kỹ, không sót; «bắt đầu».
- Commit QD-66: loại mục `DECK`, hai migration (chuyển thẻ cũ vào bộ, giữ lịch ôn), API bộ thẻ, giới hạn 20 thẻ mới mỗi ngày mỗi Không gian; tab «Ôn hôm nay» · «Bộ thẻ», trang một bộ (thêm bằng Enter, dán nhiều dòng, đảo mặt, sửa, xoá có Hoàn tác, mục «Ghi chú»); bộ thẻ trên Bản đồ (lục giác) và trang ghi chú. `tsc` sạch hai phía; jest unit 153/153; chạy thử trong jsdom với máy chủ giả: thêm bằng bàn phím, dán nhiều dòng, đảo mặt, sửa, Esc, xoá rồi Hoàn tác, Hoàn tác cả lượt dán, đổi tên, nối ghi chú, xoá bộ, bộ ở Không gian khác tự chuyển Không gian, tạo bộ, ôn (chip, đáp án, ghi chú nguồn, chấm), Bản đồ (nhóm nối đúng luật), chip trên trang ghi chú, Học tập tắt thì ẩn. Playwright P2, P3, câu chuyện Lan sửa, P50 mới; e2e study viết lại (bạn chạy). Phần làm sau ghi ở plan/04 Y-54 → Y-63.
- Bạn báo backend sập khi khởi động (17:06): plugin Swagger ghi đường dẫn tuyệt đối tới `src/study/dto/study.dto` cho thẻ lồng nhau (máy có chữ «ĐATN» trong đường dẫn). Commit `f62f607`: thêm `@ApiProperty({ type: () => [CardInputDto] })` như `AcceptBlocksDto`. Kiểm trong VM bằng `nest build` thật, làm hỏng mọi đường dẫn của plugin rồi dựng toàn bộ Swagger: có bản sửa thì dựng được (75 đường dẫn), không có thì lỗi như máy bạn.

## 23/11/2026 (tối) — Tạm xong các khu, phân tích kho ý tưởng

- Bạn (23:26): tạm coi như xong hết; tầng ngoài, Cài đặt, Tổng quan để sau khi xong hết, ổn hết; bỏ «Tính năng» khỏi menu vì thuộc Cài đặt; tiếp theo phân tích toàn bộ phần đã ghi để làm sau, thêm bớt, trao đổi rồi chốt (plan/13 K21).
- Bỏ lối tắt «＋ Tính năng» (thanh biểu tượng) và «+ Thêm tính năng» (thanh trái); bật tắt chỉ ở ⚙ Cài đặt → Tính năng. `tsc` sạch.
- Phân tích lại toàn bộ kho ý tưởng và các phần «làm sau» (plan/15). Theo lịch spec/08 (đóng băng 30/11), đề xuất đợt tính năng cuối 6 mục: «Tạo thẻ» trong ghi chú kèm gợi ý AI, lịch hiện đủ lần lặp, video YouTube trên trang ghi chú; nếu còn thời gian thì thêm tab Kiểm tra, «Có nhắc tới», dời việc quá hạn. Các mục còn lại xếp vào «Làm nếu kịp», «Hướng phát triển» (gom cho Chương 5), «Bỏ» hoặc «Đã có». Chờ bạn chốt (4 câu ở plan/15 mục 8).

## 24/11/2026 — Khu Công việc lượt 2

- Bạn (00:04): tạm theo bản tổng kết plan/15; làm thì đọc thêm các ghi chú; bắt đầu từ Công việc, liệt kê tính năng, vấn đề để làm luôn. Mình liệt kê 10 mục (5 tính năng, 5 chỗ sửa). Bạn (00:10): thêm cả các mục «hướng phát triển» của Công việc (Gantt, bảng dữ liệu, hoàn tác khi sửa, chọn nhiều việc), làm một thể; hỏi về AI (plan/13 K22).
- Commit sửa nhỏ Danh sách (CV1–CV5): tìm không dấu (cả mô tả), xếp trong nhóm theo hạn rồi ưu tiên rồi việc mới, dấu ↻ kèm luật lặp, ô ước lượng nhận «2h», «1h30», «45p», nhóm «Đã huỷ», «Xem thêm» ở «Xong gần đây». `tsc` sạch; chạy thử trong jsdom.
- Commit QD-67: dời việc quá hạn một chạm (đầu nhóm «Quá hạn», nút 📅 từng việc, khối Hôm nay ở Trang chủ), «Bỏ qua lần này» cho việc lặp (`POST /objects/:id/skip`). Đổi tên tham chiếu QD-67, QD-68 cũ của Học tập thành Y-54, Y-55. `tsc` sạch hai phía; jest unit 153/153; chạy thử trong jsdom.
- Bạn (00:37): «ok» làm hết các mục của khu Công việc (cả 4 mục phát triển), đã thêm khoá AI, test sau. Commit QD-68: gõ lặp lại ở ô thêm việc (unit U-QA-30 → 34, P55).
- 24/11 00:40–01:01: máy mất kết nối với phiên làm việc; bạn thêm lại thư mục thì nối được. Commit QD-69: tab Mốc rõ hơn (dòng thời gian, mở mốc xem việc, thêm việc vào mốc; tên mốc ở Danh sách). e2e E-SC-05, P56.
- Commit QD-70: ✨ Gợi ý các bước cho việc (POST /ai/steps; U-AI-05, U-AI-06, E-AI-05, P57).
- Commit QD-71: thời gian tập trung của từng việc (GET /study/objects/:id/focus; E-BS-04, P58).
- Commit QD-72: hoàn tác khi sửa ở khung chi tiết (useRecordEdit, useUpdateWithUndo; P59).
- Commit QD-73: chọn nhiều việc ở Danh sách, thanh thao tác (PUT /objects/:id/milestone; E-SC-06, P60).
- 24/11 09:37: bạn nhắn «tiếp tục». Commit QD-74: ngày bắt đầu của việc, tab Bảng tính (E-SC-07, P61).
- Commit QD-75: tab Dòng thời gian (Gantt) của việc (P62).
- Kiểm tra cuối khu Công việc lượt 2: tsc sạch hai phía; jest unit 160/160; nest build và dựng Swagger 79 đường dẫn (cả khi phá require của plugin); chạy thử jsdom chọn nhiều, Bảng tính, Dòng thời gian. Sửa test cũ bấm tab «Bảng» cho khớp đúng chữ (có thêm tab «Bảng tính»). Tóm tắt ở Project: `claude/khu-cong-viec-tom-tat.md`.
- 24/11: bạn chốt bỏ hẳn «mô tả», làm lại ghi chú, giải thích lại Mốc, để AI làm riêng sau. Commit QD-76: bỏ mô tả, các bước thành cột `steps`, `description` đổi thành `body` chỉ cho ghi chú (migration kiểm trên PostgreSQL thật; U-BD, E-BD, P36, P37, P57).
- Commit QD-78: «＋ Ghi chú mới» mở trang viết nối sẵn, «Nối trên bản đồ» thành chế độ nối, bản đồ luôn kèm mục đang nối (`includeId`; P63).
- Commit QD-79: viết lại giải thích Mốc. Ghi QD-77 (làm lại AI) để làm riêng.
- 24/11 12:09: Gemini chạy kiểm thử (backend unit 164/164, e2e 223/225, `next build` đạt, Playwright 51/69). Đọc trace: sửa chế độ nối trên bản đồ phóng to làm mục khác ra ngoài khung (P42, P43), trang ghi chú lưu đè nội dung trống ngay khi mở (P3), test lệch (P50, P57, P63, câu chuyện 1). Commit `45a4f21`.
- Bạn muốn tick các bước ngay ở Danh sách. Bản đầu mở ngay dưới dòng (`44de828`); bạn thấy chưa ổn, đổi sang khung nổi (QD-80, P64).
- 24/11 12:56: bạn nói rõ ý: ở Danh sách bấm vào dòng là tick, sửa bằng nút riêng; các bước thả xuống rộng bằng cả khối. Bấm thử hai cách trong chat, bạn chọn A (13:19). Commit QD-81, bỏ khung nổi QD-80.
- 24/11 14:57: bạn chọn phương án 1 cho Mốc và Dòng thời gian («làm theo ý bạn, test sau»). Commit QD-82: bỏ dải chấm ở tab Mốc, «＋ Thêm mốc…» trong các ô chọn mốc, Bảng ghi tên mốc, khung của mốc gọn lại (P56, P65).
- Phân tích lại khu Ghi chú vào plan/15 mục 4.2 (đang có, 8 vấn đề, bảng đề xuất G-1 → G-12 cùng các mã cũ); chờ bạn chọn.
- 24/11 15:24: bạn chọn làm hết khu Ghi chú. Commit theo thứ tự G-1, #3 + Y-25, #1, #5, G-2, G-3 + Y-04, G-4 + G-5, G-6 (QD-83). tsc sạch, jest 164/164; Playwright (P66 → P73) và e2e backend (E-LB-01c) chưa chạy được ở đây, bạn chạy.
- 24/11 20:43: bạn giao viết tiếp các khu còn lại và một tệp bàn giao để người khác làm, Claude kiểm lại sau. Viết lại plan/15 mục 4.3 → 4.11; tệp bàn giao plan/16 (36 mục chia đợt A, B, C, kèm luật, quy ước, đặc tả, cách kiểm). Rà mã thấy thêm: bộ thẻ trong Thùng rác báo «Không tìm thấy» (e2e `study` đỏ); phiên tập trung không gắn mục không thuộc Không gian nào; công tắc thư tổng kết tuần không làm gì; «Tạo thẻ» hiện cả khi tắt Học tập (lỗi của QD-83); hai ca e2e `reports` đỏ vào thứ Hai, thứ Ba.

## 24/11/2026 — Đợt bàn giao (plan/16)

- 24/11 22:49: GC-1 nút «Tạo thẻ» chỉ hiện khi Không gian bật Học tập. Đã chạy: tsc hai phía, Playwright P68 xanh.
- 24/11 22:50: HC-1 mở được bộ thẻ trong Thùng rác và sửa TD-1. Đã chạy: tsc hai phía, unit backend, e2e study (10/10), Playwright P74 xanh.
- 24/11 22:56: TG-5 sửa hộp «Thêm vào lịch» không đè giờ kết thúc (TD-3). Đã chạy: tsc hai phía, Playwright P12c, Câu chuyện 3 xanh.
- 24/11 22:58: TD-2 sửa e2e `reports` dùng `startOfLocalWeek(now) - 3 ngày` (rơi vào 00:00 thứ Sáu tuần trước, luôn nằm trọn trong tuần trước dù chạy vào bất kỳ thứ nào trong tuần). Đã chạy: tsc backend, e2e `reports` (7/7) xanh.
- 24/11 23:01: TD-4 sửa P26 dùng 10:00 hôm nay (không phụ thuộc giờ/chủ nhật) và sửa `TimeCalendar.module.css` (`.space` không ép `.title` về 0px ở cột hẹp). Đã chạy: tsc frontend, Playwright P26 xanh.
- 24/11 23:03: TQ-1 khối «Lịch ba ngày» ở Trang chủ ghi «Cả ngày» cho việc chỉ có ngày và sự kiện cả ngày, xếp lên đầu ngày. Đã chạy: tsc frontend, Playwright P32, P75 xanh.
- 24/11 23:04: TQ-5 sửa chữ cũ («tài liệu», «bài học đúc kết») và tìm Không gian không dấu (`fold`). Trang chia sẻ công khai vẫn trả và hiện tên `DECK`, nên giữ cụm «tên các bộ thẻ». Đã chạy: tsc frontend, Playwright P21, Câu chuyện 5 xanh.
- 24/11 23:06: BD-2 sửa dòng phụ trang Bản đồ (kể cả sự kiện, bộ thẻ) và đổi đường dẫn cũ `/graph` → `/map`. Đã chạy: tsc frontend, Playwright P22 xanh.
- 24/11 23:07: KT-4 thêm biến `--code-string`, `--code-number`, `--code-keyword` trong `globals.css` cho cả hai nền (tương phản với `--surface-hover`: nền sáng `#f1f3f4` đạt 5.68 / 5.43 / 6.38:1; nền tối `#2d2f31` đạt 8.82 / 8.05 / 7.28:1). Đã chạy: tsc frontend, Playwright P72 xanh.
- 24/11 23:11: TD-6 chạy và sửa test QD-83. `E-LB-01c`, `P67`, `P68`, `P70`, `P72`, `P73` xanh ngay; `P66` đỏ do `ObjectDetailDrawer` chưa gọi `onClose()` trong `openMap`/`newNote`/`viewNotes` trước `router.push` (sửa luôn lỗi cũ ở `P63`); `P69` và `P71` đỏ do trùng selector khi không có `exact: true` (sửa test). Đã chạy lại `tsc` frontend và `P66` → `P73` đều xanh.
- 24/11 23:23: TD-5 sửa các ca Playwright đỏ còn lại. Sửa 4 lỗi giao diện: `FocusProvider` thêm cờ `started` để bấm «Tạm dừng» ngay không làm `pristine` đóng bảng (P23); `notes/[id]/page.tsx` giữ skeleton khi `scopeId !== ownSpaceId` tránh remount `HomeShell` → `SpaceShell` giữa lúc gõ (`P3`, `P13`, `P39`, `P41`, `P46`); `TaskAdd` hoãn thu gọn `variant="row"` 150ms khi rời ô tránh đẩy dòng việc lên giữa `mousedown` và `mouseup` (`P35`, `P65`); `GraphScreen`/`GraphView` giữ `selectedId`/`scope` sẵn khi có `?from=` và đo khung thực trong `fitSignal` (`P42`, `P63`). Sửa selector cũ trong test (`P55`, `P59`, Câu chuyện 2, Câu chuyện 4). Đã chạy `tsc` frontend sạch và các ca lẻ đều xanh.
- 24/11 23:34: Kiểm chứng cuối Đợt A: backend `tsc` sạch, unit 164/164 (21 bộ), e2e 226/226 (24 bộ), `build` + `check:build` (79 đường dẫn Swagger); frontend `tsc` sạch, `next build` (23/23 trang), Playwright `--workers=1` đạt **81/81** (0 hồi quy so với điểm xuất phát 10.1). Cập nhật mã commit và bảng kết quả vào `plan/15`, `plan/16`; tạm dừng chờ Hoàn chốt Đợt B.

## 25/11/2026 — Đợt bàn giao (plan/16)

- 25/11 11:20: KT-1 dọn phần còn sót trong CSDL (QD-84, migration `20261125000000_don_csdl`; ERD: 17 bảng; xuất dữ liệu v7; CaptureType đổi `'REFERENCE'` → `'LINK'`). Số dòng `object_relations` trước: `RELATES_TO 189, PARENT_OF 35, SPAWNED_FROM 4, LEARNED_FROM 2, LEARN_FOR 1`; sau: `RELATES_TO 195, PARENT_OF 35`. `prisma migrate diff` rỗng. Đã chạy: `git grep`, `tsc` hai phía, unit 164/164, full e2e 226/226, `build` + `check:build` (79 đường dẫn), Playwright 11/11 (`P3`, `P12d`, `P33`, `P39`, `P46`, `P47`, `P50`, `P63`, `P66`, Câu chuyện 1 & 6).
- 25/11 11:28: TG-1 lịch hiện đủ các lần lặp (QD-85). Backend: `occurrencesBetween` (`U-OC-01 → 04`), `GET /views/calendar?expand=1` (`E-CAL-01 → 03`). Frontend: `CalendarScreen` tải theo `datesSet` (`keepPreviousData`), lần dự kiến có `↻` không kéo được, bấm mở `seriesId`; `TodayScreen` và `SpaceOverview` dùng `expand=1`. Đã chạy: `tsc` hai phía, unit 168/168, e2e `calendar` 3/3, Playwright `P76`, `P48`, `P12c`, `P26`, `P32` xanh.
- 25/11 11:37: TG-4 phiên tập trung ghi Không gian và danh sách phiên hôm nay (QD-86). CSDL: migration `20261125010000_phien_tap_trung_khong_gian` thêm `study_sessions.space_id` và điền lại từ `space_objects` (`prisma migrate diff` rỗng). Backend: `POST /study/sessions` nhận `spaceId?`, thêm `GET /study/sessions`, cập nhật lọc ở `getStats` và `reports.service` (`E-FS-01 → 03`). Giao diện: `FocusProvider` gửi `spaceId`, `FocusTab` hiện thẻ «Hôm nay» và danh sách «Phiên hôm nay». Đã chạy: `tsc` hai phía, unit 168/168, e2e `study` + `reports` 19/19, Playwright `P77`, `P23`, Câu chuyện 4 xanh.
- 25/11 11:41: TG-2 đồng hồ Tập trung giữ qua tải lại trang (QD-87). `FocusProvider` lưu theo `orbit.focus.<userId>` (dùng `hydratedUser` state để tránh effect lưu ghi đè trước khi đọc lại dưới StrictMode; ghi `savedEndAt` đồng bộ trước khi gọi `saveSession` khi hết giờ lúc đóng trang), `logout` xoá `orbit.focus.*`, `Pomodoro` cập nhật dòng gợi ý. Đã chạy: `tsc` frontend, Playwright `P78`, `P23`, `P77` xanh.
- 25/11 11:46: TG-3 gom nhóm ô «Đang học / làm gì?» thành `FocusTargetSelect` dùng chung ở `Pomodoro` và `FocusButton`: `optgroup` Việc (đang mở, bỏ Mốc, xếp hạn sớm trước), Ghi chú (tối đa 30 mới sửa), Bộ thẻ (khi bật Học tập), giữ mục đang chọn kể cả khi vừa xong. Đã chạy: `tsc` frontend, Playwright `P79`, `P23`, `P77`, `P78` xanh.
- 25/11 11:49: HC-2 thêm tab «Kiểm tra» (QD-88) bằng bộ sinh đề thuần `lib/quiz.ts` (`buildQuiz`, `gradeTyped` phân biệt đúng/gần đúng/sai), `QuizTab.tsx`, lối «Kiểm tra bộ này» ở `DeckScreen`, không chạm lịch ôn SM-2. Đã chạy: `tsc` frontend, Playwright `P80`, `P74` xanh.
- 25/11 11:51: HC-3 thêm menu ⋯ (`PopMenu` trong `DeckScreen`) gồm Chuyển sang Không gian, Tạo bản sao ở (sao xong mở trang bộ mới), Xoá bộ thẻ; bổ sung làm mới cache `['study']` và `['knowledge']` trong `useCopyWithUndo`/`useMoveToSpaceWithUndo`. Đã chạy: `tsc` hai phía, e2e `study` 12/12, Playwright `P81`, `P74`, `P80` xanh.
- 25/11 11:55: TQ-2 tách `progressOf` sang `lib/milestones.ts` dùng chung ở `MilestoneList` và `SpaceOverview`; khối Mốc ở Tổng quan chỉ hiện tối đa 4 mốc đang mở xếp theo ngày đích, kèm «Ngày đích … · còn N ngày · x/y việc» và «N mốc đã xong». Đã chạy: `tsc` frontend, Playwright `P82`, `P56`, `P65` xanh.
- 25/11 11:56: TQ-3 thêm ô tick tròn (`aria-label="Xong «…»"` dùng `useSetStatusWithUndo`) và chữ «Quá hạn» màu `--danger` trong khối «Việc tiếp theo» của `SpaceOverview`. Đã chạy: `tsc` frontend, Playwright `P83`, `P82` xanh.
- 25/11 11:58: TQ-4 khối «Học tập» ở `SpaceOverview` luôn hiện khi Không gian bật Học tập (`useDecks(spaceId, { enabled })`): chưa có thẻ đến hạn thì hiện «Không có thẻ đến hạn», «N bộ thẻ» và lối «Bộ thẻ →». Đã chạy: `tsc` frontend, Playwright `P84`, `P83`, Câu chuyện 4 xanh.
- 25/11 12:00: BD-1 thêm chụm/mở hai ngón trên nền Bản đồ (`GraphView` dùng `Map<pointerId, Point>` + `zoomAt` quanh điểm giữa khi `size === 2`, bỏ kéo nền khi chụm và khi nhấc một ngón; `Knowledge.module.css` thêm `touch-action: none` trên `.svg`), viết CV41 kiểm thử trên điện thoại/DevTools. Đã chạy: `tsc` frontend, Playwright `P42`, `P22`, `P63` xanh.
- 25/11 12:06: CD-4 thêm 5 header bảo mật (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`) trong `frontend/next.config.js` (QD-37 → ✅). Đã chạy: `npm run build` (23/23), `curl -I /login` đủ 5 header.
- 25/11 12:11: CD-1 thu hồi phiên bằng `users.token_version` (migration `20261125020000_phien_ban_phien_dang_nhap`, `migrate diff` rỗng), `JwtStrategy` kiểm `tv ?? 0`, `changePassword`/`resetPassword` tăng `tokenVersion` và gửi email cảnh báo «vừa được đổi», thêm `POST /auth/logout-all` và `SessionsCard` (QD-32 → ✅). Đã chạy: `tsc` hai phía, `auth-session.e2e-spec.ts` + `password-reset.e2e-spec.ts` 13/13, Playwright `P85`, `P1` xanh.
- 25/11 12:15: CD-2 thêm luật mật khẩu (`passwordProblem` + 35 mật khẩu phổ biến trong `password-policy.ts`, unit `password-policy.spec.ts`), gắn vào `register`, `changePassword`, `resetPassword`; giao diện thêm `passwordStrength` và `PasswordStrengthBar` (Yếu · Khá · Mạnh) trên `/register`, `/reset-password`, tab Bảo mật (QD-89). Đã chạy: `tsc` hai phía, unit 173/173, e2e `auth-session` + `password-reset` 14/14, Playwright `P1`, `P85`, Câu chuyện 7 xanh.
- 25/11 12:19: CD-3 thêm `DELETE /account` (`DeleteAccountDto`, kiểm mật khẩu, chặn ADMIN tự xoá, xoá thẳng user và cascade dữ liệu, `account-delete.e2e-spec.ts` `E-ACC-01 → 03`), `DeleteAccountCard` ở tab Bảo mật, `logout('/login?deleted=1')` và dòng báo ở `/login` (QD-33 → ✅). Đã chạy: `tsc` hai phía, e2e `account-delete` 3/3, Playwright `P86`, `P85` xanh.
- 25/11 12:22: TN-1 nối công tắc `emailWeekly` với `NotificationsService.sendWeeklySummaries` (chỉ chạy thứ Hai giờ VN, lấy `ReportsService.getWeekly(userId, 1, now)`, tạo thông báo `WEEKLY_SUMMARY` chống trùng và gửi `MailService` trỏ `/reports`), cập nhật frontend `NotificationItem` & `NotificationBell` (QD-90). Đã chạy: `tsc` hai phía, e2e `notifications.e2e-spec.ts` 19/19 xanh.
- 25/11 12:23: TQ-6 bổ sung 10 kịch bản kiểm thử tay (CV46 → CV55) cho Trang chủ, tầng ngoài, Tổng quan Không gian, Cài đặt Không gian và 4 tab Cài đặt tài khoản (không sửa mã).
- 25/11 12:44: Kiểm chứng cuối Đợt B: backend `tsc` sạch, unit 173/173 (22 bộ), e2e 241/241 (27 bộ), `build` + `check:build` (81 đường dẫn Swagger); frontend `tsc` sạch, `next build` (23/23 trang), Playwright `--workers=1` đạt 91/92 ở lượt đầu (`P50` đỏ do dòng 1012 vẫn tìm nút «Xoá bộ thẻ» ngoài trước khi `HC-3` đưa vào menu `⋯`; đã sửa selector mở «Thêm tuỳ chọn» → «Xoá bộ thẻ» và chạy lại `P50` xanh, tổng 92/92).
- 25/11 12:47: TG-6 báo hết giờ đồng hồ Tập trung rõ hơn (`FocusProvider`, `Pomodoro`, `Study.module.css`): âm báo Web Audio 880 Hz 0,2s (bật/tắt qua `orbit.focus.sound` mặc định bật), đổi `document.title` sang «⏰ Hết giờ · …» và trả lại khi `visibilitychange` hoặc bấm Bắt đầu, gửi `Notification` nếu đã được cấp quyền (không xin quyền mới). Đã chạy: `tsc` frontend, Playwright `P23`, `P77`, `P78` (gồm Ca 3 `TG-6`) xanh.
- 25/11 12:49: HC-4 thêm nút «Sao chép các thẻ» cạnh «Dán nhiều thẻ» trên `DeckScreen`: chép các dòng `mặt trước ⇥ mặt sau` (thay xuống dòng/tab bên trong bằng khoảng trắng), báo kết quả và mở hộp chọn sẵn khi trình duyệt chặn clipboard. Đã chạy: `tsc` frontend, Playwright `P87`, `P74`, `P81` xanh.
- 25/11 12:51: BD-3 thêm khối «Bản đồ» ở `SpaceOverview` dùng `useKnowledgeGraph(..., { enabled: !!space })` cùng quy tắc đếm `RELATES_TO` của `GraphScreen` (hiện số mục đã nối, số mục chưa nối và «Mở bản đồ →»). Đã chạy: `tsc` frontend, Playwright `P88`, `P82`, `P83`, `P84` xanh.
- 25/11 12:55: CD-5 thêm `DELETE /admin/users/:id` (`AdminService.deleteUser` chặn tự xoá/xoá ADMIN khác, ghi nhật ký `DELETE_USER` kèm email trước khi `prisma.user.delete` cascade để `detail` giữ email khi `target_user_id` về NULL); trang `/admin` thêm nút «Xoá» và hộp bắt gõ lại email cho tài khoản thường. Đã chạy: `tsc` hai phía, `admin.e2e-spec.ts` 26/26, Playwright `P89` và `Câu chuyện 6` xanh.
- 25/11 13:01: DC-1 thêm Tìm chung trong Không gian (QD-91, thay `unaccent` của QD-34 bằng lọc trong bộ nhớ như `/library`): backend `SearchModule` (`GET /search?q=&spaceId=`, `match.ts` ánh xạ vị trí cắt trích đoạn có dấu), frontend `SearchProvider`/`SearchDialog` (Ctrl+K, nút «Tìm» trên `SpaceTopBar`, kính lúp trên `Header` điện thoại, bỏ qua khi đang gõ trong `input`/`textarea`/`select`/`[contenteditable]`). Đã chạy: `tsc` hai phía, unit `177/177` (23 bộ, gồm `U-SR-01 → 04`), `search.e2e-spec.ts` (`E-SR-01 → 03`) 3/3, `build` + `check:build` (83 đường dẫn), Playwright `P90` xanh.
- 25/11 13:03: KT-2 thêm `.github/workflows/ci.yml` (`backend` dùng `postgres:16` cổng 5435, `CI=true`, tsc + unit + e2e; `frontend` tsc + `next build`) và cập nhật `backend/test/global-setup.js` bỏ `docker exec` khi `process.env.CI` bật. Đã chạy: kiểm tra cấu trúc YAML và chạy lại `search.e2e-spec.ts` cục bộ (3/3 xanh); chưa chạy thật trên GitHub.
- 25/11 13:09: KT-3 thêm `backend/test/perf.e2e-spec.ts` đo độ trễ 20 lần/API (sau 1 lần làm nóng) trên ~2.000 mục (1.200 việc, 500 ghi chú, 200 sự kiện gồm 10 chuỗi lặp, 100 bộ thẻ × 10 thẻ = 1.000 thẻ ôn, 1.000 liên kết), chỉ chạy khi `PERF=1` (e2e thường bỏ qua sạch). Ngưỡng kiểm < 2.000 ms đều đạt:
  - **Cấu hình máy đo:** Windows 11 Home Single Language · Intel Core i5-11400H @ 2.70GHz · 15.8 GB RAM · Node v22.21.0 · PostgreSQL 16.14 (Docker).

  | API | Trung vị (ms) | p95 (ms) | Tối đa (ms) | Kết quả |
  |---|---|---|---|---|
  | `GET /objects?spaceId` | 62.4 | 112.5 | 393 | 500 mục |
  | `GET /library?spaceId` | 164.6 | 175.8 | 176.5 | 500 ghi chú |
  | `GET /views/calendar (1 tháng, expand=1)` | 67.4 | 75.1 | 79.8 | 742 mục lịch |
  | `GET /knowledge/graph?spaceId` | 76.1 | 79.8 | 80 | 400 nút, 399 cạnh |
  | `GET /study/due?spaceId` | 26.6 | 30.2 | 34 | 20 đến hạn |
  | `GET /reports/weekly` | 14.6 | 24.1 | 24.3 | 172 việc xong |
  | `GET /views/summary` (Trang chủ) | 29.8 | 34.5 | 36.5 | 2 Không gian |
  | `GET /planning/overview` (Trang chủ) | 17.5 | 22.5 | 22.7 | 5 gợi ý |
  | `GET /study/due-by-space` (Trang chủ) | 9.4 | 10.5 | 10.5 | 1 Không gian |
  | `GET /search?spaceId&q=giao trinh` | 67.7 | 75.2 | 77.8 | 1500 kết quả |
- 25/11 13:21: Kiểm chứng cuối Đợt C và hoàn tất đợt bàn giao `plan/16` (35/36 mục: Đợt A 11/11, Đợt B 17/17, Đợt C 7/8, bỏ `DC-2`): backend `tsc` sạch, unit 177/177 (23 bộ), e2e 248/248 (28 bộ xanh, `perf` tự động bỏ qua khi không đặt `PERF=1`), `build` + `check:build` (83 đường dẫn Swagger); frontend `tsc` sạch, `next build` (23/23 trang), Playwright `--workers=1` đạt **96/96** (0 hồi quy). Tự kiểm mục 9 sạch; cập nhật và commit mục 10 ở `plan/16_Ban_Giao_Dot_Cuoi.md`.
- 26/11 09:15: Thiết kế lại giao diện tầng trong Không gian (`aa3bb8a`, `290f0e6`, `08e3266`) và **bỏ hẳn tính năng «Mốc» (`MILESTONE`) trên toàn hệ thống (CSDL + Backend + Frontend + Kiểm thử)**:
  - **Giao diện Không gian & Tổng quan (`SpaceOverview`):** tinh chỉnh thanh điều hướng trái (`SpaceRail`), thanh trên (`SpaceTopBar`), Cài đặt Không gian (`SpaceSettingsScreen`); thiết kế Bento trang Tổng quan gồm Hàng 1 (Donut *Tiến độ công việc* + Biểu đồ cột 1 màu có bộ lọc *Hoạt động 14 ngày*), Hàng 2 gồm 3 cột theo thứ tự **`Việc tiếp theo → Ghi chú → Lịch`** (`SpaceMiniCalendar`), Hàng 3 chỉ hiện *Tập trung* / *Học tập* khi bật (ẩn hẳn khi tắt cả hai), bỏ thẻ Bản đồ và tiêu đề lặp trên Tổng quan.
  - **CSDL & Prisma:** thêm migration `20261126000000_bo_moc` xoá liên kết `PARENT_OF`, xoá các dòng `kind = 'MILESTONE'`, gỡ khoá `enableMilestones` khỏi `spaces.settings`, bỏ ràng buộc `objects_kind_type`, chỉ mục `objects_user_id_kind_idx`, cột `objects.kind`, enum `ObjectKind`, và thu hẹp `RelationType` chỉ còn `RELATES_TO`; cập nhật `schema.prisma` và `seed.ts`.
  - **Backend & Frontend:** xoá `kinds.ts`, `set-milestone.dto.ts`, endpoint `PUT /objects/:id/milestone`, toàn bộ nhánh `ObjectKind`/`PARENT_OF`/`enableMilestones` trong `objects`, `relations`, `views`, `planning`, `reports`, `knowledge`, `search`, `recurrence`, `spaces`; xoá `lib/milestones.ts`, `useNewMilestone.ts`, `MilestoneField.tsx`, `MilestoneList.tsx`, `Milestones.module.css` và gỡ Mốc khỏi trang Công việc (Danh sách, Bảng, Dòng thời gian, Trang tính, Thanh chọn nhiều), Hộp thêm nhanh, Ngăn chi tiết, Lịch, Bản đồ, Tìm kiếm, Tập trung; giữ redirect tương thích ngược `/milestones` → `/tasks`.
  - **Kiểm chứng:** `prisma migrate deploy` + `db seed` xanh; `tsc` hai phía 0 lỗi; Backend unit **176/176** (23 bộ), Backend E2E **242/242** (28 bộ xanh), `nest build` + `check:build` sạch; Playwright E2E **94/94** xanh (kể cả `P91` kiểm tra thứ tự toạ độ `x(Việc tiếp theo) < x(Ghi chú) < x(Lịch)`).
  - **Ghi chú tài liệu cần cập nhật sau (chưa sửa theo yêu cầu để làm riêng đợt tài liệu):**
    - `spec/`: `02_Mo_Hinh_Du_Lieu.md` (bỏ `ObjectKind`, `objects.kind`, `objects_kind_type`, `RelationType.PARENT_OF`), `03_Vong_Lap_Loi.md`, `04_API.md` (bỏ `PUT /objects/:id/milestone`, tham số/trường `kind`, `milestone`, `leftMilestoneId`, `movedCount`, `enableMilestones`), `08_Lo_Trinh_Va_Tai_Lieu.md`, `10_Khong_Gian_Hai_Module.md` (bỏ §9.4 Mốc và công tắc `enableMilestones`).
    - `docs/`: `01_Research.md`, `02_Requirement.md`, `03_Functional_Analysis.md`, `04_System_Architecture.md`, `05_Domain_Model.md`, `06_Database_Design.md` (ERD & bảng `objects`/`object_relations`), `07_API_Design.md`, `08_UI_UX_Design.md` (Bento Tổng quan 3 cột `Việc → Ghi chú → Lịch`, các tab Công việc không còn Mốc), `09_Implementation.md`, `12_Report_Notes.md`, `13_Cam_Nang_Thiet_Lap_Va_Kien_Truc_Chi_Tiet.md`, `14_Huong_Dan_Su_Dung.md`, `15_Kiem_Thu_Thu_Cong.md`, `16_Kich_Ban_Nguoi_Dung.md`.
    - `tools/` & `docs/bao-cao/`: cập nhật `tools/gen_docs.py`, `tools/gen_diagrams.py` và các sơ đồ/chương báo cáo có nhắc tới `MILESTONE` / `ObjectKind` / `PARENT_OF` / `enableMilestones`.
- 27/11 10:05: QD-92: báo cáo, slide được nêu tên «Orbit» (giới thiệu một lần, phần còn lại gọi «hệ thống»); thay phần báo cáo của QD-40. Sửa `README.md`, quy ước tên trong `docs/bao-cao/` (00, 04, 12, 14, 16, 17).
- 27/11 21:47: QD-93 đợt bảo mật 1 (S-1 → S-8): liên kết chỉ nhận http/https (`1afc56f`); giải nén có giới hạn cho `.docx` của AI và giới hạn bộ nhớ tệp đính kèm (`3eaaf66`); `TRUST_PROXY`, script tạo admin, log thư, khoá JWT (`1f52252`); đăng nhập băm giả, quên mật khẩu gửi nền có giới hạn, khoá thu hồi phiên, lỗi AI không lộ chi tiết (`c66e3ec`). Kiểm: tsc hai phía sạch, jest 211/211 (32 bộ, trước đợt 190/190). Chưa chạy: e2e backend (`api`, `password-reset`, `admin`), Playwright, `next build`. Chờ Hoàn: bỏ hay giữ nhập `.md`/`.zip`; mức 3 (xác thực email, Google).
- 27/11 22:10: QD-94 xác thực email «mềm» (`b12aa48`, `ff1f0d8`) và QD-95 đăng nhập bằng Google (`b36949b`, `831d0a7`); hai migration mới `20261127000000_xac_thuc_email`, `20261127010000_dang_nhap_google`; backend thêm thư viện `google-auth-library` (chạy `npm install` ở backend). Kiểm: tsc hai phía sạch, jest 216/216 (34 bộ). Chưa chạy: e2e (`email-verify`, `google-login`, `notifications`, `extras-b`, `password-reset`, `admin`, `api`), Playwright (P98, P99), `next build`.
- 27/11 22:55: QD-96 admin nhập lại mật khẩu khi xoá tài khoản (`0683171`) và QD-97 xác thực hai lớp TOTP (`28dbc99`, `9d6b1b9`); migration mới `20261127020000_xac_thuc_hai_lop`; frontend thêm thư viện `qrcode-generator` (chạy `npm install` ở frontend). Kiểm: tsc hai phía sạch, jest 226/226 (38 bộ). Chưa chạy: e2e (`two-factor`, `security`, `admin`, `google-login`), Playwright (P89, P100), `next build`.
- 28/11 02:30: QD-98 đợt bảo mật 2 (`f6cf4ca`, `51a7de0`): bcrypt 6 và `overrides` (audit backend phần chạy thật 1 nghiêm trọng + 9 cao → 0); nhập ghi chú tổng ≤ 25 MB, 10 lần / phút, zip qua `zip-safe`; JWT chỉ HS256; tắt `/_next/image`; Docker không chạy root. Backend đổi thư viện: chạy `npm install` ở backend. Kiểm: tsc hai phía sạch, jest 229/229 (39 bộ). Chưa chạy: e2e `extras-b`, `security`, `two-factor`; `next build`. Next 14 / NestJS 10 còn lỗi chưa vá được ở bản đang dùng: ghi ở QD-98, chờ Hoàn quyết.
- 28/11 02:45: QD-99 giữ Next.js 14 tới hết đồ án (Hoàn chốt: nâng không kịp), kèm ý ghi cho báo cáo; bổ sung lý do ở QD-45. QD-100 nhập ghi chú nhận thêm `.txt` (`7da6006`). Kiểm: tsc hai phía sạch, jest phần nhập 7/7. Chưa chạy: e2e `extras-b`.
