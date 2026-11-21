-- Bỏ làm nhóm kiểu mời (plan/12 «Bỏ phần mời», 22/11/2026). Mỗi Không gian chỉ còn của chủ;
-- chia sẻ còn lại duy nhất là liên kết chỉ xem công khai (bảng space_share_links giữ nguyên).

-- 1) Mục do thành viên tạo trong Không gian của người khác chuyển về chủ Không gian,
--    thẻ ôn và tệp đính kèm đi theo chủ mục.
UPDATE "objects" o SET "user_id" = s."user_id"
FROM "space_objects" so JOIN "spaces" s ON s."id" = so."space_id"
WHERE so."object_id" = o."id" AND o."user_id" <> s."user_id";

UPDATE "flashcards" f SET "user_id" = o."user_id"
FROM "objects" o
WHERE f."object_id" = o."id" AND f."user_id" <> o."user_id";

UPDATE "attachments" a SET "user_id" = o."user_id"
FROM "objects" o
WHERE a."object_id" = o."id" AND a."user_id" <> o."user_id";

-- Dấu vết của thành viên cũ trên mục không còn là của họ: phiên tập trung giữ lại nhưng bỏ gắn mục,
-- thông báo về mục đó thì xoá (bấm vào cũng không mở được nữa).
UPDATE "study_sessions" ss SET "object_id" = NULL
FROM "objects" o
WHERE ss."object_id" = o."id" AND ss."user_id" <> o."user_id";

DELETE FROM "notifications" n
USING "objects" o
WHERE n."object_id" = o."id" AND n."user_id" <> o."user_id";

-- 2) Thông báo của các loại không còn dùng
DELETE FROM "notifications" WHERE "type" IN ('INVITED', 'ASSIGNED', 'COMMENTED', 'MENTIONED');

-- 3) Giao việc
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_assignee_task_only";
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_assignee_id_fkey";
DROP INDEX IF EXISTS "objects_assignee_id_idx";
ALTER TABLE "objects" DROP COLUMN IF EXISTS "assignee_id";

-- 4) Thành viên, lời mời, bình luận, nhật ký hoạt động
ALTER TABLE "spaces" DROP COLUMN IF EXISTS "is_shared";
DROP TABLE IF EXISTS "activities";
DROP TABLE IF EXISTS "comments";
DROP TABLE IF EXISTS "space_invites";
DROP TABLE IF EXISTS "space_members";
DROP TYPE IF EXISTS "SpaceRole";
