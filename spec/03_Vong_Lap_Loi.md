# 03 — Vòng lặp lõi (L1–L8)

> **Cập nhật 24/11 (QD-76):** cột `description` của mục đã đổi tên thành `body` và chỉ Ghi chú dùng. Mọi chỗ dưới đây đọc `description` của ghi chú là `body`; bài học chèn vào ghi chú chứ không còn chèn vào mô tả của việc, sự kiện.

> Đây là phần **phải làm**. Mỗi chức năng gồm: mục đích (hiểu đơn giản) → luồng → luật (BR) → hàm thuần (giả mã) → trường hợp biên → tiêu chí nghiệm thu (AC).
> API chi tiết ở [04](04_API.md), giao diện ở [05](05_Giao_Dien.md), test ở [07](07_Kiem_Thu_Va_Danh_Gia.md).

---

## 0. Chung cho mọi chức năng

### 0.1 Bố trí mã nguồn backend

```
backend/src/loop/
├── constants.ts                 # mọi ngưỡng ở bảng 0.2
├── reflect-rules.ts             # HÀM THUẦN: evaluateReflection, reflectionState, suggestTarget, formatMinutes
├── lesson.ts                    # HÀM THUẦN: demoteHeadings, buildLessonBody, buildLessonEntry, appendLesson, removeLessonBlock
├── spawn-text.ts                # HÀM THUẦN: extractTaskTitle, normalizeExcerpt
├── loop-metrics.ts              # HÀM THUẦN: computeLoopStats
├── reflection-context.service.ts# nạp ngữ cảnh theo lô từ CSDL → gọi hàm thuần (KHÔNG phụ thuộc ObjectsService)
├── loop-core.module.ts          # export ReflectionContextService (Object/Notifications/Reports module import cái này)
├── reflections.service.ts       # tạo / hoàn tác / liệt kê đúc kết
├── spawn.service.ts             # tạo việc từ ghi chú (dùng ObjectsService.create)
├── loop-query.service.ts        # GET /loop/objects/:id, /loop/badges
├── loop.controller.ts
├── dto/ (reflection.dto.ts, spawn.dto.ts, loop-query.dto.ts)
└── loop.module.ts               # imports: LoopCoreModule, ObjectModule, KnowledgeModule, StudyModule, NotificationsModule
```

**Vì sao tách `LoopCoreModule`:** `ObjectsService.update` cần biết có nên hỏi đúc kết không, còn `SpawnService` lại cần `ObjectsService.create`. Nếu dồn chung một module sẽ bị phụ thuộc vòng. `ReflectionContextService` chỉ dùng `PrismaService` và hàm thuần, nên module nào cũng import được mà không cần `forwardRef`.

Frontend: `lib/loop-api.ts`, `lib/loop-text.ts` (bản sao `extractTaskTitle`, `normalizeExcerpt`, ghi rõ *"giữ đồng bộ với backend/src/loop/spawn-text.ts"*), `hooks/useLoop.ts`, `components/loop/*` (xem [05](05_Giao_Dien.md)).

### 0.2 Hằng số (`backend/src/loop/constants.ts`)

| Hằng số | Giá trị | Dùng ở |
|---|---|---|
| `BIG_TASK_MINUTES` | 60 | L1.2 lý do BIG |
| `MIN_SUBTASKS` | 2 | L1.2 lý do SUBTASKS |
| `FOCUS_MINUTES` | 50 | L1.2 lý do FOCUS (≈ 2 phiên Pomodoro) |
| `EVENT_DEFAULT_MINUTES` | 60 | Sự kiện không có giờ kết thúc |
| `PENDING_WINDOW_DAYS` | 30 | L3 hàng chờ |
| `PENDING_CANDIDATE_CAP` | 500 | L3 số ứng viên tối đa mỗi lần xét |
| `EVENT_REMINDER_WINDOW_HOURS` | 12 | L6 nhắc sau sự kiện |
| `WEEKLY_REMINDER_MINUTE` | 1200 | L6 (20:00 giờ VN, Chủ nhật) |
| `UNDO_WINDOW_MINUTES` | 10 | L1.8 |
| `LESSON_MAX` | 5000 | Bài học người dùng gõ |
| `LESSON_COMBINED_MAX` | 10000 | Bài học + ghi chép kèm theo (khớp CHECK) |
| `NOTE_MAX_AFTER_APPEND` | 100000 | Độ dài ghi chú sau khi chèn |
| `EXCERPT_MAX` | 300 | Đoạn trích (khớp cột `label`) |
| `TITLE_MAX` | 255 | Tiêu đề mục |
| `REASON_TITLE_MAX` | 60 | Cắt tiêu đề trong câu lý do |
| `QUICK_REVIEW_WINDOW_DAYS` | 3 | L5 (bằng `CONTEXT_WINDOW_DAYS` của study) |
| `SECTION_HEADING` | `## Bài học thực hành` | L1.6 |

### 0.3 Yêu cầu phi chức năng

| Mã | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR-LOOP-01 | `PATCH /objects/:id` khi chuyển sang Xong chậm thêm **≤ 50 ms**; `GET /loop/reflections/pending` **≤ 300 ms** với 2.000 mục; `GET /loop/badges` **≤ 200 ms** với Không gian 300 mục (máy local). Nạp ngữ cảnh theo lô, ≤ 8 truy vấn mỗi lần. | Đo bằng e2e có seed lớn (07 §3) |
| NFR-LOOP-02 | **Không gây phiền:** không bao giờ chặn thao tác; tối đa **một** khung hỏi mở cùng lúc (lời mời sau thành toast); Esc đóng được | M-03, M-04 |
| NFR-LOOP-03 | **Riêng tư:** nội dung bài học không xuất hiện trong API admin, log máy chủ, nội dung thông báo (thông báo chỉ chứa tiêu đề mục) | E-AD-01 |
| NFR-LOOP-04 | **Toàn vẹn:** các bước ghi bài học nằm trong một transaction; lỗi giữa chừng không để lại ghi chú nửa vời | E-RF-13 |
| NFR-LOOP-05 | **Tương thích:** 235 test cũ xanh; API cũ chỉ thêm trường | Chạy toàn bộ test |
| NFR-LOOP-06 | **Truy cập:** điều khiển bằng bàn phím được; trạng thái thể hiện bằng màu **kèm chữ** | M-05 |
| NFR-LOOP-07 | **Giờ Việt Nam** cho mọi mốc ngày/tuần, định dạng ngày `dd/MM/yyyy` | U-LS-01, E-RP-02 |

---

## L1 — Đúc kết (Hành → Tri)

**Hiểu đơn giản:** làm xong một việc đáng giá, hệ thống hỏi *"Bạn rút ra gì?"*. Bạn viết vài dòng, bài học được **chèn vào ghi chú gốc** (hoặc ghi chú khác, hoặc ghi chú mới). Dòng nào dạng `Hỏi :: Đáp` thì thành thẻ ôn. Không muốn thì *Bỏ qua* hoặc *Để sau*.

Yêu cầu: FR-LOOP-01…07.

