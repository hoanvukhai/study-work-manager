# 09_Implementation.md — Ghi chú triển khai mã nguồn

> Tài liệu trước: [07_API_Design.md](07_API_Design.md) và [08_UI_UX_Design.md](08_UI_UX_Design.md)
> Tài liệu sau: [10_Testing.md](10_Testing.md)

---

## 1. Công nghệ và môi trường

| Thành phần | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | 20 LTS | |
| NestJS | 10 | Backend, kiến trúc module (Controller → Service → Prisma) |
| Prisma ORM | 5 | Truy cập CSDL, **migration** có đánh số |
| PostgreSQL | 16 | |
| Next.js | 14 (App Router) | Giao diện, TypeScript |
| TanStack Query | 5 | Gọi API, lưu tạm và tự làm mới dữ liệu |
| Jest + Supertest | 29 / 6 | Kiểm thử |
| Thư viện nổi bật | `@nestjs/schedule`, `@nestjs/throttler`, `helmet`, `nodemailer`, `react-markdown`, `bcrypt` | |

Thuật toán **tự cài đặt** (không dùng thư viện): phát hiện vòng phụ thuộc, chấm điểm gợi ý "Hôm nay làm gì?", SM-2, tính lần lặp kế tiếp, bố cục đồ thị lực đẩy–kéo (Fruchterman–Reingold), sinh iCalendar, và (vòng Tri–Hành) luật "đáng đúc kết" có lý do, chèn/gỡ bài học trong ghi chú, thứ hạng thẻ Kanban bằng số thực, phân tích câu tiếng Việt cho thêm nhanh, chỉ số vòng lặp.

## 2. Cấu trúc Backend (`backend/src/`)

```
src/
├── main.ts                    # Khởi động: helmet, CORS, ValidationPipe, bộ lọc lỗi, Swagger
├── app.module.ts              # Gắn các module + ThrottlerGuard toàn cục + ScheduleModule
├── common/                    # Dùng chung: bộ lọc lỗi, múi giờ Việt Nam (timezone.ts), lọc theo phân loại (kinds.ts)
├── prisma/                    # PrismaService (global)
├── auth/                      # Đăng ký/đăng nhập, JWT, hồ sơ, đổi/quên/đặt lại mật khẩu, khoá tạm
├── space/                     # Space: CRUD, tiến độ, ghim/sắp xếp, công cụ, mẫu dựng sẵn (templates.ts)
├── object/                    # Object: CRUD, vòng đời, chuyển loại, gán Space, phân trang
├── relation/                  # Liên kết + luật phụ thuộc/việc con (cấm vòng)
├── view/                      # Kanban, Lịch, Dashboard tổng quan
├── planning/                  # graph.ts (cấm vòng), scoring.ts (chấm điểm "Hôm nay làm gì?"), quick-add.ts (tách câu tiếng Việt)
├── study/                     # sm2.ts, cards.ts (thẻ từ dòng Hỏi :: Đáp), phiên tập trung, thống kê
├── knowledge/                 # mentions.ts ([[ ]]), đồng bộ liên kết, đồ thị tri thức
├── recurrence/                # Luật lặp (recurrence.ts) + sinh lần kế tiếp (cron)
├── notifications/             # Bộ máy thông báo: rules.ts, quét định kỳ, bản tin, cài đặt
├── calendar/                  # Xuất .ics (ics.ts) bằng token bí mật
├── reports/                   # Báo cáo tuần
├── account/                   # Xuất dữ liệu cá nhân
├── loop/                      # VÒNG TRI–HÀNH: reflect-rules.ts (luật đáng đúc kết), lesson.ts (chèn/gỡ bài học), spawn-text.ts,
│                              #   loop-metrics.ts, excerpt.ts; reflections / spawn / loop-query service; LoopCoreModule dùng chung
├── collab/                    # Làm nhóm: AccessService (kiểm vai trò), ActivityService (nhật ký), thành viên, lời mời, giao việc, bình luận
├── share/                     # Link chỉ xem công khai cho một Không gian
├── attachments/               # Tệp đính kèm (file-types.ts: giới hạn, tên tệp an toàn)
├── push/                      # Thông báo đẩy Web Push
├── import/                    # Nhập Markdown / .zip (markdown-import.ts)
├── ai/                        # Trợ lý AI tuỳ chọn (ai.provider.ts: Gemini, Anthropic; ai-validate.ts: kiểm kết quả)
├── admin/                     # Quản trị: RolesGuard, người dùng, thống kê, thông báo hệ thống, nhật ký
└── mail/                      # Gửi email (SMTP hoặc ghi log ở chế độ dev)
```

