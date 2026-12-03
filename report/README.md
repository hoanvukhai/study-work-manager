# Report — Bản nháp báo cáo tốt nghiệp

> **Viết báo cáo ĐATN (từ 24/11/2026): dùng [`docs/bao-cao/`](../docs/bao-cao/00_README.md)** — mục lục, nội dung từng chương, hình, bảng, tài liệu tham khảo theo bản hệ thống hiện tại. Bản nháp trong thư mục này (12/11) mô tả bản cũ.

Thư mục này chứa **bản nháp** báo cáo tốt nghiệp viết bằng Markdown. Mỗi chương viết lại (paraphrase) từ tài liệu trong `docs/` và `spec/`, rồi gộp thành bản Word/PDF theo mẫu của trường.

> **Cập nhật 12/11/2026.** Dàn ý năm chương viết lại theo bản hiện tại (sau QD-30, có vòng Tri–Hành và làm nhóm); Chương 2 thêm phần cơ sở lý thuyết (nguồn: [spec/01 §9](../spec/01_Tam_Nhin_Va_Nguyen_Tac.md)); hình sơ đồ trỏ tới bộ hình sinh từ mã nguồn (`python tools/gen_diagrams.py`, xem [diagrams/README](../diagrams/README.md) mục 5); danh mục tài liệu tham khảo bổ sung các nguồn lý thuyết.

---

## Ánh xạ: tài liệu nguồn → chương báo cáo

| Chương | Nội dung | Tài liệu nguồn |
|---|---|---|
| 1. Tổng quan | Lý do chọn đề tài, mục tiêu OBJ-01 → OBJ-10, đối tượng và phạm vi, phương pháp | [docs/01](../docs/01_Research.md) §1, §5–8 · đề cương đã nộp (ngoài repo) · [plan/](../plan/) |
| 2. Cơ sở lý thuyết và phân tích yêu cầu | Học từ trải nghiệm, ôn tập ngắt quãng, SM-2; khảo sát ứng dụng; yêu cầu; user story; use case | [spec/01 §9](../spec/01_Tam_Nhin_Va_Nguyen_Tac.md) · [docs/01](../docs/01_Research.md) §2–5 · [docs/02](../docs/02_Requirement.md) · [docs/03](../docs/03_Functional_Analysis.md) |
| 3. Thiết kế hệ thống | Kiến trúc, module, quyết định thiết kế, bảo mật, mô hình nghiệp vụ, vòng Tri–Hành, CSDL, API, giao diện | [docs/04](../docs/04_System_Architecture.md) → [docs/08](../docs/08_UI_UX_Design.md) · [spec/03](../spec/03_Vong_Lap_Loi.md) |
| 4. Xây dựng, kiểm thử, triển khai | Công nghệ, cấu trúc mã, điểm kỹ thuật, kết quả kiểm thử, triển khai, đánh giá người dùng | [docs/09](../docs/09_Implementation.md) → [docs/11](../docs/11_Deployment.md) · [docs/15](../docs/15_Kiem_Thu_Thu_Cong.md) · [spec/07](../spec/07_Kiem_Thu_Va_Danh_Gia.md) |
| 5. Kết luận và hướng phát triển | Kết quả theo mục tiêu, hạn chế, hướng phát triển | [docs/12](../docs/12_Report_Notes.md) |
| Phụ lục (gợi ý) | Hướng dẫn sử dụng, đặc tả use case đầy đủ, từ điển dữ liệu đầy đủ, danh sách endpoint | [docs/14](../docs/14_Huong_Dan_Su_Dung.md) · docs/03 §3 · docs/06 §3 · docs/07 §2 |

Chuẩn bị bảo vệ: [docs/12](../docs/12_Report_Notes.md) (số liệu, câu hỏi hội đồng), [spec/07 §5](../spec/07_Kiem_Thu_Va_Danh_Gia.md) (kịch bản demo 5–7 phút).

---

## Việc cần làm trước khi chép số liệu và hình vào báo cáo

