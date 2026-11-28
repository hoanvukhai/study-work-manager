-- CreateEnum
CREATE TYPE "ObjectKind" AS ENUM ('LEARNING', 'CLASS', 'EXAM', 'MILESTONE');

-- AlterEnum
ALTER TYPE "RelationType" ADD VALUE 'LEARN_FOR';

-- AlterTable
ALTER TABLE "notification_settings" ADD COLUMN     "enable_class" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "objects" ADD COLUMN     "course_id" UUID,
ADD COLUMN     "kind" "ObjectKind",
ADD COLUMN     "series_id" UUID;

-- CreateTable
CREATE TABLE "courses" (
    "id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "created_by_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(30),
    "teacher" VARCHAR(100),
    "credits" INTEGER,
    "semester" VARCHAR(30),
    "target_grade" DECIMAL(4,2),
    "archived_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grade_items" (
    "id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "weight" DECIMAL(5,2) NOT NULL,
    "score" DECIMAL(5,2),
    "max_score" DECIMAL(5,2) NOT NULL DEFAULT 10,
    "object_id" UUID,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "grade_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "courses_space_id_archived_at_idx" ON "courses"("space_id", "archived_at");

-- CreateIndex
CREATE INDEX "grade_items_course_id_idx" ON "grade_items"("course_id");

-- CreateIndex
CREATE INDEX "objects_course_id_idx" ON "objects"("course_id");

-- CreateIndex
CREATE INDEX "objects_series_id_idx" ON "objects"("series_id");

-- CreateIndex
CREATE INDEX "objects_user_id_kind_idx" ON "objects"("user_id", "kind");

-- AddForeignKey
ALTER TABLE "objects" ADD CONSTRAINT "objects_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_object_id_fkey" FOREIGN KEY ("object_id") REFERENCES "objects"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- spec/10 §8.2: ràng buộc
ALTER TABLE "objects" ADD CONSTRAINT "objects_kind_type" CHECK (
  "kind" IS NULL
  OR ("kind" IN ('LEARNING','MILESTONE') AND "type" = 'TASK')
  OR ("kind" IN ('CLASS','EXAM') AND "type" = 'EVENT'));
ALTER TABLE "objects" ADD CONSTRAINT "objects_series_class" CHECK ("series_id" IS NULL OR "kind" = 'CLASS');
ALTER TABLE "objects" ADD CONSTRAINT "objects_class_no_recurrence" CHECK ("kind" IS DISTINCT FROM 'CLASS' OR "recurrence" IS NULL);
ALTER TABLE "courses" ADD CONSTRAINT "courses_credits_range" CHECK ("credits" IS NULL OR "credits" BETWEEN 0 AND 30);
ALTER TABLE "courses" ADD CONSTRAINT "courses_target_range" CHECK ("target_grade" IS NULL OR "target_grade" BETWEEN 0 AND 10);
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_weight_range" CHECK ("weight" > 0 AND "weight" <= 100);
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_max_positive" CHECK ("max_score" > 0);
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_score_range" CHECK ("score" IS NULL OR ("score" >= 0 AND "score" <= "max_score"));

-- Không gian có ghi chú đã có thẻ ôn thì bật sẵn Ôn tập (chức năng học mặc định tắt nhưng không được mất lối vào thẻ cũ)
UPDATE "spaces" SET "settings" = "settings" || '{"enableReview": true}'::jsonb
WHERE "id" IN (SELECT so."space_id" FROM "space_objects" so JOIN "flashcards" f ON f."object_id" = so."object_id");
