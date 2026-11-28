-- QD-46 (22/11): liên kết cha–con (PARENT_OF) chỉ còn để gắn việc vào Mốc cùng Không gian.
-- Việc con giữa hai việc thường thay bằng «Các bước» (dòng `- [ ] …` trong mô tả).

-- 1. Cha–con giữa hai mục không phải «Mốc → việc» đổi thành «Liên quan» (chưa có thì đổi, có rồi thì bỏ)
UPDATE "object_relations" r
SET "relation_type" = 'RELATES_TO'
FROM "objects" f, "objects" t
WHERE r."relation_type" = 'PARENT_OF'
  AND f."id" = r."from_object_id" AND t."id" = r."to_object_id"
  AND (f."kind" IS DISTINCT FROM 'MILESTONE' OR t."kind" IS NOT DISTINCT FROM 'MILESTONE')
  AND NOT EXISTS (
    SELECT 1 FROM "object_relations" x
    WHERE x."from_object_id" = r."from_object_id" AND x."to_object_id" = r."to_object_id" AND x."relation_type" = 'RELATES_TO'
  );

DELETE FROM "object_relations" r
USING "objects" f, "objects" t
WHERE r."relation_type" = 'PARENT_OF'
  AND f."id" = r."from_object_id" AND t."id" = r."to_object_id"
  AND (f."kind" IS DISTINCT FROM 'MILESTONE' OR t."kind" IS NOT DISTINCT FROM 'MILESTONE');

-- 2. Việc đã bị chuyển sang Không gian khác mà vẫn còn gắn Mốc ở Không gian cũ (lỗi cũ): gỡ khỏi mốc
DELETE FROM "object_relations" r
USING "space_objects" a, "space_objects" b
WHERE r."relation_type" = 'PARENT_OF'
  AND a."object_id" = r."from_object_id" AND b."object_id" = r."to_object_id"
  AND a."space_id" <> b."space_id";
