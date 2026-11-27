# Orbit — study-work-manager

Đồ án tốt nghiệp — **Hệ thống quản lý học tập và công việc cá nhân** (Personal Study & Work Management System). Tên trong ứng dụng: **Orbit** — *Học tập và làm việc* (báo cáo và slide giới thiệu tên một lần, phần còn lại gọi là «hệ thống», xem QD-92).

> **Ý tưởng chính:** một nơi quản lý cả việc học và việc làm, nhưng **hai bên tách riêng, không tự động liên kết**: Học (ghi chú, thẻ ôn, ôn tập ngắt quãng SM-2, tập trung) và Làm (việc, lịch, Kanban, mốc). Muốn nối thì người dùng tự tạo liên kết. Việc, ghi chú, sự kiện và tài liệu là các Object độc lập; mỗi mục thuộc đúng một Không gian, nối giữa các Không gian bằng liên kết.
>
> Đọc nhanh: [Hướng dẫn sử dụng](docs/14_Huong_Dan_Su_Dung.md) · [Hướng dẫn kiểm thử](docs/15_Kiem_Thu_Thu_Cong.md) · [Đặc tả hướng mới](spec/README.md)

---

## 1. Giới thiệu

Ứng dụng hướng tới người học và người làm việc độc lập (sinh viên, freelancer, người tự học), giải quyết bài toán thông tin bị phân mảnh qua nhiều ứng dụng.

**Nền tảng**
- **Không gian (Space):** người dùng tự tạo theo chủ đề (Đồ án, Học Docker, Freelance...), có mục tiêu, hạn chót, tiến độ, ghim, sắp xếp, và tự bật/tắt tính năng (Mốc, Ôn tập, Tập trung; Việc, Ghi chú, Lịch, Bảng Kanban, Bản đồ luôn có). Có mẫu dựng sẵn; xoá Không gian đưa cả Không gian và mục bên trong vào Thùng rác, khôi phục được.
- **Mô hình Hạt nhân Đa hình (Object):** Task, Note (Markdown), Event, Reference là các thực thể độc lập có vòng đời riêng (Hoạt động → Lưu trữ → Thùng rác → Xoá vĩnh viễn).
- **Hai tầng:** ngoài (Trang chủ gom việc, lịch, thẻ cần ôn của mọi Không gian) và trong (một Không gian với đúng các tính năng nó cần). Mỗi mục thuộc đúng một Không gian; đăng ký xong có sẵn «Không gian của tôi».
- **Nhiều góc nhìn:** danh sách, Kanban, Lịch tuần, bản đồ tri thức; một thanh trái duy nhất có hai chế độ (ngoài / trong, ▾ đổi Không gian) chứa Tìm kiếm, Thông báo, Đã ghim, Lưu trữ, Thùng rác. Ở ngoài chỉ tạo Không gian; việc, ghi chú… thêm bên trong từng Không gian. Trang chủ là các khối tóm tắt: Hôm nay, Lịch 3 ngày, Không gian gần đây, Mới sửa gần đây, Tuần này, Ôn tập.

**Học và làm tách riêng (từ 19/11/2026)**
- Đã bỏ các liên kết tự động: tạo việc từ ghi chú, hộp «Đúc kết», «Cần học», nhắc ôn trước khi làm, báo cáo vòng. Dữ liệu cũ vẫn đọc được.
- Liên kết thủ công giữa các Object vẫn còn (Liên quan, Phụ thuộc, Tham chiếu, Cha–con); bản đồ ghi chú vẽ các liên kết đó.
- Thẻ ôn thuộc về ghi chú: viết dòng `Câu hỏi :: Trả lời` hoặc bấm «＋ Thêm thẻ». Mốc gom việc con và hiện tiến độ.
- Menu chia hai nhóm: **Làm** (Việc, Lịch, Mốc) và **Học** (Ghi chú, Ôn tập, Tập trung); Báo cáo tuần là trang riêng.

**Các trụ nền tảng — "Một Object, nhiều góc nhìn"**
- **Kế hoạch:** việc phụ thuộc nhau (cấm vòng), việc con, ước lượng thời gian, việc lặp lại, gợi ý việc nên làm hôm nay (khối «Hôm nay» trên Trang chủ, lý do hiện khi rê chuột), cảnh báo quá tải và cảnh báo khi dời hạn.
- **Học tập:** thẻ hỏi–đáp viết ngay trong ghi chú (`Câu hỏi :: Trả lời`), ôn tập ngắt quãng **SM-2**, ưu tiên ôn ghi chú liên quan việc sắp đến hạn, Pomodoro, thống kê và chuỗi ngày học.
- **Tri thức:** gõ `[[Tiêu đề]]` để tự liên kết, backlink, **bản đồ tri thức** (đồ thị tương tác).

**Tiện ích:** thông báo (sắp hạn, quá hạn, sự kiện, bản tin sáng, mở khoá, ôn tập) có giờ yên lặng; lịch `.ics` cho Google Calendar; báo cáo tuần; thêm nhanh việc bằng câu tiếng Việt thường ("Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h"); Kanban nhớ thứ tự kéo thả; Thư viện liên kết và video (tệp để ở Google Drive…, app chỉ giữ liên kết); gợi ý xếp lịch; thông báo đẩy + cài như ứng dụng (PWA); email; nhập Markdown/Obsidian; chia sẻ chỉ xem; trợ lý AI có duyệt (mặc định tắt); quên mật khẩu qua email; xuất dữ liệu cá nhân; chế độ sáng/tối; dùng được trên điện thoại.

