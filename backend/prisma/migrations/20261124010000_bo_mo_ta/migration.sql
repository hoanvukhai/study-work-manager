-- QD-76 (24/11): bỏ «mô tả». Ghi chú thay cho mô tả nên cột `description` không còn ở Không gian, Việc, Sự kiện, Bộ thẻ.
--   - objects.description đổi tên thành objects.body và chỉ Ghi chú dùng (nội dung ghi chú).
--   - «Các bước» của Việc trước đây là các dòng `- [ ] …` trong mô tả; nay là cột objects.steps (JSON: [{ text, done }]).
-- Chữ mô tả cũ của Việc, Sự kiện, Mốc, Bộ thẻ bị xoá (chưa có người dùng thật). Các bước được giữ lại.

ALTER TABLE "objects" ADD COLUMN "steps" JSONB NOT NULL DEFAULT '[]';

-- Chuyển các dòng bước trong mô tả của Việc (không tính Mốc) sang cột steps, đúng luật đọc bước của giao diện cũ:
-- dòng `- [ ] …`, `* [x] …`, `1. [ ] …`; bỏ qua phần trong khối mã (``` hoặc ~~~); chữ gộp khoảng trắng, tối đa 300 ký tự, tối đa 100 bước.
DO $mig$
DECLARE
  r RECORD;
  ln TEXT;
  in_fence BOOLEAN;
  arr JSONB;
  n INT;
  m TEXT[];
BEGIN
  FOR r IN
    SELECT "id", "description" FROM "objects"
    WHERE "type" = 'TASK' AND "kind" IS DISTINCT FROM 'MILESTONE' AND "description" IS NOT NULL AND "description" <> ''
  LOOP
    arr := '[]'::jsonb;
    n := 0;
    in_fence := false;
    FOREACH ln IN ARRAY regexp_split_to_array(replace(r."description", E'\r', ''), E'\n') LOOP
      IF ln ~ '^\s*(```|~~~)' THEN
        in_fence := NOT in_fence;
        CONTINUE;
      END IF;
      IF in_fence OR n >= 100 THEN
        CONTINUE;
      END IF;
      m := regexp_match(ln, '^\s*(?:[-*+]|\d+[.)])\s+\[( |x|X)\]\s+(\S.*)$');
      IF m IS NOT NULL THEN
        arr := arr || jsonb_build_array(jsonb_build_object(
          'text', left(btrim(regexp_replace(m[2], '\s+', ' ', 'g')), 300),
          'done', m[1] <> ' '
        ));
        n := n + 1;
      END IF;
    END LOOP;
    IF n > 0 THEN
      UPDATE "objects" SET "steps" = arr WHERE "id" = r."id";
    END IF;
  END LOOP;
END
$mig$;

-- Chỉ Ghi chú còn nội dung; mô tả của các loại khác bỏ hẳn
UPDATE "objects" SET "description" = NULL WHERE "type" <> 'NOTE';
ALTER TABLE "objects" RENAME COLUMN "description" TO "body";
ALTER TABLE "objects" ADD CONSTRAINT "objects_body_only_note" CHECK ("type" = 'NOTE' OR "body" IS NULL);
ALTER TABLE "objects" ADD CONSTRAINT "objects_steps_only_task" CHECK ("type" = 'TASK' OR "steps" = '[]'::jsonb);

-- Không gian: «Mục tiêu» đã có, mô tả trùng vai nên bỏ
ALTER TABLE "spaces" DROP COLUMN "description";
