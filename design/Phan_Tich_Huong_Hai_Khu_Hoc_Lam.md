# Phân tích hướng "Hai module Học và Làm"

> Ngày: 02/11/2026 · Bản 3, thêm phân tích bên trong từng module · **Chưa sửa mã**
> **Đang cân nhắc hướng khác, chưa chốt:** xem [So_Sanh_Cac_Huong_To_Chuc.md](So_Sanh_Cac_Huong_To_Chuc.md).

---

## 1. Tóm tắt

**Đã chốt:**
- Hai khu chia theo mục đích, chung một bảng dữ liệu.
- Hai khu tên là Học và Làm.
- Khu Học làm đầy đủ, gồm cả thời khoá biểu và điểm số.
- Mỗi bên có một ngăn riêng nhận đồ từ bên kia (mục 3).

**Tạm theo, có thể đổi sau:**
- Tổ chức mã thành 2 module chính, 1 phần chung, 1 cầu nối (mục 5).
- Tên "Môn học" và "Dự án" thay cho "Không gian" (mục 4).

**Sửa so với bản 2** (phát hiện khi phân tích sâu hơn):
- Tạo việc từ ghi chú **ở ngay tại chỗ** giữ nguyên như cũ; chỉ khi đẩy sang khu kia mới vào ngăn (mục 9).
- Điểm gắn với **thành phần điểm của môn**, không gắn với từng mục (mục 6).
- Bớt `kind` còn 3 giá trị (mục 10).
- Tạo sẵn buổi học kéo theo 3 việc phải xử lý: đúc kết, nhắc lịch, tìm kiếm (mục 6).

**Menu của hai khu:**

```text
Khu Học                 Khu Làm
  Hôm nay                 Hôm nay
  Môn học                 Việc
  Học cho công việc       Dự án
  Ghi chú                 Làm từ việc học
  Ôn tập                  Lịch
  Lịch học                Báo cáo tuần
```

Nút chuyển `[ Học | Làm ]` nằm ở đầu menu trái. Mỗi khu nhớ trang đang xem, mở app thì vào khu dùng lần cuối.

---

## 2. Chia theo mục đích, và đặt vào đâu khi phân vân

Mỗi khu là một mảng của cuộc sống và **có đủ Việc, Ghi chú, Sự kiện, Tài liệu**.

**Quy tắc đặt:**
- Phục vụ việc học một môn hay một kỹ năng: **Học**. Ví dụ bài tập, đọc giáo trình, họp nhóm môn học.
- Phục vụ công việc, dự án, hoặc việc đời sống: **Làm**. Ví dụ việc freelance, họp khách hàng, đi khám răng.
- Học được rồi đem áp dụng thật: đẩy sang "Làm từ việc học".
- Đang làm mà thiếu kiến thức: đẩy sang "Học cho công việc".
- Phân vân thì cứ tạo ở khu đang đứng, sai thì "Chuyển sang khu kia". Không bắt nghĩ lâu khi tạo.

**Trường hợp khó nhất: Đồ án tốt nghiệp**, vì nó vừa học vừa làm.
- Đề xuất: tạo Dự án bên Làm, vì chủ yếu là việc, mốc, hạn. Kiến thức cần học thì đẩy sang Học.
- Muốn theo dõi điểm thì tạo thêm một môn cùng tên bên Học.
- Đây là điểm yếu thật của việc mỗi thư mục thuộc một khu. Mình chấp nhận vì đổi lại mỗi khu rõ ràng, và trường hợp này không nhiều.

---

## 3. Ngăn riêng ở mỗi bên

- Bên Học có ngăn **"Học cho công việc"**: những thứ cần học vì công việc.
- Bên Làm có ngăn **"Làm từ việc học"**: những việc để áp dụng điều đã học.
- Đẩy từ bên kia sang thì vào ngăn. Khi tạo mới cũng chọn được ngăn.

**Vì sao tốt:** biết ngay đồ đẩy sang nằm đâu, môn và dự án không bị lẫn, giao diện bớt một khung, và đếm được để đưa vào báo cáo.

**Mục trong ngăn vẫn xếp thêm được vào Môn hoặc Dự án**, vì một mục đã nằm được ở nhiều thư mục (`space_objects`).

