# Hướng thiết kế giao diện kiểu Google / Firebase cho Tri Hành

> Ngày: 01/11/2026 · Trạng thái: **đã làm bước 1–2 và một phần bước 3** (người dùng cho phép làm theo đề xuất, sẽ test rồi sửa thêm)
> Đã làm: bộ màu + nút tonal, bỏ thanh trên (thanh phải trên máy tính, thanh mỏng trên điện thoại), menu trái gập được, phông Noto Sans, bỏ bóng đổ và emoji trang trí. **Chưa làm:** khung bên phải dùng chung (Thông báo/Tập trung/Chi tiết việc), nút Tập trung ở thanh phải, bỏ nút xoá đỏ trên thẻ Kanban, dọn từng trang cũ theo khuôn §3.5.
> Tham chiếu: dự án ExamCraft (`F:\Workspace\Zazz\ExamCraft`) · Nền tảng: [spec/09](../spec/09_Giao_Dien_The_He_Moi.md) (điều hướng 5 mục đã làm)

---

## 0. Tóm tắt

- **Bố cục:** bỏ hẳn **thanh trên cùng**. Chỉ còn **hai thanh dọc**:
  - **Menu trái:** đi tới các trang (gập được thành thanh biểu tượng 56 px).
  - **Rail phải:** các thứ "của tôi": tài khoản, tìm kiếm, thông báo, tập trung, sáng/tối.
  - Nội dung trải hết bề ngang ở giữa.
- **Phong cách:** nền trắng, viền xám mảnh, chữ xám đậm, gần như không bóng đổ. Không dùng nền màu để trang trí, không dùng emoji trong khung giao diện. Biểu tượng nét mảnh màu xám, chỉ dùng ở menu và rail.
- **Một màu nhấn duy nhất là xanh.** Nút chính chuyển từ **xanh đậm chữ trắng** sang **xanh nhạt chữ xanh đậm** (kiểu nút "Soạn thư" của Gmail). Đây là chỗ khác ExamCraft: ExamCraft hiện dùng nút đen.
- **Không cần đổi CSDL hay backend.**
  - Bước 1: đổi bộ màu dùng chung. Mọi trang, kể cả trang cũ, đổi theo ngay.
  - Bước 2: thay khung (bỏ thanh trên, thêm rail phải).
  - Bước 3: dọn từng trang.
  - Ước lượng khoảng **5 ngày** làm.

---

## 1. ExamCraft có ghi lại thiết kế này không? — **Có**

Thiết kế không nằm trong `docs/` của ExamCraft mà nằm trong các báo cáo đợt ở `qa/` và trong mã.

| Nội dung | Ở đâu trong ExamCraft |
|---|---|
| Phong cách Google/Firebase; màu vai trò cho nút; viền theo theme; bỏ khoá cuộn | `qa/rebuild-2026-10-26/ui-google/BAO_CAO.md` |
| **"Khung hai thanh kiểu Firebase"**: bỏ thanh trên cùng, menu trái gập được, rail phải (tài khoản, trợ lý AI, ghi chú AI, khoá AI, sáng/tối) | `qa/rebuild-2026-10-27/teacher-ui-direction/THIET_KE_KHUNG_VA_BAN_SOAN.md` §9 |
| Bộ màu và kiểu nút thật | `src/app/globals.css` (`--ui-*`, `.app-button-primary/-tonal/-secondary`) |
| Khung trang | `src/components/workspace/WorkspaceShell.tsx`, `WorkspaceMenu.tsx`, `WorkspaceRail.tsx` |
| Mẫu đầu trang, khung lọc, thẻ trạng thái | `src/components/workspace/ui.tsx` (`PageHeader`, `Panel`, `FilterBar`, `Tag`, `EmptyState`) |

**Những gì rút ra từ ExamCraft:**

1. **Khung:**
   - Menu trái rộng 256 px, gập lại còn 56 px; có logo, nút tạo chính, các nhóm có tiêu đề chữ hoa nhỏ, Thùng rác tách riêng, nút tròn thu gọn ở đáy.
   - Rail phải 56 px chứa avatar, các nút công cụ, nút sáng/tối ở đáy.
   - **Không có thanh trên cùng.**
   - Trên điện thoại: một thanh mỏng (logo và các nút của rail) cộng một hàng tab.
2. **Màu:**
   - Nền trắng `#ffffff`, nền phụ `#f1f3f4`, viền `#dadce0`, chữ `#202124` / `#5f6368`.
   - Theme tối: `#202124` / `#292a2d` / `#3c4043`.
   - **Nút chính** ban đầu là xanh Google `#1a73e8` (báo cáo 26/10), sau đó đổi sang **đen `#202124`**.
   - Trạng thái được chọn dùng nền **tonal** (xám nhạt `#e8eaed`).
