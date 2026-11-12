# 11_Deployment.md — Triển khai

> Tài liệu trước: [10_Testing.md](10_Testing.md)
> Tài liệu sau: [12_Report_Notes.md](12_Report_Notes.md)

---

## 1. Các môi trường

| Môi trường | Cách chạy | Địa chỉ |
|---|---|---|
| **Phát triển** | PostgreSQL bằng Docker (`docker-compose.yml`), backend và frontend chạy bằng `npm` | Giao diện `http://localhost:3000`, API `http://localhost:3001/api/v1`, Swagger `/api/docs` |
| **Đóng gói (production)** | Toàn bộ bằng Docker: `docker-compose.prod.yml` (CSDL + API + giao diện) | Giống trên, đổi qua biến môi trường |

Đã **chạy thử thật** bằng Docker: build hai ảnh, khởi động cả ba dịch vụ, migration tự áp, đăng ký tài khoản qua API thành công.

## 2. Chạy môi trường phát triển

```bash
docker compose up -d                       # PostgreSQL ở cổng 5435
cd backend
cp .env.example .env                       # đặt JWT_SECRET (bắt buộc), kiểm tra DATABASE_URL
npm install
npx prisma migrate deploy                  # hoặc: npx prisma migrate reset --force  (xoá sạch + nạp dữ liệu mẫu)
npm run start:dev                          # API
cd ../frontend && npm install && npm run dev
```

Dữ liệu mẫu (`npx prisma migrate reset --force`): tài khoản `demo@example.com / Password123!` và quản trị `admin@example.com / Admin12345!`. **Chỉ dùng khi phát triển** — không nạp dữ liệu mẫu lên máy chủ thật.

## 3. Triển khai bằng Docker

```bash
cp .env.prod.example .env                  # sửa POSTGRES_PASSWORD, JWT_SECRET, các địa chỉ
docker compose -f docker-compose.prod.yml up -d --build
```

- `backend/Dockerfile`: nhiều giai đoạn (build → ảnh chạy gọn); khi khởi động tự chạy `prisma migrate deploy` rồi mới bật API.
- `frontend/Dockerfile`: Next.js chế độ *standalone*. **Địa chỉ API được đóng vào mã giao diện lúc build** (`NEXT_PUBLIC_API_URL`), nên đổi địa chỉ phải build lại.
- CSDL chỉ nằm trong mạng Docker nội bộ (không mở cổng ra ngoài), dữ liệu ở volume `pgdata`.
- Tạo tài khoản Admin đầu tiên (chưa có dữ liệu mẫu trên máy chủ thật): đăng ký tài khoản bình thường rồi nâng quyền:

```bash
docker compose -f docker-compose.prod.yml exec db psql -U postgres -d study_work_db \
  -c "UPDATE users SET role = 'ADMIN' WHERE email = 'ban@example.com';"
```

## 4. Biến môi trường

