-- QD-66 (23/11): loại mục mới «Bộ thẻ» của khu Học tập. Tách riêng khỏi bước chuyển thẻ cũ vì giá trị mới của kiểu
-- liệt kê chỉ dùng được sau khi lệnh thêm giá trị đã ghi xong.
ALTER TYPE "ObjectType" ADD VALUE 'DECK';