### L1.1 Bốn cửa vào

| Cửa | Khi nào | Giao diện | `source` |
|---|---|---|---|
| **Khung hỏi** | Việc chuyển sang `DONE` (từ trạng thái khác) **và** trạng thái đúc kết là `PENDING` **và** tài khoản bật `enableReflect` | Hộp thoại `ReflectDialog`. Riêng Kanban dùng toast có nút "Đúc kết". | `PROMPT` |
| **Hàng chờ** | Bất kỳ lúc nào | Thẻ "Chờ đúc kết" ở Tổng quan, mục "Đúc kết tuần" ở Báo cáo | `QUEUE` |
| **Thủ công** | Bất kỳ lúc nào, kể cả khi việc chưa xong (đúc kết giữa chừng) | Nút "＋ Đúc kết" trong khung chi tiết | `MANUAL` |
| **Thông báo** | Sự kiện vừa kết thúc / nhắc Chủ nhật (L6) | Bấm thông báo thì mở `ReflectDialog` | `REMINDER` |

**BR-LOOP-04:** chỉ hỏi tự động khi **Việc chuyển sang Xong qua API sửa** (`PATCH /objects/:id`). Tạo mới ở trạng thái Xong, chuyển sang `CANCELLED`, hay Sự kiện (không có trạng thái) thì không bật khung hỏi. Sự kiện được nhắc bằng thông báo (L6).

### L1.2 Luật "đáng đúc kết" — `evaluateReflection`

**BR-LOOP-01:** mục trải nghiệm gồm `TASK`, `EVENT`, `REFERENCE`. Chỉ `NOTE` nhận bài học. `REFERENCE` chỉ đúc kết thủ công, không bao giờ "đáng đúc kết" tự động.

**BR-LOOP-02** — đầu vào (do `ReflectionContextService` nạp):

```ts
export interface ReflectContext {
  type: 'TASK' | 'NOTE' | 'EVENT' | 'REFERENCE';
  title: string;
  pref: 'AUTO' | 'ALWAYS' | 'NEVER';
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED' | null; // chỉ TASK
  ended: boolean;                       // EVENT: endAt ≤ now, hoặc startAt + 60' ≤ now nếu không có endAt
  estimatedMinutes: number | null;
  childCount: number;                   // PARENT_OF đi ra, không tính Thùng rác
  isChild: boolean;                     // có PARENT_OF đi vào
  recurrenceFreq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | null;
  sources: { id: string; type: 'NOTE' | 'REFERENCE'; title: string }[]; // SPAWNED_FROM, mới nhất trước, bỏ Thùng rác
  linkedNotes: { id: string; title: string }[];  // NOTE nối bằng RELATES_TO/REFERENCES (2 chiều, cả auto), updatedAt giảm dần, bỏ Thùng rác
  reflectSpaces: { id: string; name: string }[]; // Không gian chứa mục có settings.enableReflect === true
  focusMinutes: number;                 // tổng study_sessions.minutes có object_id = mục
}

export type ReasonCode = 'ALWAYS' | 'SPAWNED' | 'LINKED' | 'SPACE' | 'BIG' | 'SUBTASKS' | 'FOCUS';
export interface ReflectReason { code: ReasonCode; text: string }
export interface Eligibility { eligible: boolean; reasons: ReflectReason[]; suppressedBy?: 'DAILY' | 'CHILD' }
```

**Thuật toán:**

```ts
function evaluateReflection(c: ReflectContext): Eligibility {
  if (c.type === 'NOTE' || c.type === 'REFERENCE') return { eligible: false, reasons: [] };
  if (c.type === 'TASK' && c.status !== 'DONE') return { eligible: false, reasons: [] };
  if (c.type === 'EVENT' && !c.ended) return { eligible: false, reasons: [] };
  if (c.pref === 'NEVER') return { eligible: false, reasons: [] };

  const reasons: ReflectReason[] = [];
  if (c.pref === 'ALWAYS') reasons.push(reason('ALWAYS'));
  if (c.sources.length) reasons.push(reason('SPAWNED', c.sources[0]));
  if (c.linkedNotes.length) reasons.push(reason('LINKED', c.linkedNotes));
  if (c.reflectSpaces.length) reasons.push(reason('SPACE', c.reflectSpaces[0]));
  if (c.type === 'TASK' && (c.estimatedMinutes ?? 0) >= BIG_TASK_MINUTES) reasons.push(reason('BIG', c.estimatedMinutes));
  if (c.type === 'TASK' && c.childCount >= MIN_SUBTASKS) reasons.push(reason('SUBTASKS', c.childCount));
  if (c.type === 'TASK' && c.focusMinutes >= FOCUS_MINUTES) reasons.push(reason('FOCUS', c.focusMinutes));

  if (c.pref === 'ALWAYS') return { eligible: true, reasons };   // ALWAYS thắng mọi luật chặn
  if (reasons.length === 0) return { eligible: false, reasons };
  if (c.recurrenceFreq === 'DAILY') return { eligible: false, reasons, suppressedBy: 'DAILY' };
  if (c.type === 'TASK' && c.isChild && !reasons.some(r => r.code === 'SPAWNED'))
    return { eligible: false, reasons, suppressedBy: 'CHILD' };
  return { eligible: true, reasons };
}
```

Thứ tự lý do cố định: `ALWAYS, SPAWNED, LINKED, SPACE, BIG, SUBTASKS, FOCUS`. API trả đủ, giao diện hiện tối đa 3.

**Câu lý do (nguyên văn).** `«…»` là tiêu đề cắt còn 60 ký tự kèm "…". `formatMinutes(m)`: dưới 60 thì `"{m} phút"`, còn lại `"{h} giờ"` hoặc `"{h} giờ {r} phút"`.

| Mã | Câu |
|---|---|
| `ALWAYS` | `Bạn đã chọn luôn đúc kết cho mục này` |
| `SPAWNED` | `Sinh ra từ ghi chú «{title}»` (nguồn là Tài liệu thì `Sinh ra từ tài liệu «{title}»`) |
| `LINKED` | `Có liên kết với ghi chú «{title}»`, thêm ` và {n} ghi chú khác` nếu có hơn 1 |
| `SPACE` | `Không gian «{name}» bật nhắc đúc kết` |
| `BIG` | `Việc lớn (ước lượng {formatMinutes})` |
| `SUBTASKS` | `Có {n} việc con` |
| `FOCUS` | `Đã tập trung {formatMinutes} cho việc này` |

**Luật chặn và lý do chọn:**
- **Việc lặp hằng ngày** (`DAILY`): hỏi mỗi ngày sẽ thành phiền; muốn hỏi thì đặt "Luôn hỏi".
- **Việc con** (có việc cha) chỉ được hỏi khi nó sinh ra từ ghi chú. Bài học thường rút ra ở việc cha, khi xong cả cụm.

**Ví dụ (đồng thời là dữ liệu cho unit test U-RF-*):**

