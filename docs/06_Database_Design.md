# 06_Database_Design.md — Thiết kế cơ sở dữ liệu

> Tài liệu trước: [04_System_Architecture.md](04_System_Architecture.md) và [05_Domain_Model.md](05_Domain_Model.md)
> Tài liệu sau: [07_API_Design.md](07_API_Design.md)
>
> **Tài liệu này được SINH TỰ ĐỘNG từ `backend/prisma/schema.prisma` và `backend/prisma/migrations/`** (không sửa tay; chạy lại bộ sinh khi schema đổi) nên luôn khớp với mã nguồn.

---

## 1. Tổng quan

- Hệ quản trị: **PostgreSQL 16**, truy cập qua **Prisma ORM 5**; lược đồ thay đổi bằng **migration** có đánh số (`prisma/migrations/`), không dùng `db push`.
- **21 bảng**, **12 kiểu liệt kê (enum)**. Quy ước: tên bảng/cột `snake_case`, khoá chính UUID, thời gian `TIMESTAMPTZ`.
- Nguyên tắc cốt lõi: **Object** là bảng dùng chung cho 4 loại nội dung (Task, Note, Event, Reference) — xem Decision Log trong doc 04. **Space** không sở hữu Object; quan hệ nhiều–nhiều qua `space_objects`.
- Dữ liệu của mỗi người dùng luôn gắn với `user_id`; mọi truy vấn ở backend đều lọc theo người dùng hiện tại (kiểm thử bằng test cách ly dữ liệu, xem doc 10).

## 2. Sơ đồ ERD

```mermaid
erDiagram

    users ||--o{ spaces : "user"
    users ||--o{ objects : "user"
    users |o--o{ objects : "assignee"
    spaces ||--o{ space_objects : "space"
    objects ||--o{ space_objects : "object"
    objects ||--o{ object_relations : "fromObject"
    objects ||--o{ object_relations : "toObject"
    users ||--o{ notifications : "user"
    objects |o--o{ notifications : "object"
    users ||--o{ flashcards : "user"
    objects ||--o{ flashcards : "object"
    flashcards ||--o{ flashcard_reviews : "card"
    users ||--o{ flashcard_reviews : "user"
    users ||--o{ study_sessions : "user"
    objects |o--o{ study_sessions : "object"
    users ||--o| notification_settings : "user"
    users ||--o{ admin_audit_logs : "admin"
    users |o--o{ admin_audit_logs : "target"
    users ||--o{ password_resets : "user"
    users ||--o{ reflections : "user"
    objects ||--o{ reflections : "object"
    objects |o--o{ reflections : "note"
    users ||--o{ attachments : "user"
    objects ||--o{ attachments : "object"
    users ||--o{ push_subscriptions : "user"
    users ||--o{ ai_usage : "user"
    spaces ||--o{ space_share_links : "space"
    spaces ||--o{ space_members : "space"
    users ||--o{ space_members : "user"
    spaces ||--o{ space_invites : "space"
    users ||--o{ space_invites : "inviter"
    objects ||--o{ comments : "object"
    users ||--o{ comments : "user"
    spaces ||--o{ activities : "space"
    users ||--o{ activities : "actor"
    objects |o--o{ activities : "object"
```

> Hình ERD cho báo cáo sinh tự động từ `schema.prisma` bằng `python tools/gen_diagrams.py` (cần Graphviz): [tổng quan](../diagrams/exports/06_ERD_Tong_Quan.svg) và bốn hình chi tiết theo nhóm (`diagrams/exports/06_ERD_1_Tai_Khoan` … `06_ERD_4_Vong_Tri_Hanh`, mỗi hình có `.svg` và `.png`). Bản vẽ tay `diagrams/06_ERD (1).drawio` là bản cũ (8 bảng, còn Tag), chỉ giữ làm lịch sử.

---

## 3. Từ điển dữ liệu

