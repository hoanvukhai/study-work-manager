-- Hai tầng (plan/14): Không gian xoá mềm; mỗi mục thuộc đúng một Không gian.
-- Sao lưu trước khi chạy: bước 3 bỏ chỗ gắn thứ hai trở đi của mục đang nằm ở nhiều Không gian.

-- 1. Xoá mềm Không gian
ALTER TABLE "spaces" ADD COLUMN "deleted_at" TIMESTAMPTZ;

-- 2. «Không gian của tôi» cho người chưa có Không gian nào đang dùng hoặc còn mục chưa xếp, rồi gắn các mục chưa xếp vào đó
WITH needy AS (
  SELECT u."id" AS user_id
  FROM "users" u
  WHERE NOT EXISTS (
          SELECT 1 FROM "spaces" s
          WHERE s."user_id" = u."id" AND s."archived_at" IS NULL AND s."deleted_at" IS NULL
        )
     OR EXISTS (
          SELECT 1 FROM "objects" o
          WHERE o."user_id" = u."id"
            AND NOT EXISTS (SELECT 1 FROM "space_objects" so WHERE so."object_id" = o."id")
        )
), created AS (
  INSERT INTO "spaces" ("id", "user_id", "name", "icon", "color", "settings", "created_at", "updated_at")
  SELECT gen_random_uuid(), n.user_id, 'Không gian của tôi', '📁', '#6366f1', '{}'::jsonb, now(), now()
  FROM needy n
  RETURNING "id", "user_id"
)
INSERT INTO "space_objects" ("id", "space_id", "object_id", "position", "is_pinned", "added_at")
SELECT gen_random_uuid(), c."id", o."id", 0, false, now()
FROM created c
JOIN "objects" o ON o."user_id" = c."user_id"
WHERE NOT EXISTS (SELECT 1 FROM "space_objects" so WHERE so."object_id" = o."id");

-- 3. Mỗi mục giữ đúng một dòng: dòng có added_at sớm nhất
DELETE FROM "space_objects"
WHERE "id" IN (
  SELECT "id" FROM (
    SELECT "id", row_number() OVER (PARTITION BY "object_id" ORDER BY "added_at", "id") AS rn
    FROM "space_objects"
  ) t
  WHERE t.rn > 1
);

-- 4. Khoá: một mục chỉ thuộc một Không gian
CREATE UNIQUE INDEX "space_objects_object_id_key" ON "space_objects"("object_id");