| # | Tình huống | Kết quả |
|---|---|---|
| 1 | Việc 15 phút, không Không gian, không liên kết, `DONE` | Không đáng (không lý do) |
| 2 | Việc 90 phút, `DONE` | Đáng: `Việc lớn (ước lượng 1 giờ 30 phút)` |
| 3 | Việc sinh từ "Docker cơ bản", 20 phút, `DONE` | Đáng: `Sinh ra từ ghi chú «Docker cơ bản»` |
| 4 | Như (2) nhưng `IN_PROGRESS` | Không đáng (chưa xong) |
| 5 | Như (2) nhưng `CANCELLED` | Không đáng |
| 6 | Như (2) nhưng `pref = NEVER` | Không đáng |
| 7 | Việc 10 phút, `pref = ALWAYS`, `DONE` | Đáng: `Bạn đã chọn luôn đúc kết cho mục này` |
| 8 | Việc lặp `DAILY`, 90 phút, `DONE` | Không đáng, `suppressedBy: DAILY` |
| 9 | Như (8) nhưng `ALWAYS` | Đáng |
| 10 | Việc con, nằm trong Không gian bật nhắc, `DONE` | Không đáng, `suppressedBy: CHILD` |
| 11 | Việc con sinh từ ghi chú, `DONE` | Đáng (`SPAWNED`) |
| 12 | Việc có 3 việc con, `DONE` | Đáng: `Có 3 việc con` |
| 13 | Đã tập trung 75 phút, `DONE` | Đáng: `Đã tập trung 1 giờ 15 phút cho việc này` |
| 14 | Sự kiện chưa kết thúc, Không gian bật nhắc | Không đáng |
| 15 | Sự kiện đã kết thúc, Không gian "Môn Mạng" bật nhắc | Đáng: `Không gian «Môn Mạng» bật nhắc đúc kết` |
| 16 | Sự kiện đã kết thúc, ước lượng/việc con không áp dụng, không lý do khác | Không đáng |
| 17 | Tài liệu (REFERENCE) | Không đáng (chỉ thủ công) |
| 18 | Có đủ 7 lý do | `reasons` đúng thứ tự cố định |

### L1.3 Trạng thái đúc kết của một mục

```ts
type ReflectionState = 'REFLECTED' | 'SKIPPED' | 'NOT_YET' | 'PENDING' | 'NOT_NEEDED';

function reflectionState(c: ReflectContext, kinds: ReflectionKind[]): ReflectionState {
  if (kinds.some(k => k !== 'SKIPPED')) return 'REFLECTED';   // đã đúc kết ít nhất 1 lần (kể cả giữa chừng)
  if (kinds.length > 0) return 'SKIPPED';
  if (c.type === 'REFERENCE' || c.type === 'NOTE') return 'NOT_NEEDED';
  if (c.type === 'TASK' && (c.status === 'TODO' || c.status === 'IN_PROGRESS')) return 'NOT_YET';
  if (c.type === 'EVENT' && !c.ended) return 'NOT_YET';
  return evaluateReflection(c).eligible ? 'PENDING' : 'NOT_NEEDED';
}
```

**BR-LOOP-03:** mục đã có ít nhất một dòng `reflections` (ghi hoặc bỏ qua) thì **không bao giờ bị hỏi tự động nữa**, kể cả khi mở lại rồi xong lần nữa. Nút "Đúc kết thêm" vẫn dùng được.

| Trạng thái | Chip trong giao diện | Màu |
|---|---|---|
| `PENDING` | `Chờ đúc kết` | vàng (`--warning`) |
| `REFLECTED` | `Đã đúc kết · {n} bài học` | xanh lá (`--success`) |
| `SKIPPED` | `Đã bỏ qua` | xám |
| `NOT_YET`, `NOT_NEEDED` | (không hiện chip) | — |

### L1.4 Gợi ý nơi ghi — `suggestTarget`

```ts
type Suggestion =
  | { kind: 'APPEND_SOURCE'; noteId: string; noteTitle: string }
  | { kind: 'APPEND_OTHER'; noteId: string; noteTitle: string }
  | { kind: 'NEW_NOTE'; newNoteTitle: string };

function suggestTarget(c: ReflectContext): Suggestion {
  const srcNote = c.sources.find(s => s.type === 'NOTE');
  if (srcNote) return { kind: 'APPEND_SOURCE', noteId: srcNote.id, noteTitle: srcNote.title };
  if (c.linkedNotes.length) return { kind: 'APPEND_OTHER', noteId: c.linkedNotes[0].id, noteTitle: c.linkedNotes[0].title };
  return { kind: 'NEW_NOTE', newNoteTitle: truncate(`Bài học: ${c.title}`, TITLE_MAX) };
}
```

Nguồn là Tài liệu (REFERENCE) thì không dùng `APPEND_SOURCE`, vì bài học chỉ ghi vào Ghi chú.

### L1.5 Lưu bài học — luồng máy chủ (`ReflectionsService.create`)

**Kiểm tra theo thứ tự, dừng ở lỗi đầu tiên:**

| # | Điều kiện | Lỗi |
|---|---|---|
| 1 | Mục tồn tại và thuộc người dùng | 404 `Không tìm thấy mục` |
| 2 | Mục không ở Thùng rác | 400 `Mục này đang ở Thùng rác` |
| 3 | Mục là `TASK`/`EVENT`/`REFERENCE` | 400 `Chỉ đúc kết được từ Việc, Sự kiện hoặc Tài liệu` |
| 4 | `SKIPPED` thì không có `content` | 400 `Bỏ qua thì không kèm nội dung` |
| 5 | Loại khác `SKIPPED`: `content.trim()` dài 1–5000 | 400 `Hãy viết bài học (1–5.000 ký tự)` |
| 6 | `APPEND_*`: có `noteId` | 400 `Cần chọn ghi chú để ghi bài học` |
| 7 | Ghi chú tồn tại, thuộc người dùng | 404 `Không tìm thấy mục` |
| 8 | Ghi chú là `NOTE` và đang `ACTIVE` | 400 `Chỉ ghi được bài học vào Ghi chú đang hoạt động` |
| 9 | `APPEND_SOURCE`: có liên kết `SPAWNED_FROM` từ mục tới ghi chú | 400 `Ghi chú này không phải ghi chú gốc của mục` |
| 10 | Bài học + ghi chép kèm theo ≤ 10.000 | 400 `Bài học kèm ghi chép quá dài (tối đa 10.000 ký tự)` |
| 11 | Ghi chú sau khi chèn ≤ 100.000 | 400 `Ghi chú quá dài (tối đa 100.000 ký tự) — hãy chọn ghi chú khác hoặc tạo ghi chú mới` |

**Các bước (`prisma.$transaction`, kiểu interactive):**

1. `body = buildLessonBody(content, includeObjectNotes ? object.description : null, object.type)`
2. `entry = buildLessonEntry({ dateText: dd/MM/yyyy theo giờ VN, type: object.type, title: object.title, body })`
3. Theo `kind`:
   - `NEW_NOTE`: tạo `NOTE` với `title = newNoteTitle?.trim() || "Bài học: " + object.title` (cắt 255) và `description = appendLesson(null, entry)`. Gán vào **đúng các Không gian của mục** (vị trí cuối như cách tạo mục hiện có). Mục không ở Không gian nào thì ghi chú vào Hộp nhận.
   - `APPEND_SOURCE` / `APPEND_OTHER`: `description = appendLesson(note.description, entry)`.
