# 05 — Giao diện

> **Cập nhật 24/11 (QD-76, QD-78):** không còn ô mô tả; khối «Ghi chú» của việc, sự kiện, bộ thẻ có «＋ Ghi chú mới» và «Nối trên bản đồ». Chỗ nào dưới đây nói `description` của mục thì không còn áp dụng.

> Quy ước giữ như cũ (QD-16): CSS Modules + biến màu sáng/tối; không dùng `alert/confirm` (dùng `Dialog`, `ConfirmDialog`, `Toast`); dữ liệu máy chủ đi qua TanStack Query; không dùng `toISOString()` để hiển thị (`lib/datetime.ts`); dùng lại bộ `components/ui`.

---

## 1. Nhận diện

- `frontend/lib/brand.ts`: `APP_NAME`, `APP_TAGLINE`, `APP_DESCRIPTION` ([03 L8.1](03_Vong_Lap_Loi.md#l81-nhận-diện)).
- **Sidebar:** dòng logo `Tri Hành`, dòng nhỏ dưới (chữ `--text-muted`, 11px): `Biết để làm, làm để biết.` Thu gọn Sidebar thì chỉ hiện chữ `TH`.
- **Đăng nhập / đăng ký:** tiêu đề lớn `Tri Hành`, dòng phụ là khẩu hiệu, dưới đó `APP_DESCRIPTION`.
- **Tiêu đề tab:** `app/layout.tsx` đặt `metadata = { title: { default: 'Tri Hành', template: '%s · Tri Hành' }, description: APP_DESCRIPTION }`. Trang con đặt `title` riêng: `Báo cáo tuần`, `Học tập`…
- **Biến màu mới** (thêm vào `globals.css`, cả chế độ sáng và tối):

| Biến | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--loop-apply` | `#7c3aed` | `#a78bfa` | Áp dụng (Ghi chú → Việc): cạnh bản đồ, biểu tượng khối Áp dụng |
| `--loop-apply-subtle` | `#ede9fe` | `rgba(167,139,250,.15)` | Nền chip |
| `--loop-learn` | `#059669` | `#34d399` | Đúc kết (Việc → Ghi chú): cạnh bản đồ, nút Đúc kết |
| `--loop-learn-subtle` | `#d1fae5` | `rgba(52,211,153,.15)` | Nền chip |

Trạng thái "Chờ đúc kết" dùng `--warning` / `--warning-subtle` có sẵn.

---

## 2. Điều hướng

**Sidebar** (`components/layout/Sidebar.tsx`), chia nhóm có tiêu đề nhỏ (chữ in hoa, 11px, `--text-muted`):

```
Tri Hành
Biết để làm, làm để biết.

LÀM
  ◻ Tổng quan            /
  ◻ Kanban               /kanban
  ◻ Lịch trình           /calendar
  ◻ Hộp nhận             /inbox          (chuyển từ nhóm dưới cùng lên)
HỌC
  ◻ Học tập              /study
  ◻ Bản đồ tri thức      /graph
  ◻ Kho tri thức         /library        (A2 — chỉ hiện khi đã làm A2)
ĐÚC KẾT
  ◻ Báo cáo tuần   [3]   /reports        (huy hiệu = hàng chờ, L3)
  ◻ Nhật ký bài học      /reflections    (A3 — chỉ hiện khi đã làm A3)
KHÔNG GIAN  [+]
  … danh sách như cũ …
──────────
  ◻ Lưu trữ              /archive
  ◻ Thùng rác            /trash
```

- Huy hiệu: nền `--warning`, chữ trắng, tối đa `9+`, `aria-label="{n} mục chờ đúc kết"`. Ẩn khi 0 hoặc khi tài khoản tắt `enableReflect`.
- **MobileNav** giữ 5 mục như cũ (Tổng quan, Kanban, Lịch trình, Học tập, Hộp nhận). Báo cáo tuần vào qua menu tài khoản như hiện tại.

---

## 3. Component mới

| File | Vai trò |
|---|---|
| `lib/loop-api.ts` | Gọi các API ở [04](04_API.md); kiểu TypeScript khớp phản hồi |
| `lib/loop-text.ts` | `extractTaskTitle`, `normalizeExcerpt` (bản sao, giữ đồng bộ với backend) |
| `hooks/useLoop.ts` | `useLoopInfo(id)`, `usePendingReflections(params)`, `useCreateReflection()`, `useUndoReflection()`, `useSpawn()`, `useLoopBadges(spaceId)`, `useReflectionHistory(params)` — làm mới các khoá liên quan (§12) |
| `components/loop/ReflectionProvider.tsx` | Context toàn cục, gắn ở `app/(dashboard)/layout.tsx`. Hiển thị **một** `ReflectDialog` và các toast mời. |
| `components/loop/ReflectDialog.tsx` | Khung "Đúc kết nhanh" (§4) |
| `components/loop/ReflectToastOffer.tsx` | Toast "Xong «…» · Đúc kết?" (§5) |
| `components/loop/LoopSection.tsx` | Khối trong khung chi tiết: "Vòng Tri–Hành" cho mục trải nghiệm; "Áp dụng" + "Bài học" cho mục tri thức (§6) |
| `components/loop/SpawnDialog.tsx` | Hộp thoại "Tạo việc từ ghi chú" (§6.3) |
| `components/loop/QuickReviewCard.tsx` | Thẻ "Ôn nhanh trước khi làm" (L5) |
| `components/loop/PendingReflectionList.tsx` | Danh sách hàng chờ, dùng ở Tổng quan (gọn) và Báo cáo tuần (đầy đủ) |
| `components/loop/LoopReportCard.tsx` | Thẻ chỉ số vòng lặp trong Báo cáo tuần (§10) |
| `components/loop/LoopStateChip.tsx` | Chip trạng thái: Chờ đúc kết / Đã đúc kết · n / Đã bỏ qua |
| `components/loop/Loop.module.css` | Kiểu chung |

**API của `ReflectionProvider`:**
```ts
interface ReflectionApi {
  /** Mời đúc kết sau khi PATCH trả `reflection.prompt`. mode 'dialog' (mặc định) hoặc 'toast'. */
  offer(object: { id: string; title: string; type: ObjectType }, payload: ReflectionPrompt, mode?: 'dialog' | 'toast'): void;
  /** Mở khung đúc kết cho một mục bất kỳ (thủ công, hàng chờ, thông báo). Tự gọi GET /loop/objects/:id để lấy lý do và gợi ý. */
  openFor(objectId: string, source: 'PROMPT' | 'MANUAL' | 'QUEUE' | 'REMINDER'): void;
}
export const useReflection = () => useContext(ReflectionContext);
```
- Khung hỏi đang mở mà có lời mời mới thì lời mời mới tự chuyển thành **toast** (NFR-LOOP-02).
- **Nối vào luồng hoàn thành việc:** `useUpdateObject(options?: { reflectionMode?: 'dialog' | 'toast' | 'none' })`. Trong `onSuccess`, nếu `data.reflection?.prompt` thì gọi `offer(data, data.reflection, mode)`. Mặc định `'dialog'`. **Trang Kanban** dùng `useUpdateObject({ reflectionMode: 'toast' })`. Mọi nơi khác (Drawer, Tổng quan, Hộp nhận, trang Không gian, `TodayPlan`) giữ mặc định nên không phải sửa từng chỗ.

---

## 4. `ReflectDialog` — "Đúc kết nhanh"

```
┌─ Đúc kết nhanh ───────────────────────────────────────── ✕ ┐
│ ✅ Đã xong: Viết Dockerfile cho backend                     │
│ Vì sao hỏi: Sinh ra từ ghi chú «Docker cơ bản» · Việc lớn   │
│             (ước lượng 2 giờ)                                │
│                                                              │
│ Bạn rút ra được gì?                                          │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ Điều gì hiệu quả? Lần sau sẽ làm khác thế nào?            │ │
│ │                                                          │ │
│ └──────────────────────────────────────────────────────────┘ │
│ Mẹo: dòng "Câu hỏi :: Trả lời" sẽ thành thẻ ôn · gõ [[ để    │
│ liên kết                                       0 / 5.000     │
│ ☐ Chép ghi chép của việc vào bài học                        │
│                                                              │
│ Ghi vào:                                                     │
│ (•) Ghi chú gốc «Docker cơ bản»                             │
│ ( ) Ghi chú khác  [ Tìm ghi chú…                    ▾ ]      │
│ ( ) Ghi chú mới   [ Bài học: Viết Dockerfile cho backend ]   │
│                                                              │
│ [Bỏ qua]   [Để sau]                         [Lưu bài học ↵] │
└──────────────────────────────────────────────────────────────┘
```

| Phần | Hành vi |
|---|---|
| Dòng "Vì sao hỏi" | Tối đa 3 lý do, nối bằng ` · `. Mở thủ công mà mục không đáng đúc kết thì ẩn dòng này. |
| Ô bài học | Dùng lại `LinkTextarea` (có gợi ý `[[ ]]`), cao 5 dòng, tự giãn tới 12 dòng. **Gợi ý (placeholder) xoay vòng** 3 câu theo mô hình *What? So what? Now what?*: `Điều gì đã xảy ra, điều gì hiệu quả?` · `Vì sao? Điều đó có ý nghĩa gì?` · `Lần sau bạn sẽ làm khác thế nào?` |
| Bộ đếm | `n / 5.000`, chuyển màu `--danger` khi vượt |
| "Chép ghi chép của việc" | Chỉ hiện khi mục có `description`. Nhãn đổi theo loại: `…của việc` / `…của sự kiện` / `…của tài liệu`. |
| "Ghi vào" | Chọn sẵn theo `suggestion`. "Ghi chú gốc" chỉ hiện khi có nguồn là Ghi chú; có nhiều nguồn thì là ô chọn. "Ghi chú khác" là ô tìm (gọi `GET /objects?type=NOTE&lifecycle=ACTIVE&search=…&limit=10`, chờ 250 ms sau khi gõ). "Ghi chú mới" có ô tiêu đề điền sẵn. |
| **Lưu bài học** (Ctrl/⌘ + Enter) | Khoá khi ô trống hoặc vượt giới hạn. Đang gửi thì hiện quay tròn và khoá các nút. Thành công → đóng + toast (03 L1.7). Lỗi → giữ nguyên nội dung, hiện `message` của máy chủ dưới ô. |
| **Bỏ qua** | Gửi `SKIPPED` → đóng + toast có Hoàn tác |
| **Để sau** / ✕ / Esc / bấm nền | Đóng, không gọi API; toast `Đã để sau — xem lại trong Báo cáo tuần` (chỉ khi mở từ khung hỏi tự động) |
| Bản nháp | Lưu nháp theo `objectId` vào `sessionStorage` (bọc `try/catch`); mở lại cùng mục thì điền lại; lưu thành công thì xoá |
| Điện thoại (< 640px) | Thành tấm toàn màn hình; các nút dính ở đáy |
| Truy cập | Bẫy focus của `Dialog` có sẵn; focus vào ô bài học khi mở; các lựa chọn "Ghi vào" là `radiogroup` có `aria-label` |

**Toast sau khi lưu:** `Đã ghi bài học vào «Docker cơ bản» · +1 thẻ ôn` với hai nút **Hoàn tác** (gọi undo; thành công thì toast `Đã hoàn tác`, lỗi 409 thì hiện `message`) và **Mở ghi chú**. Nút Mở ghi chú mở Drawer của ghi chú qua cơ chế mở mục sẵn có của trang; trang nào không có Drawer thì chuyển tới `/?open=<id>`.

---

## 5. Toast mời đúc kết (Kanban)

```
┌──────────────────────────────────────────────────────┐
│ ✅ Xong «Viết Dockerfile cho backend»                 │
│    Rút kinh nghiệm luôn?        [Đúc kết]  [Bỏ qua]  │
└──────────────────────────────────────────────────────┘
```
- Tự ẩn sau **8 giây**; ẩn thì mục vẫn trong hàng chờ.
- **Đúc kết** → `openFor(id, 'PROMPT')`. **Bỏ qua** → `SKIPPED` với `source = PROMPT`.
- Tối đa 3 toast mời cùng lúc; có thêm thì gộp thành `Có {n} việc vừa xong chờ đúc kết — Xem` (mở `/reports#duc-ket`).

---

## 6. Khung chi tiết (`ObjectDetailDrawer`)

### 6.1 Mục trải nghiệm (Việc, Sự kiện, Tài liệu) — khối "Vòng Tri–Hành"
Đặt **ngay dưới khối "Kế hoạch"** (Việc) hoặc dưới phần thời gian (Sự kiện), và trên phần mô tả.

```
VÒNG TRI–HÀNH                                   [Chờ đúc kết]
↳ Sinh từ  📝 Docker cơ bản  — "Viết Dockerfile cho backend"
📚 Ôn nhanh 3 thẻ từ «Docker cơ bản» trước khi làm   [Ôn ngay]   (L5, chỉ khi có)
Bài học (1)
  • 31/10 → Docker cơ bản: "Base image node:20-alpine nhẹ hơn…"
[＋ Đúc kết]                Nhắc đúc kết khi xong: [Tự động ▾]
```

- Không có nguồn, chưa có bài học, trạng thái `NOT_YET`/`NOT_NEEDED`: khối thu gọn còn một dòng `[＋ Đúc kết]` và ô chọn "Nhắc đúc kết".
- Ô chọn "Nhắc đúc kết khi xong" (chỉ Việc/Sự kiện): `Tự động` / `Luôn hỏi` / `Không hỏi`. Đổi là lưu ngay (`PATCH` chỉ gửi `reflectPref`). Tooltip cho `Tự động`: `Hỏi khi việc lớn, có việc con, sinh từ ghi chú, liên kết ghi chú, hoặc Không gian bật nhắc.`
- `[＋ Đúc kết]` → `openFor(id, 'MANUAL')`. Đã đúc kết thì nhãn thành `[＋ Đúc kết thêm]`.
- Bấm tên ghi chú (nguồn hoặc bài học) → mở ghi chú đó trong Drawer, dùng cơ chế chuyển mục đang có của phần Liên kết.

### 6.2 Mục tri thức (Ghi chú, Tài liệu) — khối "Áp dụng" và "Bài học"
Đặt **dưới phần mô tả và thẻ ôn** (`NoteCards`).

```
ÁP DỤNG                                       Đã áp dụng 2/3
▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░
  ✓ Cài Docker Desktop                — "Cài Docker Desktop"
  ✓ Viết Dockerfile cho backend       — "Viết Dockerfile cho backend"
  ○ Chạy cả hệ thống bằng docker compose · hạn 02/11
[＋ Tạo việc từ ghi chú]

BÀI HỌC (2) · rút ra từ
  ✓ Cài Docker Desktop (1)   ✓ Viết Dockerfile cho backend (1)
```
- Biểu tượng trạng thái: `✓` Xong, `◐` Đang làm, `○` Cần làm, `✕` Huỷ (mờ, không tính tiến độ), `📅` Sự kiện (✓ nếu đã qua).
- Tài liệu dùng cùng khối, nhãn nút `＋ Tạo việc từ tài liệu`.

### 6.3 `SpawnDialog` — "Tạo việc từ ghi chú"
Mở từ nút trên thanh công cụ ô soạn (lấy đoạn chọn hoặc dòng có con trỏ) hoặc từ khối Áp dụng (không có đoạn trích).

```
┌─ Tạo việc từ «Docker cơ bản» ─────────────────────── ✕ ┐
│ Đoạn gốc: "- [ ] Viết Dockerfile cho backend"   (mờ)    │
│ Loại:     (•) Việc   ( ) Sự kiện                         │
│ Tên:      [ Viết Dockerfile cho backend               ]  │
│ Hạn chót: [ 03/11/2026 10:00 ]  Ưu tiên: [Trung bình ▾]  │
│ Ước lượng:[ 120 ] phút                                   │
│ Không gian: [Học Docker ✕] [+]                           │
│ Nhắc đúc kết khi xong: [Tự động ▾]                       │
│                                    [Huỷ]  [Tạo việc ↵]  │
└──────────────────────────────────────────────────────────┘
```
- Chọn "Sự kiện" thì ô hạn chót đổi thành bắt đầu/kết thúc (bắt buộc bắt đầu).
- Thành công: toast `Đã tạo việc «…» từ ghi chú` + nút **Mở**; khối Áp dụng tự cập nhật.
- **Nút trên thanh công cụ** ô soạn của Ghi chú: biểu tượng `ListPlus` (lucide), nhãn `＋ Tạo việc`, `title="Tạo việc từ đoạn đang chọn (hoặc dòng hiện tại)"`. `LinkTextarea` cần thêm `ref` lấy `selectionStart`/`selectionEnd`.

### 6.4 Menu `…` của khung chi tiết
Đưa "Chuyển loại" vào đây với nhãn `Đổi loại mục này`. Hộp xác nhận đổi Ghi chú → Việc có thêm dòng `Muốn giữ ghi chú? Hãy dùng «＋ Tạo việc từ ghi chú».`

---

## 7. Trang Không gian — lăng kính Làm / Học

Thay nhóm nút `Tất cả | Task | Note` bằng:
```
[ Tất cả (24) ] [ Làm (15) ] [ Học (9) ]
```
- `Làm` = Việc + Sự kiện; `Học` = Ghi chú + Tài liệu. Bộ lọc trạng thái chỉ hiện ở `Tất cả` và `Làm`.
- Ở `Học`: nút Kanban và Lịch bị **mờ, không bấm được** (`title="Chỉ dùng cho Làm"`); đang ở Kanban/Lịch mà chuyển sang Học thì tự về kiểu xem lưới.
- Nhớ lăng kính theo Không gian trong `localStorage` (`space-lens:<id>`, bọc `try/catch`).
- **Thẻ ở lăng kính Học** (kiểu lưới): tiêu đề, 2 dòng đầu nội dung (đã bỏ ký hiệu Markdown), chip `📚 {n} bài học` (`--loop-learn-subtle`) và `→ {done}/{total} đã áp dụng` (`--loop-apply-subtle`) lấy từ `GET /loop/badges`.
- **Thẻ ở lăng kính Làm/Tất cả:** thêm chip `Chờ đúc kết` cho mục có `pending`.

---

## 8. Bản đồ tri thức (`GraphView`)

| Loại cạnh | Vẽ |
|---|---|
| `SPAWNED_FROM` | Màu `--loop-apply`, dày 2, **mũi tên từ nguồn (Ghi chú) sang Việc**, tức vẽ từ `toObjectId` sang `fromObjectId` |
| `LEARNED_FROM` | Màu `--loop-learn`, dày 2, **mũi tên từ Việc sang Ghi chú**, tức vẽ từ `toObjectId` sang `fromObjectId` |
| Các loại cũ | Giữ nguyên |

- **Chú giải** (góc dưới trái): `── Áp dụng (ghi chú → việc)` tím · `── Đúc kết (việc → ghi chú)` xanh lá · các loại cũ.
- **Công tắc** `Chỉ vòng Tri–Hành`: chỉ giữ cạnh hai loại mới và các nút có ít nhất một cạnh đó, rồi chạy lại `fitView`.
- **Khử trùng:** nếu một cặp nút (không xét chiều) vừa có cạnh `RELATES_TO auto` vừa có cạnh vòng lặp thì ẩn cạnh `auto`.
- Cần `<marker>` mũi tên riêng cho từng màu (`#arrow-apply`, `#arrow-learn`).

---

## 9. Tổng quan (`app/(dashboard)/page.tsx`)

Dưới thẻ "Hôm nay làm gì?" thêm thẻ **"Chờ đúc kết"** (ẩn khi 0):
```
🎓 Chờ đúc kết (4)                               Xem tất cả →
  Viết Dockerfile cho backend · xong hôm qua     [Đúc kết]
  Họp GVHD · hôm qua 15:00                       [Đúc kết]
  Sửa lỗi build backend · 29/10                  [Đúc kết]
```
"Xem tất cả" dẫn tới `/reports#duc-ket`.

Trang Tổng quan đọc thêm tham số `?open=<id>` (và `&reflect=1`) để mở khung chi tiết của mục (và khung đúc kết). Đây là đường dẫn dự phòng cho các trang không có khung chi tiết riêng và cho thông báo đẩy (B2).

---

## 10. Báo cáo tuần (`app/(dashboard)/reports/page.tsx`)

Thêm 3 khối dưới các khối cũ:

**a) `LoopReportCard` — "Vòng Tri–Hành tuần này"**
```
┌ Vòng Tri–Hành tuần này ───────────────────────────────────┐
│   ◔ 67%            Đúc kết 4/6 việc đáng rút kinh nghiệm   │
│  tỉ lệ đúc kết     (1 bỏ qua · 1 đang chờ)                 │
│                                                            │
│  📚 5 bài học → 3 ghi chú     ↗ +3 so với tuần trước       │
│  → 4 việc tạo từ ghi chú · 2 đã xong                       │
│  Ghi chú lớn lên nhiều nhất: Docker cơ bản (3), NestJS (2) │
└────────────────────────────────────────────────────────────┘
```
Vòng tròn tiến độ là SVG tự vẽ, màu `--loop-learn`. `reflectionRate` là `null` thì hiện `—` và câu `Chưa có việc nào cần đúc kết tuần này`.

**b) "Đúc kết tuần"** (`id="duc-ket"`): `PendingReflectionList` đầy đủ, phân trang 20. Đầu khối có câu: `Dành 10 phút nhìn lại: việc nào dạy bạn điều gì?`

