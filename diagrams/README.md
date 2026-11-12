# Diagrams — Sơ đồ kỹ thuật hệ thống

Thư mục này chứa toàn bộ các sơ đồ phân tích và thiết kế kỹ thuật được vẽ bằng **draw.io** (`.drawio`).  
Tất cả file ảnh PNG xuất từ sơ đồ để nhúng vào tài liệu được lưu tại thư mục con **`exports/`**.

---

## Danh sách Sơ đồ hệ thống (.drawio & PNG)

### 1. Sơ đồ Phân tích Chức năng (Tài liệu 03)
| File .drawio | File ảnh xuất (exports/) | Mô tả nội dung |
| --- | --- | --- |
| `03_UseCase_00_Overview.drawio` | `03_UseCase_00_Overview.png` | Sơ đồ Use Case tổng quan toàn hệ thống |
| `03_UseCase_01_Auth.drawio.drawio` | `03_UseCase_01_Auth.drawio.png` | Use Case phân hệ Xác thực (Đăng ký, Đăng nhập) |
| `03_UseCase_02_Account.drawio` | `03_UseCase_02_Account.png` | Use Case Quản lý hồ sơ cá nhân |
| `03_UseCase_03_Space.drawio` | `03_UseCase_03_Space.png` | Use Case Quản lý Không gian làm việc |
| `03_UseCase_04_Task.drawio` | `03_UseCase_04_Task.png` | Use Case Quản lý Công việc & Trạng thái |
| `03_UseCase_05_Object_Lifecycle.drawio` | `03_UseCase_05_Object_Lifecycle.png` | Use Case Vòng đời Hạt nhân Đa hình Object |
| `03_UseCase_06_Placement.drawio` | `03_UseCase_06_Placement.png` | Use Case Gắn đối tượng vào nhiều Không gian |
| `03_UseCase_07_Relation.drawio` | `03_UseCase_07_Relation.png` | Use Case Liên kết tri thức chéo hai chiều |
| `03_UseCase_08_View_Dashboard_Notif.drawio` | `03_UseCase_08_View_Dashboard_Notif..png` | Use Case Xem dữ liệu, Dashboard và Thông báo |
| `03_Activity_01_Register.drawio` | `03_Activity_01_Register.png` | Sơ đồ Hoạt động luồng Đăng ký tài khoản |
| `03_Activity_02_Login.drawio` | `03_Activity_02_Login.png` | Sơ đồ Hoạt động luồng Đăng nhập và cấp phát JWT |
| `03_Activity_03_Object_Lifecycle.drawio` | `03_Activity_03_Object_Lifecycle.png` | Sơ đồ Hoạt động Vòng đời Object (Tạo, Sửa, Thùng rác, Xóa vĩnh viễn) |
| `03_Activity_04_Create_Task.drawio` | `03_Activity_04_Create_Task.png` | Sơ đồ Hoạt động luồng Tạo công việc và gán Không gian |
| `03_Activity_05_Remove_Delete.drawio` | `03_Activity_05_Remove_Delete.png` | Sơ đồ Hoạt động Phân biệt "Gỡ khỏi Không gian" vs "Xóa vào Thùng rác" |
| `03_Activity_06_Notification.drawio` | `03_Activity_06_Notification.png` | Sơ đồ Hoạt động Quét và cảnh báo hạn chót công việc |

### 2. Sơ đồ Kiến trúc hệ thống (Tài liệu 04)
| File .drawio | File ảnh xuất (exports/) | Mô tả nội dung |
| --- | --- | --- |
| `04_Context_Diagram.drawio` | `04_Context_Diagram.png` | Sơ đồ Ngữ cảnh hệ thống (System Context Diagram) |
| `04_System_Architecture.drawio` | `04_System_Architecture.png` | Sơ đồ Kiến trúc phân tầng hệ thống (Browser ↔ Next.js ↔ NestJS ↔ PostgreSQL) |