4. Tạo liên kết `LEARNED_FROM` (from = ghi chú, to = mục); đã có thì bỏ qua (`skipDuplicates`).
5. Tạo dòng `reflections { kind, source, content: body, noteId }`.

**Sau khi commit (ngoài transaction):**

6. `knowledge.syncMentions(userId, note.id, note.description)`: `[[ ]]` trong bài học thành liên kết.
7. `study.syncCards(userId, note.id)`: dòng `Hỏi :: Đáp` thành thẻ ôn; lấy `{ created, updated, removed }` cho phản hồi.
8. Đánh dấu đã đọc các thông báo `REFLECT_EVENT` có `objectId` = mục.

Phản hồi ở [04 §2.2](04_API.md).

### L1.6 Định dạng chèn bài học (BR-LOOP-11)

```ts
// lesson.ts — HÀM THUẦN
export const SECTION_HEADING = '## Bài học thực hành';
const LABEL = { TASK: 'Từ việc', EVENT: 'Từ sự kiện', REFERENCE: 'Từ tài liệu' };
const NOTES_LABEL = { TASK: 'Ghi chép khi làm', EVENT: 'Ghi chép trong buổi', REFERENCE: 'Ghi chép khi đọc' };

/** Hạ các tiêu đề cấp 1–3 xuống cấp 4 để không phá cấu trúc mục "Bài học thực hành". */
export function demoteHeadings(text: string): string {
  return text.replace(/^#{1,3}[ \t]+/gm, '#### ');
}

export function buildLessonBody(content: string, objectNotes: string | null, type: ExperienceType): string {
  let body = demoteHeadings(normalizeNewlines(content).trim());
  const notes = objectNotes ? normalizeNewlines(objectNotes).trim() : '';
  if (notes) body += `\n\n**${NOTES_LABEL[type]}:**\n${demoteHeadings(notes)}`;
  return body;
}

export function buildLessonEntry(p: { dateText: string; type: ExperienceType; title: string; body: string }): string {
  const safeTitle = p.title.replace(/\[\[/g, '[').replace(/\]\]/g, ']').replace(/\s+/g, ' ').trim();
  return `### ${p.dateText} · ${LABEL[p.type]}: ${safeTitle}\n${p.body}`;
}

