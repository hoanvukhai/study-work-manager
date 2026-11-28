-- QD-53 (22/11): lưu nội dung không còn tự nối [[Tiêu đề]]; liên kết chỉ do người dùng tự đặt.
-- Các liên kết đã tự nối trước đây giữ lại thành liên kết thường (không mất, không còn bị tự xoá).
UPDATE "object_relations" SET "auto" = false WHERE "auto" = true;
