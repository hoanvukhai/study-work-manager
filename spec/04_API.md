# 04 — API

> Quy ước chung giữ như `docs/07`:
> - Tiền tố `/api/v1`; mọi endpoint dưới đây **cần đăng nhập** (JWT).
> - Mục của người khác trả **404**, giống "không tồn tại".
> - Lỗi có dạng `{ statusCode, message, errors[], timestamp }` (bộ lọc `http-exception.filter.ts`).
> - Thời gian là chuỗi ISO 8601 (UTC). Ngày hiển thị (`dd/MM/yyyy`) tính theo giờ Việt Nam.
> - Mọi DTO dùng `class-validator`, thông báo lỗi tiếng Việt.
> - Swagger tự sinh: thêm `@ApiTags('Vòng Tri–Hành')` cho `LoopController`.

---

## 1. Danh sách

### 1.1 Endpoint mới (module `loop`)

| Phương thức | Đường dẫn | Mục đích | Chức năng |
|---|---|---|---|
| `GET` | `/loop/objects/:id` | Thông tin vòng lặp của một mục (cho khung chi tiết) | L1, L2, L5 |
| `POST` | `/loop/reflections` | Đúc kết (ghi bài học hoặc bỏ qua) | L1 |
| `POST` | `/loop/reflections/:id/undo` | Hoàn tác trong 10 phút | L1.8 |
| `GET` | `/loop/reflections/pending` | Hàng chờ đúc kết | L3 |
| `GET` | `/loop/reflections` | Lịch sử bài học (dùng cho Báo cáo tuần, A3) | L4, A3 |
| `POST` | `/loop/spawn` | Tạo việc/sự kiện từ ghi chú/tài liệu | L2 |
| `GET` | `/loop/badges` | Huy hiệu cho các mục trong một Không gian | L7 |

### 1.2 Endpoint cũ được mở rộng (chỉ **thêm** trường, không đổi hình dạng)

| Endpoint | Thêm |
|---|---|
| `POST /objects`, `PATCH /objects/:id` | Nhận `reflectPref` |
| `PATCH /objects/:id` | Phản hồi có thể có `reflection` (khung hỏi) |
| `PATCH /objects/:id/convert-type` | Phản hồi có `removedLoopLinks` |
| `POST /relations` | Nhận 2 loại mới + `label`; kiểm tra ma trận |
| `GET /relations/object/:objectId` | Mỗi liên kết có `label` |
| `GET /reports/weekly` | Khối `loop` |
| `GET /study/due` | Tham số `noteIds` |
| `GET`/`PATCH /notifications/settings` | Trường `enableReflect` |
| `POST`/`PATCH /spaces` | `settings.enableReflect` |
| `GET /spaces/templates`, `POST /spaces/from-template` | Mẫu `skill`; mẫu tạo được liên kết `SPAWNED_FROM` |
| `GET /account/export` | Mảng `reflections`; `relations[].label` |
| `GET /admin/stats` | Khối `loop` (chỉ số đếm) |

---

## 2. Endpoint mới — chi tiết

### 2.1 `GET /loop/objects/:id`

Khối trả về phụ thuộc loại mục: `experience` có ở `TASK`/`EVENT`/`REFERENCE`; `knowledge` có ở `NOTE`/`REFERENCE`.

**200 — ví dụ cho Việc:**
```json
{
  "objectId": "8a1c…",
  "type": "TASK",
  "experience": {
    "state": "PENDING",
    "reflectPref": "AUTO",
    "eligibility": {
      "eligible": true,
      "reasons": [
        { "code": "SPAWNED", "text": "Sinh ra từ ghi chú «Docker cơ bản»" },
        { "code": "BIG", "text": "Việc lớn (ước lượng 2 giờ)" }
      ],
      "suppressedBy": null
    },
    "suggestion": { "kind": "APPEND_SOURCE", "noteId": "51be…", "noteTitle": "Docker cơ bản" },
    "spawnedFrom": [
      { "relationId": "c0d2…", "object": { "id": "51be…", "type": "NOTE", "title": "Docker cơ bản" }, "label": "Viết Dockerfile cho backend" }
    ],
    "lessons": [
      { "reflectionId": "e9f0…", "kind": "APPEND_SOURCE", "source": "PROMPT", "note": { "id": "51be…", "title": "Docker cơ bản" }, "excerpt": "Base image node:20-alpine nhẹ hơn…", "createdAt": "2026-10-31T09:12:00.000Z" }
    ],
    "skipped": false,
    "undo": { "reflectionId": "e9f0…", "until": "2026-10-31T09:22:00.000Z" },
    "quickReview": { "noteIds": ["51be…"], "dueCards": 3, "firstNoteTitle": "Docker cơ bản" }
  }
}
```
- `lessons`: các dòng `reflections` `kind ≠ SKIPPED` của mục, mới nhất trước. `excerpt` là 160 ký tự đầu của `content`. `note` là `null` nếu ghi chú đã bị xoá.
- `undo`: dòng đúc kết mới nhất còn trong 10 phút (kể cả `SKIPPED`), hoặc `null`.
- `quickReview`: chỉ với `TASK` thoả L5, ngược lại `null`.

