# 09 — Sổ tay Ghi chú, Theo dõi Thay đổi & Bản đồ Sửa Code Chi tiết

> **Tài liệu theo dõi phản hồi, cải tiến & bản thiết kế sửa code (Change, Feedback & Refactoring Blueprint)**
> Đồng hành cùng [plan/08_Checklist_Kiem_Thu.md](08_Checklist_Kiem_Thu.md).
>
> File này đã được rà soát toàn bộ codebase (`frontend/`, `backend/`, `docs/`, `e2e/`) để lập **Bản đồ sửa code chi tiết tới từng file & từng dòng** giúp bạn dùng trực tiếp để phân tích, sửa code và viết lại bộ kịch bản kiểm thử một lần dứt điểm.

>
> **Cập nhật 08/11/2026:** các mã DEL-01…03, BUG-01…03, MOD-01…05, ADD-01/02 đã được thi công theo [plan/10](10_Ban_Do_Sua_Code.md) (QD-30); BUG-04 (Sidebar tràn) đã sửa ở B4. TODO-01 và TECH-01 vẫn để sau.
---

## 🚨 1. ĐỊNH HƯỚNG TRỌNG TÂM: TỪ "APP TRƯỜNG HỌC" SANG "QUẢN LÝ HỌC TẬP & CÔNG VIỆC CHUNG CHO MỌI NGƯỜI"

> **Vấn đề cốt lõi phát hiện khi test (Đợt 1 & 2):**
> Sau bản cập nhật `spec/10` (ngày 02/11), dự án bị đẩy quá sâu vào **quản lý hành chính trường đại học** (*Môn học có Mã môn/Tín chỉ 1–30/Giảng viên, Thời khoá biểu buổi học & lịch thi, Bảng điểm thành phần % Chuyên cần/Giữa kỳ/Cuối kỳ*).
>
> **Định hướng đúng cần sửa lại ngay:**
> - **Tri Hành (`study-work-manager`)** là ứng dụng **Quản lý Học tập & Công việc Chung cho MỌI ĐỐI TƯỢNG** (lập trình viên tự học công nghệ mới, người đi làm học ngoại ngữ/chứng chỉ, sinh viên làm đồ án, freelancer quản lý dự án).
> - **Học tập (Study)** trong ứng dụng phổ quát nghĩa là: **Ghi chú kiến thức (`/notes`) ➔ Cần học thêm (`/learning`) ➔ Đem ra thực hành làm việc (`/tasks`) ➔ Đúc kết bài học thực tế (`/reflect`) ➔ Ôn tập thẻ nhớ ngắt quãng SM-2 & Pomodoro (`/review`)** — chứ **KHÔNG PHẢI** nhập tín chỉ, tên giảng viên hay tính điểm tổng kết môn!

### Bảng phân loại: Cắt bỏ phần "Trường đại học" vs Giữ & Nâng cấp phần "Học tập – Công việc chung"

