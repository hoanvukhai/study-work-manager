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
```bash
cd study-work-manager
git pull
docker compose -f docker-compose.prod.yml up -d --build
```
Đổi `NEXT_PUBLIC_API_URL` hoặc `DOMAIN` thì phải build lại giao diện (lệnh trên đã làm).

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