**Cách làm: ngăn là một thư mục thật có đánh dấu riêng, không phải bộ lọc.**
- Trang thư mục đã có sẵn; `TaskList`, `KanbanScreen`, `LibraryScreen` đều nhận `spaceId`, nên trang ngăn gần như không phải viết mới.
- Bộ lọc theo liên kết thì không tạo mới trực tiếp được, vì mục tạo tay không có liên kết nguồn.
- Mỗi người có đúng 1 ngăn mỗi bên, tự tạo khi cần lần đầu. Không xoá, đổi tên hay chia sẻ được.
- Mục đẩy sang có chip nguồn, ví dụ "Để làm: Viết module Space". Mục tạo tay thì không có.

**Kéo theo:** bỏ khung Cầu nối ở thanh phải. "Chờ đúc kết" về Hôm nay của từng khu.

---

## 4. "Không gian" để ở đâu

Bạn gợi ý câu này tuỳ vào thiết kế bên trong module, nên mình phân tích dựa trên mục 6 và 7. **Chưa cần chốt ngay, vì thiết kế không phụ thuộc vào cái tên.**

**Hiện Không gian đang làm gì:** gom mục, mục tiêu, hạn, tiến độ, bật tắt công cụ, nhóm (thành viên, lời mời, hoạt động), link chia sẻ, mẫu khởi tạo, lọc ở bảng và thư viện. Trong mã: 316 chỗ ở 13 module, 24 trong 106 endpoint. Chữ "Không gian" hiện 142 lần trong 38 tệp giao diện.

**Bốn cách, xét từng cách:**

**A. Thêm khu thứ 3 "Không gian" cạnh Học và Làm.** Không chọn lúc này.
- Nếu nó chứa Môn và Dự án: muốn xem môn phải rời khu Học, mất đúng sự tập trung đang cần.
- Nếu nó chứa thứ khác như sở thích, đời sống: nằm ngoài đề tài, và mỗi lần tạo lại thêm một câu hỏi "để đâu". Việc đời sống đã vào được khu Làm.
- Nếu nó là nơi xem chung cả hai: một mục có 3 đường vào, quay lại đúng cái rối cũ.

**B. Bỏ hẳn khái niệm.** Không chọn.
- Mất trang môn, trang dự án, tiến độ, nhóm, chia sẻ. Bài tập không còn thuộc môn nào.
- Chính Môn và Dự án là trung tâm của hai module.

**C. Để bên trong 2 module, mỗi bên một tên.** Mình khuyên cách này.
- Môn học và Dự án giống nhau phần lớn: tên, mục tiêu, hạn, tiến độ, việc, ghi chú, lịch, thành viên, lưu trữ.
- Chỉ khác ở phần thêm: môn có mã, giảng viên, tín chỉ, điểm, thẻ ôn; dự án có mốc và bảng.
- Trong mã: một bảng `spaces` ở phần chung, phần thêm ở từng module. Trên giao diện không còn chữ "Không gian".
- Vẫn tự do như QD-03: mọi trường không bắt buộc, đặt tên gì cũng được, tự học thì bỏ trống phần trường lớp.

**D. Để bên trong 2 module, giữ chữ "Không gian" cho cả hai.** Được, nhưng kém hơn C: chữ này trừu tượng, và bạn từng dùng "không gian" để gọi chính hai khu nên dễ nhầm.

**Về tên gọi:**
- Trên giao diện dùng **Học** và **Làm**, trong báo cáo dùng **Học tập** và **Công việc**. "Làm" rộng hơn "Công việc" nên chứa được việc đời sống.
- "Môn học" và "Dự án" chỉ là tạm. Sau bước dọn, các chữ này nằm trong một tệp cấu hình (`lib/areas.ts`), đổi lúc nào cũng được.

**Cửa để mở:** nếu sau này thật sự cần khu thứ 3, chỉ cần thêm một giá trị `Area` và một cấu hình menu. Thiết kế không chặn việc đó.

---

## 5. Tách 2 module

**2 module chính đứng trên 1 phần chung, nối nhau qua 1 lớp cầu nối.** Người dùng và báo cáo thấy 2 module.

**Số đo thật của backend** (9.432 dòng không tính test, 21 bảng):
- **Phần chung:** 5.846 dòng (62%), 18 bảng.
- **Cầu nối:** 1.979 dòng (21%), 1 bảng.
- **Module Học:** 807 dòng (9%), 2 bảng.
- **Module Làm:** 800 dòng (8%), chưa có bảng riêng.

Nghĩa là không thể chia hết mã thành hai nửa, và ranh giới đã có sẵn: `study`, `knowledge` (Học) và `planning` (Làm) hiện không import nhau.