| Thành phần | Đánh giá dưới góc độ "App dùng chung cho mọi người" | Quyết định |
|---|---|---|
| **Môn học (`courses`)**<br>*(Mã môn, Tín chỉ 1–30, Giảng viên, Học kỳ)* | ❌ **Đặc thù trường đại học.** Người tự học Docker, IELTS hay làm dự án không có "tín chỉ". Hơn nữa nó đẻ thêm tầng lọc thứ 2 (`Không gian › Môn học`) làm rối `ScopeBar`, `CaptureProvider` và `ObjectDetailDrawer`. Mỗi chủ đề học chỉ cần là một **Không gian (`Space`)** hoặc **Mốc (`Milestone`)**. | 🗑️ **XOÁ KHỎI GIAO DIỆN & LUỒNG CHÍNH (`DEL-03`)** |
| **Thời khoá biểu (`/timetable`)**<br>*(Thêm lịch học, Thêm lịch thi)* | ❌ **Trùng lặp với trang `Lịch` (`/calendar`).** Ngay trên trang Thời khoá biểu phải ghi câu thanh minh *"Chỉ gồm buổi học và lịch thi. Lịch đầy đủ nằm ở trang Lịch"*. Lại đang có lỗi lặp chữ `Cơ sở dữ liệu · Cơ sở dữ liệu` và lệch tuần (`BUG-05`). | 🗑️ **XOÁ TRANG `/timetable` — DÙNG CHUNG TRANG `LỊCH` (`/calendar`) (`DEL-03`)** |
| **Điểm (`/grades`)**<br>*(Trọng số %, Chuyên cần, Giữa kỳ, Cuối kỳ)* | ❌ **Chỉ sinh viên đại học mới dùng**, hoàn toàn thừa với người tự học/đi làm và tách biệt khỏi vòng lặp Tri–Hành. | 🗑️ **XOÁ TRANG `/grades` (`DEL-03`)** |
| **Học hôm nay (`/study`)** | ❌ **Trùng lặp với trang `Hôm nay` (`/`) và `Ôn tập` (`/review`).** Làm thanh menu bị phình to. | 🗑️ **XOÁ TRANG `/study` — GỘP VÀO `HÔM NAY` & `ÔN TẬP` (`DEL-03`)** |
| **Không gian (`Spaces` - `/spaces`)** | ✅ **Nơi gom nhóm theo Chủ đề học hoặc Dự án** (VD: *Học Docker*, *Ôn IELTS*, *Đồ án tốt nghiệp*, *Dự án Khách hàng A*). Mỗi Không gian bật/tắt linh hoạt các công cụ cần dùng (kiểu Firebase). | **GIỮ & THIẾT KẾ LẠI THÀNH KHỐI THẺ ĐẸP NHƯ CANVA/FIGMA (`MOD-01`)** |
| **Việc (`/tasks` - Danh sách & Kanban) + Mốc (`/milestones`) + Lịch (`/calendar`)** | ✅ **Bộ công cụ Quản lý Công việc & Dự án chuẩn quốc tế** (NLP tiếng Việt, Kéo thả Kanban, Mốc tiến độ, Gợi ý xếp lịch 7 ngày). | **GIỮ & LÀM SẠCH CÁC CHỖ DÍNH `MÔN HỌC`** |
| **Ghi chú (`/notes`) + Cần học (`/learning`) + Ôn tập (`/review`) + Đúc kết (`/reflect`)** | ✅ **Bộ công cụ Học tập & Vòng lặp Tri–Hành dành cho mọi người:**<br>- Bôi đen dòng trong Ghi chú ➔ `＋ Tạo việc`<br>- Việc bị vướng kiến thức ➔ gắn `Cần học thêm` (khoá việc cho đến khi học xong)<br>- Làm xong việc ➔ `Đúc kết` bài học ghi ngược vào Ghi chú + sinh thẻ ôn `Hỏi :: Đáp` (SM-2). | **GIỮ LÀM TRỤ CỘT CỐT LÕI (USP CỦA ĐỒ ÁN)** |

---

## 🗺️ 2. BẢN ĐỒ SỬA CODE CHI TIẾT TỪNG FILE (CODE REFACTORING MAP)

> *Bạn có thể dựa trực tiếp vào bảng này để phân tích và sửa code một mạch không sót bất kỳ file nào.*

### 2.1. Nhóm điều hướng, Bố cục & Loại bỏ cụm "Trường học" (`DEL-02`, `DEL-03`, `MOD-02`, `MOD-03`, `BUG-04`, `ADD-01`, `ADD-02`)

