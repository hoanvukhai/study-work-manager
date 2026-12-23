# Triển khai lên VPS (Ubuntu 24.04, Docker, Caddy)

Cổng vào duy nhất là Caddy (80/443). Backend và giao diện chỉ nghe trong mạng Docker nên không bị lộ ra ngoài.

## Điều kiện
- A record của tên miền trỏ về IP VPS; `ufw` cho phép OpenSSH, 80, 443.
- Đã cài Docker + Compose; VPS 2 GB RAM nên có swap 2 GB.

## Lần đầu
```bash
git clone https://github.com/hoanvukhai/study-work-manager.git
cd study-work-manager
cp .env.prod.example .env
nano .env        # tự gõ các giá trị bí mật tại đây, không gửi qua chat
docker compose -f docker-compose.prod.yml up -d --build   # lần đầu ~10–15 phút
docker compose -f docker-compose.prod.yml ps
```
Tạo quản trị viên (seed không chạy ở production):
```bash
docker compose -f docker-compose.prod.yml exec backend node dist/cli/create-admin.js <email> --name "Họ tên"
```

## Dữ liệu mẫu để trình bày (tuỳ chọn)
Tạo 3 tài khoản `sinhvien@`, `thanhvien@`, `khach@demo.orbit.id.vn` kèm dữ liệu dày (việc, ghi chú, sơ đồ, bộ thẻ, lịch, tập trung, thông báo; tài khoản `khach` để trống). Mật khẩu bạn tự gõ (ẩn), không nằm trong mã nguồn:
```bash
docker compose -f docker-compose.prod.yml exec backend node dist/cli/seed-demo.js
```
Chạy lại thì dữ liệu mẫu được làm mới (mốc ngày tính lại theo hôm nay). Xoá sạch sau buổi trình bày:
```bash
docker compose -f docker-compose.prod.yml exec backend node dist/cli/seed-demo.js --xoa
```
Lệnh chỉ đụng tới email `@demo.orbit.id.vn` và từ chối nếu email đó là quản trị viên.

## Cập nhật
Từ máy Windows, ở thư mục gốc repo, một lệnh làm hết: đẩy nhánh đang làm lên GitHub và cập nhật luôn `main` (không qua PR), rồi SSH vào VPS kéo code, sao lưu CSDL, build lại. Build lỗi thì bản cũ vẫn chạy.
```powershell
.\deploy\day-len.cmd            # build lại cả backend và frontend
.\deploy\day-len.cmd frontend   # chỉ sửa giao diện thì chỉ build lại phần này
```
Nhánh trên máy phải chứa mọi commit của `main` trên GitHub, nếu không GitHub từ chối đẩy thẳng. Lỡ gộp PR trên web thì chạy `git fetch origin` rồi `git merge --no-edit origin/main` trước khi đẩy.

Làm tay trên VPS:
```bash
cd ~/study-work-manager
git pull --ff-only
bash deploy/update.sh            # sao lưu CSDL, build lại, dọn image cũ; thêm "frontend" để chỉ build giao diện
```
Đổi `NEXT_PUBLIC_API_URL` hoặc `DOMAIN` thì phải build lại giao diện (lệnh trên đã làm).

## Khoá thông báo đẩy (VAPID)
Chưa có khoá thì app ẩn khung «Thông báo đẩy» ở Cài đặt → Thông báo. Tạo khoá ngay trong container backend và ghi thẳng vào `.env`, không in khoá bí mật ra màn hình (thay email ở dòng `VAPID_SUBJECT`):
```bash
cd ~/study-work-manager
read PUB PRIV <<< "$(docker compose -f docker-compose.prod.yml exec -T backend node -e "const k=require('web-push').generateVAPIDKeys();console.log(k.publicKey, k.privateKey)")"
sed -i "s|^VAPID_PUBLIC_KEY=.*|VAPID_PUBLIC_KEY=$PUB|; s|^VAPID_PRIVATE_KEY=.*|VAPID_PRIVATE_KEY=$PRIV|" .env
unset PUB PRIV
sed -i "s|^VAPID_SUBJECT=.*|VAPID_SUBJECT=mailto:email-cua-ban@gmail.com|" .env
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml exec -T backend sh -c 'test -n "$VAPID_PUBLIC_KEY" && test -n "$VAPID_PRIVATE_KEY" && echo "Da co khoa VAPID"'
```
Chỉ tạo một lần: đổi khoá thì các thiết bị đã bật thông báo phải bật lại.

