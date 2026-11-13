# 03_Functional_Analysis.md — Phân tích chức năng

> Tài liệu trước: [02_Requirement.md](02_Requirement.md)
> Tài liệu sau: [04_System_Architecture.md](04_System_Architecture.md) và [05_Domain_Model.md](05_Domain_Model.md)

---

## 1. User Stories

### Auth

| ID    | User Story                                                                                                     | FR liên quan | Module |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------ | ------ |
| US-01 | Là người dùng, tôi muốn đăng ký tài khoản bằng email và mật khẩu để sử dụng ứng dụng.                        | FR-AUTH-01   | Auth   |
| US-02 | Là người dùng, tôi muốn đăng nhập bằng tài khoản đã đăng ký để truy cập dữ liệu cá nhân.                    | FR-AUTH-02   | Auth   |
| US-03 | Là người dùng, tôi muốn đăng xuất khỏi hệ thống để đảm bảo an toàn cho tài khoản.                           | FR-AUTH-04   | Auth   |
| US-04 | Là người dùng, tôi muốn cập nhật thông tin cá nhân để thông tin tài khoản luôn chính xác.                    | FR-AUTH-06   | Auth   |
| US-05 | Là người dùng, tôi muốn thay đổi mật khẩu khi cần để tăng tính bảo mật.                                     | FR-AUTH-07   | Auth   |

---

### Space

| ID    | User Story                                                                                                                                      | FR liên quan | Module |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------ |
| US-06 | Là người dùng, tôi muốn tạo một Space theo chủ đề riêng để quản lý mọi thứ liên quan trong đó mà không phải phân vân nó thuộc "Học" hay "Việc". | FR-SPACE-01  | Space  |
| US-07 | Là người dùng, tôi muốn xem danh sách các Space của mình để nhanh chóng chọn không gian cần làm việc.                                           | FR-SPACE-02  | Space  |
| US-08 | Là người dùng, tôi muốn đổi tên hoặc sắp xếp thứ tự ưu tiên.                                                                                    | FR-SPACE-04  | Space  |
| US-09 | Là người dùng, tôi muốn xoá một Space khi không còn cần đến để giữ danh sách gọn gàng.                                                          | FR-SPACE-05  | Space  |

---

### Task

| ID    | User Story                                                                                                     | FR liên quan              | Module |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------------------- | ------ |
| US-10 | Là người dùng, tôi muốn tạo công việc mới trong một Space để theo dõi những gì cần thực hiện.                | FR-TASK-01                | Task   |
| US-11 | Là người dùng, tôi muốn chỉnh sửa thông tin công việc để cập nhật khi có thay đổi.                          | FR-TASK-04                | Task   |
| US-12 | Là người dùng, tôi muốn xoá công việc không còn cần thiết để danh sách luôn gọn gàng.                       | FR-TASK-05                | Task   |
| US-13 | Là người dùng, tôi muốn đánh dấu công việc đã hoàn thành để theo dõi tiến độ.                               | FR-TASK-06                | Task   |
| US-14 | Là người dùng, tôi muốn đặt deadline và mức độ ưu tiên cho công việc để sắp xếp thứ tự xử lý.               | FR-TASK-01                | Task   |
| US-15 | Là người dùng, tôi muốn tìm kiếm và lọc công việc để nhanh chóng tìm được nội dung cần thiết.               | FR-TASK-09                | Task   |

---

### Note

| ID    | User Story                                                                                              | FR liên quan | Module |
| ----- | ------------------------------------------------------------------------------------------------------- | ------------ | ------ |
| US-17 | Là người dùng, tôi muốn tạo ghi chú trong một Space để lưu lại suy nghĩ, tóm tắt bài học hoặc kế hoạch. | FR-NOTE-01   | Note   |
| US-18 | Là người dùng, tôi muốn chỉnh sửa nội dung ghi chú để cập nhật khi có thông tin mới.                    | FR-NOTE-04   | Note   |
| US-19 | Là người dùng, tôi muốn xoá ghi chú không còn cần thiết.                                                | FR-NOTE-05   | Note   |
| US-20 | Là người dùng, tôi muốn tìm kiếm ghi chú theo tiêu đề để truy cập nhanh khi cần.                        | FR-NOTE-08   | Note   |

---

### Event

| ID    | User Story                                                                                                     | FR liên quan              | Module |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------------------- | ------ |
| US-21 | Là người dùng, tôi muốn tạo sự kiện trong một Space để ghi lại các buổi họp, lịch học hoặc deadline quan trọng. | FR-EVENT-01            | Event  |
| US-22 | Là người dùng, tôi muốn chỉnh sửa hoặc xoá sự kiện khi kế hoạch thay đổi.                                   | FR-EVENT-03, FR-EVENT-04  | Event  |

---

### Reference

| ID    | User Story                                                                                                     | FR liên quan | Module    |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------ | --------- |
| US-23 | Là người dùng, tôi muốn lưu link tài liệu tham khảo vào một Space để không phải tìm lại mỗi lần cần.        | FR-REF-01    | Reference |

---

### Relation

| ID    | User Story                                                                                                                         | FR liên quan     | Module   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------- | -------- |
| US-25 | Là người dùng, tôi muốn liên kết ghi chú với công việc để biết tài liệu nào phục vụ cho việc nào.           | FR-REL-01         | Relation |
| US-26 | Là người dùng, tôi muốn đặt nhãn tự do cho mối liên kết giữa 2 Object (ví dụ: "cần làm trước", "tham khảo") để thể hiện đúng mối quan hệ theo cách tôi hiểu. | FR-REL-01         | Relation |
| US-27 | Là người dùng, tôi muốn liên kết tài liệu tham khảo với sự kiện để chuẩn bị sẵn trước buổi họp.            | FR-REL-01         | Relation |
| US-28 | Là người dùng, tôi muốn xem tất cả nội dung đang liên kết với một Object cụ thể (cả 2 chiều) để nắm được toàn bộ context. | FR-REL-02         | Relation |