| File cần sửa / xoá | Dòng / Thành phần hiện tại | Nội dung cần sửa trong code |
|---|---|---|
| `frontend/lib/tools.ts` | Toàn bộ mảng `TOOLS`, `SPACE_TEMPLATES`, ` settingsFromSpace` | 1. **Bỏ 3 cờ trường học:** `enableCourses`, `enableTimetable`, `enableGrades` và mục ẩn `study` (`/study`).<br>2. **Danh sách công cụ chuẩn của Không gian (7 công cụ):**<br>   - Luôn có: `tasks` (**Việc**), `notes` (**Ghi chú**).<br>   - Bật/tắt theo Không gian (kiểu Firebase): `kanban` (**Bảng Kanban**), `calendar` (**Lịch**), `milestones` (**Mốc mục tiêu**), `learning` (**Cần học**), `review` (**Ôn tập thẻ nhớ**), `reflect` (**Đúc kết & Bản đồ**).<br>3. **Đổi 3 Mẫu Không gian (`SPACE_TEMPLATES`) cho phổ quát:**<br>   - `skill` (**🚀 Học kỹ năng / Chứng chỉ mới**): bật `kanban, calendar, learning, review, reflect`.<br>   - `project` (**🗂️ Dự án / Đồ án nhóm**): bật `kanban, calendar, milestones, learning, reflect`.<br>   - `work` (**💼 Công việc / Freelance**): bật `kanban, calendar, milestones`. |
| `frontend/components/layout/Sidebar.tsx`<br>`Sidebar.module.css` | Dòng 30–214 (`Sidebar`)<br>Dòng 57–64 (`.nav` overflow) | 1. **Gom điều hướng về 1 Sidebar trái duy nhất (kiểu Figma + Canva + Firebase):**<br>   - Trên cùng: **Bộ chuyển Không gian (`SpacePicker`)** + Nút Tìm kiếm nhanh (`Ctrl+K`) + Chuông thông báo.<br>   - Nhóm điều hướng chính (luôn hiện, không bao giờ ẩn `/spaces`): **Tổng quan (`/`)**, **Không gian (`/spaces`)**.<br>   - Khu vực **📌 Đã ghim / Vừa dùng (`ADD-01`)**: lưu `localStorage` các Không gian hoặc trang ghim nhanh.<br>   - Nhóm công cụ của Không gian đang mở (phẳng, gọn, bỏ dropdown thừa `CÔNG VIỆC ▾` / `HỌC TẬP ▾` gây rối): **Việc (`/tasks`)**, **Lịch (`/calendar`)**, **Ghi chú (`/notes`)**, **Mốc (`/milestones`)**, **Cần học (`/learning`)**, **Ôn tập (`/review`)**, **Đúc kết (`/reflect`)**, và nút **＋ Tuỳ chỉnh công cụ (`/tools`)**.<br>   - Dưới chân Sidebar (Footer): **Cài đặt (`/settings`)**, **Quản trị (`/admin` — hiện rõ ngay trên menu nếu `user.role === 'ADMIN'`, giải quyết `ADD-02`)**, chuyển **Sáng/Tối** và **Tài khoản**. |
| `frontend/app/(dashboard)/layout.tsx` | Dòng 17–29 | Bỏ `<ScopeBar />` và `<Rail />` sau khi đã tích hợp Tìm kiếm, Thông báo, Pomodoro, Sáng/Tối, Tài khoản vào Sidebar trái (hoặc Header gọn). Không còn cảnh điều hướng bị xé lẻ ở 3 mép màn hình. |
| `frontend/components/layout/ScopeBar.tsx` | Toàn bộ file (132 dòng) | **Ngừng sử dụng trên layout** (`DEL-02`): Không còn thanh xám *"Đang xem: 📁 Đại học [Mọi môn ▾] [⋯] [✕]"* chiếm diện tích đầu trang. Nút **Thành viên / Cài đặt Không gian** được đặt ngay cạnh tên Không gian hoặc trong trang Không gian. |
| `frontend/app/(dashboard)/courses/`<br>`frontend/app/(dashboard)/timetable/`<br>`frontend/app/(dashboard)/grades/`<br>`frontend/app/(dashboard)/study/` | 4 thư mục route trường học | **Gỡ khỏi menu & chuyển hướng an toàn** về `/spaces` hoặc `/calendar` / `/review` để không ai vào nhầm các trang trường học cũ (`DEL-03`, giải quyết luôn `BUG-05`, `BUG-06`). |

### 2.2. Nhóm Làm sạch dấu vết "Môn học / Buổi học" bị rò rỉ trong các màn hình chung (`DEL-03`)

> *Khi kiểm tra toàn bộ code, tôi phát hiện 8 file màn hình chung đang bị dính ô chọn `Môn học` hoặc câu chữ trường học. Cần dọn sạch cả 8 chỗ này:*

