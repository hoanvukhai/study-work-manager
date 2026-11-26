-- Bỏ hẳn tính năng Mốc (MILESTONE): xoá dữ liệu Mốc và liên kết PARENT_OF, gỡ cột kind / enum ObjectKind, thu gọn RelationType về RELATES_TO

-- 1. Dọn dữ liệu Mốc, liên kết cha–con gắn mốc và cờ enableMilestones trong cài đặt Không gian
DELETE FROM "object_relations" WHERE "relation_type" = 'PARENT_OF';
DELETE FROM "objects" WHERE "kind" = 'MILESTONE';
UPDATE "spaces" SET "settings" = "settings" - 'enableMilestones';

-- 2. Gỡ ràng buộc, chỉ mục, cột kind và enum ObjectKind
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_kind_type";
DROP INDEX IF EXISTS "objects_user_id_kind_idx";
ALTER TABLE "objects" DROP COLUMN "kind";
DROP TYPE "ObjectKind";

-- 3. Thu gọn enum RelationType chỉ còn RELATES_TO
DROP INDEX IF EXISTS "object_relations_from_object_id_to_object_id_relation_type_key";
ALTER TABLE "object_relations" ALTER COLUMN "relation_type" DROP DEFAULT;
CREATE TYPE "RelationType_new" AS ENUM ('RELATES_TO');
ALTER TABLE "object_relations" ALTER COLUMN "relation_type" TYPE "RelationType_new" USING ("relation_type"::text::"RelationType_new");
ALTER TYPE "RelationType" RENAME TO "RelationType_old";
ALTER TYPE "RelationType_new" RENAME TO "RelationType";
DROP TYPE "RelationType_old";
ALTER TABLE "object_relations" ALTER COLUMN "relation_type" SET DEFAULT 'RELATES_TO';
CREATE UNIQUE INDEX "object_relations_from_object_id_to_object_id_relation_type_key" ON "object_relations"("from_object_id", "to_object_id", "relation_type");