3. **Hình khối:** nút bo 10 px, cao 40 px; khung bo 12 px; hộp thoại bo 16 px; thẻ trạng thái bo tròn hẳn.
4. **Chữ:** Noto Sans tự lưu trong dự án (đủ dấu tiếng Việt, chạy được khi không có mạng).
5. **Trang:**
   - Đầu trang gồm tiêu đề, một dòng giải thích, các nút bên phải, có gạch dưới.
   - Tiếp theo là khung lọc (ô tìm và các ô chọn), rồi bảng hoặc lưới.
   - Nội dung trải hết bề ngang, không bó vào một cột hẹp ở giữa.

---

## 2. Tri Hành hiện tại (sau đợt 5 mục) còn gì chưa hợp

| # | Vấn đề | Ví dụ |
|---|---|---|
| G1 | **Còn thanh trên cùng**, lại trùng chức năng | Nút **＋ Thêm** có ở cả thanh bên lẫn thanh trên; thanh trên còn tìm kiếm, chuông, sáng/tối, avatar |
| G2 | **Màu mè** | Thẻ làm quen nền xanh lá; dải vòng lặp tím và xanh lục; huy hiệu cam; chip màu "Hạn chót trong 24 giờ tới"; vòng số thứ tự xanh đặc; thanh tiến độ tím |
| G3 | **Nút xanh đặc chữ trắng ở khắp nơi** | Các nút như "＋ Thêm việc", "Đúc kết", "Ôn ngay" xuất hiện nhiều trên cùng một màn, nút nào cũng "hét" |
| G4 | **Nhiều emoji và biểu tượng trang trí** | 🎓 ở "Chờ đúc kết", 👥, 🔒, 📌, ✨ trong khung giao diện; biểu tượng có nền màu |
| G5 | **Bóng đổ và độ bo không đồng nhất** | Khung có bóng, khung không; bo 6/8/12 px lẫn lộn |
| G6 | **Trang cũ nhúng vào giữ kiểu riêng** | Kanban, Lịch, Kho tri thức, Báo cáo có đầu trang, màu và khoảng cách khác trang mới |
| G7 | **Khung chi tiết đè lên trang và làm tối nền** | Đang mở một việc thì không bấm sang việc khác được |

Điểm tốt có sẵn: bộ màu nền của Tri Hành **đã rất gần Google** (`#dadce0`, `#202124`, `#5f6368`, xanh `#1a73e8`). Vì vậy đổi phong cách chủ yếu là **bỏ bớt và gom lại**, không phải làm lại từ đầu.

---

## 3. Hướng đề xuất: khung "console" kiểu Firebase

### 3.1 Bố cục

```
┌──────────────┬──────────────────────────────────────────────────────┬────┐
│ ◧ Tri Hành   │ Việc                                  [Bảng] [＋ Thêm việc] │ (H)│ ← avatar / tài khoản
│              │ Mọi việc cần làm, xem theo danh sách, bảng hoặc lịch.  │────│
│ [＋ Thêm   C]│──────────────────────────────────────────────────────│ ⌕  │ ← tìm (Ctrl K)
│              │ ┌ Tìm việc…        ┐ [Mọi Không gian ▾] [Lọc ▾]       │ 🔔 │ ← thông báo (chấm đỏ)
│ ☀ Hôm nay    │ └─────────────────┘                                    │ ⏱  │ ← tập trung 25′
│ ✓ Việc       │ HÔM NAY VÀ MAI                                          │    │
│ ▤ Ghi chú    │ ┌──────────────────────────────────────────────────┐ │    │
│ ↻ Ôn tập   5 │ │ ○ Khởi tạo Prisma Schema…    Khẩn cấp   T2 02/11 │ │    │
│ ✦ Đúc kết  1 │ │ ○ Chạy cả hệ thống…          Cao        T3 03/11 │ │    │
│              │ └──────────────────────────────────────────────────┘ │    │
│ KHÔNG GIAN ＋│                                                        │    │
│ ▪ Đồ án tốt… │                                                        │    │
│ ▪ Học Docker │                                                        │    │
│──────────────│                                                        │    │
│ ⚙ Cài đặt  ‹ │                                                        │ ◐  │ ← sáng / tối
└──────────────┴──────────────────────────────────────────────────────┴────┘
   256 px (gập 56)                 nội dung trải hết bề ngang            56 px
```

