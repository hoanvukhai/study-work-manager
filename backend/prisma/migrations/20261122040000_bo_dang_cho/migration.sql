-- QD-48 (22/11): bỏ «Đang chờ» (việc chờ việc khác xong trước, DEPENDS_ON). Việc phải chờ thì để ở cột
-- tự đặt như «Đang chờ», «Chờ thầy xem» (QD-49). Liên kết chờ cũ đổi thành «Liên quan» để không mất.
UPDATE "object_relations" r
SET "relation_type" = 'RELATES_TO'
WHERE r."relation_type" = 'DEPENDS_ON'
  AND NOT EXISTS (
    SELECT 1 FROM "object_relations" x
    WHERE x."from_object_id" = r."from_object_id" AND x."to_object_id" = r."to_object_id" AND x."relation_type" = 'RELATES_TO'
  );

DELETE FROM "object_relations" WHERE "relation_type" = 'DEPENDS_ON';

-- Thông báo «việc được mở khoá» không còn được tạo; tắt cờ cũ cho rõ (cột giữ lại để tương thích)
UPDATE "notification_settings" SET "enable_unblocked" = false;