**Nguyên tắc thiết kế mã:**
- **Hàm thuần tách khỏi truy cập CSDL** (`graph.ts`, `scoring.ts`, `sm2.ts`, `recurrence.ts`, `rules.ts`, `ics.ts`...) → test được chính xác bằng unit test, không cần CSDL.
- **Mọi truy vấn dữ liệu người dùng đều lọc theo `userId`** ngay trong Service; mục trong Không gian chung kiểm thêm vai trò qua `AccessService`. Lỗi "không tìm thấy" và "không thuộc về bạn" cùng trả 404.
- **Ràng buộc đặt ở nhiều tầng:** DTO (`class-validator`) → Service (luật nghiệp vụ) → CSDL (`CHECK`, `UNIQUE`, khoá ngoại) — để dữ liệu sai bị chặn dù đi đường nào.
- Thao tác nhiều bước dùng **transaction** (tạo Object + gán Space, sinh lần lặp, tạo Space từ mẫu, đồng bộ liên kết).
- Mọi giá trị thời gian lưu UTC; phép tính theo ngày dùng múi giờ Việt Nam (`common/timezone.ts`).

## 3. Cấu trúc Frontend (`frontend/`)

```
app/
├── login, register, forgot-password, reset-password   # Công khai
├── invites/[token], shared/[token]                    # Nhận lời mời; trang chỉ xem công khai
└── (dashboard)/                                       # Cần đăng nhập; một Sidebar (máy tính), Header + thanh tab dưới (điện thoại)
    ├── page.tsx        # Hôm nay; khi chọn một Không gian thì là Tổng quan của Không gian đó
    ├── spaces          # Danh sách Không gian dạng thẻ (tìm, lọc, ghim)
    ├── tasks           # Việc: Danh sách / Bảng (Kanban) / Từ việc học
    ├── calendar        # Lịch tuần
    ├── notes, notes/[id]   # Ghi chú: Thẻ / Bản đồ; trang ghi chú riêng, tự lưu
    ├── milestones, learning, review   # Mốc, Cần học, Ôn tập (hiện khi Không gian bật công cụ)
    ├── reflect         # Đúc kết: Tuần này / Nhật ký bài học
    ├── tools           # Bật tắt công cụ của Không gian (chủ Không gian)
    ├── notifications, settings, archive, trash, admin
components/
├── ui/            # 14 component dùng chung: Button, Input, Select, Dialog, ConfirmDialog, Toast (có Hoàn tác), Tabs, DropdownMenu, ...
├── layout/        # Sidebar, AccountMenu, SpacePicker, CommandPalette (Ctrl+K), Header và MobileNav (điện thoại), PageHead, ViewTabs
├── capture/       # Hộp «＋ Thêm» (phím C): gõ câu thường, tự tách hạn, ưu tiên, ước lượng
├── objects/       # ObjectDetailDrawer (khung chi tiết duy nhất), StudyFields (Cần học, Mốc), RecurrenceField, AttachmentsSection
├── loop/          # Hộp đúc kết, hàng chờ đúc kết, thẻ Làm quen, trợ lý AI
├── knowledge/, screens/, spaces/, tasks/, today/, settings/, notifications/, planning/, study/, views/
hooks/             # Hook TanStack Query cho từng nhóm API
lib/               # Gọi API; scope-context (phạm vi ?space= trên đường dẫn); tools.ts (công tắc công cụ, menu); pinned-spaces.ts; datetime.ts; graph-layout.ts; brand.ts
```

**Quy ước giao diện:** CSS Modules + biến màu (sáng/tối); không dùng `confirm()`/`alert()` (dùng `ConfirmDialog`/`Toast`); **một khung chi tiết duy nhất** (`ObjectDetailDrawer`) thay cho nhiều hộp thoại sửa rời rạc; dữ liệu server luôn đi qua TanStack Query để các trang không lệch nhau; không dùng `toISOString()` để hiển thị thời gian (xem `lib/datetime.ts`).

Markdown được hiển thị bằng `react-markdown` **không cho HTML thô** (chống XSS) và tự lọc liên kết nguy hiểm.

## 4. Các điểm kỹ thuật đáng chú ý