**200 — ví dụ cho Ghi chú:**
```json
{
  "objectId": "51be…",
  "type": "NOTE",
  "knowledge": {
    "applied": { "done": 2, "total": 3 },
    "spawned": [
      { "relationId": "c0d2…", "object": { "id": "8a1c…", "type": "TASK", "title": "Viết Dockerfile cho backend", "status": "DONE", "dueDate": null, "startAt": null, "endAt": null }, "label": "Viết Dockerfile cho backend" }
    ],
    "lessonCount": 2,
    "learnedFrom": [
      { "object": { "id": "7d3e…", "type": "TASK", "title": "Cài Docker Desktop" }, "lessons": 1, "lastAt": "2026-10-29T08:00:00.000Z" }
    ]
  }
}
```
- `spawned`: sắp theo hạn/giờ bắt đầu tăng dần (mục không có hạn xếp cuối), bỏ mục ở Thùng rác.
- `learnedFrom`: nhóm theo mục nguồn, `lastAt` giảm dần.

**Lỗi:** 404 `Không tìm thấy mục`.

---

### 2.2 `POST /loop/reflections`

**Request:**
```json
{
  "objectId": "8a1c…",
  "kind": "APPEND_SOURCE",
  "noteId": "51be…",
  "newNoteTitle": null,
  "content": "Base image node:20-alpine nhẹ hơn 5 lần.\nVì sao nên dùng alpine? :: Image nhỏ, build và tải nhanh.",
  "includeObjectNotes": false,
  "source": "PROMPT"
}
```

