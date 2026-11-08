# 15 — Hướng dẫn kiểm thử (tự động và thủ công)

> Mục đích: để bạn (và Gemini) kiểm tra hệ thống theo đúng thứ tự, biết **cái gì máy đã kiểm, cái gì mắt người mới kiểm được**, và ghi lỗi gọn vào `plan/01_Hien_Trang.md`.
> Số liệu test tự động: xem [10_Testing.md](10_Testing.md) (sinh từ kết quả chạy thật).

---

## 1. Chuẩn bị môi trường

```bash
# 1) CSDL (Docker)
docker compose up -d

# 2) Backend  → http://localhost:3001   (Swagger: /api/docs)
cd backend
npx prisma migrate reset --force      # xoá sạch CSDL dev, áp toàn bộ migration, nạp dữ liệu mẫu
npm run start:dev                     # hoặc: npx nest build && node dist/main.js  (bản build thật)

# 3) Frontend → http://localhost:3000
cd ../frontend
npm run dev
```

**Tài khoản mẫu:** `demo@example.com / Password123!` · quản trị `admin@example.com / Admin12345!`.

**Dữ liệu mẫu có sẵn để kiểm vòng lặp** (nạp bởi seed, dùng giờ tương đối nên luôn "mới"):
- Không gian **Học Docker** 🐳 (đã bật *Nhắc đúc kết*): ghi chú *Docker cơ bản* (3 dòng `- [ ]`, 2 thẻ ôn, 1 bài học), việc *Cài Docker Desktop* (xong, **đã đúc kết**), *Viết Dockerfile cho backend* (xong hôm qua, **chưa đúc kết** → nằm trong hàng chờ), *Chạy cả hệ thống bằng docker compose* (hạn 2 ngày tới, sinh từ ghi chú → có thẻ **Ôn nhanh**).
- Không gian **Đồ án tốt nghiệp**: sự kiện *Họp GVHD* (hôm qua, đã đúc kết vào ghi chú *Góp ý của thầy*), việc *Vẽ lại ERD* (sinh từ ghi chú đó).

> ⚠️ Chạy `migrate reset` **xoá sạch** dữ liệu dev. Chỉ làm trên máy phát triển.

---

## 2. Kiểm thử tự động (máy làm)

```bash
cd backend
npm test                 # unit test: 224 — hàm thuần, không cần CSDL
npm run test:e2e         # API trên PostgreSQL thật: 273 (2 ca `reports` tuần trước có thể đỏ vào đầu tuần, phụ thuộc ngày chạy) — cần `docker compose up -d`
npm run build && npm run check:build   # build thật + dựng Swagger từ dist/ (bắt lỗi plugin mà test không thấy)
npx tsc --noEmit         # kiểm tra kiểu (cả backend và frontend)
cd ../frontend && npx next build    # bản production: bắt lỗi kiểu + lint
# Giao diện (cần backend chạy với THROTTLE_AUTH_LIMIT=1000 và `next start`; chỉ chạy MỘT tiến trình next):
npx playwright test      # 24 kịch bản P1–P24
```
Kỳ vọng: tất cả đạt, 0 lỗi. Chạy sau **mỗi** thay đổi. *(Bài học 31/10: test xanh vẫn có thể có lỗi chỉ lộ khi chạy bản build — luôn chạy thật `node dist/main.js` và mở `/api/docs` ít nhất một lần sau khi sửa DTO.)*

Máy **đã** kiểm: luật "đáng đúc kết" (18 ví dụ), chèn/gỡ bài học, hoàn tác, hàng chờ, tạo việc từ ghi chú, ma trận liên kết, báo cáo và ranh giới tuần giờ VN, nhắc đúc kết, Admin không lộ nội dung, xuất dữ liệu, tạo hàng loạt, Kho tri thức, xuất Markdown, Kanban giữ thứ tự, phân tích câu thêm nhanh, cách ly dữ liệu giữa người dùng.

Máy **chưa** kiểm được (cần mắt người, xem mục 3): bố cục, màu sáng/tối, điện thoại, thao tác kéo/bôi đen, độ "dễ chịu" của khung hỏi.

---

## 3. Kiểm thử thủ công — danh sách việc

Ký hiệu cột **Đã xem?**: ✅ = người viết đã tự xem trên trình duyệt (cỡ 800×600, giao diện tối); ⬜ = **chưa ai xem bằng mắt**, cần bạn kiểm.