| Vấn đề | Cách giải quyết |
|---|---|
| Cấm vòng phụ thuộc A→B→C→A | Khi tạo liên kết, duyệt DFS từ đích xem có tới được nguồn không (`planning/graph.ts`) |
| Gợi ý "Hôm nay làm gì?" giải thích được | Điểm = độ gấp theo hạn + ưu tiên + đang làm dở + số việc được mở khoá; mỗi cộng điểm sinh một "lý do" hiển thị cho người dùng |
| Ôn tập đúng lúc sắp quên | SM-2 theo bản gốc (cập nhật hệ số dễ trước, rồi mới tính khoảng cách); Quên → hiện lại sau 10 phút |
| Ôn theo ngữ cảnh | Thẻ của Note có liên kết với việc sắp đến hạn (3 ngày) được xếp trước |
| `[[Tiêu đề]]` tự thành liên kết | Đồng bộ khi lưu; chỉ xoá liên kết `auto`, không đụng liên kết tạo tay; trùng tiêu đề lấy mục mới cập nhật nhất |
| Chống thông báo trùng | Khoá duy nhất `(user_id, dedupe_key)`; đổi hạn chót thì khoá đổi nên báo lại đúng |
| Việc lặp không sinh trùng | Cờ `recurrence_spawned`; chỉ đặt lại khi luật thật sự đổi (lỗi này từng suýt xảy ra, có test hồi quy) |
| Lỗi múi giờ | Hiển thị theo giờ địa phương (`lib/datetime.ts`); tính theo ngày ở máy chủ theo giờ Việt Nam; test ở biên 23:30/00:30 |
| Bản đồ tri thức mượt | Bố cục lực đẩy–kéo tự viết, tính một lần khi dữ liệu đổi, tự căn vừa khung; giới hạn 400 nút |
| Lịch `.ics` an toàn | Token ngẫu nhiên 64 ký tự (tạo lại được), chỉ đưa tiêu đề, tài khoản bị khoá → 404 |
| Đúc kết đúng lúc, không gây phiền | Hàm thuần `evaluateReflection` trả `{eligible, reasons[]}` theo 7 lý do cố định (luôn hỏi, sinh từ ghi chú, nối ghi chú, Không gian bật nhắc, việc lớn, có việc con, tập trung lâu) và 2 luật chặn (lặp hằng ngày, việc con); mục đã có bản ghi đúc kết (kể cả "bỏ qua") không bao giờ bị hỏi tự động nữa |
| Bài học không phá nội dung ghi chú | `appendLesson` chèn vào mục `## Bài học thực hành` (tạo nếu chưa có, chèn trước tiêu đề cấp 1–2 kế tiếp); `removeLessonBlock` gỡ đúng khối theo nội dung, nếu ghi chú đã bị sửa đúng đoạn đó thì từ chối (409) thay vì xoá bừa |
| Hoàn tác an toàn | Trong 10 phút; mọi bước ghi (ghi chú, liên kết, nhật ký) nằm trong một transaction; thẻ ôn và liên kết `[[ ]]` đồng bộ lại sau khi commit |
| Kanban giữ thứ tự | Cột sắp theo `board_rank` (số thực): thả giữa A và B lấy trung bình cộng; hai thứ hạng sát nhau hoặc thẻ chưa có thứ hạng thì đánh số lại cả cột; đường kéo thả đi qua `ObjectsService.update` nên giữ trọn hiệu ứng khi xong việc |
| Phạm vi xem không mất khi tải lại | Không gian đang chọn nằm trên đường dẫn (`?space=`); đổi Không gian thì ở nguyên trang, chỉ dữ liệu đổi (`lib/scope-context.tsx`) |
| Kiểm quyền làm nhóm ở một chỗ | `AccessService.objectAccess` trả quyền xem/sửa của người dùng với một mục; mọi service gọi chung, có 16 ca e2e cách ly |
| Thêm nhanh bằng câu tiếng Việt | `quick-add.ts` tách "mai 9h", "thứ 6 17h", "!cao", "~30p" thành hạn, ưu tiên, ước lượng; có unit test |
| Nhập file nén an toàn | Giới hạn 5 MB nén, 20 MB sau giải nén, 500 ghi chú một lần (chống "zip bomb") |
| Link chia sẻ không lộ bài học | Trang chỉ xem bỏ mục `## Bài học thực hành` khỏi nội dung ghi chú trước khi trả về |
| Đặt lại mật khẩu an toàn | Token ngẫu nhiên, **chỉ lưu băm SHA-256**, hết hạn 30 phút, dùng một lần; phản hồi giống nhau dù email có tồn tại hay không |

---

*Tài liệu tiếp theo: [10_Testing.md](10_Testing.md)*  
*Quay lại mục lục: [docs/README.md](README.md)*
