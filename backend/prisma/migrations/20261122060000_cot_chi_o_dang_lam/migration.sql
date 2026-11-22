-- QD-51 (22/11): cột tự đặt chỉ ở nhóm Đang làm. Cần làm, Xong, Đã huỷ mỗi nhóm đúng một cột, tên cố định.
-- Cột thừa của các nhóm đó (nếu đã tạo lúc thử) bị xoá: khoá ngoại đặt objects.column_id = null nên việc trong
-- cột tự về cột còn lại của nhóm, trạng thái giữ nguyên.

WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "space_id", "status_group" ORDER BY "position", "created_at", "id") AS rn
  FROM "task_columns"
  WHERE "status_group" IN ('TODO', 'DONE', 'CANCELLED')
)
DELETE FROM "task_columns" t USING ranked r WHERE t."id" = r."id" AND r.rn > 1;

-- Đặt tạm tên riêng cho ba cột cố định (tránh trùng tên tạm thời khi đặt lại tên), rồi mới đặt tên cố định
UPDATE "task_columns" SET "name" = '~' || "id"::text WHERE "status_group" IN ('TODO', 'DONE', 'CANCELLED');

-- Cột Đang làm lỡ trùng tên cố định thì thêm « (2)» để không vướng chỉ mục (space_id, name)
UPDATE "task_columns" SET "name" = "name" || ' (2)'
WHERE "status_group" = 'IN_PROGRESS' AND "name" IN ('Cần làm', 'Xong', 'Đã huỷ');

UPDATE "task_columns" SET "name" = 'Cần làm', "position" = 0 WHERE "status_group" = 'TODO';
UPDATE "task_columns" SET "name" = 'Xong', "position" = 0 WHERE "status_group" = 'DONE';
UPDATE "task_columns" SET "name" = 'Đã huỷ', "position" = 0 WHERE "status_group" = 'CANCELLED';