**c) "Bài học tuần này":** danh sách từ `GET /loop/reflections?from&to` của tuần đang xem. Mỗi dòng: ngày, `Từ việc «…» → «ghi chú»`, nội dung hiển thị qua `MarkdownView`, cắt 4 dòng, có nút "Xem thêm".

---

## 11. Cài đặt

- **`NotificationSettingsCard`:** thêm công tắc `Nhắc đúc kết` với dòng phụ `Hỏi "Bạn rút ra gì?" khi xong việc lớn, nhắc sau buổi học/họp và tối Chủ nhật.`
- **`SpaceSettingsDialog`:** thêm `{ key: 'enableReflect', label: 'Nhắc đúc kết', hint: 'Mọi việc và sự kiện trong Không gian này sẽ được hỏi "Bạn rút ra gì?" khi xong' }`. Chú ý: giá trị mặc định là **tắt** (`reflectEnabled()`), khác các công tắc cũ.
- **`CreateSpaceModal`:** mẫu `Học một kỹ năng mới` xuất hiện trong danh sách mẫu.

---

## 12. Làm mới dữ liệu (TanStack Query)

| Sự kiện | Khoá cần làm mới |
|---|---|
| Tạo / hoàn tác đúc kết | `['loop','pending']`, `['loop','object', objectId]`, `['loop','object', noteId]`, `['objects', noteId]`, `['study']`, `['reports']`, `['loop','badges']`, `['loop','history']`, `['knowledge','graph']`, `['notifications']` |
| Tạo việc từ ghi chú | `['objects']`, `['loop','object', sourceId]`, `['loop','badges']`, `['knowledge','graph']`, `['views']` |
| Việc chuyển vào/ra trạng thái Xong; đổi `reflectPref` | `['loop','pending']`, `['loop','object', id]`, `['loop','badges']` |
| Đổi cài đặt Không gian / thông báo | `['loop','pending']`, `['loop','badges']` |