### 3.1. Bảng `users`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `email` | VARCHAR(255) |  | — | Duy nhất |
| `password_hash` | VARCHAR(255) |  | — |  |
| `full_name` | VARCHAR(100) |  | — |  |
| `avatar_url` | TEXT | ✓ | — |  |
| `role` | ENUM `Role` |  | `USER` |  |
| `locked_at` | TIMESTAMPTZ | ✓ | — |  |
| `failed_login_count` | INTEGER |  | `0` |  |
| `lockout_until` | TIMESTAMPTZ | ✓ | — |  |
| `last_login_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |
| `updated_at` | TIMESTAMPTZ |  | — |  |
| `calendar_token` | VARCHAR(64) | ✓ | — | Duy nhất |

### 3.2. Bảng `spaces`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `name` | VARCHAR(100) |  | — |  |
| `description` | TEXT | ✓ | — |  |
| `icon` | VARCHAR(50) |  | `📁` |  |
| `color` | VARCHAR(20) |  | `#6366f1` |  |
| `settings` | JSONB |  | `{}` |  |
| `goal` | TEXT | ✓ | — |  |
| `due_date` | TIMESTAMPTZ | ✓ | — |  |
| `archived_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |
| `updated_at` | TIMESTAMPTZ |  | — |  |
| `is_shared` | BOOLEAN |  | `false` |  |

- Chỉ mục: (user_id, archived_at)

### 3.3. Bảng `objects`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `type` | ENUM `ObjectType` |  | — |  |
| `title` | VARCHAR(255) |  | — |  |
| `description` | TEXT | ✓ | — |  |
| `status` | ENUM `TaskStatus` | ✓ | — |  |
| `priority` | ENUM `Priority` | ✓ | — |  |
| `lifecycle` | ENUM `ObjectLifecycle` |  | `ACTIVE` |  |
| `due_date` | TIMESTAMPTZ | ✓ | — |  |
| `start_at` | TIMESTAMPTZ | ✓ | — |  |
| `end_at` | TIMESTAMPTZ | ✓ | — |  |
| `url` | TEXT | ✓ | — |  |
| `recurrence` | JSONB | ✓ | — |  |
| `recurrence_spawned` | BOOLEAN |  | `false` |  |
| `completed_at` | TIMESTAMPTZ | ✓ | — |  |
| `estimated_minutes` | INTEGER | ✓ | — |  |
| `reflect_pref` | ENUM `ReflectPref` |  | `AUTO` |  |
| `board_rank` | DOUBLE PRECISION | ✓ | — |  |
| `assignee_id` | UUID | ✓ | — | FK → `users.id` (đặt NULL) |
| `kind` | ENUM `ObjectKind` | ✓ | — |  |
| `metadata` | JSONB |  | `{}` |  |
| `archived_at` | TIMESTAMPTZ | ✓ | — |  |
| `deleted_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |
| `updated_at` | TIMESTAMPTZ |  | — |  |

- Chỉ mục: (user_id, lifecycle)
- Chỉ mục: (user_id, type)
- Chỉ mục: (user_id, due_date)
- Chỉ mục: (user_id, start_at)
- Chỉ mục: (user_id, status, board_rank)
- Chỉ mục: (assignee_id)
- Chỉ mục: (user_id, kind)

### 3.4. Bảng `space_objects`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `space_id` | UUID |  | — | FK → `spaces.id` (xoá theo) |
| `object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `position` | INTEGER |  | `0` |  |
| `is_pinned` | BOOLEAN |  | `false` |  |
| `added_at` | TIMESTAMPTZ |  | NOW() |  |

- Duy nhất: (space_id, object_id)
- Chỉ mục: (space_id, position)

### 3.5. Bảng `object_relations`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `from_object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `to_object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `relation_type` | ENUM `RelationType` |  | `RELATES_TO` |  |
| `auto` | BOOLEAN |  | `false` |  |
| `label` | VARCHAR(300) | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Duy nhất: (from_object_id, to_object_id, relation_type)
- Chỉ mục: (to_object_id)

### 3.6. Bảng `notifications`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `object_id` | UUID | ✓ | — | FK → `objects.id` (xoá theo) |
| `type` | VARCHAR(50) |  | `GENERAL` |  |
| `title` | VARCHAR(255) |  | — |  |
| `message` | TEXT |  | — |  |
| `data` | JSONB |  | `{}` |  |
| `dedupe_key` | VARCHAR(100) | ✓ | — |  |
| `is_read` | BOOLEAN |  | `false` |  |
| `read_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Duy nhất: (user_id, dedupe_key)
- Chỉ mục: (user_id, is_read)

### 3.7. Bảng `flashcards`