**Bốn phần gồm những gì:**
- **Phần chung:** `auth`, `account`, `admin`, `object`, `space`, `relation`, `attachments`, `notifications`, `collab`, `ai`, `push`, `share`, `mail`, `recurrence`, `view`, `calendar`, `common`, `prisma`.
- **Module Học:** `study`, `knowledge`, `import`. Thêm mới: `courses`, `grades`, `timetable`.
- **Module Làm:** `planning`. Thêm mới: mốc dự án.
- **Cầu nối:** `loop`, `reports`. Thêm mới: `transfers`.

`quick-add` đang ở `planning` nên chuyển xuống phần chung, vì ＋ Thêm dùng ở cả hai khu.

**Luật phụ thuộc:**
- Phần chung không biết gì về các phần trên.
- Học và Làm chỉ dùng Phần chung, **không gọi thẳng nhau**.
- Cầu nối được dùng cả ba, là nơi duy nhất biết về hai khu cùng lúc.
- Thêm một test tự quét `import` để giữ luật này.

**Hiện có 9 chỗ gọi ngược, phải sửa (khoảng 1 ngày):**

Hàm thuần, chuyển xuống phần chung:
1. `objects.service.ts:15` dùng `syncChecklistLine`.
2. `relations.service.ts:5` dùng `wouldCreateCycle`.
3. `share.service.ts:5` dùng `stripLessonSection`.
4. `notifications.service.ts:11` và `rules.ts:3` dùng hằng số trong `loop/constants`.

Chuyển chỗ một phần logic:
5. `objects.service.ts:7` gọi `KnowledgeService.syncMentions`, chuyển sang `relation`.

Đảo chiều, để phần chung phát sự kiện và phần trên tự lắng nghe:
6. `objects.service.ts:10` gọi `promptFor` khi xong việc.
7. `objects.service.ts:16` dùng `parseCards`, và `autoAddCards` ghi thẳng vào bảng thẻ ôn.
8. `notifications.service.ts:8` dùng `ReflectionContextService` để nhắc đúc kết.
9. `ai.service.ts:4` gọi `ReportsService`. Phần AI tóm tắt báo cáo chuyển lên phía `reports`.

**Cấu trúc thư mục:**

```text
backend/src/
  core/     object, space, relation, notifications, collab, auth, ...
  study/    flashcards, knowledge, import, courses, grades, timetable
  work/     planning, milestones
  bridge/   loop, reports, transfers

frontend/
  app/(dashboard)/study/...   các trang khu Học
  app/(dashboard)/work/...    các trang khu Làm
  lib/areas.ts                menu, tên gọi, màu của từng khu
```

**Không nên làm:** tách thành 2 ứng dụng, 2 backend hay 2 CSDL; để mỗi module tự viết logic Việc và Ghi chú riêng; chép đôi màn hình.

---

## 6. Bên trong Module Học

**Khái niệm:** Môn học chứa Buổi học, Việc, Thi, Ghi chú, Tài liệu, Thẻ ôn, Điểm. Học kỳ chỉ là một nhãn trên môn. Môn ở trường và tự học là cùng một khái niệm; tự học bỏ trống phần trường lớp và tắt tab Điểm.

**Các màn hình:**
- **Hôm nay:** lịch học hôm nay, thẻ đến hạn, sắp tới (bài tập, đếm ngược thi), mục "Học cho công việc", chờ đúc kết. Một dòng nhắc bên Làm.
- **Môn học:** danh sách môn, gom theo học kỳ. Mới, nhẹ.
- **Trang môn:** Tổng quan, Việc, Ghi chú, Lịch, Điểm, Thẻ ôn. Dùng lại trang thư mục hiện có (`TABS` đã là một mảng), thêm 3 tab mới. Tab bật tắt theo QD-03, thêm khoá vào `SPACE_TOOL_KEYS`.
- **Học cho công việc:** ngăn riêng, dùng lại trang thư mục.
- **Ghi chú:** kho ghi chú, bản đồ, nhật ký bài học. Đã có, gom lại.
- **Ôn tập:** phiên ôn, chuỗi ngày, ôn theo môn.
- **Lịch học:** thời khoá biểu, lịch thi. Dùng lại `WeeklyCalendar`, thêm form tạo lịch.

