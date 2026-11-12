# 10_Testing.md — Kiểm thử

> Tài liệu trước: [09_Implementation.md](09_Implementation.md)
> Tài liệu sau: [11_Deployment.md](11_Deployment.md)
>
> Số liệu và danh sách bên dưới được sinh từ **kết quả chạy thật** của bộ test (không viết tay).
>
> ⚠ **Số liệu hiện tại là của lần chạy 31/10/2026**, trước QD-30. Chạy lại test rồi chạy `python tools/gen_docs.py` để cập nhật (cách chạy ở mục 2).

---

## 1. Chiến lược kiểm thử

| Mức | Công cụ | Mục tiêu | Số test | Kết quả |
|---|---|---|--:|---|
| **Unit** | Jest + ts-jest | Hàm thuần và logic nghiệp vụ không cần CSDL: thuật toán (đồ thị, chấm điểm, SM-2, lặp lại), tách cú pháp, múi giờ, sinh `.ics` | 203 | 203 đạt, 0 lỗi |
| **API tích hợp (e2e)** | Jest + Supertest + **PostgreSQL thật** | Gọi API thật qua HTTP trên CSDL test riêng `study_work_test` (áp toàn bộ migration): quyền, cách ly dữ liệu, ràng buộc, luồng nghiệp vụ | 245 | 245 đạt, 0 lỗi |
| **Thủ công** | Trình duyệt | Giao diện: 3 cỡ màn hình (375/768/1280), sáng/tối, bàn phím, kịch bản demo | — | Làm chung cuối giai đoạn (xem `plan/`) |

**Nguyên tắc:** cái gì có *luật nghiệp vụ* thì có test tự động; cái gì là *giao diện* thì có checklist thủ công. Lỗi từng bắt được nhờ test (ví dụ SM-2 dùng sai thứ tự công thức, lỗi múi giờ làm lệch lịch) được ghi trong nhật ký `plan/05_Nhat_Ky.md`.

## 2. Cách chạy

```bash
docker compose up -d            # bật PostgreSQL (cổng 5435)
cd backend
npm test                        # unit test
npm run test:e2e                # test API (tự tạo CSDL study_work_test, áp migration)
npx tsc --noEmit                # kiểm tra kiểu
cd ../frontend && npx tsc --noEmit && npm run build
```

## 3. Các nhóm kiểm thử đặc biệt quan trọng

- **Cách ly dữ liệu (NFR-SEC-03):** người A không xem / sửa / xoá / gán / liên kết / ôn / xuất được dữ liệu của người B ở mọi nhóm endpoint; trả 404.
- **Quyền riêng tư của Admin:** test gọi mọi API admin rồi kiểm tra phản hồi **không chứa** tiêu đề, nội dung, URL, tên Không gian của người dùng; Admin cũng không đọc được dữ liệu người khác qua API thường.
- **Ràng buộc ở mức CSDL:** chèn dữ liệu sai bằng SQL trực tiếp bị từ chối (`CHECK`).
- **Bảo mật đăng nhập:** khoá tạm, thông báo lỗi giống nhau (không lộ tài khoản), giới hạn tần suất, header bảo mật, token đặt lại mật khẩu chỉ lưu băm.
- **Tính đúng của thuật toán:** vòng phụ thuộc, SM-2, lặp lại (kẹp ngày cuối tháng), múi giờ ở biên 23:30/00:30, giờ yên lặng vắt qua nửa đêm.

## 4. Danh sách test theo tệp

### 4.1. Unit test

**`ai-validate.spec.ts`** — Kiểm tra kết quả AI (JSON thẻ, độ dài, "::") (4/4 đạt)

