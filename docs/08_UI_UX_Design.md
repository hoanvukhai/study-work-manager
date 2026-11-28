# 08_UI_UX_Design.md — Thiết kế giao diện

> Tài liệu trước: [07_API_Design.md](07_API_Design.md)
> Tài liệu sau: [09_Implementation.md](09_Implementation.md)
>
> Cập nhật 12/11/2026 theo giao diện sau **QD-30** (một Sidebar, bỏ cụm trường học). Các bản thiết kế trước nằm ở mục 8 và 9.

---

## 1. Nguyên tắc thiết kế

1. **Một chỗ cho mỗi việc.** Một Sidebar để đi lại, một nút «＋ Thêm» để tạo mọi loại mục, một khung chi tiết dùng cho mọi loại mục.
2. **Chỉ hiện cái người dùng cần.** Công cụ nâng cao (Bảng Kanban, Mốc, Cần học, Ôn tập, nhắc đúc kết) bật theo từng Không gian. Người chỉ quản lý việc chỉ thấy Việc, Lịch, Ghi chú, Đúc kết.
3. **Đổi phạm vi mà không đổi trang.** Chọn một Không gian ở đầu Sidebar thì trang đang xem giữ nguyên, chỉ dữ liệu đổi theo. Phạm vi nằm trên đường dẫn (`?space=`) nên tải lại vẫn giữ; mở ứng dụng mới thì về «Tất cả».
4. **Không bắt bấm Lưu.** Khung chi tiết và trang ghi chú tự lưu; thao tác xoá có hộp xác nhận hoặc nút Hoàn tác.
5. **Tiếng Việt tự nhiên.** Thêm nhanh bằng câu thường ("Nộp chương 2 thứ 6 17h !cao"), ngày giờ dạng dd/mm/yyyy.
6. **Gọn, ít phân tâm.** Màu trung tính kiểu Google, viền mảnh, không đổ bóng nặng; có chế độ tối.

## 2. Sitemap

```
Công khai
├── /login, /register, /forgot-password, /reset-password
├── /invites/[token]                  Nhận lời mời vào Không gian
└── /shared/[token]                   Trang chỉ xem của một Không gian

Sau khi đăng nhập
├── /                                 Hôm nay  (chọn một Không gian: Tổng quan của Không gian đó)
├── /spaces                           Không gian: lưới thẻ, tìm, lọc, ghim
├── /tasks                            Việc: Danh sách · Bảng · Từ việc học
├── /calendar                         Lịch tuần
├── /notes, /notes/[id]               Ghi chú: Thẻ · Bản đồ; trang ghi chú riêng
├── /milestones, /learning, /review   Mốc · Cần học · Ôn tập (hiện khi bật công cụ)
├── /reflect                          Đúc kết: Tuần này · Nhật ký bài học
├── /tools                            Chức năng của Không gian (chủ Không gian)
├── /notifications                    Tất cả thông báo
├── /settings                         Tài khoản · Thông báo · Kết nối · Dữ liệu · Bảo mật
├── /archive, /trash                  Lưu trữ, Thùng rác
└── /admin                            Quản trị (chỉ ADMIN)
```

Đường dẫn cũ (`/kanban`, `/library`, `/graph`, `/reports`, `/study`, `/courses`, `/timetable`, `/grades`...) tự chuyển sang trang mới (`frontend/next.config.js`).

## 3. Bố cục khung

### Máy tính (từ 769 px)

Một Sidebar duy nhất, từ trên xuống:

| Vùng | Nội dung |
|---|---|
| Đầu | Logo «Tri Hành», nút thu gọn |
| Phạm vi | Ô chọn Không gian (mặc định «Tất cả») kèm nút ⋯ của Không gian đang chọn: thành viên, chức năng, mục tiêu, ghim, lưu trữ, xoá |
| Công cụ | Ô **Tìm kiếm** (Ctrl K) và chuông thông báo |
| Tạo | Nút **＋ Thêm** (phím C) |
| Điều hướng | Hôm nay hoặc Tổng quan · Không gian · **Đã ghim** (tối đa 5) · Việc, Lịch, Ghi chú, Mốc, Cần học, Ôn tập (theo công cụ đang bật) · Đúc kết (kèm số mục chờ) · Chức năng (chỉ chủ Không gian) |
| Cuối | Cài đặt · Quản trị (chỉ ADMIN) · tài khoản (tên, email, Đăng xuất) · nút sáng/tối |

Thu gọn thì Sidebar còn 56 px, chỉ hiện biểu tượng kèm chú thích khi rê chuột. Phần đầu (ô chọn, tìm kiếm, chuông) nằm ngoài vùng cuộn để menu thả xuống không bị cắt.

### Điện thoại (đến 768 px)

- **Thanh trên:** nút ☰ mở menu trượt, ô chọn Không gian, tìm kiếm, chuông, sáng/tối, ＋ Thêm, tài khoản.
- **Menu trượt:** cùng danh sách như Sidebar, trừ ô tìm kiếm và chuông (đã có ở thanh trên).
- **Thanh tab dưới:** Hôm nay, Việc, ＋, Ghi chú, và một ô cuối là Học tập (khi bật Cần học hoặc Ôn tập) hoặc Đúc kết.