**Điểm: sửa so với bản 2.**
- Đời thật điểm chia theo thành phần: chuyên cần 10%, giữa kỳ 30%, cuối kỳ 60%. Có thành phần không ứng với mục nào, như chuyên cần.
- Vì vậy điểm gắn với môn, còn gắn với bài tập hay kỳ thi là tùy chọn.
- Tiện ích nhỏ mà đáng giá: **"Để đạt 8,0 cần 8,1 điểm cuối kỳ"**, tính được ngay từ các thành phần đã có điểm.
- Điểm trung bình theo học kỳ tính theo tín chỉ, thang 10. Không quy đổi thang 4 vì mỗi trường một khác.

**Lịch học: tạo sẵn từng buổi.**
- Chọn thứ, giờ, từ ngày đến ngày thì tạo sẵn mỗi buổi là một Sự kiện thật, `kind = CLASS`, cùng `series_id`. Ngày tính bằng `nextOccurrence` đã có. Tối đa 40 buổi mỗi lần.
- Lịch, xuất `.ics`, gắn ghi chú cho từng buổi chạy luôn. Nghỉ một buổi thì xoá buổi đó.
- Trên mỗi buổi có nút "Ghi chú buổi này": đi học, ghi chú, tạo thẻ, ôn.

**Ba việc phải xử lý khi tạo sẵn buổi học** (nếu quên sẽ gây phiền ngay):
1. **Đúc kết:** sự kiện đã kết thúc trong thư mục bật nhắc đúc kết sẽ vào hàng chờ (`reflection-context.service.ts:190`), và mẫu môn học đang bật. Mỗi buổi học sẽ thành một mục chờ đúc kết. Phải chặn: `kind = CLASS` không tự đúc kết.
2. **Nhắc lịch:** `notifications.service.ts:271` nhắc mọi sự kiện, mặc định trước 1 ngày. Buổi học lặp hằng tuần không nên vậy. `kind = CLASS` mặc định không nhắc, có công tắc trong Cài đặt.
3. **Tìm kiếm:** `CommandPalette` trả mọi mục khớp, nên 15 buổi cùng tên sẽ làm ngập kết quả. Gộp theo `series_id`.

**Ôn trước thi:** Hôm nay hiện "Còn 5 ngày tới thi Toán rời rạc, 23 thẻ chưa thuộc" kèm nút ôn môn này. `GET study/due` cần thêm `spaceId` (hiện chỉ có `noteIds`).

**Luồng chính:**
- Đầu kỳ: tạo môn, nhập thời khoá biểu, nhập thành phần điểm.
- Trong tuần: xem Hôm nay, đi học, ghi chú buổi học, tạo thẻ, ôn.
- Trước thi: đếm ngược, ôn theo môn.
- Cuối kỳ: nhập điểm, xem điểm trung bình, lưu trữ môn.

---

## 7. Bên trong Module Làm

**Khái niệm:** Dự án chứa Mốc, Việc (có việc con, phụ thuộc), Sự kiện, Ghi chú, Tài liệu, Thành viên. Việc lẻ nằm ở "Chưa xếp".

**Các màn hình:**
- **Hôm nay:** kế hoạch hôm nay, lịch hôm nay, chờ đúc kết, việc được giao, lời mời, mục "Làm từ việc học". Một dòng nhắc bên Học. Hầu hết các khối đã có trong `TodayScreen`, chỉ tách ra và lọc theo khu.
- **Việc:** danh sách, bảng, lịch. Đã có.
- **Dự án:** danh sách dự án. Mới, nhẹ.
- **Trang dự án:** Tổng quan, Việc, Ghi chú, Lịch, Hoạt động. Đã có, thêm khối mốc.
- **Làm từ việc học:** ngăn riêng.
- **Lịch:** lịch tuần, gợi ý xếp lịch, lớp mờ của bên Học.
- **Báo cáo tuần:** đã có, thêm dòng cân bằng thời gian Học và Làm, số mục đã đẩy.

**Mốc không cần bảng mới:**
- Mốc là Việc có `kind = MILESTONE`. Việc thuộc mốc nối bằng `PARENT_OF` đã có, vốn đã chặn vòng và mỗi việc chỉ có một cha (`relations.service.ts:53`).
- Tiến độ mốc là số việc con đã xong.
- Mốc không hiện trong "Việc nên làm" và bảng Kanban.

**Luồng chính:** thu nhận việc, xếp lịch, làm với đồng hồ tập trung, xong và đúc kết, xem báo cáo tuần.