export function appendLesson(description: string | null, entry: string): string {
  const text = normalizeNewlines(description ?? '').replace(/\s+$/, '');
  if (!text) return `${SECTION_HEADING}\n\n${entry}`;
  const lines = text.split('\n');
  const h = lines.findIndex(l => l.trim() === SECTION_HEADING);
  if (h === -1) return `${text}\n\n${SECTION_HEADING}\n\n${entry}`;
  // Cuối mục = dòng tiêu đề cấp 1–2 kế tiếp sau mục (tiêu đề cấp 3 là từng bài học, không tính)
  let end = lines.length;
  for (let j = h + 1; j < lines.length; j++) if (/^#{1,2}\s/.test(lines[j])) { end = j; break; }
  const before = lines.slice(0, end).join('\n').replace(/\s+$/, '');
  const after = lines.slice(end).join('\n').replace(/^\s+/, '');
  return after ? `${before}\n\n${entry}\n\n${after}` : `${before}\n\n${entry}`;
}
```

- **Tiêu đề bài học không chứa `[[ ]]`**, để không sinh thêm liên kết `auto` trùng với `LEARNED_FROM`. Liên kết tới mục nguồn đã có qua `LEARNED_FROM`.
- Kết quả **không có dấu xuống dòng cuối**, khớp cách `PATCH` hiện tại `trim()` mô tả.

**Ví dụ.** Ghi chú "NestJS" trước khi chèn:

```markdown
NestJS tổ chức mã theo module, controller, service.
DI là gì? :: Cơ chế Nest tự tạo và truyền phụ thuộc vào class.
```

Sau khi đúc kết từ việc "Sửa lỗi backend không chạy khi build" ngày 31/10/2026, với bài học gồm 2 dòng:

```markdown
NestJS tổ chức mã theo module, controller, service.
DI là gì? :: Cơ chế Nest tự tạo và truyền phụ thuộc vào class.

## Bài học thực hành

### 31/10/2026 · Từ việc: Sửa lỗi backend không chạy khi build
Plugin Swagger sinh `require` đường dẫn tuyệt đối khi kiểu là `X | null`, nên bản build lỗi.
Vì sao plugin Swagger lỗi với kiểu X | null? :: Nó sinh đường dẫn tuyệt đối tới src; phải khai báo @ApiPropertyOptional rõ kiểu.
```

Hệ quả: ghi chú có thêm 1 thẻ ôn, liên kết `LEARNED_FROM` (NestJS → việc), và 1 dòng `reflections` `APPEND_SOURCE`.

### L1.7 Bỏ qua và Để sau

| Nút | Gọi API | Kết quả | Toast |
|---|---|---|---|
| **Bỏ qua** | `POST /loop/reflections` `{ kind: 'SKIPPED' }` | Trạng thái `SKIPPED`, ra khỏi hàng chờ, không hỏi lại | `Đã bỏ qua — sẽ không hỏi lại việc này` + nút **Hoàn tác** |
| **Để sau** (cả Esc và bấm ra ngoài) | Không | Vẫn `PENDING`, nằm trong hàng chờ | `Đã để sau — xem lại trong Báo cáo tuần` |
| **Lưu bài học** (Ctrl+Enter) | `POST /loop/reflections` | `REFLECTED` | `Đã ghi bài học vào «{note}»` + ` · +{n} thẻ ôn` nếu `cards.created > 0`; nút **Hoàn tác** và **Mở ghi chú** |

### L1.8 Hoàn tác trong 10 phút (BR-LOOP-12)

`POST /loop/reflections/:id/undo`, chỉ khi `now − createdAt ≤ 10 phút` (giờ máy chủ). Quá hạn thì 409 `Đã quá 10 phút, không hoàn tác được`.

| `kind` | Làm gì |
|---|---|
| `SKIPPED` | Xoá dòng `reflections` → mục quay về `PENDING` |
| `APPEND_SOURCE` / `APPEND_OTHER` | `removeLessonBlock(note.description, reflection.content)`. Không tìm thấy khối (ghi chú đã bị sửa đúng đoạn đó) → 409 `Ghi chú đã được sửa sau khi ghi bài học — hãy tự xoá đoạn này trong ghi chú`. Tìm thấy → trong một transaction: cập nhật mô tả, xoá dòng `reflections`, xoá liên kết `LEARNED_FROM` (ghi chú → mục) **nếu không còn dòng đúc kết nào khác (kind ≠ SKIPPED) giữa cặp này**. Sau đó chạy lại `syncMentions` và `syncCards`. |
| `NEW_NOTE` | Ghi chú đã bị sửa sau khi tạo (`note.updatedAt > reflection.createdAt + 5 giây`) → 409 `Ghi chú mới đã được sửa — hãy tự chuyển nó vào Thùng rác nếu không cần`. Ngược lại: xoá dòng `reflections` và liên kết, rồi chuyển ghi chú vào **Thùng rác** (dùng lại luật vòng đời hiện có, không xoá vĩnh viễn). |

```ts
/** Gỡ khối bài học mới nhất có thân đúng bằng `body`. */
export function removeLessonBlock(description: string | null, body: string): { text: string; removed: boolean } {
  const text = normalizeNewlines(description ?? '');
  const re = new RegExp(`(^|\\n)### [^\\n]*\\n${escapeRegExp(normalizeNewlines(body))}(?=\\n|$)`, 'g');
  let last: RegExpExecArray | null = null;
  for (let m = re.exec(text); m; m = re.exec(text)) last = m;
  if (!last) return { text, removed: false };
  let out = text.slice(0, last.index) + text.slice(last.index + last[0].length);
  out = out.replace(/\n{3,}/g, '\n\n');
  out = dropEmptySection(out);          // mục "## Bài học thực hành" không còn "### " nào trước tiêu đề cấp 1–2 kế tiếp → xoá dòng tiêu đề mục
  return { text: out.replace(/\s+$/, '').replace(/^\s+/, ''), removed: true };
}
```

### L1.9 Ba tầng tuỳ chọn nhắc (FR-LOOP-07)

| Tầng | Đặt ở đâu | Ảnh hưởng |
|---|---|---|
| **Tài khoản** `enableReflect` | Hồ sơ → Cài đặt thông báo | `false`: không bật khung hỏi, không gửi thông báo nhắc, ẩn huy hiệu Sidebar. Hàng chờ vẫn xem được, đúc kết thủ công vẫn dùng được. |
| **Mục** `reflectPref` | Khung chi tiết Việc/Sự kiện: "Nhắc đúc kết khi xong" | `NEVER`: không bao giờ đáng đúc kết. `ALWAYS`: luôn đáng (thắng luật chặn). `AUTO`: theo L1.2. |
| **Không gian** `settings.enableReflect` | Cài đặt Không gian | Thêm lý do `SPACE` cho mọi Việc/Sự kiện trong Không gian |

**BR-LOOP-16:** việc lặp lại thì lần kế tiếp chép `reflectPref`.

### L1.10 Trường hợp biên

| # | Tình huống | Xử lý |
|---|---|---|
| 1 | Bấm Xong rồi bấm mở lại ngay, khung hỏi vẫn đang mở | Vẫn cho lưu: bài học có giá trị dù việc mở lại; trạng thái thành `REFLECTED` |
| 2 | Đang mở khung hỏi thì lại xong một việc khác | Lời mời thứ hai thành toast "Xong «…» · Đúc kết?" (NFR-LOOP-02) |
| 3 | Việc lặp vừa xong | Khung hỏi gắn với **lần vừa xong** (id cũ); lần kế tiếp được sinh như cũ |
| 4 | Ghi chú gốc đang ở Thùng rác hoặc đã lưu trữ | Không tính là nguồn; gợi ý chuyển sang ghi chú liên kết hoặc ghi chú mới |
| 5 | Mục không ở Không gian nào + `NEW_NOTE` | Ghi chú mới vào Hộp nhận |
| 6 | Bấm Lưu hai lần | Nút bị khoá khi đang gửi; máy chủ không chống trùng (chấp nhận được) |
| 7 | Bài học có `[[Tên việc]]` của chính việc đó | Có thêm liên kết `auto`; bản đồ ẩn cạnh `auto` trùng cặp với cạnh vòng lặp ([05 §8](05_Giao_Dien.md)) |
| 8 | Đổi tên việc trong 10 phút rồi hoàn tác | `removeLessonBlock` tìm theo thân bài học, không phụ thuộc tiêu đề |
| 9 | Sự kiện không có giờ kết thúc | Coi là kết thúc sau 60 phút |
| 10 | Tắt nhắc của Không gian sau khi việc đã xong | Việc có thể rời hàng chờ (luật xét theo hiện tại); đúng ý người dùng |
| 11 | Việc `CANCELLED` | Không hỏi; đúc kết thủ công vẫn được |
| 12 | Lưu trữ một việc đang chờ đúc kết | Rời hàng chờ (hàng chờ chỉ lấy mục `ACTIVE`) |
| 13 | Ghi chú đích ở Không gian khác Không gian của việc | Cho phép; không tự gán thêm Không gian |

### L1.11 Tiêu chí nghiệm thu

- [ ] Chuyển việc 90 phút sang Xong (Drawer, danh sách, Tổng quan) thì hiện khung hỏi kèm lý do; việc 15 phút không liên kết thì không hiện.
- [ ] Kéo việc đáng đúc kết sang cột Xong trên Kanban thì chỉ hiện toast có nút "Đúc kết".
- [ ] Lưu vào ghi chú gốc: ghi chú có mục "Bài học thực hành" đúng định dạng L1.6; có thẻ ôn từ dòng `::`; có liên kết "Rút ra từ"; toast báo số thẻ.
- [ ] Lưu vào ghi chú mới: ghi chú nằm đúng các Không gian của việc.
- [ ] Bỏ qua thì không bị hỏi lại; hoàn tác trong 10 phút đưa mục về hàng chờ.
- [ ] Hoàn tác "ghi vào ghi chú" xoá đúng đoạn đã chèn; ghi chú đã bị sửa đoạn đó thì báo lỗi rõ ràng, không xoá bừa.
- [ ] Tắt `enableReflect` của tài khoản thì không còn khung hỏi và thông báo nhắc.
- [ ] "Không hỏi" trên một việc lặp thì các lần sau cũng không hỏi.
- [ ] Toàn bộ test cũ vẫn xanh.

---

## L2 — Áp dụng: tạo việc từ ghi chú (Tri → Hành)

**Hiểu đơn giản:** đang đọc ghi chú "Docker cơ bản", bôi đen dòng *"Viết Dockerfile cho backend"* rồi bấm **＋ Tạo việc**. Việc mới ra đời, nằm cùng Không gian, nhớ mình sinh từ ghi chú nào và từ câu nào. Ghi chú **vẫn giữ nguyên** và hiện "Đã áp dụng 1/3".

Yêu cầu: FR-LOOP-09, 10, 18.

### L2.1 Cửa vào

| Cửa | Ở đâu | Đoạn trích |
|---|---|---|
| (a) Thanh công cụ ô soạn ghi chú | Drawer của Ghi chú, chế độ **Soạn**: nút `＋ Tạo việc` | Đoạn đang chọn; nếu không chọn gì thì lấy **dòng chứa con trỏ** |
| (b) Khối "Áp dụng" | Drawer của Ghi chú/Tài liệu, chế độ nào cũng có: nút `＋ Tạo việc từ ghi chú` (Tài liệu: `＋ Tạo việc từ tài liệu`) | Không có |
| (c) A1: danh sách `- [ ]` | Xem [06 A1](06_Mo_Rong.md) | Từng dòng |

### L2.2 Lấy tiêu đề từ đoạn chọn — `spawn-text.ts` (HÀM THUẦN)

```ts
export function extractTaskTitle(text: string): string {
  const first = normalizeNewlines(text).split('\n').map(s => s.trim()).find(Boolean) ?? '';
  let t = first
    .replace(/^(?:[-*+][ \t]+(?:\[[ xX]\][ \t]+)?|\d+[.)][ \t]+)/, '') // gạch đầu dòng, ô tick, số thứ tự
    .replace(/^#{1,6}[ \t]+/, '')                                     // tiêu đề markdown
    .replace(/\[\[([^\]]+)\]\]/g, '$1');                               // [[Tiêu đề]] → Tiêu đề
  t = t.replace(/^(\*\*|__)(.+)\1$/, '$2').replace(/^(\*|_)(.+)\1$/, '$2'); // đậm/nghiêng bao toàn chuỗi
  t = t.replace(/\s+/g, ' ').trim();
  return truncateAtWord(t, TITLE_MAX);  // cắt ở ranh giới từ, thêm "…" nếu bị cắt
}

