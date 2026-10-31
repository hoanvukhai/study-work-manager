# 08 — Lộ trình, điều kiện "xong", sửa tài liệu và báo cáo

> **Giả định lịch:** nộp quyển khoảng giữa tháng 12/2026, bảo vệ sau đó. **Chưa có ngày chính xác.** Khi biết, sửa các mốc ở §1 và mốc "đóng băng tính năng".

---

## 1. Lịch theo đợt

| Đợt | Thời gian | Nội dung | Kết quả cần có |
|---|---|---|---|
| **0** | 31/10 | Viết bộ đặc tả `spec/`; đưa bộ sinh tài liệu vào `tools/gen_docs.py` | ✅ Xong |
| **1 — Lõi** | 01/11 – 08/11 | **Máy chủ** (01–03/11): migration 13, hàm thuần, `loop` module, sửa `objects`/`relations`/`reports`/`study`/`notifications`/`spaces`, unit + e2e. **Giao diện** (04–07/11): `ReflectionProvider`, `ReflectDialog`, khối trong khung chi tiết, `SpawnDialog`, lăng kính, bản đồ, Tổng quan, Báo cáo tuần, cài đặt, Sidebar, nhận diện. **Hoàn thiện** (08/11): mẫu `skill`, dữ liệu mẫu, sinh lại tài liệu 06/07/10. | L1–L8 đạt AC ở [03](03_Vong_Lap_Loi.md); test cũ + mới xanh |
| **2 — Bậc A** | 09/11 – 15/11 | A1 → A2 → A3 → A8 → A7 → A4 → A6 → A5 | Mỗi mục một commit, có test |
| **Kiểm thử chung #1** | 16/11 – 17/11 | Bạn + Claude + Gemini chạy checklist M-01…M-25 ([07 §4](07_Kiem_Thu_Va_Danh_Gia.md)) và các kiểm tra thủ công cũ | Danh sách lỗi trong `plan/01` |
| **3 — Bậc B + sửa lỗi** | 16/11 – 29/11 | Sửa lỗi từ kiểm thử trước; sau đó B6 → B1 → B2 → B3 → B4 → B7 → B5 | Mỗi mục một commit |
| **Khảo sát người dùng** | 23/11 – 29/11 | 5–8 bạn dùng thử theo [07 §6](07_Kiem_Thu_Va_Danh_Gia.md) | Số liệu SUS + V1–V4 |
| **Đóng băng tính năng** | **30/11** | Từ đây chỉ sửa lỗi. Bậc C chỉ làm nếu không ảnh hưởng phần đã ổn định. | — |
| **4 — Bậc C (nếu dư)** | 30/11 – 06/12 | C1-lite → (C1 nếu thật sự dư) → C3 → C4… | Hoặc chuyển sang Chương 5 |
| **Báo cáo** | **09/11 → ~12/12** (song song) | Chương 1–2 viết sớm (09–22/11, không phụ thuộc code); Chương 3–4 từ 23/11; ảnh chụp màn hình sau khi đóng băng (30/11–05/12); Chương 5 + tài liệu tham khảo; soát lỗi | Bản nộp |
| **Bảo vệ** | Tuần cuối | Slide, video demo dự phòng, tập trình bày theo kịch bản [07 §5](07_Kiem_Thu_Va_Danh_Gia.md) | — |

**Thứ tự ưu tiên khi thiếu thời gian:** Lõi > Báo cáo > Kiểm thử chung > Bậc A > Khảo sát > Bậc B > Bậc C. **Báo cáo không bao giờ bị hy sinh cho tính năng.**

---

## 2. Điều kiện "xong" cho mỗi mục (Definition of Done)