**Nhận xét:** khu Làm gần như đã có đủ. Phần lớn việc mới nằm ở khu Học và ở phần đẩy qua lại.

---

## 8. Phần chung

**＋ Thêm** đã là một hộp thoại dùng chung (`CaptureProvider.tsx`). Chỉ đổi theo khu:
- Loại mặc định: bên Học là Ghi chú, bên Làm là Việc.
- Ô chọn thư mục chỉ hiện thư mục của khu đó, ngăn riêng đứng đầu.
- Thêm nhanh bằng câu thường chỉ nhận tên thư mục cùng khu.

**Khung chi tiết mục** dùng chung, thêm nhãn khu, chip nguồn và các nút đẩy (mục 9).

**Giữ hai khu nối với nhau:**
- **Lịch:** khu này hiện mờ lịch khu kia, có nút tắt. Gợi ý xếp lịch tính cả hai khu.
- **Hôm nay:** có đúng một dòng nhắc khu kia.
- **Tìm kiếm:** kết quả của khu đang đứng lên trước, khu kia có nhãn. Bấm vào thì tự chuyển khu.
- **Thông báo:** chuông đếm cả hai khu, trong khung lọc được Tất cả, Học, Làm.
- **Chip nguồn:** bấm vào thì mở mục ở khung bên phải, không rời khu đang đứng.
- **Màu:** mỗi khu một màu nhấn nhạt, Làm xanh dương, Học xanh lá.

**Điện thoại:** thanh tab 5 ô đổi theo khu. Học: Hôm nay, Môn học, ＋, Ghi chú, Ôn tập. Làm: Hôm nay, Việc, ＋, Dự án, Lịch. Nút chuyển khu ở đầu màn hình, các mục còn lại nằm trong menu.

---

## 9. Cầu nối: đẩy qua lại

Đẩy là **tạo mục mới và nối lại**, mục gốc giữ nguyên.

**Mỗi loại mục có nút gì:**
- **Ghi chú bên Học:** "Tạo việc" (ở lại, cùng môn), "Đem đi làm" (sang Làm).
- **Ghi chú hoặc Tài liệu bên Làm:** "Tạo việc" (ở lại, cùng dự án), "Lưu thành kiến thức" (sang Học).
- **Việc bên Làm:** "Cần học thêm"; khi xong có "Đúc kết".
- **Việc bên Học:** khi xong có "Đúc kết".
- **Mọi mục:** "Chuyển sang khu kia" trong menu, dùng khi tạo nhầm.

**Sửa so với bản 2:** biên bản họp bên Làm tạo việc ngay trong dự án đó là trường hợp phổ biến, và mã đang làm đúng (`spawn.service.ts:34` thừa kế thư mục của ghi chú). Nên **giữ nguyên hành vi này**, chỉ thêm tham số `targetArea`. Không truyền thì như cũ, nên test cũ không ảnh hưởng. Khác khu thì việc vào ngăn của khu đó, có thể chọn thêm dự án.

**"Xong và đúc kết":** ghi chú mới hiện thừa kế thư mục của việc (`reflections.service.ts:125`). Việc bên Học thì giữ môn đó. Việc bên Làm thì ghi chú mới vào ngăn "Học cho công việc". Ghi vào ghi chú có sẵn thì không đổi gì.

**Vòng đầy đủ của "Cần học thêm":**
1. Đang làm "Viết module Space", thấy thiếu kiến thức, bấm "Cần học thêm", chọn "chờ học xong".
2. Bên Học có mục mới trong ngăn. Việc bên Làm hiện khoá.
3. Học xong, đánh dấu xong. **Phần mới:** app hỏi "Ghi lại điều vừa học?". Cần thêm lý do `LEARN_FOR` vào `evaluateReflection`, vì hiện mục này chưa có lý do nào để được hỏi.
4. Ghi vào ghi chú, có thể tạo thẻ ôn.
5. Việc bên Làm mở khoá và có thông báo (`onTaskFinished` có sẵn).
6. Làm xong thì đúc kết như thường.
7. Lần sau mở việc liên quan thì được nhắc "Ôn nhanh" (L5 có sẵn).

Mục cần học là một Việc bình thường, vì phụ thuộc chỉ được phép giữa hai Việc (`relations.service.ts:53`).