## 4. Luồng chính

1. **Thêm nhanh:** phím C → chọn Việc, Ghi chú, Sự kiện hoặc Tài liệu → gõ "Gọi khách mai 9h !cao ~30p" → xem trước hạn, ưu tiên, ước lượng → Thêm. Ghi chú mới mở ngay trang riêng.
2. **Ghi chú sinh việc:** trong ghi chú, bôi đen một dòng (ví dụ `- [ ] Bước 1: Tìm hiểu tổng quan`) → Tạo việc. Việc mới mang liên kết "tạo từ ghi chú này"; ghi chú hiện khối Áp dụng 0/1.
3. **Xong việc thì đúc kết:** đánh dấu xong → nếu Không gian bật nhắc đúc kết, hộp «Bạn rút ra gì?» hiện ra → ghi vào ghi chú gốc, ghi chú khác, ghi chú mới, hoặc bỏ qua. Có Hoàn tác.
4. **Ôn tập:** dòng `Câu hỏi :: Trả lời` trong ghi chú thành thẻ ôn → trang Ôn tập → Space hoặc Enter để hiện đáp án → chấm Quên, Khó, Nhớ, Dễ (phím 1–4) → SM-2 tính ngày ôn kế tiếp.
5. **Cần học:** trong khung chi tiết của một việc → Cần học thêm → có thể chọn "việc này chờ học xong" → học xong thì việc được mở khoá, kèm câu hỏi đúc kết.
6. **Làm nhóm:** nút ⋯ → Chia sẻ & thành viên → nhập email, chọn vai trò → người được mời thấy lời mời ở trang Hôm nay → chấp nhận thì Không gian hiện trong ô chọn, có nhãn «Chung».

## 5. Hệ thống thiết kế

### Màu (biến CSS trong `frontend/app/globals.css`)

| Vai trò | Sáng | Tối |
|---|---|---|
| Nền trang | `#f8f9fa` | `#121212` |
| Bề mặt (thẻ, Sidebar) | `#ffffff` | `#202124` |
| Viền | `#dadce0` | `#3c4043` |
| Chữ chính | `#202124` | `#e8eaed` |
| Chữ phụ | `#5f6368` | `#9aa0a6` |
| Màu nhấn | `#0b57d0` | `#8ab4f8` |

Màu trạng thái: nguy hiểm `#d93025`, thành công `#1e8e3e`, cảnh báo `#f29900`. Chế độ tối bật bằng `data-theme="dark"`, lưu lại sau khi tải lại.

### Chữ, kích thước, thành phần

- **Phông:** Noto Sans, tự lưu trữ trong `public/fonts` (có bộ ký tự tiếng Việt), dự phòng Inter và phông hệ thống.
- **Kích thước:** Sidebar 250 px (thu gọn 56 px), bo góc 8 px và 12 px, lưới thẻ 260–320 px mỗi thẻ.
- **14 thành phần dùng chung** (`frontend/components/ui`): Badge, Button, ConfirmDialog, DatePicker, DateTimeInput, Dialog, DropdownMenu, EmptyState, Input, Select, Skeleton, Tabs, Textarea, Toast.
- **Quy ước:** không dùng `alert()`/`confirm()` của trình duyệt; trang trống luôn có một câu hướng dẫn và một nút; mỗi trang có một dòng giải thích ngắn dưới tiêu đề.

## 6. Màn hình chính

| Màn hình | Đường dẫn | Nội dung chính |
|---|---|---|
| Hôm nay | `/` | Lời chào, thẻ Làm quen (người mới), lời mời, việc được giao, gợi ý "Hôm nay làm gì?", lịch hôm nay, chờ đúc kết, Cần học, thẻ đến hạn, ghi chú đang áp dụng |
| Tổng quan Không gian | `/?space=` | Mục tiêu và tiến độ, việc tiếp theo, mốc, lịch sắp tới, ghi chú, thẻ đến hạn (chỉ khối của công cụ đang bật) |
| Không gian | `/spaces` | Lưới thẻ: dải màu, biểu tượng, mục tiêu, các công cụ đang bật, nhãn «Chung», số mục, nút ghim và ⋯ |
| Việc | `/tasks` | Danh sách nhóm theo hạn, Bảng Kanban kéo thả, «Từ việc học»; lọc theo tìm kiếm, được giao cho tôi, chưa xếp |
| Lịch | `/calendar` | Lịch tuần gồm việc có hạn và sự kiện; bấm ngày để thêm |
| Ghi chú | `/notes`, `/notes/[id]` | Kho ghi chú dạng thẻ, bản đồ tri thức; trang ghi chú có Soạn/Xem, tự lưu, cột vòng Tri–Hành, thẻ ôn, tệp đính kèm |
| Mốc, Cần học, Ôn tập | `/milestones`, `/learning`, `/review` | Tiến độ từng mốc; danh sách cần học kèm việc đang chờ; phiên ôn thẻ và đồng hồ Tập trung |
| Đúc kết | `/reflect` | Báo cáo tuần (vòng Tri–Hành, tỉ lệ đúc kết), nhật ký bài học |
| Khung chi tiết | (mở trên mọi trang) | Kế hoạch, Không gian, lặp lại, nội dung, liên kết, Cần học và Mốc, vòng Tri–Hành, tệp, giao việc và bình luận |
| Cài đặt | `/settings` | Hồ sơ, đổi mật khẩu, cài đặt thông báo, lịch `.ics`, thông báo đẩy, xuất và nhập dữ liệu |
| Quản trị | `/admin` | Người dùng (tìm, khoá, mở khoá), thống kê 14 ngày, thông báo hệ thống, nhật ký |

