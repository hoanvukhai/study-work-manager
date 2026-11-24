# 02 — Mô hình dữ liệu

> Mọi thay đổi CSDL cho phần **lõi** nằm trong **một migration** (số 13). Mở rộng A/B/C có migration riêng, ghi ở [06](06_Mo_Rong.md).
> Nguyên tắc P1: **không sửa `CHECK` cũ, không đổi kiểu cột cũ**, chỉ thêm.

---

## 1. Tóm tắt thay đổi (migration 13 — `20261101000000_loop_core`)

| # | Thay đổi | Loại | Lý do |
|---|---|---|---|
| 1 | `RelationType` thêm `SPAWNED_FROM`, `LEARNED_FROM` | Thêm giá trị enum | Hai mũi tên ① ② của vòng lặp phải là liên kết có nghĩa để bản đồ, backlink, ôn theo ngữ cảnh dùng lại được (P3) |
| 2 | `object_relations.label` `VARCHAR(300) NULL` | Thêm cột | Lưu **đoạn trích** khi tạo việc từ ghi chú (không lưu vị trí ký tự vì sẽ lệch khi ghi chú bị sửa). Sau này dùng làm nhãn liên kết tay (A4). |
| 3 | Enum `ReflectPref` + `objects.reflect_pref` (mặc định `AUTO`) + CHECK | Thêm enum, cột | Người dùng chọn "Nhắc đúc kết khi xong: Tự động / Luôn hỏi / Không hỏi" cho Việc/Sự kiện |
| 4 | Enum `ReflectionKind`, `ReflectionSource` + bảng `reflections` + 2 CHECK + 3 index | Thêm bảng | Nhật ký đúc kết: nguồn sự thật cho "đã đúc kết / bỏ qua", cho chỉ số và hoàn tác (QD-20, QD-21) |
| 5 | `notification_settings.enable_reflect` `BOOLEAN DEFAULT true` | Thêm cột | Công tắc tổng của tài khoản (khung hỏi + thông báo nhắc đúc kết) |
| 6 | `spaces.settings` thêm khoá `enableReflect` | Không đổi CSDL (JSON) | Công tắc "Nhắc đúc kết" theo Không gian |

**Số liệu sau migration:** 13 bảng · 10 enum · 13 migration · 16 ràng buộc `CHECK` (13 cũ + 3 mới).

---

## 2. Prisma schema — phần thêm / sửa

```prisma
enum RelationType {
  RELATES_TO
  DEPENDS_ON
  REFERENCES
  PARENT_OF
  SPAWNED_FROM // from = Việc/Sự kiện mới; to = Ghi chú/Tài liệu nguồn ("được tạo từ")
  LEARNED_FROM // from = Ghi chú chứa bài học; to = Việc/Sự kiện/Tài liệu ("rút ra từ")
}

/// Nhắc đúc kết khi xong (chỉ Việc / Sự kiện; loại khác luôn AUTO)
enum ReflectPref {
  AUTO   // theo luật tự động (03 L1.2)
  ALWAYS // luôn hỏi
  NEVER  // không bao giờ hỏi
}

enum ReflectionKind {
  APPEND_SOURCE // ghi vào ghi chú gốc của mục
  APPEND_OTHER  // ghi vào một ghi chú có sẵn khác
  NEW_NOTE      // tạo ghi chú mới để ghi
  SKIPPED       // người dùng chọn "Bỏ qua"
}

enum ReflectionSource {
  PROMPT   // khung hỏi ngay khi vừa xong việc
  QUEUE    // từ hàng chờ (Tổng quan / Báo cáo tuần)
  MANUAL   // bấm "Đúc kết" trong khung chi tiết
  REMINDER // từ thông báo (sự kiện vừa kết thúc / nhắc cuối tuần)
}

model Object {
  // ... giữ nguyên các trường cũ ...
  reflectPref   ReflectPref  @default(AUTO) @map("reflect_pref")

  reflections   Reflection[] @relation("ReflectionOfObject") // các lần đúc kết TỪ mục này
  lessonEntries Reflection[] @relation("ReflectionIntoNote") // các bài học ĐƯỢC GHI VÀO ghi chú này
}

model ObjectRelation {
  // ... giữ nguyên ...
  /// Đoạn trích nguồn (SPAWNED_FROM) hoặc nhãn tay (mở rộng A4). Tối đa 300 ký tự, đã trim; rỗng → null.
  label String? @db.VarChar(300)
}

/// Nhật ký đúc kết. Một mục có thể được đúc kết nhiều lần (giữa chừng, khi xong, cuối tuần).
model Reflection {
  id        String           @id @default(uuid()) @db.Uuid
  userId    String           @map("user_id") @db.Uuid
  objectId  String           @map("object_id") @db.Uuid // mục trải nghiệm: TASK / EVENT / REFERENCE
  noteId    String?          @map("note_id") @db.Uuid   // ghi chú nhận bài học; null nếu SKIPPED hoặc ghi chú đã bị xoá
  kind      ReflectionKind
  source    ReflectionSource @default(PROMPT)
  content   String?          // nội dung đã chèn (bài học + ghi chép kèm theo nếu có); null khi SKIPPED
  createdAt DateTime         @default(now()) @map("created_at") @db.Timestamptz

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  object Object  @relation("ReflectionOfObject", fields: [objectId], references: [id], onDelete: Cascade)
  note   Object? @relation("ReflectionIntoNote", fields: [noteId], references: [id], onDelete: SetNull)

  @@index([userId, createdAt])
  @@index([objectId])
  @@index([noteId])
  @@map("reflections")
}

model NotificationSettings {
  // ... giữ nguyên ...
  enableReflect Boolean @default(true) @map("enable_reflect")
}

model User {
  // ... giữ nguyên ...
  reflections Reflection[]
}
```