**Dự án chung:** "Cần học thêm" tạo mục học riêng của người bấm và không được khoá việc chung, vì đồng đội sẽ thấy việc bị khoá bởi một thứ họ không xem được. Hiện liên kết chỉ nối được hai mục của cùng một người (`relations.service.ts:31`), nên phải viết thêm quyền.

---

## 10. Cơ sở dữ liệu: sửa thêm, không đập

**Phần chung:**
- Kiểu mới `Area` gồm `STUDY` và `WORK`.
- `area` trên `objects`, `spaces`, `study_sessions`.
- `objects.kind` (không bắt buộc), **3 giá trị**: `CLASS` và `EXAM` cho Sự kiện, `MILESTONE` cho Việc. Dùng `CHECK` để `kind` khớp `type`, như các ràng buộc hiện có.
- `objects.series_id` (không bắt buộc) để gom các buổi học.
- `spaces.is_bridge` đánh dấu ngăn, kèm index duy nhất theo người và khu.
- Thêm index theo `area` cho các truy vấn danh sách.

**Bớt so với bản 2:** bỏ `LEARNING`, `ASSIGNMENT`, `MEETING`. Mọi Việc trong môn đã là việc học; mục cần học nhận ra được nhờ liên kết `LEARN_FOR`; sự kiện bên Làm không cần phân loại thêm.

**Hai ràng buộc quan trọng:**
- **Một mục chỉ nằm trong thư mục cùng khu.** Có 8 chỗ trong mã ghi vào `space_objects`, nên đặt luật này ngay trong CSDL. `CHECK` không kiểm tra được qua hai bảng nên dùng trigger.
- **`objects.area` không có giá trị mặc định trong CSDL.** Có 7 tệp tạo mục, kể cả những chỗ dễ quên như `recurrence.service.ts:39`. Không có mặc định thì Prisma báo lỗi ngay, thay vì âm thầm xếp sai khu.

**Module Học:**
- `courses` (nối 1–1 với `spaces`): mã môn, giảng viên, tín chỉ, học kỳ, điểm mục tiêu.
- `grade_items`: thuộc một thư mục, có tên, trọng số, điểm (có thể chưa có), thang điểm, và `object_id` tuỳ chọn. Điểm tổng kết không lưu mà tính ra, để chỉ có một nguồn sự thật.

**Cầu nối:**
- Loại liên kết mới `LEARN_FOR` (Việc nối Việc). Thêm vào ma trận `isLoopLinkAllowed`.
- "Việc chờ học xong" dùng lại `DEPENDS_ON`.
- **Không cần bảng "lần đẩy".** Hướng đẩy suy ra từ `area` hai đầu liên kết, mục đích từ loại liên kết, đoạn trích từ `label`.
- Liên kết `PARENT_OF` chỉ được trong cùng khu. Các liên kết khác qua khu được.

**Dữ liệu cũ:**
- Bảng `spaces` không lưu tạo từ mẫu nào, nên đoán theo nội dung: nhiều Ghi chú và Tài liệu hơn Việc và Sự kiện thì vào Học, còn lại vào Làm. Đoán sai thì chuyển tay.
- Từ nay 4 mẫu tự ghi khu: môn học và kỹ năng vào Học, dự án và freelance vào Làm.
- Mục đi theo thư mục của nó. Mục ở hai thư mục khác khu thì theo thư mục đầu tiên và gỡ khỏi cái còn lại. Mục chưa xếp: Ghi chú và Tài liệu vào Học, Việc và Sự kiện vào Làm.
- Chưa có người dùng thật nên rủi ro thấp; dữ liệu mẫu (`seed.ts`, 448 dòng) viết lại theo hai khu.

Tổng sau khi đổi: 23 bảng (thêm 2), không xoá bảng nào.

---

## 11. API

Đường dẫn cũ giữ nguyên. `area` là tuỳ chọn: có thư mục thì theo thư mục, không có thì theo quy tắc ở mục 10. Dự kiến phần lớn test backend vẫn chạy được (chưa thử).

**Khoảng 25 trong 106 endpoint phải sửa:**
- Đọc, thêm lọc `area`: `objects`, `spaces`, `views/kanban`, `views/calendar`, `views/summary`, `planning/overview`, `planning/schedule-suggestions`, `loop/library`, `loop/reflections`, `loop/reflections/pending`, `study/due`, `study/stats`, `knowledge/graph`, `reports/weekly`, `notifications`.
- Ghi, phải nhận hoặc giữ đúng khu: `POST objects`, `POST spaces`, `spaces/from-template`, `quick-add`, `loop/spawn`, `loop/spawn/batch`, `loop/reflections`, `study/sessions`, `import/markdown`, `objects/:id/spaces/:spaceId`, `schedule-suggestions/accept`.