| Biến | Dịch vụ | Ý nghĩa | Bắt buộc |
|---|---|---|:-:|
| `DATABASE_URL` | backend | Chuỗi kết nối PostgreSQL | ✓ |
| `JWT_SECRET` | backend | Khoá ký JWT (chuỗi ngẫu nhiên dài). **Không có giá trị mặc định** — thiếu thì backend từ chối khởi động | ✓ |
| `JWT_ACCESS_EXPIRES_IN` | backend | Thời hạn token (mặc định `7d`) | |
| `PORT` | backend | Cổng API (mặc định 3001) | |
| `CORS_ORIGIN` | backend | Các địa chỉ giao diện được phép gọi API, cách nhau bằng dấu phẩy | |
| `APP_URL` | backend | Địa chỉ giao diện, dùng trong liên kết email | |
| `THROTTLE_LIMIT`, `THROTTLE_AUTH_LIMIT` | backend | Giới hạn yêu cầu / phút / IP (chung; riêng cho đăng nhập) | |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | backend | Gửi email đặt lại mật khẩu. Để trống `SMTP_HOST` thì **chỉ ghi liên kết ra log** (chế độ phát triển) | |
| `UPLOAD_DIR` | backend | Thư mục lưu tệp đính kèm (B3). Docker: volume `uploads` | |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | backend | Khoá thông báo đẩy (B2): `npx web-push generate-vapid-keys`. Trống = không gửi đẩy. Cần HTTPS (localhost vẫn được); iPhone cần "Thêm vào Màn hình chính" | |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_DAILY_LIMIT`, `AI_TIMEOUT_MS` | backend | Trợ lý AI có duyệt (B1). Mặc định `none` = tắt, mọi nút AI bị ẩn. Khi bật: tra tài liệu API mới nhất của nhà cung cấp để đặt `AI_MODEL` | |
| `THROTTLE_UPLOAD_LIMIT`, `THROTTLE_SHARE_LIMIT` | backend | Giới hạn tải tệp / xem trang chia sẻ mỗi phút | |
| `NEXT_PUBLIC_API_URL` | frontend (lúc build) | Địa chỉ API mà trình duyệt gọi | |
| `POSTGRES_PASSWORD` | docker | Mật khẩu CSDL | ✓ |

Tệp `.env` không bao giờ được đưa lên Git (đã nằm trong `.gitignore`); chỉ có `.env.example` / `.env.prod.example`.

## 5. Triển khai lên dịch vụ đám mây (hướng dẫn)

| Thành phần | Gợi ý | Ghi chú |
|---|---|---|
| Giao diện | Vercel (thư mục gốc `frontend`, đặt `NEXT_PUBLIC_API_URL`) hoặc chạy ảnh Docker | |
| API | Railway / Render / VPS chạy ảnh `backend/Dockerfile` | Đặt `CORS_ORIGIN` = địa chỉ giao diện |
| CSDL | Supabase / Railway PostgreSQL / container | Backend tự áp migration khi khởi động |

**Lưu ý khi đưa lên mạng công khai:**
- Dùng **HTTPS** (qua reverse proxy hoặc nền tảng đám mây); đặt `JWT_SECRET` và mật khẩu CSDL mạnh.
- **Lịch `.ics`:** Google Calendar chỉ truy cập được địa chỉ công khai; trên `localhost` thì không đồng bộ được.
- **Email:** cần cấu hình SMTP thật thì tính năng quên mật khẩu mới gửi được thư.
- Bộ quét thông báo và sinh việc lặp chạy **trong tiến trình backend** (cron) — chỉ chạy **một bản sao** backend, nếu chạy nhiều bản sao thì cần tách tác vụ nền riêng.

## 6. Trước khi đưa lên mạng

- [ ] `JWT_SECRET` là chuỗi ngẫu nhiên mới (ví dụ `openssl rand -hex 32`), không dùng lại giá trị trong file mẫu; `POSTGRES_PASSWORD` mạnh.
- [ ] Không chạy `prisma db seed` trên máy chủ thật: seed tạo `admin@example.com` với mật khẩu nằm sẵn trong repo. Tạo admin theo mục 3.
- [ ] Có HTTPS (reverse proxy như Caddy hoặc Nginx, hoặc nền tảng đám mây). Đặt `CORS_ORIGIN`, `APP_URL`, `NEXT_PUBLIC_API_URL` đúng tên miền.
- [ ] Cấu hình SMTP nếu cần quên mật khẩu và lời mời qua email. Gmail cần bật xác minh 2 bước và dùng mật khẩu ứng dụng.
- [ ] Tạo khoá VAPID nếu cần thông báo đẩy (chỉ chạy trên HTTPS hoặc localhost).
- [ ] Bật AI thì đặt `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`. Gói miễn phí của Gemini dùng nội dung gửi lên để cải thiện sản phẩm, nên chỉ demo bằng dữ liệu mẫu.
- [ ] Swagger `/api/docs` luôn bật: chặn đường dẫn này ở reverse proxy nếu không muốn công khai danh sách API.
- [ ] Chỉ chạy **một** bản backend (cron chạy trong tiến trình).
- [ ] Đặt lịch sao lưu (mục 7).

## 7. Sao lưu và khôi phục

Cần sao lưu hai thứ: CSDL và thư mục tệp đính kèm (volume `uploads`).

```bash
# Sao lưu CSDL (định dạng nén của pg_dump)
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U postgres -d study_work_db -Fc > backup_$(date +%F).dump

# Sao lưu tệp đính kèm
docker compose -f docker-compose.prod.yml exec -T backend tar czf - -C /app/uploads . > uploads_$(date +%F).tgz

# Khôi phục CSDL (ghi đè dữ liệu hiện có)
docker compose -f docker-compose.prod.yml exec -T db pg_restore -U postgres -d study_work_db --clean --if-exists < backup_2026-11-12.dump

# Khôi phục tệp đính kèm
docker compose -f docker-compose.prod.yml exec -T backend tar xzf - -C /app/uploads < uploads_2026-11-12.tgz
```

Chạy hai lệnh sao lưu hằng ngày bằng cron của máy chủ và giữ bản sao ở nơi khác máy chủ. Trước khi chạy migration mới trên dữ liệu thật, luôn sao lưu CSDL trước.

## 8. Hạn chế đã biết

- Token lưu ở `localStorage`, sống 7 ngày, không có refresh token. Hướng phát triển: cookie `HttpOnly` kèm refresh token.
- Chưa xác thực email khi đăng ký; đổi mật khẩu không huỷ các phiên đăng nhập cũ; chưa có chức năng xoá tài khoản.
- Tệp đính kèm lưu trên đĩa của máy chủ: chạy trên dịch vụ có đĩa tạm thì tệp mất khi khởi động lại.
- Bộ quét thông báo và sinh việc lặp chạy trong tiến trình backend, nên chưa chạy được nhiều bản backend.
- Chưa có CI tự chạy test khi push.

---

*Tài liệu tiếp theo: [12_Report_Notes.md](12_Report_Notes.md)*  
*Quay lại mục lục: [docs/README.md](README.md)*