1. Code đúng spec; chỗ nào lệch spec thì **sửa spec trước** (ghi lý do vào `plan/05_Nhat_Ky.md`).
2. `npx tsc --noEmit` sạch ở cả `backend/` và `frontend/`.
3. `npm test` và `npm run test:e2e` xanh (cũ + mới). Cần `docker compose up -d`; chạy xong thì `docker compose stop` nếu lúc đầu đang tắt.
4. **Build thật chạy được:** `npx nest build && node dist/main.js` mở được `/api/docs`; `next build` thành công. (Bài học 31/10: test xanh nhưng bản build vẫn có thể lỗi.)
5. Xem nhanh trên trình duyệt các màn hình bị ảnh hưởng (sáng/tối, rộng 390px).
6. Sinh lại tài liệu tự động:
   ```bash
   cd backend
   npx jest --json --outputFile=../tools/.test-results/unit.json
   npx jest --config test/jest-e2e.json --runInBand --json --outputFile=../tools/.test-results/e2e.json
   cd .. && python -X utf8 tools/gen_docs.py
   ```
   Nếu báo thiếu thư mục `tools/.test-results/` thì tạo trước (`mkdir -p tools/.test-results`).
7. Đánh dấu `[x]` ở [README §5](README.md#5-trạng-thái-thực-hiện), ghi `plan/05_Nhat_Ky.md`.
8. **Commit trên máy (không push)**, ghi rõ mã chức năng, ví dụ `[feat] L1 Đúc kết: …`. Bạn tự push khi muốn.

---

## 3. Việc chuẩn bị cho Đợt 1 (làm đầu tiên)

- [ ] Thêm `@MaxLength(100000)` cho `description` trong `create/update-object.dto.ts` ([02 §8](02_Mo_Hinh_Du_Lieu.md#8-ảnh-hưởng-tới-phần-đã-có)).
- [ ] Sửa thông báo enum của `CreateRelationDto` (liệt kê 6 loại).
- [ ] Viết hàm thuần và unit test **trước**, rồi mới viết service: `reflect-rules`, `lesson`, `spawn-text`, `loop-metrics`.
- [ ] Mở rộng `ObjectsService.create(userId, dto, opts?)` với `extraSpaceIds`, `spawnedFrom` (dùng cho L2 và mẫu `skill`).
- [ ] `ReflectionContextService.loadContexts(userId, ids, now)`: một hàm nạp theo lô dùng chung cho khung hỏi, hàng chờ, huy hiệu, báo cáo, thông báo.

---

## 4. Sửa tài liệu và báo cáo sau khi code

> Làm ở **Đợt Báo cáo** (sau khi đóng băng), trừ các tài liệu sinh tự động (06, 07, 10) thì chạy lại sau mỗi mục.

| Tài liệu | Sửa gì | Lấy từ |
|---|---|---|
| `README.md` | Mở đầu: tên **Tri Hành**, khẩu hiệu, câu định vị, sơ đồ vòng lặp; câu "Todoist + Anki + Obsidian" chuyển xuống mục so sánh; thêm `spec/`, `tools/` vào cấu trúc thư mục; cập nhật số liệu (bảng, endpoint, test) | spec/01 §1, §3 |
| `docs/01_Research.md` | Vấn đề (viết mềm); bảng công cụ thêm Anki, Obsidian, RemNote, Capacities/Anytype, Sunsama; người dùng mục tiêu giữ | spec/01 §2, §9 |
| `docs/02_Requirement.md` | Thêm nhóm **FR-LOOP-01…18**, BR-LOOP, NFR-LOOP; mở rộng đã làm thì thêm FR tương ứng | spec/README §4, spec/03 |
| `docs/03_Functional_Analysis.md` | Use case mới: *Đúc kết*, *Tạo việc từ ghi chú*, *Xem hàng chờ*, *Ôn nhanh trước khi làm*; sơ đồ hoạt động của vòng lặp | spec/03 |
| `docs/04_System_Architecture.md` | Module `loop` (+ `LoopCoreModule`); luồng: `PATCH` Xong → tính khung hỏi → `ReflectionProvider`; QD-18…24 vào Decision Log | spec/03 §0, spec/01 §7 |
| `docs/05_Domain_Model.md` | Thực thể **Reflection**; 6 loại liên kết; vẽ lại sơ đồ miền (bỏ Tag) | spec/02 |
| `docs/06`, `07`, `10` | **Sinh lại tự động** (`tools/gen_docs.py`); `docs/10` thêm mục hiệu năng (07 §3) và kết quả khảo sát (07 §6) | — |
| `docs/08_UI_UX_Design.md` | Sidebar nhóm; lăng kính; khung đúc kết; khối trong khung chi tiết; bản đồ có vòng lặp | spec/05 |
| `docs/09_Implementation.md` | Thêm thuật toán tự cài: luật đúc kết có lý do, chèn/gỡ bài học, (A7) xếp hạng phân số, (A8) phân tích câu tiếng Việt, (B4) xếp lịch | spec/03, spec/06 |
| `docs/11_Deployment.md` | Biến môi trường mới (AI, VAPID, `UPLOAD_DIR`, `APP_URL`) nếu làm B1/B2/B3/B5; volume `uploads` | spec/06 |
| `docs/12_Report_Notes.md` | Điểm nổi bật số 1 thành **vòng Tri–Hành**; câu hỏi hội đồng mới (xem dưới); số liệu mới | spec/01 |
| `docs/13_…` | Cập nhật kiến trúc chi tiết theo module mới | — |
| `diagrams/` | Vẽ lại ERD (13 bảng) và Domain Model; thêm sơ đồ vòng Tri–Hành | spec/01 §3, spec/02 |
| `plan/02_Quyet_Dinh.md` | Thêm QD-18…24 (tóm tắt + liên kết tới spec) | spec/01 §7 |

**Báo cáo** (`report/drafts/`):

| Chương | Nội dung chính |
|---|---|
| 1 — Tổng quan | Lý do: vấn đề rời rạc giữa làm, học, nhớ (spec/01 §2); mục tiêu: xây hệ thống vòng Tri–Hành; phạm vi; phương pháp (làm theo đợt, test tự động, khảo sát) |
| 2 — Cơ sở lý thuyết và khảo sát | Kolb, Schön, Rolfe, Gollwitzer, ôn tập ngắt quãng (Ebbinghaus, SM-2), GTD; bảng so sánh ứng dụng (đã tự kiểm chứng); công nghệ |
| 3 — Phân tích và thiết kế | Yêu cầu (FR/NFR), use case, mô hình dữ liệu (Object đa hình + Relation + Reflection), quyết định thiết kế (QD-01…24), giao diện |
| 4 — Hiện thực và kiểm thử | Module, thuật toán tự cài (kèm giả mã), ảnh chụp màn hình, kết quả test (số lượng, nhóm), hiệu năng, khảo sát người dùng |
| 5 — Kết luận | Đạt được gì; hạn chế (mẫu khảo sát nhỏ, token ở localStorage nếu chưa làm C3…); hướng phát triển = phần bậc B/C chưa làm (đã có đặc tả) |

**Câu hỏi hội đồng có thể hỏi thêm** (bổ sung vào `docs/12`):

| Câu hỏi | Hướng trả lời |
|---|---|
| Sao không gộp việc và ghi chú như Notion? | QD-19: việc có lúc kết thúc, kiến thức sống lâu; gộp thì bài học bị lưu trữ theo việc |
| Hỏi "Bạn rút ra gì?" mỗi lần xong việc có phiền không? | Chỉ hỏi khi đáng (luật có lý do), có Bỏ qua/Để sau, 3 tầng tắt, Kanban chỉ hiện toast; số liệu khảo sát V2 |
| Vòng lặp có thật sự giúp học tốt hơn không? | Không khẳng định quá: hệ thống *hỗ trợ* chu trình Kolb; có số liệu sử dụng (tỉ lệ đúc kết) và khảo sát ý kiến; đo hiệu quả học tập dài hạn là hướng phát triển |
| Khác Anki ở đâu? | Thẻ ôn sinh từ ghi chú và từ bài học thực tế; được ưu tiên trước việc sắp làm |
| AI ở đâu? | Bậc B1 (nếu làm): chỉ gợi ý, người dùng duyệt, tắt mặc định; nếu không làm thì là hướng phát triển |

---

## 5. Rủi ro và cách giảm

| Rủi ro | Mức | Cách giảm |
|---|---|---|
| Ôm quá nhiều tính năng, thiếu thời gian viết báo cáo | Cao | Đóng băng 30/11; báo cáo viết song song từ 09/11; thứ tự ưu tiên ở §1 |
| Khung hỏi gây phiền, người dùng tắt luôn | Trung bình | Luật "đáng đúc kết" có ngưỡng, Bỏ qua/Để sau, toast ở Kanban, 3 tầng tắt; khảo sát V2 để kiểm chứng |
| Sửa `ObjectsService` làm hỏng tính năng cũ | Trung bình | Chỉ thêm, không đổi hình dạng API; 235 test cũ chạy sau mỗi bước |
| Bản build lỗi dù test xanh (đã gặp ngày 31/10) | Trung bình | Bước 4 của DoD: chạy `node dist/main.js` thật |
| Đường dẫn có chữ "Đ" (ĐATN) gây lỗi công cụ | Thấp | Đã biết (Swagger plugin, `print` của Python); kiểm tra build thật và dùng `python -X utf8` |
| Bậc C (cộng tác nhóm) làm dở dang | Trung bình | Chỉ bắt đầu khi A + B xong; làm C1-lite trước (1 buổi, độc lập) |
| B1 phụ thuộc khoá API / chi phí | Thấp | Tắt mặc định; A8 thay được phần phân tích câu; giới hạn lượt mỗi ngày |
| Thông báo đẩy không chạy trên iPhone | Thấp | Ghi rõ điều kiện iOS 16.4+ và cài lên màn hình chính; demo bằng Android/Chrome |
| Tên "Tri Hành" trùng sản phẩm khác | Thấp | Tra trước khi in; đổi tên chỉ cần sửa `brand.ts` + README |

---

## 6. Báo cáo thầy (mail tuần tới)

Gợi ý nội dung cho mail tuần này (viết theo phong cách mail cũ, ngắn):
- Đã chốt định hướng: nối ba phần (kế hoạch, học tập, tri thức) thành **vòng lặp "làm xong thì đúc kết, kiến thức chia thành việc"**, đặt tên sản phẩm **Tri Hành**, giữ nguyên tên đề tài.
- Đã viết xong bản đặc tả chi tiết cho hướng này.
- Tuần tới: làm phần lõi của vòng lặp (đúc kết khi xong việc, tạo việc từ ghi chú, chỉ số trong báo cáo tuần).
- **Hỏi thầy:** thầy có đồng ý với định hướng và tên sản phẩm không; ngày nộp quyển chính xác.

---

## 7. Câu hỏi còn mở

| # | Câu hỏi | Ảnh hưởng | Mặc định nếu chưa trả lời |
|---|---|---|---|
| 1 | Ngày nộp quyển và ngày bảo vệ chính xác? | Mốc đóng băng, thời gian khảo sát | Nộp giữa tháng 12, đóng băng 30/11 |
| 2 | Thầy có ý kiến gì về định hướng vòng lặp và tên "Tri Hành"? | Câu chữ ở README, báo cáo | Theo spec |
| 3 | Bậc B1 dùng nhà cung cấp AI nào (có khoá API nào sẵn)? | Bộ chuyển đổi cần viết trước | Viết giao diện chung, cài `anthropic` và `gemini` |
| 4 | Khảo sát: có 5–8 bạn sẵn sàng dùng thử 30–40 phút không? | Chương 4 có số liệu thực nghiệm hay không | Có; nếu không đủ người thì ghi rõ hạn chế |