**Làm nhóm:** mời thành viên vào Không gian với 3 vai trò (chủ, biên tập, chỉ xem), giao việc, bình luận có nhắc tên, nhật ký hoạt động, liên kết chỉ xem công khai.

**Mở rộng:** thông báo đẩy, nhập ghi chú từ Markdown/Obsidian, xuất toàn bộ dữ liệu, trợ lý AI tuỳ chọn (người dùng duyệt trước khi lưu).

**Quản trị:** khu vực Admin quản lý tài khoản và xem thống kê tổng hợp — **không đọc được nội dung cá nhân** của người dùng (có test chứng minh).

---

## 2. Công nghệ sử dụng

- **Frontend:** Next.js 14 (App Router), TypeScript, TanStack Query, CSS Modules, react-markdown
- **Backend:** NestJS 10, TypeScript, Passport JWT, Bcrypt, `@nestjs/schedule`, `@nestjs/throttler`, helmet, Swagger
- **CSDL:** PostgreSQL 16 (Docker), Prisma ORM 5 với **migration**
- **Kiểm thử:** Jest + Supertest — 431 test tự động (202 unit + 229 API) chạy trên PostgreSQL thật
- **Đóng gói:** Docker / Docker Compose
- **Thiết kế & sơ đồ:** Figma, draw.io

---

## 3. Cấu trúc thư mục

```text
study-work-manager/
├── README.md
├── docker-compose.yml        # PostgreSQL cho phát triển (cổng 5435)
├── docker-compose.prod.yml   # Chạy cả hệ thống bằng Docker (CSDL + API + giao diện)
├── backend/                  # NestJS + Prisma (src/, prisma/migrations/, test/)
├── frontend/                 # Next.js
├── docs/                     # 15 tài liệu phân tích, thiết kế, hướng dẫn (01–15)
├── plan/                     # Sổ tay làm việc: hiện trạng, quyết định, lộ trình, nhật ký
├── spec/                     # Đặc tả hướng mới "Tri Hành" (vòng Học ⇄ Làm) — ưu tiên khi code
├── tools/                    # gen_docs.py: sinh docs 06/07/10; gen_diagrams.py: sinh ERD, sơ đồ kiến trúc (cần Graphviz)
├── progress/                 # Tóm tắt tiến độ theo giai đoạn
├── design/  diagrams/        # Wireframe, sơ đồ draw.io; diagrams/exports/ có cả hình sinh tự động
├── meeting/                  # Biên bản họp GVHD
└── report/                   # Bản nháp báo cáo tốt nghiệp
```

---

## 4. Tài liệu

| Cần xem | Ở đâu |
|---|---|
| Đặc tả hướng cũ (vòng Tri–Hành, **đã lỗi thời** từ 19/11, sẽ viết lại) | [spec/README.md](spec/README.md) |
| Mục lục và liên kết 15 tài liệu | [docs/README.md](docs/README.md) |
| **Hướng dẫn sử dụng** | [docs/14_Huong_Dan_Su_Dung.md](docs/14_Huong_Dan_Su_Dung.md) |
| **Hướng dẫn kiểm thử** (tự động + thủ công) | [docs/15_Kiem_Thu_Thu_Cong.md](docs/15_Kiem_Thu_Thu_Cong.md) |
| Kiến trúc và lý do chọn công nghệ | [docs/04_System_Architecture.md](docs/04_System_Architecture.md) |
| CSDL (sinh tự động từ schema) | [docs/06_Database_Design.md](docs/06_Database_Design.md) |
| API (sinh tự động từ controller) | [docs/07_API_Design.md](docs/07_API_Design.md) hoặc Swagger `/api/docs` |
| Kiểm thử | [docs/10_Testing.md](docs/10_Testing.md) |
| Triển khai | [docs/11_Deployment.md](docs/11_Deployment.md) |
| Quy tắc commit và quy trình | [docs/Workflow.md](docs/Workflow.md) |
| Quyết định thiết kế, lộ trình, nhật ký | [plan/](plan/README.md) |

---

## 5. Chạy ứng dụng (phát triển)

```bash
# 1) CSDL
docker compose up -d

# 2) Backend  → http://localhost:3001/api/v1   (Swagger: /api/docs)
cd backend
cp .env.example .env            # bắt buộc đặt JWT_SECRET
npm install
npx prisma migrate reset --force   # áp migration + nạp dữ liệu mẫu (CHỈ cho phát triển)
npm run start:dev

# 3) Frontend  → http://localhost:3000
cd ../frontend
npm install
npm run dev
```

Tài khoản mẫu (chỉ môi trường phát triển): `demo@example.com / Password123!` và quản trị `admin@example.com / Admin12345!`.

## 6. Kiểm thử

```bash
cd backend
npm test            # unit test (197 ca)
npm run test:e2e    # test API trên PostgreSQL thật (244 ca) — cần: docker compose up -d
npx tsc --noEmit    # kiểm tra kiểu (cả backend và frontend)

cd ../frontend
npm run test:e2e    # Playwright: luồng giao diện (cần backend và frontend đang chạy)
npm run stories     # 7 câu chuyện người dùng, chụp ảnh từng bước
```

## 7. Chạy bằng Docker (đóng gói)

```bash
cp .env.prod.example .env       # đổi POSTGRES_PASSWORD, JWT_SECRET
docker compose -f docker-compose.prod.yml up -d --build
```

Chi tiết biến môi trường, tạo Admin đầu tiên và lưu ý khi đưa lên mạng: [docs/11_Deployment.md](docs/11_Deployment.md).