| STT | File bị dính code "Môn học" | Dòng code cụ thể | Cách sửa sạch |
|:---:|---|---|---|
| 1 | `frontend/components/capture/CaptureProvider.tsx` | Dòng 94–95 (`useCourses`), Dòng 265–277 (`<select>` Môn học), Dòng 210–215 (placeholder *"Lịch thi"*) | Xoá dropdown `Môn học` khỏi hộp thoại `+ Thêm`; chỉ giữ chọn **Loại mục** + **Không gian** + **Ưu tiên / Hạn**. Đổi placeholder thành câu chung: *"VD: Hoàn thành báo cáo thứ 6 17h !cao ~2h"*. |
| 2 | `frontend/components/objects/StudyFields.tsx` | Dòng 95–111 (`kind === 'CLASS'`), Dòng 140–153 (Dropdown `Môn học`) | Xoá phần `Buổi thứ / Ghi chú buổi học` và xoá dropdown `Môn học` trong khung chi tiết việc (`ObjectDetailDrawer`). **Giữ nguyên 2 phần cực kỳ giá trị là `🎯 Thuộc mốc (Milestone)` và `📘 Cần học thêm (Learning)`!** |
| 3 | `frontend/app/(dashboard)/tasks/page.tsx` | Dòng 32: `sub="Mọi việc cần làm, kể cả bài tập của môn học."` và biến `courseId` | Đổi câu phụ đề thành: *"Quản lý mọi đầu việc, danh sách hành động và bảng tiến độ Kanban."* và bỏ truyền `courseId`. |
| 4 | `frontend/app/(dashboard)/calendar/page.tsx` | Dòng 11: `sub="Một lịch cho cả việc, sự kiện và buổi học."` | Đổi thành: *"Theo dõi lịch trình công việc, hạn chót và sự kiện trong tuần."* |
| 5 | `frontend/app/(dashboard)/learning/page.tsx` | Dòng 54: `{it.course?.name ? ' · ' + it.course.name : ''}` | Bỏ hiển thị tên môn học, thay bằng hiển thị tên **Không gian** (nếu đang ở chế độ xem Tất cả). |
| 6 | `frontend/components/spaces/SpaceOverview.tsx` | Dòng 35 (`useCourses`), Dòng 166–187 (Thẻ `Môn học`) | Thay thẻ `Môn học` trong tổng quan Không gian bằng thẻ **Ghi chú & Tri thức** hoặc **Mốc mục tiêu & Cần học**. |
| 7 | `frontend/app/(dashboard)/page.tsx` | Dòng 6, 11: `if (courseId) return <CourseOverview />;` | Luôn hiển thị `<TodayScreen />` chuẩn chỉnh. |
| 8 | `frontend/app/(dashboard)/tools/page.tsx` | Dòng 75–96: Chia 2 nhóm cứng `Công việc` / `Học tập` với Môn học, TKB, Điểm | Hiển thị danh sách công cụ mở rộng của Không gian dạng **Thẻ bật/tắt trực quan** (*Bảng Kanban, Lịch, Mốc mục tiêu, Cần học thêm, Ôn tập thẻ nhớ, Đúc kết*). |

### 2.3. Nhóm Sửa lỗi Giao diện & Thiết kế lại Thẻ theo Canva / Figma (`BUG-01`, `BUG-02`, `BUG-03`, `DEL-01`, `MOD-01`)

| File cần sửa | Dòng cụ thể | Cách sửa cụ thể |
|---|---|---|
| `frontend/components/loop/Loop.module.css`<br>`frontend/components/today/Today.module.css`<br>`frontend/components/today/TodayScreen.tsx` | `Loop.module.css` dòng 795 (`.onboarding`)<br>`Today.module.css` dòng 1 (`.grid`)<br>`TodayScreen.tsx` dòng 65–82 | 1. **Sửa `BUG-01` (Dính 3 khung thông báo ở Ảnh 3):** Thêm `margin-bottom: 16px` cho `.onboarding`, `.invited`, `.assigned`.<br>2. **Sửa `DEL-01`:** Xoá khối `.empty` dư thừa ở dòng 70–77 của `TodayScreen.tsx`.<br>3. **Sửa lệch cột:** Khi cột phải (`colSide`) không có thẻ nào hiển thị, `.grid` tự động dùng `grid-template-columns: 1fr` (rộng 100% đồng bộ với khung trên). |
| `frontend/app/(dashboard)/spaces/page.tsx`<br>`frontend/components/courses/Courses.module.css` | `Courses.module.css` dòng 5 (`repeat(auto-fit, minmax(300px, 1fr))`) | 1. **Sửa `BUG-02` & `MOD-01` (Thiết kế trang Không gian theo Canva Ảnh 1 & Figma Ảnh 2):**<br>   - Đổi lưới thành `grid-template-columns: repeat(auto-fill, minmax(260px, 1fr))` (khi chỉ có 1 hoặc 2 Không gian, thẻ giữ kích thước khối cân đối ~280–320px, tuyệt đối không bị kéo bè ngang 100% màn hình).<br>   - Mỗi Không gian là một **Khối thẻ (Visual Card)**: Phần banner màu/biểu tượng phía trên + Tên Không gian, mô tả mục tiêu, số lượng Việc/Ghi chú, các chip công cụ đang bật và nút **📌 Ghim / ⚙️ Cài đặt** phía dưới.<br>   - Có thanh **Tìm kiếm Không gian** + bộ lọc nhanh (*Tất cả · Đã ghim · Chung nhóm*). |
| `frontend/components/spaces/CreateSpaceModal.tsx` | Toàn bộ modal tạo Không gian | **Sửa `BUG-03`:** Cho phép chọn Mẫu phổ quát (*Học kỹ năng mới, Dự án/Đồ án, Công việc/Freelance, Để trống*) VÀ có ngay các nút bật/tắt công cụ (*Kanban, Lịch, Mốc, Cần học, Ôn tập*) ngay trong lúc tạo Không gian. Đồng bộ class nút bấm chuẩn. |