> **Lưu ý (02/11/2026):** các mục M-01…M-69 bên dưới viết theo menu cũ (Tổng quan, Kanban, Hộp nhận, Kho tri thức…). Đối chiếu tên mới ở đầu [14_Huong_Dan_Su_Dung.md](14_Huong_Dan_Su_Dung.md). Phần mới của đợt Không gian và hai module nằm ở **3.4 (M-70…M-95)**. Dữ liệu mẫu có thêm Không gian **Đại học** (2 môn: Cơ sở dữ liệu, Toán rời rạc) và, ở **Đồ án tốt nghiệp**, một mốc và một mục cần học.

### 3.1 Vòng lặp lõi

| Mã | Bước | Kỳ vọng | Đã xem? |
|---|---|---|---|
| M-01 | Đăng nhập `demo`. Mở **Tổng quan** | Thẻ *Chờ đúc kết (1)* có "Viết Dockerfile cho backend"; Sidebar *Báo cáo tuần* có huy hiệu `1` | ✅ |
| M-02 | Bấm **Đúc kết**. Viết 2 dòng (1 dòng `Hỏi :: Đáp`), để "Ghi chú gốc", **Lưu bài học** | Toast "Đã ghi bài học vào «Docker cơ bản» · +1 thẻ ôn" + nút Hoàn tác / Mở ghi chú; huy hiệu và thẻ chờ biến mất | ✅ |
| M-03 | Bấm **Mở ghi chú** | Ghi chú có mục *Bài học thực hành* với bài mới; khối *Áp dụng* "2/3"; khối *Bài học (2)* | ✅ |
| M-04 | Làm lại M-02 rồi bấm **Hoàn tác** trên toast | Bài học biến mất khỏi ghi chú, thẻ ôn bị gỡ, việc quay lại hàng chờ | ⬜ |
| M-05 | Mở khung đúc kết rồi bấm **Esc** | Khung đóng, mục vẫn trong hàng chờ, khung chi tiết phía sau **không** đóng theo | ⬜ |
| M-06 | Chỉ dùng bàn phím: Tab qua các lựa chọn "Ghi vào", **Ctrl+Enter** để lưu | Làm được hết | ⬜ |
| M-07 | Tạo việc 2 giờ ở Hộp nhận, tick Xong | Khung đúc kết bật, "Vì sao hỏi" ghi *Việc lớn (ước lượng 2 giờ)* | ⬜ |
| M-08 | **Kanban**: kéo một việc đáng đúc kết sang cột Xong | Chỉ hiện toast *"Rút kinh nghiệm luôn? [Đúc kết] [Bỏ qua]"*, không chắn màn hình | ✅ |
| M-09 | Kanban: kéo thẻ lên/xuống **trong cùng cột**, tải lại trang | Thứ tự được giữ | ⬜ (đã kiểm bằng API + mô phỏng sự kiện kéo) |
| M-10 | Xong hai việc liên tiếp khi khung hỏi còn mở | Việc thứ hai chỉ hiện toast, không mở khung thứ hai | ⬜ |
| M-11 | Ghi chú *Docker cơ bản* → **Soạn**: bôi đen một dòng → **＋ Tạo việc** | Hộp thoại điền sẵn tên đúng (đã bỏ `-`, `[ ]`); tạo xong khối *Áp dụng* tăng | ⬜ (đã kiểm nút ở khối Áp dụng, chưa kiểm bôi đen) |
| M-12 | Đặt con trỏ trong một dòng (không bôi đen) → **＋ Tạo việc** | Lấy đúng dòng đó | ⬜ |
| M-13 | Khối *Áp dụng* → **＋ Tạo việc từ N dòng - [ ]** | Liệt kê dòng chưa có việc; tick *Nối tiếp* thì bước sau chờ bước trước | ⬜ |
| M-14 | Mở việc vừa tạo | *Vòng Tri–Hành*: "Sinh từ «Docker cơ bản» — "đoạn trích"" | ⬜ |
| M-15 | Mở việc *Chạy cả hệ thống bằng docker compose* | Thẻ *Ôn nhanh N thẻ từ «Docker cơ bản»*; **Ôn ngay** mở hộp ôn; ôn xong thẻ biến mất | ⬜ |
| M-16 | Đổi *Nhắc đúc kết khi xong* thành **Không hỏi**, tick Xong | Không hỏi | ⬜ |
| M-17 | **Không gian Học Docker**: chuyển *Tất cả / Làm / Học* | Đếm đúng; Học chỉ còn ghi chú; chip *📚 n bài học*, *→ x/y đã áp dụng* | ✅ |
| M-18 | Cài đặt Không gian: bật/tắt **Nhắc đúc kết** | Việc nhỏ trong Không gian đó được hỏi / không hỏi khi xong | ⬜ |
| M-19 | **Bản đồ tri thức** → bật *Chỉ vòng Tri–Hành* | Chỉ còn cạnh tím/xanh lá, mũi tên đúng chiều, có chú giải | ✅ |
| M-20 | **Báo cáo tuần** | Thẻ *Vòng Tri–Hành tuần này* có số liệu hợp lý; *Đúc kết tuần*, *Bài học tuần này* đúng | ✅ |
| M-21 | Tạo Không gian từ mẫu **Học một kỹ năng mới** | Có ghi chú *Lộ trình*, 3 việc "Sinh từ" lộ trình, phụ thuộc nối tiếp | ⬜ |
| M-22 | Hồ sơ → tắt **Nhắc đúc kết** | Không còn khung hỏi; huy hiệu Sidebar ẩn | ⬜ |
| M-23 | Tên **Tri Hành** + khẩu hiệu ở Sidebar, đăng nhập, tiêu đề tab | Đúng | ✅ |
| M-24 | Đăng nhập `admin` → *Quản trị → Thống kê* | Có số liệu vòng lặp (bài học, bỏ qua, việc từ ghi chú); **không** có chữ nội dung nào | ⬜ |
| M-25 | **Hỏi–đáp sự kiện:** việc *Họp GVHD* (seed) → **＋ Đúc kết** | Ghi được vào ghi chú; "Vì sao hỏi" hợp lý | ⬜ |
| M-26 | Chuyển một ghi chú đã có việc sinh ra thành Việc (menu loại) | Có hộp xác nhận; liên kết vòng lặp không còn hợp lệ bị gỡ | ⬜ |