---

### Placement — Đặt Object vào Space

| ID    | User Story                                                                                                                                      | FR liên quan     | Module    |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | --------- |
| US-29 | Là người dùng, tôi muốn đặt một ghi chú vào cả Space “Đồ án” lẫn Space “Học NestJS” vì nó liên quan đến cả hai, không muốn sao chép. | FR-PLACE-02       | Placement |
| US-30 | Là người dùng, tôi muốn gỡ một công việc khỏi Space mà không xóa nó, vì nó vẫn có thể nằm ở Space khác hoặc chỉ đơn giản chưa cần gắn vào đâu. | FR-PLACE-03       | Placement |
| US-31 | Là người dùng, tôi muốn xem danh sách các nội dung chưa được gắn vào Space nào (Unassigned) để không để thông tin thất lạc. | FR-PLACE-05       | Placement |

---

### Vòng đời Object (Lifecycle)

| ID    | User Story                                                                                                                                        | FR liên quan     | Module  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------- |
| US-32 | Là người dùng, tôi muốn đưa một ghi chú vào Archive khi không dùng thường xuyên nhưng vẫn muốn giữ lại.                                 | FR-TASK-05 (*)    | Object  |
| US-33 | Là người dùng, tôi muốn chuyển nội dung không cần vào Trash trước khi quyết định xóa vĩnh viễn để tránh xóa nhầm.                  | FR-TASK-05 (*)    | Object  |
| US-34 | Là người dùng, tôi muốn khôi phục một nội dung từ Trash nếu lỡ tay xóa.                                                             | FR-TASK-05 (*)    | Object  |

---

### View

| ID    | User Story                                                                                                     | FR liên quan | Module |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------ | ------ |
| US-35 | Là người dùng, tôi muốn xem lịch theo ngày/tuần/tháng để theo dõi deadline và sự kiện sắp đến.              | FR-VIEW-01   | View   |
| US-36 | Là người dùng, tôi muốn xem toàn bộ nội dung trong một Space dạng danh sách để có cái nhìn tổng thể.        | FR-VIEW-02   | View   |
| US-37 | Là người dùng, tôi muốn xem công việc theo bảng Kanban để quản lý tiến độ trực quan hơn.                    | FR-VIEW-03   | View   |

---

### Dashboard

| ID    | User Story                                                                                                                                 | FR liên quan | Module    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | --------- |
| US-38 | Là người dùng, tôi muốn xem ngay trên Dashboard những công việc và sự kiện sắp đến hạn để biết mình cần ưu tiên cái gì. | FR-DASH-01   | Dashboard |
| US-39 | Là người dùng, tôi muốn xem thống kê tổng quan công việc theo trạng thái để đánh giá nhanh tiến độ.                         | FR-DASH-02   | Dashboard |
| US-40 | Là người dùng, tôi muốn truy cập nhanh vào Space hoặc công việc từ Dashboard để thao tác thuận tiện.                     | FR-DASH-05   | Dashboard |

---

### Notification

| ID    | User Story                                                                                                     | FR liên quan  | Module       |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------------- | ------------ |
| US-41 | Là người dùng, tôi muốn nhận thông báo khi công việc hoặc sự kiện sắp đến hạn để không bỏ lỡ.               | FR-NOTIF-01   | Notification |
| US-42 | Là người dùng, tôi muốn xem danh sách các thông báo chưa đọc để không bỏ lỡ thông tin quan trọng.           | FR-NOTIF-02   | Notification |
| US-43 | Là người dùng, tôi muốn đánh dấu thông báo đã đọc sau khi xem để dễ quản lý.                                | FR-NOTIF-04   | Notification |

---

## 2. Use Case Diagram (Sơ đồ Use Case)

### Sơ đồ tổng quan (bản hiện tại, 13/11/2026)

Đủ UC-01 → UC-40, gom theo nhóm; Chủ Không gian, Thành viên, Quản trị viên là Người dùng có thêm quyền. Hình sinh bằng `python tools/gen_diagrams.py`; bản sửa được bằng draw.io: [`diagrams/03_UseCase_Tong_Quan.drawio`](../diagrams/03_UseCase_Tong_Quan.drawio).

![Use Case tổng quan](../diagrams/exports/03_UseCase_Tong_Quan.png)

> ⚠ Các sơ đồ dưới đây (tổng quan cũ và sơ đồ theo module, cùng sơ đồ hoạt động 4.1 → 4.6) vẽ ngày 03/10/2026, mới có phần lõi ban đầu, chưa có vòng Tri–Hành, Cần học, Ôn tập, làm nhóm, chia sẻ, AI, nhập và xuất. Giữ để tham khảo; báo cáo dùng hình tổng quan ở trên.

### Sơ đồ tổng quan giai đoạn đầu (03/10/2026)
![Tổng quan giai đoạn đầu](../diagrams/exports/03_UseCase_00_Overview.png)

### Các sơ đồ chi tiết theo Module

**Module Xác thực:**
![Auth](../diagrams/exports/03_UseCase_01_Auth.drawio.png)

**Module Quản lý tài khoản:**
![Account](../diagrams/exports/03_UseCase_02_Account.png)

**Module Quản lý Space:**
![Space](../diagrams/exports/03_UseCase_03_Space.png)