### 3. Sơ đồ Mô hình Nghiệp vụ (Tài liệu 05)
| File .drawio | File ảnh xuất (exports/) | Mô tả nội dung |
| --- | --- | --- |
| `05_Domain_Model.drawio` | `05_Domain_Model.png` | Sơ đồ Thực thể nghiệp vụ độc lập (Domain Model) |

### 4. Sơ đồ Cơ sở dữ liệu (Tài liệu 06)
| File .drawio | File ảnh xuất (exports/) | Mô tả nội dung |
| --- | --- | --- |
| `06_ERD (1).drawio` | `06_ERD.png` | Sơ đồ Thực thể Liên kết (ERD Logic) chuẩn hóa 8 bảng — **bản cũ**, xem mục 5 |

### 5. Sơ đồ sinh tự động từ mã nguồn (cập nhật 12/11/2026)

Các sơ đồ draw.io ở trên vẽ từ tháng 9–10/2026, trước khi có vòng Tri–Hành, làm nhóm và QD-30, nên **đã cũ** (ERD còn 8 bảng và Tag). Bộ hình dưới đây sinh bằng Graphviz, đúng với mã nguồn hiện tại; dùng bộ này cho báo cáo.

```bash
# từ gốc repo, cần Graphviz (lệnh dot): https://graphviz.org/download/
python tools/gen_diagrams.py
```

| File ảnh (exports/, có `.svg` và `.png`) | Nội dung | Nguồn |
| --- | --- | --- |
| `06_ERD_Tong_Quan` | ERD mức logic: 21 bảng, 36 khoá ngoại, ký hiệu chân quạ | `backend/prisma/schema.prisma` |
| `06_ERD_1_Tai_Khoan` | ERD chi tiết: users, đặt lại mật khẩu, cài đặt thông báo, thông báo đẩy, lượt AI, nhật ký quản trị | như trên |
| `06_ERD_2_Khong_Gian` | ERD chi tiết: Không gian, mục trong Không gian, thành viên, lời mời, liên kết chỉ xem, hoạt động | như trên |
| `06_ERD_3_Muc` | ERD chi tiết: objects, liên kết, tệp đính kèm, bình luận, thông báo | như trên |
| `06_ERD_4_Vong_Tri_Hanh` | ERD chi tiết: bài học đúc kết, thẻ ôn, lượt ôn, phiên tập trung | như trên |
| `00_Vong_Tri_Hanh` | Vòng Tri–Hành: Tri → Hành → Đúc kết → Tri, thẻ ôn, Cần học | mô tả trong `tools/gen_diagrams.py` (theo spec/03) |
| `04_Kien_Truc_Trien_Khai` | Kiến trúc triển khai: trình duyệt, frontend, backend, PostgreSQL, dịch vụ ngoài tuỳ chọn | mô tả trong `tools/gen_diagrams.py` (theo `docker-compose.prod.yml`) |

Mã `.dot` của từng hình nằm ở `diagrams/generated/`. Đổi schema thì chạy lại lệnh trên; hai hình cuối phải sửa tay trong script nếu kiến trúc hay vòng lặp thay đổi.

Sơ đồ Use Case và Activity chưa có bản mới: danh sách UC hiện tại (UC-01 → UC-40) nằm ở [docs/03](../docs/03_Functional_Analysis.md); nếu cần hình cho báo cáo thì vẽ thêm vào bản draw.io tổng quan các nhóm Vòng Tri–Hành, Ôn tập, Làm nhóm, Trợ lý AI.

---

## Quy định về thư mục `exports/`

- Thư mục **`diagrams/exports/`** chỉ chứa các sơ đồ kỹ thuật phân tích & thiết kế (Use Case, Activity, Architecture, Domain Model, ERD).
- Toàn bộ ảnh thiết kế giao diện UI/UX (Wireframe, Mockup, Mobile View) được đặt tại **`design/exports/`**.

---

*Chi tiết tài liệu hệ thống: [docs/README.md](../docs/README.md)*