### 3.2 Mở rộng bậc A

| Mã | Bước | Kỳ vọng | Đã xem? |
|---|---|---|---|
| M-30 | Tổng quan → ô **Thêm nhanh** gõ `Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h` | Chip xem trước: ngày thứ Sáu 17:00, Cao, Đồ án tốt nghiệp, 2h; Enter tạo đúng | ✅ (xem trước) / ⬜ (bấm tạo) |
| M-31 | Gõ `mai`, `17h` (không ngày), `15/11`, `cuối tuần` | Ngày/giờ đúng theo `docs/14 §4.1` | ⬜ |
| M-32 | **Kho tri thức**: lọc *Có bài học*, tìm từ khoá, sắp xếp, bấm một thẻ | Danh sách đúng; thẻ mở khung chi tiết | ✅ (hiển thị) / ⬜ (lọc) |
| M-33 | **Nhật ký bài học**: đổi khoảng ngày, bấm **Xuất Markdown** | Tải tệp `bai-hoc_….md` đúng định dạng | ⬜ |
| M-34 | Liên kết liên quan → **＋ nhãn** → gõ "dùng công thức ở đây" → Enter | Nhãn hiện dưới liên kết, tải lại vẫn còn | ⬜ |
| M-35 | Tổng quan lần đầu (xoá `localStorage` mục `onboarding:v1`) | Thẻ *Làm quen* hiện; **Tạo Không gian mẫu** hoạt động; *Không hiện lại* ghi nhớ | ✅ (hiển thị) / ⬜ (nút) |
| M-36 | Admin → Thống kê | Biểu đồ *Bài học đã ghi*, *Lượt bỏ qua* | ⬜ |

### 3.2b Mở rộng bậc B và chia sẻ