**Khoảng 15 endpoint mới:**
- Cầu nối: cần học thêm, lưu thành kiến thức, chuyển mục, chuyển thư mục.
- Module Học: thông tin môn, điểm trung bình, thành phần điểm, tạo và sửa lịch học.
- Phần chung: lấy ngăn của một khu (tự tạo nếu chưa có).

---

## 12. Giữ, đổi, mới, xoá

**Giữ nguyên:** logic đúc kết, tạo việc, thẻ ôn, thông báo, nhóm, AI, đính kèm; "Ôn nhanh" (L5); trang ghi chú riêng, khung chi tiết tự lưu, ô ngày giờ tiếng Việt, hộp ＋ Thêm; phong cách Google/Firebase và thanh phải.

**Đổi:**
- Menu trái thành nút chuyển khu cộng menu riêng từng khu.
- Trang "Hôm nay" tách làm hai.
- "Không gian" thành Môn học và Dự án. Lăng kính Làm/Học (L7) bỏ.
- Trang "Đúc kết" tách: hàng chờ về Hôm nay, nhật ký bài học về Ghi chú, báo cáo về Làm.

**Mới:** ngăn riêng, "Cần học thêm", "Lưu thành kiến thức", "Chuyển sang khu kia"; trang môn học, lịch học, điểm, mốc dự án.

**Xoá:** các trang cũ đang ẩn, khoảng 2.000 dòng (`spaces/[id]/classic` 990, `overview-old` 663, `inbox` 289, `unassigned`, `profile`). Bảy tệp `Screen.tsx` trong các trang cũ vẫn đang được nhúng, nên chuyển vào `components` trước.

**Mức tái sử dụng:** trong 12 màn hình theo menu, 7 màn hình đã có gần đủ (Việc, Ghi chú, Ôn tập, Lịch, Báo cáo, hai ngăn dùng lại trang thư mục). Mới thật sự là Hôm nay của Học, danh sách Môn và Dự án, Lịch học, cùng 3 tab trong trang môn.

---

## 13. Kế hoạch và rủi ro

Mỗi bước xong là dùng thử được và test phải xanh. Đơn vị là ngày làm, chỉ để so độ lớn.

1. **Đặc tả `spec/10`, quyết định QD-25, sơ đồ module:** 1 ngày.
2. **Dọn và chia module:** xoá trang cũ, sửa 9 chỗ gọi ngược, chuyển thư mục, test luật module. Chưa đổi tính năng: 2 ngày.
3. **CSDL và API theo khu:** 3 ngày.
4. **Khung hai khu:** nút chuyển, menu theo khu, đường dẫn mới, xếp lại các trang: 3–4 ngày.
5. **Ngăn riêng và các kiểu đẩy:** 3 ngày. Tới đây đã có đủ hai khu và đẩy qua lại, là điểm dừng an toàn nếu bị gấp.
6. **Module Học đầy đủ:** trang môn, lịch học, thi và điểm: 4–5 ngày.
7. **Module Làm đầy đủ:** mốc, lịch hai khu: 2 ngày.
8. **Kiểm thử và tài liệu:** viết lại 17 kịch bản Playwright, chia test theo module, docs/14 và 15, ERD: 3 ngày.

Tổng khoảng 22 ngày làm, sát mốc đóng tính năng dự kiến 30/11.

**Rủi ro chính:**
- Phần môn học là phần mới nhiều nhất, dễ phình. Giữ bản đơn giản trước.
- Tạo sẵn buổi học có 3 việc phải xử lý ở mục 6.
- Dự án chung cần viết thêm quyền (mục 9).
- Mail 01/11 báo tuần tới sẽ mời bạn bè dùng thử và bắt đầu viết báo cáo. Theo hướng này nên dời việc mời dùng thử tới sau bước 5, và báo cáo viết theo thiết kế mới.

---

## 14. Câu hỏi còn mở

Không câu nào chặn việc viết đặc tả:
- **Tên "Môn học", "Dự án":** tạm dùng, đổi sau được.
- **Đồ án tốt nghiệp:** tạm theo đề xuất ở mục 2.
- **Khu thứ 3:** để sau, thiết kế không chặn.
