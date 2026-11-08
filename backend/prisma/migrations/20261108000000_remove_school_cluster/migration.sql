-- QD-30: bỏ cụm trường học (môn học, thời khoá biểu, điểm)

-- (1) Dữ liệu: buổi học vào Thùng rác, lịch thi giữ thành Sự kiện thường, bỏ khoá công cụ cũ
UPDATE "objects" SET "lifecycle" = 'TRASH', "deleted_at" = NOW() WHERE "kind" = 'CLASS' AND "deleted_at" IS NULL;
UPDATE "objects" SET "kind" = NULL WHERE "kind" IN ('CLASS', 'EXAM');
UPDATE "spaces" SET "settings" = "settings" - 'enableCourses' - 'enableTimetable' - 'enableGrades';

-- (2) Bỏ các ràng buộc CHECK viết tay dính CLASS / series
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_kind_type";
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_series_class";
ALTER TABLE "objects" DROP CONSTRAINT IF EXISTS "objects_class_no_recurrence";

-- (3) Bỏ bảng, khoá ngoại, chỉ mục, cột
ALTER TABLE "grade_items" DROP CONSTRAINT "grade_items_course_id_fkey";
ALTER TABLE "grade_items" DROP CONSTRAINT "grade_items_object_id_fkey";
ALTER TABLE "courses" DROP CONSTRAINT "courses_space_id_fkey";
ALTER TABLE "courses" DROP CONSTRAINT "courses_created_by_id_fkey";
ALTER TABLE "objects" DROP CONSTRAINT "objects_course_id_fkey";

DROP INDEX IF EXISTS "objects_course_id_idx";
DROP INDEX IF EXISTS "objects_series_id_idx";

ALTER TABLE "objects" DROP COLUMN "course_id", DROP COLUMN "series_id";
ALTER TABLE "notification_settings" DROP COLUMN "enable_class";

DROP TABLE "grade_items";
DROP TABLE "courses";

-- (4) Đổi enum ObjectKind: chỉ còn LEARNING, MILESTONE
DROP INDEX IF EXISTS "objects_user_id_kind_idx";
CREATE TYPE "ObjectKind_new" AS ENUM ('LEARNING', 'MILESTONE');
ALTER TABLE "objects" ALTER COLUMN "kind" TYPE "ObjectKind_new" USING ("kind"::text::"ObjectKind_new");
ALTER TYPE "ObjectKind" RENAME TO "ObjectKind_old";
ALTER TYPE "ObjectKind_new" RENAME TO "ObjectKind";
DROP TYPE "ObjectKind_old";
CREATE INDEX "objects_user_id_kind_idx" ON "objects"("user_id", "kind");

-- (5) Ràng buộc mới: phân loại chỉ dùng cho Việc
ALTER TABLE "objects" ADD CONSTRAINT "objects_kind_type" CHECK ("kind" IS NULL OR "type" = 'TASK');