---

## 🔍 3. RÀ SOÁT TOÀN BỘ CÁC BÀI TEST CÒN LẠI (`Doc 14, 15, 16`) — CÓ GÌ CẦN LƯU Ý?

> *Tôi đã đọc rà soát toàn bộ các câu chuyện và kịch bản test từ đầu đến cuối (`S1.01 ➔ S7.09` và `M-01 ➔ M-97`, bao gồm cả file test tự động `frontend/e2e/stories.spec.ts`, `stories-extended.spec.ts`, `tri-hanh.spec.ts`). Dưới đây là toàn bộ những điểm bạn cần biết ngay để không mất công test các phần sắp bỏ:*

### A. Những phần trong tài liệu test cũ bị dính "Trường học" (Sẽ sửa/loại bỏ khỏi bộ Test)
1. **Câu chuyện 1 (`S1.04 ➔ S1.15` trong Doc 16):** Đang xoay quanh *Môn Cơ sở dữ liệu (3 tín chỉ), Thời khoá biểu (6 buổi), Điểm (Chuyên cần 10%, Giữa kỳ 30%, Cuối kỳ 60%)*.
   - 👉 **Hướng viết lại Câu chuyện 1:** Đổi thành **«Lan tự học kỹ năng mới (VD: Học Docker / Tiếng Anh) từ con số 0»**: Tạo Không gian ➔ Tạo Ghi chú có checklist `- [ ]` và dòng thẻ ôn `Câu hỏi :: Trả lời` (`S1.16`) ➔ Bôi đen dòng tạo Việc ➔ Mở trang **Ôn tập** lật thẻ SM-2 (`S1.17`).
2. **Câu chuyện 4 (`S4.01, S4.07`) & Câu chuyện 5 (`S5.02 ➔ S5.04`):** Có vài bước kiểm tra ẩn/hiện tab `Môn học` và khoá ô nhập `Điểm` khi ở quyền Chỉ xem.
   - 👉 **Hướng viết lại:** Quyền **Chỉ xem (Viewer)** của Câu chuyện 5 chỉ cần kiểm tra trên các màn hình cốt lõi: Xem được Việc, Ghi chú, Lịch, Mốc nhưng **không có nút `+ Thêm việc`, không sửa được Ghi chú, không kéo được Kanban, không có nút `Thêm chức năng`**.
3. **File Seed dữ liệu mẫu (`backend/prisma/seed.ts` dòng 430–515):** Hiện tại file seed đang tạo một Không gian tên `Đại học — HK1` có môn `Cơ sở dữ liệu` và điểm số.
   - 👉 **Hướng sửa:** Giữ và làm giàu dữ liệu mẫu cho 3 Không gian phổ quát: **🐳 Học Docker**, **🎓 Đồ án tốt nghiệp**, **💼 Việc Freelance** (để đăng nhập `demo@example.com` là giao diện sạch bóng, không còn rác trường học).

