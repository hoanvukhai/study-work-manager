# 01 — Tầm nhìn và nguyên tắc

> **Cập nhật 24/11 (QD-76):** không còn «mô tả»; chữ ghi cho một việc viết thành ghi chú, các bước của việc ở cột `steps`. Chỗ nào dưới đây nói `description` của việc thì đọc theo đó.

> Tài liệu gốc của bộ đặc tả. Mọi file khác dựa trên các khái niệm ở đây.

---

## 1. Tên và định vị

| | |
|---|---|
| **Tên đề tài (chính thức, giữ nguyên)** | Hệ thống quản lý học tập và công việc cá nhân |
| **Tên sản phẩm** | **Tri Hành** (知行) |
| **Khẩu hiệu** | *Biết để làm, làm để biết.* |
| **Câu định vị** (dùng cho README, Chương 1, slide mở đầu) | Tri Hành là hệ thống quản lý học tập và công việc cá nhân, nối **việc cần làm** và **kiến thức** thành một vòng: kiến thức được chia thành việc để thực hành, việc làm xong được đúc kết lại thành kiến thức, và kiến thức được ôn đúng lúc sắp cần dùng. |

**Vì sao là "Tri Hành":** lấy từ tư tưởng *tri hành hợp nhất* (biết và làm là một) của Vương Dương Minh, gần với câu quen thuộc *"học đi đôi với hành"*. "Tri" ứng với Ghi chú, Tài liệu, thẻ ôn và bản đồ tri thức. "Hành" ứng với Việc, Sự kiện, Kanban và Lịch.

**Tên đề tài không đổi** vì đã đăng ký, và cụm "học tập và công việc" đã chứa sẵn hai vế của vòng lặp. Tên sản phẩm chỉ xuất hiện ở:
- Giao diện, qua một hằng số duy nhất `APP_NAME` trong `frontend/lib/brand.ts` (xem [05 §1](05_Giao_Dien.md)).
- `README.md`, slide bảo vệ, mục "Giới thiệu sản phẩm" trong báo cáo.

Không đổi tên repo, thư mục hay tên trong mã. Muốn đổi tên sau này thì chỉ sửa hằng số và README.

> Việc của bạn trước khi in báo cáo: tra nhanh Google và kho ứng dụng xem tên "Tri Hành" có trùng sản phẩm nào không.

---

## 2. Vấn đề cần giải quyết

Viết mềm, không nói quá khi đưa vào báo cáo:

1. **Ứng dụng quản lý công việc** (Todoist, Trello…) giúp làm xong việc, nhưng khi việc đã xong thì kinh nghiệm thu được (lỗi gặp phải, cách sửa, tài liệu tìm được) **hiếm khi quay lại thành kiến thức** để dùng lần sau.
2. **Ứng dụng ghi chú** (Notion, Obsidian…) lưu kiến thức rất tốt, nhưng kiến thức thường **nằm yên**, ít khi được chia thành bước làm cụ thể.
3. **Ứng dụng ôn tập** (Anki…) giúp nhớ lâu, nhưng thẻ ôn **tách rời khỏi việc thực tế**: không biết thẻ nào sắp cần dùng cho việc nào.
4. Dùng nhiều ứng dụng cùng lúc thì ba mảng trên **không nối được với nhau**.

**Ví dụ thật từ chính đồ án này (31/10/2026):** việc *"Sửa lỗi backend không chạy khi build"* làm mất gần một buổi. Nguyên nhân là plugin Swagger sinh đường dẫn tuyệt đối khi kiểu dữ liệu là `X | null`. Trong ứng dụng việc thông thường, tick "xong" là hết, và lần sau gặp lại lỗi này sẽ phải tìm lại từ đầu. Trong Tri Hành, bài học đó được ghi vào ghi chú "NestJS", trở thành thẻ ôn, và được nhắc lại khi sắp làm việc liên quan.

---

## 3. Vòng Tri–Hành

