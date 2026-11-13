# 12_Report_Notes.md — Ghi chú cho báo cáo tốt nghiệp

> Tài liệu trước: [11_Deployment.md](11_Deployment.md)
> Tài liệu sau: Báo cáo luận văn tốt nghiệp trong `report/`
>
> Cập nhật ngày 12/11/2026, đối chiếu từ mã nguồn sau **QD-30** (bỏ cụm trường học, gom về một Sidebar).
> Số ca test bên dưới là số ca có trong code. Lần chạy đầy đủ gần nhất là 31/10 (xem [doc 10](10_Testing.md)), cần chạy lại trước khi chốt báo cáo.

---

## 1. Số liệu quan trọng

| Chỉ số | Giá trị | Nguồn |
|---|---|---|
| Cơ sở dữ liệu | **21 bảng**, 12 enum, 19 migration, 21 ràng buộc `CHECK` | doc 06 |
| API endpoint | **109** (Swagger tại `/api/docs`) | doc 07 |
| Ca test tự động | **197** unit + **244** API tích hợp (PostgreSQL thật) + **31** Playwright (trình duyệt) | `backend/src`, `backend/test`, `frontend/e2e` |
| Thuật toán tự cài đặt | 11: phát hiện vòng (đồ thị), chấm điểm gợi ý "Hôm nay làm gì?", SM-2, lặp lại, bố cục đồ thị lực đẩy–kéo, sinh iCalendar, luật "đáng đúc kết" có lý do, chèn/gỡ bài học trong ghi chú, thứ hạng Kanban bằng số thực, phân tích câu tiếng Việt (thêm nhanh), chỉ số vòng Tri–Hành | doc 09 |
| Thành phần giao diện dùng chung | 14 component (`frontend/components/ui`) + một khung chi tiết dùng cho mọi loại mục | doc 08 |
| Công cụ bật tắt theo Không gian | 8: Bảng Kanban, Lịch, Ghi chú, Mốc, Cần học, Ôn tập, thanh tiến độ, nhắc đúc kết | `frontend/lib/tools.ts` |

## 2. Điểm nổi bật khi bảo vệ

1. **Vòng Tri–Hành.** Ghi chú sinh ra việc; xong việc thì đúc kết bài học ngược vào ghi chú; dòng `Hỏi :: Đáp` trong ghi chú thành thẻ ôn; «Cần học» khoá một việc cho tới khi học xong. Bốn bước này thường nằm ở bốn ứng dụng khác nhau.
2. **Một Object, nhiều góc nhìn.** Việc, ghi chú, sự kiện, tài liệu là cùng một bảng, nên một nội dung nằm được ở nhiều Không gian, đổi loại không mất liên kết, và lịch, Kanban, bản đồ đều đọc chung một nguồn.
3. **Thuật toán tự cài đặt, giải thích được, có test:** cấm vòng phụ thuộc, gợi ý kèm lý do, SM-2, lặp lại, tách câu tiếng Việt.
4. **Ràng buộc nhiều tầng:** DTO → Service → `CHECK` ở CSDL; migration có đánh số; cách ly dữ liệu giữa người dùng và giữa thành viên được kiểm thử có hệ thống.
5. **Riêng tư theo thiết kế:** admin chỉ thấy con số, không thấy nội dung; bài học đúc kết bị lọc khỏi trang chia sẻ công khai; người dùng tải được toàn bộ dữ liệu của mình.
6. **Gọn theo người dùng:** công cụ nâng cao mặc định tắt. Người chỉ quản lý việc chỉ thấy Việc, Lịch, Ghi chú, Đúc kết.

## 3. Câu hỏi hội đồng có thể hỏi và hướng trả lời

