-- QD-86 (TG-4): phiên tập trung ghi nhận Không gian để lọc đúng cả khi không gắn mục
ALTER TABLE "study_sessions" ADD COLUMN "space_id" UUID;

-- Điền lại space_id cho các phiên cũ có gắn mục
UPDATE "study_sessions" s
   SET "space_id" = so."space_id"
  FROM "space_objects" so
 WHERE so."object_id" = s."object_id"
   AND s."space_id" IS NULL;

CREATE INDEX "study_sessions_user_id_space_id_created_at_idx" ON "study_sessions"("user_id", "space_id", "created_at");

ALTER TABLE "study_sessions"
  ADD CONSTRAINT "study_sessions_space_id_fkey"
  FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE SET NULL ON UPDATE CASCADE;
