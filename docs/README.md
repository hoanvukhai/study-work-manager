# Tài liệu Phân tích & Thiết kế

> **Viết báo cáo ĐATN (từ 24/11/2026): dùng [`docs/bao-cao/`](bao-cao/00_README.md)** — bộ tài liệu chuẩn bị viết báo cáo theo bản hệ thống hiện tại. Các tài liệu 01–16 dưới đây mô tả bản cũ, chỉ để tra lịch sử.

Thư mục này chứa toàn bộ 15 tài liệu phân tích, thiết kế và hướng dẫn của đồ án. **Từ 31/10/2026 hướng đi "Tri Hành" (vòng Học ⇄ Làm) được đặc tả ở [`../spec/`](../spec/README.md); khi tài liệu ở đây khác với spec thì spec là bản đúng** (các tài liệu 01–05, 08, 09, 12 sẽ được viết lại theo spec ở giai đoạn báo cáo). Các tài liệu được xây dựng theo chuỗi phụ thuộc nối tiếp nhau — mỗi tài liệu ra đời làm căn cứ cho tài liệu tiếp theo.

Quy định về quy tắc commit, đặt tên file và quy trình làm việc chung: Xem tại [Workflow.md](Workflow.md).

---

## 1. Bảng tiến độ tài liệu

| File | Nội dung chính | Trạng thái |
| --- | --- | --- |
| [01_Research.md](01_Research.md) | Khảo sát bài toán, đối tượng sử dụng, vấn đề thực tế | Hoàn thành |
| [02_Requirement.md](02_Requirement.md) | Danh sách yêu cầu chức năng (FR) và phi chức năng (NFR) | Hoàn thành |
| [03_Functional_Analysis.md](03_Functional_Analysis.md) | User Stories, chi tiết Use Case, Feature Matrix | Hoàn thành |
| [04_System_Architecture.md](04_System_Architecture.md) | Kiến trúc hệ thống, sơ đồ phân tầng, Decision Log | Hoàn thành |
| [05_Domain_Model.md](05_Domain_Model.md) | Các thực thể nghiệp vụ (Entities) và Domain Glossary | Hoàn thành |
| [06_Database_Design.md](06_Database_Design.md) | ERD 17 bảng, Từ điển dữ liệu, ràng buộc CHECK (sinh tự động từ schema) | Hoàn thành |
| [07_API_Design.md](07_API_Design.md) | Danh sách 73 endpoint (sinh tự động từ controller) và quy tắc nghiệp vụ | Hoàn thành |
| [08_UI_UX_Design.md](08_UI_UX_Design.md) | Sitemap, User Flow, Link Figma & Design System | Hoàn thành |
| [09_Implementation.md](09_Implementation.md) | Ghi chú kỹ thuật triển khai mã nguồn | Hoàn thành |
| [10_Testing.md](10_Testing.md) | Chiến lược và danh sách 395 test (183 unit + 212 API) — sinh từ kết quả chạy thật | Hoàn thành |
| [11_Deployment.md](11_Deployment.md) | Chạy phát triển, đóng gói Docker, biến môi trường, lưu ý khi đưa lên mạng | Hoàn thành |
| [12_Report_Notes.md](12_Report_Notes.md) | Tổng hợp số liệu và hình ảnh phục vụ viết báo cáo | Hoàn thành |
| [14_Huong_Dan_Su_Dung.md](14_Huong_Dan_Su_Dung.md) | Hướng dẫn sử dụng Tri Hành (vòng Tri–Hành, từng màn hình, phím tắt, xử lý sự cố) | Mới (31/10) |
| [15_Kiem_Thu_Thu_Cong.md](15_Kiem_Thu_Thu_Cong.md) | Cách chạy test tự động, checklist kiểm thử thủ công, kịch bản demo | Mới (31/10) |

---

## 2. Liên kết giữa các tài liệu

```mermaid
graph TD
    A[01_Research] --> B[02_Requirement]
    B --> C[03_Functional_Analysis]
    C --> D[04_System_Architecture]
    C --> E[05_Domain_Model]
    D --> F[06_Database_Design]
    E --> F
    F --> G[07_API_Design]
    G --> H[08_UI_UX_Design]
    H --> I[09_Implementation]
    I --> J[10_Testing]
    J --> K[11_Deployment]
    K --> L[12_Report_Notes]
```

---

## 3. Tóm tắt nội dung từng tài liệu

- **01_Research:** Khảo sát bài toán quản lý cá nhân, xác định các khó khăn thực tế (Pain Points) và mục tiêu đề tài. Định hình mô hình Không gian linh hoạt (Spaces).
- **02_Requirement:** Định nghĩa 11 nhóm yêu cầu chức năng (FR) và phi chức năng (NFR) kèm mã định danh chi tiết.
- **03_Functional_Analysis:** Chuyển đổi yêu cầu thành User Stories, 18 Use Cases và 6 sơ đồ hoạt động (Activity Diagrams).
- **04_System_Architecture:** Thiết kế kiến trúc tổng quan (Context Diagram, Kiến trúc phân tầng Layered), phân chia module và Decision Log giải thích lựa chọn công nghệ.
- **05_Domain_Model:** Mô hình nghiệp vụ: User, Space, Object (Task/Note/Event/Reference), Placement, Relation, Flashcard, Notification..., vòng đời Object và các quy tắc cốt lõi.
- **06_Database_Design:** Sơ đồ CSDL 12 bảng (PostgreSQL & Prisma), migration, ràng buộc `CHECK` và Data Dictionary — sinh tự động từ mã nguồn.
- **07_API_Design:** Danh sách 59 endpoint (Auth, Space, Object, Relation, View, Planning, Study, Knowledge, Notifications, Admin, Calendar, Reports, Account) kèm quy tắc nghiệp vụ.
- **08_UI_UX_Design:** Triết lý thiết kế tối giản, Sitemap, User Flow, liên kết Figma và 13 ảnh wireframe giao diện thực tế.
- **09_Implementation:** Hướng dẫn cấu trúc mã nguồn Backend (NestJS), Frontend (Next.js 14) và các quy chuẩn lập trình thực tế.
- **10_Testing:** Chiến lược kiểm thử, cách chạy, danh sách 235 test tự động.
- **11_Deployment:** Chạy phát triển, đóng gói Docker Compose, biến môi trường, lưu ý khi triển khai.
- **12_Report_Notes:** Tổng hợp số liệu cốt lõi, danh sách ảnh chụp giao diện và các điểm nổi bật để bảo vệ đồ án tốt nghiệp.

---

*Quay lại: [README.md](../README.md)*
