-- QD-66 (23/11): thẻ ôn thuộc bộ thẻ (mục loại DECK), không còn bắt buộc thuộc một ghi chú. Ghi chú nguồn thành cột
-- tuỳ chọn (xoá ghi chú thì thẻ vẫn còn). Xoá thẻ là đánh dấu (có Hoàn tác).
ALTER TABLE "flashcards" RENAME COLUMN "object_id" TO "deck_id";
ALTER TABLE "flashcards" RENAME CONSTRAINT "flashcards_object_id_fkey" TO "flashcards_deck_id_fkey";
DROP INDEX IF EXISTS "flashcards_object_id_front_key";
ALTER TABLE "flashcards" ADD COLUMN "note_id" UUID;
ALTER TABLE "flashcards" ADD COLUMN "deleted_at" TIMESTAMPTZ;
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "objects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "flashcards_deck_id_idx" ON "flashcards"("deck_id");
CREATE INDEX "flashcards_note_id_idx" ON "flashcards"("note_id");

-- Thẻ cũ: mỗi ghi chú đang có thẻ thành một bộ cùng tên, cùng Không gian, cùng trạng thái (đang dùng, Thùng rác),
-- nối với ghi chú đó; thẻ giữ nguyên lịch ôn, ghi chú đó thành ghi chú nguồn của thẻ.
CREATE TEMP TABLE "deck_map" AS
  SELECT s."note_id", gen_random_uuid() AS "deck_id"
  FROM (SELECT DISTINCT "deck_id" AS "note_id" FROM "flashcards") s;

INSERT INTO "objects" ("id", "user_id", "type", "title", "lifecycle", "deleted_at", "created_at", "updated_at")
SELECT m."deck_id", o."user_id", 'DECK', o."title", o."lifecycle", o."deleted_at", now(), now()
FROM "deck_map" m JOIN "objects" o ON o."id" = m."note_id";

INSERT INTO "space_objects" ("id", "space_id", "object_id", "position", "is_pinned", "added_at")
SELECT gen_random_uuid(), so."space_id", m."deck_id", so."position", false, now()
FROM "deck_map" m JOIN "space_objects" so ON so."object_id" = m."note_id";

INSERT INTO "object_relations" ("id", "from_object_id", "to_object_id", "relation_type", "auto", "created_at")
SELECT gen_random_uuid(), m."deck_id", m."note_id", 'RELATES_TO', false, now()
FROM "deck_map" m;

UPDATE "flashcards" f
SET "note_id" = m."note_id", "deck_id" = m."deck_id"
FROM "deck_map" m
WHERE f."deck_id" = m."note_id";

DROP TABLE "deck_map";
