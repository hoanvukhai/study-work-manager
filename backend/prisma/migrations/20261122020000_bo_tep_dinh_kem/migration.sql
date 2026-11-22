-- QD-45 (22/11): app không còn nhận tải tệp lên. Tệp để ở Google Drive, OneDrive…, app chỉ giữ liên kết.
-- Xoá bảng thông tin tệp; tệp nằm trên đĩa máy chủ (thư mục UPLOAD_DIR) cần xoá tay sau khi chạy migration này.
DROP TABLE IF EXISTS "attachments";
