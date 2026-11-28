-- QD-84 (KT-1): dọn phần còn sót trong CSDL (bảng reflections, enum/cột/khoá cũ)

-- 1. Chuyển dữ liệu cũ
UPDATE "objects" SET "type" = 'NOTE' WHERE "type" = 'REFERENCE';
UPDATE "objects" SET "kind" = NULL WHERE "kind" = 'LEARNING';
DELETE FROM "object_relations" WHERE "relation_type" IN ('DEPENDS_ON', 'LEARN_FOR');

-- Liên kết cũ còn lại thành liên kết thường. Bỏ bản trùng trước vì (từ, tới, loại) là duy nhất.
DELETE FROM "object_relations" r
 WHERE r."relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM')
   AND EXISTS (SELECT 1 FROM "object_relations" x
                WHERE x."from_object_id" = r."from_object_id" AND x."to_object_id" = r."to_object_id"
                  AND x."relation_type" = 'RELATES_TO');
DELETE FROM "object_relations" r USING "object_relations" k
 WHERE r."relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM')
   AND k."relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM')
   AND r."from_object_id" = k."from_object_id" AND r."to_object_id" = k."to_object_id"
   AND r."id" > k."id";
UPDATE "object_relations" SET "relation_type" = 'RELATES_TO'
 WHERE "relation_type" IN ('REFERENCES', 'SPAWNED_FROM', 'LEARNED_FROM');

DELETE FROM "notifications" WHERE "type" = 'UNBLOCKED';
UPDATE "spaces" SET "settings" = "settings" - 'enableKanban' - 'enableCalendar' - 'enableNotes';

-- 2. Bỏ bảng, cột, ràng buộc và enum cũ
DROP TABLE "reflections";
ALTER TABLE "objects"
  DROP CONSTRAINT IF EXISTS "objects_reflect_pref_type",
  DROP CONSTRAINT IF EXISTS "objects_reference_has_url",
  DROP COLUMN "reflect_pref";
ALTER TABLE "notification_settings"
  DROP COLUMN "enable_unblocked",
  DROP COLUMN "enable_reflect";
DROP TYPE "ReflectPref";
DROP TYPE "ReflectionKind";
DROP TYPE "ReflectionSource";

-- 3. Bỏ tạm các CHECK và chỉ mục nhắc cột enum sắp đổi kiểu
ALTER TABLE "objects"
  DROP CONSTRAINT IF EXISTS "objects_body_only_note",
  DROP CONSTRAINT IF EXISTS "objects_estimate_only_task",
  DROP CONSTRAINT IF EXISTS "objects_event_has_start",
  DROP CONSTRAINT IF EXISTS "objects_kind_type",
  DROP CONSTRAINT IF EXISTS "objects_priority_task_event",
  DROP CONSTRAINT IF EXISTS "objects_recurrence_task_event",
  DROP CONSTRAINT IF EXISTS "objects_status_only_task",
  DROP CONSTRAINT IF EXISTS "objects_steps_only_task";
DROP INDEX IF EXISTS "objects_user_id_type_idx";
DROP INDEX IF EXISTS "objects_user_id_kind_idx";
DROP INDEX IF EXISTS "object_relations_from_object_id_to_object_id_relation_type_key";

-- 4. Đổi kiểu ba enum: ObjectType, ObjectKind, RelationType
CREATE TYPE "ObjectType_new" AS ENUM ('TASK', 'NOTE', 'EVENT', 'DECK');
ALTER TABLE "objects" ALTER COLUMN "type" TYPE "ObjectType_new" USING ("type"::text::"ObjectType_new");
ALTER TYPE "ObjectType" RENAME TO "ObjectType_old";
ALTER TYPE "ObjectType_new" RENAME TO "ObjectType";
DROP TYPE "ObjectType_old";

CREATE TYPE "ObjectKind_new" AS ENUM ('MILESTONE');
ALTER TABLE "objects" ALTER COLUMN "kind" TYPE "ObjectKind_new" USING ("kind"::text::"ObjectKind_new");
ALTER TYPE "ObjectKind" RENAME TO "ObjectKind_old";
ALTER TYPE "ObjectKind_new" RENAME TO "ObjectKind";
DROP TYPE "ObjectKind_old";

ALTER TABLE "object_relations" ALTER COLUMN "relation_type" DROP DEFAULT;
CREATE TYPE "RelationType_new" AS ENUM ('RELATES_TO', 'PARENT_OF');
ALTER TABLE "object_relations" ALTER COLUMN "relation_type" TYPE "RelationType_new" USING ("relation_type"::text::"RelationType_new");
ALTER TYPE "RelationType" RENAME TO "RelationType_old";
ALTER TYPE "RelationType_new" RENAME TO "RelationType";
DROP TYPE "RelationType_old";
ALTER TABLE "object_relations" ALTER COLUMN "relation_type" SET DEFAULT 'RELATES_TO';

-- 5. Thêm lại chỉ mục và đúng 8 CHECK đã bỏ tạm
CREATE INDEX "objects_user_id_type_idx" ON "objects"("user_id", "type");
CREATE INDEX "objects_user_id_kind_idx" ON "objects"("user_id", "kind");
CREATE UNIQUE INDEX "object_relations_from_object_id_to_object_id_relation_type_key" ON "object_relations"("from_object_id", "to_object_id", "relation_type");

ALTER TABLE "objects"
  ADD CONSTRAINT "objects_body_only_note" CHECK ("type" = 'NOTE' OR "body" IS NULL),
  ADD CONSTRAINT "objects_estimate_only_task" CHECK ("type" = 'TASK' OR "estimated_minutes" IS NULL),
  ADD CONSTRAINT "objects_event_has_start" CHECK ("type" <> 'EVENT' OR "start_at" IS NOT NULL),
  ADD CONSTRAINT "objects_kind_type" CHECK ("kind" IS NULL OR "type" = 'TASK'),
  ADD CONSTRAINT "objects_priority_task_event" CHECK ("type" IN ('TASK', 'EVENT') OR "priority" IS NULL),
  ADD CONSTRAINT "objects_recurrence_task_event" CHECK ("type" IN ('TASK', 'EVENT') OR "recurrence" IS NULL),
  ADD CONSTRAINT "objects_status_only_task" CHECK ("type" = 'TASK' OR "status" IS NULL),
  ADD CONSTRAINT "objects_steps_only_task" CHECK ("type" = 'TASK' OR "steps" = '[]'::jsonb);