- **Không có thanh trên cùng.** Tiêu đề trang nằm ngay trong vùng nội dung.
- **Menu trái** chỉ để **đi tới chỗ khác**:
  - logo;
  - nút **＋ Thêm** (nút chính duy nhất của ứng dụng);
  - 5 mục chính;
  - nhóm KHÔNG GIAN;
  - đáy là Cài đặt, nút Quản trị (chỉ admin) và nút tròn **‹** để gập.
- **Rail phải** chỉ chứa **công cụ và tài khoản**:
  - avatar (tên, email, Cài đặt, Đăng xuất);
  - Tìm (mở Ctrl+K);
  - Thông báo (chấm đỏ khi có tin mới; mở khung bên phải);
  - Tập trung (đồng hồ 25′; mở khung bên phải, chạy tiếp khi chuyển trang);
  - Trợ lý AI (chỉ hiện khi máy chủ bật AI);
  - đáy là Sáng/Tối.
- **Khung bên phải dùng chung** rộng 360–420 px, trượt ra từ rail. Thông báo, Tập trung và **chi tiết việc** đều mở ở đây.
  - Khung **không làm tối trang** và nội dung co lại, nên vẫn bấm được việc khác (giải quyết G7).
  - Trang ghi chú vẫn mở thành trang riêng.

### 3.2 Màu

Một màu nhấn xanh, còn lại là xám. Các giá trị theo hệ màu Material 3 của Google.

| Vai trò | Sáng | Tối | Dùng cho |
|---|---|---|---|
| Nền trang và thanh | `#ffffff` | `#1f1f1f` | toàn bộ khung |
| Nền phụ / di chuột | `#f1f3f4` | `#2a2b2e` | hàng khi di chuột, ô tìm, nút phụ khi di chuột |
| Viền | `#dadce0` | `#3c4043` | khung, bảng, ô nhập |
| Chữ chính / phụ | `#202124` / `#5f6368` | `#e3e3e3` / `#9aa0a6` | |
| **Xanh nhấn** | `#0b57d0` | `#a8c7fa` | liên kết, nút chữ, ô đang chọn, viền khi focus, thanh tiến độ |
| **Xanh nhạt (tonal)** | **`#d3e3fd` + chữ `#041e49`** | `#0842a0` + chữ `#d3e3fd` | **nút chính**, mục menu đang chọn, tab đang chọn |
| Xanh nhạt khi di chuột | khoảng `#c2d3ef` (phủ 8%) | khoảng `#1a4fa8` | |
| Lỗi / nguy hiểm | chữ `#b3261e` | `#f2b8b5` | chỉ dùng cho xoá và lỗi |
| Thành công | `#e6f4ea` + chữ `#137333` | `#0f291e` + `#81c995` | chỉ dùng cho "Đã xong" hoặc "Đang hoạt động" |
| Cảnh báo | chữ `#b06000` | `#fdd663` | chỉ dùng cho "Quá hạn" |

**Nút chính "xanh nhạt hơn":** nền `#d3e3fd`, chữ `#041e49`. Độ tương phản khoảng **12,6 : 1**, dễ đọc.
- Nếu muốn nút "nổi" hơn một chút: nền vẫn `#d3e3fd` nhưng chữ `#0b57d0` (tương phản khoảng 4,9 : 1, vẫn đạt chuẩn AA).

**Bỏ màu riêng của vòng lặp** (tím cho áp dụng, xanh lục cho đúc kết):
- thanh tiến độ dùng xanh nhấn;
- "đã đúc kết" dùng thẻ thành công;
- bản đồ tri thức vẫn giữ 2 màu đường vì đó là dữ liệu cần phân biệt, không phải trang trí.

### 3.3 Nút và thành phần