export function normalizeExcerpt(text: string): string | null {
  const t = normalizeNewlines(text).replace(/\s+/g, ' ').trim();
  return t ? truncateAtWord(t, EXCERPT_MAX) : null;
}
```

Ví dụ: `"- [ ] **Viết Dockerfile** cho backend"` → `"**Viết Dockerfile** cho backend"` (chỉ bỏ định dạng khi bao **toàn** chuỗi); `"1. [[JWT]] là gì"` → `"JWT là gì"`; `"### Bước 2: Làm bài tập"` → `"Bước 2: Làm bài tập"`.

### L2.3 Luồng máy chủ (`SpawnService.spawn`)

| # | Kiểm tra | Lỗi |
|---|---|---|
| 1 | Nguồn tồn tại, thuộc người dùng | 404 `Không tìm thấy mục` |
| 2 | Nguồn là `NOTE`/`REFERENCE` | 400 `Chỉ tạo việc từ Ghi chú hoặc Tài liệu` |
| 3 | Nguồn đang `ACTIVE` | 400 `Chỉ tạo việc từ Ghi chú/Tài liệu đang hoạt động` |
| 4 | `title = dto.title?.trim() \|\| extractTaskTitle(dto.excerpt ?? '')` không rỗng | 400 `Hãy nhập tên việc` |
| 5 | `type` là `TASK` (mặc định) hoặc `EVENT`; `EVENT` cần `startAt` | Dùng lại thông báo hiện có của `ObjectsService.create` |
| 6 | `spaceIds` (nếu gửi) đều là Không gian của người dùng | 404 như hiện có |

**Thực hiện:** mở rộng `ObjectsService.create(userId, dto, opts?)` với
`opts = { extraSpaceIds?: string[]; spawnedFrom?: { sourceId: string; label: string | null } }`.
Tạo mục, gán **mọi** Không gian, và tạo liên kết `SPAWNED_FROM` (from = mục mới, to = nguồn, `label = normalizeExcerpt(excerpt)`) **trong cùng transaction** đang có của `create`.

- `spaceIds` không gửi → dùng **các Không gian của nguồn**. Gửi `[]` → Hộp nhận.
- Mặc định với `TASK`: `status = TODO`, `priority = MEDIUM` (như tạo thường).

### L2.4 Hiển thị hai chiều (FR-LOOP-10)

| Ở | Hiện gì |
|---|---|
| Ghi chú (và Tài liệu) — khối **"Áp dụng"** | Thanh `Đã áp dụng {done}/{total}`; danh sách mục sinh ra: biểu tượng loại/trạng thái, tiêu đề, hạn/giờ, đoạn trích (chữ mờ); bấm để mở mục |
| Ghi chú — khối **"Bài học"** | `{n} bài học · rút ra từ:` danh sách mục nguồn (`LEARNED_FROM`) kèm số bài học từ mỗi mục |
| Việc/Sự kiện/Tài liệu — khối **"Vòng Tri–Hành"** | `Sinh từ «…» — "đoạn trích"`; chip trạng thái (L1.3); danh sách bài học (ghi vào ghi chú nào, ngày, 160 ký tự đầu); nút `＋ Đúc kết`; ô chọn "Nhắc đúc kết khi xong"; thẻ ôn nhanh (L5) |

### L2.5 "Tạo việc" khác "Chuyển loại"

- **Tạo việc từ ghi chú** (mới, dùng thường xuyên): ghi chú giữ nguyên, có thêm một việc nối "Sinh từ".
- **Chuyển loại** (QD-06, giữ lại): bản thân mục đổi loại. Đưa vào menu `…` với nhãn `Đổi loại mục này`. Hộp xác nhận khi đổi Ghi chú → Việc thêm dòng: `Muốn giữ ghi chú? Hãy dùng «＋ Tạo việc từ ghi chú».`

### L2.6 Trường hợp biên

- Tạo hai việc từ cùng một đoạn: cho phép (A1 sẽ đánh dấu dòng đã tạo việc).
- Xoá vĩnh viễn ghi chú nguồn: liên kết cascade, việc vẫn còn.
- Ghi chú nguồn vào Thùng rác: liên kết bị ẩn theo luật hiện có; việc không còn "nguồn" cho tới khi khôi phục.
- Đoạn chọn dài nhiều dòng: tiêu đề lấy dòng đầu; đoạn trích là cả đoạn đã gộp khoảng trắng, cắt 300.

### L2.7 Tiêu chí nghiệm thu

- [ ] Bôi đen một dòng trong ghi chú → `＋ Tạo việc` mở hộp thoại với tiêu đề điền sẵn đúng luật L2.2.
- [ ] Việc mới nằm đúng các Không gian của ghi chú, có liên kết "Sinh từ" kèm đoạn trích.
- [ ] Ghi chú hiện "Đã áp dụng x/y" đúng (việc huỷ không tính; sự kiện đã qua tính là xong).
- [ ] Tạo liên kết tay sai ma trận qua `POST /relations` bị chặn với thông báo đúng nguyên văn.
- [ ] Chuyển loại vẫn hoạt động, nằm trong menu `…`.

---

## L3 — Hàng chờ đúc kết

**Hiểu đơn giản:** những việc đáng rút kinh nghiệm mà bạn bấm "Để sau" hoặc chưa kịp làm được gom vào một danh sách. Cuối tuần đúc kết một lượt.

Yêu cầu: FR-LOOP-08.

**BR-LOOP-06 — Định nghĩa:** mục `TASK`/`EVENT`, `lifecycle = ACTIVE`, `doneAt ≥ now − 30 ngày`, trạng thái `PENDING` (L1.3).

**Cách lấy:**
1. Ứng viên: `TASK` có `status = DONE` và `completedAt ≥ since`; `EVENT` có `endAt ∈ [since, now]` hoặc (`endAt` rỗng và `startAt ∈ [since − 60', now − 60']`). Lấy tối đa 500 ứng viên mới nhất.
2. Loại các mục đã có dòng `reflections`.
3. Nạp ngữ cảnh theo lô (`ReflectionContextService.loadContexts`), chạy `evaluateReflection`, giữ mục đáng đúc kết.
4. Sắp `doneAt` giảm dần, phân trang `limit` (mặc định 20, tối đa 100) và `offset`; trả `total`.

**Hiện ở đâu:**

| Nơi | Hiện gì |
|---|---|
| **Tổng quan** | Thẻ "Chờ đúc kết" (ẩn khi 0): 3 mục mới nhất + `Xem tất cả ({n}) →` |
| **Báo cáo tuần** | Mục `#duc-ket` "Đúc kết tuần": toàn bộ hàng chờ, phân trang 20 |
| **Sidebar** | Huy hiệu số trên mục "Báo cáo tuần" (`1`…`9`, `9+`); ẩn khi 0 hoặc khi tài khoản tắt `enableReflect` |

