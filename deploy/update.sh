#!/usr/bin/env bash
# Cập nhật bản đang chạy trên VPS, gọi sau `git pull` (deploy/day-len.cmd tự gọi).
#   bash deploy/update.sh            sao lưu CSDL rồi build lại cả backend và frontend
#   bash deploy/update.sh frontend   chỉ build lại dịch vụ được nêu, không đụng dịch vụ khác
# Build lỗi thì Docker giữ nguyên container cũ, app vẫn chạy bản trước.
set -euo pipefail
cd "$(dirname "$0")/.."
bash deploy/backup.sh
if [ "$#" -gt 0 ]; then
  docker compose -f docker-compose.prod.yml up -d --build --no-deps "$@"
else
  docker compose -f docker-compose.prod.yml up -d --build
fi
docker image prune -f > /dev/null || true   # dọn image cũ sau mỗi lần build cho đỡ đầy ổ
echo "Đã cập nhật xong: $(git log -1 --format='%h %s')"