| Loại | Hình | Dùng khi |
|---|---|---|
| **Nút chính (tonal)** | nền `#d3e3fd`, chữ `#041e49`, bo 10 px, cao 40 px, chữ đậm vừa (500) | **tối đa 1 nút trên mỗi màn hoặc mỗi hộp thoại**: ＋ Thêm, Lưu bài học, Ôn ngay |
| Nút viền | nền trắng, viền `#dadce0`, chữ `#202124` | các thao tác phụ: Lọc, Xuất, Huỷ thao tác dài |
| Nút chữ | không viền, chữ `#0b57d0` | "Xem tất cả", "Bỏ qua", "Huỷ" trong hộp thoại |
| Nút biểu tượng | 40×40, bo 12 px, biểu tượng xám `#5f6368`, khi di chuột nền `#f1f3f4` | rail, menu `⋯` |
| Nút nguy hiểm | chữ `#b3261e` (nút viền hoặc nút chữ) | Xoá, Rời nhóm |
| Mục menu | cao 40 px, bo 8 px; đang chọn thì nền tonal và chữ đậm | menu trái, tab |
| Chuyển cách xem | nút phân đoạn: nền `#f1f3f4`, mục chọn nền trắng (giữ như hiện nay) | Danh sách / Bảng / Lịch |
| Thẻ trạng thái | bo tròn hẳn, chữ 11–12 px, **xám** mặc định; chỉ "đã xong / đang làm / quá hạn" có màu | |
| Khung (Panel) | trắng, viền 1 px `#dadce0`, bo 12 px, **không bóng** | danh sách, thẻ |
| Hộp thoại | bo 16 px, nút ở góc phải dưới: [Huỷ (nút chữ)] [Nút chính] | |
| Thông báo nhỏ (toast) | kiểu **snackbar** Google: nền `#313033`, chữ trắng, nút "Hoàn tác" màu `#a8c7fa`, ở góc trái dưới | |
| Ô nhập | cao 40 px, bo 10 px, viền `#dadce0`; khi focus viền `#0b57d0` dày 2 px | |

### 3.4 Chữ, biểu tượng, khoảng cách

- **Phông chữ:** đề xuất đổi sang **Noto Sans**, giống ExamCraft, là phông của Google và đủ dấu tiếng Việt. Be Vietnam Pro hiện dùng cũng đẹp nhưng mang dáng "startup" hơn là "Google". (Xem câu hỏi 2.)
- **Cỡ chữ:**

  | Thành phần | Cỡ / độ đậm |
  |---|---|
  | Tiêu đề trang | 22 px, đậm 600 |
  | Tiêu đề khung | 15–16 px, đậm 600 |
  | Chữ thường | 14 px |
  | Chữ phụ | 12–13 px |
  | Tiêu đề nhóm menu | 11 px, chữ hoa, giãn chữ |

- **Biểu tượng:** nét mảnh (bộ lucide đang dùng), cỡ 16–18 px, màu xám.
  - **Chỉ dùng** ở menu, rail, nút biểu tượng và ô trạng thái trống.
  - **Bỏ hết emoji** trong khung giao diện (🎓 👥 📌 ✨ 🔒 💡…).
  - Emoji của Không gian là do người dùng tự chọn nên **vẫn giữ**, nhưng chỉ hiện nhỏ ở menu trái và đầu trang Không gian.
- **Khoảng cách:** bậc 4/8 px; lề nội dung 24 px (máy tính) và 16 px (điện thoại); hàng danh sách cao 44 px.
- **Chuyển động:** chỉ dùng chuyển tiếp 150 ms cho màu và độ rộng; không có hiệu ứng trang trí.

### 3.5 Khuôn trang (trang nào cũng giống nhau)

```
Tiêu đề trang                                       [nút phụ] [Nút chính]
Một dòng giải thích ngắn
────────────────────────────────────────────────────────────────────────── ← gạch dưới
[ Danh sách | Bảng | Lịch ]
┌ Khung lọc: ô tìm · Không gian ▾ · Lọc ▾ ──────────────────────────────┐
└──────────────────────────────────────────────────────────────────────┘
┌ Nội dung: bảng / danh sách / lưới (khung trắng, viền mảnh) ───────────┐
└──────────────────────────────────────────────────────────────────────┘
```

Có sẵn các thành phần dùng chung: `PageHeader`, `Panel`, `FilterBar`, `Tag`, `EmptyState`, giống bộ `ui.tsx` của ExamCraft. Các trang cũ đang nhúng (Kanban, Lịch, Kho tri thức, Báo cáo, Nhật ký, Ôn tập) được đưa về cùng khuôn này.

### 3.6 Áp dụng cho từng màn