Thẻ hỏi–đáp sinh từ Note (dòng "Câu hỏi :: Trả lời"), ôn theo SM-2.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `front` | VARCHAR(500) |  | — |  |
| `back` | VARCHAR(2000) |  | — |  |
| `ease_factor` | DOUBLE PRECISION |  | `2.5` |  |
| `interval_days` | INTEGER |  | `0` |  |
| `repetitions` | INTEGER |  | `0` |  |
| `due_at` | TIMESTAMPTZ |  | NOW() |  |
| `last_reviewed_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |
| `updated_at` | TIMESTAMPTZ |  | — |  |

- Duy nhất: (object_id, front)
- Chỉ mục: (user_id, due_at)

### 3.8. Bảng `flashcard_reviews`

Lịch sử mỗi lần ôn (phục vụ thống kê và chuỗi ngày học).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `card_id` | UUID |  | — | FK → `flashcards.id` (xoá theo) |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `grade` | ENUM `ReviewGrade` |  | — |  |
| `interval_after` | INTEGER |  | — |  |
| `ease_after` | DOUBLE PRECISION |  | — |  |
| `reviewed_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (user_id, reviewed_at)

### 3.9. Bảng `study_sessions`

Phiên học tập trung (Pomodoro) — thời gian học thật.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `object_id` | UUID | ✓ | — | FK → `objects.id` (đặt NULL) |
| `minutes` | INTEGER |  | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (user_id, created_at)

### 3.10. Bảng `notification_settings`

Cài đặt thông báo của mỗi người dùng (1 dòng / người).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `user_id` | UUID |  | — | Khoá chính; FK → `users.id` (xoá theo) |
| `remind_before_minutes` | INTEGER |  | `1440` |  |
| `quiet_hours_enabled` | BOOLEAN |  | `false` |  |
| `quiet_start_minute` | INTEGER |  | `1380` |  |
| `quiet_end_minute` | INTEGER |  | `420` |  |
| `enable_deadline` | BOOLEAN |  | `true` |  |
| `enable_overdue` | BOOLEAN |  | `true` |  |
| `enable_event` | BOOLEAN |  | `true` |  |
| `enable_digest` | BOOLEAN |  | `true` |  |
| `enable_study` | BOOLEAN |  | `true` |  |
| `enable_unblocked` | BOOLEAN |  | `true` |  |
| `enable_reflect` | BOOLEAN |  | `true` |  |
| `email_digest` | BOOLEAN |  | `false` |  |
| `email_weekly` | BOOLEAN |  | `false` |  |

### 3.11. Bảng `admin_audit_logs`

Nhật ký hành động quản trị (ai khoá/mở khoá ai, phát thông báo...). Không chứa nội dung cá nhân.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `admin_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `action` | VARCHAR(50) |  | — |  |
| `target_user_id` | UUID | ✓ | — | FK → `users.id` (đặt NULL) |
| `detail` | VARCHAR(255) |  | `` |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (created_at)

### 3.12. Bảng `password_resets`

Chỉ lưu BĂM của token (không lưu token gốc) → lộ CSDL cũng không dùng được để đặt lại mật khẩu.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `token_hash` | VARCHAR(64) |  | — | Duy nhất |
| `expires_at` | TIMESTAMPTZ |  | — |  |
| `used_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (user_id)

### 3.13. Bảng `reflections`

/ Nhật ký đúc kết. Một mục có thể được đúc kết nhiều lần (giữa chừng, khi xong, cuối tuần).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `note_id` | UUID | ✓ | — | FK → `objects.id` (đặt NULL) |
| `kind` | ENUM `ReflectionKind` |  | — |  |
| `source` | ENUM `ReflectionSource` |  | `PROMPT` |  |
| `content` | TEXT | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (user_id, created_at)
- Chỉ mục: (object_id)
- Chỉ mục: (note_id)

### 3.14. Bảng `attachments`

/ B3: tệp đính kèm (lưu trên đĩa, đường dẫn là khoá ngẫu nhiên — không dùng tên gốc)

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `file_name` | VARCHAR(255) |  | — |  |
| `mime` | VARCHAR(100) |  | — |  |
| `size_bytes` | INTEGER |  | — |  |
| `storage_key` | VARCHAR(100) |  | — | Duy nhất |
| `sha256` | TEXT |  | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (object_id)
- Chỉ mục: (user_id)

### 3.15. Bảng `push_subscriptions`