### B. Những tính năng cốt lõi RẤT TỐT trong dự án (Không bị ảnh hưởng bởi lỗi Trường học — Giữ nguyên & Kiểm thử kỹ)
Qua kiểm tra code thực tế của các trang còn lại, các luồng sau đây được viết rất mạch lạc và đúng mục tiêu đồ án:
1. **Ghi chú & Vòng lặp Tri–Hành (`/notes/[id]`, `/reflect`, `ObjectDetailDrawer`):**
   - Ghi chú tự lưu (autosave debounce 600ms).
   - Bôi đen dòng văn bản hoặc dòng `- [ ]` ➔ bấm **«＋ Tạo việc»** sinh ra Task gắn liên kết `APPLIED_AS` với ghi chú gốc.
   - Kéo việc sang cột Hoàn thành hoặc tick xong ➔ bật khung/toast **Đúc kết bài học** (`ReflectionSheet`) ➔ ghi bài học ngược vào cuối ghi chú gốc + tự động tách dòng `Câu hỏi :: Trả lời` thành thẻ Flashcard!
   - Có nút **Hoàn tác (Undo)** ngay trên thông báo sau khi đúc kết.
2. **Cần học thêm & Mốc mục tiêu (`/learning`, `/milestones`, `StudyFields.tsx`):**
   - Khi đang làm một việc mà thiếu kiến thức (VD: đang làm việc *"Viết module Auth"* mà chưa biết *"JWT Guard"*), bấm **«Cần học thêm»** và tick *"Chờ học xong mới làm"* ➔ Việc đó tự động hiện biểu tượng khoá 🔒. Khi vào mục **Cần học** bấm **«Đã học xong»** ➔ Việc tự động mở khoá! Đây là tính năng **kết hợp Học & Làm cực kỳ hay và thực tế cho mọi người dùng**.
3. **Ôn tập ngắt quãng SM-2 & Đồng hồ Pomodoro (`/review`):**
   - Lật thẻ nhớ (phím `Space`), chấm độ nhớ 4 mức (`Quên / Khó / Nhớ / Rất nhớ` — phím `1, 2, 3, 4`), tự tính ngày ôn tiếp theo.
   - Khi một việc sắp đến hạn mà ghi chú gốc của nó có thẻ ôn đến hạn, trong chi tiết việc hiện thẻ nhắc **«Ôn nhanh trước khi làm»**.
4. **Thêm nhanh NLP tiếng Việt (`CaptureProvider.tsx`):**
   - Gõ tự nhiên: `Báo cáo tiến độ thứ 6 17h !cao ~2h` ➔ tự nhận diện Ngày giờ (`thứ 6 17:00`), Mức ưu tiên (`Cao`), Ước lượng (`120 phút`).
5. **Cộng tác nhóm, Tệp đính kèm & Khu vực Quản trị (Admin):**
   - Mời thành viên (`Biên tập viên` / `Chỉ xem`), Tạo liên kết chia sẻ công khai chỉ xem (ẩn bài học cá nhân).
   - Đính kèm file ảnh/PDF, chặn file giả mạo `.exe` bằng kiểm tra magic-bytes thực tế.
   - Admin (`/admin`) quản lý người dùng, khoá/mở khoá tài khoản, gửi thông báo hệ thống, xem Audit Log và **đảm bảo quyền riêng tư (không đọc được nội dung ghi chú cá nhân của user)**.

---

## 🐛 4. Bảng tổng hợp các Mã Lỗi, Xoá, Sửa, Thêm (Tra cứu nhanh)