---

## 3. SQL viết tay thêm vào `migration.sql`

```sql
-- Chỉ Việc / Sự kiện được đặt tuỳ chọn nhắc khác AUTO
ALTER TABLE "objects" ADD CONSTRAINT "objects_reflect_pref_type"
  CHECK ("reflect_pref" = 'AUTO' OR "type" IN ('TASK', 'EVENT'));

-- Bỏ qua thì không có nội dung; có ghi thì nội dung không rỗng
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_content_kind"
  CHECK (("kind" = 'SKIPPED' AND "content" IS NULL)
      OR ("kind" <> 'SKIPPED' AND "content" IS NOT NULL AND length(btrim("content")) > 0));

-- Nội dung tối đa 10.000 ký tự (bài học ≤ 5.000 + ghi chép kèm theo)
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_content_len"
  CHECK ("content" IS NULL OR length("content") <= 10000);
```

**Cách tạo migration** (lặp lại cách đã làm, vì `migrate dev` không chạy được ở chế độ không tương tác):

```bash
cd backend
npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script > /tmp/loop.sql
# tạo thư mục prisma/migrations/20261101000000_loop_core/, chép /tmp/loop.sql vào migration.sql, nối thêm 3 CHECK ở trên
npx prisma migrate deploy && npx prisma generate
```

**Lưu ý về enum:** PostgreSQL 16 cho phép `ALTER TYPE … ADD VALUE` trong transaction, nhưng **giá trị mới chưa dùng được trong cùng transaction đó**. Không viết câu SQL nào dùng `'SPAWNED_FROM'` hay `'LEARNED_FROM'` trong migration 13. Seed chạy sau nên không bị ảnh hưởng.

---

## 4. Ma trận liên kết (BR-LOOP-14)

| Loại | Từ (`from`) | Tới (`to`) | Ý nghĩa | Luật thêm |
|---|---|---|---|---|
| `RELATES_TO` | mọi loại | mọi loại | Liên quan | Như cũ; `[[ ]]` sinh liên kết `auto` |
| `REFERENCES` | mọi loại | mọi loại | Tham khảo | Như cũ |
| `DEPENDS_ON` | `TASK` | `TASK` | `from` phải chờ `to` xong | Như cũ: cấm vòng |
| `PARENT_OF` | `TASK` | `TASK` | `from` là việc cha của `to` | Như cũ: cấm vòng, một cha |
| **`SPAWNED_FROM`** | `TASK`, `EVENT` | `NOTE`, `REFERENCE` | `from` được tạo từ `to` | `label` = đoạn trích (≤ 300) |
| **`LEARNED_FROM`** | `NOTE` | `TASK`, `EVENT`, `REFERENCE` | `from` chứa bài học rút ra từ `to` | Thường do hệ thống tạo khi đúc kết; tạo tay vẫn được |

**Luật chung (giữ như cũ):** không tự nối (`object_relations_no_self`); không nối mục đang ở Thùng rác; hai mục phải cùng chủ (khác chủ → 404); trùng `(from, to, type)` → 409 như hiện tại.