/ B2: đăng ký nhận thông báo đẩy (Web Push)

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `endpoint` | TEXT |  | — | Duy nhất |
| `p256dh` | TEXT |  | — |  |
| `auth` | TEXT |  | — |  |
| `user_agent` | VARCHAR(200) | ✓ | — |  |
| `fail_count` | INTEGER |  | `0` |  |
| `last_success_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (user_id)

### 3.16. Bảng `ai_usage`

/ B1: số lượt dùng AI mỗi ngày (giờ VN) của mỗi người

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `day_key` | TEXT |  | — |  |
| `count` | INTEGER |  | `0` |  |

- Khoá chính tổng hợp: (user_id, day_key)

### 3.17. Bảng `space_share_links`

/ C1-lite: liên kết chia sẻ chỉ xem một Không gian (chỉ lưu băm của token)

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `space_id` | UUID |  | — | FK → `spaces.id` (xoá theo) |
| `token_hash` | TEXT |  | — | Duy nhất |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |
| `revoked_at` | TIMESTAMPTZ | ✓ | — |  |

- Chỉ mục: (space_id)

### 3.18. Bảng `space_members`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `space_id` | UUID |  | — | FK → `spaces.id` (xoá theo) |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `role` | ENUM `SpaceRole` |  | `EDITOR` |  |
| `joined_at` | TIMESTAMPTZ |  | NOW() |  |

- Khoá chính tổng hợp: (space_id, user_id)
- Chỉ mục: (user_id)

### 3.19. Bảng `space_invites`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `space_id` | UUID |  | — | FK → `spaces.id` (xoá theo) |
| `email` | VARCHAR(255) |  | — |  |
| `role` | ENUM `SpaceRole` |  | `EDITOR` |  |
| `token_hash` | TEXT |  | — | Duy nhất |
| `invited_by` | UUID |  | — | FK → `users.id` (xoá theo) |
| `expires_at` | TIMESTAMPTZ |  | — |  |
| `accepted_at` | TIMESTAMPTZ | ✓ | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (space_id, email)

### 3.20. Bảng `comments`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `object_id` | UUID |  | — | FK → `objects.id` (xoá theo) |
| `user_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `content` | TEXT |  | — |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |
| `edited_at` | TIMESTAMPTZ | ✓ | — |  |
| `deleted_at` | TIMESTAMPTZ | ✓ | — |  |

- Chỉ mục: (object_id, created_at)

### 3.21. Bảng `activities`

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|:-:|---|---|
| `id` | UUID |  | gen_random_uuid() | Khoá chính |
| `space_id` | UUID |  | — | FK → `spaces.id` (xoá theo) |
| `actor_id` | UUID |  | — | FK → `users.id` (xoá theo) |
| `object_id` | UUID | ✓ | — | FK → `objects.id` (đặt NULL) |
| `action` | VARCHAR(40) |  | — |  |
| `data` | JSONB |  | `{}` |  |
| `created_at` | TIMESTAMPTZ |  | NOW() |  |

- Chỉ mục: (space_id, created_at)

---

## 4. Kiểu liệt kê (enum)

| Enum | Giá trị |
|---|---|
| `Role` | `USER`, `ADMIN` |
| `ObjectType` | `TASK`, `NOTE`, `EVENT`, `REFERENCE` |
| `TaskStatus` | `TODO`, `IN_PROGRESS`, `DONE`, `CANCELLED` |
| `Priority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `ObjectLifecycle` | `ACTIVE`, `ARCHIVED`, `TRASH` |
| `ReviewGrade` | `AGAIN`, `HARD`, `GOOD`, `EASY` |
| `RelationType` | `RELATES_TO`, `DEPENDS_ON`, `REFERENCES`, `PARENT_OF`, `SPAWNED_FROM // from = Việc/Sự kiện mới; to = Ghi chú/Tài liệu nguồn ("được tạo từ")`, `LEARNED_FROM // from = Ghi chú chứa bài học; to = Việc/Sự kiện/Tài liệu ("rút ra từ")`, `LEARN_FOR // from = Việc cần học (kind LEARNING); to = Việc cần nó ("học để làm")` |
| `ObjectKind` | `LEARNING`, `MILESTONE` |
| `ReflectPref` | `AUTO`, `ALWAYS`, `NEVER` |
| `ReflectionKind` | `APPEND_SOURCE`, `APPEND_OTHER`, `NEW_NOTE`, `SKIPPED` |
| `ReflectionSource` | `PROMPT`, `QUEUE`, `MANUAL`, `REMINDER` |
| `SpaceRole` | `OWNER`, `EDITOR`, `VIEWER` |