**Module Quản lý Task:**
![Task](../diagrams/exports/03_UseCase_04_Task.png)

**Module Lifecycle Object:**
![Object Lifecycle](../diagrams/exports/03_UseCase_05_Object_Lifecycle.png)

**Module Placement:**
![Placement](../diagrams/exports/03_UseCase_06_Placement.png)

**Module Relation:**
![Relation](../diagrams/exports/03_UseCase_07_Relation.png)

**Module View / Dashboard / Notification:**
![View, Dashboard, Notif](../diagrams/exports/03_UseCase_08_View_Dashboard_Notif..png)

---

## 3. Chi tiết Use Case

> Mô tả các Use Case quan trọng hoặc có nhiều Business Rule. Các UC đơn giản (xem danh sách, xem chi tiết) không cần mô tả riêng.

---

### UC-01: Đăng ký tài khoản

| | |
|---|---|
| **Actor** | Khách (chưa đăng nhập) |
| **Precondition** | Người dùng chưa có tài khoản trong hệ thống |
| **Trigger** | Người dùng nhấn nút "Đăng ký" |
| **Main Flow** | 1. Người dùng nhập họ tên, email và mật khẩu <br> 2. Hệ thống kiểm tra email chưa tồn tại trong hệ thống <br> 3. Hệ thống kiểm tra mật khẩu tối thiểu 8 ký tự <br> 4. Hệ thống tạo tài khoản, hash mật khẩu <br> 5. Hệ thống chuyển người dùng sang trang đăng nhập |
| **Alternative Flow** | 2a. Email đã tồn tại → hiển thị lỗi "Email đã được đăng ký" <br> 3a. Mật khẩu dưới 8 ký tự → hiển thị lỗi "Mật khẩu tối thiểu 8 ký tự" |
| **Postcondition** | Tài khoản được tạo trong database, chưa có Space hay Object nào |
| **FR liên quan** | FR-AUTH-01 |

---

### UC-02: Đăng nhập

| | |
|---|---|
| **Actor** | Khách (chưa đăng nhập) |
| **Precondition** | Người dùng đã có tài khoản |
| **Trigger** | Người dùng nhấn nút "Đăng nhập" |
| **Main Flow** | 1. Người dùng nhập email và mật khẩu <br> 2. Hệ thống kiểm tra email tồn tại <br> 3. Hệ thống so sánh mật khẩu đã hash <br> 4. Hệ thống tạo JWT token <br> 5. Hệ thống chuyển người dùng vào trang Dashboard |
| **Alternative Flow** | 2a. Email không tồn tại → hiển thị lỗi "Email hoặc mật khẩu không đúng" <br> 3a. Mật khẩu sai → hiển thị lỗi "Email hoặc mật khẩu không đúng" (dùng chung thông báo để tránh lộ thông tin) |
| **Postcondition** | Người dùng được xác thực, có JWT token hợp lệ, truy cập được các chức năng |
| **FR liên quan** | FR-AUTH-02, FR-AUTH-03 |

---

### UC-03: Quên mật khẩu

| | |
|---|---|
| **Actor** | Khách (chưa đăng nhập) |
| **Precondition** | Người dùng có tài khoản và truy cập được email đã đăng ký |
| **Trigger** | Người dùng nhấn "Quên mật khẩu" |
| **Main Flow** | 1. Người dùng nhập địa chỉ email <br> 2. Hệ thống kiểm tra email tồn tại trong hệ thống <br> 3. Hệ thống tạo link đặt lại mật khẩu có thời hạn và gửi về email <br> 4. Người dùng mở email, nhấn vào link <br> 5. Người dùng nhập mật khẩu mới và xác nhận lại <br> 6. Hệ thống cập nhật mật khẩu mới, huỷ link vừa dùng <br> 7. Hệ thống chuyển người dùng về trang đăng nhập |
| **Alternative Flow** | 2a. Email không tồn tại → vẫn hiển thị "Nếu email hợp lệ, bạn sẽ nhận được hướng dẫn" (không tiết lộ email có hay không) <br> 5a. Mật khẩu mới dưới 8 ký tự → hiển thị lỗi <br> 5b. Mật khẩu mới và xác nhận không khớp → hiển thị lỗi |
| **Postcondition** | Mật khẩu được cập nhật; link đặt lại bị vô hiệu hoá |
| **FR liên quan** | FR-AUTH-08, FR-AUTH-09 |

---

### UC-04: Cập nhật thông tin cá nhân

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Người dùng đang ở trang cài đặt tài khoản |
| **Trigger** | Người dùng nhấn "Chỉnh sửa thông tin" |
| **Main Flow** | 1. Hệ thống hiển thị form với thông tin hiện tại (họ tên, ảnh đại diện) <br> 2. Người dùng chỉnh sửa thông tin mong muốn <br> 3. Người dùng nhấn "Lưu" <br> 4. Hệ thống cập nhật thông tin vào database <br> 5. Hệ thống hiển thị thông báo "Cập nhật thành công" |
| **Alternative Flow** | 2a. Họ tên để trống → hiển thị lỗi "Họ tên không được để trống" |
| **Postcondition** | Thông tin cá nhân được cập nhật, hiển thị ngay trên giao diện |
| **FR liên quan** | FR-AUTH-06 |

---

### UC-05: Tạo Space

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Người dùng đang ở màn hình danh sách Space |
| **Trigger** | Người dùng nhấn nút "Tạo Space mới" |
| **Main Flow** | 1. Người dùng nhập tên Space (bắt buộc), mô tả và chọn màu (tuỳ chọn) <br> 2. Hệ thống kiểm tra tên không để trống <br> 3. Hệ thống tạo Space, gắn `ownerId` với người dùng hiện tại <br> 4. Hệ thống chuyển vào trang chi tiết Space vừa tạo |
| **Alternative Flow** | 2a. Tên để trống → hiển thị lỗi "Tên Space không được để trống" |
| **Postcondition** | Space được tạo, hiển thị trong danh sách Space của người dùng. Chưa có Object nào bên trong. |
| **FR liên quan** | FR-SPACE-01 |