| Trường | Kiểu | Bắt buộc | Kiểm tra |
|---|---|---|---|
| `objectId` | UUID | Có | `@IsUUID('4')` |
| `kind` | `APPEND_SOURCE \| APPEND_OTHER \| NEW_NOTE \| SKIPPED` | Có | `@IsEnum` — `Cách ghi bài học không hợp lệ` |
| `noteId` | UUID | Khi `APPEND_*` | Luật ở [03 L1.5](03_Vong_Lap_Loi.md#l15-lưu-bài-học--luồng-máy-chủ-reflectionsservicecreate) |
| `newNoteTitle` | string ≤ 255 | Không | Chỉ dùng khi `NEW_NOTE` |
| `content` | string | Khi khác `SKIPPED` | 1–5000 ký tự sau `trim` |
| `includeObjectNotes` | boolean | Không (mặc định `false`) | Chép phần ghi chép của mục vào bài học |
| `source` | `PROMPT \| QUEUE \| MANUAL \| REMINDER` | Không (mặc định `MANUAL`) | `@IsEnum` |

**201:**
```json
{
  "reflection": { "id": "e9f0…", "objectId": "8a1c…", "noteId": "51be…", "kind": "APPEND_SOURCE", "source": "PROMPT", "createdAt": "2026-10-31T09:12:00.000Z", "undoUntil": "2026-10-31T09:22:00.000Z" },
  "note": { "id": "51be…", "title": "Docker cơ bản", "created": false },
  "cards": { "created": 1, "updated": 0, "removed": 0 },
  "links": { "created": 0, "removed": 0 }
}
```
Với `SKIPPED`: `note` = `null`, `cards` = `null`, `links` = `null`.

**Lỗi** (đúng nguyên văn, theo thứ tự kiểm tra ở 03 L1.5):

| Mã | `message` |
|---|---|
| 404 | `Không tìm thấy mục` |
| 400 | `Mục này đang ở Thùng rác` |
| 400 | `Chỉ đúc kết được từ Việc, Sự kiện hoặc Tài liệu` |
| 400 | `Bỏ qua thì không kèm nội dung` |
| 400 | `Hãy viết bài học (1–5.000 ký tự)` |
| 400 | `Cần chọn ghi chú để ghi bài học` |
| 400 | `Chỉ ghi được bài học vào Ghi chú đang hoạt động` |
| 400 | `Ghi chú này không phải ghi chú gốc của mục` |
| 400 | `Bài học kèm ghi chép quá dài (tối đa 10.000 ký tự)` |
| 400 | `Ghi chú quá dài (tối đa 100.000 ký tự) — hãy chọn ghi chú khác hoặc tạo ghi chú mới` |

---

### 2.3 `POST /loop/reflections/:id/undo`

**200:**
```json
{ "undone": true, "kind": "APPEND_SOURCE", "textRemoved": true, "noteTrashed": false, "cards": { "created": 0, "updated": 0, "removed": 1 } }
```

| Mã | `message` |
|---|---|
| 404 | `Không tìm thấy bản đúc kết` |
| 409 | `Đã quá 10 phút, không hoàn tác được` |
| 409 | `Ghi chú đã được sửa sau khi ghi bài học — hãy tự xoá đoạn này trong ghi chú` |
| 409 | `Ghi chú mới đã được sửa — hãy tự chuyển nó vào Thùng rác nếu không cần` |

---

### 2.4 `GET /loop/reflections/pending?limit=20&offset=0`

| Tham số | Kiểu | Mặc định | Giới hạn |
|---|---|---|---|
| `limit` | số nguyên | 20 | 1–100 |
| `offset` | số nguyên | 0 | ≥ 0 |

**200:**
```json
{
  "total": 4,
  "items": [
    {
      "object": { "id": "8a1c…", "type": "TASK", "title": "Viết Dockerfile cho backend", "doneAt": "2026-10-30T10:00:00.000Z",
                  "spaces": [ { "id": "…", "name": "Học Docker", "icon": "🐳" } ] },
      "reasons": [ { "code": "SPAWNED", "text": "Sinh ra từ ghi chú «Docker cơ bản»" } ],
      "suggestion": { "kind": "APPEND_SOURCE", "noteId": "51be…", "noteTitle": "Docker cơ bản" }
    }
  ]
}
```

---

### 2.5 `GET /loop/reflections?from=2026-10-26&to=2026-11-01&limit=50&offset=0&includeSkipped=false`

Lịch sử đúc kết. `from`/`to` là ngày giờ VN dạng `YYYY-MM-DD`, đều **bao gồm** cả hai đầu; không gửi thì lấy 30 ngày gần nhất. `limit` 1–200, mặc định 50.

**200:**
```json
{
  "total": 5,
  "items": [
    { "id": "e9f0…", "kind": "APPEND_SOURCE", "source": "PROMPT", "createdAt": "…",
      "object": { "id": "8a1c…", "type": "TASK", "title": "Viết Dockerfile cho backend" },
      "note": { "id": "51be…", "title": "Docker cơ bản" },
      "content": "Base image node:20-alpine…" }
  ]
}
```
`object` hoặc `note` là `null` nếu mục đã bị xoá vĩnh viễn (`object` không bao giờ null vì cascade; `note` có thể null).

---

### 2.6 `POST /loop/spawn`

**Request:**
```json
{
  "sourceId": "51be…",
  "type": "TASK",
  "title": "Viết Dockerfile cho backend",
  "excerpt": "- [ ] Viết Dockerfile cho backend",
  "dueDate": "2026-11-03T10:00:00.000Z",
  "priority": "MEDIUM",
  "estimatedMinutes": 120,
  "spaceIds": null
}
```

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `sourceId` | UUID | Có | `NOTE`/`REFERENCE` đang hoạt động |
| `type` | `TASK \| EVENT` | Không (mặc định `TASK`) | |
| `title` | string ≤ 255 | Không | Rỗng thì lấy `extractTaskTitle(excerpt)` |
| `excerpt` | string | Không | Lưu vào `label` sau `normalizeExcerpt` (≤ 300) |
| `dueDate` | ISO | Không | Chỉ `TASK` |
| `startAt`, `endAt` | ISO | `startAt` bắt buộc với `EVENT` | Như tạo sự kiện thường |
| `priority` | `LOW \| MEDIUM \| HIGH \| URGENT` | Không | |
| `estimatedMinutes` | 1–10080 | Không | Chỉ `TASK` |
| `reflectPref` | `AUTO \| ALWAYS \| NEVER` | Không | |
| `spaceIds` | UUID[] ≤ 20 | Không | `null`/không gửi = các Không gian của nguồn; `[]` = Hộp nhận |

**201:** đối tượng giống `POST /objects`, thêm
```json
"spawnedFrom": { "relationId": "c0d2…", "sourceId": "51be…", "label": "- [ ] Viết Dockerfile cho backend" }
```

**Lỗi:** 404 `Không tìm thấy mục`; 400 `Chỉ tạo việc từ Ghi chú hoặc Tài liệu`; 400 `Chỉ tạo việc từ Ghi chú/Tài liệu đang hoạt động`; 400 `Hãy nhập tên việc`; cùng các lỗi kiểm tra của `POST /objects`.

---

### 2.7 `GET /loop/badges?spaceId=<uuid>`

**200:**
```json
{
  "items": {
    "8a1c…": { "pending": true },
    "51be…": { "lessons": 2, "applied": { "done": 2, "total": 3 } }
  }
}
```
**Lỗi:** 404 nếu Không gian không thuộc người dùng.

---

## 3. Endpoint cũ được mở rộng — chi tiết

### 3.1 `POST /objects`, `PATCH /objects/:id` — `reflectPref`
- DTO: `@IsOptional() @IsEnum(ReflectPref, { message: 'Tuỳ chọn nhắc đúc kết không hợp lệ' }) reflectPref?`
- Mục không phải `TASK`/`EVENT` mà gửi khác `AUTO` → 400 `Chỉ Việc và Sự kiện có tuỳ chọn nhắc đúc kết`. Gửi `AUTO` thì bỏ qua.

### 3.2 `PATCH /objects/:id` — khung hỏi
Khi Việc chuyển sang `DONE` (từ trạng thái khác), trạng thái đúc kết là `PENDING`, và tài khoản bật `enableReflect`, phản hồi có thêm:
```json
"reflection": {
  "prompt": true,
  "reasons": [ { "code": "BIG", "text": "Việc lớn (ước lượng 2 giờ)" } ],
  "suggestion": { "kind": "NEW_NOTE", "newNoteTitle": "Bài học: Viết Dockerfile cho backend" }
}
```
Không thoả thì **không có** trường `reflection` (như cách `planningWarnings` đang làm).

### 3.3 `PATCH /objects/:id/convert-type`
Thêm `removedLoopLinks: number`: số liên kết `SPAWNED_FROM`/`LEARNED_FROM` bị xoá vì không còn hợp lệ sau khi đổi loại ([02 §8](02_Mo_Hinh_Du_Lieu.md#8-ảnh-hưởng-tới-phần-đã-có)).

### 3.4 `POST /relations`
- DTO thêm `@IsOptional() @IsString() @MaxLength(300, { message: 'Nhãn liên kết tối đa 300 ký tự' }) label?`.
- Thông báo enum sửa thành `Loại quan hệ phải là RELATES_TO, DEPENDS_ON, REFERENCES, PARENT_OF, SPAWNED_FROM hoặc LEARNED_FROM`.
- Kiểm tra ma trận ở [02 §4](02_Mo_Hinh_Du_Lieu.md#4-ma-trận-liên-kết-br-loop-14).
- `label` được trim; chuỗi rỗng thành `null`.

### 3.5 `GET /reports/weekly` — khối `loop`
```json
"loop": {
  "doneEligible": 6, "reflected": 4, "skipped": 1, "pending": 1, "reflectionRate": 67,
  "lessonsWritten": 5, "notesEnriched": 3,
  "spawnedCreated": 4, "spawnedDone": 2,
  "topNotes": [ { "id": "51be…", "title": "Docker cơ bản", "lessons": 3 } ]
},
"vsPreviousWeek": { "tasksCompleted": 2, "reviews": -5, "minutes": 30, "lessonsWritten": 3 }
```
`vsPreviousWeek` cũ chỉ được **thêm** khoá `lessonsWritten`.

### 3.6 `GET /study/due?noteIds=a,b&limit=20`
`noteIds`: danh sách UUID cách nhau bởi dấu phẩy, tối đa 20; id không thuộc người dùng bị bỏ qua (không báo lỗi). Không gửi thì giữ hành vi cũ.

### 3.7 `GET`/`PATCH /notifications/settings`
Thêm `enableReflect: boolean` (`@IsOptional() @IsBoolean()`).

### 3.8 Không gian
- `settings` nhận thêm `enableReflect` (boolean); `sanitizeSettings` tự xử lý nhờ thêm khoá vào `SPACE_TOOL_KEYS`.
- `GET /spaces/templates`: có thêm mẫu `skill`.

### 3.9 `GET /admin/stats` — khối `loop` (chỉ số đếm)
```json
"loop": { "reflections14d": [ { "date": "2026-10-18", "written": 3, "skipped": 1 } ], "spawned14d": 12, "usersReflecting14d": 4 }
```
**Không bao giờ** có `content`, tiêu đề mục hay tiêu đề ghi chú (có test E-AD-01).

### 3.10 `GET /account/export`
Thêm `reflections` (mọi cột) và `counts.reflections`; mỗi phần tử `relations[]` có `label`.
