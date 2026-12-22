# 02 — Sổ quyết định thiết kế

> Mỗi quyết định ghi: **chọn gì — vì sao — ảnh hưởng tới đâu — hướng phát triển sau này**.
> Trạng thái: ✅ Đã chốt · 🟨 Chốt tạm (cần xác nhận lại) · ⬜ Đề xuất, chờ chốt
> Cập nhật lần cuối: 22/11/2026

---

## Tổng hợp

| Mã | Quyết định | Trạng thái |
|---|---|:-:|
| QD-01 | Bỏ Tag | ✅ |
| QD-02 | Bỏ Space lồng nhau | ✅ |
| QD-03 | Space tự do, "tự lắp ghép công cụ" | ✅ (bật/tắt Kanban, Lịch, Tiến độ; công cụ Ôn tập/Bản đồ theo Space chưa tách) |
| QD-04 | Xoá Space chỉ gỡ Object ra, Object không còn Space nào thì về Hộp nhận | ✅ |
| QD-05 | Vòng đời Object: một nguồn sự thật, chỉ đổi qua một API riêng | ✅ |
| QD-06 | Chuyển loại Object (ví dụ Note → Task) qua thao tác riêng | ⛔ bỏ theo QD-46 (22/11) |
| QD-07 | Trường dữ liệu và luật kiểm tra theo từng loại Object | ✅ |
| QD-08 | Bỏ luật "không tạo ở quá khứ" và "trạng thái chỉ đi theo thứ tự" | ✅ |
| QD-09 | Liên kết: loại cố định + nhãn tuỳ chọn, có ý nghĩa với hệ thống | 🟨 (DEPENDS_ON bỏ theo QD-48; PARENT_OF chỉ còn cho Mốc, QD-46) |
| QD-10 | Trục chính của đề tài: "Một Object, ba góc nhìn" | ✅ |
| QD-11 | Có Admin, nhưng Admin không xem được nội dung cá nhân | ✅ |
| QD-12 | Thông báo: một bộ máy chung, nhiều loại, nhiều kênh | ✅ (hướng) |
| QD-13 | AI: có, làm sau cùng, chỉ gợi ý, người dùng duyệt | ✅ (hướng) |
| QD-14 | Cộng tác nhóm | ➡️ thay bằng QD-23 (31/10) |
| QD-15 | Xác thực: giữ Access Token, sửa tài liệu; mật khẩu tối thiểu 8 | ✅ |
| QD-16 | Giao diện: bộ component dùng chung + CSS Modules + TanStack Query | ✅ |
| QD-17 | CSDL: chuyển sang migration, seed viết bằng TypeScript | ✅ |
| QD-18 | Trục kể chính là **vòng Tri–Hành** (Làm → Đúc kết → Ôn → Làm); QD-10 giữ làm nền kỹ thuật | ✅ (31/10) — [spec/01 §7](../spec/01_Tam_Nhin_Va_Nguyen_Tac.md#7-quyết-định-thiết-kế-mới-nối-tiếp-plan02) |
| QD-19 | Không gộp Việc và Ghi chú thành "thẻ hai mặt" | ✅ (31/10) |
| QD-20 | Bài học ghi vào Ghi chú (mặc định ghi chú gốc); bảng `reflections` + liên kết `LEARNED_FROM` | ✅ (31/10) |
| QD-21 | Trạng thái đúc kết lấy từ bảng `reflections`, không dùng cột cờ hay `metadata` | ✅ (31/10) |
| QD-22 | Tên sản phẩm **Tri Hành**, giữ nguyên tên đề tài | ✅ (31/10) |
| QD-23 | Cộng tác nhóm: có làm, xếp cuối (bậc C), không phá mô hình cá nhân | ⛔ thay bằng QD-41 (22/11) |
| QD-24 | Chỉ số vòng lặp chỉ đo theo hướng tích cực | ✅ (31/10) |
| QD-25 | Tổ chức kiểu Firebase: Không gian ở ngoài, hai module Công việc và Học tập, bật tắt chức năng | ✅ (02/11) — [spec/10](../spec/10_Khong_Gian_Hai_Module.md) |
| QD-26 | Một Không gian chứa được nhiều Môn học; mỗi mục thuộc tối đa một môn | ⛔ thay bằng QD-30 (08/11) |
| QD-27 | Chia sẻ theo Không gian, cho quyền trên toàn bộ; quyền theo môn làm sau | ⛔ thay bằng QD-41 (22/11) |
| QD-28 | Phạm vi xem nằm trên đường dẫn, mặc định Tất cả | ✅ (02/11) |
| QD-29 | Buổi học là từng Sự kiện tạo sẵn, không dùng luật lặp | ⛔ thay bằng QD-30 (08/11) |
| QD-30 | Bỏ cụm trường học (Môn học, Thời khoá biểu, Điểm, Học hôm nay); gom điều hướng về một Sidebar | ✅ (08/11) |
| QD-31 | Xác thực email kiểu «mềm»: chưa xác thực vẫn dùng app (phần lời mời bỏ theo QD-41) | ✅ làm ở QD-94 (27/11) |
| QD-32 | Thu hồi phiên bằng `token_version` trong JWT; vẫn chỉ có access token | ✅ (25/11) |
| QD-33 | Xoá tài khoản là xoá hẳn, kèm mọi Không gian và liên kết công khai (không còn thành viên, QD-41) | ✅ (25/11) |
| QD-34 | Tìm không dấu bằng extension `unaccent`, không thêm cột | ⛔ thay bằng QD-91 (25/11) |
| QD-35 | Một hộp tạo mục «＋ Thêm» cho cả Lịch và Kanban; bỏ `CreateObjectModal` | 🟨 (13/11) |
| QD-36 | Thùng rác tự dọn sau 30 ngày | ✅ (làm 22/11) |
| QD-37 | Header bảo mật cho frontend, chưa giới hạn script | ✅ (25/11) |
| QD-38 | Một tên sản phẩm ở mọi chỗ người dùng thấy (tên nay là «Orbit», QD-40) | 🟨 (13/11) |
| QD-39 | Tệp trong Không gian chung: Người xem tải về, Biên tập viên thêm và xoá tệp của mình, chủ mục xoá mọi tệp | ⛔ thay bằng QD-41 (22/11) |
| QD-40 | Tên trong ứng dụng «Orbit», dòng phụ «Học tập và làm việc»; báo cáo, slide vẫn không nêu tên | ✅ (20/11); phần báo cáo, slide thay bằng QD-92 (27/11) |
| QD-41 | Bỏ mời thành viên; chia sẻ chỉ còn Riêng tư / Công khai (liên kết chỉ xem); thiết kế lại chia sẻ để sau | ✅ (22/11) |
| QD-42 | Bên trong Không gian không có Thùng rác riêng: xoá ngay, không hỏi, kèm «Hoàn tác»; Thùng rác ở ngoài gom theo Không gian | ✅ (22/11) |
| QD-43 | Bỏ Lưu trữ cho từng mục; chỉ còn Lưu trữ cả Không gian | ✅ (22/11) |
| QD-44 | Hoàn tác / Làm lại trong phiên: nút ↶ ↷, Ctrl+Z; mỗi Không gian một chồng, không lưu lịch sử | ✅ (22/11) |
| QD-45 | Bỏ tải tệp lên: Thư viện chỉ còn liên kết và video; tệp để ở Google Drive, OneDrive… rồi dán liên kết | ✅ (22/11) |
| QD-46 | Khung chi tiết việc tập trung xử lý việc: bỏ đổi loại; ⋯ → chuyển Không gian có Hoàn tác; mô tả bấm để sửa; việc con thay bằng «Các bước»; «Đang chờ», «Mục liên quan»; nút «Đóng» | ✅ (22/11) |
| QD-47 | «Tạo bản sao…» ở nút ⋯ (mặc định Không gian hiện tại); chuyển vẫn là mặc định để sửa chỗ đặt nhầm | ✅ (22/11) |
| QD-48 | Bỏ «Đang chờ» (việc chờ việc khác, DEPENDS_ON): việc phải chờ thì để ở cột tự đặt như «Đang chờ» | ✅ (22/11) |
| QD-49 | Cột trạng thái tự đặt theo Không gian, mỗi cột thuộc một trong 4 nhóm cố định; Bảng gom cột theo nhóm (cách A) | ✅ (22/11) |

> Từ 31/10/2026, chi tiết các quyết định QD-18…29 và toàn bộ đặc tả hướng mới nằm ở [`spec/`](../spec/README.md). Khi code, **spec/ được ưu tiên** hơn docs/.
>
> QD-31…39 (13/11) là chốt tạm: người dùng giao Claude tự quyết khi chuẩn bị đợt sửa 2. Chi tiết ở cuối file; cách làm ở [11_Ke_Hoach_Sua_Dot_2.md](11_Ke_Hoach_Sua_Dot_2.md). Làm xong bước nào thì quyết định tương ứng chuyển ✅.

---

## QD-01 — Bỏ Tag ✅

**Chọn:** bỏ bảng `tags`, `object_tags` và toàn bộ FR/UC liên quan tới Tag.

**Vì sao:**
1. **Trùng chức năng.** Khi một Object đặt được vào nhiều Space thì Space đã làm đúng việc của Tag (phân loại ngang).
2. **Mâu thuẫn với chính đề tài.** PP-01 là "người dùng phải phân vân xếp vào đâu". Có cả Tag lẫn Space thì người dùng lại phải phân vân "cái này nên là Space hay Tag?".
3. Bớt 2 bảng, 1 module và nhiều FR/UC phải viết và test.

**Ảnh hưởng:** schema, doc 02 (FR-TASK-10, FR-NOTE-07/09, FR-REF-07), doc 03 (UC-09, US-16, US-24), doc 05, 06, 07, Feature Matrix.

**Hướng phát triển:** **thuộc tính tuỳ biến** — người dùng tự định nghĩa trường cho Object (ví dụ "Môn học", "Khách hàng", "Mức độ hiểu bài"), lưu trong cột `metadata` (JSONB) đã có sẵn. Cách này mạnh hơn Tag.

---

## QD-02 — Bỏ Space lồng nhau 🟨

**Chọn:** bỏ `parentId` khỏi Space. Mọi Space ngang hàng nhau.

**Vì sao:**
1. **Nghĩa không rõ khi đi cùng việc gán nhiều Space.** Object ở Space con có hiện ở Space cha không? Tiến độ Space cha có tính cả Space con không? Xoá cha thì con đi đâu? Mỗi câu là một luật mới phải thiết kế, viết tài liệu và test, mà không phục vụ 3 trụ chính.
2. **Gán nhiều Space đã đáp ứng phần lớn nhu cầu** mà phân cấp nhắm tới. Phân cấp là tư duy "thư mục" — đúng thứ đề tài muốn thoát ra.
3. **Phức tạp kỹ thuật:** chống vòng lặp (A là cha B, B là cha A), truy vấn đệ quy, kiểm tra quyền. Code hiện tại đã dính lỗi bảo mật SEC-01 và lỗi BUG-09 ở đúng chỗ này.
4. Doc 01 vốn ghi "không thực hiện" → bỏ là quay về đúng phạm vi ban đầu.

**Ảnh hưởng:** schema (bỏ `parentId`), `spaces.service.ts`, DTO, Sidebar, doc 04/05/06/07.

**Hướng phát triển:**
- **Nhóm Space trên Sidebar** — chỉ để sắp xếp hiển thị (giống thư mục bookmark), không mang ý nghĩa dữ liệu.
- **Liên kết giữa các Space** (ví dụ Space "Học NestJS" phục vụ Space "Đồ án") — dùng lại cơ chế liên kết đã có.

> Cần xác nhận: bạn đồng ý bỏ hẳn chứ?

---

## QD-03 — Space tự do, "tự lắp ghép công cụ" ⬜

**Chọn:** Space không có "loại" bắt buộc. Người dùng tự đặt tên, mô tả, icon, màu. Mỗi Space là một **bàn làm việc trống**, người dùng **tự bật những công cụ cần dùng**:

| Công cụ có thể bật | Ví dụ dùng cho |
|---|---|
| Danh sách (luôn có) | Mọi Space |
| Kanban | Đồ án, dự án freelance |
| Lịch | Môn học, đồ án |
| Mục tiêu và hạn chót của Space + thanh tiến độ | Đồ án (hạn 15/12) |
| Ôn tập (khi có trụ Học tập) | Học tiếng Nhật, môn học |
| Bản đồ liên kết (khi có trụ Tri thức) | Nghiên cứu, ghi chú kiến thức |
| Thống kê thời gian (khi có Pomodoro) | Tự học |

- **Mẫu có sẵn** (template) chỉ là bộ công cụ gợi ý cho nhanh, ví dụ "Môn học" = Danh sách + Lịch + Ôn tập. Có thể bỏ qua và bắt đầu từ bàn trống.
- Lưu cấu hình trong một cột `settings` (JSON) của Space, không cần thêm bảng.

**Vì sao:** vẫn **tự do** như bạn muốn, mà trả lời được câu hỏi "Space khác Tag ở đâu": Tag chỉ là cái nhãn; Space là bàn làm việc có bố cục, công cụ, mục tiêu, tiến độ, thứ tự và ghim riêng.

**Ảnh hưởng:** schema Space (thêm `settings`, `goal`, `dueDate`), trang Space, doc 05/06/08.

---

## QD-04 — Xoá Space chỉ gỡ Object ra ⬜

**Chọn:**
- **Xoá Space** = xoá Space và các bản ghi gán (`space_objects`). **Object không bị xoá.**
- Object nào không còn nằm ở Space nào thì xuất hiện ở **Hộp nhận** (Unassigned / Inbox).
- **Lưu trữ Space** = ẩn Space khỏi Sidebar; xem lại và khôi phục được ở trang "Lưu trữ".
- Hộp xác nhận ghi đúng: *"Xoá Space này? Các mục bên trong vẫn được giữ lại — mục nào không thuộc Space khác sẽ chuyển về Hộp nhận."*

**Vì sao:** đúng nguyên tắc lõi "Space không sở hữu Object". Tránh mất dữ liệu ngoài ý muốn.

**Ảnh hưởng:** sửa DOC-01 ở doc 02/03/05/07; UI-05; thêm trang Hộp nhận và trang Lưu trữ.

---

## QD-05 — Vòng đời Object: một nguồn sự thật ⬜

**Chọn:**
- Cột `lifecycle` (ACTIVE / ARCHIVED / TRASH) là **nguồn sự thật duy nhất**.
- `archivedAt`, `deletedAt` chỉ ghi lại **thời điểm** chuyển trạng thái.
- **Chỉ** API `PATCH /objects/:id/lifecycle` được đổi vòng đời. API sửa thường không nhận `lifecycle` nữa (sửa BUG-06).
- Luồng: ACTIVE ⇄ ARCHIVED; ACTIVE/ARCHIVED → TRASH → (khôi phục về trạng thái trước, hoặc xoá vĩnh viễn).
- (Tuỳ chọn) Thùng rác tự dọn mục quá 30 ngày, có thông báo trước.
- Space cũng đổi `isArchived` thành `archivedAt` cho đồng bộ.

**Vì sao:** tránh trạng thái mâu thuẫn; dễ test; dễ giải thích bằng sơ đồ trạng thái.

---

## QD-06 — Chuyển loại Object qua thao tác riêng ⬜

**Chọn:** không cho đổi `type` qua API sửa thường. Thay bằng thao tác **"Chuyển thành…"**, ví dụ:
- Note "Ý tưởng làm chức năng X" → **Chuyển thành Task** (giữ tiêu đề, nội dung, Space, liên kết; thêm trạng thái TODO).
- Task → Note: bỏ trạng thái và hạn chót, có hỏi xác nhận.

**Vì sao:** "biến ghi chú thành việc cần làm" là thao tác rất hay dùng, và chỉ làm được nhờ mọi thứ là cùng một loại Object. Đây là một ví dụ nữa để bảo vệ kiến trúc.

---

## QD-07 — Trường dữ liệu và luật theo từng loại ⬜

| Trường | TASK | NOTE | EVENT | REFERENCE |
|---|:-:|:-:|:-:|:-:|
| `status` | bắt buộc (mặc định TODO) | rỗng | rỗng | rỗng |
| `priority` | có | rỗng | có | rỗng |
| `dueDate` | tuỳ chọn | rỗng | rỗng | rỗng |
| `startAt` / `endAt` | rỗng | rỗng | **bắt buộc**, `endAt > startAt` | rỗng |
| `url` | rỗng | rỗng | rỗng | **bắt buộc**, đúng định dạng URL |

- `status` và `priority` chuyển thành **cho phép rỗng** trong CSDL.
- Thêm ràng buộc `CHECK` theo `type` bằng SQL trong migration (Prisma không tự sinh được CHECK).
- Trả lời được câu hỏi "Note có trạng thái TODO là sao?" → không còn nữa.

**Ghi vào Decision Log (doc 04):** so sánh 3 cách lưu nhiều loại dữ liệu:
- **Một bảng chung** (đang dùng): truy vấn liên loại đơn giản (lịch, liên kết, tìm kiếm); đổi lại có cột rỗng.
- **Bảng chung + bảng con theo loại:** gọn hơn về dữ liệu, nhưng truy vấn phải nối bảng nhiều.
- **Lưu hết vào JSON:** linh hoạt nhưng khó kiểm tra dữ liệu.

Lý do chọn: các tính năng chính đều **đi xuyên qua nhiều loại** (lịch gộp Task + Event, liên kết Note ↔ Task, chuyển Note → Task), nên một bảng chung là phù hợp nhất.

---

## QD-08 — Bỏ hai luật không thực tế ⬜

- **Bỏ** "hạn chót / sự kiện không được ở quá khứ khi tạo". Người dùng cần ghi lại buổi họp vừa diễn ra (biên bản), hoặc việc đã trễ. Thay bằng **cảnh báo nhẹ** trên giao diện, không chặn.
- **Bỏ** "trạng thái chỉ đi Todo → Doing → Done". Kanban kéo thả và nút tick Done đều đi tắt; có thêm `CANCELLED`. Cho chuyển tự do, trừ luật phụ thuộc ở QD-09.

---

## QD-09 — Liên kết có ý nghĩa với hệ thống ⬜

**Chọn:** giữ 4 loại cố định, thêm **nhãn tuỳ chọn** (chữ tự do) để người dùng ghi chú thêm.

| Loại | Hiểu đơn giản | Hệ thống làm gì với nó |
|---|---|---|
| `RELATES_TO` | Liên quan | Chỉ hiển thị, có trong bản đồ |
| `REFERENCES` | Tham khảo tài liệu/ghi chú | Hiển thị "tài liệu cần cho việc này" |
| `DEPENDS_ON` | Phải xong cái kia trước | Khoá 🔒 việc bị chặn; **cấm nối vòng tròn**; báo khi được mở khoá (trụ Kế hoạch) |
| `PARENT_OF` | Việc lớn chứa việc con | Việc con = checklist; tiến độ việc cha tự tính (thay FR-TASK-12) |

- `DEPENDS_ON` và `PARENT_OF` chỉ cho phép giữa các Task (và Event với `DEPENDS_ON`).
- Không cho liên kết với Object đang ở Thùng rác.
- Gọi đúng tên: một bản ghi có hướng, **hiển thị được cả hai chiều** (backlink) — không nói là "liên kết hai chiều" để tránh bị bắt bẻ.

---

## QD-10 — Trục chính: "Một Object, ba góc nhìn" ⬜

Cùng một tập thẻ (Task / Note / Event / Reference) và các dây nối giữa chúng, hệ thống đọc theo 3 cách:

| Góc nhìn | Đọc gì | Giúp gì |
|---|---|---|
| **Kế hoạch** | Dây "phải làm trước", hạn chót, độ ưu tiên | Biết việc nào bị chặn, việc nào làm được ngay, hôm nay nên làm gì |
| **Học tập** | Ghi chú được đánh dấu "cần nhớ" | Tự xếp lịch ôn đúng lúc sắp quên; lượt ôn hiện trong Lịch và bản tin |
| **Tri thức** | Tất cả các dây nối | Bản đồ kiến thức, backlink |

**Câu trả lời cho "khác Notion/Todoist ở đâu?":** bình thường phải dùng 3 app (Todoist, Anki, Obsidian) không nói chuyện được với nhau. Ở đây việc, ghi chú, sự kiện là **cùng một loại thẻ** nên hệ thống kết hợp được, ví dụ: *"Sắp phải làm module Auth → nhắc ôn ghi chú JWT trước."*

**Định vị trung thực (sửa DOC-14):** "Lấy cảm hứng từ Capacities, Tana, Obsidian; đơn giản hoá cho sinh viên; ràng buộc dữ liệu chặt; kết hợp lập kế hoạch và ôn tập trên cùng một mô hình dữ liệu."

---

## QD-11 — Admin ⬜

**Chọn:** thêm vai trò `ADMIN`. Admin quản lý **hệ thống**, không quản lý **nội dung** của người dùng.

| Admin được làm | Admin **không** được làm |
|---|---|
| Xem danh sách tài khoản (tên, email, ngày tạo, lần đăng nhập cuối, số lượng Object) | Đọc tiêu đề / nội dung Task, Note, Space của người dùng |
| Khoá / mở khoá tài khoản | Sửa dữ liệu của người dùng |
| Xem thống kê tổng hợp (số người dùng, số Object theo loại, hoạt động theo ngày) | |
| Gửi **thông báo hệ thống** tới mọi người (dùng lại bộ máy thông báo QD-12) | |
| Quản lý **mẫu Space** dùng chung (QD-03) | |

**Vì sao:** hội đồng thường hỏi "Admin đâu?". Nguyên tắc "admin không đọc dữ liệu cá nhân" là một điểm cộng về quyền riêng tư, nói được khi bảo vệ.

**Ảnh hưởng:** `User` thêm `role`, `lockedAt`, `lastLoginAt`; guard kiểm tra vai trò; khu vực `/admin` trên giao diện; doc 02/03 thêm Actor "Quản trị viên".

---

## QD-12 — Bộ máy thông báo chung ✅ (hướng)

```
Có chuyện xảy ra  →  Bộ máy tra cài đặt của người dùng  →  Gửi qua đúng kênh
(sắp hạn, quá hạn,      (loại nào bật, kênh nào,              (trong app, trình duyệt,
 đến lượt ôn, được       giờ yên lặng 23h–7h)                  email, Google Calendar,
 mở khoá, bản tin...)                                           Telegram...)
```

- Bảng `notifications` thêm `type` (loại), `data` (đường dẫn tới mục liên quan), `dedupeKey` (chống báo trùng).
- Thêm bảng cài đặt thông báo theo người dùng (loại × kênh × bật/tắt).
- **Làm trước:** kênh trong app + nhắc hạn/quá hạn + bản tin buổi sáng. Các loại và kênh khác thêm dần theo từng trụ.

---

## QD-13 — AI ✅ (hướng)

- Có dùng, nhưng **làm sau cùng**, khi phần lõi và các trụ đã chạy.
- AI chỉ **gợi ý**, người dùng **duyệt** trước khi lưu.
- Có nút tắt AI; ghi rõ dữ liệu nào được gửi đi.
- Ưu tiên: tạo thẻ ôn từ ghi chú → gõ câu thường thành việc → tóm tắt tuần.

---

## QD-14 — Cộng tác nhóm ⬜ chưa quyết

Cần chọn một trong ba mức:
- **(a) Không làm**, đưa vào hướng phát triển.
- **(b) Mức đơn giản:** chia sẻ Space (xem/sửa), giao việc, bình luận, lịch sử hoạt động.
- **(c) Mức đầy đủ:** thêm cập nhật tức thì, xử lý hai người sửa cùng lúc.

**Vấn đề khó riêng của đề tài:** một Object nằm ở nhiều Space. Nếu nó ở cả Space nhóm và Space riêng, thì thành viên nhóm có thấy liên kết của nó tới các mục riêng tư không? Ai được xoá nó? → Cần thiết kế luật riêng nếu làm.

---

## QD-15 — Xác thực ⬜

- Giữ **Access Token** như hiện tại; sửa README và doc 10/11 bỏ chữ "Refresh Token" (hoặc làm thật ở giai đoạn sau).
- Mật khẩu tối thiểu **8 ký tự** (theo tài liệu).
- Bỏ giá trị dự phòng của `JWT_SECRET`: thiếu biến môi trường thì app báo lỗi và dừng.

---

## QD-16 — Cách làm giao diện ⬜

- Tạo **bộ component dùng chung**: Button, Input, Select, Hộp thoại, Hộp xác nhận, Thông báo nhỏ (toast) có Hoàn tác, Badge, Menu, Tabs, Trạng thái rỗng, Khung đang tải.
- Viết style bằng **CSS Modules** + biến màu (đúng như doc 04/09 đã ghi); hỗ trợ sáng/tối.
- Dùng **TanStack Query** để gọi API: tự lưu tạm và tự làm mới dữ liệu → hết cảnh phải tải lại trang (TECH-07).
- Chuyển dần style cũ sang mới **khi đụng tới màn hình nào thì sửa màn đó**, không viết lại hết một lần.

---

## QD-17 — Cơ sở dữ liệu ⬜

- Chuyển từ `db push` sang **`prisma migrate`**: mỗi thay đổi CSDL là một file migration có tên rõ ràng → truy vết được, dễ deploy.
- Seed viết bằng `seed.ts` với mật khẩu băm thật; có sẵn 1 tài khoản demo và 1 tài khoản admin.
- Thêm các index còn thiếu (TECH-09).

---

## QD-30 — Bỏ cụm trường học; gom điều hướng về một Sidebar (08/11) ✅

Môn học, Thời khoá biểu, Điểm và «Học hôm nay» chỉ phục vụ sinh viên đang đi học, trong khi sản phẩm hướng tới người tự học và làm việc nói chung. Cụm này bị gỡ ở cả giao diện, API và CSDL (migration `remove_school_cluster`: xoá bảng `courses`, `grade_items`, cột `course_id`, `series_id`, bỏ hai giá trị phân loại `CLASS` và `EXAM`; các mục buổi học cũ được đưa vào thùng rác). **Thay QD-26 và QD-29.**

- Giữ lại: Không gian và công tắc công cụ (còn 8 khoá), Cần học, Mốc, Ôn tập (thẻ SM-2), Vòng Tri–Hành.
- Điều hướng gom về **một Sidebar**: chọn Không gian kèm nút ⋯, tìm kiếm, chuông thông báo, Đã ghim, menu phẳng, Cài đặt, Quản trị, tài khoản. Bỏ thanh «Đang xem» và thanh phải.
- Trang Không gian đổi sang dạng thẻ có tìm, lọc, ghim.
- Bản thi công: [10_Ban_Do_Sua_Code.md](10_Ban_Do_Sua_Code.md). Nhánh `bo-cum-truong-hoc`; điểm khôi phục: tag `truoc-bo-truong-hoc`.

---

## QD-31 — Xác thực email kiểu «mềm» (13/11) ✅ làm ở QD-94 (27/11)

Đăng ký xong vẫn dùng app ngay; hệ thống gửi thư có liên kết xác thực, hạn 24 giờ. Tài khoản chưa xác thực:
- không thấy lời mời ở Hôm nay (`GET /invites/mine` trả rỗng) và không bấm «Chấp nhận» được (nhận theo `inviteId` trả 403);
- vẫn nhận được lời mời khi mở đúng liên kết mời (có mã): liên kết chỉ tới hộp thư người được mời, hoặc do chủ Không gian tự đưa;
- không nhận thông báo trong app «Lời mời vào Không gian chung», để không lộ tên Không gian cho người đăng ký trước bằng email của người khác.

Đặt lại mật khẩu thành công thì coi như đã xác thực, vì liên kết đặt lại cũng gửi tới hộp thư đó. Tài khoản có trước bản này coi như đã xác thực.

- **Vì sao:** chặn đúng rủi ro «đăng ký trước bằng email người khác để nhận lời mời của họ» mà không làm khó người mới; các ca Playwright nhận lời mời bằng liên kết vẫn chạy; demo không cần SMTP (thư ghi ra hộp thư dev).
- **Thi công:** plan/11 bước C4.

---

## QD-32 — Thu hồi phiên bằng số phiên bản trong token (13/11) ✅

Bảng `users` thêm `token_version`; JWT mang `tv`; `JwtStrategy` so `tv` với cột này ở mỗi request.
- Đổi mật khẩu: tăng `tv`, cấp token mới cho máy đang dùng, máy khác bị đăng xuất.
- Đặt lại mật khẩu và «Đăng xuất khỏi mọi thiết bị»: tăng `tv`, mọi máy bị đăng xuất.
- Vẫn chỉ có access token như QD-15; refresh token cùng cookie `HttpOnly` để hướng phát triển.

- **Vì sao:** một cột, một phép so sánh, vì `JwtStrategy` vốn đã đọc bảng `users` ở mỗi request.
- **Thi công:** 25/11 (CD-1, `tokenVersion` + `JwtStrategy` + `SessionsCard`; test `auth-session.e2e-spec.ts` `E-AUTH-01 → 05`, Playwright `P85`). Thay phần C3 cũ ở plan/11.

---

## QD-33 — Xoá tài khoản là xoá hẳn (13/11) ✅

Người dùng nhập lại mật khẩu để xoá; mọi Không gian, liên kết chia sẻ công khai, mục, thẻ và lịch sử học tập xoá ngay (cascade), không có thời gian chờ.
- Không còn thành viên, bình luận hay tệp đính kèm theo QD-41, QD-45; nhật ký quản trị có nhắc người dùng này giữ lại và đặt `target_user_id` về `NULL`.
- Tài khoản quản trị không tự xoá được. (Quản trị viên xoá tài khoản thường: làm ở CD-5.)

- **Vì sao:** đơn giản, đáp ứng quyền yêu cầu xoá dữ liệu (Luật 91/2025/QH15). Giao diện có lối tải dữ liệu trước khi xoá.
- **Thi công:** 25/11 (CD-3: `DELETE /account`, `DeleteAccountCard`, `account-delete.e2e-spec.ts` `E-ACC-01 → 03`, Playwright `P86`). Thay phần C5 cũ ở plan/11 (bỏ phần tệp, thành viên).

---

## QD-34 — Tìm không dấu bằng `unaccent` (13/11) ⛔ thay bằng QD-91 (25/11)

Bật extension `unaccent` của PostgreSQL. Tìm bằng một truy vấn lấy id so khớp `unaccent(lower(...))`, rồi đưa danh sách id vào bộ lọc Prisma. Không thêm cột, không thêm trigger.

- **Vì sao:** dữ liệu mỗi người nhỏ; thêm cột chữ không dấu thì phản hồi API nặng gấp đôi vì Prisma 5.10 chưa có `omit`.
- **Thay bằng QD-91:** chuyển sang nạp theo Không gian và so khớp không dấu trong bộ nhớ (giống `/library`, QD-83) để không cần bật extension PostgreSQL và tránh lệch ngữ nghĩa trích đoạn có dấu.

---

## QD-35 — Một hộp tạo mục (13/11) 🟨

Lịch và Kanban mở hộp «＋ Thêm» với ngày hoặc cột điền sẵn; xoá `CreateObjectModal`. Người dùng chỉ phải học một cách thêm mục.

- **Thi công:** plan/11 bước C8.

---

## QD-36 — Thùng rác tự dọn sau 30 ngày (13/11) ✅

Cron mỗi ngày lúc 00:30 giờ Việt Nam xoá vĩnh viễn các mục và Không gian nằm trong Thùng rác quá 30 ngày, kèm tệp đính kèm. Trang Thùng rác ghi rõ điều này và cho biết mỗi mục còn bao nhiêu ngày.

- **Thi công:** 22/11 cùng QD-42 (`ObjectsService.purgeExpiredTrash`, `TRASH_KEEP_DAYS = 30`; e2e E-ST-07).

---

## QD-37 — Header bảo mật cho frontend, chưa giới hạn script (13/11) ✅

Thêm `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP gồm `frame-ancestors`, `base-uri`, `form-action`.

- **Vì sao chưa đặt `script-src`:** Next.js chèn script nội tuyến; CSP có nonce để hướng phát triển. Không đặt `object-src` để tệp PDF đính kèm vẫn mở được.
- **Thi công:** 25/11 (CD-4, `frontend/next.config.js`). Thay phần C8 cũ ở plan/11.

---

## QD-38 — Một tên sản phẩm «Tri Hành» (13/11) 🟨

Mọi chỗ người dùng thấy (thư, lịch `.ics`, Swagger, tên tệp xuất) đều dùng «Tri Hành»; backend lấy từ `src/common/brand.ts`. Mã định dạng trong tệp xuất (`study-work-manager-export`) giữ nguyên để tệp cũ vẫn nhận ra được. Nối tiếp QD-22.

- **Thi công:** plan/11 bước C1.

---

## QD-39 — Quyền với tệp đính kèm trong Không gian chung (13/11) 🟨

- Người xem (VIEWER): xem và tải tệp.
- Biên tập viên (EDITOR): thêm tệp, xoá tệp do mình tải lên.
- Chủ mục: xoá được mọi tệp trên mục của mình.
- Dung lượng 200 MB tính cho người tải lên, như hiện nay.

- **Vì sao:** theo đúng cách đã chia quyền sửa mục (`canEdit`); giao diện vốn đã ẩn nút tải lên khi `canEdit` là false. Trước đây thành viên không xem được tệp nào trên mục của người khác (L5).
- **Thi công:** plan/11 bước C2.


---

## HT-01 → HT-16 — Thiết kế lại hai tầng Ngoài/Trong (19/11) ✅

Đã chốt cùng bạn trong buổi rà soát; bảng đầy đủ ở [`14_Thi_Cong_Hai_Tang.md`](14_Thi_Cong_Hai_Tang.md) mục 2 và đã thi công xong. Tóm tắt: hai tầng (ngoài: Trang chủ, Không gian, Lịch, Báo cáo tuần; trong: Tổng quan, Việc, Ghi chú, Lịch + tính năng bật theo Không gian), mỗi mục thuộc đúng một Không gian, Không gian mặc định thay «Hộp nhận», xoá Không gian đi vào Thùng rác cùng các mục. Thay thế các QĐ trước về «gán một mục vào nhiều Không gian» và «ô chọn Tất cả / Không gian».

---

## Phần 7 — Làm lại tầng ngoài (20/11) ✅

Chốt cùng bạn ở [`12_Ra_Soat_Thiet_Ke.md`](12_Ra_Soat_Thiet_Ke.md) Phần 7: một thanh trái duy nhất, bỏ thanh phải (thay HT-09); menu ngoài có Tất cả việc, Lưu trữ, Thùng rác (thay HT-03, HT-13); ở ngoài chỉ tạo Không gian, thêm mục chỉ bên trong; bỏ phím tắt; Trang chủ là các khối tóm tắt; Báo cáo tuần giữ trang riêng, Trang chủ và Tổng quan có khối «Tuần này». Thẻ ôn làm lại ở đợt riêng (CT-01).

---

## QD-40 — Tên trong ứng dụng: Orbit (20/11) ✅

- **Chọn gì:** tên «Orbit», dòng phụ «Học tập và làm việc», logo là một hành tinh có quỹ đạo nghiêng và một vệ tinh. Thay tên tạm «Tri Hành» ở mọi chỗ người dùng thấy: thanh trái, trang đăng nhập/đăng ký, tiêu đề tab, biểu tượng tab và PWA, email, thông báo đẩy.
- **Vì sao:** bạn muốn tên tiếng Anh, ngắn. Orbit dễ đọc và khớp ý Không gian: mỗi Không gian là một hành tinh, Trang chủ là cả quỹ đạo. Đã xét Orbit, Cairn, Deskmate, Duet, Kite; bỏ Tempo, Bento vì trùng app năng suất có tiếng. Tên tiếng Anh ngắn nào cũng đã có vài app nhỏ dùng, với đồ án chấp nhận được.
- **Ảnh hưởng:** tên ở `frontend/lib/brand.ts`, `backend/src/common/brand.ts` và `frontend/public/sw.js`; logo ở `components/brand/OrbitMark.tsx` và `public/icon.svg`. Báo cáo và slide vẫn không nêu tên sản phẩm (plan/12 mục 1.1). Thay phần tên của QD-22 và QD-38.

---

## Phần 8 — Khung riêng bên trong Không gian (20/11) ✅

Chốt cùng bạn ở [`12_Ra_Soat_Thiet_Ke.md`](12_Ra_Soat_Thiet_Ke.md) Phần 8: ở ngoài giữ thanh trái (sảnh); vào một Không gian trên máy tính thì đổi sang khung riêng gồm thanh biểu tượng và thanh trên mang tên, màu của Không gian, như Canva, Figma, Firebase. Lối về Trang chủ luôn có chữ ở đầu thanh biểu tượng. Điện thoại giữ thanh trên, thanh dưới, thêm màu Không gian. Kèm bốn nền móng để nâng cấp sau (8.5–8.8); đường dẫn dạng `/s/<id>/…`, tự sắp xếp công cụ, ảnh bìa để sau.

---

## QD-41 — Bỏ mời thành viên, chia sẻ chỉ còn Riêng tư / Công khai (22/11) ✅

- **Chọn gì:** bỏ hẳn lời mời, thành viên, vai trò (Biên tập viên, Chỉ xem), giao việc, bình luận, nhắc tên @ và nhật ký hoạt động. Mỗi Không gian và mọi mục trong đó chỉ thuộc về chủ. Chia sẻ còn hai chế độ ở Cài đặt Không gian → Chia sẻ: **Riêng tư** (chỉ mình chủ) và **Công khai** (ai có liên kết đều xem được, không cần tài khoản, không ai sửa được). Không gian bị lưu trữ hoặc đang ở Thùng rác thì liên kết thôi mở được.
- **Vì sao:** bạn test thấy phần cộng tác rối (ai được bình luận, @ là gì) và nó vướng mọi quyết định khác: Thùng rác bên trong, hoàn tác, ai xoá được gì. Ghi chú tự lưu kiểu ghi đè (không khoá, không gộp), hai người cùng sửa sẽ mất chữ của nhau. Đề tài là quản lý cá nhân; cộng tác thật cần thiết kế riêng.
- **Ảnh hưởng:** migration `20261122000000_bo_moi_chi_con_lien_ket` trả mọi mục về chủ Không gian rồi xoá bảng `space_members`, `space_invites`, `comments`, `activities`, cột `assignee_id`, `is_shared`. Backend: module `collab` thay bằng `access` (chỉ chủ); `GET /spaces` có thêm cờ `isPublic`. Frontend: bỏ trang `/invites`, tab Thành viên, Hoạt động; thêm tab «Chia sẻ»; thanh trên có nút Chia sẻ / Công khai. Thay QD-23, QD-27, QD-39; sửa một phần QD-31, QD-33.
- **Hướng phát triển:** thiết kế lại chia sẻ theo mục đích (plan/12 «Thiết kế lại chia sẻ»): thầy xem tiến độ, chia sẻ một ghi chú, Không gian làm mẫu, chia sẻ lịch.

---

## QD-42 — Xoá ngay kèm «Hoàn tác»; Thùng rác chỉ ở ngoài (22/11) ✅

- **Chọn gì:** bên trong Không gian không có Thùng rác riêng. Bấm xoá (khung chi tiết, thẻ ở Bảng, menu ghi chú) là xoá ngay, không hộp hỏi lại; hiện thông báo «Đã xoá «…»» kèm nút **Hoàn tác** 8 giây. Muộn hơn thì khôi phục ở **Thùng rác** ngoài sảnh: Không gian đã xoá ở trên, mục đã xoá gom theo Không gian của nó, mỗi dòng ghi còn bao nhiêu ngày (QD-36). Xoá vĩnh viễn và dọn sạch vẫn hỏi lại vì không hoàn tác được. Xoá cả Không gian vẫn hỏi (việc lớn), xong cũng có Hoàn tác.
- **Vì sao:** như Gmail, Google Docs, Todoist: hỏi lại mỗi lần làm chậm và người ta quen tay bấm «Có»; hoàn tác ngay sau khi xoá an toàn hơn. Thùng rác trong từng Không gian thì trùng với Thùng rác ngoài và khó tìm khi không nhớ mục ở đâu. Lịch sử phiên bản bỏ: mỗi lần sửa đều lưu thì quá nhiều.
- **Ảnh hưởng:** `useTrashWithUndo` (hooks/useObjects) là chỗ duy nhất xoá có hoàn tác; nút ↶ ↷ và Ctrl+Z (QD-44) dùng chung.

---

## QD-43 — Bỏ Lưu trữ cho từng mục (22/11) ✅

- **Chọn gì:** mục chỉ còn hai trạng thái: đang dùng và trong Thùng rác. Lưu trữ chỉ còn cho cả Không gian (ẩn khỏi menu, giữ nguyên bên trong). Trang «Lưu trữ» ngoài sảnh chỉ liệt kê Không gian.
- **Vì sao:** việc xong đã có trạng thái Xong, ghi chú cũ vẫn nằm trong Không gian; lưu trữ từng mục là chỗ thứ ba để tìm, dễ lẫn với Thùng rác. Lưu trữ cả Không gian thì vẫn cần khi xong một dự án.
- **Ảnh hưởng:** migration `20261122010000_bo_luu_tru_muc`: mục đang lưu trữ về bình thường, bỏ cột `objects.archived_at` và giá trị `ARCHIVED` của `ObjectLifecycle`. API `PATCH /objects/:id/lifecycle` chỉ nhận `TRASH`, `RESTORE` (`ARCHIVE` trả 400); khôi phục luôn về bình thường. Sửa một phần QD-05.

---

## QD-44 — Hoàn tác / Làm lại trong phiên (22/11) ✅

- **Chọn gì:** nút ↶ ↷ ở thanh trên của Không gian và phím Ctrl+Z, Ctrl+Shift+Z (Ctrl+Y). Ghi các thao tác: thêm, xoá, tick xong / mở lại, kéo thẻ ở Bảng. Mỗi Không gian một chồng (tối đa 30), chỉ trong bộ nhớ: tải lại trang là hết. Đang gõ chữ thì Ctrl+Z là của ô gõ.
- **Vì sao:** bạn muốn quay lại được khi lỡ tay mà không cần Thùng rác bên trong hay lịch sử phiên bản (QD-42). Chồng theo Không gian để ↶ không hoàn tác nhầm việc ở Không gian khác. Không lưu lên máy chủ vì hoàn tác chỉ có nghĩa ngay lúc làm; muộn hơn đã có Thùng rác.
- **Ảnh hưởng:** `components/undo/` (UndoProvider, UndoButtons), các hook trong `hooks/useObjects.ts`. Sửa trong khung chi tiết và nội dung ghi chú chưa ghi vào (để sau nếu cần).
- **Hướng phát triển:** ghi thêm sửa tên, hạn, ưu tiên, chuyển Không gian; gộp nhiều thao tác liền nhau (xoá nhiều mục) thành một.

---

## QD-45 — Bỏ tải tệp lên; Thư viện chỉ còn liên kết và video (22/11) ✅

- **Chọn gì:** app không nhận tải tệp lên nữa, kể cả ảnh, PDF. Bỏ mục «Tệp đính kèm» ở khung chi tiết và trang ghi chú, bỏ «Tải tệp lên» và kéo thả tệp ở Thư viện. Thư viện còn ba thẻ: Tất cả · Liên kết · Video. Tệp để ở Google Drive, OneDrive…, rồi dán liên kết chia sẻ; app nhận ra liên kết YouTube, Google Docs / Sheets / Slides / Drive, OneDrive, Dropbox, GitHub để gợi ý tên và ghi nhãn trên thẻ. Không làm đọc chữ trong ảnh (OCR) hay AI đọc tệp.
- **Vì sao:** khi đưa lên mạng, lưu tệp kéo theo nhiều việc: chỗ lưu bền (nhiều nơi deploy xoá ổ đĩa mỗi lần khởi động lại, phải thuê S3 / R2), bảo mật (tệp độc đổi đuôi, «bom nén» zip/docx, ảnh mang vị trí GPS, chặn người này xem tệp người kia), sao lưu tệp riêng, dọn tệp khi xoá, theo dõi dung lượng. Dịch vụ lưu trữ lớn làm việc này tốt hơn và mở tệp ngay được; docx, xlsx trong app cũng chỉ để tải về. Đọc chữ từ tệp thì mất bảng, công thức, bố cục; OCR tiếng Việt hay sai dấu.
- **Ảnh hưởng:** migration `20261122020000_bo_tep_dinh_kem` xoá bảng `attachments` (chưa có người dùng thật nên không giữ dữ liệu cũ); thư mục `UPLOAD_DIR` (`backend/uploads`, volume `uploads` ở Docker) xoá tay. Backend bỏ module `attachments`; Thư viện có loại `video`, `link`, `other` (chưa có link, vd tên một cuốn sách giấy; không còn `file`); tệp xuất dữ liệu lên phiên bản 4, không còn `attachments`. Thay QD-39. «Nhập Markdown / Obsidian» vẫn giữ (đọc chữ một lần, không lưu tệp).
- **Hướng phát triển:** «Nhập PDF / Word thành ghi chú» (đọc chữ một lần, không lưu tệp, không OCR) để ở Kho ý tưởng.
- **Bổ sung (28/11, QD-99):** phần xử lý ảnh có sẵn của Next.js 14 (API tối ưu ảnh `/_next/image`) có lỗi nghiêm trọng chưa được vá ở bản 14. App không nhận, không xử lý ảnh nên tắt hẳn được phần này: thêm một lý do để không làm tính năng ảnh.

---

## QD-46 — Khung chi tiết việc tập trung vào xử lý việc (22/11) ✅

- **Chọn gì:** (plan/12 «Tệp và khung chi tiết việc», bảng giữ / bỏ)
  - Bỏ đổi loại mục (nút «Việc ▾», API `PATCH /objects/:id/convert-type`) cho mọi loại; tạo nhầm thì xoá (có hoàn tác) rồi tạo lại.
  - Không gian chỉ còn một dòng nhỏ dưới tiêu đề; chuyển ở nút ⋯ cạnh 🗑, không hỏi lại, có «Hoàn tác» và ↶. Việc đang thuộc Mốc thì rời mốc (hoàn tác thì gắn lại); chuyển Mốc thì các việc trong mốc đi theo.
  - Mô tả không còn nút Soạn / Xem (mọi loại trong khung): không bấm là xem, bấm vào là soạn, bấm ra ngoài là xem. Trang viết ghi chú riêng giữ nguyên.
  - Việc con thay bằng **Các bước**: dòng `- [ ] …` trong mô tả; tick ngay ở phần xem; ô «＋ Thêm bước»; đếm «x/y bước» ở khung, «☑ x/y» ở dòng Danh sách và thẻ Bảng. Ô tick bấm được cả ở trang ghi chú (Xem).
  - «Phụ thuộc vào» thành mục **Đang chờ** (chọn việc, × để bỏ, nhắc «Xong việc này sẽ mở khoá…»). «Liên kết liên quan» đổi thành **Mục liên quan**: danh sách gọn, «＋ Thêm» tự chọn loại liên kết; ở Việc không có nhãn «vì sao nối» và «Xem trên bản đồ» (Ghi chú vẫn có).
  - Nút cuối khung «Xong» → «Đóng».
- **Vì sao:** khu Công việc tập trung vào xử lý việc; khung chi tiết mở từ nhiều nơi nên phải đủ để xử lý một việc ở đâu cũng được, còn thứ của khu khác chỉ là lối đi sang. Mốc → Việc → Việc con là ba tầng, rối; bước nhỏ chỉ cần tick. «Xong» ở cuối khung dễ tưởng là đánh dấu việc xong. Sửa lỗi: chuyển việc sang Không gian khác thì trước đây việc vẫn bị tính vào Mốc cũ.
- **Ảnh hưởng:** migration `20261122030000_cha_con_chi_cho_moc`: cha–con giữa hai việc thường đổi thành «Liên quan», gỡ gắn mốc khác Không gian. API: `PARENT_OF` chỉ từ Mốc tới việc cùng Không gian (khác thì 400); `POST /objects/:id/spaces/:spaceId` trả thêm `leftMilestoneId`, `movedCount`; bỏ `convert-type` (404). Seed: việc con thành các bước. Frontend: `lib/steps.ts`, `useMoveToSpaceWithUndo`, `MarkdownView` có `onToggleStep`. Sửa một phần QD-06 (đổi loại).

---

## QD-47 — Tạo bản sao; Chuyển vẫn là mặc định (22/11) ✅

- **Chọn gì:** nút ⋯ trong khung chi tiết có hai nhóm: «Chuyển sang Không gian» (như QD-46) và «Tạo bản sao ở» (Không gian hiện tại đứng đầu, ghi «đang ở đây»). Bản sao là mục riêng, sửa bên này không đổi bên kia. Chép: tên (cùng Không gian thì thêm «(bản sao)»), mô tả (các bước bỏ hết tick), ưu tiên, ước lượng, hạn, giờ, link, lặp lại, phân loại; việc về «Cần làm». Không chép: Mốc (trừ khi chép trong cùng Không gian), Đang chờ, Mục liên quan, thời gian đã ghi, thẻ ôn. Thông báo «Đã tạo bản sao …» có «Mở» và «Hoàn tác» (đưa bản sao vào Thùng rác), ghi vào ↶ ↷.
- **Vì sao:** bạn hỏi có sao chép được không. Mục đích chính của nút chuyển là sửa chỗ đặt nhầm; nếu mặc định là sao chép thì bản ở chỗ nhầm còn lại, việc bị đếm hai lần ở Trang chủ, Báo cáo tuần, nhắc hạn hai lần. Sao chép là lệnh riêng để tái dùng (vd «Nộp báo cáo tuần» cho nhiều môn). Không làm «một mục ở hai Không gian» vì mỗi mục chỉ thuộc một Không gian (QD-01, plan/14).
- **Ảnh hưởng:** API `POST /objects/:id/copy` (`{ spaceId? }`, mục trong Thùng rác 400, của người khác 404); `object/copy.ts` (tên, bỏ tick, có unit test); `useCopyWithUndo`. e2e E-CP-01..03, Playwright P37.

---

## QD-48 — Bỏ «Đang chờ» (22/11) ✅

- **Chọn gì:** bỏ hẳn việc «chờ việc khác xong trước» (liên kết DEPENDS_ON): mục «Đang chờ» ở khung chi tiết, khoá ở Danh sách và thẻ Bảng, hộp hỏi «Việc này đang bị chặn», cảnh báo khi dời hạn, thông báo «Việc được mở khoá» (và công tắc của nó), danh sách «bị chặn» và điểm cộng «mở khoá N việc» ở gợi ý hôm nay, việc bị chặn bị bỏ qua khi gợi ý xếp lịch, chuỗi phụ thuộc trong Không gian mẫu, kiểm tra vòng phụ thuộc. Việc phải chờ (thầy duyệt, chờ người khác) thì để ở một cột tự đặt như «Đang chờ», «Chờ thầy xem» (QD-49); chờ gì thì ghi trong mô tả.
- **Vì sao:** bạn thấy chưa cần và khó hiểu; muốn Công việc đơn giản. Cột tự đặt đã đủ để thấy việc nào đang chờ mà không cần nối hai việc với nhau.
- **Ảnh hưởng:** migration `20261122040000_bo_dang_cho` đổi liên kết chờ cũ thành «Liên quan» (không mất), tắt cờ `enable_unblocked` (cột giữ lại). API `POST /relations` chỉ nhận RELATES_TO, REFERENCES, PARENT_OF (DEPENDS_ON → 400); `GET /planning/overview` không còn `blocked`; `PATCH /objects/:id` không còn `planningWarnings`. Bỏ `planning/graph.ts`. Seed, mẫu Không gian không còn phụ thuộc. Sửa một phần QD-09.
- **Hướng phát triển:** nếu sau này cần lại thì làm theo Kho ý tưởng Y-49; mã cũ xem ở git trước commit này.

---

## QD-49 — Cột trạng thái tự đặt (22/11) ✅

- **Chọn gì:** (plan/12 «Trạng thái và thẻ trong Công việc», bạn chọn cách A) mỗi Không gian có bộ cột riêng; mỗi cột thuộc một trong 4 nhóm cố định: Cần làm · Đang làm · Xong · Đã huỷ. Không gian mới có sẵn 4 cột mặc định (tên thống nhất: Cần làm, Đang làm, Xong, Đã huỷ). «Sửa cột» trên Bảng: thêm cột vào nhóm Cần làm, Đang làm, Xong; đổi tên; xếp lại trong nhóm; xoá (việc trong cột về cột đầu của nhóm). Luật: mỗi nhóm còn ít nhất một cột; Đã huỷ chỉ một cột (ẩn như cũ); tối đa 10 cột; tên 1–40 ký tự, không trùng. Bảng: các cột nằm cạnh nhau, gom dưới nhãn nhóm. Danh sách vẫn là ô tick: tick là sang cột đầu nhóm Xong, bỏ tick là về cột đầu nhóm Cần làm; việc ở cột riêng hiện nhãn tên cột. Khung chi tiết: ô Trạng thái liệt kê các cột, gom theo nhóm.
- **Vì sao:** bạn muốn tự đặt các bước trong «Đang thực hiện» (vd «Đang viết», «Chờ thầy xem») mà vẫn giữ được chế độ todolist đơn giản. Nhóm cố định giúp mọi chỗ khác (Trang chủ, Báo cáo tuần, nhắc hạn, % tiến độ, Mốc x/y, việc lặp, lịch `.ics`) giữ nguyên, như Jira, Linear, Notion. Thay cho «Đang chờ» (QD-48).
- **Ảnh hưởng:** migration `20261122050000_cot_tu_dat`: bảng `task_columns` (Không gian, tên, nhóm `status_group`, thứ tự), cột `objects.column_id` (null = cột đầu của nhóm; xoá cột thì về null), tạo 4 cột cho mọi Không gian đang có. `objects.status` luôn là nhóm của cột. API: `GET/POST /spaces/:id/columns`, `PATCH`/`DELETE /spaces/:id/columns/:columnId`, `PUT /spaces/:id/columns/order`; `POST`/`PATCH /objects` nhận `columnId` (phải thuộc Không gian của việc, trạng thái theo nhóm); chỉ đổi trạng thái sang nhóm khác thì về cột đầu; chuyển Không gian, tạo bản sao, việc lặp sinh lần sau đều về cột đầu nhóm; `PATCH /views/kanban/move` nhận `columnId`. Xuất dữ liệu phiên bản 5 có `taskColumns`. Seed: «Đồ án» có thêm cột «Chờ thầy xem». Giao diện: `components/tasks/ColumnEditor.tsx` («Sửa cột»), `KanbanBoard` vẽ theo cột và nhóm, `hooks/useColumns.ts`, `lib/columns-api.ts`; hoàn tác tick, kéo thẻ trả về đúng cột cũ.

## QD-50 — Tách «Mô tả» và «Các bước» trên khung chi tiết (22/11) ✅

- **Chọn gì:** (K6 điểm 1, nhận xét 12:27 «ô tick các bước trông xấu») khung chi tiết việc chia hai phần. **Mô tả** chỉ là ghi chú: trống thì một dòng «＋ Thêm mô tả»; có chữ thì xem, bấm để soạn; nút «Thu gọn» (hoặc Esc, bấm ra ngoài) đóng ô soạn; ô soạn chỉ thấy phần chữ, không lẫn dòng `- [ ]`. **Các bước** là khối riêng: đếm «x/y bước», thanh tiến độ, mỗi bước một hàng (ô tick tròn, sửa chữ ngay trên dòng, xoá chữ hết là xoá bước, × hiện khi rê chuột), ô «Thêm bước…» ở chân khối; xong hết bước thì gợi ý «Đánh dấu xong việc». Danh sách và thẻ Bảng thay «☑ x/y» bằng nhãn có biểu tượng, xanh khi xong hết.
- **Vì sao:** trước đây bước nằm lẫn trong khung xem Markdown (ô tick trình duyệt, khung 120px ngay cả khi trống), không đóng được ô soạn, sửa hay xoá bước phải sửa chữ thô. Vẫn lưu các bước trong mô tả (dòng `- [ ] …` ở cuối) nên không đổi CSDL, API, xuất dữ liệu, tạo bản sao.
- **Ảnh hưởng:** chỉ giao diện: `components/objects/StepsCard.tsx`, `components/tasks/StepsChip.tsx`, `lib/steps.ts` (`joinDescription`), `MarkdownView` có `compact`; bỏ `StepAdd`. Mốc và các loại khác vẫn một ô «Nội dung». Playwright P36 sửa theo.
- **Sửa 22/11 (12:42):** ô mô tả không gõ được dấu cách, xuống dòng ở cuối (mỗi lần gõ bị cắt khoảng trắng cuối) → giữ chữ đang gõ riêng (`proseDraft`). Mô tả là ô viết to (tối thiểu 140px, tự giãn), trống thì gõ luôn, bỏ «＋ Thêm mô tả» và «Thu gọn» (bấm ra ngoài là xem). Các bước: nút khối «＋ Thêm bước» mở một dòng mới để gõ, bấm ra ngoài là lưu, không cần Enter (Enter vẫn thêm tiếp được).
- **Sửa 22/11 (12:56):** mô tả của việc chỉ để soạn: ô gõ thường luôn mở, bỏ `[[ ]]` (gợi ý và liên kết), bỏ kiểu xem / bấm để sửa; chữ `[[…]]` cũ hiện như chữ thường. Ghi lại ở Kho ý tưởng Y-51. Ghi chú và các mục khác giữ nguyên.
- **Sửa 22/11 (13:01):** ô tick nhỏ khó bấm → «Các bước» có hai chế độ như Obsidian, đổi bằng nút ✎ «Sửa» / ✓ «Xong» ở đầu khối. Chế độ tick (mặc định): cả dòng cao 40px là một nút tick, ô tick 20px. Chế độ sửa: ô gõ, ↑ ↓, ×, không tick được; Esc về chế độ tick. «＋ Thêm bước» giữ ở cả hai chế độ (thêm là việc hay làm, không bắt bấm ✎ trước).
- **Sửa 22/11 (13:13):** ảnh chế độ sửa bị khung lồng khung, dòng mới khác dòng sửa, ↑ ↓ thừa khi một bước, chữ «Xong» dễ đọc thành «đánh dấu xong» → nút gạt hai ô ☑ | ✎ thay nút «Sửa/Xong»; hai chế độ cùng một dạng dòng (vòng tròn · chữ · nút), chế độ sửa: chữ sửa tại chỗ chỉ gạch chân mờ, vòng tròn mờ, ↑ ↓ chỉ khi có từ 2 bước, × luôn hiện; «＋ Thêm bước» là dòng chữ xanh ngang khối. Chế độ chỉ cho phần Các bước (chỗ duy nhất một dòng có hai thao tác). Lỗi `removeChild` khi Esc: ô gõ đang được chọn bị gỡ khỏi trang → bỏ chọn trước rồi mới gỡ (Esc ở chế độ sửa, Esc ở dòng mới, Esc đóng khung).
- **Danh sách (22/11, 13:13):** không có chế độ (bấm dòng là mở việc, như Todoist, To Do); vòng tick giữ 20px nhưng vùng bấm 40×40.
- **Sửa 22/11 (13:25):** chế độ sửa: ↑ ↓ luôn hiện, ở đầu / cuối danh sách thì mờ (không để chỗ trống).

## QD-51 — Cột tự đặt chỉ ở nhóm Đang làm (22/11) ✅

- **Chọn gì:** (nhận xét 13:25) chỉ nhóm Đang làm có nhiều cột (thêm, đổi tên, xếp lại, xoá; tối đa 6 cột, còn ít nhất một). Cần làm, Xong, Đã huỷ mỗi nhóm đúng một cột, tên cố định.
- **Vì sao:** Cần làm là «chưa bắt đầu», Xong là «đã xong»; các trạng thái trung gian (đang viết, chờ thầy xem, đang sửa) đều là đang làm. Chia nhỏ Cần làm (tuần này, để sau) thì hạn, ưu tiên, trang Hôm nay đã lo; «đã nộp, chờ duyệt» là đang làm chứ chưa xong. Bảng có khung cố định Cần làm | Đang làm (nhiều cột) | Xong; tick ở Danh sách khớp đúng một cột Cần làm và một cột Xong; ít luật hơn.
- **Ảnh hưởng:** máy chủ `column/columns.ts` (`ADDABLE_GROUPS` chỉ Đang làm, `MAX_PROGRESS_COLUMNS` = 6, `renameError`, `deleteError` chỉ cột Đang làm). Migration `20261122060000_cot_chi_o_dang_lam`: xoá cột thừa của Cần làm, Xong, Đã huỷ (việc trong đó về cột còn lại của nhóm, trạng thái giữ nguyên), đặt lại tên cố định. Giao diện: «Sửa cột» chỉ còn nhóm Đang làm (bỏ hẳn ở QD-52). Test: unit U-CL-05, 06, 08; e2e E-CL-03, 05.

## QD-52 — Giao diện Bảng gọn hơn, sửa cột ngay trên Bảng (22/11) ✅

- **Chọn gì:** cột là dải nền xám nhạt, không viền, cao theo nội dung; thẻ trắng viền mảnh, không bóng. Đang làm là một dải chung (nhãn «Đang làm» khi có từ hai cột): ⋯ của mỗi cột (Đổi tên, Sang trái, Sang phải, Xoá cột), ô «＋» cuối dải để thêm cột tại chỗ; bỏ nút và hộp thoại «Sửa cột». Thẻ: tên (tối đa 3 dòng) và một dòng nhãn khi có: hạn («Hôm nay», «Mai», «Quá hạn N ngày» đỏ, còn lại «T6 27/11»), ưu tiên chỉ Cao / Khẩn cấp, x/y bước, biểu tượng lặp; bỏ mô tả, bỏ 3 biểu tượng liên kết / sửa / xoá; ⋯ khi rê chuột (luôn hiện trên màn hình cảm ứng): «Sang «cột»», «Tạo bản sao», «Xoá». Mỗi cột một «＋ Thêm việc» ở cuối (Cần làm, Đang làm). Cột Xong xếp theo lúc xong, hiện 10 việc gần nhất, «Hiện thêm N việc». Màu theo app (xám, xanh dương, xanh lá). Điện thoại: mỗi lần vuốt một cột.
- **Vì sao:** Bảng cũ khung lồng khung (cột hộp trắng cao 480px, thẻ viền và bóng, nhóm thêm viền màu), thẻ rối (3 biểu tượng luôn hiện, «Trung bình» trên gần mọi thẻ, mô tả 2 dòng, «22/11/2026 (!)»), hai chỗ thêm việc trong một cột, «Sửa cột» và «＋ Thêm cột» ở hai nơi, màu đặt cứng lệch app, cột Xong dài mãi, điện thoại không kéo thả được nên không đổi được cột.
- **Ảnh hưởng:** `components/views/KanbanBoard.tsx` viết lại, thêm `KanbanBoard.module.css` (bỏ style viết thẳng); bỏ `components/tasks/ColumnEditor.tsx`; `KanbanScreen` truyền `spaceId`, `onCopyTask`; `AppObject.completedAt`. Bỏ kéo giữa chừng thì thẻ hết mờ (`onDragEnd`). Menu ⋯ nằm ngoài Bảng (portal) nên không bị khung cuộn cắt. Playwright P33 (xoá qua ⋯), P38 viết lại.

## QD-53 — Ghi chú chỉ để viết: bỏ phím tắt, thẻ ôn khỏi Ghi chú (22/11) ✅

- **Chọn gì:** (nhận xét 14:25, «ok» 15:13) bỏ ba phím tắt trên trang ghi chú: bôi đen thành việc (đã gỡ từ trước, còn dòng mẹo), gõ `[[` để nhắc mục khác (bỏ ở mọi chỗ: ghi chú, khung chi tiết), `Hỏi :: Đáp` thành thẻ ôn. Máy chủ thôi tự nối `[[ ]]` và tự tạo thẻ khi lưu; liên kết đã tự nối giữ lại thành liên kết thường; thẻ cũ vẫn ôn được. Bỏ cột «Thẻ ôn» (trang ghi chú, khung chi tiết), bộ lọc «Có thẻ cần ôn» và nhãn «N thẻ · M cần ôn» ở danh sách ghi chú. Nhãn Không gian trên thẻ ghi chú chỉ hiện ở tầng ngoài. ⋯ của trang ghi chú: «Chuyển sang Không gian», «Tạo bản sao ở», «Xoá ghi chú» (bỏ «Xem trên bản đồ», «Mở khung chi tiết»).
- **Vì sao:** chức năng nào rõ chức năng đấy: Ghi chú để viết; thẻ ôn thuộc Học tập; liên kết giữa các khu làm sau (Y-50, Y-51). Liên kết chỉ do người dùng tự đặt, không sinh ngầm từ chữ.
- **Ảnh hưởng:** máy chủ `objects.service` (bỏ `autoAddCards`, `syncMentions` khi tạo / sửa), `knowledge.service` (`syncMentions` → `linkMentions`: chỉ dùng khi nhập `.md`, tạo liên kết thường giữa ghi chú). Migration `20261122070000_lien_ket_tu_dat` (`auto` → false). Giao diện: bỏ `LinkTextarea`, `NoteCards`; thêm `components/ui/PopMenu.tsx` (menu ⋯ dùng chung với Bảng). **Lưu ý:** từ giờ đến khi làm khu Học tập chưa tạo được thẻ mới trên giao diện; khu Học tập sẽ có «＋ Thẻ» ở trang Ôn tập (CT-01). Test: e2e E-ST-20, thẻ ở study, E-IM-01, knowledge; Playwright P3, câu chuyện 1.

## QD-54 — Bản đồ ghi chú và liên kết tự đặt, như Obsidian (22/11) ✅

- **Chọn gì:** (bạn chốt 15:13) tab «Bản đồ liên kết» của khu Ghi chú chỉ vẽ ghi chú: mỗi chấm một ghi chú của Không gian (kể cả chưa nối với gì; tuỳ chọn «Ẩn ghi chú chưa có liên kết», mặc định tắt), mỗi đường một liên kết bạn tự đặt; không vẽ việc, sự kiện, tài liệu; bấm chấm mở ghi chú. Trang ghi chú có dòng «Liên kết» dưới tiêu đề: các ghi chú đã nối hiện thành chip (bấm để mở, × để bỏ); «＋» mở ngay danh sách ghi chú của Không gian (sửa gần đây trước, gõ để lọc nếu cần, Enter chọn dòng đầu). Liên kết hai chiều: ghi chú bên kia cũng thấy.
- **Vì sao:** bản đồ ở khu Ghi chú thì phục vụ ghi chú; liên kết chỉ do người dùng tự đặt, không sinh ngầm (QD-53), không phải gõ ký hiệu; chọn từ danh sách thay cho gõ để tìm (nhận xét K6). Liên kết sang việc, tài liệu… làm sau (Y-50).
- **Ảnh hưởng:** `GET /knowledge/graph` nhận `type` (vd `NOTE`). Giao diện: `GraphScreen` viết lại (bỏ lọc loại, bỏ xem quanh một mục), thêm `components/knowledge/NoteLinks.tsx`. Test: e2e knowledge (type=NOTE); Playwright P5 viết lại, P39 mới, P14, câu chuyện Bình.

## QD-55 — Trình soạn ghi chú trực quan, lưu Markdown (22/11) ✅

- **Chọn gì:** (K9 điểm 3, bạn «ok» 15:13) trang ghi chú soạn trực quan như Google Docs / Notion, một chế độ (bỏ Soạn / Xem). Thanh công cụ dính trên đầu khung viết: Kiểu đoạn (Đoạn văn / Tiêu đề lớn / vừa / nhỏ), Đậm, Nghiêng, Gạch ngang, Mã trong dòng, Danh sách chấm, Danh sách số, Danh sách tick, Trích dẫn, Khối mã, Đường kẻ ngang, Liên kết web (dòng nhập địa chỉ ngay dưới thanh: lưu, mở, bỏ), Hoàn tác, Làm lại. Không có cỡ chữ tự do, màu tuỳ ý. Phím tắt chuẩn của trình soạn vẫn dùng được (Ctrl+B, Ctrl+Z…), gõ `## ` hay `- ` đầu dòng vẫn tự thành tiêu đề, danh sách như Google Docs.
- **Vì sao:** Markdown gõ ký hiệu phải nhớ cú pháp, lúc soạn thấy ký hiệu thô, phải chuyển Soạn / Xem; chữ thuần không có tiêu đề, danh sách. Lưu bên dưới vẫn là Markdown nên ghi chú cũ mở được, tìm kiếm, xuất dữ liệu, đoạn trích, trang chia sẻ không đổi; cỡ chữ, màu tuỳ ý thì Markdown không lưu được (phải đổi sang HTML: đổi dữ liệu cũ, lọc mã độc), và ghi chú nhiều cỡ, nhiều màu dễ rối.
- **Ảnh hưởng:** thư viện Tiptap 3.35 (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extension-task-list`, `@tiptap/extension-task-item`, `@tiptap/extensions`): **chạy `npm install` ở frontend**. Thêm `components/knowledge/NoteEditor.tsx`. Đã thử chuyển qua lại Markdown → trình soạn → Markdown với ghi chú mẫu: giữ nguyên tiêu đề, danh sách, tick, trích dẫn, khối mã, liên kết, dòng `Hỏi :: Đáp`; chỉ khác: thêm dòng trống sau tiêu đề, `[[…]]` thành `\[\[…\]\]` (vẫn hiện như chữ thường). Test: Playwright P3, P13, P40 (mới), câu chuyện 1.

## QD-56 — Nối ghi chú với việc: giữ riêng, nối bằng liên kết (22/11) ✅

- **Chọn gì:** (bạn hỏi 23:27, «ok» 23:34) ghi chú và việc giữ là hai loại riêng, nối bằng liên kết (bảng trung gian `object_relations` đã có, quan hệ nhiều–nhiều). Không gộp theo trạng thái. Trang ghi chú: dòng «Liên kết» hiện cả ghi chú lẫn việc đã nối; việc là chip có ô tick (đổi trạng thái chính việc đó, có ↶) và hạn; bấm tên việc mở khung chi tiết ngay trên trang ghi chú; «＋» mở ngay danh sách hai nhóm Việc · Ghi chú (gần đây trước, lọc không dấu); gõ tên rồi «＋ Việc mới «…»» là tạo việc trong Không gian và nối luôn. Khung chi tiết việc: mục «Ghi chú» thay «Mục liên quan»: chip ghi chú (bấm mở trang ghi chú, × bỏ nối), «＋ Ghi chú» chọn từ danh sách hoặc «＋ Ghi chú mới» (tên theo việc) rồi mở trang viết; liên kết cũ tới tài liệu, sự kiện… hiện ở «Liên kết khác» (xem, gỡ; chọn thêm làm ở khu đó).
- **Vì sao:** đã cân nhắc bốn cách. Gộp (thêm trạng thái thì ghi chú thành việc) làm mục nhảy qua lại giữa hai khu, bỏ trạng thái thì hạn, cột, các bước bị ẩn hoặc mất, chính là «đổi loại» đã bỏ ở QD-46; ghi chú có trạng thái làm Công việc có hai kiểu thẻ, hai trình soạn; lẻ hai bên thì mất chỗ nối. Quan hệ ghi chú–việc thường là nhiều–nhiều (một dàn ý sinh nhiều việc, một việc cần vài ghi chú), giống cách Notion nối bảng Ghi chú với bảng Việc. Ô tick ngay trên ghi chú cho cảm giác ghi chú được quản lý bằng việc mà không gộp.
- **Ảnh hưởng:** không đổi CSDL, API. Giao diện: `components/knowledge/LinkPicker.tsx` (danh sách chọn dùng chung), `NoteLinks` (thêm việc), `components/objects/TaskNotes.tsx`, khung chi tiết nhận `onOpenNote`; trang ghi chú mở khung chi tiết việc tại chỗ. Y-50 xong phần ghi chú–việc. Test: Playwright P36 (mục Ghi chú), P41 mới.

## QD-57 — Nối ghi chú ngay trên bản đồ (22/11) ✅ tạm

- **Chọn gì:** (nhận xét 23:43, «ok cứ tạm thế» 23:44) bản đồ của khu Ghi chú có nút gạt Xem | Nối. Xem: như cũ (bấm chấm mở ghi chú). Nối: bấm ghi chú thứ nhất làm điểm đầu (vòng xanh, đường nét đứt theo con trỏ), bấm các ghi chú cần nối với nó; bấm lại điểm đầu hoặc chỗ trống thì thôi; bấm một đường để bỏ liên kết (thông báo có Hoàn tác); đang nối thì luôn hiện đủ ghi chú. Chỉ cần bấm nên dùng được trên điện thoại. Thêm thì các chấm không nhảy chỗ. Dòng «Liên kết» trên trang ghi chú có «Nối trên bản đồ» (mở chế độ Nối, ghi chú đó làm điểm đầu). Tab đổi tên «Bản đồ liên kết» → «Bản đồ», vẫn là cách xem thứ hai của khu Ghi chú (không lên thanh bên trái: cùng dữ liệu thì là tab).
- **Vì sao:** nối từng ghi chú qua «＋» phải mở đi mở lại, không thấy toàn cảnh; Obsidian dễ nối vì gõ `[[` (đã bỏ), còn liên kết của mình lưu riêng nên nối trên bản đồ là hợp nhất.
- **Ảnh hưởng:** chỉ giao diện: `GraphView` (điểm đầu, đường bấm được, bấm chỗ trống, giữ bố cục khi chỉ đổi đường), `GraphScreen` (chế độ, `?from=`), `NoteLinks`. Playwright P42 mới, câu chuyện Bình (tên tab).
- **Cập nhật 23/11:** chỗ đặt và nội dung bản đồ đổi ở QD-58 (khu riêng trên thanh trái, có cả việc); cách nối giữ nguyên.

## QD-58 — Bản đồ thành khu riêng trên thanh trái, có cả việc (23/11) ✅

- **Chọn gì:** (bạn hỏi 23:50 kèm ảnh, 23:53; «ok» 23:55 ngày 22/11) Bản đồ ra khỏi khu Ghi chú, thành khu «Bản đồ» trên thanh trái (sau Thời gian), luôn có, không bật tắt vì đi cùng chức năng liên kết. Hiện mọi ghi chú (chấm tròn) và mọi việc (ô vuông; khác cả màu lẫn hình) của Không gian, kể cả chưa nối; việc xong vẽ mờ; không có Mốc và việc đã huỷ. Thanh trên bản đồ: Xem | Nối, nút bật tắt «Ghi chú», «Việc», ô tìm, «Ẩn mục chưa có liên kết», đếm «N ghi chú · M việc · K liên kết». Xem: bấm ghi chú mở trang ghi chú, bấm việc mở khung chi tiết ngay trên bản đồ. Nối (như QD-57): ghi chú với ghi chú, ghi chú với việc; hai việc không nối thẳng với nhau (như QD-56, việc chỉ nối với ghi chú; muốn gom hai việc thì nối cả hai vào một ghi chú). «Nối trên bản đồ» có ở trang ghi chú và ở mục «Ghi chú» của khung chi tiết việc. Khu Ghi chú chỉ còn danh sách (bỏ tab Tất cả | Bản đồ). Sửa dòng chữ lạc ở góc dưới trái màn hình (hai lớp CSS `.legend` trùng tên); chú giải trong khung bản đồ ghi «● Ghi chú ■ Việc — Liên kết».
- **Vì sao:** từ QD-56 liên kết nối ghi chú với việc, sau này cả tài liệu, sự kiện (Y-50), nên bản đồ là chỗ xem và nối liên kết của nhiều khu, không còn là một cách xem của riêng Ghi chú. QD-57 để tạm trong Ghi chú khi bản đồ mới chỉ có ghi chú.
- **Ảnh hưởng:** không đổi CSDL. Máy chủ: `GET /knowledge/graph` nhận `types` (vd `NOTE,TASK`; thay `type`), luôn bỏ Mốc và việc đã huỷ. Giao diện: trang `/map` (chỉ ở trong Không gian), `lib/features.ts` (khu `map`; Cài đặt Không gian → Tính năng có «Bản đồ · luôn có»), `GraphScreen` (lọc loại, mở khung việc tại chỗ, chặn nối việc–việc), `GraphView` (ô vuông cho việc, chú giải theo loại), `TaskNotes` và khung chi tiết («Nối trên bản đồ»). Tài liệu, sự kiện lên bản đồ khi làm khu Thư viện, Thời gian. Test: e2e knowledge (QD-58); Playwright P5 viết lại, P42, P43 mới, P14, câu chuyện Bình và người mới.

## QD-59 — Bản đồ giữ vị trí các chấm (23/11) ✅

- **Chọn gì:** (bạn hỏi 00:27, «ok» 00:33) vị trí các mục trên Bản đồ lưu trên máy chủ, theo tài khoản. Kéo chấm xong là lưu; tải lại hay mở trên máy khác vẫn đúng hình đã xếp (cả bản đồ thu phóng cho vừa khung). Lần đầu mở, bản đồ tự xếp theo cỡ khung rồi lưu. Mục mới tự đặt cạnh mục nó nối (chưa nối thì ra mép bản đồ, chỗ trống), các chấm cũ đứng yên, rồi lưu. Lọc «Ghi chú», «Việc», «Ẩn mục chưa có liên kết» chỉ ẩn hiện, không làm các chấm nhảy. Nút «Xếp lại» cạnh «Căn lại»: tự xếp cả bản đồ, có Hoàn tác. Chuyển mục sang Không gian khác thì bỏ vị trí cũ; xoá hẳn mục thì vị trí xoá theo.
- **Vì sao:** trước đây vị trí chỉ nằm trong trang đang mở: tải lại là mất chỗ đã kéo; thêm mục hay bật tắt lọc làm cả bản đồ xếp lại. Lưu trong trình duyệt thì đổi máy (vd điện thoại) là mất, nên lưu trên máy chủ.
- **Ảnh hưởng:** CSDL thêm bảng `map_positions` (mục, x, y; xoá theo mục), migration `20261123010000_vi_tri_ban_do`. Máy chủ: `GET /knowledge/graph` trả `x`, `y`; `PUT /knowledge/positions` (tối đa 400 mục một lần, bỏ qua mục không phải của mình); chuyển Không gian thì xoá vị trí. Giao diện: `forceLayout` nhận chấm cố định (`fixed`); `GraphView` vẽ theo vị trí được truyền vào, báo vị trí mới qua `onPlace`; `GraphScreen` sửa bộ nhớ đệm ngay rồi lưu. Test: e2e knowledge (QD-59, 3 ca); Playwright P44 mới.

## QD-60 — Giới hạn phóng to, kéo nền, kéo chấm trên Bản đồ (23/11) ✅ tạm

- **Chọn gì:** (bạn hỏi 00:33, «ok tạm trước» 00:43) ở 100% chữ nhãn 12 điểm ảnh, chấm bán kính 7–15. Phóng to tối đa 300% (trước 400%). Thu nhỏ tối thiểu 30%; bản đồ rộng hơn khung ở 30% (vd xếp trên máy tính, mở trên điện thoại) thì cho thấp hơn, tới mức vừa khung. Dưới 60% ẩn nhãn, rê chuột mới hiện (đúng cỡ 12). Cuộn phóng theo độ dài lần cuộn (như d3: con lăn khoảng 15% một nấc, bàn di chuột laptop mượt, chụm hai ngón nhanh hơn) thay cho 12% mỗi sự kiện. Kéo nền: giữa khung luôn nằm trong vùng bản đồ (vùng bao các chấm, nới thêm 1/4 khung mỗi phía). Kéo chấm: chỉ thả trong khung đang thấy, cách mép 20 điểm ảnh. Nút − / % / ＋ ở góc dưới phải khung (mỗi lần 25%), tắt khi chạm giới hạn; điện thoại cũng phóng được. «Căn lại» vẫn phóng to nhất 160%.
- **Vì sao:** trước đây kéo nền, kéo chấm không giới hạn (bản đồ trôi mất, chấm thả ra ngoài khung và từ QD-59 được lưu luôn); 400% chỉ thấy vài chấm; 30% chữ còn 3,6 điểm ảnh; bàn di chuột phóng quá nhanh; điện thoại không phóng được.
- **Ảnh hưởng:** chỉ `GraphView` (giới hạn, nút, nhãn) và CSS. Playwright P45 mới.

## QD-61 — Gộp Thư viện vào Ghi chú: liên kết, video là ghi chú có nguồn (23/11) ✅ tạm

- **Chọn gì:** (bạn hỏi 09:59; «trước mắt gộp, sau xử lý riêng» 10:02) bỏ khu Thư viện. Mỗi ghi chú có thể có một nguồn: liên kết web, video YouTube, tệp ở Google Drive, OneDrive… Trang ghi chú có dòng «Nguồn» dưới tiêu đề: dán link (Enter lưu, Esc thôi), hiện nhãn dịch vụ và tên miền, bấm mở ở tab mới; ✎ sửa, × bỏ (có Hoàn tác). Khu Ghi chú có tab «Tất cả | Liên kết | Video» (lọc theo nguồn); thẻ ghi chú có nhãn nguồn; nút «＋ Từ liên kết» (dán link là có ghi chú, tên gợi ý theo link) cạnh «＋ Ghi chú mới». Thêm nhanh: «Tài liệu» thành «Liên kết». Tổng quan bỏ khối Thư viện, khối Ghi chú có nhãn nguồn. Đường dẫn cũ `/library` chuyển về khu Ghi chú (giữ tab). Ghi chú có nguồn lên Bản đồ, nối được như ghi chú khác. Xem video ngay trên trang ghi chú: để sau.
- **Vì sao:** từ khi bỏ tải tệp (QD-45), Thư viện chỉ còn danh sách liên kết, video (tên và một đường dẫn), không có gì riêng. Xem video, đọc bài thường là để ghi chép về nó: tách hai khu thì phải có hai mục (tài liệu, ghi chú) rồi nối với nhau. Gộp thì bớt một khu, một chỗ tìm, một trình soạn; liên kết và Bản đồ không phải làm thêm phần tài liệu.
- **Ảnh hưởng:** migration `20261123020000_gop_thu_vien_vao_ghi_chu`: mọi tài liệu thành ghi chú (giữ tên, đường dẫn, mô tả, liên kết, vị trí trên bản đồ; đánh dấu `metadata.tuThuVien = true` để sau này còn tách riêng lại được); liên kết «tham chiếu tài liệu» (`REFERENCES`) thành liên kết thường. Máy chủ: tạo `REFERENCE` (kiểu cũ) nhận như `NOTE`; đường dẫn của ghi chú phải hợp lệ (tạo và sửa); `/library` chỉ trả ghi chú, `type` chỉ còn `NOTE`, `kind` còn `video`, `link`. Giao diện: `lib/features.ts` (bỏ khu Thư viện), `NoteSource` mới, `LibraryScreen` chỉ ghi chú, `LinkNoteAdd` (đổi tên từ `ReferenceAdd`), `SpaceOverview`. Giá trị `REFERENCE` vẫn còn trong kiểu của CSDL nhưng không dùng; dọn khi làm báo cáo. Test: e2e api, admin, calendar-feed, copy, recurrence, space-modules (E-LB-01, E-LB-01b); Playwright P12d viết lại, P46 mới, thanh trái (P-điều hướng), câu chuyện Lan, Phong.

## QD-62 — Bỏ đồng bộ lịch với Google Calendar (23/11) ✅

- **Chọn gì:** (bạn 10:42, «ok» 10:45, mở đầu khu Thời gian) bỏ hẳn đồng bộ lịch qua địa chỉ `.ics` (Google Calendar, Apple Calendar, điện thoại): bỏ thẻ «Đồng bộ lịch» và cả tab «Kết nối» của Cài đặt (tab chỉ có thẻ này), bỏ ba đường API (`/calendar/feed-token`, `/calendar/feed-token/rotate`, `/calendar/feed/:token.ics`) và phần tạo tệp `.ics`. Khu Thời gian chỉ còn là lịch của app; nhắc việc dựa vào thông báo của app. Không làm đồng bộ hai chiều bằng Google Calendar API (ghi vào hướng phát triển).
- **Vì sao:** chỉ một chiều (app → lịch ngoài) và chậm (Google làm mới lịch đăng ký theo địa chỉ khoảng 12–24 giờ một lần); là một đường dẫn công khai, ai có địa chỉ là xem được cả lịch. Đồng bộ hai chiều thì phải đăng nhập Google, quyền lịch thuộc loại nhạy cảm phải qua Google duyệt, quá nặng cho đồ án.
- **Ảnh hưởng:** migration `20261123030000_bo_dong_bo_lich` (bỏ cột `users.calendar_token`). Xoá module `calendar` ở máy chủ (cả `ics.ts`, `ics.spec.ts`), e2e `calendar-feed`, thẻ `CalendarFeedCard`; sửa e2e `account-export`. jest unit còn 153 (bỏ 7 test của `ics`).

## QD-63 — Sự kiện nối với ghi chú, như việc (23/11) ✅

- **Chọn gì:** (bạn hỏi 10:42, chọn cách 2 «ok» 10:51) ghi chú là trung tâm: việc và sự kiện đều nối với ghi chú; việc, sự kiện không nối thẳng với nhau (trừ khối giờ do «Gợi ý xếp lịch» tự nối với việc). Không có khu quản lý sự kiện riêng: lịch (khu Thời gian) là nơi quản lý sự kiện, như Công việc quản lý việc. Khung chi tiết sự kiện có mục «Ghi chú» thay «Mục liên quan» (chọn từ danh sách, «＋ Ghi chú mới» tên theo sự kiện rồi mở trang viết; liên kết khác như khối giờ ↔ việc hiện ở «Liên kết khác»). Trang ghi chú: dòng «Liên kết» có chip sự kiện (xanh lá, kèm ngày giờ, bấm mở khung chi tiết tại chỗ); «＋» có thêm nhóm «Sự kiện» (gần hôm nay lên trước). Bản đồ: sự kiện là hình thoi, có nút bật tắt «Sự kiện»; chỉ hiện sự kiện đã nối với ít nhất một ghi chú (lớp học lặp hằng tuần, khối giờ không làm rối bản đồ); nối trên bản đồ thì việc, sự kiện chỉ nối với ghi chú.
- **Vì sao:** trước đây sự kiện vẫn nối được nhưng theo kiểu cũ (gõ để tìm), bên ghi chú không thấy, bản đồ không có. Sự kiện hợp với ghi chú: họp → biên bản, thi → đề cương, buổi học → bài học.
- **Ảnh hưởng:** máy chủ: `GET /knowledge/graph` có `EVENT` thì chỉ trả sự kiện đã nối với ghi chú. Giao diện: `TaskNotes` nhận `itemType` (việc, sự kiện), khung chi tiết, `NoteLinks`, `GraphView` (hình thoi), `GraphScreen`. Không đổi CSDL. Test: e2e knowledge (QD-63); Playwright P47 mới. Y-50 xong.

## QD-64 — Thiết kế lại lịch khu Thời gian theo Google Lịch (23/11) ✅

- **Chọn gì:** (bạn 10:36 kèm ảnh Google Lịch, «ok» 10:51) thay lịch tuần tự viết bằng FullCalendar (bản chuẩn, giấy phép MIT), giao diện «monarch» lấy màu của app (sáng, tối). Thanh trên: Hôm nay ‹ › tên khoảng thời gian (bấm để chọn ngày), lọc Sự kiện · Việc · Khối giờ, «Gợi ý xếp lịch» (chỉ trong Không gian; mở hộp và gợi ý ngay, không còn là khối nằm trên lịch), bốn cách xem Ngày · Tuần · Tháng · Lịch biểu (danh sách 30 ngày). Nhớ cách xem đã chọn; điện thoại lần đầu là Lịch biểu. Ngày, Tuần là lưới giờ: hàng «Cả ngày», đường đỏ «bây giờ», tự cuộn tới trước giờ hiện tại một tiếng. Sự kiện là khối xanh lá theo thời lượng (cao thì tên trên, giờ dưới); khối giờ do «Gợi ý xếp lịch» tạo thì nhạt, viền đứt; việc có hạn là thẻ xanh dương nhạt có ô tick (tick xong ngay trên lịch), có giờ thì nằm đúng giờ, chỉ có ngày thì ở hàng «Cả ngày»; việc đã huỷ không hiện. Trong một Không gian: bấm ô trống (một tiếng) hoặc kéo chọn một khoảng mở hộp «Thêm vào lịch» điền sẵn ngày giờ; hàng «Cả ngày» thì sự kiện cả ngày. Kéo để dời, kéo mép dưới để đổi thời lượng; kéo việc sang ngày khác hay vào lưới giờ là đổi hạn; có thông báo kèm «Hoàn tác» (cả ↶, Ctrl+Z). Ở ngoài (mọi Không gian) xem, tick, dời được; không thêm bằng cách bấm ô. Hộp «Thêm vào lịch» có một dòng nói rõ: việc có hạn là việc bình thường, hiện cả ở Công việc; sự kiện chỉ ở lịch, nối được với ghi chú.
- **Vì sao:** lịch cũ là các ô ngày kèm danh sách: không thấy khoảng trống trong ngày, không kéo được, việc và sự kiện trông giống nhau. Tự viết lưới giờ, kéo thả, xếp các sự kiện trùng giờ cạnh nhau thì tốn công và dễ lỗi; FullCalendar có sẵn các phần đó, đổi được giao diện, dùng phổ biến.
- **Ảnh hưởng:** thêm gói `@fullcalendar/react` 7.1.5 và `temporal-polyfill` (FullCalendar cần), phải `npm install` ở frontend. Mới: `components/calendar/TimeCalendar.tsx`, `TimeCalendar.module.css`, `calendar-theme.css` (biến màu đặt ở `body` vì hộp «+n nữa» và mục đang kéo nằm ngoài khung lịch). `CalendarScreen` dùng lịch mới, dời và đổi giờ có Hoàn tác; xoá `components/views/WeeklyCalendar.tsx`. `CaptureOptions` thêm `startTime`, `endTime`, `allDay`; `EventAdd` nhận giờ điền sẵn; tab «Việc có hạn» lấy giờ của ô đã bấm làm hạn. `ScheduleSuggestions` có chế độ trong hộp. Không đổi máy chủ, CSDL. Test: Playwright P48 mới.

## QD-65 — Thiết kế lại Bản đồ: mặc định mục đã nối, ô tìm, khung bên phải để nối (23/11) ✅

- **Chọn gì:** (bạn 12:24, chia đợt «ok» 12:26, phác thảo «ok» 15:28; plan/13 K18, plan/04 Y-52) bỏ chế độ «Xem | Nối». Thanh trên: ô tìm (danh sách kết quả có cả mục đang ẩn, ghi «chưa nối», «đang ẩn»; không dấu cũng được; mũi tên lên xuống, Enter chọn; chọn là bản đồ đưa tới mục đó và chọn luôn), gạt «Đã nối | Tất cả» thay ô «Ẩn mục chưa có liên kết» (mặc định «Đã nối», nhớ trong trình duyệt; Không gian chưa có liên kết nào thì mở ở «Tất cả»), nút «Ghi chú», «Việc», «Sự kiện». Dòng đếm «N ghi chú · M việc · K liên kết · còn X mục chưa nối · Hiện tất cả». Bấm một mục: vòng xanh, nó và các mục nối với nó rõ, còn lại mờ; khung bên phải (điện thoại: dưới bản đồ) có tên, loại, hạn hoặc ngày giờ, «Mở» (ghi chú: trang viết; việc, sự kiện: khung chi tiết), «Liên kết (n)» (bấm dòng là chuyển sang mục đó, × bỏ có Hoàn tác), «＋ Nối với…» (danh sách chọn như trang ghi chú: ghi chú nối với mọi loại, việc và sự kiện chỉ nối với ghi chú; chọn xong vẫn mở để nối tiếp; «＋ Ghi chú mới «…»» tạo và nối luôn). Bấm lại mục đó, chỗ trống hoặc Esc thì bỏ chọn; mục đang chọn luôn hiện, kể cả khi đang ẩn; mục vừa chọn không bị khung bên phải che. Bấm vào đường không còn bỏ liên kết (tránh bấm nhầm). «Nối trên bản đồ» (trang ghi chú, khung việc) chọn sẵn mục đó, mở sẵn «＋ Nối với…». Sự kiện lên bản đồ như việc, trừ khi chưa nối với ghi chú mà là khối giờ «⏱» hoặc một lần đã qua của sự kiện lặp (mỗi chuỗi lặp chỉ còn lần mới nhất).
- **Vì sao:** thêm sự kiện mà bản đồ không có (QD-63 chỉ lấy sự kiện đã nối), dễ tưởng là lỗi; bản đồ đông thì khó tìm chấm để nối; hai chế độ Xem, Nối làm cùng một việc theo hai cách. Mặc định mục đã nối giữ bản đồ gọn (như công tắc ẩn mục chưa nối của Obsidian), còn mục chưa nối thì tìm hoặc «Tất cả» là thấy.
- **Ảnh hưởng:** máy chủ: `GET /knowledge/graph` trả sự kiện như việc, chỉ bỏ khối giờ (`metadata.blockFor`) và lần đã qua của sự kiện lặp (`recurrenceSpawned`) chưa nối với ghi chú; mỗi mục kèm `dueDate`, `startAt`. Giao diện: `GraphScreen` viết lại, `GraphView` (chọn mục, đưa tới mục, giữ mục đang chọn trong khung; bỏ phần chế độ Nối), `MapItemPanel` mới, `LinkPicker` xuất `fold`. Không đổi CSDL. Test: e2e knowledge (QD-63, QD-65); Playwright P5, P42, P43 viết lại, P49 mới, P-thanh trái và câu chuyện Bình sửa.


## QD-66 — Làm lại khu Học tập: bộ thẻ là loại mục riêng, nối với ghi chú (23/11) ✅

- **Chọn gì:** (bạn 15:54 kèm ảnh, 15:59, 16:06, «bắt đầu» 16:11; plan/13 K20) thẻ không còn gắn chặt với ghi chú. **Bộ thẻ** là một loại mục mới (`DECK`) trong Không gian, nối với ghi chú bằng liên kết như việc và sự kiện (ghi chú vẫn là trung tâm: bộ thẻ chỉ nối với ghi chú). Mỗi thẻ thuộc một bộ, ghi được ghi chú nguồn (không bắt buộc). Không có thư mục: Không gian đã là chỗ gom (bỏ 16:11; nếu sau này một Không gian có quá nhiều bộ thì thêm ô «Nhóm», plan/04 Y-60).
  - Khu Học tập có hai tab. «Ôn hôm nay»: thẻ đã học đến hạn trước (thẻ của ghi chú đang nối với việc sắp đến hạn lên đầu), rồi thẻ mới theo thứ tự thêm, tối đa 20 thẻ mới mỗi ngày mỗi Không gian (ôn riêng một bộ cũng tính chung); mỗi thẻ có chip tên bộ, «Thẻ mới», «Mở ghi chú «…»» khi có ghi chú nguồn; số trên tab là số thẻ cần ôn hôm nay. «Bộ thẻ»: các bộ của Không gian, sửa gần đây trước, ghi số thẻ · đến hạn · mới và thanh «% đã thuộc» (thẻ có khoảng ôn từ 21 ngày); «＋ Bộ thẻ» đặt tên rồi mở trang bộ; «Ôn» để ôn riêng bộ đó.
  - Trang một bộ (`/review/decks/<id>`): bấm tên để đổi; mục «Ghi chú» (chọn ghi chú để nối, «＋ Ghi chú mới», «Nối trên bản đồ»); dòng thêm thẻ (Enter ở mặt trước sang mặt sau, Enter ở mặt sau là thêm rồi gõ tiếp, Shift+Enter xuống dòng); «Dán nhiều thẻ» (mỗi dòng một thẻ, hai mặt cách nhau bằng Tab, chép thẳng từ Excel, Google Sheets, Quizlet, hoặc « - »; xem trước, báo dòng bỏ qua; có Hoàn tác); danh sách thẻ mới thêm ở trên, mỗi thẻ ghi Mới / Đến hạn / Ôn ngày … / Đã thuộc, sửa ngay trên dòng, đảo mặt, xoá có Hoàn tác; «Ôn bộ này»; «Xoá bộ thẻ» vào Thùng rác, có Hoàn tác.
  - Bộ thẻ lên Bản đồ (hình lục giác tím; nút «Bộ thẻ» khi Không gian có bộ thẻ; dòng đếm thêm «· N bộ thẻ»; «Mở» sang trang bộ) và trang ghi chú (chip bộ thẻ, «＋» có nhóm «Bộ thẻ»). Học tập tắt thì bộ thẻ không hiện ở hai chỗ đó. Mở mã của một bộ thẻ ở đâu (khung chi tiết, `?open=`, Trang chủ, Thùng rác) cũng sang trang của bộ, vào đúng Không gian của nó.
  - Thẻ cũ (gắn với ghi chú) chuyển vào một bộ cùng tên ghi chú, cùng Không gian, nối với ghi chú đó, giữ nguyên lịch ôn. Nhập .md: các dòng «Hỏi :: Đáp» của ghi chú vừa nhập thành một bộ nối với ghi chú đó. Thêm nhanh không thêm bộ thẻ (plan/04 Y-61).
- **Vì sao:** khu Học tập cũ còn theo logic thẻ sinh từ dòng «Hỏi :: Đáp» trong ghi chú, mà QD-53 đã bỏ cú pháp đó, nên không tạo được thẻ. Thẻ gắn chặt với ghi chú thì không có chỗ cho bộ từ vựng hay bộ câu hỏi ôn thi không thuộc ghi chú nào. Cách của Quizlet, Anki (bộ thẻ, thêm nhanh từng dòng, dán nhiều dòng, ôn theo lặp lại ngắt quãng) quen với sinh viên; nối bằng liên kết giữ đúng mô hình «ghi chú là trung tâm». Giới hạn thẻ mới mỗi ngày (như Anki) để dán 200 thẻ không thành 200 thẻ phải ôn trong một hôm.
- **Ảnh hưởng:** migration `20261123040000_loai_muc_bo_the` (thêm `DECK` vào `ObjectType`) và `20261123050000_bo_the` (`flashcards.object_id` → `deck_id`; thêm `note_id`, xoá ghi chú thì để trống; thêm `deleted_at`; bỏ ràng buộc trùng mặt trước; chuyển thẻ cũ vào bộ). Phải `npx prisma migrate deploy` rồi `npx prisma generate`. API mới: `GET /study/decks`, `GET /study/decks/:id`, `POST /study/decks/:id/cards` (1–500 thẻ), `PATCH|DELETE /study/cards/:id`, `POST /study/cards/:id/restore`; `GET /study/due` nhận `deckId`, trả thêm `newToday`, `newLimit`; bỏ `POST /study/notes/:id/sync-cards` và `GET /study/notes/:id/cards`. Thông báo «thẻ cần ôn», báo cáo, danh sách ghi chú (số thẻ theo ghi chú nguồn), nhập .md, tạo bản sao (bộ thẻ sao cả thẻ, lịch ôn mới) sửa theo; seed có hai bộ thẻ. Giao diện: `lib/study-api.ts`, `hooks/useStudy.ts` viết lại; mới `DeckList`, `DeckScreen`, trang `/review/decks/[id]`; trang Học tập có hai tab; `ReviewSession`; `TaskNotes` nhận `DECK`; `NoteLinks`, `GraphView`, `MapItemPanel`, `GraphScreen`; khung chi tiết, trang ghi chú, Trang chủ, Thùng rác, trang chia sẻ, Quản trị biết loại `DECK` (màu `--tag-deck-*`). Bỏ `AiCardsSuggest` và `lib/cards-text.ts` (gợi ý thẻ bằng AI làm lại ở Y-54). Test: e2e study viết lại (E-ST-30 → E-ST-32), sửa by-space, auto-sync, space-modules, extras-b, account-export, notifications, reports; Playwright P2, P3, câu chuyện Lan sửa, P50 mới.
- **Làm tiếp:** «Tạo thẻ» ngay trong trang ghi chú và gợi ý thẻ bằng AI (Y-54); tab «Kiểm tra» (Y-55); số QD đặt khi làm (24/11: QD-67 trở đi dùng cho khu Công việc lượt 2). Làm sau, đã ghi ở plan/04: ngày thi (Y-56), FSRS (Y-57), thống kê chi tiết (Y-58), chế độ «Học» cho thẻ mới (Y-59), ô «Nhóm» (Y-60), thêm nhanh bộ thẻ, thẻ (Y-61), giới hạn thẻ mới riêng từng bộ (Y-62), chuyển, sao bộ thẻ sang Không gian khác (Y-63).

## QD-67 — Dời việc quá hạn một chạm; «Bỏ qua lần này» cho việc lặp (24/11) ✅

- **Chọn gì:** (plan/13 K22, «ok» 00:10; plan/15 Làm #6, Y-09) ở Danh sách, đầu nhóm «Quá hạn» có nút «Dời N việc sang hôm nay» («Dời hết…» khi cả nhóm dời được); mỗi việc quá hạn có nút 📅 mở menu «Sang hôm nay» (khi hạn là ngày trước hôm nay), «Sang mai». Khối Hôm nay ở Trang chủ có cùng nút cho việc quá hạn. Giữ giờ của hạn (17:00 vẫn 17:00, hạn chỉ có ngày vẫn 23:59); sang hôm nay mà giờ đó đã qua thì đặt 23:59. Một hay nhiều việc đều là một thao tác: một thông báo kèm «Hoàn tác», một lần ↶. Việc lặp không dời: menu chỉ có «Bỏ qua lần này» (lần này thành Đã huỷ, sinh lần sau theo lịch cũ); nút dời cả nhóm không gồm việc lặp.
- **Vì sao:** việc trễ dồn lại là chuyện hằng ngày; trước đây phải mở từng việc để sửa hạn. Dời một việc lặp là sửa hạn, lịch lặp lệch theo (họp thứ 2 thành thứ 4 từ đó); xong muộn hay bỏ qua thì lần sau vẫn đúng lịch.
- **Ảnh hưởng:** máy chủ: `POST /objects/:id/skip` (chỉ việc lặp chưa xong, chưa huỷ; trả mã và hạn lần sau); gợi ý Hôm nay (`/planning/overview`) có thêm `recurring`. Giao diện: `RescheduleMenu`, `useRescheduleWithUndo`, `useSkipWithUndo`, `moveDue`, `beforeToday`. Không đổi CSDL. Test: e2e recurrence (bỏ qua lần này); Playwright P54.

## QD-68 — Gõ lặp lại ngay ở ô thêm việc (24/11) ✅

- **Chọn gì:** (plan/13 K22) câu gõ ở ô thêm việc (Danh sách, Thêm nhanh, ô thêm của cột Bảng) hiểu thêm lặp lại: «hằng ngày», «hằng tuần», «hằng tháng» (cả «hàng», «mỗi»); «mỗi 2 tuần», «3 ngày một lần», «cách tuần»; «mỗi thứ 2» (lặp hằng tuần, hạn là thứ Hai gần nhất), «thứ 6 hằng tuần». Không ghi ngày giờ thì hạn là hôm nay 23:59; có giờ mà không có ngày thì như cũ (giờ đã qua thì mai). Dòng xem trước có chip «↻ Hằng tuần» bấm × để bỏ; bỏ hạn thì cũng thôi lặp (việc lặp phải có hạn). Luật lặp vẫn chỉ là ngày, tuần, tháng kèm khoảng cách: «thứ 2, 4, 6» (nhiều thứ trong tuần) chưa có.
- **Vì sao:** thời khoá biểu, việc định kỳ (ôn từ vựng, họp nhóm, nộp báo cáo tuần) phải mở khung chi tiết mới đặt được lặp lại.
- **Ảnh hưởng:** máy chủ: `parseQuickAdd` trả thêm `recurrence` và `recognized.repeat`; `POST /planning/quick-add` tạo kèm luật lặp. Giao diện: `TaskAdd` (chip ↻, gửi luật khi tạo; nhận `milestoneId` chọn sẵn cho tab Mốc). Không đổi CSDL. Test: unit U-QA-30 → U-QA-34; Playwright P55.

## QD-69 — Tab Mốc rõ hơn: dòng thời gian, mở mốc xem việc, tên mốc ở Danh sách (24/11) ✅ (dải thời gian bỏ ở QD-82)

- **Chọn gì:** (plan/15 4.1, bản đầu của Y-53) tab Mốc có dải ngang từ hôm nay (hoặc mốc quá hạn sớm nhất) tới hạn xa nhất, mỗi mốc có hạn là một chấm kèm «x/y» việc xong; quá hạn tô đỏ, mốc đã xong tô xanh; bấm chấm thì mốc mở ra ở danh sách bên dưới. Mỗi mốc có nút ▸ để xem việc của mốc (tick xong, mở lại ngay tại đó, kèm Hoàn tác) và «＋ Thêm việc vào mốc» (ô thêm việc chọn sẵn mốc). Danh sách ghi tên mốc cạnh việc khi Không gian bật Mốc.
- **Vì sao:** trước đây tab Mốc chỉ có tên, hạn và thanh tiến độ; muốn xem mốc gồm việc gì phải mở từng việc. Mỗi mốc lại gọi riêng một lần để đếm tiến độ.
- **Ảnh hưởng:** máy chủ: `GET /objects` trả thêm `milestone: {id, title} | null` cho mỗi việc (mốc còn hoạt động có quan hệ PARENT_OF tới việc), không đổi CSDL. Giao diện: `MilestoneList` viết lại (tiến độ tính từ danh sách việc, không gọi theo từng mốc), `Milestones.module.css`; `TaskList` (chip mốc); `MilestoneField` làm mới danh sách việc sau khi gắn, gỡ mốc. Test: e2e E-SC-05; Playwright P56.

## QD-70 — ✨ Gợi ý các bước cho việc (24/11) ✅

- **Chọn gì:** (plan/15 4.1, Y-33) khối «Các bước» trong khung chi tiết của việc có nút «✨ Gợi ý các bước» khi máy chủ đã bật AI. AI đọc tên việc, phần chữ của mô tả và các bước đã có, trả 3–6 bước mới (bắt đầu bằng động từ, ngắn). Bước gợi ý hiện thành danh sách có ô chọn, chọn sẵn hết; bỏ chọn bước không cần rồi bấm «Thêm N bước» mới thêm vào cuối Các bước. «Gợi ý khác» hỏi lại; «Bỏ qua» thì thôi. Đang sửa dở thì lưu trước khi hỏi để AI đọc bản mới nhất.
- **Vì sao:** việc lớn khó bắt đầu; chia nhỏ thành bước là cách dùng AI có ích nhất trong khu Công việc. Giữ nguyên tắc B1: AI chỉ soạn nháp, người dùng duyệt rồi mới lưu; dùng chung bật tắt, giới hạn lượt mỗi ngày và lời báo lần đầu.
- **Ảnh hưởng:** máy chủ: `POST /ai/steps {objectId}` → `{steps: string[]}` (chỉ việc của chính mình, không lưu gì); `parseStepsJson` trong `ai-validate.ts` (bỏ «1.», «- [ ]», bỏ trùng kể cả trùng bước đã có, tối đa 8, mỗi bước tối đa 120 ký tự). Giao diện: `components/ai/AiSteps.tsx`, `aiSteps` trong `extras-api.ts`, khung chi tiết. Test: unit U-AI-05, U-AI-06; e2e E-AI-05; Playwright P57 (giả câu trả lời, không gọi AI thật).

## QD-71 — Thời gian tập trung của từng việc (24/11) ✅

- **Chọn gì:** (plan/15 4.1, Y-05 phần việc) khung chi tiết của việc ghi «Đã tập trung 1 giờ 15 phút (2 phiên)» ngay dưới ô Ước lượng, cộng từ các phiên Tập trung đã chọn việc đó (đã lưu sẵn từ trước). Chưa có phiên thì không ghi gì. Xong một phiên Tập trung thì dòng này tự cập nhật.
- **Vì sao:** đặt cạnh ước lượng để thấy mình ước đúng hay sai; trước đây phút tập trung chỉ có ở báo cáo, không biết dồn vào việc nào.
- **Ảnh hưởng:** máy chủ: `GET /study/objects/:id/focus` → `{minutes, sessions, lastAt}` (chỉ mục của chính mình). Giao diện: `useFocusOf` trong `useStudy.ts`, khung chi tiết. Không đổi CSDL. Test: e2e E-BS-04; Playwright P58.

## QD-72 — Hoàn tác khi sửa (24/11) ✅

- **Chọn gì:** (Y-46, trước để Hướng phát triển; bạn chốt làm luôn 24/11 00:10) mỗi lần khung chi tiết tự lưu thì ghi vào ↶ ↷ đúng các trường vừa đổi, nhãn theo trường: «Đổi tên «…»», «Đổi hạn «…»», «Đổi ưu tiên «…»», «Sửa mô tả «…»»; đổi nhiều thứ một lúc thì «Sửa «…»». Hoàn tác trả lại giá trị cũ của đúng các trường đó (không đè trường khác); việc lặp vừa xong sinh lần sau thì Hoàn tác đưa lần đó vào Thùng rác như tick xong. Không hiện thông báo vì khung tự lưu sau mỗi lần ngừng gõ; Ctrl+Z (khi không gõ chữ) hoặc nút ↶ để hoàn tác.
- **Vì sao:** trước chỉ hoàn tác được thêm, xoá, tick, kéo thẻ, chuyển; sửa nhầm hạn hay xoá nhầm mô tả thì mất.
- **Ảnh hưởng:** chỉ giao diện: `useRecordEdit` (khung chi tiết), `useUpdateWithUndo` (sửa một mục kèm hoàn tác, dùng cho Bảng tính và Dòng thời gian) trong `hooks/useObjects.ts`; so giờ tới phút, ưu tiên chưa đặt coi như Trung bình để không ghi nhầm. Test: Playwright P59.

## QD-73 — Chọn nhiều việc (24/11) ✅

- **Chọn gì:** (danh sách 10 mục khu Công việc, bạn chốt 24/11 00:04) Danh sách việc có nút «Chọn nhiều» ở thanh lọc. Bật lên thì ô tick tròn thành ô chọn vuông; bấm vào việc để chọn, giữ Shift để chọn liền một đoạn, đầu mỗi nhóm có «Chọn cả nhóm». Chọn từ một việc trở lên thì hiện thanh thao tác ở dưới: Xong, Dời hạn (hôm nay, mai, chọn ngày), Ưu tiên, Mốc (khi bật Mốc), Chuyển sang Không gian khác, Xoá. Mỗi thao tác làm cho cả nhóm một lượt, một thông báo kèm Hoàn tác và một lần ↶; việc nào máy chủ không nhận thì báo một dòng, việc khác vẫn làm. Esc để bỏ chọn; «Thôi chọn» hoặc đổi cách xem thì về như cũ.
- **Vì sao:** dọn việc cuối tuần (dời cả loạt, gắn mốc, xoá việc thừa) trước đây phải mở từng việc.
- **Ảnh hưởng:** máy chủ: `PUT /objects/:id/milestone {milestoneId|null}` đặt hoặc gỡ mốc của một việc trong một giao dịch (cùng luật với gắn bằng liên kết: mốc của mình, còn hoạt động, cùng Không gian). Giao diện: `BulkBar`, `hooks/useBulkTasks.ts`, `useSetMilestoneWithUndo`, `useRescheduleWithUndo` nhận thêm một ngày chọn, `lib/day.ts` (phép tính theo ngày), `TaskList` (chế độ chọn), nút `.filter-btn`. Ưu tiên chỉ còn bốn mức như ô thêm việc (máy chủ đặt sẵn Trung bình). Test: e2e E-SC-06; Playwright P60.

## QD-74 — Ngày bắt đầu của việc và tab Bảng tính (24/11) ✅

- **Chọn gì:** (Y-02, trước để Hướng phát triển; bạn chốt làm luôn 24/11 00:10)
  - **Ngày bắt đầu:** việc có thêm «Ngày bắt đầu» (không bắt buộc, chỉ ngày, lưu lúc 00:00) ở khung chi tiết, ngay trên «Hạn chót»; không được sau hạn (máy chủ chặn, khung chi tiết báo và chờ sửa lại). Việc lặp có ngày bắt đầu thì lần sau giữ đúng khoảng cách tới hạn. Lịch vẫn xếp việc theo hạn như cũ.
  - **Bảng tính:** tab mới cạnh Danh sách, Bảng (chỉ trong một Không gian). Mỗi việc một dòng; sửa ngay trong ô: tên, trạng thái, ưu tiên, ngày bắt đầu, hạn (gõ dd/mm/yyyy hoặc chọn từ lịch, giữ giờ của hạn), ước lượng («45p», «2h»), mốc (khi bật Mốc). Bấm tiêu đề cột để xếp (bấm lần nữa thì ngược), lọc theo trạng thái (mặc định Đang chờ), ưu tiên, mốc, ô tìm không phân biệt dấu; chân bảng ghi số việc và tổng ước lượng việc chưa xong. Ô chọn đầu dòng (Shift chọn một đoạn) mở thanh thao tác chung với Danh sách. Mỗi lần sửa ô có Hoàn tác (Ctrl+Z, ↶).
- **Vì sao:** sửa hàng loạt hạn, ước lượng, ưu tiên nhanh như bảng tính; ngày bắt đầu là nền cho Dòng thời gian (QD-75).
- **Ảnh hưởng:** máy chủ: kiểm ngày bắt đầu ≤ hạn khi tạo và sửa việc; `recurrence.service` dời ngày bắt đầu theo hạn. Không đổi CSDL (cột `start_at` có sẵn). Giao diện: `TaskSheet`, `TaskSheet.module.css`, tab `view=sheet`, khung chi tiết. Test: e2e E-SC-07, lặp lại «việc có ngày bắt đầu»; Playwright P61.

## QD-75 — Dòng thời gian (Gantt) của việc (24/11) ✅

- **Chọn gì:** (Y-53 phần Gantt, trước để Hướng phát triển; bạn chốt làm luôn 24/11 00:10) tab «Dòng thời gian» trong Công việc (chỉ trong một Không gian). Mỗi việc có hạn là một dòng: có ngày bắt đầu (QD-74) thì là thanh từ ngày bắt đầu tới hạn, chưa có thì là chấm ở hạn; quá hạn tô đỏ, việc xong tô xanh nhạt (ẩn sẵn, có ô «Hiện việc đã xong»). Bật Mốc thì nhóm theo mốc, hạn của mốc là hình thoi; việc không thuộc mốc ở nhóm cuối. Thang Tuần hoặc Tháng, vạch Hôm nay, «Về hôm nay», cuối tuần tô nhạt, cột tên việc đứng yên khi cuộn ngang.
  - **Sửa:** kéo thanh hoặc chấm để dời (giữ giờ của hạn), kéo đầu trái đổi ngày bắt đầu, đầu phải đổi hạn (không cho ngày bắt đầu vượt hạn). Bàn phím: chọn thanh rồi ←/→ để dời, Shift+←/→ để đổi hạn; dừng tay 0,7 giây mới lưu. Mỗi lần dời một thông báo kèm Hoàn tác. Bấm (không kéo) để mở khung chi tiết. Việc chưa có hạn không hiện, có dòng nhắc số việc đó.
- **Vì sao:** thấy việc nào chồng lên việc nào, mốc nào sắp tới mà còn nhiều việc; dời lịch bằng kéo thả.
- **Ảnh hưởng:** chỉ giao diện: `TaskTimeline`, `TaskTimeline.module.css`, tab `view=timeline`. Tự vẽ bằng CSS, không thêm thư viện (lịch dạng timeline của FullCalendar là bản trả phí). Test: Playwright P62.

## QD-76 — Bỏ «mô tả»; ghi chú thay cho mô tả (24/11) ✅

- **Chọn gì:** (bạn chốt 24/11) không còn khái niệm «mô tả» ở bất kỳ đâu: Không gian, Việc, Sự kiện, Bộ thẻ, Mốc đều không có. Chữ muốn ghi cho một việc thì viết thành ghi chú rồi nối (QD-78).
  - **Cơ sở dữ liệu:** cột `description` của `objects` đổi tên thành `body` và chỉ Ghi chú dùng (CHECK `objects_body_only_note`); cột `description` của `spaces` bị xoá. Các bước của việc lưu ở cột `steps` riêng (JSON `[{text, done}]`, tối đa 100 bước, mỗi bước ≤ 300 ký tự; CHECK `objects_steps_only_task`), không còn nằm lẫn trong chữ mô tả bằng dòng «- [ ]».
  - **Dữ liệu cũ:** migration `20261124010000_bo_mo_ta` chuyển các dòng `- [ ]`, `- [x]`, `1. [ ]` của việc thường sang `steps` (bỏ qua khối code), rồi xoá chữ mô tả của mọi mục không phải ghi chú. Chữ mô tả cũ **mất hẳn**, nên chạy `pg_dump` trước khi áp dụng.
  - **Máy chủ:** `create/update-object.dto` nhận `body` (chỉ ghi chú) và `steps` (chỉ việc thường); trường `description` bị từ chối 400. Mốc không có bước. Sao chép việc: các bước về chưa tick; sao chép ghi chú: bỏ tick như trước. Việc lặp: lần sau có các bước chưa tick. Xuất dữ liệu `formatVersion` 6. Chia sẻ chỉ xem hiện `body` của ghi chú, các bước của việc.
  - **Giao diện:** khung chi tiết bỏ ô Mô tả, giữ «Các bước» (tick / sửa); mở một ghi chú từ `?open=` thì sang trang ghi chú; hộp tạo Không gian, Cài đặt chung, hộp thêm Mốc bỏ ô mô tả; `StepsChip`, Bảng kanban, Danh sách, Bảng tính đọc từ `steps`. Hoàn tác sửa so từng bước.
  - **AI gợi ý các bước (QD-70):** chỉ sửa tối thiểu cho khỏi hỏng: gửi tên việc và các bước đang có, không còn mô tả. Làm lại AI: xem QD-77.
- **Vì sao:** mô tả của việc trùng vai ghi chú, lại trộn các bước vào chữ nên khó lọc, khó đếm, dễ hỏng khi sửa tay; tách ra thì mỗi thứ một chỗ.
- **Ảnh hưởng:** `schema.prisma`, migration, `object/steps.ts`, `objects.service`, `recurrence.service`, `ai.service`, `share`, `import`, `library`, `knowledge`, `study`, `space` (mẫu: `summary`, mục mẫu có `body`), `account` (xuất), `seed`; giao diện: khung chi tiết, `lib/steps.ts`, danh sách, kanban, trang ghi chú, trang chia sẻ. Test: `steps.spec` (U-BD-01..04), `body-steps.e2e` (E-BD-01..06), sửa các e2e cũ và Playwright P36, P37, P57; kiểm migration trên PostgreSQL thật (18 phép thử đạt).

## QD-77 — Làm lại AI, để riêng sau (24/11) ⏳

- **Chọn gì:** (bạn chốt 24/11: «ai phải suy nghĩ lại cho cẩn thận») chưa làm. Cần xem lại từng chức năng nên dùng AI, thuật toán hay kết hợp (vd gợi ý bước, gợi ý thẻ, gợi ý liên kết) trước khi viết mã.
- **Luật chung đã nghiêng về:** AI chỉ soạn nháp, người bấm mới thêm; chỉ đọc mục đang mở; mỗi nút một thời hạn chờ riêng; lỗi thì hoàn lại lượt đã trừ; mỗi người một yêu cầu cùng lúc, tối đa 10 mỗi phút; chữ của người dùng gửi đi như dữ liệu có ranh giới rõ; không lưu gì thêm; có nút Huỷ; lỗi hiện ngay trong khung AI kèm «Thử lại».
- **Hiện trạng:** sau QD-76, «✨ Gợi ý các bước» chỉ gửi tên việc và các bước đang có.

## QD-78 — Thiết kế lại mục «Ghi chú» của việc, sự kiện, bộ thẻ (24/11) ✅

- **Chọn gì:** (bạn chốt 24/11) khối «Ghi chú» chỉ còn hai lối thêm, đều sang đúng chỗ làm việc đó:
  - **«＋ Ghi chú mới»:** mở trang viết trống `/notes/new?for=<mã>`, nối sẵn với mục. Ghi chú chỉ được tạo khi gõ chữ đầu tiên và nối ngay trong lần lưu đó, nên không bao giờ có ghi chú trống bị bỏ lại; có dòng «← Về việc / sự kiện / bộ thẻ».
  - **«Nối trên bản đồ»:** mở khu Bản đồ ở chế độ nối: thanh «Đang nối «…»», bấm một mục thì nối, bấm lại thì bỏ nối (thông báo có Hoàn tác), «Xong» hoặc Esc để thoát, «← Về …» để quay lại. Việc, sự kiện, bộ thẻ chỉ nối với ghi chú.
  - **Bỏ danh sách chọn ghi chú** trong khung chi tiết (trước đây dài, khó tìm khi nhiều ghi chú). Sự kiện và Bộ thẻ dùng chung khối. Mốc không có nút nối trên bản đồ (Mốc không nằm trên bản đồ).
  - **Sửa lỗi:** «Nối trên bản đồ» trước đây không làm gì với mục không có trên bản đồ (việc đã huỷ, khối giờ, lần cũ của sự kiện lặp). `GET /knowledge/graph?includeId=<mã>` luôn kèm mục đó (trừ Mốc, mục của người khác, loại không được xin).
- **Vì sao:** tạo ghi chú ngay trong khung việc buộc người dùng viết ở chỗ quá chật; nối nhiều ghi chú hợp với Bản đồ hơn.
- **Ảnh hưởng:** `TaskNotes`, `ObjectDetailDrawer`, `DeckScreen`, trang ghi chú (`?for=`), `GraphScreen` (chế độ nối), `knowledge.service/controller` (`includeId`). Test: e2e `knowledge` (includeId), Playwright P63; sửa P42, P43, P47, bộ thẻ, câu chuyện Lan.

## QD-79 — Giải thích «Mốc» rõ hơn (24/11) ✅

- **Chọn gì:** (bạn hỏi «mốc là gì, có nên bỏ không»; phân tích xong giữ nguyên) Mốc là cột mốc có ngày đích của cả dự án (vd «Nộp chương 3», «Bảo vệ»), không phải việc để làm: gom việc và cho xem tiến độ x/y. Chỉ viết lại chữ giải thích ở Cài đặt → Tính năng, dòng giới thiệu tab Mốc, và tab trống có ví dụ. Không đổi cách hoạt động.
- **Vì sao:** chữ cũ «các mốc lớn kèm tiến độ» không cho biết khác gì một việc lớn.
- **Ảnh hưởng:** `lib/features.ts`, `MilestoneList`.

## QD-80 — Các bước ngay ở Danh sách việc, dạng khung nổi (24/11) ❌ thay bằng QD-81

- **Chọn gì:** (bạn đề xuất 24/11) ở Danh sách, nhãn «x/y bước» của một việc thành nút. Bấm thì mở khung nổi (dropdown) ngay dưới nhãn, danh sách không xê dịch. Trong khung là đúng khối «Các bước» của khung chi tiết:
  - mở ra là chế độ tick: bấm đâu trên dòng cũng tick, để xem nhanh, tick nhanh;
  - nút gạt ☑ | ✎ ở đầu khung để chuyển qua lại xem ⇄ sửa cả khối (sửa chữ, đổi thứ tự, xoá, thêm bước);
  - bấm ra ngoài hoặc Esc thì đóng (đang sửa thì Esc về chế độ tick trước, chữ đang gõ được lưu); mở lại luôn về chế độ tick;
  - xong mọi bước thì có «Đánh dấu xong việc»;
  - mỗi lần đổi lưu ngay, hiện ngay không chờ máy chủ, có Hoàn tác (↶, Ctrl+Z). Đang «Chọn nhiều» thì nhãn chỉ để xem.
- **Vì sao:** tick bước không cần mở khung chi tiết. Bản đầu mở các bước ngay dưới dòng (commit `44de828`) bị thay: đẩy các dòng khác xuống, mở vài việc là rối, bấm ra ngoài không đóng.
- **Ảnh hưởng:** chỉ giao diện: `TaskStepsMenu` (mới), `StepsChip` (dạng nút), `TaskList`. Bảng (kanban) vẫn chỉ hiện nhãn. Test: Playwright P64; chạy thử jsdom 12 bước.

## QD-81 — Danh sách: bấm vào dòng là tick, ✎ để sửa, các bước thả xuống (24/11) ✅

- **Chọn gì:** (bạn chốt «cách A» 24/11 13:19, sau khi bấm thử hai cách) Danh sách việc dùng hai trạng thái như khối «Các bước»:
  - **bấm vào đâu trên dòng việc là tick xong / mở lại** (như nút tròn), kèm thông báo «Đã xong «…» · Hoàn tác» vì bấm cả dòng dễ nhầm hơn nút tròn;
  - **nút ✎ cuối dòng mở khung chỉnh sửa** (trước đây bấm vào dòng là mở khung); mở được việc khác khi khung đang mở;
  - **nhãn «x/y ▾» thả các bước xuống ngay dưới dòng**, rộng bằng cả khối, đẩy các dòng dưới xuống (không phải khung nổi nhỏ của QD-80). Trong đó là đúng khối «Các bước» của khung chỉnh sửa: mặc định tick, ☑ | ✎ để sửa cả khối, xong mọi bước có «Đánh dấu xong việc». Mỗi lần đổi lưu ngay, có Hoàn tác (↶);
  - đang «Chọn nhiều» thì bấm dòng là chọn như cũ, không có ✎, nhãn chỉ để xem.
- **Vì sao:** xem nhanh, tick nhanh ngay trên danh sách; sửa là việc ít hơn nên dùng nút riêng.
- **Ảnh hưởng:** chỉ giao diện: `TaskList` (mỗi việc là một khối: dòng việc + phần các bước), `TaskRowSteps`, `StepsChip`, `useSetStatusWithUndo` (thêm `toast`), menu «Chuyển sang» của khung chỉnh sửa có tên đọc `Chuyển sang «…»`. Bỏ `TaskStepsMenu` (QD-80). Tab Mốc, Bảng, Tổng quan vẫn bấm là mở khung. Test: Playwright P64 viết lại; P15, P27, câu chuyện 1, 2, 4 mở khung bằng ✎; chạy thử jsdom.

## QD-82 — Mốc dễ thấy, gọn; một dòng thời gian duy nhất (24/11) ✅

- **Chọn gì:** (bạn chọn phương án 1 của phân tích 24/11 13:19: «làm theo ý bạn»)
  - **Một dòng thời gian:** bỏ dải chấm ở đầu tab Mốc (trùng tab «Dòng thời gian», nơi mốc đã là hình thoi và việc nhóm theo mốc). Tab «Dòng thời gian» giữ ở Công việc: nó là một cách xem của chính danh sách việc và sửa trực tiếp các việc; khu Thời gian xếp theo giờ trong ngày nên không hợp.
  - **Tab Mốc gọn:** mỗi mốc ghi «Ngày đích dd/mm · còn N ngày / quá hạn N ngày» và x/y việc; bấm ▸ xem, tick việc trong mốc, «＋ Thêm việc vào mốc»; có lối «Xem các mốc trên Dòng thời gian →».
  - **Bật Mốc là thấy chỗ dùng:** ô chọn mốc hiện cả khi chưa có mốc nào, có lựa chọn «＋ Thêm mốc…» (mở hộp «Mốc mới», thêm xong thì gắn luôn) ở dòng thêm việc, ô «Thuộc mốc» trong khung chỉnh sửa, thanh «Chọn nhiều», cột Mốc của Bảng tính. Hộp thêm việc (Thêm nhanh) không có lựa chọn này để không mở hộp chồng hộp.
  - **Bảng ghi tên mốc** trên thẻ, như Danh sách.
  - **Khung chỉnh sửa của mốc** chỉ còn tên, «Ngày đích» (chỉ ngày), Trạng thái, Ghi chú, Việc trong mốc; bỏ ưu tiên, ngày bắt đầu, ước lượng, lặp lại (những thứ của việc, làm mốc trông như một việc).
- **Vì sao:** bạn thấy Mốc «như không dùng được»: tắt mặc định, bật rồi vẫn không thấy gì cho tới khi có mốc, nút thêm mốc chỉ ở tab Mốc, Bảng không hiện, khung của mốc giống hệt việc; lại có hai «dòng thời gian».
- **Ảnh hưởng:** chỉ giao diện: `MilestoneList` (bỏ `Timeline`), `Milestones.module.css`, `useNewMilestone` (mới), `CaptureProvider` (`onCreated`, `useCaptureOptional`), `TaskAdd`, `MilestoneField`, `BulkBar`, `TaskSheet`, `KanbanBoard`, `ObjectDetailDrawer`. Test: Playwright P56 sửa, P65 mới; chạy thử jsdom luồng «＋ Thêm mốc…».

## QD-83 — Khu Ghi chú: tìm và lọc, video, tạo thẻ, mẫu… (24/11) ✅

- **Chọn gì:** (bạn: «làm hết một thể, sau test thêm sửa xoá»; làm theo plan/15 mục 4.2, mỗi mục một commit)
  - **G-1 Tìm và lọc:** tìm không dấu, không phân biệt hoa thường; lọc «Nối với» (việc, sự kiện, bộ thẻ, chưa nối); thẻ ghi mục đã nối (việc xong mờ đi); dạng danh sách gọn; «Xem tất cả» từ khung việc, sự kiện, bộ thẻ sang `/notes?task=<mã>` lọc theo mục đó. API `/library` thêm `link`, `linkedTo`, `links`, `linkCount`.
  - **#3 + Y-25 Video:** ghi chú có nguồn YouTube hiện trình phát ngay trên trang viết; «Chèn mốc thời gian» chèn liên kết ⏱ m:ss, bấm liên kết đó thì video nhảy tới; lặp đoạn A–B; dán link YouTube vào ghi chú chưa đặt tên thì lấy tên video (oEmbed).
  - **#1 Tạo thẻ:** nút «Tạo thẻ» ở trang ghi chú: chọn hoặc tạo bộ thẻ, bôi đen đoạn làm Mặt sau, gõ Mặt trước; thẻ gắn ghi chú nguồn. Chưa dùng AI.
  - **#5 Có nhắc tới:** gợi ý nối với việc, sự kiện, ghi chú, bộ thẻ có tên xuất hiện trong nội dung (tên từ 4 ký tự).
  - **G-2:** đọc ghi chú (chỉ xem) thả xuống ngay trong khung việc, sự kiện, bộ thẻ.
  - **G-3, Y-04:** «Ghi chú từ mẫu» (Biên bản họp, Ghi chú bài giảng, Đề cương, Ghi chú hôm nay) và nút «Hôm nay» (mở ghi chú của ngày, chưa có thì tạo).
  - **G-4, G-5:** «Mục lục» cho ghi chú từ 3 tiêu đề; tô màu khối mã bằng bộ tách từ tự viết, không thêm thư viện.
  - **G-6:** ⋯ → «Tải về (.md)» và «In bản gọn».
- **Vì sao:** từ QD-76 ghi chú thay cho mô tả, một việc có thể có vài ghi chú nên cần tìm, lọc và đọc nhanh; nhóm video, thẻ, mẫu làm khu Ghi chú dùng được cho việc học thật.
- **Không làm (giữ nguyên mục «Không nên làm» của plan/15 4.2):** `[[ ]]`, lệnh «/», nhãn #tag và thư mục lồng nhau, cỡ chữ hay màu chữ tuỳ ý, tự biến dòng tick thành việc; các tính năng AI chờ QD-77.
- **Ảnh hưởng:** backend `library.service`, `library-query.dto`; giao diện `LibraryScreen`, trang Ghi chú, trang một ghi chú, `NoteEditor` (`onEditor`, tô màu mã), `NoteLinks`, `TaskNotes`, `NoteVideo`, `NoteCards` (mới), `lib/youtube`, `lib/note-templates`, `lib/toc`, `lib/highlight`, `lib/note-export`. Test: backend E-LB-01c; Playwright P66 → P73.

## QD-84 — Dọn phần còn sót trong CSDL (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B 25/11) Dọn dẹp triệt để bảng, cột, enum và mã nguồn còn sót lại từ các bản thiết kế cũ (vòng Tri–Hành, Thư viện tách riêng, «Đang chờ»):
  - Bỏ bảng `reflections`, 3 enum `ReflectPref`, `ReflectionKind`, `ReflectionSource`, cột `objects.reflect_pref` (kèm CHECK `objects_reflect_pref_type`), hai cột `notification_settings.enable_unblocked` và `enable_reflect`.
  - Bỏ giá trị cũ trong enum: `ObjectType.REFERENCE`, `ObjectKind.LEARNING`, và 5 giá trị `RelationType` (`DEPENDS_ON`, `REFERENCES`, `SPAWNED_FROM`, `LEARNED_FROM`, `LEARN_FOR` — chỉ còn `RELATES_TO`, `PARENT_OF`).
  - Migration `20261125000000_don_csdl` chuyển dữ liệu cũ (`REFERENCE` → `NOTE`, `LEARNING` → NULL, `REFERENCES`/`SPAWNED_FROM`/`LEARNED_FROM` → `RELATES_TO` sau khi khử trùng, xoá `DEPENDS_ON`/`LEARN_FOR` và thông báo `UNBLOCKED`, bỏ khoá cũ `enableKanban`/`enableCalendar`/`enableNotes`), bỏ tạm rồi khôi phục 8 CHECK của `objects` và các chỉ mục. ERD còn đúng **17 bảng**.
  - `EXPORT_FORMAT_VERSION` nâng `6 → 7` (bỏ `reflections`); `SPACE_TOOL_KEYS` bỏ `enableKanban`, `enableCalendar`, `enableNotes`; `CaptureProvider` đổi mã hộp «Liên kết» từ `'REFERENCE'` sang `'LINK'`; cập nhật `seed.ts`, DTO/service/test hai phía và `tools/gen_diagrams.py`.
- **Vì sao:** đồng bộ hoàn toàn lược đồ CSDL với thiết kế hiện tại trước khi vẽ ERD và đóng băng tính năng (plan/15 4.11, plan/16 KT-1).
- **Ảnh hưởng:** `schema.prisma`, migration `20261125000000_don_csdl`, `seed.ts`, `objects.service` & DTOs, `create-relation.dto`, `notifications.service` & DTO, `account.service` (v7), `spaces.service`, frontend API types & components (`CaptureProvider`, `ObjectDetailDrawer`, `GraphView`, `Trash`, `Admin`, `TodayScreen`, `SharedSpace`, `NoteLinks`, `TaskNotes`, `MilestoneField`, `NotificationItem`), `tools/gen_diagrams.py`. Test: unit 164/164, full e2e 226/226, Playwright 11 ca liên quan xanh.

## QD-85 — Lịch hiện đủ các lần lặp (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B, plan/16 TG-1) Sự kiện lặp hiển thị đầy đủ các «lần dự kiến» trong khoảng thời gian đang xem trên Lịch, Trang chủ («Lịch ba ngày») và Tổng quan («Lịch sắp tới»), không lưu thêm bản ghi vào CSDL.
  - `GET /views/calendar` nhận thêm `expand=1|true` (`CalendarQueryDto`): lấy đầu chuỗi (`EVENT`, đang mở, `recurrenceSpawned = false`, có luật lặp, không phải khối giờ `blockFor`, `startAt < to`) và sinh các lần dự kiến chạm khoảng đang xem qua `occurrencesBetween` (tối đa 100 lần/chuỗi, tổng tối đa 300 lần/lượt), gắn `id: '<headId>:<iso>'`, `virtual: true`, `seriesId: <headId>`.
  - `CalendarScreen` bỏ khoảng cứng −180/+365 ngày: cập nhật `range` theo `datesSet` của FullCalendar (`placeholderData: keepPreviousData` để chuyển tuần không nháy trắng). Lần dự kiến mờ nhẹ, có `↻`, không kéo/đổi giờ được; bấm vào lần dự kiến mở khung chi tiết của đầu chuỗi (`seriesId`).
- **Vì sao:** trước đây sự kiện lặp chỉ tạo trước một lần kế tiếp nên xem tuần sau hay tháng sau không thấy lớp học hằng tuần; nếu tự sinh sẵn hết ra CSDL sẽ làm phình dữ liệu và hỏng logic `spawnNext`.
- **Ảnh hưởng:** `recurrence.ts` (`occurrencesBetween`), `calendar-query.dto.ts`, `views.controller.ts`, `views.service.ts`; `objects-api.ts`, `views-api.ts`, `useViews.ts`, `TimeCalendar.tsx`/`.module.css`, `CalendarScreen.tsx`, `TodayScreen.tsx`, `SpaceOverview.tsx`. Test: `U-OC-01 → 04`, `calendar.e2e-spec.ts` (`E-CAL-01 → 03`), Playwright `P76` (và `P48`, `P12c`, `P26`, `P32`).
- **Hướng phát triển:** sửa/xoá riêng một lần trong chuỗi («chỉ lần này» / «từ lần này trở đi» với bảng ngoại lệ).

## QD-86 — Phiên tập trung ghi Không gian và danh sách phiên hôm nay (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B, plan/16 TG-4) Bảng `study_sessions` thêm cột `space_id` (`UUID?`, `ON DELETE SET NULL`, chỉ mục `[user_id, space_id, created_at]`); migration điền lại `space_id` cho các phiên cũ đã gắn mục thuộc Không gian.
  - `POST /study/sessions` nhận thêm `spaceId?` (kiểm tra Không gian thuộc người dùng, chưa xoá; nếu không truyền `spaceId` mà có `objectId` thì suy từ Không gian của mục). `FocusProvider` truyền `startedInSpace` khi lưu phiên.
  - `GET /study/stats?spaceId=` và Báo cáo tuần (`reports.service.ts`) lọc theo `spaceId` kèm điều kiện `OR { spaceId: null, object: inSpace }` cho phiên cũ chưa có `space_id`, nên phiên tập trung không gắn mục vẫn tính đúng vào Không gian.
  - Bổ sung `GET /study/sessions?spaceId=&from=&to=` (mặc định hôm nay giờ Việt Nam, tối đa 100 phiên, mới nhất trước). Tab «Tập trung» thêm thẻ «Hôm nay» (tổng phút · số phiên) và danh sách «Phiên hôm nay» (giờ bắt đầu–kết thúc, tên mục bấm mở khung/trang hoặc «Không gắn mục»).
- **Vì sao:** phiên tập trung không chọn việc cụ thể trước đây bị mất khỏi thống kê Không gian và Báo cáo tuần; người dùng cũng cần xem hôm nay mình đã tập trung những phiên nào.
- **Ảnh hưởng:** `schema.prisma`, migration `20261125010000_phien_tap_trung_khong_gian`, `study.dto.ts`, `study.controller.ts`, `study.service.ts`, `reports.service.ts`, `study.e2e-spec.ts`, `reports.e2e-spec.ts`; `study-api.ts`, `useStudy.ts`, `FocusProvider.tsx`, `FocusTab.tsx`, `Study.module.css`, Playwright `P77`.

## QD-87 — Đồng hồ Tập trung giữ qua tải lại trang (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B, plan/16 TG-2) Lưu trạng thái đồng hồ Tập trung vào `localStorage` theo khoá `orbit.focus.<mã người dùng>` (`{ v: 1, focusMinutes, mode, running, endAt, secondsLeft, objectId, startedInSpace, savedEndAt? }`); không lưu khi chưa đăng nhập và chỉ ghi khi cấu hình/trạng thái đổi, không ghi mỗi giây.
  - Khi tải lại hoặc đổi người dùng: nếu đang chạy và `endAt > bây giờ` thì chạy tiếp đúng thời gian; nếu đã quá `endAt` trong lúc tập trung thì ghi `savedEndAt = endAt` xuống bộ nhớ **trước** khi gọi `POST /study/sessions` (để tải lại nhanh hay React StrictMode chỉ ghi đúng một lần), báo «Đã ghi N phút tập trung», chuyển sang nghỉ với thời gian còn lại `max(0, endAt + 5 phút − bây giờ)` hoặc về trạng thái đầu nếu giờ nghỉ cũng hết; nếu quá `endAt` lúc đang nghỉ thì về trạng thái đầu.
  - Đăng xuất (`logout` trong `auth-context.tsx`) xoá mọi khoá `orbit.focus.*`.
- **Vì sao:** người dùng tải lại trang khi đang tập trung bị mất đồng hồ và mất luôn phiên tập trung vừa xong.
- **Không làm:** đồng bộ đồng hồ giữa nhiều tab đang mở cùng lúc.
- **Ảnh hưởng:** `FocusProvider.tsx`, `auth-context.tsx`, `Pomodoro.tsx`; Playwright `P78`.

## QD-88 — Tab «Kiểm tra» trong khu Học tập (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B, plan/16 HC-2) Thêm tab «Kiểm tra» (`?view=quiz`) trong khu Học tập để người dùng tự kiểm tra thẻ mà không chạm lịch ôn SM-2 và không lưu kết quả lên máy chủ.
  - Bộ sinh đề thuần (`lib/quiz.ts`): `buildQuiz` trộn Fisher–Yates, xoay vòng các kiểu đã chọn (`mcq` trắc nghiệm 4 lựa chọn, `tf` đúng/sai ~50%, `type` gõ đáp án ≤ 200 ký tự) và tự lùi về kiểu khả thi khi không đủ 3 đáp án nhiễu khác nhau sau chuẩn hoá hoặc đáp án quá dài; `gradeTyped` phân biệt `right` / `near` (chỉ khác dấu tiếng Việt qua `fold`) / `wrong`.
  - Giao diện (`QuizTab.tsx`): chọn một bộ (≥ 2 thẻ) hoặc «Mọi bộ thẻ» (gọi `useQueries` tối đa 20 bộ), 10/20/Tất cả câu, kiểu câu (khoá Trắc nghiệm khi `< 4` đáp án khác nhau), hỏi bằng Mặt trước/Mặt sau; chấm gõ gần đúng cho chọn «Tính là đúng» hoặc «Tính là sai»; màn kết quả liệt kê câu sai kèm «Làm lại câu sai», «Làm bài mới», «Ôn bộ này».
  - `DeckScreen` thêm lối «Kiểm tra bộ này» (`/review?view=quiz&deck=<id>`) cho bộ có ≥ 2 thẻ.
- **Vì sao:** chỉ ôn kiểu lật thẻ chưa giúp người học tự kiểm tra phản xạ nhớ chủ động và nhận diện nhầm lẫn; giữ thuần giao diện để không làm nhiễu lịch SM-2.
- **Không làm:** chấm câu hỏi AI, lưu lịch sử điểm lên máy chủ.
- **Ảnh hưởng:** `quiz.ts`, `QuizTab.tsx`, `Study.module.css`, `review/page.tsx`, `DeckScreen.tsx`; Playwright `P80`.

## QD-89 — Luật mật khẩu mạnh và thanh độ mạnh mật khẩu (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B, plan/16 CD-2) Kiểm tra độ an toàn cơ bản của mật khẩu ở cả đăng ký, đổi mật khẩu và đặt lại mật khẩu; thêm thanh độ mạnh trên giao diện:
  - `backend/src/auth/password-policy.ts`: hàm thuần `passwordProblem(password, email?)` chặn mật khẩu dưới 8 ký tự, quá 72 byte UTF-8, thiếu chữ hoặc thiếu số, nằm trong danh sách 35 mật khẩu phổ biến (`COMMON_PASSWORDS`), hoặc chứa phần trước `@` của email khi phần đó dài từ 4 ký tự trở lên. Dùng trong `register`, `changePassword` và `resetPassword`.
  - Giao diện (`lib/password-strength.ts` + `PasswordStrengthBar.tsx`): giữ nguyên `placeholder="Tối thiểu 8 ký tự..."` ở `/register`; hiển thị gợi ý «Ít nhất 8 ký tự, có cả chữ và số» và thanh 3 nấc Yếu · Khá · Mạnh dưới ô mật khẩu ở `/register`, `/reset-password`, và tab Bảo mật (Cài đặt).
- **Vì sao:** trước đây mật khẩu chỉ kiểm độ dài tối thiểu 8 ký tự nên «12345678» hay «password» vẫn đăng ký được.
- **Ảnh hưởng:** `password-policy.ts`, `password-policy.spec.ts`, `auth.service.ts`, `auth-session.e2e-spec.ts`; `password-strength.ts`, `PasswordStrengthBar.tsx`, `register/page.tsx`, `reset-password/page.tsx`, `ProfileSections.tsx`. Test: unit 173/173, e2e `auth-session` + `password-reset` 14/14, Playwright `P1`, `P85`, Câu chuyện 7.

## QD-90 — Gửi thông báo và email tổng kết tuần vào sáng thứ Hai (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt B, plan/16 TN-1) Nối công tắc «Gửi nhắc tổng kết tuần qua email» (`emailWeekly`) với tác vụ 07:00 sáng thứ Hai (giờ Việt Nam):
  - `NotificationsModule` import `ReportsModule`; `NotificationsService.sendWeeklySummaries(now)` chỉ chạy khi `startOfLocalDay(now)` trùng `startOfLocalWeek(now)` (thứ Hai giờ VN).
  - Với mỗi người dùng không bị khoá bật `emailWeekly = true`: lấy số liệu tuần trước qua `ReportsService.getWeekly(userId, 1, now)`, tạo thông báo trong app `WEEKLY_SUMMARY` («Tổng kết tuần», `dedupeKey: 'WEEKLY_SUMMARY:<weekStart>'`, mở `/reports`); chỉ khi tạo mới mới gọi `MailService` (`sendEmail` trỏ tới `${APP_URL}/reports`; chưa cấu hình SMTP thì ghi dev log, có SMTP sẽ gửi email thật).
  - Gọi trong `scheduledDigest` sau `sendDailyDigest`. Giao diện thêm loại `WEEKLY_SUMMARY` trong `notifications-api.ts`, biểu tượng `📊` trong `NotificationItem.tsx` và đích `/reports` trong `NotificationBell.tsx`.
- **Vì sao:** công tắc `emailWeekly` đã có trên Cài đặt nhưng trước đây máy chủ chưa gửi gì.
- **Ảnh hưởng:** `notifications.module.ts`, `notifications.service.ts`, `notifications.e2e-spec.ts`, `notifications-api.ts`, `NotificationItem.tsx`, `NotificationBell.tsx`. Test: `notifications.e2e-spec.ts` 19/19, `tsc` hai phía.

## QD-91 — Tìm chung toàn Không gian trong bộ nhớ (thay QD-34) (25/11) ✅

- **Chọn gì:** (Hoàn chốt Đợt C, plan/16 DC-1) Thêm chức năng tìm chung trong một Không gian (thay cách dùng extension `unaccent` PostgreSQL của QD-34):
  - `GET /search?q=&spaceId=` (`backend/src/search/`): `q` 2–100 ký tự, `spaceId` bắt buộc (404 nếu Không gian không thuộc người dùng); nạp tối đa 3.000 mục đang dùng và 3.000 thẻ của các bộ đang dùng trong Không gian, mới sửa trước.
  - So khớp không dấu bằng hàm thuần `match.ts` (bỏ dấu giống `/library` QD-83, bảng đổi vị trí ký tự về văn bản thuần đã bỏ ký hiệu Markdown `stripMarkdown` để cắt đoạn trích ~60 ký tự mỗi bên nguyên dấu). Chấm điểm: tên bắt đầu > từ trong tên bắt đầu > tên chứa > nội dung chứa; gom nhóm theo thứ tự Việc (gồm Mốc kèm `kind`) · Ghi chú · Sự kiện · Bộ thẻ · Thẻ, tối đa 8 mục mỗi nhóm.
  - Giao diện (`SearchDialog.tsx`, `SearchProvider` đặt trong `app/(dashboard)/layout.tsx` bên trong `ItemOpenerProvider`): mở bằng Ctrl+K / ⌘K (bỏ qua khi con trỏ đang trong `input`, `textarea`, `select`, `[contenteditable]`), nút «Tìm» trên `SpaceTopBar` hoặc kính lúp trên `Header` điện thoại; debounce 250 ms; ↑ ↓ Enter mở đúng khung chi tiết việc/sự kiện, trang ghi chú hoặc trang bộ thẻ.
- **Vì sao:** dữ liệu mỗi người nhỏ, lọc trong bộ nhớ cùng một cơ chế với `/library` (QD-83) giúp không phụ thuộc extension `unaccent` khi triển khai hay chạy CI/CSDL sạch.
- **Ảnh hưởng:** `backend/src/common/text.ts` (`stripMarkdown`), `backend/src/search/*`, `app.module.ts`, `test/search.e2e-spec.ts`; `search-api.ts`, `SearchDialog.tsx`/`.module.css`, `app/(dashboard)/layout.tsx`, `SpaceTopBar.tsx`/`.module.css`, `Header.tsx`. Test: `match.spec.ts` (`U-SR-01 → 04`), `search.e2e-spec.ts` (`E-SR-01 → 03`), Playwright `P90`.
- **Hướng phát triển:** dùng chỉ mục tìm kiếm toàn văn PostgreSQL / `pg_trgm` nếu số mục mỗi người dùng vượt ngưỡng vài nghìn mục.

## QD-92 — Báo cáo, slide được nêu tên «Orbit» (27/11) ✅ (thay phần báo cáo, slide của QD-40)

- **Chọn gì:** (Hoàn chốt 27/11) tên «Orbit» đã cố định nên báo cáo và slide được nêu tên:
  - giới thiệu **một lần** ở Mở đầu (hoặc đầu Chương 3), kiểu «hệ thống, đặt tên là Orbit»; slide được ghi tên ở trang bìa và trang demo;
  - phần còn lại vẫn gọi là «hệ thống» cho thống nhất (một khái niệm, một cách gọi);
  - tên đề tài giữ đúng từng chữ theo phiếu giao đề tài; «Tri Hành» không xuất hiện nữa;
  - ảnh chụp màn hình, sơ đồ, tên miền triển khai có tên Orbit đều được.
- **Vì sao:** quy ước cũ (plan/12 mục 1.1) sinh ra khi tên còn tạm («Tri Hành»), để đổi tên không phải sửa báo cáo. Nay tên đã chốt, hội đồng vẫn thấy tên trên giao diện khi demo, nên nêu tên một lần cho rõ.
- **Ảnh hưởng:** `README.md`; `docs/bao-cao/` 00, 04, 12, 14, 16, 17 (quy ước tên). Mã nguồn không đổi.

## QD-93 — Đợt bảo mật 1: liên kết an toàn, giải nén có giới hạn, chuẩn bị chạy thật, làm chặt đăng nhập (27/11) ✅

- **Chọn gì:** (Hoàn giao 27/11: «sửa các phần liên quan đến bảo mật», làm mức 1 và 2 của bản phân tích) tám mục, mỗi mục một commit:
  - **S-1 Liên kết (`1afc56f`):** trường `url` của mục chỉ nhận `http://`, `https://`, tối đa 2048 ký tự, cho mọi loại mục, cả khi sửa (`common/safe-url.ts`). Frontend `lib/safe-url.ts` (`safeHref`) ở 5 chỗ hiện liên kết (trang chia sẻ, `GraphView`, `TaskNotes`, `LibraryScreen`, `NoteSource`) để chặn cả dữ liệu cũ.
  - **S-2 Tệp (`3eaaf66`):** `common/zip-safe.ts` giải nén từng mục có trần thật (`zlib` `maxOutputLength`), không tin kích thước khai báo; AI đọc `.docx`: `word/document.xml` tối đa 25 MB, tệp tối đa 2000 mục. Tệp đính kèm AI giữ trong bộ nhớ: mỗi người 40 MB (bỏ tệp cũ nhất của chính người đó), cả máy chủ 200 MB (báo bận 503); ảnh nhận theo byte đầu tệp; `POST /ai/attachments` tối đa 12 lần/phút.
  - **S-3, S-4, S-5 (`1f52252`):** `TRUST_PROXY` (đặt `1` khi chạy sau Caddy); script `node dist/cli/create-admin.js <email> [--name] [--promote]` tạo hoặc nâng quyền quản trị viên khi chạy thật; chạy thật mà chưa có SMTP thì không ghi nội dung thư vào log; `JWT_SECRET` dưới 32 ký tự thì backend không khởi động ở production.
  - **S-6, S-7, S-8 (`c66e3ec`):** đăng nhập luôn chạy bcrypt (băm giả khi email không tồn tại); «Quên mật khẩu» gửi thư nền, mỗi tài khoản hai thư cách nhau ≥ 60 giây và tối đa 5 thư / 24 giờ; admin khoá tài khoản thì thu hồi mọi phiên (mở khoá phải đăng nhập lại); đổi mật khẩu tối đa 10 lần/phút; luồng chat AI không trả chi tiết lỗi nội bộ.
- **Vì sao:**
  - S-1: `new URL('javascript:…')` hợp lệ và React 18 không chặn `javascript:` trong `href`; trang chia sẻ công khai cùng tên miền với app, nên người xem đang đăng nhập bấm liên kết là lộ token trong `localStorage`.
  - S-2: tệp `.docx` vài MB có thể nở ra hàng GB khi giải nén, làm sập backend trên VPS 2 GB; tệp đính kèm AI trước đây chỉ giới hạn số tệp, không giới hạn tổng dung lượng.
  - S-3 → S-5: chạy sau proxy thì mọi người chung một IP nên chung giới hạn đăng nhập; seed không chạy ở production nên không có cách tạo admin; log không được chứa liên kết đặt lại mật khẩu; khoá ký JWT ngắn thì dò được.
  - S-6 → S-8: không để đo thời gian hay lỗi SMTP mà biết email nào có tài khoản; không để ai dùng app gửi hàng loạt thư vào hộp thư người khác; token cũ của tài khoản từng bị khoá không được sống lại.
- **Chưa làm (chờ Hoàn):** nhập ghi chú `.md`/`.zip` (Cài đặt → Dữ liệu, `POST /import/markdown`) vẫn còn trong mã: bỏ hẳn hay giữ và giải nén bằng `zip-safe`. Mức 3: xác thực email (QD-31 chưa làm), đăng nhập Google (làm sau xác thực email để tránh chiếm trước tài khoản), xác nhận lại mật khẩu khi admin xoá tài khoản, xác thực hai lớp cho admin; token 7 ngày trong `localStorage` ghi là hạn chế. _(Cập nhật 27/11: mức 3 đã làm ở QD-94 → QD-97; phần nhập `.md`/`.zip` còn chờ.)_
- **Ảnh hưởng:** backend `common/` (`safe-url`, `zip-safe`, `trust-proxy`), `auth/` (`jwt-secret`, `password-hash`, `auth.service`, `auth.controller`, `auth.module`, `jwt.strategy`), `cli/create-admin`, `mail.service`, `ai-attachment.service`, `ai.controller`, `admin.service`, `objects.service` và DTO, `main.ts`; frontend `lib/safe-url.ts` và 5 tệp hiện liên kết; `.env.example`, `.env.prod.example`, `docker-compose.prod.yml`. Test unit: `safe-url`, `zip-safe`, `ai-attachment`, `trust-proxy`, `jwt-secret`, `create-admin`, `mail.service`; e2e: `api` (QD-61), `password-reset`, `admin`. Test tay CV61 → CV64.

## QD-94 — Xác thực email «mềm» (27/11) ✅ (làm QD-31)

- **Chọn gì:** (Hoàn đồng ý mức 3 ngày 27/11) chưa xác thực vẫn dùng mọi chức năng; chỉ khác là **không nhận thư** nhắc việc (bản tin buổi sáng) và tổng kết tuần, thông báo trong app vẫn có.
  - CSDL: `users.email_verified_at`; bảng `email_verifications` (như `password_resets`: chỉ lưu băm SHA-256, dùng một lần, hạn 24 giờ). Migration `20261127000000_xac_thuc_email`: tài khoản có trước coi như đã xác thực. ERD thành **18 bảng**.
  - Đăng ký gửi thư có liên kết `/verify-email?token=…`. `POST /auth/verify-email` không cần đăng nhập (mở được trên máy khác); `POST /auth/resend-verification` cần đăng nhập, mỗi thư cách nhau ≥ 60 giây, tối đa 5 thư / 24 giờ (dùng chung `auth/link-mail.ts` với «Quên mật khẩu»).
  - Đặt lại mật khẩu thành công thì coi như đã xác thực (liên kết cũng tới hộp thư đó). Seed, `create-admin` đặt sẵn đã xác thực.
  - Giao diện: thẻ nhắc ở Trang chủ («Gửi lại thư», «Để sau» ẩn tới hết phiên trình duyệt), dòng trạng thái ở Cài đặt → Tài khoản và Cài đặt → Thông báo, trang `/verify-email` (bỏ token khỏi thanh địa chỉ), «chưa xác thực» trong danh sách người dùng của Quản trị.
- **Vì sao:** QD-31 chốt từ 13/11 nhưng chưa làm. Bỏ lời mời (QD-41) thì lý do còn lại là không để ai đăng ký bằng email người khác rồi dùng app gửi thư đều đặn vào hộp thư đó; và là điều kiện để nối tài khoản Google an toàn (QD-95).
- **Commit:** `b12aa48` (máy chủ), `ff1f0d8` (giao diện). Test: `link-mail.spec`; e2e `email-verify` (E-EV-01 → 04), `notifications` TN-1 và `extras-b` E-ML-01 thêm người chưa xác thực; Playwright P98. Test tay CV65, CV66.

## QD-95 — Đăng nhập bằng Google (27/11) ✅

- **Chọn gì:** nút chính thức «Đăng nhập bằng Google» (Google Identity Services) ở trang Đăng nhập, Đăng ký; máy chủ kiểm ID token bằng thư viện chính thức `google-auth-library` (^10.9.1, Node ≥ 18) rồi cấp phiên JWT như đăng nhập thường. Không dùng Auth.js, Firebase hay Passport-Google (sẽ phải thay cả hệ thống đăng nhập đang có).
  - CSDL: `users.password_hash` cho phép rỗng (tài khoản chỉ có Google), `users.google_id` duy nhất. Migration `20261127010000_dang_nhap_google`.
  - `GET /auth/providers` trả Client ID (thông tin công khai) để giao diện biết có hiện nút không; `POST /auth/google { credential }`.
  - **Luật nối tài khoản:** đã nối `google_id` → đăng nhập; email trùng tài khoản đã có → nối; chưa có → tạo mới (email đã xác thực, Không gian mặc định). Email trùng một tài khoản **chưa xác thực** có mật khẩu → mật khẩu đó có thể do người khác đặt trước để chiếm tài khoản, nên bị huỷ, mọi phiên cũ bị đăng xuất, có thư báo. Từ chối: email Google chưa được Google xác thực, email đã nối với tài khoản Google khác, tài khoản bị khoá.
  - **Tài khoản chỉ có Google:** đổi mật khẩu báo dùng «Quên mật khẩu» (Cài đặt → Bảo mật có nút «Gửi thư đặt mật khẩu»); xoá tài khoản thì gõ lại đúng email và phải vừa đăng nhập trong 10 phút (JWT `iat`).
- **Cách bật:** Google Cloud Console → APIs & Services → OAuth consent screen (External; tên app, email hỗ trợ; chỉ quyền mặc định openid, email, profile) → Credentials → Create credentials → OAuth client ID, loại **Web application**, Authorized JavaScript origins: `http://localhost:3000` và `https://orbit.id.vn` → chép Client ID vào `GOOGLE_CLIENT_ID` của backend (không cần client secret). Để trống thì không có nút Google.
- **Vì sao:** Hoàn muốn có đăng nhập Google (27/11). Làm sau QD-94 để chặn được kiểu chiếm trước tài khoản bằng email chưa xác thực.
- **Hạn chế:** cần mạng tới `accounts.google.com` ở trình duyệt và `googleapis.com` ở máy chủ; khi app còn ở chế độ thử (Testing) Google hiện cảnh báo trên màn hình đồng ý.
- **Commit:** `b36949b` (máy chủ), `831d0a7` (giao diện). Test: `google-verifier.spec`; e2e `google-login` (E-GG-01 → 07, bộ kiểm giả); Playwright P99 (thư viện Google giả). Test tay CV67 → CV70.

## QD-96 — Quản trị viên nhập lại mật khẩu khi xoá tài khoản người dùng (27/11) ✅

- **Chọn gì:** `DELETE /admin/users/:id` nhận thêm `{ password }`. Quản trị viên có mật khẩu phải nhập đúng mật khẩu của chính mình; quản trị viên chỉ có Google phải vừa đăng nhập trong 10 phút (JWT `iat`). Kiểm sau các điều kiện cũ (không tự xoá mình, không xoá admin khác, gõ đúng email). Dùng chung `auth/reauth.ts` với xoá tài khoản của chính mình (QD-95). Sai mật khẩu trả 400 «Mật khẩu không đúng», không phải 401, để giao diện không coi là hết phiên.
- **Vì sao:** xoá tài khoản không lấy lại được. Token admin bị lộ (đọc trộm `localStorage`) thì vẫn chưa đủ để xoá người dùng.
- **Commit:** `0683171`. Test: `recent-login.spec`; e2e `admin` (thêm ca nhập lại mật khẩu); Playwright P89 (sai mật khẩu báo lỗi, đúng thì xoá). Test tay CV71.

## QD-97 — Xác thực hai lớp bằng ứng dụng xác thực (TOTP) (27/11) ✅

- **Chọn gì:** mọi tài khoản bật được ở Cài đặt → Bảo mật. Trang Quản trị nhắc admin bật; đặt `ADMIN_REQUIRE_2FA=1` thì bắt buộc (mặc định tắt, để admin đang chạy không bị khoá ngoài trước khi kịp cài).
  - Chuẩn TOTP RFC 6238 (mã 6 số, bước 30 giây, cho lệch ±1 bước), dùng với Google Authenticator, Microsoft Authenticator… Tự viết theo RFC (`auth/totp.ts`, kiểm bằng bộ số mẫu của RFC), không thêm thư viện ở máy chủ. Mã đã dùng không dùng lại được (`totp_last_step`).
  - CSDL: thêm 4 cột ở `users`, không thêm bảng: `totp_secret_enc` (khoá TOTP mã hoá AES-256-GCM bằng khoá con HKDF từ `JWT_SECRET`), `totp_enabled_at`, `totp_last_step`, `totp_recovery_hashes` (băm SHA-256 của 10 mã khôi phục). Migration `20261127020000_xac_thuc_hai_lop`.
  - Bật: `POST /auth/2fa/setup` (trả khoá và `otpauth://` để vẽ mã QR) → `POST /auth/2fa/enable { code }` → trả 10 mã khôi phục, chỉ hiện một lần. Tắt: `POST /auth/2fa/disable { code, password }`; tài khoản chỉ có Google thì thay mật khẩu bằng «vừa đăng nhập trong 10 phút».
  - Đăng nhập: mật khẩu (hoặc Google) đúng mà đã bật thì máy chủ chỉ trả `twoFactorRequired` và một vé tạm 5 phút. Vé ký bằng khoá con riêng nên không dùng làm token được. `POST /auth/2fa/login { ticket, code }` nhận mã 6 số hoặc một mã khôi phục. Sai mã đếm chung với sai mật khẩu (5 lần thì khoá tạm 15 phút). Bộ đếm tăng ngay trong CSDL nên gửi nhiều yêu cầu cùng lúc cũng không lách được. «Đăng xuất mọi thiết bị» làm vé cũ mất hiệu lực.
  - Mất điện thoại thì dùng mã khôi phục. Admin mất cả mã khôi phục thì chạy `npx ts-node src/cli/create-admin.ts <email> --reset-2fa` trên máy chủ. Đổi `JWT_SECRET` thì mã 6 số cũ hết dùng được, mã khôi phục vẫn dùng được.
  - Giao diện: mã QR vẽ thành SVG bằng `qrcode-generator` (^2.0.4, MIT, không phụ thuộc), nền trắng để quét được cả khi dùng giao diện tối; có dòng khoá để nhập tay.
- **Vì sao:** Hoàn đồng ý làm phần bảo mật còn lại (27/11). Tài khoản admin khoá, xoá được người dùng; lộ mật khẩu (dùng lại ở trang khác, bị lừa) mà không có điện thoại thì vẫn chưa vào được.
- **Hạn chế:** chưa có «ghi nhớ thiết bị này»; chưa có khoá bảo mật (passkey, WebAuthn). Đồng hồ điện thoại lệch hơn khoảng 30 giây thì mã bị báo sai.
- **Commit:** `28dbc99` (máy chủ), `9d6b1b9` (giao diện). Test: `totp.spec`, `secret-box.spec`, `recovery-codes.spec`, `create-admin.spec`; e2e `two-factor` (E-2FA-01 → 06), `security` (sai cùng lúc); Playwright P100. Test tay CV72 → CV75.

## QD-98 — Đợt bảo mật 2: thư viện có lỗ hổng, giới hạn tải lên, cấu hình chạy thật (28/11) ✅ phần làm được ngay

- **Kiểm gì:** `npm audit` phần chạy thật của hai phía (dữ liệu tư vấn bảo mật ngày 28/11), rồi đọc từng tư vấn mức cao, nghiêm trọng để xem Orbit có dính không. Orbit chạy Linux (Docker), Next.js bản standalone, App Router; không dùng Server Action, `next/image`, middleware, rewrites hay route handler.
- **Đã làm:**
  - Backend (trước 1 nghiêm trọng, 9 cao, 7 trung bình; sau 0, 0, 7): bcrypt 5 → 6 (bỏ `node-pre-gyp` và `tar` dùng lúc cài; bản 6 có sẵn tệp dựng cho Linux, Windows, macOS, API không đổi, băm cũ vẫn kiểm được); `overrides` cùng bản chính cho `body-parser` 1.20.9, `multer` 2.5.0, `qs` 6.17.1, `lodash` 4.18.1, `uuid` 11.1.1, `js-yaml` 4.3.2 (của `@nestjs/swagger`). 7 mức trung bình còn lại: lỗi SSE của `@nestjs/core` (app không dùng `@Sse`) và `file-type` (chỉ `FileTypeValidator` dùng, app không dùng).
  - Nhập ghi chú: tổng một lần tải lên ≤ 25 MB, chặn theo `Content-Length` trước khi multer đọc vào RAM (trước đây tối đa 500 tệp × 5 MB đều giữ trong RAM); tối đa 10 lần / phút (`THROTTLE_IMPORT_LIMIT`). Tệp `.zip` đọc bằng `common/zip-safe` như `.docx` của AI. Kiểm lại nhận định ở QD-93: `adm-zip` 0.6 tự dừng giải nén ở kích thước khai báo nên zip khai man không làm tràn RAM, chỉ gây lỗi 500; nay báo 400 «Giải nén vượt 20 MB» và không còn phụ thuộc chi tiết bên trong thư viện.
  - JWT chỉ nhận HS256. Giao diện: tắt API tối ưu ảnh (`images.unoptimized`, `/_next/image` trả 404), bỏ header `X-Powered-By`, trang đặt lại mật khẩu bỏ token khỏi thanh địa chỉ. Hai Dockerfile chạy bằng người dùng `node`, không dùng root.
- **Còn lại, chờ Hoàn quyết:**
  - **Next.js 14.2.35** không còn được vá; mọi bản sửa nằm ở 15.5.x, 16.x. Đối chiếu với Orbit: RCE qua tối ưu ảnh SVG, AVIF → đã tắt `/_next/image`; RCE khi máy chủ chạy Windows → máy chủ là Linux; DoS qua Server Components (yêu cầu POST đặc biệt, chạm tới được dù app không có Server Action) và SSRF qua WebSocket upgrade → chặn ở Caddy khi triển khai (dưới); các lỗi còn lại cần rewrites, middleware, i18n, CSP nonce, `beforeInteractive`, Server Action hoặc CDN có bộ nhớ đệm, Orbit không dùng. Triệt để: lên Next 15.5 (kèm React 19) hoặc 16. Hoàn chốt 28/11: không nâng trong đồ án (QD-99).
  - **NestJS 10** đã hết hỗ trợ; lên NestJS 11 (Express 5) là đợt riêng, không gấp vì phần còn lại không chạm tới.
  - **Playwright 1.49** (chỉ dùng khi test): lỗi tải trình duyệt không kiểm chứng chỉ; nâng ≥ 1.55.1 rồi chạy lại `npx playwright install`.
- **Khi triển khai (Caddy):** thêm HSTS; `/_next/image*` trả 404; tới Next chỉ cho GET, HEAD (405 cho phương thức khác); không chuyển yêu cầu `Upgrade` (WebSocket) tới Next; API giới hạn thân yêu cầu khoảng 30 MB (`request_body max_size`); cổng 3000, 3001 chỉ mở trên 127.0.0.1. Kiểm lại hai ảnh Docker chạy được bằng người dùng `node`.
- **Commit:** `f6cf4ca` (máy chủ), `51a7de0` (giao diện). Test: `upload-limit.spec`; e2e `extras-b` E-IM-03 (zip khai man kích thước). Test tay CV76 → CV78.

## QD-99 — Giữ Next.js 14 tới hết đồ án (28/11) ✅

- **Chọn gì:** không nâng Next.js 14.2.35 lên 15 hay 16 trong thời gian đồ án. Hoàn chốt 28/11: nâng phải sửa nhiều phần giao diện (kèm React 19), không kịp.
- **Vì sao vẫn dùng được:** các lỗi đã biết của bản 14 (xem QD-98) đều đã chặn hoặc Orbit không chạm tới:
  - Lỗi nặng nhất (chạy được lệnh trên máy chủ qua ảnh SVG, AVIF) nằm ở API tối ưu ảnh `/_next/image`. Orbit không nhận ảnh của người dùng (QD-45), không dùng `next/image`, nên đã tắt hẳn API này (`images.unoptimized`, đường dẫn trả 404).
  - Lỗi làm treo máy chủ bằng yêu cầu POST đặc biệt tới Server Components, và SSRF qua WebSocket: chặn ở Caddy khi triển khai (tới Next chỉ cho GET, HEAD; không chuyển yêu cầu `Upgrade`). Lúc phát triển, máy không mở ra Internet.
  - Lỗi khi máy chủ chạy Windows: máy chủ là Linux.
  - Các lỗi còn lại cần tính năng Orbit không dùng: Server Action, middleware, rewrites, i18n, CSP nonce, CDN có bộ nhớ đệm.
- **Rủi ro còn lại:** thiếu luật Caddy thì trang có thể bị làm treo (không lộ dữ liệu). Sau này thêm Server Action, `next/image` hay middleware thì phải xem lại quyết định này.
- **Ghi cho báo cáo:**
  - Hạn chế / hướng phát triển: nâng Next 15.5 trở lên hoặc 16 (kèm React 19) để nhận bản vá; chưa làm vì thay đổi lớn ở giao diện, không kịp trong thời gian đồ án.
  - Lý do không có tính năng ảnh (bổ sung cho QD-45, lý do chính vẫn là chỗ lưu và bảo mật tệp): phần xử lý ảnh có sẵn của Next 14 đang có lỗi nghiêm trọng chưa được vá; Orbit không xử lý ảnh nên tắt hẳn được phần này.
  - Cách làm: kiểm bằng `npm audit`, đọc từng tư vấn bảo mật để xem có chạm tới không, rồi tắt `/_next/image` và chặn phần còn lại ở Caddy (QD-98).

## QD-100 — Nhập ghi chú nhận thêm `.txt`; giữ `.zip`; không nhận `.docx` (28/11) ✅

- **Chọn gì:** (Hoàn đồng ý 28/11) Cài đặt → Dữ liệu → nhập ghi chú nhận `.md` và `.txt`, tải thẳng hoặc nằm trong `.zip`. `.txt` đọc như `.md`: tiêu đề là dòng `#` đầu tiên hoặc tên tệp; `[[ ]]`, `Hỏi :: Đáp` vẫn được hiểu. Chữ đọc theo UTF-8 (có hoặc không BOM), hoặc UTF-16 khi tệp có BOM (Notepad lưu kiểu «Unicode»). Giữ `.zip` vì đã an toàn (QD-98): chỉ đọc trong bộ nhớ, không ghi ra đĩa, đếm byte giải nén thật, bỏ tệp ẩn và đường dẫn lạ, chỉ lấy `.md`, `.txt` bên trong. Không nhận `.docx` ở nhập. Trợ lý AI giữ nguyên: đọc `.docx` (tạm thời, không lưu), không đọc `.zip`.
- **Vì sao:** nhiều người ghi chú bằng Notepad hoặc xuất ra `.txt`; văn bản thuần không thêm rủi ro. Word đổi sang Markdown thì mất bảng, ảnh, định dạng; muốn hỏi về nội dung Word thì đưa cho Trợ lý AI.
- **Hạn chế:** tệp lưu kiểu ANSI (bảng mã cũ của Windows) sẽ sai dấu tiếng Việt; Notepad mới mặc định UTF-8 nên ít gặp.
- **Commit:** `7da6006`. Test: `markdown-import.spec` U-IM-03, U-IM-05; e2e `extras-b` E-IM-04. Test tay CV79.

## QD-102 — Ghi chú là trung tâm: việc, sự kiện, bộ thẻ chỉ nối với ghi chú (04/12) ✅

- **Chọn gì:** (Hoàn đồng ý 04/12) mỗi liên kết có ít nhất một đầu là ghi chú. Ghi chú nối được với ghi chú khác, việc, sự kiện, bộ thẻ; việc, sự kiện, bộ thẻ không nối thẳng với nhau, muốn gom hai việc thì nối cả hai vào cùng một ghi chú. Ngoại lệ: khối giờ do «Gợi ý xếp lịch» tạo (sự kiện có `metadata.blockFor`) nối với đúng việc mà nó dành giờ cho, để gỡ rồi «Hoàn tác» vẫn nối lại được.
- **Đã làm:**
  - Máy chủ: `RelationsService.create()` kiểm thêm luật trên, sai thì 400 «Việc, sự kiện, bộ thẻ chỉ nối với ghi chú». Trước đây chỉ Bản đồ giữ luật này ở giao diện (QD-56, QD-63, QD-65, QD-66); khung chi tiết việc, sự kiện và trang bộ thẻ («Gắn mục có sẵn») vẫn cho chọn việc, sự kiện, bộ thẻ khác và máy chủ không chặn.
  - Giao diện: `TaskNotes` đổi thành «Gắn ghi chú có sẵn», hộp chọn chỉ liệt kê ghi chú (kể cả sơ đồ, ghi chú kèm nguồn).
  - Dữ liệu mẫu: `prisma/seed.ts` và `src/cli/demo-data.ts` bỏ các liên kết việc ↔ việc, việc ↔ sự kiện, việc ↔ bộ thẻ; thay bằng nối qua ghi chú cùng ý (ví dụ «Họp duyệt thiết kế với khách» nối với «Brief của khách hàng»), bỏ hẳn cặp «Viết chương 4» ↔ «Chạy kiểm thử Playwright».
- **Vì sao:** khớp mô hình ghi chú làm trung tâm trong báo cáo và các chức năng đang dựa vào nó: ôn thẻ ưu tiên theo việc sắp đến hạn → ghi chú → bộ thẻ; Trợ lý AI đọc ghi chú nối với việc đang mở; ghi chú thay cho mô tả việc (QD-76); Bản đồ lọc và nối quanh ghi chú. Lấy việc làm trung tâm thì ghi chú học tập không thuộc việc nào sẽ bị lạc, ôn thẻ và AI phải viết lại.
- **Hạn chế:** chưa biểu diễn được quan hệ phụ thuộc trực tiếp giữa các việc (việc này phải xong trước việc kia); đã ghi ở phần Hạn chế của báo cáo. Liên kết cũ đã có trong CSDL đang chạy không tự xoá; tài khoản mẫu trên máy chủ thật cần nạp lại (`seed-demo --xoa` rồi `seed-demo`).
- **Commit:** 22/12, cùng đợt đưa lên VPS. Test: e2e `knowledge` «Ghi chú là trung tâm (QD-102)»; `seed-demo.spec` «mọi liên kết có ít nhất một đầu là ghi chú»; Playwright P63 (hộp chọn không còn sự kiện).