| Mã | Phân loại | Tóm tắt nội dung | File chính liên quan | Trạng thái |
|---|:---:|---|---|:---:|
| **BUG-01** | 🐛 Lỗi UI | 3 khung thông báo/trạng thái ở trang Hôm nay dính sát nhau và lệch độ rộng cột (Ảnh 3). | `TodayScreen.tsx`, `Loop.module.css`, `Today.module.css` | `[ ]` |
| **BUG-02** | 🐛 Lỗi UI | Thẻ Không gian (`/spaces`) bị kéo dài 100% chiều ngang màn hình khi có 1 Không gian. | `spaces/page.tsx`, `Courses.module.css` | `[ ]` |
| **BUG-03** | 🐛 Lỗi UX | Tạo Không gian trống không có chỗ bật công cụ ngay trong modal; nút bấm dùng class cũ. | `CreateSpaceModal.tsx` | `[ ]` |
| **BUG-04** | 🔴 Lỗi UI | Menu Sidebar trái bị tràn dọc hiện thanh cuộn xám và cắt chữ `Tổng quan` (Ảnh 4). | `Sidebar.tsx`, `Sidebar.module.css`, `tools.ts` | `[ ]` |
| **BUG-05** | 🐛 Lỗi Logic | Trang Thời khoá biểu lặp chữ `Cơ sở dữ liệu · Cơ sở dữ liệu`, tạo lệch số buổi (9 vs 6), lưới tuần không nhảy tới ngày bắt đầu. | *Giải quyết triệt để bằng `DEL-03` (bỏ `/timetable`).* | `[ ]` |
| **BUG-06** | ⚪ Lỗi UX | Trang Điểm chỉ báo tổng trọng số chưa đủ 100%, thiếu gợi ý rõ ràng. | *Giải quyết triệt để bằng `DEL-03` (bỏ `/grades`).* | `[ ]` |
| **DEL-01** | 🗑️ Xoá | Bỏ hộp `.empty` trùng lặp trên `TodayScreen.tsx`. | `TodayScreen.tsx` | `[ ]` |
| **DEL-02** | 🗑️ Xoá | Bỏ thanh `ScopeBar` rườm rà ở đầu trang và bỏ thanh `Rail` rời rạc bên phải. | `layout.tsx`, `ScopeBar.tsx`, `Rail.tsx` | `[ ]` |
| **DEL-03** | 🗑️ Xoá lớn | **Xoá bỏ cụm "Trường học" (`spec/10`):** `/courses`, `/timetable`, `/grades`, `/study` và toàn bộ ô chọn `Môn học` ở 8 màn hình chung. | Xem bảng **Mục 2.1 & 2.2** ở trên | `[ ]` |
| **MOD-01** | ✏️ Thiết kế | Thiết kế lại trang Không gian (`/spaces`) và thẻ tổng quan thành **Khối thẻ (Visual Card Grid)** theo phong cách Canva & Figma. | `spaces/page.tsx`, `SpaceOverview.tsx` | `[ ]` |
| **MOD-02** | ✏️ Thiết kế | Hợp nhất toàn bộ điều hướng về **1 Sidebar trái duy nhất** (Bộ chọn Không gian + Menu + Tìm kiếm + Thông báo + Admin + Tài khoản). | `Sidebar.tsx`, `SpacePicker.tsx`, `layout.tsx` | `[ ]` |
| **MOD-03** | ✏️ Thiết kế | Làm phẳng menu công cụ trong Sidebar (bỏ các mũi tên thu/mở nhóm thừa). | `Sidebar.tsx` | `[ ]` |
| **MOD-04** | ✏️ Nội dung | Đổi toàn bộ Mẫu Không gian (`SPACE_TEMPLATES`) và câu chữ sang hướng **Học tập & Công việc chung cho mọi người**. | `tools.ts`, `CreateSpaceModal.tsx`, `OnboardingCard.tsx` | `[ ]` |
| **ADD-01** | 💡 Thêm mới | Thêm mục **«📌 Đã ghim (Pinned)»** và **«🕘 Vừa dùng (Recents)»** trên Sidebar & trang Không gian. | `Sidebar.tsx`, `spaces/page.tsx` | `[ ]` |
| **ADD-02** | 💡 Thêm mới | Đưa nút **«🛡️ Quản trị (Admin)»** và **«⚙️ Cài đặt Không gian»** ra trực tiếp Sidebar trái (như Figma). | `Sidebar.tsx` | `[ ]` |
| **TODO-01** | ⏳ Để sau | Phần Bảo mật nâng cao cho Đăng ký/Đăng nhập (sẽ tách riêng làm và viết báo cáo sau). | `auth/` | Để sau |
| **TECH-01** | ℹ️ Kỹ thuật | Bấm trang mới lần đầu trong `npm run dev` mất 2–3s do cơ chế biên dịch tức thời (JIT) của Next.js Dev Server. Khi chạy bản build (`npm run build && npm run start`) hoặc deploy VPS sẽ chuyển trang tức thì (< 50ms). | Next.js Dev vs Prod | Đã rõ |
