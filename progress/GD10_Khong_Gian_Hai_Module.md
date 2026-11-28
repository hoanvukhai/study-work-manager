# GĐ10 — Tổ chức lại theo Không gian và hai module (spec/10)

> Ngày: 02/11/2026 · Trạng thái: **đã hiện thực, chờ người dùng kiểm tra**

## Đã làm
- **CSDL** (migration `20261106000000_space_modules`): `ObjectKind`, `objects.kind/course_id/series_id`, bảng `courses`, `grade_items`, liên kết `LEARN_FOR`, `notification_settings.enable_class`, các CHECK ở spec/10 §8.2. Tổng 23 bảng.
- **Sửa lỗi có sẵn:** thành viên Không gian chung nay thấy mục của cả nhóm ở Bảng, Lịch, Ghi chú, Bản đồ (VR1, VR2); kéo thả Bảng theo VR3; công tắc chức năng có tác dụng ở giao diện mới; Lịch và Hôm nay lấy theo khoảng ngày thay vì bị cắt ở 500 mục.
- **Backend mới:** môn học, thành phần điểm, thời khoá biểu (tạo sẵn từng buổi), điểm môn/"cần bao nhiêu để đạt mục tiêu"/trung bình học kỳ, "Cần học thêm" + danh sách Cần học, kế thừa môn khi tạo việc/ghi chú từ mục nguồn, lọc `courseId`, `kind`, `plain`, `spawned`, `study/due` và `stats` theo Không gian/môn, buổi học không vào hàng chờ đúc kết và không nhắc lịch mặc định.
- **Giao diện:** ô chọn Không gian + `ScopeBar`, menu hai nhóm Công việc/Học tập theo chức năng đang bật, trang Không gian, Chức năng, Môn học, Cần học, Thời khoá biểu, Điểm, Học hôm nay, Mốc, Tổng quan Không gian/môn, ＋ Thêm theo phạm vi, khung chi tiết (môn, mốc, Cần học thêm, Ghi chú buổi này). Đã xoá các trang cũ, đường dẫn cũ chuyển hướng.
- **Khác:** phông Noto Sans tự lưu trong `public/fonts` (build không còn phụ thuộc Google Fonts); dữ liệu mẫu có Không gian "Đại học".

## Kiểm thử
- Unit: 224 (thêm `grades.spec`, `timetable.spec`).
- E2E backend: thêm `space-modules.e2e-spec.ts` (26 ca).
- Playwright: P1–P24 (P4, P7, P10, P14 sửa theo bố cục mới; P18–P24 mới).
- Hai ca `reports.e2e-spec` (tuần trước) lỗi sẵn từ trước, phụ thuộc ngày chạy (đầu tuần), không liên quan.

## Chưa làm / lưu ý
- Quyền theo từng môn, `DEPENDS_ON`/`PARENT_OF` giữa hai người khác nhau (spec/10 §16).
- Chưa thử trên điện thoại thật; chưa viết lại docs/14, 15, ERD, báo cáo.
- 9 chỗ phần chung gọi ngược lên module trên (phân tích 02/11) chưa tách.