Mỗi dòng có nút **Đúc kết** (mở `ReflectDialog`, `source = QUEUE`) và **Bỏ qua** (`SKIPPED`, `source = QUEUE`).

**Làm mới dữ liệu (TanStack Query):** khoá `['loop','pending']` bị làm mới khi tạo/hoàn tác đúc kết, khi một việc chuyển sang/rời Xong, và khi đổi `reflectPref` hay cài đặt Không gian.

**AC:**
- [ ] Việc 90 phút bấm "Để sau" xuất hiện ở Tổng quan, Báo cáo tuần, huy hiệu Sidebar.
- [ ] Việc xong 31 ngày trước không xuất hiện.
- [ ] Đúc kết hoặc bỏ qua từ hàng chờ thì mục biến mất ở cả 3 nơi mà không cần tải lại trang.

---

## L4 — Chỉ số vòng lặp trong Báo cáo tuần

**Hiểu đơn giản:** cuối tuần nhìn thấy *"Tuần này xong 6 việc đáng rút kinh nghiệm, đã đúc kết 4 (67%); viết 5 bài học vào 3 ghi chú; tạo 4 việc từ ghi chú, xong 2"*.

Yêu cầu: FR-LOOP-11, QD-24.

`GET /reports/weekly` thêm khối `loop`. Tuần tính theo giờ VN, từ thứ Hai, giống báo cáo hiện có.

| Trường | Định nghĩa |
|---|---|
| `doneEligible` | Mục `TASK`/`EVENT` có `doneAt` trong tuần **và** đáng đúc kết (xét theo luật ở thời điểm xem, bỏ qua các dòng đúc kết) |
| `reflected` | Trong `doneEligible`: có ít nhất một dòng `kind ≠ SKIPPED` (bất kỳ lúc nào) |
| `skipped` | Trong `doneEligible`: chỉ có dòng `SKIPPED` |
| `pending` | `doneEligible − reflected − skipped` |
| `reflectionRate` | `doneEligible > 0 ? round(reflected / doneEligible × 100) : null` |
| `lessonsWritten` | Số dòng `reflections` `kind ≠ SKIPPED` tạo trong tuần (mọi mục) |
| `notesEnriched` | Số ghi chú khác nhau nhận các bài học đó |
| `spawnedCreated` | Số liên kết `SPAWNED_FROM` tạo trong tuần (mục mới không ở Thùng rác) |
| `spawnedDone` | Số Việc có `SPAWNED_FROM` và `completedAt` trong tuần |
| `topNotes` | Tối đa 3 ghi chú nhận nhiều bài học nhất trong tuần `{ id, title, lessons }` |
| `vsPreviousWeek.lessonsWritten` | Chênh lệch so với tuần trước |

Phần tính toán là hàm thuần `computeLoopStats(input)` trong `loop-metrics.ts`. Service chỉ nạp dữ liệu.

**AC:**
- [ ] Số liệu đúng với dữ liệu mẫu (02 §9) sau khi seed.
- [ ] Việc xong lúc 23:30 Chủ nhật (giờ VN) tính vào tuần đó; 00:30 thứ Hai tính vào tuần sau.
- [ ] Không có số đo nào kiểu "ghi chú không sinh việc".

---

## L5 — Ôn nhanh trước khi làm (Nhớ → Hành)

**Hiểu đơn giản:** việc "Chạy docker compose" hạn còn 2 ngày, và ghi chú gốc "Docker cơ bản" có 3 thẻ đến hạn ôn. Mở việc ra sẽ thấy: *"📚 Ôn nhanh 3 thẻ từ «Docker cơ bản» trước khi làm"* [Ôn ngay].

Yêu cầu: FR-LOOP-15.

- **Điều kiện** (tính trong `GET /loop/objects/:id` cho `TASK`): `status ∈ {TODO, IN_PROGRESS}`, `dueDate ≤ now + 3 ngày`, `noteIds = nguồn NOTE ∪ ghi chú liên kết`, và **có thẻ đến hạn** (`flashcards.due_at ≤ now`) thuộc các ghi chú đó.
- **Trả về:** `quickReview: { noteIds, dueCards, firstNoteTitle }`, hoặc `null`.
- **API học tập:** `GET /study/due?noteIds=<uuid>,<uuid>&limit=20` lọc thẻ theo ghi chú (tối đa 20 id, phải thuộc người dùng; id lạ bị bỏ qua).
- **Giao diện:** thẻ trong khối "Vòng Tri–Hành" của việc; [Ôn ngay] mở `ReviewSession` trong hộp thoại với `noteIds`. Ôn xong thì làm mới `quickReview`.
- Ưu tiên ôn theo ngữ cảnh ở trang Học tập **giữ nguyên** (đã nhận cả liên kết mới).

**AC:**
- [ ] Việc sắp hạn sinh từ ghi chú có thẻ đến hạn thì hiện thẻ "Ôn nhanh"; ôn hết thẻ thì thẻ biến mất.
- [ ] Việc hạn còn 10 ngày thì không hiện.

---

## L6 — Nhắc đúc kết bằng thông báo

Yêu cầu: FR-LOOP-12. Gắn vào bộ quét 5 phút **hiện có** của `NotificationsService`.

**`REFLECT_EVENT` — sau sự kiện:**
1. Ứng viên: `EVENT`, `ACTIVE`, đã kết thúc trong `(now − 12 giờ, now]`, chưa có dòng `reflections`. **Một truy vấn cho mọi người dùng**, sau đó nhóm theo người dùng.
2. Người dùng tắt `enableReflect` → bỏ. Đang trong giờ yên lặng → bỏ lượt này (12 giờ đủ để lượt sau gửi).
3. Đáng đúc kết (`evaluateReflection`) → tạo thông báo:
   - `title`: `Ghi lại điều rút ra?`
   - `message`: `Buổi «{title}» vừa kết thúc. Bạn rút ra được gì?`
   - `dedupeKey`: `reflect-event:<id>`; `data`: `{ action: 'reflect', objectId }`