- ✅ U-AI-01 đọc mảng JSON thẻ, kể cả khi có rào ```json và chữ thừa
- ✅ U-AI-02 loại thẻ chứa "::", thiếu trường, quá dài, trùng; tối đa 10
- ✅ U-AI-03 không phải JSON hợp lệ / mảng rỗng → null
- ✅ U-AI-04 bản nháp bài học: bỏ rào, tiêu đề thừa, cắt độ dài

**`excerpt.spec.ts`** — Trích đoạn thuần chữ cho Kho tri thức (3/3 đạt)

- ✅ U-LB-01 bỏ mục "Bài học thực hành" nhưng giữ phần sau nó
- ✅ U-LB-02 bỏ ký hiệu markdown, [[ ]], liên kết, gạch đầu dòng, ô tick
- ✅ U-LB-03 cắt ở giới hạn và thêm …; rỗng/null → chuỗi rỗng

**`file-types.spec.ts`** — Tệp đính kèm: loại tệp, chữ ký đầu tệp, tên tệp, header tải về (3/3 đạt)

- ✅ U-AT-01 nhận đúng loại theo phần mở rộng và chữ ký
- ✅ U-AT-02 từ chối loại lạ và tệp đổi đuôi
- ✅ U-AT-03 làm sạch tên tệp và tạo header tải về

**`ics.spec.ts`** — Sinh file iCalendar (thoát ký tự, gấp dòng 75 octet) (7/7 đạt)

- ✅ thoát ký tự đặc biệt: \ ; , và xuống dòng
- ✅ định dạng thời gian UTC
- ✅ gấp dòng dài: mỗi dòng ≤ 75 octet, dòng nối bắt đầu bằng dấu cách, ghép lại không mất ký tự
- ✅ dòng ngắn không bị gấp
- ✅ lịch có cấu trúc hợp lệ: VCALENDAR/VEVENT/VALARM, kết thúc bằng CRLF, kết thúc mặc định +30 phút
- ✅ sự kiện có giờ kết thúc hợp lệ thì dùng giờ đó; kết thúc không sau bắt đầu thì dùng +30 phút
- ✅ không có sự kiện vẫn là lịch hợp lệ

**`lesson.spec.ts`** — Chèn/gỡ bài học trong ghi chú (định dạng, vị trí mục, hoàn tác) (13/13 đạt)

- ✅ U-LS-01 định dạng tiêu đề, nhãn theo loại, bỏ [[ ]]
- ✅ U-LS-10 hạ tiêu đề và thêm ghi chép kèm theo đúng nhãn
- ✅ U-LS-02 mô tả rỗng
- ✅ U-LS-03 chưa có mục → nối vào cuối
- ✅ U-LS-04 mục ở cuối → thêm vào cuối
- ✅ U-LS-05 mục ở giữa → chèn trước tiêu đề kế tiếp
- ✅ U-LS-09 chuẩn hoá \r\n, không xuống dòng cuối
- ✅ U-LS-11 bỏ cả mục bài học, giữ phần trước và sau
- ✅ U-LS-06 gỡ đúng khối, giữ khối khác
- ✅ U-LS-07 gỡ khối cuối cùng → xoá luôn tiêu đề mục
- ✅ U-LS-07b gỡ khối cuối cùng khi sau đó còn mục khác
- ✅ U-LS-08 thân bài học đã bị sửa → removed=false, văn bản giữ nguyên
- ✅ thân nhiều dòng có ký tự đặc biệt regex vẫn gỡ được

**`loop-metrics.spec.ts`** — Chỉ số vòng lặp trong báo cáo tuần (5/5 đạt)

- ✅ U-RP-01 tỉ lệ làm tròn, pending = còn lại
- ✅ U-RP-02 không có việc đáng đúc kết → tỉ lệ null
- ✅ U-RP-03 notesEnriched đếm ghi chú khác nhau, bỏ noteId null
- ✅ U-RP-04 topNotes tối đa 3, giảm dần, cùng số thì theo tên
- ✅ U-RP-05 mục vừa có SKIPPED vừa có bản ghi thật tính là reflected

**`markdown-import.spec.ts`** — Nhập Markdown: front-matter, tiêu đề, chống zip slip (4/4 đạt)

- ✅ U-IM-01 bỏ front-matter YAML
- ✅ U-IM-02 tiêu đề từ H1 đầu tiên (bỏ dòng đó); không có thì lấy tên tệp
- ✅ U-IM-03 chống zip slip và tệp ẩn; chỉ nhận .md
- ✅ U-IM-04 tệp rỗng vẫn có tiêu đề theo tên tệp; tiêu đề dài bị cắt 255

**`mentions.spec.ts`** — Tách `[[Tiêu đề]]` (5/5 đạt)

- ✅ lấy các tiêu đề trong [[ ]], giữ thứ tự xuất hiện
- ✅ cắt khoảng trắng hai đầu và bỏ trùng không phân biệt hoa thường
- ✅ bỏ qua [[]] rỗng, chỉ có khoảng trắng và ngoặc không đóng
- ✅ không bắt qua nhiều dòng và không bắt ngoặc lồng
- ✅ null / rỗng trả mảng rỗng; tiêu đề quá dài bị bỏ

**`objects.service.spec.ts`** — Object: ràng buộc theo loại, vòng đời, chuyển loại, dọn Thùng rác (9/9 đạt)

- ✅ 1. Nên ném lỗi BadRequestException nếu tạo EVENT có endAt <= startAt (SEC-06, QD-07)
- ✅ 2. Nên ném lỗi BadRequestException nếu tạo REFERENCE có URL sai định dạng (SEC-06, QD-07)
- ✅ 3. Nên tạo thành công TASK với status mặc định là TODO và priority là MEDIUM (BUG-07 Transaction)
- ✅ 4. Nên cập nhật vòng đời sang TRASH và ghi nhận deletedAt (QD-05)
- ✅ 5. Nên cập nhật vòng đời sang ARCHIVED và ghi nhận archivedAt (QD-05)
- ✅ 6. Nên khôi phục vòng đời về ACTIVE và xoá archivedAt, deletedAt (QD-05)
- ✅ 7. Không cho phép cập nhật nếu sự kiện sửa endAt <= startAt (SEC-06)
- ✅ 8. Chuyển loại Note sang Task thiết lập status TODO và priority MEDIUM (QD-06)
- ✅ 9. Dọn sạch Thùng rác xóa vĩnh viễn các đối tượng TRASH của user (BUG-03)

**`planning.spec.ts`** — Phát hiện vòng phụ thuộc (đồ thị), chấm điểm "Hôm nay làm gì?", mức tải (14/14 đạt)

- ✅ tự phụ thuộc chính mình là vòng
- ✅ đồ thị rỗng: thêm cạnh bất kỳ không tạo vòng
- ✅ C phụ thuộc A khép kín chuỗi A→B→C→A (vòng gián tiếp)
- ✅ B phụ thuộc A tạo vòng trực tiếp A⇄B
- ✅ cạnh đi cùng chiều hoặc sang nhánh khác không tạo vòng
- ✅ không lặp vô hạn khi đồ thị có nhánh rẽ và hội tụ (kim cương)
- ✅ quá hạn điểm cao hơn hạn trong 24h, cao hơn hạn trong tuần, cao hơn không có hạn
- ✅ ưu tiên cao hơn thì điểm cao hơn khi cùng hạn
- ✅ việc mở khoá nhiều việc khác được cộng điểm, tối đa 15
- ✅ đang làm dở được cộng điểm
- ✅ việc bị chặn không được gợi ý mà nằm trong danh sách blocked kèm tiền đề
- ✅ sắp theo điểm giảm dần, hoà điểm thì hạn gần hơn trước, tối đa 5 gợi ý
- ✅ mức tải: cộng thời gian ước lượng của việc có hạn trong 7 ngày, báo quá tải khi vượt 28 giờ
- ✅ việc có hạn sau 7 ngày không tính vào mức tải tuần này

**`quick-add.spec.ts`** — Thêm nhanh bằng câu tiếng Việt (ngày, giờ, ưu tiên, Không gian, ước lượng) (24/24 đạt)

- ✅ U-QA-01 ví dụ đầy đủ: tiêu đề, thứ 6 17h, ưu tiên cao, Không gian, ước lượng 2h
- ✅ U-QA-02 mai / ngày mai / kia / ngày kia (không giờ → 23:59)
- ✅ U-QA-03 hôm nay kèm giờ đã qua vẫn là hôm nay (người dùng nói rõ)
- ✅ U-QA-04 thứ N: ngày gần nhất ≥ hôm nay
- ✅ U-QA-05 đúng thứ của hôm nay: không giờ hoặc giờ đã qua → tuần sau; giờ còn sớm → hôm nay
- ✅ U-QA-06 chủ nhật / cn
- ✅ U-QA-07 tuần sau = thứ Hai tuần sau; cuối tuần = thứ Bảy
- ✅ U-QA-08 dd/mm và dd/mm/yyyy
- ✅ U-QA-09 dd/mm không năm: lùi quá 7 ngày thì sang năm sau, gần đây thì giữ năm nay
- ✅ U-QA-10 ngày không hợp lệ (31/13, 0/5) bị bỏ qua, giữ trong tiêu đề
- ✅ U-QA-11 không phân biệt hoa thường và dấu
- ✅ U-QA-12 nhiều ngày cùng lúc: lấy cái đầu, phần còn lại ở lại tiêu đề
- ✅ U-QA-13 17h, 17h30, 17:30
- ✅ U-QA-14 chiều/tối cộng 12 giờ; sáng giữ nguyên; trưa 12h giữ, 1h trưa = 13h
- ✅ U-QA-15 chỉ có giờ: còn sớm → hôm nay; đã qua → ngày mai
- ✅ U-QA-16 giờ không hợp lệ (25h, 12:75) không nhận
- ✅ U-QA-17 !thấp !tb !cao !gấp và !1…!4
- ✅ U-QA-18 ước lượng ~30p ~45ph ~2h ~1h30 ~45
- ✅ U-QA-19 Không gian: khớp tiền tố không dấu, dấu gạch dưới, dấu ngoặc kép
- ✅ U-QA-20 Không gian không khớp: không mất chữ, giữ trong tiêu đề
- ✅ U-QA-21 không có ngày/giờ: dueDate null, tiêu đề nguyên vẹn
- ✅ U-QA-22 chỉ có lệnh, không có tiêu đề → tiêu đề rỗng (giao diện sẽ chặn)
- ✅ U-QA-23 sát nửa đêm giờ VN: 23:59 "mai" là ngày hôm sau; 00:01 "hôm nay" là ngày mới
- ✅ U-QA-24 số 2 trong "chương 2" không bị nhầm thành giờ/thứ; chuỗi trống an toàn

**`rank.spec.ts`** — Thứ hạng thẻ Kanban bằng số thực (6/6 đạt)

- ✅ U-KB-01 cột rỗng → 0
- ✅ U-KB-02 thả giữa hai thẻ → trung bình cộng
- ✅ U-KB-03 thả lên đầu → trừ 1, xuống cuối → cộng 1
- ✅ U-KB-04 thẻ lân cận chưa có thứ hạng, hoặc hai thứ hạng sát nhau → phải đánh số lại
- ✅ renumber đánh số 1..n theo thứ tự đã cho
- ✅ compareRank: có thứ hạng trước, chưa có thì xuống cuối

**`recurrence.spec.ts`** — Tính lần lặp kế tiếp (ngày/tuần/tháng, kẹp cuối tháng, until) (8/8 đạt)

- ✅ hằng ngày / mỗi N ngày / hằng tuần
- ✅ hằng tháng giữ nguyên ngày; kẹp về ngày cuối tháng khi tháng sau ngắn hơn
- ✅ qua ranh giới năm; việc lúc 23:30 VN không trượt sang ngày khác
- ✅ bỏ qua các lần đã lỡ: lấy lần đầu tiên sau mốc `after`
- ✅ dừng khi vượt ngày kết thúc (until), bao gồm đúng ngày kết thúc
- ✅ chấp nhận luật hợp lệ
- ✅ từ chối luật sai
- ✅ mô tả bằng tiếng Việt

**`reflect-rules.spec.ts`** — Luật "đáng đúc kết" (18 ví dụ kèm lý do), trạng thái đúc kết, gợi ý nơi ghi (30/30 đạt)

- ✅ U-RF-01 việc 15 phút, không liên kết → không đáng
- ✅ U-RF-02 việc 90 phút → đáng, lý do BIG
- ✅ U-RF-03 việc sinh từ ghi chú → đáng, lý do SPAWNED
- ✅ U-RF-04 chưa xong → không đáng
- ✅ U-RF-05 đã huỷ → không đáng
- ✅ U-RF-06 NEVER → không đáng
- ✅ U-RF-07 ALWAYS việc 10 phút → đáng
- ✅ U-RF-08 lặp hằng ngày bị chặn
- ✅ U-RF-09 lặp hằng ngày nhưng ALWAYS → đáng
- ✅ U-RF-10 việc con trong Không gian bật nhắc → bị chặn
- ✅ U-RF-11 việc con sinh từ ghi chú → đáng
- ✅ U-RF-12 có 3 việc con
- ✅ U-RF-13 tập trung 75 phút
- ✅ U-RF-14 sự kiện chưa kết thúc → không đáng
- ✅ U-RF-15 sự kiện đã kết thúc trong Không gian bật nhắc → đáng
- ✅ U-RF-16 sự kiện đã kết thúc nhưng không lý do → không đáng
- ✅ U-RF-17 tài liệu không bao giờ tự động
- ✅ U-RF-18 đủ 7 lý do theo thứ tự cố định
- ✅ nguồn là tài liệu → câu "từ tài liệu"
- ✅ U-RF-19 có bản ghi thật → REFLECTED (kể cả việc chưa xong)
- ✅ U-RF-20 chỉ SKIPPED → SKIPPED
- ✅ U-RF-21 TODO → NOT_YET
- ✅ U-RF-22 tài liệu → NOT_NEEDED
- ✅ U-RF-23 sự kiện chưa kết thúc → NOT_YET; việc đáng đúc kết → PENDING
- ✅ U-RF-24 formatMinutes
- ✅ U-RF-25 cắt tiêu đề 60 ký tự kèm …
- ✅ U-ST-01 nguồn là ghi chú → APPEND_SOURCE
- ✅ U-ST-02 nguồn là tài liệu + có ghi chú liên kết → APPEND_OTHER
- ✅ U-ST-03 không gì cả → NEW_NOTE cắt 255
- ✅ U-ST-04 nhiều nguồn → lấy nguồn đầu (mới nhất)

**`rules.spec.ts`** — Giờ yên lặng, phân loại sắp hạn/quá hạn, định dạng thời gian (13/13 đạt)

- ✅ tính theo giờ Việt Nam (UTC+7)
- ✅ tắt công tắc thì không bao giờ yên lặng
- ✅ khoảng trong ngày: 13:00–15:00 VN
- ✅ khoảng vắt qua nửa đêm: 23:00–07:00 VN
- ✅ đúng biên: bắt đầu tính, kết thúc không tính; bắt đầu = kết thúc thì không có khoảng yên lặng
- ✅ sắp đến hạn khi nằm trong khoảng nhắc trước; ngoài khoảng thì chưa nhắc
- ✅ quá hạn trong 7 ngày thì nhắc; quá lâu thì bỏ qua
- ✅ formatVn hiển thị giờ Việt Nam
- ✅ describeDistance chọn đơn vị phù hợp
- ✅ U-NT-01 Chủ nhật 19:59 → false, 20:00 → true (giờ VN)
- ✅ U-NT-02 thứ Hai 00:30 giờ VN (= Chủ nhật 17:30 UTC) → false, không bị nhầm theo giờ UTC
- ✅ U-NT-03 ngày khác trong tuần → false
- ✅ U-NT-04 có endAt thì lấy endAt; không có thì startAt + 60 phút; không có gì thì null

**`schedule.spec.ts`** — Gợi ý xếp lịch (khoảng trống, khối 25–120 phút, trước hạn chót) (8/8 đạt)

- ✅ U-PB-01 subtract cắt khoảng trống đúng ở giữa, đầu, cuối
- ✅ U-PB-02 dailyWindows: không bắt đầu trước hiện tại; bỏ phần còn quá ngắn
- ✅ U-PB-03 việc 60 phút đặt ở đầu ngày làm việc
- ✅ U-PB-04 việc dài được chia khối ≤ 120 phút, có nghỉ 10 phút
- ✅ U-PB-05 tránh khoảng bận
- ✅ U-PB-06 phải kết thúc trước hạn chót; không kịp thì vào unplaced
- ✅ U-PB-07 nhiều việc theo thứ tự đưa vào, không chồng lên nhau
- ✅ U-PB-08 hết chỗ trong khoảng ngày chọn → unplaced, không ném lỗi

**`spaces.service.spec.ts`** — Space: tạo, lọc lưu trữ, xoá giữ nguyên Object (3/3 đạt)

- ✅ 1. Nên tạo Space độc lập không có parentId (QD-02, triệt tiêu SEC-01)
- ✅ 2. Mặc định chỉ lấy các Space chưa lưu trữ (archivedAt = null) (QD-04)
- ✅ 3. Xoá Space chỉ xoá bảng Space (Object bên trong được an toàn) (QD-04)

**`spawn-text.spec.ts`** — Tách tiêu đề/đoạn trích khi tạo việc từ ghi chú; nhận dòng `- [ ]` (13/13 đạt)

- ✅ U-SP-01 bỏ gạch đầu dòng và ô tick
- ✅ U-SP-02 bỏ số thứ tự
- ✅ U-SP-03 bỏ tiêu đề markdown
- ✅ U-SP-04 [[Tiêu đề]] thành chữ thường
- ✅ U-SP-05 chỉ bỏ định dạng khi bao toàn chuỗi
- ✅ U-SP-06 nhiều dòng → dòng đầu có chữ
- ✅ U-SP-07 gộp khoảng trắng; rỗng → chuỗi rỗng
- ✅ U-SP-08 cắt 255 ở ranh giới từ, thêm …
- ✅ gộp khoảng trắng, cắt 300, rỗng → null
- ✅ không cắt khi đủ ngắn
- ✅ U-CL-01 nhận đúng dạng, kể cả thụt lề và *, +
- ✅ U-CL-02 rỗng/null
- ✅ U-CL-03 khớp đoạn trích không phân biệt hoa thường và bỏ tiền tố

**`study.spec.ts`** — SM-2, tách thẻ `::`, chuỗi ngày học, múi giờ Việt Nam (16/16 đạt)

- ✅ lần đầu nhớ: ôn lại sau 1 ngày; lần hai: 6 ngày; lần ba: nhân hệ số dễ
- ✅ chuỗi điểm mẫu kinh điển: Dễ-Dễ-Dễ cho khoảng cách 1 → 6 → 17 ngày, hệ số dễ tăng 0,1 mỗi lần
- ✅ Quên: về học lại từ đầu, hiện lại sau 10 phút, giữ nguyên hệ số dễ
- ✅ Khó nhớ giảm hệ số dễ 0,14; hệ số không bao giờ thấp hơn 1,3
- ✅ Nhớ (q=4) giữ nguyên hệ số dễ
- ✅ thẻ nhớ tốt hơn thì lần ôn tiếp theo xa hơn
- ✅ lấy các dòng "Hỏi :: Đáp", chấp nhận gạch đầu dòng, bỏ dòng thường
- ✅ bỏ dòng thiếu vế; trùng câu hỏi thì dòng sau thắng; xử lý xuống dòng kiểu Windows
- ✅ đáp án được chứa dấu "::" thứ hai; rỗng/null trả mảng rỗng
- ✅ đếm các ngày liên tiếp đến hôm nay
- ✅ hôm nay chưa học thì chuỗi vẫn giữ tính từ hôm qua
- ✅ lỡ cả hôm qua thì chuỗi về 0; đứt giữa chừng thì chỉ đếm đoạn gần nhất
- ✅ qua ranh giới tháng/năm
- ✅ 23:30 giờ VN và 00:30 giờ VN thuộc hai ngày khác nhau
- ✅ startOfLocalDay là 00:00 giờ VN (17:00 UTC hôm trước)
- ✅ localDateKeyDaysAgo lùi đúng số ngày

**`templates.spec.ts`** — Dữ liệu mẫu Không gian hợp lệ, không có vòng phụ thuộc (11/11 đạt)

- ✅ mẫu "project": khoá mục không trùng, tiêu đề không rỗng, màu hợp lệ
- ✅ mẫu "project": khoá mục không trùng, tiêu đề không rỗng, màu hợp lệ
- ✅ mẫu "freelance": khoá mục không trùng, tiêu đề không rỗng, màu hợp lệ
- ✅ mẫu "skill": khoá mục không trùng, tiêu đề không rỗng, màu hợp lệ
- ✅ mẫu "course": phụ thuộc chỉ giữa các Task có thật và không tạo vòng
- ✅ mẫu "project": phụ thuộc chỉ giữa các Task có thật và không tạo vòng
- ✅ mẫu "freelance": phụ thuộc chỉ giữa các Task có thật và không tạo vòng
- ✅ mẫu "skill": phụ thuộc chỉ giữa các Task có thật và không tạo vòng
- ✅ id mẫu duy nhất và tra cứu được
- ✅ U-TP-01 tồn tại, bật nhắc đúc kết, việc sinh từ ghi chú có trong mẫu và khớp đoạn trích
- ✅ các mẫu cũ cũng bật nhắc đúc kết

**`week.spec.ts`** — Tính đầu tuần (thứ Hai, giờ Việt Nam) (4/4 đạt)

- ✅ giữa tuần → thứ Hai cùng tuần
- ✅ Chủ nhật 23:59 vẫn thuộc tuần đó
- ✅ đúng 00:00 thứ Hai là đầu tuần mới; trước đó 1 phút vẫn là tuần cũ
- ✅ thứ Hai 00:30 giờ VN (vẫn là Chủ nhật theo UTC) thuộc tuần mới

### 4.2. Test API tích hợp (e2e)

**`account-export.e2e-spec.ts`** — Xuất dữ liệu cá nhân (4/4 đạt)

- ✅ trả đủ dữ liệu của người dùng, kể cả mục trong Thùng rác, kèm tệp tải về
- ✅ không chứa dữ liệu của người khác
- ✅ không bao giờ chứa mật khẩu, token lịch hay token đặt lại mật khẩu
- ✅ phải đăng nhập mới tải được

**`admin.e2e-spec.ts`** — Phân quyền ADMIN, khoá tài khoản, thống kê, KHÔNG lộ nội dung cá nhân (22/22 đạt)

- ✅ người dùng thường gọi get /api/v1/admin/users → 403
- ✅ người dùng thường gọi get /api/v1/admin/stats → 403
- ✅ người dùng thường gọi get /api/v1/admin/audit-logs → 403
- ✅ người dùng thường gọi post /api/v1/admin/broadcast → 403
- ✅ người dùng thường gọi patch /api/v1/admin/users/00000000-0000-4000-8000-000000000000/lock → 403
- ✅ người dùng thường gọi patch /api/v1/admin/users/00000000-0000-4000-8000-000000000000/unlock → 403
- ✅ chưa đăng nhập gọi get /api/v1/admin/users → 401
- ✅ chưa đăng nhập gọi get /api/v1/admin/stats → 401
- ✅ chưa đăng nhập gọi get /api/v1/admin/audit-logs → 401
- ✅ chưa đăng nhập gọi post /api/v1/admin/broadcast → 401
- ✅ chưa đăng nhập gọi patch /api/v1/admin/users/00000000-0000-4000-8000-000000000000/lock → 401
- ✅ chưa đăng nhập gọi patch /api/v1/admin/users/00000000-0000-4000-8000-000000000000/unlock → 401
- ✅ Admin gọi được
- ✅ chỉ trả thông tin tài khoản và con số tổng hợp, kèm phân trang và tìm kiếm
- ✅ không API admin nào trả tiêu đề, nội dung, URL hay tên Không gian của người dùng
- ✅ Admin không dùng được API thường để đọc dữ liệu người khác (cách ly theo userId vẫn áp dụng)
- ✅ không tự khoá chính mình, không khoá Admin khác, id lạ → 404, id sai định dạng → 400
- ✅ khoá thì không đăng nhập được và token cũ bị từ chối; mở khoá thì dùng lại được
- ✅ hạ vai trò: người từng là Admin mà bị đổi về USER thì mất quyền ngay (vai trò đọc lại từ CSDL)
- ✅ trả các con số tổng hợp và 14 ngày gần nhất theo giờ Việt Nam
- ✅ phát thông báo tới người dùng không bị khoá, ghi nhật ký; kiểm tra dữ liệu đầu vào
- ✅ người dùng thường không dùng được nhật ký / người bị khoá không nhận SYSTEM

**`api.e2e-spec.ts`** — Cách ly dữ liệu A/B, vòng đời, gán nhiều Space, ràng buộc loại, tài khoản (20/20 đạt)

- ✅ chưa đăng nhập thì bị từ chối (401)
- ✅ B không xem được Object của A (404)
- ✅ B không sửa, đổi vòng đời, xoá được Object của A
- ✅ B không xem/sửa/xoá được Space của A
- ✅ B không gán Object của A vào Space của B, cũng không gán Object của B vào Space của A
- ✅ B không tạo Object vào Space của A
- ✅ B không tạo, xem, xoá được liên kết dính tới Object của A
- ✅ danh sách và tìm kiếm của B không chứa dữ liệu của A
- ✅ không xoá vĩnh viễn được mục chưa nằm trong Thùng rác (400)
- ✅ API sửa thường không nhận type/lifecycle (400 do forbidNonWhitelisted)
- ✅ Lưu trữ → Thùng rác → Khôi phục thì quay về Lưu trữ; Khôi phục lần nữa về ACTIVE
- ✅ chuyển vào Thùng rác xong thì xoá vĩnh viễn được và dọn sạch gán Space + liên kết
- ✅ liên kết với mục trong Thùng rác bị chặn (QD-09)
- ✅ một Object nằm ở 2 Space; xoá 1 Space thì Object vẫn còn, xoá nốt thì về Hộp nhận
- ✅ Event thiếu giờ bắt đầu, hoặc kết thúc trước bắt đầu → 400
- ✅ Reference thiếu hoặc sai URL → 400
- ✅ Note không có status/priority; Task mặc định TODO + MEDIUM
- ✅ CSDL tự chặn dữ liệu sai dù đi đường tắt (CHECK constraint)
- ✅ mật khẩu dưới 8 ký tự bị từ chối; đăng nhập sai báo lỗi chung
- ✅ tài khoản bị khoá: sai mật khẩu vẫn báo lỗi chung, đúng mật khẩu mới báo bị khoá; token cũ bị chặn

**`calendar-feed.e2e-spec.ts`** — Lịch .ics: nội dung, token, quyền riêng tư (6/6 đạt)

- ✅ token ổn định giữa các lần gọi, 64 ký tự hex; đường dẫn lịch công khai (không cần đăng nhập)
- ✅ chứa Task chưa xong có hạn và Event; không chứa việc đã xong/huỷ, Thùng rác, Lưu trữ, Note, Tài liệu
- ✅ không lộ mô tả hay đường dẫn; không lộ dữ liệu của người dùng khác
- ✅ việc quá hạn quá 14 ngày hoặc xa hơn 1 năm không vào lịch
- ✅ tạo lại token: địa chỉ cũ ngừng hoạt động, địa chỉ mới dùng được
- ✅ token sai, sai định dạng, hoặc thiếu đuôi .ics → 404; tài khoản bị khoá → 404

**`collab.e2e-spec.ts`** —  (16/16 đạt)

- ✅ E-C1-01 mời → chấp nhận bằng liên kết; chỉ đúng email mới dùng được; chủ thấy danh sách
- ✅ E-C1-02 chỉ chủ mời / đổi vai trò / mời ra; mời trùng thì thay; mời người đã là thành viên → 409
- ✅ E-C1-03 Không gian chung hiện ở danh sách của thành viên, kèm vai trò; chỉ chủ sửa/xoá Không gian
- ✅ E-C1-04 VR1: thành viên thấy mục trong Không gian chung; người ngoài nhận 404
- ✅ E-C1-05 VR2: chỉ thấy các Không gian chung; Không gian riêng của chủ mục bị ẩn
- ✅ E-C1-06 VR3/VR5: VIEWER không sửa/không tạo; EDITOR sửa được và tạo mục thuộc về mình
- ✅ E-C1-07 VR4: lưu trữ / Thùng rác / chuyển loại / xoá chỉ chủ mục; mục vào Thùng rác thì thành viên không thấy
- ✅ E-C1-08 VR7: người khác hoàn thành việc của chủ thì KHÔNG hiện khung đúc kết; luật lặp không đổi được
- ✅ E-C1-09 rời nhóm: mất quyền ngay; mục tạo ra vẫn của mình; việc được giao được bỏ giao
- ✅ E-C1-10 chủ mời thành viên ra → mất quyền ngay; thành viên không mời được người khác ra
- ✅ E-C1-11 giao việc: chỉ cho thành viên; có thông báo ASSIGNED; lọc "được giao cho tôi"
- ✅ E-C1-12 bình luận: mọi thành viên bình luận; chỉ tác giả sửa/xoá; thông báo COMMENTED và MENTIONED
- ✅ E-C1-13 bình luận chỉ ở mục thuộc Không gian chung
- ✅ E-C1-14 nhật ký hoạt động ghi đủ, chỉ thành viên xem; Không gian riêng không ghi
- ✅ E-C1-15 tiến độ Không gian chung tính cả việc của mọi thành viên
- ✅ E-C1-16 báo cáo tuần của thành viên không lẫn việc của người khác

**`extras-b.e2e-spec.ts`** — Bậc B: xếp lịch, email, nhập Markdown, tệp đính kèm, AI có duyệt (AI giả), thông báo đẩy (web-push giả), chia sẻ chỉ xem (17/17 đạt)

- ✅ E-PB-01 gợi ý khung giờ cho việc có ước lượng, nhận thì tạo sự kiện; gợi ý lại không trùng
- ✅ E-PB-02 tham số sai → 400; việc của người khác không nhận được
- ✅ E-ML-01 bật emailDigest thì gửi đúng một thư khi tạo bản tin; tắt hoặc chạy lại thì không gửi
- ✅ E-IM-01 nhiều tệp .md: tiêu đề từ H1, front-matter bị bỏ, [[ ]] nối với nhau, thẻ ôn tạo ra, tệp lạ bị bỏ qua
- ✅ E-IM-02 tệp zip: lấy .md, bỏ đường dẫn không an toàn và tệp ẩn; zip hỏng / không chọn tệp → báo lỗi
- ✅ E-AT-01 tải lên, liệt kê, tải về đúng nội dung, xem ảnh có CSP sandbox, xoá
- ✅ E-AT-02 từ chối: sai loại, đổi đuôi, rỗng; chỉ ảnh/pdf mới xem inline
- ✅ E-AT-03 cách ly + giới hạn số tệp mỗi mục; mục trong Thùng rác không nhận tệp
- ✅ E-AT-04 xoá vĩnh viễn mục thì tệp trên đĩa cũng bị xoá
- ✅ E-AI-01 trạng thái, bản nháp bài học, thẻ ôn hợp lệ; nội dung gửi đi có tiêu đề việc
- ✅ E-AI-02 trả lời sai định dạng → 502; vượt lượt mỗi ngày → 429; cách ly → 404
- ✅ E-AI-03 bản tóm tắt tuần chỉ gửi số liệu, không gửi tiêu đề/nội dung
- ✅ E-AI-04 chưa cấu hình AI → 503 và status.enabled=false
- ✅ E-PS-01 đăng ký, gửi thử, huỷ; địa chỉ không https bị từ chối
- ✅ E-PS-02 thiết bị hết hạn (410) bị xoá; lỗi thường tăng bộ đếm; thông báo mới được đẩy; cách ly
- ✅ E-SH-01 tạo liên kết, xem công khai (không có bài học/thẻ ôn/mục trong rác), thay liên kết thu hồi cái cũ, thu hồi
- ✅ E-SH-02 người khác không tạo/xem trạng thái/thu hồi liên kết của mình

**`knowledge.e2e-spec.ts`** — `[[ ]]` tự nối/xoá liên kết, backlink, bản đồ tri thức (9/9 đạt)

- ✅ tạo liên kết tự động khi tạo mục có nhắc tới mục khác (không phân biệt hoa thường)
- ✅ sửa nội dung: thêm nhắc thì thêm liên kết, bỏ nhắc thì xoá liên kết tự động
- ✅ liên kết tạo tay không bị xoá khi bỏ nhắc; nhắc trùng liên kết tay thì giữ bản tay
- ✅ không tự liên kết với chính mình; mục không tồn tại hoặc trong Thùng rác thì bỏ qua
- ✅ không bao giờ liên kết tới mục cùng tiêu đề của người dùng khác
- ✅ trùng tiêu đề trong cùng tài khoản: nối tới mục mới cập nhật nhất
- ✅ trả các mục đang hoạt động và liên kết giữa chúng; không có mục Thùng rác/Lưu trữ
- ✅ lọc theo Space
- ✅ người dùng khác không thấy nút hay cạnh của mình; cần đăng nhập; spaceId sai định dạng bị từ chối

**`loop-extras.e2e-spec.ts`** — Bậc A: tạo hàng loạt, Kho tri thức, xuất Markdown, nhãn liên kết, Kanban giữ thứ tự, thêm nhanh (13/13 đạt)

- ✅ E-SP-07 tạo 3 việc trong một lần, có nối tiếp phụ thuộc, vào đúng Không gian của ghi chú
- ✅ một dòng không có tên → 400 và KHÔNG tạo gì (một transaction); quá 20 dòng / rỗng → 400; cách ly → 404
- ✅ E-LB-01 trả ghi chú/tài liệu kèm số bài học, tiến độ áp dụng, thẻ ôn; trích đoạn bỏ mục bài học
- ✅ E-LB-02 lọc (has, type, search, spaceId) và sắp xếp
- ✅ E-LB-03 cách ly: không thấy kho của người khác; mục trong Thùng rác không hiện
- ✅ E-RF-15 đúng định dạng, đúng tên tệp, ngày giờ VN
- ✅ E-RL-01 sửa, xoá nhãn; quá 300 ký tự → 400; liên kết của người khác → 404
- ✅ E-KB-01 thả giữa hai thẻ giữ đúng thứ tự
- ✅ E-KB-02 thẻ lân cận chưa có thứ hạng → hệ thống tự đánh số lại cả cột rồi chèn đúng chỗ
- ✅ E-KB-03 kéo sang cột Xong: đổi trạng thái, có completedAt và khung hỏi đúc kết như PATCH /objects
- ✅ E-KB-04 lỗi: thẻ lân cận ở cột khác → 400; chính nó → 400; người khác → 404; không phải việc → 404
- ✅ E-QA-01 xem trước rồi tạo: tiêu đề, hạn, ưu tiên, Không gian, ước lượng
- ✅ E-QA-02 thiếu tiêu đề / rỗng / quá dài → 400; người khác không dùng được Không gian của mình

**`loop-reflect.e2e-spec.ts`** — Đúc kết: khung hỏi, ghi vào ghi chú, bỏ qua, hoàn tác, hàng chờ, các lỗi, cách ly (22/22 đạt)

- ✅ E-RF-01 việc 90 phút xong → có khung hỏi, lý do BIG, gợi ý ghi chú mới
- ✅ E-RF-02 việc 15 phút không liên kết → không có khung hỏi
- ✅ E-RF-03 ghi vào ghi chú gốc: đúng định dạng, sinh thẻ ôn, có liên kết Rút ra từ
- ✅ E-RF-04 ghi chú mới nằm đúng các Không gian của việc
- ✅ E-RF-05 bỏ qua → không hỏi lại và rời hàng chờ
- ✅ mục không tồn tại, trong Thùng rác, hoặc là Ghi chú
- ✅ nội dung: bỏ qua kèm chữ, rỗng, quá dài
- ✅ ghi chú đích: thiếu, sai loại, không phải ghi chú gốc
- ✅ bài học kèm ghi chép quá 10.000 ký tự
- ✅ E-RF-07 hoàn tác ghi vào ghi chú gốc: văn bản, liên kết và thẻ ôn về như cũ
- ✅ E-RF-07b hoàn tác khi ghi chú đã bị sửa đúng đoạn đó → 409, không xoá bừa
- ✅ E-RF-08 hoàn tác sau 10 phút → 409
- ✅ E-RF-09 hàng chờ: lọc đúng, sắp theo thời điểm xong giảm dần, phân trang
- ✅ E-RF-10 việc lặp: lần kế tiếp giữ tuỳ chọn "Không hỏi"
- ✅ E-RF-11 tài khoản tắt nhắc → không hỏi, hàng chờ vẫn xem được
- ✅ E-RF-12 đúc kết thủ công giữa chừng → sau đó xong không hỏi nữa
- ✅ E-RF-13 ghi chú đích vượt 100.000 ký tự → 400 và không đổi gì (toàn vẹn)
- ✅ E-RF-14 lịch sử bài học: lọc theo ngày giờ VN và loại bản bỏ qua
- ✅ E-RF-16 cách ly: người khác không đúc kết/ghi vào mục của mình
- ✅ E-RF-17 hoàn tác ghi chú mới → ghi chú vào Thùng rác, không xoá vĩnh viễn
- ✅ E-RF-18 sự kiện đã kết thúc chỉ đáng đúc kết khi có lý do; tài liệu đúc kết thủ công được
- ✅ reflectPref chỉ dành cho Việc/Sự kiện

**`loop-report-notify.e2e-spec.ts`** — Báo cáo vòng lặp (ranh giới tuần giờ VN), nhắc đúc kết, Admin không lộ nội dung, xuất dữ liệu (11/11 đạt)

- ✅ E-RP-01 đếm đúng đã đúc kết / bỏ qua / đang chờ, bài học, ghi chú lớn lên, việc sinh từ ghi chú
- ✅ E-RP-02 ranh giới tuần theo giờ Việt Nam: 23:30 Chủ nhật vào tuần cũ, 00:30 thứ Hai vào tuần sau
- ✅ không có việc đáng đúc kết → tỉ lệ null (không bịa số)
- ✅ E-NT-01/02 sự kiện vừa kết thúc trong Không gian bật nhắc → đúng một thông báo; đúc kết xong thì đã đọc
- ✅ E-NT-01b sự kiện chưa kết thúc, quá 12 giờ, hoặc Không gian không bật → không nhắc
- ✅ E-NT-03 tối Chủ nhật 20:05 giờ VN: một thông báo "Đúc kết tuần", không lặp lại trong tuần
- ✅ E-NT-03b chưa tới 20:00 Chủ nhật hoặc không phải Chủ nhật → không nhắc
- ✅ E-NT-04 tắt nhắc đúc kết hoặc đang giờ yên lặng → không có thông báo
- ✅ E-AD-01 thống kê Admin có khối loop và KHÔNG lộ nội dung bài học hay tiêu đề
- ✅ E-EX-01 xuất dữ liệu có reflections và nhãn liên kết
- ✅ thông số: việc lặp hằng ngày không bị hỏi; việc con không bị hỏi trừ khi sinh từ ghi chú

**`loop-spawn.e2e-spec.ts`** — Tạo việc từ ghi chú, ma trận liên kết, tiến độ áp dụng, huy hiệu, ôn nhanh, mẫu "Học một kỹ năng mới" (12/12 đạt)

- ✅ E-SP-01 tạo việc: vào đúng các Không gian của ghi chú, liên kết "Sinh từ" mang đoạn trích
- ✅ E-SP-01b spaceIds rỗng → Hộp nhận; tiêu đề tự nhập thắng đoạn trích; nguồn là Tài liệu
- ✅ E-SP-02 sự kiện thiếu giờ bắt đầu → 400; có giờ → tạo được
- ✅ E-SP-03 nguồn sai loại / ở Thùng rác / thiếu tên
- ✅ E-SP-04 ma trận loại liên kết, nguyên văn thông báo
- ✅ E-SP-05 tiến độ áp dụng: việc huỷ không tính, sự kiện đã qua tính là xong
- ✅ E-SP-06 huy hiệu theo Không gian: pending / lessons / applied; Không gian lạ → 404
- ✅ E-SP-09 đổi loại một việc đã sinh từ ghi chú → gỡ liên kết không còn hợp lệ, reflectPref về AUTO
- ✅ E-SP-10 tiêu đề lấy từ đoạn trích theo luật (gạch đầu dòng, [[ ]], tiêu đề markdown)
- ✅ E-SP-11 cách ly: người khác không tạo việc từ ghi chú của mình
- ✅ E-ST-01 ôn nhanh: GET /study/due?noteIds= chỉ trả thẻ của ghi chú đó; hiện trong thông tin việc sắp hạn
- ✅ E-TP-01 mẫu "Học một kỹ năng mới": ghi chú lộ trình, 3 việc sinh từ ghi chú, phụ thuộc nối tiếp, bật nhắc đúc kết

**`notifications.e2e-spec.ts`** — Quét, chống trùng, cài đặt, giờ yên lặng, mở khoá, bản tin, cách ly (16/16 đạt)

- ✅ tạo thông báo sắp đến hạn, quét lại không tạo trùng, đổi hạn chót thì báo lại
- ✅ quá hạn: nhắc một lần mỗi ngày; quá hạn hơn 7 ngày hoặc chưa tới giờ nhắc thì bỏ qua
- ✅ sự kiện sắp diễn ra được nhắc; việc đã xong / Thùng rác / Lưu trữ thì không
- ✅ người dùng bị khoá không nhận thông báo
- ✅ mặc định nhắc trước 1 ngày; đổi còn 5 phút thì việc còn 2 giờ không được nhắc
- ✅ tắt từng loại thì loại đó không được tạo
- ✅ giờ yên lặng: đang trong khoảng yên lặng thì không tạo; ra khỏi khoảng thì tạo
- ✅ kiểm tra dữ liệu cài đặt: nhắc trước 1 phút, giờ yên lặng 2000 → 400
- ✅ đánh dấu Task xong thì xoá nhắc hạn chưa đọc của nó
- ✅ đưa vào Thùng rác cũng xoá nhắc hạn chưa đọc
- ✅ báo "được mở khoá" chỉ khi mọi việc tiền đề đã xong
- ✅ bản tin gộp việc đến hạn hôm nay + quá hạn + sự kiện; gửi lại không trùng; không có gì thì không gửi
- ✅ nhắc ôn tập khi có từ 5 thẻ đến hạn, một lần mỗi ngày
- ✅ đánh dấu đã đọc, đọc tất cả, xoá, đếm chưa đọc, lọc chưa đọc
- ✅ người khác không đọc / đánh dấu / xoá được thông báo của mình; read-all chỉ ảnh hưởng của mình
- ✅ phát thông báo hệ thống: gửi cho mọi người dùng không bị khoá, không gửi lặp

**`objects-list.e2e-spec.ts`** — limit/offset/X-Total-Count (5/5 đạt)

- ✅ trả header X-Total-Count là tổng số mục khớp, không phụ thuộc limit
- ✅ offset bỏ qua đúng số mục và không trùng với trang trước
- ✅ tổng số tính theo bộ lọc (tìm kiếm)
- ✅ từ chối limit vượt 500, limit = 0, offset âm
- ✅ mặc định vẫn trả đủ khi ít hơn giới hạn

**`password-reset.e2e-spec.ts`** — Quên/đặt lại mật khẩu (token băm, hết hạn, một lần) (9/9 đạt)

- ✅ email có thật và không có thật đều nhận cùng một phản hồi; chỉ email có thật nhận thư
- ✅ đặt lại thành công: mật khẩu cũ hết hiệu lực, mật khẩu mới đăng nhập được
- ✅ token chỉ dùng được một lần
- ✅ token hết hạn bị từ chối
- ✅ yêu cầu mới vô hiệu hoá liên kết cũ chưa dùng
- ✅ CSDL chỉ lưu băm của token, không lưu token gốc
- ✅ token sai định dạng hoặc không tồn tại; mật khẩu mới quá ngắn
- ✅ đặt lại mật khẩu cũng gỡ khoá tạm do nhập sai nhiều lần
- ✅ tài khoản bị Admin khoá không nhận thư đặt lại; email sai định dạng bị từ chối

**`planning.e2e-spec.ts`** — Phụ thuộc/việc con (cấm vòng), gợi ý hôm nay, cảnh báo dời hạn (9/9 đạt)

- ✅ cấm tạo vòng phụ thuộc trực tiếp và gián tiếp (A→B→C→A)
- ✅ chỉ áp dụng giữa các Task (Note/Event/Reference bị từ chối)
- ✅ một việc chỉ có một việc cha và không có vòng cha–con
- ✅ dời hạn việc tiền đề vượt hạn của việc đang chờ nó → trả planningWarnings
- ✅ việc phía sau đã xong thì không cảnh báo
- ✅ việc bị chặn không được gợi ý; xong tiền đề thì được mở khoá
- ✅ việc đã huỷ/ở Thùng rác không tính là tiền đề đang chặn
- ✅ thời gian ước lượng cộng vào mức tải; Note không có thời gian ước lượng
- ✅ người dùng khác không thấy việc của mình trong gợi ý

**`recurrence.e2e-spec.ts`** — Task/Event lặp lại, không sinh trùng, kiểm tra luật (12/12 đạt)

- ✅ xong Task hằng tuần thì sinh Task mới: hạn +7 ngày, trạng thái TODO, giữ Không gian và thông tin
- ✅ không sinh trùng khi mở lại rồi đánh dấu xong lần nữa
- ✅ lưu lại (gửi lại nguyên luật) một Task đã xong thì không sinh trùng khi mở lại rồi xong nữa
- ✅ làm trễ nhiều ngày: lần sau là mốc đầu tiên trong tương lai, không sinh một chuỗi việc quá khứ
- ✅ hết hạn lặp (until) thì không sinh nữa
- ✅ Task thường (không lặp) xong thì không sinh gì
- ✅ bộ quét sinh lần kế tiếp khi sự kiện đã bắt đầu, giữ nguyên độ dài; quét lại không sinh trùng
- ✅ sự kiện chưa bắt đầu thì chưa sinh
- ✅ Note / Reference không lặp được; Task cần hạn chót; Event cần giờ bắt đầu
- ✅ luật sai bị từ chối: kiểu lạ, khoảng 0, khoảng 53, ngày sai
- ✅ thêm / bỏ luật lặp bằng cách sửa; bỏ hạn chót khi đang lặp thì bị từ chối
- ✅ chuyển loại sang Note thì luật lặp bị bỏ; CSDL chặn luật lặp trên Note khi đi đường tắt

**`reports.e2e-spec.ts`** — Báo cáo tuần (7/7 đạt)

- ✅ báo cáo trống cho người dùng mới; tuần có đủ 7 ngày bắt đầu từ thứ Hai
- ✅ việc vừa xong được tính vào hôm nay; mở lại thì không còn tính (completedAt được xoá)
- ✅ sửa tiêu đề việc đã xong không làm dịch chuyển thời điểm hoàn thành sang tuần khác
- ✅ tỉ lệ đúng hạn và so với tuần trước
- ✅ thống kê học tập: lượt ôn, tỉ lệ nhớ, phút tập trung, số ngày hoạt động
- ✅ thống kê theo Không gian chỉ gồm việc đã xong trong tuần
- ✅ cách ly dữ liệu giữa người dùng; kiểm tra tham số

**`security.e2e-spec.ts`** — Khoá tạm sau 5 lần sai, giới hạn tần suất, header helmet (7/7 đạt)

- ✅ sai mật khẩu 5 lần thì bị khoá tạm; đúng mật khẩu trong lúc khoá vẫn bị từ chối, cùng một thông báo
- ✅ hết thời gian khoá thì đăng nhập lại được và bộ đếm được đặt lại
- ✅ đăng nhập đúng xen giữa các lần sai thì bộ đếm được đặt lại (không khoá oan)
- ✅ email không tồn tại trả đúng cùng thông báo như sai mật khẩu (không lộ tài khoản)
- ✅ khoá tạm do nhập sai không ảnh hưởng tài khoản khác
- ✅ giới hạn tần suất: vượt số lần cho phép trên endpoint đăng nhập thì bị 429
- ✅ có header bảo mật của helmet và không lộ X-Powered-By

**`space-templates.e2e-spec.ts`** — Tạo Không gian từ mẫu (8/8 đạt)

- ✅ liệt kê các mẫu với số việc và số ghi chú
- ✅ tạo từ mẫu "project": Không gian + đủ mục + đúng liên kết phụ thuộc
- ✅ tạo từ mẫu "project": Không gian + đủ mục + đúng liên kết phụ thuộc
- ✅ tạo từ mẫu "freelance": Không gian + đủ mục + đúng liên kết phụ thuộc
- ✅ tạo từ mẫu "skill": Không gian + đủ mục + đúng liên kết phụ thuộc
- ✅ việc phía sau trong chuỗi mẫu bị chặn, việc đầu chuỗi gợi ý được ngay
- ✅ đặt tên riêng; tạo nhiều lần không trùng dữ liệu; dữ liệu thuộc đúng người tạo
- ✅ mẫu không tồn tại → 404; thiếu mã mẫu hoặc tên quá dài → 400; mục Note không có trạng thái

**`space.e2e-spec.ts`** — Tiến độ, ghim, sắp xếp, công cụ bật/tắt (10/10 đạt)

- ✅ tính done/total chỉ trên Task đang hoạt động, bỏ việc đã huỷ và mục trong Thùng rác
- ✅ Không gian rỗng có progress 0/0; người khác không xem được (404)
- ✅ tạo và sửa goal + dueDate; xoá bằng null/rỗng
- ✅ ghim một mục chỉ ảnh hưởng Space đó (mục nằm ở 2 Space)
- ✅ đặt lại thứ tự theo danh sách gửi lên
- ✅ từ chối khi danh sách có mục không thuộc Space, trùng lặp, hoặc sai định dạng
- ✅ người khác không ghim / sắp xếp được trong Space của mình, kể cả khi biết id
- ✅ ghim mục không nằm trong Space → 404
- ✅ lưu cờ công cụ hợp lệ, gộp với giá trị cũ, bỏ khoá lạ và giá trị không phải boolean
- ✅ sanitizeSettings: mặc định rỗng, không nhận giá trị lạ

**`study.e2e-spec.ts`** — Thẻ ôn, SM-2 qua API, ôn theo ngữ cảnh, phiên học, thống kê (10/10 đạt)

- ✅ đồng bộ thẻ từ Note: tạo, cập nhật đáp án, xoá thẻ không còn trong nội dung
- ✅ đồng bộ lại không làm mất tiến độ ôn của thẻ đã có
- ✅ chỉ tạo thẻ từ Note (Task bị từ chối)
- ✅ ôn thẻ: chấm Nhớ thì thẻ hết hạn ôn; chấm Quên thì hiện lại sau 10 phút
- ✅ ôn theo ngữ cảnh: thẻ của Note liên kết với việc sắp đến hạn được xếp lên đầu
- ✅ thẻ của Note trong Thùng rác không xuất hiện khi ôn
- ✅ người khác không đồng bộ, xem, ôn thẻ của mình (404) và không thấy thẻ trong danh sách ôn
- ✅ phiên học tập trung: ghi số phút, kiểm tra giới hạn, không gắn vào mục của người khác
- ✅ thống kê: số lượt ôn hôm nay, phút học, chuỗi ngày và 7 ngày gần nhất
- ✅ CSDL chặn phiên học sai dù đi đường tắt (CHECK constraint)

---

*Tài liệu tiếp theo: [11_Deployment.md](11_Deployment.md)*  
*Quay lại mục lục: [docs/README.md](README.md)*