## 7. Khả năng truy cập và phím tắt

- **Phím tắt:** C (thêm mới), Ctrl+K hoặc ⌘K (tìm kiếm), Esc (đóng hộp và menu), Space hoặc Enter rồi 1–4 (ôn thẻ).
- Nút chỉ có biểu tượng đều có `aria-label`; tab, công tắc, hộp thoại dùng đúng `role`.
- Kiểm tra trên 3 cỡ màn hình 390, 768 và 1280 px; kịch bản Playwright kiểm trang không tràn ngang ở 390 px.
- Cần kiểm thêm độ tương phản màu ở cả hai chế độ bằng công cụ (ví dụ Lighthouse) và ghi kết quả vào doc 10.

## 8. Lịch sử thiết kế

| Thời điểm | Thay đổi chính | Tài liệu |
|---|---|---|
| 10/2026 | Wireframe Figma đầu tiên: Dashboard dạng lưới, trang chi tiết Không gian, Kanban riêng, Hộp nhận | Mục 9 |
| 01/11/2026 | Thiết kế lại (hướng B): 5 mục điều hướng, «＋ Thêm» duy nhất, trang có tab, ghi chú thành trang riêng, khung chi tiết tự lưu; sau đó kiểu Google với thanh phải và menu trái gập được | [design/Phan_Tich_UX_Va_Huong_Thiet_Ke_Lai.md](../design/Phan_Tich_UX_Va_Huong_Thiet_Ke_Lai.md), [design/Huong_Thiet_Ke_Giao_Dien_Kieu_Google.md](../design/Huong_Thiet_Ke_Giao_Dien_Kieu_Google.md) |
| 02/11/2026 | Không gian hai nhóm chức năng (Công việc, Học tập), ô chọn Không gian, thanh «Đang xem» | [spec/10](../spec/10_Khong_Gian_Hai_Module.md) |
| 08/11/2026 | QD-30: bỏ cụm trường học; một Sidebar (bỏ thanh phải và thanh «Đang xem»), menu phẳng, Đã ghim, trang Không gian dạng thẻ, chọn công cụ ngay khi tạo Không gian | [plan/10](../plan/10_Ban_Do_Sua_Code.md) |

Ảnh chụp giao diện trước lần thiết kế lại 01/11 nằm ở `design/exports/truoc-thiet-ke-lai/`, dùng được khi viết phần "quá trình thiết kế" trong báo cáo.

## 9. Wireframe ban đầu (tham khảo)

> Bản phác trên Figma: [Figma Design StudyWork](https://www.figma.com/design/tkGn1vGAX1TZdhFxrCbuDa/StudyWork?node-id=0-1&t=9jEdzPWdy33IReqi-1). Đây là thiết kế của giai đoạn đầu, khác giao diện hiện tại ở nhiều chỗ (còn Hộp nhận, Kanban riêng, Không gian lồng thẻ).

| Wireframe | Ảnh |
|---|---|
| Dashboard tổng quan | ![](../design/exports/wireframe-dashboard.png) |
| Chi tiết Không gian | ![](../design/exports/wireframe-space.png) |
| Kanban | ![](../design/exports/wireframe-kanban.png) |
| Lịch tuần | ![](../design/exports/wireframe-calendar.png) |
| Chi tiết mục và liên kết | ![](../design/exports/wireframe-detail-modal.png) |
| Di động | ![](../design/exports/wireframe-mobile.png) |
| Thùng rác | ![](../design/exports/wireframe-trash.png) |
| Đăng nhập | ![](../design/exports/wireframe-login.png) |

Các bản khác trong `design/exports/`: tạo mục, tìm kiếm, mặt phẳng tư duy, chế độ tập trung, Hộp nhận.

## 10. Ảnh cần chụp lại cho báo cáo

Chụp sau khi chốt giao diện, dùng dữ liệu seed, cả nền sáng và nền tối: Hôm nay; Sidebar mở và thu gọn; trang Không gian; Việc (Danh sách và Bảng); khung chi tiết; trang ghi chú khi bôi đen để tạo việc; hộp đúc kết; Ôn tập; bản đồ tri thức; Đúc kết tuần; Chức năng; Quản trị; điện thoại 390 px.

---

*Tài liệu tiếp theo: [09_Implementation.md](09_Implementation.md)*  
*Quay lại mục lục: [docs/README.md](README.md)*