## Sao lưu hằng đêm
```bash
crontab -e
# thêm dòng (3 giờ sáng):
0 3 * * * /home/hoan/study-work-manager/deploy/backup.sh >> /home/hoan/backups/backup.log 2>&1
```
Khôi phục: `gunzip -c orbit-XXXX.sql.gz | docker compose -f docker-compose.prod.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'`

## Kiểm tra
- `https://<DOMAIN>` mở được, có ổ khoá HTTPS.
- `curl -I https://<DOMAIN>/_next/image` trả 404; `curl -X POST https://<DOMAIN>/` trả 405.
- `docker compose -f docker-compose.prod.yml exec backend whoami` và `... exec frontend whoami` đều ra `node`.
- Đăng nhập Google: thêm `https://<DOMAIN>` vào «Authorized JavaScript origins» của client và bấm Publish app.

## Chạy dự phòng trên máy Windows (khi VPS hoặc mạng gặp sự cố)
Chạy bản mã nguồn trên máy với **bản sao dữ liệu mới nhất của VPS**, nên tài khoản demo và dữ liệu giống hệt trên `orbit.id.vn`. Cần Docker Desktop (Postgres của `docker-compose.yml`, cổng 5435) và Node như khi phát triển. CSDL làm việc hằng ngày `study_work_db` giữ nguyên; bản sao nạp vào CSDL riêng `orbit_demo`.

1. Lấy bản sao lưu mới nhất (tối hôm trước, sau khi đã dựng xong dữ liệu):
   ```bash
   # trên VPS
   cd ~/study-work-manager && ./deploy/backup.sh
   ```
   ```powershell
   # trên máy: xem tên tệp mới nhất rồi chép về thư mục đang đứng
   ssh hoan@221.132.33.150 "ls -t ~/backups | head -1"
   scp hoan@221.132.33.150:~/backups/orbit-YYYYMMDD-HHMMSS.sql.gz .
   ```
2. Nạp vào máy (PowerShell, ở thư mục dự án và thư mục có tệp vừa chép; nếu đang chạy backend dự phòng thì tắt trước, vì đang có kết nối thì không xoá được `orbit_demo`):
   ```powershell
   docker compose up -d
   docker exec study_work_postgres psql -U postgres -c "DROP DATABASE IF EXISTS orbit_demo;" -c "CREATE DATABASE orbit_demo;"
   docker cp .\orbit-YYYYMMDD-HHMMSS.sql.gz study_work_postgres:/tmp/orbit.sql.gz
   docker exec study_work_postgres sh -c "gunzip -c /tmp/orbit.sql.gz | psql -q -U postgres -d orbit_demo"
   ```
3. Chạy (hai cửa sổ PowerShell). Backend đọc `orbit_demo` nhờ biến đặt tạm trong cửa sổ đó, không phải sửa `backend/.env`:
   ```powershell
   cd backend
   $env:DATABASE_URL = "postgresql://postgres:postgrespassword@localhost:5435/orbit_demo?schema=public"
   npm run start
   ```
   ```powershell
   cd frontend
   npm run build
   npm run start
   ```
   Giao diện chạy bản đã build (`npm run start`) nên mở trang nhanh như bản thật, không chậm như `npm run dev`. Mở `http://localhost:3000`.

Giới hạn khi chạy dự phòng không có mạng: đăng nhập Google, Trợ lý AI, email và thông báo đẩy cần Internet, nên đăng nhập bằng email và mật khẩu. Tài khoản đã bật xác thực hai lớp không dùng được mã 6 số trên máy (khoá được mã hoá theo `JWT_SECRET` của VPS), chỉ dùng được mã khôi phục. Chạy thử trọn vẹn một lần trước ngày bảo vệ.