| Mã | Bước | Kỳ vọng | Đã xem? |
|---|---|---|---|
| M-50 | **Lịch trình** → *Gợi ý xếp lịch* → **Gợi ý cho 7 ngày tới** | Danh sách khối có lý do; không có việc bị chặn/không ước lượng; **Nhận** tạo sự kiện "⏱ …" trong lịch | ✅ (gợi ý) / ⬜ (nhận) |
| M-51 | Khung chi tiết → *Tệp đính kèm*: kéo một ảnh và một pdf vào | Hiện trong danh sách; 👁 mở ảnh/pdf; tải về đúng tệp; tên tiếng Việt không vỡ | ⬜ |
| M-52 | Thử tải tệp `.exe`, hoặc đổi đuôi `.txt` thành `.png` | Bị từ chối với thông báo rõ | ⬜ |
| M-53 | Xoá vĩnh viễn một mục có tệp (Thùng rác) | Tệp biến khỏi thư mục `uploads/` | ⬜ (đã có test API) |
| M-54 | **Hồ sơ → Nhập ghi chú**: chọn vài `.md` có `[[ ]]` | Báo số ghi chú đã nhập; liên kết giữa chúng có trên bản đồ | ⬜ |
| M-55 | Nhập một `.zip` có thư mục `.obsidian/` | `.obsidian` bị bỏ qua | ⬜ |
| M-56 | Trang Không gian → **⋯ → Chia sẻ** → tạo liên kết → mở trong cửa sổ ẩn danh | Xem được, chỉ xem, **không** thấy bài học đúc kết; thu hồi thì mở không được | ⬜ |
| M-57 | **Hồ sơ → Thông báo đẩy**: bật (cần khoá VAPID trong `.env`), bấm *Gửi thử* | Hiện thông báo của hệ điều hành; bấm vào mở đúng trang | ⬜ |
| M-58 | Chưa cấu hình VAPID/AI | Thẻ đẩy báo "Máy chủ chưa cấu hình"; **không** có nút ✨ nào | ⬜ |
| M-59 | Cấu hình AI (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` trong `.env`) → khung Đúc kết **✨ Gợi ý** | Có bản nháp, hiện lưu ý "bản nháp do AI soạn"; hết lượt thì nút mờ | ⬜ (chỉ test với AI giả, chưa gọi dịch vụ thật) |
| M-60 | Hồ sơ → bật *email bản tin sáng* (SMTP thật hoặc xem log máy chủ) | Có thư/ghi log đúng một lần mỗi sáng | ⬜ |
| M-61 | Tài khoản A mời email của B (Biên tập viên) → B đăng nhập | B thấy thẻ *Lời mời cùng làm* ở Tổng quan; **Chấp nhận** → vào Không gian, thấy mục của A, có nhãn *👥 Chung* | ⬜ (Playwright P7 đã kiểm bằng máy) |
| M-62 | B mở một việc của A → viết bình luận có `@Tên của A` | A nhận thông báo 💬/@; bình luận hiện ở cả hai bên; B sửa/xoá được bình luận của mình, không xoá được của A | ⬜ (P8 + E-C1-12) |
| M-63 | A giao việc cho B | B nhận thông báo 📌; thẻ *Việc được giao cho tôi* hiện ở Tổng quan của B | ⬜ |
| M-64 | Mời một người *Chỉ xem* | Họ không có nút *Thêm mục mới*; mở mục thấy biểu ngữ chỉ xem; lưu thì bị từ chối | ⬜ (P9) |
| M-65 | B bấm xong một việc của A | B **không** thấy khung đúc kết; A vẫn thấy việc đó ở *Chờ đúc kết* | ⬜ |
| M-66 | A có mục nằm ở cả Không gian chung và Không gian riêng | B chỉ thấy Không gian chung trong phần "Không gian" của mục | ⬜ |
| M-67 | A bấm **Mời ra** (hoặc B bấm **Rời nhóm**) | B mất quyền ngay: tải lại thì Không gian biến mất, mở lại mục báo không tìm thấy | ⬜ |
| M-68 | **⋯ → Hoạt động gần đây** | Thấy ai thêm/xong/giao/bình luận/tham gia, mới nhất trên cùng | ⬜ |
| M-69 | Trang Không gian chung mở ở hai trình duyệt | Thay đổi của bên này hiện bên kia trong ≤ 30 giây (không cần F5) | ⬜ |

### 3.4 Không gian, môn học, học tập (spec/10)

Dùng `demo@example.com`. ⬜ = chưa ai xem bằng mắt (máy đã kiểm bằng Playwright P18–P24 và e2e `space-modules`).

| Mã | Bước | Kỳ vọng | Đã xem? |
|---|---|---|---|
| M-70 | Mở app lần đầu sau đăng nhập | Ô chọn đầu menu ghi **Tất cả**; menu có Hôm nay, Không gian, nhóm Công việc, nhóm Học tập, Đúc kết, Cài đặt | ✅ |
| M-71 | Đang ở **Việc**, chọn Không gian *Đại học* trong ô | Vẫn ở trang Việc, danh sách chỉ còn việc của Đại học; có dòng *Đang xem: Đại học* | ✅ |
| M-72 | Tải lại trang (F5) khi đang chọn | Vẫn giữ Không gian đã chọn | ⬜ |
| M-73 | Bấm ✕ trên dòng *Đang xem* | Về Tất cả, dòng đó biến mất | ⬜ |
| M-74 | Đóng hẳn trình duyệt, mở lại app | Luôn là **Tất cả** | ⬜ |
| M-75 | Trong Đại học, chọn ô **Mọi môn → Cơ sở dữ liệu** | Tổng quan môn: việc, buổi học tiếp theo, lịch thi, ghi chú, 2 thẻ đến hạn, điểm 7,88 | ✅ |
| M-76 | Ở môn đó mở **Việc**, **Ghi chú**, **Lịch** | Chỉ dữ liệu của môn; danh sách trống thì có chữ giải thích, không báo lỗi | ⬜ |
| M-77 | Chọn Không gian *Việc Freelance* | Menu không có nhóm Học tập (chưa bật chức năng học nào) | ⬜ |
| M-78 | Một Không gian → **Thêm chức năng** → bật **Mốc** | Mục *Mốc* hiện ngay trong menu; tắt đi thì mất, bật lại thì dữ liệu mốc còn | ⬜ (máy đã kiểm: P19) |
| M-79 | Cùng trang: bật **Thời khoá biểu** khi **Môn học** đang tắt | Công tắc mờ, có chữ *Cần bật «Môn học» trước* | ⬜ |
| M-80 | Ô chọn → **Tạo Không gian** → mẫu **Học tập** | Có sẵn 1 môn cùng tên, các chức năng học đã bật, Bảng tắt | ⬜ |
| M-81 | **Môn học** → **＋ Thêm môn** chỉ nhập tên | Tạo được; mã môn, tín chỉ… để trống không báo lỗi. Nhập tín chỉ 31 thì báo lỗi | ⬜ |
| M-82 | **Thời khoá biểu** → **＋ Thêm lịch học**: chọn môn, T2 + T4, từ 07/01/2030 đến 27/01/2030 | Hộp thoại báo *Sẽ tạo 6 buổi*; tạo xong hiện ở danh sách lịch và (tuần phù hợp) trên lưới | ⬜ (máy đã kiểm: P21) |
| M-83 | Chọn khoảng ngày quá dài (hơn 60 buổi) | Báo lỗi rõ, không tạo | ⬜ |
| M-84 | **Sửa** một lịch (đổi giờ) | Chỉ các buổi chưa diễn ra đổi; **Xoá** lịch thì buổi chưa diễn ra vào Thùng rác, buổi đã qua giữ | ⬜ |
| M-85 | Buổi học vừa kết thúc, Không gian bật *Nhắc đúc kết* | Buổi học **không** vào *Chờ đúc kết*; Cài đặt → Thông báo có công tắc *Nhắc từng buổi học* (mặc định tắt) | ⬜ |
| M-86 | Gõ tên môn vào ô tìm kiếm (Ctrl+K) | Mỗi lịch học chỉ hiện **một** buổi gần nhất, không ngập kết quả | ⬜ |
| M-87 | **Điểm** → chọn môn *Cơ sở dữ liệu* | Có 3 thành phần; dòng *Để đạt mục tiêu 8 cần 8,1 điểm ở phần còn lại*; nhập điểm cuối kỳ 9 thì thành *Đã đạt mục tiêu* | ✅ |
| M-88 | Thêm thành phần làm tổng trọng số vượt 100% | Báo lỗi; tổng khác 100% thì có nhắc nhẹ | ⬜ |
| M-89 | **Học hôm nay** | Có: lịch học hôm nay, thẻ đến hạn, kỳ thi sắp tới (kèm *còn N ngày*), việc học sắp hạn, mục cần học | ✅ |
| M-90 | Buổi học hôm nay → **Ghi chú buổi này** | Mở trang ghi chú mới, nằm cùng Không gian và môn | ⬜ |
| M-91 | Mở việc *Viết module…* ở Đồ án → **Cần học thêm**, tick *chờ học xong*, thêm | Việc hiện khoá (*đang chờ việc khác*); mục mới ở **Cần học**, có chip *Để làm: …* | ⬜ (máy đã kiểm: P23 (dựng bằng API)) |
| M-92 | **Cần học** → **Đã học xong** | Hỏi *ghi lại điều vừa học*; việc gốc hết khoá, có thông báo mở khoá | ⬜ |
| M-93 | Trong Không gian chung do người khác làm chủ, bấm **Cần học thêm** | Tạo được mục học riêng; ô *chờ học xong* bị khoá | ⬜ |
| M-94 | **Mốc** (Đồ án): gắn một việc vào mốc bằng ô *Thuộc mốc* trong khung chi tiết | Tiến độ mốc tăng khi việc đó xong | ⬜ |
| M-95 | Mời B (Biên tập) vào Không gian *Đại học* | B thấy **toàn bộ** môn, điểm, lịch học; ở Bảng/Ghi chú/Bản đồ thấy cả mục của A; B bấm Xoá môn thì bị từ chối | ⬜ |
| M-96 | Gõ địa chỉ cũ `/spaces/<mã>`, `/kanban`, `/library` | Tự chuyển sang trang mới tương ứng | ✅ |
| M-97 | Điện thoại 390 px | Ô chọn Không gian ở thanh trên; thanh tab dưới: Hôm nay, Việc, ＋, Ghi chú, Học tập; vào được mọi chức năng qua menu | ⬜ |

### 3.3 Kiểm tra chung (cả bản cũ lẫn mới)

| Mã | Bước | Kỳ vọng | Đã xem? |
|---|---|---|---|
| M-40 | Điện thoại (Chrome giả lập 390 px): mở khung đúc kết, tạo việc từ ghi chú, Kho tri thức | Hộp thoại gọn, nút không bị che, cuộn được | ⬜ |
| M-41 | Chế độ **sáng** (nút đổi giao diện) ở mọi màn hình mới | Màu tím/xanh lá đọc rõ; chip có chữ | ⬜ |
| M-42 | Chế độ tối | Như trên | ✅ |
| M-43 | Dùng bàn phím: Tab đi được qua các nút, có viền focus | Có | ⬜ |
| M-44 | Tạo/sửa/xoá việc, ghi chú, sự kiện, tài liệu như trước | Không hỏng | ⬜ |
| M-45 | Đăng ký tài khoản mới (không có dữ liệu) | Mọi màn hình mới hiện trạng thái trống dễ hiểu, không lỗi | ⬜ |
| M-46 | Hai người dùng: A không thấy bài học/hàng chờ của B | Đúng (đã có test API) | ⬜ |

---

## 4. Kịch bản demo 5–7 phút (dùng để tập bảo vệ)

1. **Tri** — Không gian *Học Docker* → ghi chú *Docker cơ bản*: lý thuyết, lộ trình, thẻ ôn. *"Kiến thức ở đây không nằm yên."*
2. **① Áp dụng** — Bôi đen dòng *"Chạy cả hệ thống bằng docker compose"* → **＋ Tạo việc** → việc nằm trong Kanban, nhớ nguồn.
3. **Hành** — Kéo việc sang Xong → toast *"Rút kinh nghiệm luôn?"* → **Đúc kết**.
4. **② Đúc kết** — Viết 1 bài học + 1 dòng `Hỏi :: Đáp` → lưu → toast *+1 thẻ ôn*.
5. Mở lại ghi chú: *Bài học thực hành* lớn thêm, *Đã áp dụng 3/3*.
6. **③ Ghi nhớ** — Trang *Học tập*: thẻ mới nằm trong lượt ôn.
7. **④ Gợi nhớ** — Mở một việc sắp hạn: thẻ *Ôn nhanh*.
8. **Bản đồ** — bật *Chỉ vòng Tri–Hành*: thấy vòng tím → xanh lá.
9. **Báo cáo tuần** — tỉ lệ đúc kết, ghi chú "lớn lên" nhiều nhất.
10. Nếu hỏi riêng tư: Admin chỉ thấy số đếm (có test chứng minh).

Dự phòng: quay sẵn video màn hình; `migrate reset` để về đúng trạng thái dữ liệu mẫu.

---

## 5. Cách ghi lỗi

Ghi vào `plan/01_Hien_Trang.md` theo mẫu một dòng:
`BUG-xx · 🔴/🟡/⚪ · màn hình · các bước tái hiện · kỳ vọng · thực tế · ảnh chụp (nếu có)`.
Lỗi nào làm test tự động *đáng lẽ phải bắt được* thì ghi thêm cột "Test bổ sung" để viết test hồi quy.
