# Tri Hành — study-work-manager

Đồ án tốt nghiệp — **Hệ thống quản lý học tập và công việc cá nhân** (Personal Study & Work Management System). Tên sản phẩm: **Tri Hành** (知行) — *"Biết để làm, làm để biết."*

> **Ý tưởng chính:** kiến thức được chia thành việc để thực hành, việc làm xong được **đúc kết** lại thành kiến thức, và kiến thức được **ôn đúng lúc** sắp cần dùng — một **vòng lặp** Làm → Đúc kết → Ôn → Làm (dựa trên chu trình học qua trải nghiệm của Kolb). Việc, ghi chú, sự kiện và tài liệu là **cùng một loại "thẻ"** nên các mảnh ghép lập kế hoạch, ôn tập và mạng tri thức nối được với nhau trên cùng một mô hình dữ liệu.
>
> Đọc nhanh: [Hướng dẫn sử dụng](docs/14_Huong_Dan_Su_Dung.md) · [Hướng dẫn kiểm thử](docs/15_Kiem_Thu_Thu_Cong.md) · [Đặc tả hướng mới](spec/README.md)

---

## 1. Giới thiệu

Ứng dụng hướng tới người học và người làm việc độc lập (sinh viên, freelancer, người tự học), giải quyết bài toán thông tin bị phân mảnh qua nhiều ứng dụng.

**Nền tảng**
- **Không gian (Space):** người dùng tự tạo theo chủ đề (Đồ án, Học Docker, Freelance...), có mục tiêu, hạn chót, tiến độ, ghim, sắp xếp, và tự bật/tắt công cụ (Bảng Kanban, Lịch, Ghi chú, Mốc, Cần học, Ôn tập, thanh tiến độ, nhắc đúc kết). Có mẫu dựng sẵn.
- **Mô hình Hạt nhân Đa hình (Object):** Task, Note (Markdown), Event, Reference là các thực thể độc lập có vòng đời riêng (Hoạt động → Lưu trữ → Thùng rác → Xoá vĩnh viễn).
- **Gán đa ngữ cảnh:** một mục nằm ở nhiều Không gian cùng lúc mà không nhân bản dữ liệu.
- **Nhiều góc nhìn:** danh sách, Kanban, Lịch tuần, bản đồ tri thức; một Sidebar với ô chọn Không gian, Đã ghim và tìm kiếm Ctrl+K.

**Vòng Tri–Hành (điểm riêng của đề tài)**
- **Áp dụng:** bôi đen một dòng trong ghi chú → **＋ Tạo việc** (ghi chú vẫn giữ, việc nhớ nguồn và đoạn trích); tạo hàng loạt từ danh sách `- [ ]`.
- **Đúc kết:** xong việc đáng giá thì hỏi *"Bạn rút ra gì?"* và ghi bài học vào chính ghi chú đã sinh ra việc; có hoàn tác, hàng chờ, nhắc cuối tuần, tuỳ chọn tắt/bật 3 tầng. Luật "đáng đúc kết" giải thích được từng lý do.
- **Gợi nhớ đúng lúc:** việc sắp hạn thì nhắc ôn nhanh thẻ của ghi chú liên quan.
- **Cần học và Mốc:** đang làm mà thiếu kiến thức thì thêm mục *Cần học*, có thể khoá việc tới khi học xong; Mốc gom việc con và hiện tiến độ.
- **Đo vòng lặp:** báo cáo tuần có tỉ lệ đúc kết, số bài học, ghi chú "lớn lên" nhiều nhất; Kho tri thức, Nhật ký bài học (xuất Markdown), bản đồ tri thức có cạnh Áp dụng/Đúc kết.

**Ba trụ nền tảng của vòng lặp — "Một Object, ba góc nhìn"**
- **Kế hoạch:** việc phụ thuộc nhau (cấm vòng), việc con, ước lượng thời gian, việc lặp lại, gợi ý *"Hôm nay làm gì?"* kèm lý do, cảnh báo quá tải và cảnh báo khi dời hạn.
- **Học tập:** thẻ hỏi–đáp viết ngay trong ghi chú (`Câu hỏi :: Trả lời`), ôn tập ngắt quãng **SM-2**, ưu tiên ôn ghi chú liên quan việc sắp đến hạn, Pomodoro, thống kê và chuỗi ngày học.
- **Tri thức:** gõ `[[Tiêu đề]]` để tự liên kết, backlink, **bản đồ tri thức** (đồ thị tương tác).

**Tiện ích:** thông báo (sắp hạn, quá hạn, sự kiện, bản tin sáng, mở khoá, ôn tập) có giờ yên lặng; lịch `.ics` cho Google Calendar; báo cáo tuần; thêm nhanh việc bằng câu tiếng Việt thường ("Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h"); Kanban nhớ thứ tự kéo thả; tệp đính kèm; gợi ý xếp lịch; thông báo đẩy + cài như ứng dụng (PWA); email; nhập Markdown/Obsidian; chia sẻ chỉ xem; trợ lý AI có duyệt (mặc định tắt); quên mật khẩu qua email; xuất dữ liệu cá nhân; chế độ sáng/tối; dùng được trên điện thoại.

**Làm nhóm:** mời thành viên vào Không gian với 3 vai trò (chủ, biên tập, chỉ xem), giao việc, bình luận có nhắc tên, nhật ký hoạt động, liên kết chỉ xem công khai.

**Mở rộng:** tệp đính kèm, thông báo đẩy, nhập ghi chú từ Markdown/Obsidian, xuất toàn bộ dữ liệu, trợ lý AI tuỳ chọn (người dùng duyệt trước khi lưu).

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
| **Đặc tả hướng mới (vòng Tri–Hành) — ưu tiên khi code** | [spec/README.md](spec/README.md) |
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