---

### UC-06: Xoá Space

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Space tồn tại và thuộc về người dùng hiện tại |
| **Trigger** | Người dùng chọn "Xoá Space" |
| **Main Flow** | 1. Hệ thống hiển thị hộp thoại xác nhận: "Xoá Space sẽ gỡ tất cả Object ra khỏi Space này. Các Object vẫn được giữ lại." <br> 2. Người dùng xác nhận xoá <br> 3. Hệ thống xoá tất cả bản ghi `SpaceObject` liên quan đến Space này <br> 4. Hệ thống xoá Space khỏi database <br> 5. Hệ thống chuyển người dùng về danh sách Space |
| **Alternative Flow** | 2a. Người dùng huỷ → không có gì thay đổi |
| **Postcondition** | Space bị xoá. Các Object từng nằm trong Space vẫn tồn tại trong hệ thống (ở Space khác hoặc Unassigned). |
| **FR liên quan** | FR-SPACE-05 |

---

### UC-07: Tạo Task

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Người dùng đang xem nội dung một Space hoặc ở khu vực Unassigned |
| **Trigger** | Người dùng nhấn "Tạo Task mới" |
| **Main Flow** | 1. Người dùng nhập tiêu đề Task (bắt buộc) <br> 2. Người dùng nhập mô tả, chọn deadline, mức độ ưu tiên (tuỳ chọn) <br> 3. Hệ thống kiểm tra tiêu đề không để trống <br> 4. Hệ thống kiểm tra deadline không ở quá khứ (nếu có nhập) <br> 5. Hệ thống tạo Object (type=TASK) với `ownerId` là người dùng hiện tại, trạng thái mặc định Todo <br> 6. Nếu người dùng đang trong một Space, hệ thống tự động tạo bản ghi `SpaceObject` đặt Task vào Space đó <br> 7. Hệ thống hiển thị Task vừa tạo trong danh sách |
| **Alternative Flow** | 3a. Tiêu đề để trống → hiển thị lỗi "Tiêu đề không được để trống" <br> 4a. Deadline ở quá khứ → hiển thị lỗi "Deadline không được ở quá khứ" |
| **Postcondition** | Task được tạo. Nếu tạo từ trong Space thì tự động được đặt vào Space đó qua SpaceObject. |
| **FR liên quan** | FR-TASK-01 |

---

### UC-08: Cập nhật trạng thái Task

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Task tồn tại, thuộc người dùng, đang ở trạng thái active |
| **Trigger** | Người dùng chọn trạng thái mới cho Task |
| **Main Flow** | 1. Người dùng chọn trạng thái mới (Todo / Doing / Done) <br> 2. Hệ thống cập nhật trạng thái Task <br> 3. Hệ thống cập nhật hiển thị ngay trên giao diện |
| **Alternative Flow** | 2a. Task vừa chuyển sang Done và có thông báo nhắc nhở đang chờ → hệ thống huỷ thông báo đó |
| **Postcondition** | Trạng thái Task được cập nhật. Task Done không còn nhận thông báo nhắc nhở. |
| **FR liên quan** | FR-TASK-06 |

---

> **UC-09 (Gắn Tag) đã bị bỏ** theo quyết định QD-01: Không gian đã đảm nhận việc phân loại ngang, giữ cả hai gây trùng chức năng.

---

### UC-10: Archive Object

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Object đang active (chưa archive, chưa trash), thuộc người dùng |
| **Trigger** | Người dùng chọn "Lưu trữ (Archive)" trong menu của Object |
| **Main Flow** | 1. Hệ thống set `archivedAt = now()` cho Object <br> 2. Object biến khỏi danh sách hiển thị mặc định <br> 3. Hệ thống hiển thị thông báo "Đã lưu trữ" kèm nút "Hoàn tác" |
| **Alternative Flow** | 3a. Người dùng nhấn "Hoàn tác" → hệ thống set `archivedAt = null`, Object quay lại danh sách |
| **Postcondition** | Object bị ẩn khỏi danh sách mặc định nhưng vẫn tìm được trong khu vực "Đã lưu trữ". Các bản ghi SpaceObject không bị xoá. |
| **FR liên quan** | FR-TASK-05, FR-NOTE-05, FR-EVENT-04, FR-REF-05 |

---

### UC-11: Chuyển Object vào Trash

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Object thuộc người dùng, chưa bị xoá vĩnh viễn |
| **Trigger** | Người dùng chọn "Chuyển vào Trash" |
| **Main Flow** | 1. Hệ thống set `deletedAt = now()` cho Object <br> 2. Object biến khỏi mọi danh sách thông thường, kể cả trong các Space <br> 3. Hệ thống hiển thị thông báo "Đã chuyển vào Trash" kèm nút "Hoàn tác" |
| **Alternative Flow** | 3a. Người dùng nhấn "Hoàn tác" → hệ thống set `deletedAt = null`, Object quay lại trạng thái trước |
| **Postcondition** | Object bị ẩn hoàn toàn khỏi giao diện thông thường. Chỉ thấy trong khu vực "Trash". Dữ liệu vẫn trong database (soft delete). |
| **FR liên quan** | FR-TASK-05, FR-NOTE-05, FR-EVENT-04, FR-REF-05 |

---