1. **Chạy lại toàn bộ kiểm thử** rồi sinh lại doc 10 (lần chạy đầy đủ gần nhất là 31/10): lệnh ở đầu `tools/gen_docs.py`. Ghi ngày chạy vào báo cáo.
2. **Chụp lại ảnh giao diện** bản sau QD-30 (danh sách ở [docs/08 §10](../docs/08_UI_UX_Design.md)) vào `images/ch4/`.
3. **Hình sơ đồ:** lấy ở `diagrams/exports/`, sinh bằng `python tools/gen_diagrams.py` ([danh sách](../diagrams/README.md) mục 5): Use Case tổng quan, hai sơ đồ hoạt động của vòng Tri–Hành, kiến trúc triển khai, Domain Model, ERD tổng quan và bốn ERD chi tiết, vòng Tri–Hành. **Không dùng** các hình vẽ từ tháng 9–10: `03_UseCase_00_Overview.png`, `05_Domain_Model.png`, `06_ERD.png`, `erd-logic.png`, `04_System_Architecture.png`.
4. **Số liệu đánh giá thực nghiệm** (nếu làm): đo hiệu năng và khảo sát SUS theo [spec/07](../spec/07_Kiem_Thu_Va_Danh_Gia.md) §3 và §6.
5. **Bảng so sánh ứng dụng** ở spec/01 §9 là bản nháp: mở từng ứng dụng kiểm chứng từng ô, ghi ngày kiểm tra.
6. **Tài liệu tham khảo:** đối chiếu thông tin xuất bản từng nguồn trong [references/bibliography.md](references/bibliography.md) và đổi sang chuẩn trích dẫn của trường.

---

## Cấu trúc thư mục

```
report/
├── README.md                 ← File này
├── drafts/
│   ├── ch1_overview.md       ← Chương 1: Tổng quan
│   ├── ch2_analysis.md       ← Chương 2: Cơ sở lý thuyết và phân tích yêu cầu
│   ├── ch3_design.md         ← Chương 3: Thiết kế hệ thống
│   ├── ch4_implementation.md ← Chương 4: Xây dựng, kiểm thử, triển khai
│   └── ch5_conclusion.md     ← Chương 5: Kết luận và hướng phát triển
├── images/
│   ├── ch2/                  ← Use case, ảnh khảo sát
│   ├── ch3/                  ← Sơ đồ (chép từ diagrams/exports/)
│   └── ch4/                  ← Ảnh chụp ứng dụng
└── references/
    └── bibliography.md       ← Tài liệu tham khảo
```

---

## Cách viết

```
Bước 1: Đọc dàn ý chương trong drafts/ — mỗi mục ghi rõ lấy từ tài liệu nào, mục nào
Bước 2: Viết lại bằng lời của mình, thêm câu dẫn nối các ý; bảng dài để phụ lục
Bước 3: Chép hình vào images/ (sơ đồ từ diagrams/exports/, ảnh chụp ứng dụng)
Bước 4: Gộp thành bản Word theo mẫu trường; đánh số hình, bảng; lập danh mục
```

## Lưu ý khi viết báo cáo

- **Không viết lại từ đầu:** nội dung đã có trong `docs/` và `spec/`, chỉ cần viết lại và nối ý.
- **Thống nhất tên gọi** theo giao diện ([docs/14](../docs/14_Huong_Dan_Su_Dung.md)): Không gian, Việc, Ghi chú, Sự kiện, Tài liệu, Hôm nay, Đúc kết, Ôn tập, Cần học, Mốc. Tên sản phẩm: **Tri Hành**.
- **Tính năng đã gỡ** (môn học, thời khoá biểu, điểm — QD-30) chỉ nhắc ở phần phạm vi và quá trình thiết kế, kèm lý do; không mô tả như tính năng đang có.
- **Nói thẳng điểm chưa làm** (xác thực email, huỷ phiên khi đổi mật khẩu, xoá tài khoản...) ở Chương 5, khớp với docs/12 §4.
- **Liên kết chéo:** mỗi quyết định thiết kế ở Chương 3 trỏ được về vấn đề hay yêu cầu ở Chương 1–2 (vì sao có bảng này, vì sao có màn hình này).
- **Hình và bảng** đều có số và chú thích, nhắc tới trong lời văn trước khi xuất hiện.
- Nếu trường yêu cầu khai báo việc dùng công cụ AI khi làm đồ án, ghi ở mục Phương pháp (Chương 1) đúng phạm vi đã dùng.
