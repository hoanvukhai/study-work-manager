-- CreateEnum
CREATE TYPE "ReflectPref" AS ENUM ('AUTO', 'ALWAYS', 'NEVER');

-- CreateEnum
CREATE TYPE "ReflectionKind" AS ENUM ('APPEND_SOURCE', 'APPEND_OTHER', 'NEW_NOTE', 'SKIPPED');

-- CreateEnum
CREATE TYPE "ReflectionSource" AS ENUM ('PROMPT', 'QUEUE', 'MANUAL', 'REMINDER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "RelationType" ADD VALUE 'SPAWNED_FROM';
ALTER TYPE "RelationType" ADD VALUE 'LEARNED_FROM';

-- AlterTable
ALTER TABLE "notification_settings" ADD COLUMN     "enable_reflect" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "object_relations" ADD COLUMN     "label" VARCHAR(300);

-- AlterTable
ALTER TABLE "objects" ADD COLUMN     "reflect_pref" "ReflectPref" NOT NULL DEFAULT 'AUTO';

-- CreateTable
CREATE TABLE "reflections" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "object_id" UUID NOT NULL,
    "note_id" UUID,
    "kind" "ReflectionKind" NOT NULL,
    "source" "ReflectionSource" NOT NULL DEFAULT 'PROMPT',
    "content" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reflections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reflections_user_id_created_at_idx" ON "reflections"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "reflections_object_id_idx" ON "reflections"("object_id");

-- CreateIndex
CREATE INDEX "reflections_note_id_idx" ON "reflections"("note_id");

-- AddForeignKey
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_object_id_fkey" FOREIGN KEY ("object_id") REFERENCES "objects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "objects"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Chỉ Việc / Sự kiện được đặt tuỳ chọn nhắc khác AUTO
ALTER TABLE "objects" ADD CONSTRAINT "objects_reflect_pref_type"
  CHECK ("reflect_pref" = 'AUTO' OR "type" IN ('TASK', 'EVENT'));

-- Bỏ qua thì không có nội dung; có ghi thì nội dung không rỗng
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_content_kind"
  CHECK (("kind" = 'SKIPPED' AND "content" IS NULL)
      OR ("kind" <> 'SKIPPED' AND "content" IS NOT NULL AND length(btrim("content")) > 0));

-- Nội dung tối đa 10.000 ký tự (bài học ≤ 5.000 + ghi chép kèm theo)
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_content_len"
  CHECK ("content" IS NULL OR length("content") <= 10000);