### UC-12: Khôi phục Object từ Trash

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Object đang ở Trash (`deletedAt != null`), thuộc người dùng |
| **Trigger** | Người dùng vào khu vực Trash và chọn "Khôi phục" |
| **Main Flow** | 1. Hệ thống set `deletedAt = null` cho Object <br> 2. Object quay lại trạng thái active, hiển thị trở lại trong các Space nó đang được đặt vào |
| **Alternative Flow** | — |
| **Postcondition** | Object được khôi phục. Vì SpaceObject không bị xoá khi vào Trash, Object xuất hiện lại đúng vị trí cũ trong các Space. |
| **FR liên quan** | FR-TASK-05 |

---

### UC-13: Xoá vĩnh viễn Object

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Object đang ở Trash (`deletedAt != null`), thuộc người dùng |
| **Trigger** | Người dùng chọn "Xoá vĩnh viễn" trong khu vực Trash |
| **Main Flow** | 1. Hệ thống hiển thị hộp thoại xác nhận: "Hành động này không thể hoàn tác." <br> 2. Người dùng xác nhận <br> 3. Hệ thống xoá cứng Object khỏi database <br> 4. Hệ thống cascade xoá toàn bộ `SpaceObject` và `Relation` liên quan đến Object này |
| **Alternative Flow** | 2a. Người dùng huỷ → không có gì thay đổi |
| **Postcondition** | Object bị xoá hoàn toàn, không thể khôi phục. Các Relation liên quan cũng bị xoá theo. |
| **FR liên quan** | FR-TASK-05 |

---

### UC-14: Đặt Object vào Space

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Object và Space đều tồn tại, thuộc người dùng. Object chưa có trong Space đó. |
| **Trigger** | Người dùng chọn "Thêm vào Space" từ trang chi tiết Object |
| **Main Flow** | 1. Hệ thống hiển thị danh sách Space của người dùng, đánh dấu Space nào Object đang được đặt vào <br> 2. Người dùng chọn Space muốn thêm vào <br> 3. Hệ thống tạo bản ghi `SpaceObject(spaceId, objectId, addedAt)` <br> 4. Hệ thống cập nhật danh sách Space trên trang chi tiết Object |
| **Alternative Flow** | 2a. Object đã có trong Space đó rồi → hệ thống bỏ qua (unique constraint) |
| **Postcondition** | Object xuất hiện trong Space được chọn, đồng thời vẫn ở các Space cũ. Dữ liệu Object không bị nhân bản. |
| **FR liên quan** | FR-PLACE-01, FR-PLACE-02 |

---

### UC-15: Gỡ Object khỏi Space

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Object đang được đặt trong Space. Cả hai thuộc người dùng. |
| **Trigger** | Người dùng chọn "Gỡ khỏi Space này" trên giao diện Space hoặc trang chi tiết Object |
| **Main Flow** | 1. Hệ thống hiển thị xác nhận: "Gỡ Object khỏi Space này? Object vẫn được giữ lại." <br> 2. Người dùng xác nhận <br> 3. Hệ thống xoá bản ghi `SpaceObject` tương ứng <br> 4. Object biến khỏi danh sách của Space đó, nhưng vẫn tồn tại trong hệ thống |
| **Alternative Flow** | 2a. Người dùng huỷ → không có gì thay đổi |
| **Postcondition** | Object không còn trong Space đã gỡ. Nếu Object không còn trong Space nào, nó xuất hiện ở khu vực Unassigned. Dữ liệu Object hoàn toàn nguyên vẹn. |
| **FR liên quan** | FR-PLACE-03 |

---

### UC-16: Tạo liên kết giữa 2 Object

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Cả 2 Object đều tồn tại, thuộc người dùng và đang active |
| **Trigger** | Người dùng chọn "Tạo liên kết" trong trang chi tiết Object |
| **Main Flow** | 1. Hệ thống hiển thị ô tìm kiếm Object và ô nhập nhãn liên kết <br> 2. Người dùng tìm và chọn Object đích <br> 3. Người dùng nhập nhãn mô tả mối quan hệ (ví dụ: "tham khảo", "cần làm trước", "liên quan") <br> 4. Hệ thống kiểm tra Object nguồn khác Object đích <br> 5. Hệ thống tạo bản ghi `Relation(sourceId, targetId, label)` <br> 6. Hệ thống hiển thị liên kết vừa tạo trong danh sách Relation của Object |
| **Alternative Flow** | 3a. Nhãn để trống → hiển thị lỗi "Nhãn liên kết không được để trống" <br> 4a. Object đích là chính Object nguồn → hiển thị lỗi "Không thể liên kết Object với chính nó" |
| **Postcondition** | Bản ghi Relation được tạo. Cả 2 Object đều thấy liên kết này trong trang chi tiết của mình (hiển thị cả chiều đi ra và đi vào). |
| **FR liên quan** | FR-REL-01 |

---

### UC-17: Xem Calendar View

| | |
|---|---|
| **Actor** | Người dùng đã đăng nhập |
| **Precondition** | Người dùng đang ở trong một Space |
| **Trigger** | Người dùng chọn tab "Calendar" |
| **Main Flow** | 1. Hệ thống lấy toàn bộ Task có `dueDate` và Event có `startAt` trong Space này <br> 2. Hệ thống hiển thị theo dạng lịch tháng (mặc định là tháng hiện tại) <br> 3. Mỗi ngày hiển thị các Task/Event có deadline/startAt rơi vào ngày đó <br> 4. Người dùng nhấn vào ngày để xem danh sách chi tiết <br> 5. Người dùng có thể chuyển sang tháng trước/sau |
| **Alternative Flow** | 1a. Không có Task hay Event nào có thời gian trong Space → hiển thị lịch trống |
| **Postcondition** | — (View chỉ đọc, không thay đổi dữ liệu) |
| **FR liên quan** | FR-VIEW-01 |