| Màn | Thay đổi chính |
|---|---|
| **Hôm nay** | Đầu trang chỉ còn "Hôm nay · Chủ nhật, 01/11". Thẻ làm quen nền xanh lá đổi thành **khung xám có nút đóng** (hoặc chuyển vào "Trợ giúp" ở rail). Lý do của từng việc hiện bằng chữ xám ("hạn trong 24 giờ · khẩn cấp") thay chip xanh. Số thứ tự bỏ vòng xanh đặc. Khối Chờ đúc kết, Ôn tập, Đang áp dụng là các khung trắng, mỗi khối có **một** nút tonal |
| **Việc** | Thêm khung lọc (tìm, Không gian, Được giao cho tôi, **Chưa xếp**). Danh sách hiện như bảng nhẹ với các cột Việc · Ưu tiên · Hạn · Không gian. Bảng (Kanban): cột nền `#f1f3f4`, thẻ trắng, **bỏ nút thùng rác đỏ trên từng thẻ** (chuyển vào `⋯`) |
| **Ghi chú** | Có hai cách xem **Lưới / Danh sách** như "Kho đề" của ExamCraft. Danh sách gồm các cột: Tiêu đề · Không gian · Áp dụng · Bài học · Thẻ ôn · Sửa lúc |
| **Trang ghi chú** | Kiểu Google Docs: một thanh tài liệu (tiêu đề, "● Đã lưu", `⋯`); thân là tờ giấy trắng; cột phải "Vòng Tri–Hành" là các khung xám nhạt |
| **Chi tiết việc** | Mở trong **khung bên phải không làm tối trang** (360–420 px). Các thuộc tính hiện dạng hàng "nhãn: giá trị" bấm để sửa, tự lưu |
| **Đúc kết / Ôn tập / Không gian / Cài đặt** | Theo khuôn §3.5; bỏ ô số nền màu, bỏ biểu tượng có nền màu |
| **Đăng nhập / Đăng ký** | Một khung trắng giữa trang, logo đơn sắc, nút tonal |
| **Điện thoại** | Thanh mỏng trên (logo và các nút rail thu nhỏ) cộng **thanh tab dưới** `Hôm nay · Việc · ＋ · Ghi chú · Đúc kết` (giữ cái đang có, hợp ngón cái hơn hàng tab trên của ExamCraft). Khung bên phải mở thành **tấm trượt từ dưới lên** |

---

## 4. Cách làm (khi được duyệt)

| Bước | Nội dung | Ngày |
|---|---|---|
| 1 | **Đổi bộ màu dùng chung** (`globals.css`): gán lại các biến cũ `--primary-blue`, `--surface`… theo bảng §3.2; thêm vai trò tonal; nút chính chuyển sang tonal; bỏ bóng đổ; thống nhất độ bo. Mọi trang, kể cả trang cũ, đổi theo ngay. Đổi phông nếu chọn Noto Sans | 0,5 |
| 2 | **Khung mới:** bỏ `Header` (thanh trên); menu trái gập được (nhớ trạng thái); rail phải; khung bên phải dùng chung (Thông báo, Tập trung); thanh mỏng trên điện thoại | 1 |
| 3 | **Thành phần khuôn trang** (`PageHeader`, `Panel`, `FilterBar`, `Tag`, `EmptyState`) và áp vào 5 trang chính, trang Không gian, Cài đặt | 1,5 |
| 4 | **Dọn trang cũ đang nhúng** (Kanban, Lịch, Kho tri thức, Báo cáo, Nhật ký, Ôn tập): bỏ màu và emoji trang trí, đưa về khuôn chung. Chuyển chi tiết việc sang khung bên phải | 1,5 |
| 5 | Hộp thoại, snackbar, ô nhập, trang đăng nhập; chụp ảnh sáng/tối/điện thoại để so trước–sau; cập nhật Playwright và spec/09 | 0,5 |
| | **Tổng** | **~5 ngày** |

Không đụng CSDL hay API. Các test giao diện hiện có tìm phần tử theo **tên và vai trò**, không theo màu, nên phần lớn vẫn chạy được. Chỉ cần sửa các test có dùng thanh trên cũ.

---

## 5. Cần bạn quyết định

1. **Kiểu nút chính "xanh nhạt hơn":**
   - **(A) Tonal:** nền `#d3e3fd`, chữ xanh đậm `#041e49`. Đây là kiểu nút "Soạn thư" của Gmail. **Tôi khuyên chọn cái này.**
   - (B) Vẫn là nút xanh đặc chữ trắng nhưng nhạt hơn, nền `#4c8df6`.
2. **Phông chữ:**
   - **Noto Sans**, giống ExamCraft và đúng chất Google. **Tôi khuyên chọn cái này.**
   - Hoặc giữ Be Vietnam Pro vừa đổi.
3. **Rail phải gồm:** Tài khoản · Tìm · Thông báo · Tập trung · Trợ lý AI (khi bật) · Sáng/Tối. Bạn muốn thêm hay bớt gì không?
4. **Chi tiết việc** mở ở **khung bên phải không làm tối trang** (khuyên chọn), hay giữ kiểu ngăn kéo làm tối như hiện nay?
5. **Điện thoại:** giữ **thanh tab dưới có ＋** (khuyên chọn), hay làm giống ExamCraft là một hàng tab ở trên?

Nếu muốn nhìn trước bằng hình, tôi có thể dựng một bản mẫu HTML riêng trong `design/prototype/`, không đụng mã ứng dụng, giống lần trước.
