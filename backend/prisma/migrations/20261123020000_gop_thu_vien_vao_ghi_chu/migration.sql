-- QD-61 (23/11): gộp Thư viện vào Ghi chú. Tài liệu (liên kết, video) thành ghi chú có nguồn: giữ tên, đường dẫn,
-- mô tả, liên kết, vị trí trên Bản đồ. Đánh dấu metadata.tuThuVien = true để sau này còn tách riêng lại được nếu cần.
UPDATE "objects"
SET "type" = 'NOTE', "metadata" = COALESCE("metadata", '{}'::jsonb) || '{"tuThuVien": true}'::jsonb
WHERE "type" = 'REFERENCE';

-- «Tham chiếu tài liệu» thành liên kết thường (không còn loại Tài liệu); đã có liên kết thường cùng chiều thì bỏ bản tham chiếu
DELETE FROM "object_relations" r
WHERE r."relation_type" = 'REFERENCES'
  AND EXISTS (
    SELECT 1 FROM "object_relations" x
    WHERE x."from_object_id" = r."from_object_id" AND x."to_object_id" = r."to_object_id" AND x."relation_type" = 'RELATES_TO'
  );
UPDATE "object_relations" SET "relation_type" = 'RELATES_TO' WHERE "relation_type" = 'REFERENCES';