---

### UC-18: Hệ thống tạo thông báo tự động

| | |
|---|---|
| **Actor** | Hệ thống (background job) |
| **Precondition** | Có Task với `dueDate` hoặc Event với `startAt` sắp đến trong khoảng thời gian nhắc nhở |
| **Trigger** | Background job chạy định kỳ |
| **Main Flow** | 1. Hệ thống quét toàn bộ Task có `dueDate` trong khoảng nhắc nhở và trạng thái chưa Done <br> 2. Hệ thống quét toàn bộ Event có `startAt` trong khoảng nhắc nhở <br> 3. Với mỗi Task/Event đủ điều kiện, hệ thống tạo bản ghi `Notification(userId, objectId, message)` <br> 4. Khi người dùng mở ứng dụng, hệ thống trả về số thông báo chưa đọc |
| **Alternative Flow** | 1a. Task đã ở trạng thái Done → bỏ qua, không tạo thông báo <br> 3a. Thông báo cho Object này đã tồn tại và chưa đọc → không tạo trùng |
| **Postcondition** | Thông báo được lưu trong database. Người dùng thấy indicator thông báo mới khi vào hệ thống. |
| **FR liên quan** | FR-NOTIF-01, FR-NOTIF-02 |

### Các chức năng bổ sung (UC-19 → UC-27)

> Các use case của ba trụ (Kế hoạch, Học tập, Tri thức), tài khoản và quản trị — bổ sung sau khi hoàn thiện lõi.

| UC | Tên | Actor | Luồng chính | Ngoại lệ chính | FR |
|---|---|---|---|---|---|
| UC-19 | Xem gợi ý "Hôm nay làm gì?" | Người dùng | 1. Mở Tổng quan. 2. Hệ thống chấm điểm các Task chưa xong (độ gấp, ưu tiên, đang làm dở, mở khoá việc khác) và hiện tối đa 5 việc kèm lý do. 3. Bấm một việc để mở khung chi tiết. | Việc bị chặn bởi việc khác không được gợi ý mà nằm ở mục "Đang bị chặn"; quá tải 7 ngày tới thì cảnh báo | FR-PLAN-03, 04 |
| UC-20 | Đặt phụ thuộc giữa hai việc | Người dùng | 1. Trong khung chi tiết, thêm liên kết loại "Phụ thuộc vào". 2. Hệ thống kiểm tra cả hai là Task và **không tạo vòng**. 3. Việc bị chặn hiện 🔒 trên Kanban; xong việc tiền đề thì báo "được mở khoá". | Tạo vòng (A→B→C→A) → 400; một việc đã có việc cha → 400 | FR-PLAN-01, 02, 07 |
| UC-21 | Tạo thẻ ôn tập từ ghi chú | Người dùng | 1. Viết các dòng `Câu hỏi :: Trả lời` trong Note. 2. Lưu, bấm "Tạo thẻ ôn tập". 3. Hệ thống thêm thẻ mới, cập nhật đáp án đã đổi, xoá thẻ không còn trong nội dung (giữ tiến độ thẻ cũ). | Mục không phải Note → 400 | FR-STUDY-01 |
| UC-22 | Ôn tập thẻ | Người dùng | 1. Mở trang Ôn tập. 2. Hệ thống đưa các thẻ đến hạn (thẻ của Note liên quan việc sắp đến hạn lên trước). 3. Hiện câu hỏi → hiện đáp án → chấm Quên/Khó/Nhớ/Dễ. 4. SM-2 tính lần ôn kế tiếp. | Chấm "Quên" → thẻ hiện lại sau 10 phút | FR-STUDY-02, 03 |
| UC-23 | Liên kết nhanh bằng `[[ ]]` | Người dùng | 1. Gõ `[[` trong nội dung, chọn mục từ gợi ý. 2. Lưu. 3. Hệ thống tự tạo liên kết; mục được nhắc thấy backlink. | Bỏ nhắc → liên kết tự xoá (liên kết tạo tay được giữ); tiêu đề không có mục nào → chỉ hiện chip xám | FR-KNOW-01, 02 |
| UC-24 | Xem bản đồ tri thức | Người dùng | 1. Mở "Bản đồ tri thức" (hoặc "Xem trên bản đồ" từ một mục). 2. Lọc theo Không gian/loại; kéo, phóng to, bấm chấm để mở chi tiết. | Chưa có liên kết → hướng dẫn cách tạo | FR-KNOW-03 |
| UC-25 | Đặt lại mật khẩu | Khách | 1. Nhập email ở "Quên mật khẩu". 2. Hệ thống luôn báo như nhau; nếu email có thật thì gửi liên kết hết hạn sau 30 phút. 3. Mở liên kết, nhập mật khẩu mới. | Liên kết hết hạn / đã dùng / sai → 400; yêu cầu mới huỷ liên kết cũ | FR-AUTH-08, 09 |
| UC-26 | Khoá / mở khoá tài khoản | Quản trị viên | 1. Vào Quản trị (Sidebar) → Người dùng. 2. Chọn Khoá, xác nhận. 3. Người đó không đăng nhập được và phiên hiện tại bị chặn ngay. Hành động ghi vào nhật ký. | Không tự khoá mình, không khoá Admin khác | FR-ADMIN-02 |
| UC-27 | Đồng bộ lịch ra Google Calendar | Người dùng | 1. Cài đặt → Kết nối → sao chép địa chỉ `.ics`. 2. Thêm vào Google Calendar bằng "Từ URL". 3. Việc có hạn và sự kiện tự hiện, có nhắc trước. | Địa chỉ bị lộ → "Tạo lại địa chỉ" huỷ địa chỉ cũ | FR-EXT-01 |