```
                  ① ÁP DỤNG — tạo việc từ ghi chú
        ┌───────────────────────────────────────────────┐
        │                                               ▼
  ┌────────────┐                                  ┌────────────┐
  │    TRI     │                                  │    HÀNH    │
  │  Ghi chú   │                                  │  Việc      │
  │  Tài liệu  │                                  │  Sự kiện   │
  └────────────┘                                  └────────────┘
     ▲      │                                        │      ▲
     │      │ ③ GHI NHỚ — thẻ ôn SM-2 từ "Hỏi :: Đáp" │      │
     │      ▼                                        │      │
     │  ┌────────────┐  ④ GỢI NHỚ ĐÚNG LÚC           │      │
     │  │    NHỚ     │ ──────────────────────────────┼──────┘
     │  │  Thẻ ôn    │  ôn ghi chú trước việc sắp hạn │
     │  └────────────┘                               │
     └───────────────────────────────────────────────┘
                  ② ĐÚC KẾT — bài học khi xong việc
```

| Mũi tên | Hiểu đơn giản | Trạng thái trước spec | Đặc tả |
|---|---|---|---|
| ① **Áp dụng** (Tri → Hành) | Đang đọc ghi chú "NestJS", bôi đen "Viết module Auth" rồi bấm Tạo việc. Ghi chú vẫn giữ, việc nhớ mình sinh ra từ đâu. | Một phần: có "Chuyển loại" nhưng ghi chú biến mất vì nó đổi thành việc | [03 L2](03_Vong_Lap_Loi.md#l2--áp-dụng-tạo-việc-từ-ghi-chú-tri--hành) |
| ② **Đúc kết** (Hành → Tri) | Xong việc thì hệ thống hỏi "Bạn rút ra gì?" và ghi bài học vào chính ghi chú đã sinh ra việc. | **Chưa có** (lỗ hổng chính) | [03 L1](03_Vong_Lap_Loi.md#l1--đúc-kết-hành--tri) |
| ③ **Ghi nhớ** (Tri → Nhớ) | Dòng `Câu hỏi :: Trả lời` trong ghi chú thành thẻ ôn SM-2 | Đã có | Giữ nguyên, bài học ở ② cũng sinh thẻ |
| ④ **Gợi nhớ đúng lúc** (Nhớ → Hành) | Việc sắp hạn thì ưu tiên ôn ghi chú liên quan, có nút "Ôn nhanh trước khi làm" | Đã có phần ưu tiên ôn; liên kết mới tự được dùng vì hàm không lọc theo loại liên kết | [03 L5](03_Vong_Lap_Loi.md#l5--ôn-nhanh-trước-khi-làm-nhớ--hành) |

**Ba trụ cũ không mất đi mà trở thành ba chặng của một vòng:** Kế hoạch là *Hành*, Tri thức là *Tri*, Học tập (SM-2, Pomodoro) là *Nhớ*. Mọi tính năng đã làm vẫn có chỗ trong câu chuyện mới.

**Đối chiếu với chu trình học qua trải nghiệm của Kolb (1984):**

| Giai đoạn Kolb | Trong Tri Hành |
|---|---|
| Trải nghiệm cụ thể (Concrete Experience) | Làm Việc, tham dự Sự kiện, đọc Tài liệu |
| Quan sát, phản tư (Reflective Observation) | ② Đúc kết: "Bạn rút ra gì?" |
| Khái quát hoá (Abstract Conceptualization) | Bài học nằm trong Ghi chú, nối `[[ ]]`, thành thẻ ôn ③ |
| Thử nghiệm chủ động (Active Experimentation) | ① Áp dụng: tạo việc mới từ ghi chú |

---

## 4. Thuật ngữ

| Từ trong spec / giao diện | Mã | Nghĩa |
|---|---|---|
| Mục | `Object` | Một thẻ dữ liệu: Việc, Ghi chú, Sự kiện hoặc Tài liệu |
| Việc / Ghi chú / Sự kiện / Tài liệu | `TASK` / `NOTE` / `EVENT` / `REFERENCE` | Bốn loại mục (giữ như cũ) |
| Không gian | `Space` | Ngữ cảnh do người dùng tự tạo; một mục nằm được ở nhiều Không gian |
| **Mục trải nghiệm** | — | Mục có thể rút ra bài học: `TASK`, `EVENT`, `REFERENCE` |
| **Mục tri thức** | — | Mục chứa bài học: chỉ `NOTE`. `REFERENCE` có thể là nguồn để tạo việc. |
| **Đúc kết** | `Reflection` | Hành động ghi lại điều rút ra từ một mục trải nghiệm (hoặc chọn bỏ qua) |
| **Bài học** | lesson entry | Một đoạn văn bản do đúc kết sinh ra, nằm trong mục "Bài học thực hành" của một Ghi chú |
| **Ghi chú gốc** | source note | Ghi chú đã sinh ra mục (qua liên kết `SPAWNED_FROM`) |
| **Ghi chú đích** | target note | Ghi chú nhận bài học |
| **Hàng chờ đúc kết** | pending queue | Các mục đáng đúc kết, đã xong trong 30 ngày, chưa được đúc kết hay bỏ qua |
| **Đáng đúc kết** | eligible | Mục thoả luật ở [03 L1.2](03_Vong_Lap_Loi.md#l12-luật-đáng-đúc-kết--evaluatereflection) |
| Liên kết "Sinh từ" | `SPAWNED_FROM` | Việc/Sự kiện → Ghi chú/Tài liệu đã sinh ra nó |
| Liên kết "Rút ra từ" | `LEARNED_FROM` | Ghi chú → Việc/Sự kiện/Tài liệu mà nó rút bài học ra |
| Đoạn trích | `label` của liên kết | Câu gốc trong ghi chú đã dùng để tạo việc (tối đa 300 ký tự) |
| **Tiến độ áp dụng** | applied | Trong số việc sinh từ một ghi chú, đã xong bao nhiêu |
| Lăng kính Làm / Học | lens `DO` / `LEARN` | Bộ lọc trong Không gian: Làm = Việc + Sự kiện, Học = Ghi chú + Tài liệu |

---

## 5. Nguyên tắc thiết kế

| Mã | Nguyên tắc | Hệ quả khi code |
|---|---|---|
| P1 | **Không phá cái đã có** | Không sửa `CHECK` cũ; 235 test cũ phải xanh; API cũ chỉ thêm trường, không đổi hình dạng |
| P2 | **Tách trải nghiệm và tri thức** | Việc có lúc kết thúc, còn kiến thức sống lâu và dùng cho nhiều việc. Bài học vì vậy nằm trong Ghi chú, không nằm trong Việc (QD-19, QD-20). |
| P3 | **Một cơ chế nối chung** | Mọi nối kết là `ObjectRelation`, nên bản đồ, backlink và ôn theo ngữ cảnh dùng lại được ngay |
| P4 | **Hỏi ít mà đúng lúc** | Chỉ hỏi khi đáng hỏi; luôn có Bỏ qua và Để sau; không bao giờ chặn thao tác; Kanban chỉ hiện toast |
| P5 | **Giải thích được** | Mọi lời nhắc kèm lý do (giống "Hôm nay làm gì?") |
| P6 | **Luật ở máy chủ, viết thành hàm thuần** | `reflect-rules.ts`, `lesson.ts`, `spawn-text.ts`, `loop-metrics.ts` đều có unit test |
| P7 | **Người dùng làm chủ** | Không tự sửa nội dung người dùng ngoài thao tác họ bấm; AI chỉ đề xuất (QD-13) |
| P8 | **Riêng tư** | Admin chỉ thấy số đếm; nội dung bài học không vào log hay thông báo |
| P9 | **Giờ Việt Nam** | Mọi mốc ngày/tuần dùng `common/timezone.ts` |

---

## 6. Phạm vi

**Trong phạm vi (làm theo thứ tự):**
1. Lõi L1–L8 ([03](03_Vong_Lap_Loi.md)).
2. Mở rộng bậc A: rẻ và đúng câu chuyện ([06 §A](06_Mo_Rong.md)).
3. Mở rộng bậc B: làm dần ([06 §B](06_Mo_Rong.md)).
4. Mở rộng bậc C, gồm cả cộng tác nhóm: làm sau cùng nếu còn thời gian ([06 §C](06_Mo_Rong.md)).

**Không làm:**
- Gộp Việc và Ghi chú thành "thẻ hai mặt" (QD-19).
- Đổi tên đề tài (QD-22).
- Đo kiểu "ghi chú không sinh ra việc nào" (QD-24).
- Ứng dụng di động gốc (native), thanh toán, chợ mẫu.

---

## 7. Quyết định thiết kế mới (nối tiếp `plan/02`)

### QD-18 — Trục kể chính là vòng Tri–Hành ✅
"Một Object, ba góc nhìn" (QD-10) **giữ làm nền kỹ thuật**: nhờ cùng một mô hình mục và liên kết mới nối được vòng. Câu chuyện chính khi bảo vệ chuyển thành vòng lặp. Lý do: "gom 3 ứng dụng vào một" dễ bị hỏi "vậy khác gì dùng 3 app cạnh nhau?", còn vòng lặp thì trả lời được: các phần *nuôi lẫn nhau*.

### QD-19 — Không gộp Việc và Ghi chú thành "thẻ hai mặt" ✅
- Gộp sẽ phá các `CHECK` theo loại (`objects_status_only_task`, `objects_estimate_only_task`…) và nhiều test.
- Lý do chính: nếu bài học nằm trong Việc thì khi Việc bị lưu trữ, bài học bị lưu trữ theo. Đó lại đúng là vấn đề cần giải quyết.
- Việc đã có `description` (Markdown, `[[ ]]`) nên vẫn ghi chép được trong lúc làm. Phần đúc kết mới chuyển sang Ghi chú.

### QD-20 — Bài học ghi vào Ghi chú, mặc định là ghi chú gốc ✅
- Khi xong việc, bài học được **chèn vào ghi chú gốc** (nếu có) trong mục "Bài học thực hành". Có thể chọn ghi chú khác hoặc tạo ghi chú mới.
- Lý do: kiến thức dồn về một chỗ thay vì vỡ thành hàng trăm ghi chú lẻ. Ghi chú vừa có lý thuyết vừa có kinh nghiệm thực tế (tinh thần "evergreen notes").
- Hệ thống lưu thêm **bảng `reflections`** (nhật ký đúc kết) và **liên kết `LEARNED_FROM`** (cạnh trên bản đồ).

### QD-21 — Trạng thái "đã đúc kết / bỏ qua" lấy từ bảng `reflections` ✅
- Không dùng cột `is_distilled`.
- Không dùng `metadata`, vì client gửi `metadata` là ghi đè cả khối và khó truy vấn.
- Một mục **đã có ít nhất một bản ghi đúc kết** (kể cả "bỏ qua") thì không bị hỏi tự động nữa.

### QD-22 — Tên sản phẩm "Tri Hành", giữ tên đề tài ✅
Xem §1.

### QD-23 — Cộng tác nhóm (thay QD-14): có làm, xếp cuối ✅
Đặc tả ở [06 C1](06_Mo_Rong.md). Thiết kế theo nguyên tắc **không phá mô hình cá nhân**: Không gian riêng vẫn riêng; chỉ Không gian được chia sẻ mới có thành viên. Nếu không kịp thì đưa vào Chương 5.

### QD-24 — Chỉ số vòng lặp chỉ đo theo hướng tích cực ✅
Đo tỉ lệ đúc kết, số bài học, số việc sinh từ ghi chú. **Không** đo "ghi chú không sinh việc nào", vì nhiều ghi chú vốn chỉ để tra cứu và đếm như vậy dễ bị hiểu nhầm là lỗi của người dùng.

### QD-25 — Tổ chức kiểu Firebase: Không gian ở ngoài, hai module bên trong (02/11) ✅
Người dùng tạo Không gian. Trong mỗi Không gian có hai nhóm chức năng là Công việc và Học tập, bật tắt theo nhu cầu. Đây là QD-03 hiện thành menu. Đã cân nhắc và bỏ hướng hai khu Học/Làm riêng có nút chuyển: mỗi mục phải chọn một bên, Hôm nay và lịch bị tách, cần thêm khái niệm "đẩy", và đo trên mã thì nền tảng chung chiếm khoảng 70% backend, riêng học tập 9%. Module chỉ là nhóm trong menu, không có cột dữ liệu. Chi tiết ở [10](10_Khong_Gian_Hai_Module.md).

### QD-26 — Một Không gian chứa được nhiều Môn học (02/11) ✅
> Đã thay bằng QD-30 (08/11/2026): cụm môn học bị gỡ.
Môn học là thực thể riêng (`courses`), thuộc đúng một Không gian. Mỗi mục thuộc tối đa một môn (`objects.course_id`). Không dùng không gian lồng nhau, để phần quyền và lọc theo không gian giữ nguyên. Đổi lại phải có thêm tầng chọn môn.

### QD-27 — Chia sẻ theo Không gian, chưa có quyền theo môn (02/11) ✅
Chia sẻ một Không gian là cho quyền trên toàn bộ không gian đó, kể cả điểm và lịch học. Muốn tách thì tạo Không gian khác. Quyền theo từng môn đưa vào hướng phát triển.

### QD-28 — Phạm vi xem nằm trên đường dẫn, mặc định Tất cả (02/11) ✅
`?space=` và `?course=`. Mở app mới luôn về Tất cả, tải lại thì giữ. Khác Firebase ở chỗ có "Tất cả", vì Hôm nay phải xem được mọi thứ.

### QD-29 — Buổi học là từng Sự kiện tạo sẵn, không dùng luật lặp (02/11) ✅
> Đã thay bằng QD-30 (08/11/2026): cụm môn học bị gỡ.
Lịch, thông báo, xuất `.ics` và gắn ghi chú từng buổi chạy được mà không phải sửa. Đổi lại phải chặn buổi học khỏi hàng chờ đúc kết, nhắc lịch mặc định và kết quả tìm kiếm.

---

## 8. Những gì spec này thay thế trong tài liệu cũ

Danh sách đầy đủ ở [08 §4](08_Lo_Trinh_Va_Tai_Lieu.md#4-sửa-tài-liệu-và-báo-cáo-sau-khi-code). Tóm tắt:

| Tài liệu cũ | Nói gì | Theo spec |
|---|---|---|
| README, `docs/01`, `docs/12` | "Todoist + Anki + Obsidian" là điểm chính | Vòng Tri–Hành là điểm chính; so sánh với các app đặt xuống dưới |
| `docs/02` | FR theo 3 trụ riêng | Thêm nhóm FR-LOOP-01…18 |
| `docs/05`, `docs/06` | 4 loại liên kết, 12 bảng | 6 loại liên kết, 13 bảng (thêm `reflections`) |
| `docs/08` | Trang Space lọc `Tất cả / Task / Note` | Lăng kính `Tất cả / Làm / Học`; Sidebar nhóm Làm / Học / Đúc kết |
| `plan/02` QD-14 | Cộng tác nhóm chưa quyết | QD-23: có làm, xếp cuối |

---

## 9. Cơ sở lý thuyết (dùng cho Chương 2)

> Kiểm tra lại thông tin xuất bản của từng nguồn trước khi đưa vào danh mục tài liệu tham khảo.

| Nguồn | Hỗ trợ cho phần nào |
|---|---|
| Kolb, D. A. (1984). *Experiential Learning: Experience as the Source of Learning and Development.* Prentice-Hall. | Khung lý thuyết của cả vòng lặp |
| Schön, D. A. (1983). *The Reflective Practitioner.* Basic Books. | Đúc kết **trong lúc làm** (thủ công) và **sau khi làm** (tự hỏi khi xong) |
| Rolfe, G., Freshwater, D., Jasper, M. (2001). *Critical Reflection for Nursing and the Helping Professions.* Palgrave. Mô hình "What? So what? Now what?" | Ba câu gợi ý trong khung đúc kết ([05 §4](05_Giao_Dien.md)) |
| Di Stefano, G., Gino, F., Pisano, G., Staats, B. *Making Experience Count: The Role of Reflection in Individual Learning.* Harvard Business School Working Paper 14-093. | Bằng chứng thực nghiệm: dành ít phút nhìn lại giúp làm tốt hơn (**kiểm tra kỹ trước khi trích số liệu**) |
| Gollwitzer, P. M. (1999). Implementation intentions: Strong effects of simple plans. *American Psychologist*, 54(7), 493–503. | ① Áp dụng: biến ý định thành việc cụ thể, có hạn |
| Ebbinghaus, H. (1885). *Über das Gedächtnis.*; Cepeda, N. J. et al. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin*, 132(3). | ③ Ôn tập ngắt quãng |
| Roediger, H. L., Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science*, 17(3). | Ôn bằng thẻ hỏi–đáp (gợi nhớ chủ động) |
| Woźniak, P. A. (1990). *Optimization of learning* (thuật toán SM-2). | Thuật toán ôn tập đã cài |
| Allen, D. (2001). *Getting Things Done.* Viking. | Đúc kết cuối tuần (Weekly Review) |
| Ahrens, S. (2017). *How to Take Smart Notes.* | Ghi chú tích luỹ, liên kết; lý do dồn bài học vào ghi chú có sẵn |
| Brooke, J. (1996). SUS: A "quick and dirty" usability scale. | Khảo sát người dùng ([07 §5](07_Kiem_Thu_Va_Danh_Gia.md)) |

**Bảng so sánh với ứng dụng hiện có.** Đây là bản nháp: **tự mở từng app kiểm chứng từng ô** trước khi đưa vào báo cáo, và ghi ngày kiểm tra.

| Tiêu chí | Todoist | Notion | Obsidian (+ plugin) | Anki | RemNote | Capacities / Anytype | Sunsama | **Tri Hành** |
|---|---|---|---|---|---|---|---|---|
| Việc có trạng thái, hạn, phụ thuộc | Có | Có (database) | Một phần (plugin Tasks) | Không | Một phần | Có | Có | Có |
| Ghi chú + liên kết `[[ ]]` | Không | Có | Có | Không | Có | Có | Một phần | Có |
| Ôn tập ngắt quãng | Không | Không | Plugin | Có | Có (cú pháp `::`) | Không | Không | Có (SM-2) |
| Tạo việc từ ghi chú mà vẫn giữ liên kết nguồn | Không | Một phần | Việc nằm trong ghi chú | Không | Một phần | Một phần | Không | Có, kèm đoạn trích |
| **Nhắc đúc kết khi xong việc, ghi vào ghi chú** | Không | Không | Không | Không | Không | Không | Một phần (nhìn lại cuối ngày) | **Có** |
| **Ôn ghi chú trước việc sắp làm** | Không | Không | Không | Không | Không | Không | Không | **Có** |

Câu kết luận an toàn cho báo cáo: *"Phần lớn ứng dụng làm tốt từng mảng riêng; rất ít ứng dụng lấy vòng Làm → Đúc kết → Ôn → Làm làm cơ chế trung tâm. Tri Hành kế thừa cú pháp phổ biến (`[[ ]]`, `::`) và tập trung vào việc nối các mảng thành vòng."*