Dùng đúng tên khoá cũ đang có trong `hooks/` cho `objects`, `study`, `reports`, `views`, `knowledge`.

---

## 13. Câu chữ (tập trung một chỗ để sửa nhanh)

| Khoá | Câu |
|---|---|
| `dialog.title` | `Đúc kết nhanh` |
| `dialog.done` | `Đã xong: {title}` |
| `dialog.why` | `Vì sao hỏi:` |
| `dialog.question` | `Bạn rút ra được gì?` |
| `dialog.hint` | `Mẹo: dòng "Câu hỏi :: Trả lời" sẽ thành thẻ ôn · gõ [[ để liên kết` |
| `dialog.includeNotes` | `Chép ghi chép của {việc/sự kiện/tài liệu} vào bài học` |
| `dialog.target` | `Ghi vào:` · `Ghi chú gốc «{t}»` · `Ghi chú khác` · `Ghi chú mới` |
| `dialog.save` / `skip` / `later` | `Lưu bài học` / `Bỏ qua` / `Để sau` |
| `toast.saved` | `Đã ghi bài học vào «{note}»` (+ ` · +{n} thẻ ôn`) |
| `toast.skipped` | `Đã bỏ qua — sẽ không hỏi lại việc này` |
| `toast.later` | `Đã để sau — xem lại trong Báo cáo tuần` |
| `toast.offer` | `Xong «{title}»` / `Rút kinh nghiệm luôn?` |
| `toast.spawned` | `Đã tạo việc «{title}» từ ghi chú` |
| `chip.pending` / `reflected` / `skipped` | `Chờ đúc kết` / `Đã đúc kết · {n} bài học` / `Đã bỏ qua` |
| `section.loop` / `apply` / `lessons` | `Vòng Tri–Hành` / `Áp dụng` / `Bài học` |
| `apply.progress` | `Đã áp dụng {done}/{total}` |
| `pref.label` | `Nhắc đúc kết khi xong` · `Tự động` · `Luôn hỏi` · `Không hỏi` |
| `lens` | `Tất cả` · `Làm` · `Học` |
| `graph.loopOnly` | `Chỉ vòng Tri–Hành` |
| Câu khi trống | Như [03 L8.5](03_Vong_Lap_Loi.md#l85-câu-chữ-khi-trống-empty-state) |

---

## 14. Điện thoại và truy cập

- Mọi hộp thoại mới thành tấm toàn màn hình khi rộng < 640px; nút chính dính ở đáy, chừa `env(safe-area-inset-bottom)`.
- Lăng kính trên điện thoại cuộn ngang được.
- Màu luôn đi kèm chữ hoặc biểu tượng (chip có chữ; cạnh bản đồ có chú giải).
- Mọi nút chỉ có biểu tượng phải có `aria-label`.