### Vòng Tri–Hành, làm nhóm và mở rộng (UC-28 → UC-40)

> Bổ sung sau khi xây vòng Tri–Hành (spec/03), làm nhóm (spec/06 C1), công cụ theo Không gian (spec/10) và QD-30. Cần vẽ thêm sơ đồ use case cho các mục này.

| UC | Tên | Actor | Luồng chính | Ngoại lệ chính | FR |
|---|---|---|---|---|---|
| UC-28 | Đúc kết sau khi xong việc | Người dùng | 1. Đánh dấu xong một Việc. 2. Nếu đáng đúc kết, hệ thống hỏi "Bạn rút ra gì?" kèm lý do. 3. Chọn ghi vào ghi chú gốc, ghi chú khác hoặc ghi chú mới. 4. Bài học được chèn vào mục "Bài học thực hành"; có Hoàn tác 10 phút | Bỏ qua thì ghi nhận là đã bỏ qua; để sau thì vào hàng chờ 30 ngày | FR-LOOP-01 → 06 |
| UC-29 | Tạo việc từ ghi chú | Người dùng | 1. Bôi đen dòng trong ghi chú. 2. Chọn Tạo việc (hoặc tạo hàng loạt từ các dòng `- [ ]`). 3. Việc mới giữ liên kết "tạo từ" và đoạn trích; ghi chú hiện tiến độ áp dụng | Ghi chú không thuộc người dùng thì không tạo được | FR-LOOP-09, 10 |
| UC-30 | Cần học thêm cho một việc | Người dùng | 1. Mở khung chi tiết việc → Cần học thêm. 2. Đặt tên điều cần học, tuỳ chọn "việc này chờ học xong". 3. Học xong → việc được mở khoá, hệ thống hỏi đúc kết | Chỉ chủ của việc đặt được "chờ học xong" | FR-TOOL-03 |
| UC-31 | Quản lý Mốc | Người dùng | 1. Bật công cụ Mốc. 2. Đánh dấu một việc là Mốc. 3. Gắn việc khác vào Mốc ở ô "Thuộc mốc". 4. Xem tiến độ ở trang Mốc | Tắt công cụ thì mục Mốc ẩn, dữ liệu giữ nguyên | FR-TOOL-04 |
| UC-32 | Bật tắt công cụ của Không gian | Chủ Không gian | 1. Vào Chức năng. 2. Bật hoặc tắt từng công cụ. 3. Menu đổi ngay | Người không phải chủ chỉ xem | FR-TOOL-01, 02 |
| UC-33 | Mời thành viên | Chủ Không gian | 1. ⋯ → Chia sẻ & thành viên. 2. Nhập email, chọn vai trò. 3. Hệ thống gửi email kèm liên kết, lời mời hiện ở Hôm nay của người được mời | Email đã là thành viên → báo trùng; mời lại thì thay lời mời cũ | FR-COLLAB-01, 02 |
| UC-34 | Giao việc và bình luận | Thành viên | 1. Trong mục của Không gian chung, chọn người được giao hoặc viết bình luận có `@tên`. 2. Người liên quan nhận thông báo | Người xem không bình luận được ở mục không thuộc Không gian chung | FR-COLLAB-04, 05 |
| UC-35 | Rời nhóm, mời ra | Thành viên, chủ | 1. Thành viên bấm Rời nhóm, hoặc chủ bấm Mời ra. 2. Người đó mất quyền ngay; việc được giao cho họ được bỏ giao | Chủ không rời được Không gian của mình | FR-COLLAB-07 |
| UC-36 | Chia sẻ chỉ xem bằng liên kết | Chủ Không gian | 1. Tạo liên kết công khai. 2. Ai có liên kết xem được các mục (không có bài học riêng tư). 3. Thu hồi khi cần | Không gian đã lưu trữ hoặc chủ bị khoá → liên kết báo không tồn tại | FR-COLLAB-08 |
| UC-37 | Đính kèm tệp | Người dùng | 1. Kéo tệp vào khung chi tiết. 2. Hệ thống kiểm loại và dung lượng rồi lưu | Quá 10 MB, quá 20 tệp mỗi mục, hết 200 MB → báo lỗi | FR-ASSIST-01 |
| UC-38 | Nhập ghi chú từ Markdown | Người dùng | 1. Cài đặt → Dữ liệu → chọn các tệp `.md` hoặc một `.zip`. 2. Hệ thống tạo ghi chú, tự nối `[[ ]]` và tạo thẻ ôn | File nén quá 5 MB hoặc bung quá 20 MB → từ chối | FR-ASSIST-03 |
| UC-39 | Dùng trợ lý AI | Người dùng | 1. Bấm nút AI (nháp bài học, tạo thẻ, tóm tắt tuần). 2. Xem kết quả. 3. Sửa rồi lưu, hoặc bỏ | Chưa cấu hình AI → nút ẩn; hết lượt trong ngày → báo; AI quá 20 giây → báo lỗi | FR-ASSIST-04 |
| UC-40 | Xuất toàn bộ dữ liệu | Người dùng | 1. Cài đặt → Dữ liệu → Tải dữ liệu. 2. Hệ thống trả tệp JSON (không có mật khẩu, token) | Quá 5 lần mỗi phút → báo thử lại | FR-EXT-04 |

---

## 4. Activity Diagram (Sơ đồ Hoạt động)

