#!/usr/bin/env bash
# Sao lưu CSDL hằng đêm, giữ 14 bản gần nhất. Chạy bằng cron (xem deploy/README.md).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${BACKUP_DIR:-$HOME/backups}"
mkdir -p "$OUT"
FILE="$OUT/orbit-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose -f docker-compose.prod.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$FILE"
# Bỏ bản rỗng/hỏng, giữ 14 bản mới nhất
[ -s "$FILE" ] || { rm -f "$FILE"; echo "Sao lưu thất bại" >&2; exit 1; }
ls -1t "$OUT"/orbit-*.sql.gz | tail -n +15 | xargs -r rm -f
echo "Đã sao lưu: $FILE"