---

## 5. Ràng buộc toàn vẹn ở mức CSDL (`CHECK`)

Prisma không tự sinh `CHECK`, nên các ràng buộc này được viết tay trong migration. Chúng đảm bảo dữ liệu sai bị CSDL từ chối **kể cả khi đi đường tắt** (SQL trực tiếp) — có test kiểm chứng.

| Bảng | Tên ràng buộc | Điều kiện |
|---|---|---|
| `objects` | `objects_event_has_start` | `type <> 'EVENT' OR start_at IS NOT NULL` |
| `objects` | `objects_reference_has_url` | `type <> 'REFERENCE' OR url IS NOT NULL` |
| `objects` | `objects_time_order` | `start_at IS NULL OR end_at IS NULL OR end_at > start_at` |
| `objects` | `objects_status_only_task` | `type = 'TASK' OR status IS NULL` |
| `objects` | `objects_priority_task_event` | `type IN ('TASK', 'EVENT') OR priority IS NULL` |
| `object_relations` | `object_relations_no_self` | `from_object_id <> to_object_id` |
| `objects` | `objects_estimate_only_task` | `type = 'TASK' OR estimated_minutes IS NULL` |
| `study_sessions` | `study_sessions_minutes_range` | `minutes BETWEEN 1 AND 240` |
| `flashcards` | `flashcards_ease_min` | `ease_factor >= 1.3` |
| `flashcards` | `flashcards_nonneg` | `interval_days >= 0 AND repetitions >= 0` |
| `notification_settings` | `notif_remind_range` | `remind_before_minutes BETWEEN 5 AND 10080` |
| `notification_settings` | `notif_quiet_range` | `quiet_start_minute BETWEEN 0 AND 1439 AND quiet_end_minute BETWEEN 0 AND 1439` |
| `objects` | `objects_recurrence_task_event` | `type IN ('TASK', 'EVENT') OR recurrence IS NULL` |
| `objects` | `objects_reflect_pref_type` | `"reflect_pref" = 'AUTO' OR "type" IN ('TASK', 'EVENT')` |
| `reflections` | `reflections_content_kind` | `("kind" = 'SKIPPED' AND "content" IS NULL) OR ("kind" <> 'SKIPPED' AND "content" IS NOT NULL AND length(btrim("content")) > 0)` |
| `reflections` | `reflections_content_len` | `"content" IS NULL OR length("content") <= 10000` |
| `attachments` | `attachments_size_range` | `"size_bytes" > 0 AND "size_bytes" <= 10485760` |
| `objects` | `objects_assignee_task_only` | `"assignee_id" IS NULL OR "type" = 'TASK'` |
| `comments` | `comments_content_len` | `char_length("content") BETWEEN 1 AND 5000` |
| `space_invites` | `space_invites_role_not_owner` | `"role" <> 'OWNER'` |
| `objects` | `objects_kind_type` | `"kind" IS NULL OR "type" = 'TASK'` |

## 6. Lịch sử migration

| # | Migration |
|--:|---|
| 1 | `20261024000000_init` |
| 2 | `20261024000100_constraints` |
| 3 | `20261024165528_planning_estimated_minutes` |
| 4 | `20261024170421_study_flashcards_sessions` |
| 5 | `20261024171453_relation_auto_mentions` |
| 6 | `20261024172153_notification_settings` |
| 7 | `20261024172815_admin_audit_logs` |
| 8 | `20261025074225_login_lockout` |
| 9 | `20261025074903_recurrence` |
| 10 | `20261025075243_password_resets` |
| 11 | `20261025075701_completed_at` |
| 12 | `20261025080000_calendar_token` |
| 13 | `20261101000000_loop_core` |
| 14 | `20261102000000_kanban_rank` |
| 15 | `20261103000000_email_prefs` |
| 16 | `20261104000000_attachments_ai_push_share` |
| 17 | `20261105000000_collaboration` |
| 18 | `20261106000000_space_modules` |
| 19 | `20261108000000_remove_school_cluster` |

---

*Tiếp theo: [07_API_Design.md](07_API_Design.md)*  
*Quay lại mục lục: [docs/README.md](README.md)*