**Thông báo lỗi khi sai ma trận** (400, đúng nguyên văn):
- `SPAWNED_FROM`: `Liên kết «Sinh từ» chỉ nối từ Việc/Sự kiện tới Ghi chú/Tài liệu`
- `LEARNED_FROM`: `Liên kết «Rút ra từ» chỉ nối từ Ghi chú tới Việc/Sự kiện/Tài liệu`

**Chiều vẽ trên bản đồ:** cả hai loại mới vẽ mũi tên **từ `to` sang `from`** (nguồn → kết quả), để thấy dòng chảy Ghi chú → Việc (áp dụng) và Việc → Ghi chú (đúc kết). Xem [05 §8](05_Giao_Dien.md).

---

## 5. Dữ liệu suy ra (không lưu)

| Khái niệm | Cách tính |
|---|---|
| **Trạng thái đúc kết** của một mục trải nghiệm | Xem [03 L1.3](03_Vong_Lap_Loi.md#l13-trạng-thái-đúc-kết-của-một-mục): `REFLECTED` / `SKIPPED` / `NOT_YET` / `PENDING` / `NOT_NEEDED` |
| **Thời điểm xong** (`doneAt`) | `TASK`: `completedAt`. `EVENT`: `endAt`, hoặc `startAt + 60 phút` nếu không có `endAt`. `REFERENCE`: không có. |
| **Ghi chú gốc** của mục X | Các `NOTE` (và `REFERENCE`) mà X có liên kết `SPAWNED_FROM` tới, mục đích không ở Thùng rác; ưu tiên liên kết tạo gần nhất |
| **Ghi chú liên kết** của mục X | Các `NOTE` nối với X bằng `RELATES_TO` / `REFERENCES` (cả hai chiều, kể cả `auto`) |
| **Tiến độ áp dụng** của ghi chú N | Xét các mục có `SPAWNED_FROM → N`, bỏ mục ở Thùng rác và Việc `CANCELLED`. `done` = số Việc `DONE` + số Sự kiện đã kết thúc; `total` = số còn lại. |
| **Số bài học** của ghi chú N | Số dòng `reflections` có `note_id = N` và `kind ≠ SKIPPED` |
| **Không gian bật nhắc** | `spaces.settings.enableReflect === true`. **Thiếu khoá thì coi là tắt**, khác các khoá công cụ cũ (thiếu thì coi là bật). |

---

## 6. Khoá `settings` của Không gian

```ts
// backend/src/space/spaces.service.ts
export const SPACE_TOOL_KEYS = ['enableKanban', 'enableCalendar', 'enableProgress', 'enableReflect'] as const;
```

| Khoá | Thiếu khoá thì | Ai đặt `true` sẵn |
|---|---|---|
| `enableKanban`, `enableCalendar`, `enableProgress` | bật (như cũ, hàm `toolEnabled`) | — |
| `enableReflect` | **tắt** (hàm mới `reflectEnabled(settings) = settings?.enableReflect === true`) | Mẫu `course`, `project`, `freelance`, `skill` |

Mẫu Không gian thêm trường `settings` (xem [03 L8.3](03_Vong_Lap_Loi.md#l83-mẫu-không-gian)).

---

## 7. Loại thông báo mới

Cột `notifications.type` là chuỗi, nên **không cần migration**.

| `type` | Khi nào | `dedupeKey` | `data` | Công tắc |
|---|---|---|---|---|
| `REFLECT_EVENT` | Sự kiện đáng đúc kết kết thúc trong 12 giờ qua, chưa đúc kết | `reflect-event:<objectId>` | `{ "action": "reflect", "objectId": "<id>" }` | `enableReflect` |
| `REFLECT_WEEKLY` | Chủ nhật từ 20:00 (giờ VN), hàng chờ ≥ 1 | `reflect-weekly:<YYYY-MM-DD của thứ Hai>` | `{ "action": "open", "href": "/reports#duc-ket" }` | `enableReflect` |

Chi tiết luật ở [03 L6](03_Vong_Lap_Loi.md#l6--nhắc-đúc-kết-bằng-thông-báo).

---

## 8. Ảnh hưởng tới phần đã có

| Phần | Thay đổi |
|---|---|
| **Lặp lại** (`recurrence.service.ts` → `spawnNext`) | Lần kế tiếp **chép `reflectPref`** từ lần trước |
| **Chuyển loại** (`convert-type`) | Đổi sang `NOTE`/`REFERENCE` thì đặt `reflectPref = AUTO` (để không vi phạm CHECK). **Xoá các liên kết `SPAWNED_FROM`/`LEARNED_FROM` không còn hợp lệ** theo ma trận §4 trong cùng transaction; phản hồi thêm `removedLoopLinks: number`. Bảng `reflections` giữ nguyên (lịch sử). |
| **Tạo / sửa mục** | DTO nhận `reflectPref` (chỉ `TASK`/`EVENT`; loại khác gửi khác `AUTO` → 400 `Chỉ Việc và Sự kiện có tuỳ chọn nhắc đúc kết`) |
| **Xoá vĩnh viễn** | `reflections` của mục bị xoá: cascade. Ghi chú bị xoá: `note_id` → null (bài học vẫn tính là đã đúc kết). |
| **Xuất dữ liệu** (`account.service.ts`) | Thêm mảng `reflections` (đủ cột) vào file JSON và `counts.reflections`; `relations` có thêm `label`. Không đổi `EXPORT_FORMAT_VERSION` vì chỉ thêm trường. |
| **Thống kê Admin** | Thêm khối `loop` chỉ gồm **số đếm** (xem [04 §3.9](04_API.md)) |
| **Ôn theo ngữ cảnh** (`study.service.ts` → `getContextNotes`) | Không cần sửa: hàm nhận mọi loại liên kết giữa Ghi chú và Việc sắp hạn |
| **Bản đồ tri thức** (`knowledge.service.ts` → graph) | Không đổi hình dạng API; cạnh mới mang `relationType` mới |
| **`body` của ghi chú** | Chèn bài học có kiểm tra độ dài sau khi chèn ≤ **100.000 ký tự**; `create/update-object.dto.ts` đã có `@MaxLength(100000)` cho `body`. Từ QD-76 cột này (trước là `description`) chỉ dành cho Ghi chú; các bước của việc nằm ở cột `steps` (JSON). |

---

## 9. Dữ liệu mẫu minh hoạ (`prisma/seed.ts`, chạy lại nhiều lần vẫn an toàn)

Thêm vào tài khoản `demo@example.com`, **dùng giờ tương đối so với lúc seed** để luôn có dữ liệu "tuần này".

**Không gian "Học Docker"** (🐳, `settings.enableReflect = true`):

1. Ghi chú **"Docker cơ bản"**:
   ```
   Docker đóng gói ứng dụng cùng môi trường chạy để chạy giống nhau ở mọi máy.

   ## Lộ trình
   - [ ] Cài Docker Desktop
   - [ ] Viết Dockerfile cho backend
   - [ ] Chạy cả hệ thống bằng docker compose

   ## Ghi nhớ
   Image khác container thế nào? :: Image là khuôn chỉ đọc; container là bản đang chạy của image.

   ## Bài học thực hành

   ### <ngày hôm kia> · Từ việc: Cài Docker Desktop
   Trên Windows phải bật WSL 2 trước, nếu không Docker Desktop không khởi động.
   Docker Desktop trên Windows cần bật gì trước? :: WSL 2.
   ```
2. Việc **"Cài Docker Desktop"**: `DONE`, xong hôm kia, `SPAWNED_FROM → Docker cơ bản` (label `Cài Docker Desktop`). Có 1 dòng `reflections` `APPEND_SOURCE` + liên kết `LEARNED_FROM`.
3. Việc **"Viết Dockerfile cho backend"**: `DONE` hôm qua, ước lượng 120 phút, `SPAWNED_FROM` (label tương ứng), **chưa đúc kết**, nên nằm trong hàng chờ.
4. Việc **"Chạy cả hệ thống bằng docker compose"**: `TODO`, hạn sau 2 ngày, `SPAWNED_FROM`, `DEPENDS_ON → Viết Dockerfile…`. Ghi chú gốc vì vậy được ưu tiên ôn (L5).

**Không gian "Đồ án tốt nghiệp"** (đã có trong seed cũ), thêm:

5. Sự kiện **"Họp GVHD"**: hôm qua 14:00–15:00. Có 1 dòng `reflections` `NEW_NOTE` → ghi chú **"Góp ý của thầy (<ngày>)"** (nội dung: 2 góp ý), liên kết `LEARNED_FROM`.
6. Việc **"Vẽ lại ERD"**: `TODO`, `SPAWNED_FROM → Góp ý của thầy…` (label `Vẽ lại ERD cho đúng 13 bảng`).

Sau khi seed, chạy đồng bộ thẻ ôn cho 2 ghi chú trên (dùng lại hàm `parseCards`, giống seed cũ).