> Sơ đồ hoạt động biểu diễn luồng thực thi chi tiết của các chức năng và luồng nghiệp vụ phức tạp trong hệ thống.

### 4.1. Đăng ký tài khoản (Register)
> Biểu diễn quy trình đăng ký tài khoản mới, kiểm tra hợp lệ dữ liệu (trùng email, độ dài mật khẩu), băm mật khẩu (hashing) trước khi lưu trữ trong cơ sở dữ liệu.

![Activity 01 - Đăng ký tài khoản](../diagrams/exports/03_Activity_01_Register.png)

### 4.2. Đăng nhập hệ thống (Login)
> Biểu diễn quy trình xác thực người dùng, bảo mật thông tin đăng nhập sai, cấp phát JWT token và điều hướng vào trang Dashboard.

![Activity 02 - Đăng nhập](../diagrams/exports/03_Activity_02_Login.png)

### 4.3. Vòng đời dữ liệu (Object Lifecycle)
> Biểu diễn vòng đời 3 trạng thái của Object (`Active` <-> `Archived` -> `Trash` -> `Permanent Delete`), cơ chế khôi phục (Restore) và dọn dẹp liên kết khi xóa vĩnh viễn.

![Activity 03 - Vòng đời Object](../diagrams/exports/03_Activity_03_Object_Lifecycle.png)

### 4.4. Tạo Task và Tự động đặt vào Space (Create Task & Placement)
> Biểu diễn tương tác đa làn (Swimlane) giữa Người dùng và Hệ thống: Xác thực dữ liệu đầu vào (tiêu đề, hạn chót) và tự động tạo bản ghi vị trí `SpaceObject` nếu thao tác trong một Space cụ thể.

![Activity 04 - Tạo Task](../diagrams/exports/03_Activity_04_Create_Task.png)

### 4.5. Phân biệt Gỡ khỏi Space vs Xóa Object (Remove from Space vs Delete)
> Biểu diễn điểm khác biệt cốt lõi của Kiến trúc Lần 3: Thao tác "Gỡ khỏi Space" chỉ xóa liên kết vị trí `SpaceObject` (dữ liệu gốc vẫn tồn tại an toàn), còn "Chuyển vào Trash" đánh dấu xóa mềm trên Object (`deletedAt = now()`).

![Activity 05 - Gỡ khỏi Space vs Xóa](../diagrams/exports/03_Activity_05_Remove_Delete.png)

### 4.6. Hệ thống tạo thông báo tự động (Automatic Notification)
> Biểu diễn cơ chế quét định kỳ nền (Background Job) tìm các Task/Event sắp tới hạn, cơ chế chống tạo thông báo trùng lặp, lưu trữ vào DB và đồng bộ trạng thái đã đọc với Người dùng.

![Activity 06 - Hệ thống thông báo](../diagrams/exports/03_Activity_06_Notification.png)

### 4.7. Áp dụng: tạo việc từ ghi chú (UC-29)
> Hai làn Người dùng và Hệ thống theo spec/03 L2: lấy tên việc từ dòng được chọn, kiểm tra nguồn và Không gian, tạo Việc cùng liên kết `SPAWNED_FROM` trong một transaction.

![Activity 07 - Áp dụng](../diagrams/exports/03_Activity_07_Ap_Dung.png)

### 4.8. Đúc kết sau khi xong việc (UC-28)
> Theo spec/03 L1: luật «đáng đúc kết», ba lựa chọn Ghi bài học / Bỏ qua / Để sau, kiểm tra rồi chèn bài học vào ghi chú cùng liên kết `LEARNED_FROM`, sinh thẻ ôn, cho hoàn tác 10 phút.

![Activity 08 - Đúc kết](../diagrams/exports/03_Activity_08_Duc_Ket.png)

---

## 5. Feature Matrix (Ma trận Chức năng)

> Bảng chéo kiểm tra: Module nào có chức năng gì — đảm bảo không bỏ sót khi code.

| Chức năng                  | Auth | Space | Task | Note | Event | Reference | Placement | Relation | View | Dashboard | Notification |
| -------------------------- |:----:|:-----:|:----:|:----:|:-----:|:---------:|:---------:|:--------:|:----:|:---------:|:------------:|
| Tạo mới                    | x    | x     | x    | x    | x     | x         | x          | x        |      |           |              |
| Xem danh sách              |      | x     | x    | x    | x     | x         | x          | x        | x    | x         | x            |
| Xem chi tiết               |      | x     | x    | x    | x     | x         |            |          |      |           |              |
| Cập nhật                   | x    | x     | x    | x    | x     | x         |            |          |      |           |              |
| Xóa / Permanent Delete     |      | x     | x    | x    | x     | x         |            | x        |      |           | x            |
| Gắn vào nhiều Space       |      |       | x    | x    | x     | x         | x          |          |      |           |              |
| Gỡ khỏi Space (không xóa) |      |       | x    | x    | x     | x         | x          |          |      |           |              |
| Archive / Restore          |      |       | x    | x    | x     | x         |            |          |      |           |              |
| Trash / Restore            |      |       | x    | x    | x     | x         |            |          |      |           |              |
| Liên kết với nội dung khác |      |       | x    | x    | x     | x         |            | x        |      |           |              |
| Nhắc nhở deadline          |      |       | x    |      | x     |           |            |          |      | x         | x            |
| Hiển thị theo thời gian    |      |       | x    |      | x     |           |            |          | x    |           |              |

---

*Tiếp theo: [04_System_Architecture.md](04_System_Architecture.md) (song song với [05_Domain_Model.md](05_Domain_Model.md))*
*Quay lại mục lục: [docs/README.md](README.md)*