**`REFLECT_WEEKLY` — tối Chủ nhật:**
1. Khi giờ VN là Chủ nhật và phút trong ngày ≥ 1200 (20:00): với mỗi người dùng bật `enableReflect` và không trong giờ yên lặng, đếm hàng chờ (L3).
2. Số đếm ≥ 1 → `title`: `Đúc kết tuần`; `message`: `Tuần này còn {n} mục chờ đúc kết. Dành 10 phút nhìn lại nhé.`; `dedupeKey`: `reflect-weekly:<thứ Hai YYYY-MM-DD>`; `data`: `{ action: 'open', href: '/reports#duc-ket' }`.

Hàm thuần: `isWeeklyReflectTime(now)` và `eventEndedAt(ev)` trong `notifications/rules.ts`.

**Bấm thông báo** (`NotificationItem.onOpen`): `data.action === 'reflect'` → `reflection.openFor(objectId, 'REMINDER')`; `data.action === 'open'` → `router.push(data.href)`. Loại khác giữ như cũ.

**AC:**
- [ ] Sự kiện 14:00–15:00 trong Không gian bật nhắc: sau 15:00 có đúng một thông báo; đúc kết xong thì thông báo tự đánh dấu đã đọc.
- [ ] Tối Chủ nhật có một thông báo "Đúc kết tuần" nếu hàng chờ khác rỗng; không lặp lại trong tuần.
- [ ] Tắt `enableReflect` thì không có hai loại thông báo này.

---

## L7 — Lăng kính Làm/Học và bản đồ vòng lặp

Yêu cầu: FR-LOOP-13, 14. Phần giao diện ở [05 §7–8](05_Giao_Dien.md).

**Backend — `GET /loop/badges?spaceId=<id>`:** với mọi mục `ACTIVE` trong Không gian, trả về

```ts
Record<objectId, { pending?: true; lessons?: number; applied?: { done: number; total: number } }>
```

- `pending` cho mục trải nghiệm có trạng thái `PENDING`.
- `lessons` và `applied` cho Ghi chú/Tài liệu, chỉ khi giá trị khác 0.

Trường rỗng thì bỏ khỏi đối tượng. Mục không có trường nào thì không có trong kết quả. Nạp theo lô, ≤ 6 truy vấn.

**Bản đồ:** API `GET /knowledge/graph` không đổi. Giao diện vẽ màu và chiều cạnh mới, lọc "Chỉ vòng Tri–Hành", và ẩn cạnh `auto` trùng cặp.

**AC:**
- [ ] Trang Không gian có `Tất cả | Làm | Học`; Kanban và Lịch bị tắt khi ở "Học".
- [ ] Thẻ Ghi chú ở lăng kính Học hiện `📚 n bài học` và `→ x/y đã áp dụng`; thẻ Việc ở Làm hiện chip `Chờ đúc kết`.
- [ ] Bản đồ hiện cạnh tím (Áp dụng) và xanh lá (Đúc kết) có mũi tên; bật "Chỉ vòng Tri–Hành" thì chỉ còn các nút có cạnh vòng lặp.

---

## L8 — Nhận diện, điều hướng, mẫu, dữ liệu mẫu

Yêu cầu: FR-LOOP-16, 17.

### L8.1 Nhận diện
`frontend/lib/brand.ts`:
```ts
export const APP_NAME = 'Tri Hành';
export const APP_TAGLINE = 'Biết để làm, làm để biết.';
export const APP_DESCRIPTION = 'Quản lý học tập và công việc cá nhân theo vòng Làm – Đúc kết – Ôn.';
```
Dùng ở: logo chữ trên Sidebar, trang đăng nhập/đăng ký (tiêu đề + khẩu hiệu), `metadata.title` trong `app/layout.tsx` (`"Tri Hành"`, trang con `"{Trang} · Tri Hành"`), email (người gửi hiển thị `Tri Hành`). Swagger: `title = 'Tri Hành API'`.

### L8.2 Điều hướng
Sidebar chia nhóm (chi tiết ở [05 §2](05_Giao_Dien.md)): **LÀM** · **HỌC** · **ĐÚC KẾT** · **KHÔNG GIAN** · (cuối) Lưu trữ, Thùng rác.

### L8.3 Mẫu Không gian
- Kiểu `SpaceTemplate` thêm `settings?: Partial<Record<SpaceToolKey, boolean>>`. Kiểu `TemplateItem` thêm `spawnedFrom?: string` (khoá của ghi chú nguồn trong mẫu) và `excerpt?: string`.
- `createFromTemplate` đặt `settings` và tạo liên kết `SPAWNED_FROM` trong **cùng transaction** với các mục.
- Mẫu có sẵn `course`, `project`, `freelance`: thêm `settings: { enableReflect: true }`.
- **Mẫu mới `skill` — "Học một kỹ năng mới"** (🎯, `#8b5cf6`):
  - Mô tả: `Ghi chú lộ trình → tạo việc từng bước → đúc kết sau mỗi bước. Mẹo: viết dòng "Câu hỏi :: Trả lời" trong ghi chú để tạo thẻ ôn.`
  - Mục tiêu: `Làm được một dự án nhỏ bằng kỹ năng mới`
  - `settings`: `{ enableKanban: true, enableCalendar: false, enableProgress: true, enableReflect: true }`
  - Ghi chú `roadmap` "Lộ trình":
    ```
    Mục tiêu: (viết mục tiêu của bạn)

    ## Lộ trình
    - [ ] Bước 1: Tìm hiểu tổng quan
    - [ ] Bước 2: Làm một bài tập nhỏ
    - [ ] Bước 3: Làm một dự án mini

    ## Ghi nhớ
    ```
  - Việc `s1`, `s2`, `s3`: tiêu đề bằng 3 dòng trên (bỏ `- [ ] `), `spawnedFrom: 'roadmap'`, `excerpt` là dòng tương ứng; ước lượng 60 / 120 / 240 phút; phụ thuộc `s2 → s1`, `s3 → s2`.

### L8.4 Dữ liệu mẫu
Theo [02 §9](02_Mo_Hinh_Du_Lieu.md#9-dữ-liệu-mẫu-minh-hoạ-prismaseedts-chạy-lại-nhiều-lần-vẫn-an-toàn).

### L8.5 Câu chữ khi trống (empty state)
- Hàng chờ trống: `Không có gì chờ đúc kết. Làm xong việc lớn, hệ thống sẽ hỏi bạn rút ra gì.`
- Khối "Áp dụng" trống: `Chưa có việc nào từ ghi chú này. Bôi đen một dòng rồi bấm «＋ Tạo việc» để biến kiến thức thành hành động.`
- Khối "Bài học" trống: `Chưa có bài học nào. Khi xong một việc sinh từ ghi chú này, bài học sẽ được ghi vào đây.`

**AC:**
- [ ] Tạo Không gian từ mẫu "Học một kỹ năng mới" thì có ghi chú lộ trình, 3 việc nối "Sinh từ" và phụ thuộc nối tiếp, `enableReflect` bật.
- [ ] Tên "Tri Hành" và khẩu hiệu hiện ở Sidebar, trang đăng nhập, tiêu đề tab.