| Câu hỏi | Hướng trả lời ngắn |
|---|---|
| Đề tài là "quản lý học tập", sao bỏ môn học, thời khoá biểu, điểm? | "Học tập" ở đây là tự học gắn với việc làm: ghi chú, Cần học, Ôn tập SM-2, đúc kết bài học. Quản lý điểm, lịch học là việc của hệ thống nhà trường và chỉ phục vụ sinh viên đang đi học (QD-30, [plan/02](../plan/02_Quyet_Dinh.md)). |
| Khác Notion, Todoist, Anki ở đâu? | Mỗi ứng dụng làm một phần (ghi chú, việc, thẻ ôn). Ở đây bốn phần nối với nhau bằng liên kết có nghĩa (`SPAWNED_FROM`, `LEARNED_FROM`, `LEARN_FOR`), nên hệ thống biết bài học nào sinh ra từ việc nào. |
| Space khác Tag ở đâu? Sao bỏ Tag? | Một mục nằm được ở nhiều Không gian nên Không gian đã là phân loại ngang; giữ cả hai khiến người dùng lại phải phân vân. |
| Sao gộp 4 loại vào một bảng? | Các tính năng chính đi xuyên nhiều loại (lịch gộp Việc và Sự kiện, đổi Ghi chú thành Việc, liên kết chéo). Đánh đổi là cột rỗng, kiểm soát bằng `CHECK` (doc 06 §5). |
| Liên kết dùng để làm gì ngoài hiển thị? | `DEPENDS_ON` quyết định việc nào bị chặn hay được gợi ý; `PARENT_OF` tính tiến độ Mốc; `[[ ]]` tự sinh liên kết; tất cả vẽ thành bản đồ tri thức. |
| Người dùng không mở app thì sao nhắc được? | Bộ quét nền tạo thông báo trong app, thông báo đẩy (Web Push), email bản tin; lịch `.ics` để Google Calendar nhắc trên điện thoại. |
| AI dùng gì, dữ liệu gửi đi đâu? | Tuỳ chọn, mặc định tắt; chọn Gemini hoặc Anthropic qua biến môi trường; người dùng duyệt trước khi lưu; giới hạn 30 lượt/người/ngày. Gói miễn phí của Gemini dùng nội dung gửi lên để cải thiện sản phẩm ([điều khoản](https://ai.google.dev/gemini-api/terms-archive/terms_12_18_25)), nên demo bằng dữ liệu mẫu. |
| Chia sẻ Không gian có làm lộ dữ liệu khác không? | `AccessService` kiểm vai trò (OWNER, EDITOR, VIEWER) ở mọi truy vấn; Không gian riêng của chủ mục bị ẩn; có 16 ca e2e cách ly (`collab.e2e-spec.ts`). |
| Admin có đọc được ghi chú không? | Không. API admin chỉ trả thông tin tài khoản và số liệu tổng hợp; có test chứng minh. |
| Bảo mật đăng nhập thế nào? | bcrypt; khoá tạm 15 phút sau 5 lần sai; 10 lần/phút/IP cho các API đăng nhập; quên mật khẩu dùng token 32 byte, chỉ lưu bản băm, hạn 30 phút, dùng một lần. |
| Người khác đăng ký bằng email của tôi được không? Đổi mật khẩu thì máy cũ có bị đăng xuất không? | **Hiện chưa chặn được cả hai.** Kế hoạch: xác thực email khi đăng ký; lưu thời điểm đổi mật khẩu và từ chối token cũ. |
| Người dùng muốn xoá dữ liệu thì sao? | Đã có xuất toàn bộ dữ liệu (JSON). **Chưa có xoá tài khoản**, cần bổ sung: Luật Bảo vệ dữ liệu cá nhân 2025 (số 91/2025/QH15, hiệu lực 01/01/2026) cho chủ thể dữ liệu quyền yêu cầu cung cấp và xoá dữ liệu ([nguồn](https://sbv.gov.vn/en/w/tri%E1%BB%83n-khai-thi-h%C3%A0nh-lu%E1%BA%ADt-b%E1%BA%A3o-v%E1%BB%87-d%E1%BB%AF-li%E1%BB%87u-c%C3%A1-nh%C3%A2n-1)). |
| Hai người sửa cùng lúc thì sao? | Hiện người lưu sau thắng; nhật ký hoạt động ghi ai sửa gì. Hướng phát triển: phát hiện xung đột theo `updatedAt`, rồi sửa cùng lúc thời gian thực. |
| Kiểm thử thế nào? | Unit cho hàm thuần (thuật toán, múi giờ), API tích hợp trên PostgreSQL thật (quyền, ràng buộc, cách ly), Playwright cho luồng giao diện, checklist thủ công ([plan/08](../plan/08_Checklist_Kiem_Thu.md)). |
| Hệ thống chịu được bao nhiêu người? Đã ai dùng thử chưa? | Cần số đo hiệu năng và khảo sát SUS theo kế hoạch ở [spec/07](../spec/07_Kiem_Thu_Va_Danh_Gia.md) §3 và §6 trước khi bảo vệ. |

## 4. Hạn chế hiện tại

- Chưa xác thực email khi đăng ký; đổi mật khẩu không huỷ phiên cũ; chưa xoá được tài khoản.
- Token ở `localStorage`, sống 7 ngày, không có refresh token.
- Tìm kiếm phân biệt có dấu và không dấu.
- Thành viên Không gian chung chưa xem được tệp đính kèm và liên kết của mục do người khác tạo.
- Hai người sửa cùng một mục thì người lưu sau thắng, không có cảnh báo.
- Bộ quét nền (cron) chạy trong tiến trình API, nên chỉ chạy được một bản backend.
- Chưa dùng được khi mất mạng.

## 5. Hình ảnh cần đưa vào báo cáo

- **Sơ đồ đã có đủ, sinh bằng `python tools/gen_diagrams.py`** (ảnh ở `diagrams/exports/`): Use Case tổng quan `03_UseCase_Tong_Quan` (kèm bản `.drawio` để sửa), sơ đồ hoạt động Áp dụng `03_Activity_07_Ap_Dung` và Đúc kết `03_Activity_08_Duc_Ket`, kiến trúc triển khai `04_Kien_Truc_Trien_Khai`, Domain Model `05_Domain_Model_Hien_Tai`, ERD tổng quan `06_ERD_Tong_Quan` và bốn ERD chi tiết `06_ERD_1…4`, vòng Tri–Hành `00_Vong_Tri_Hanh`.
- Ma trận quyền 3 vai trò để dạng bảng (lấy từ docs/14 §9c).
- **Chương 4:** ảnh chụp bản sau QD-30: Hôm nay, trang Không gian dạng thẻ, Sidebar, Việc (Danh sách và Bảng), khung chi tiết, trang ghi chú (tạo việc từ dòng chọn), hộp đúc kết, Ôn tập, bản đồ tri thức, Đúc kết tuần, Quản trị; bảng kết quả test, hiệu năng, SUS.

## 6. Hướng phát triển (Chương 5)

- **Bảo mật:** xác thực hai lớp, đăng nhập bằng Google, cookie `HttpOnly` kèm refresh token, danh sách thiết bị đang đăng nhập.
- **Cộng tác:** sửa cùng lúc thời gian thực (CRDT), quyền theo từng mục.
- **Dùng mọi nơi:** chạy ngoại tuyến (PWA lưu tạm), app di động, đồng bộ hai chiều với Google Calendar.
- **AI có người duyệt:** gợi ý liên kết giữa ghi chú, gợi ý chia nhỏ việc.
- **Hạ tầng:** tách cron thành tiến trình riêng để chạy nhiều bản backend; lưu tệp đính kèm lên dịch vụ lưu trữ đối tượng.

---

*Quay lại mục lục: [docs/README.md](README.md)*
