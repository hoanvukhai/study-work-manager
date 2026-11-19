# 13 — Phản hồi kiểm thử tay sau khi tách học khỏi làm (19/11/2026)

> Cách làm: Hoàn test từng mục trên giao diện, nói kết quả và nhận xét; Claude ghi vào bảng. Mã: BUG lỗi · MOD sửa · DEL bỏ · ADD thêm · TODO để sau. Chỗ nào chưa test để trống.
> Test tự động đã đạt: backend 203, Playwright core 24, stories 7, `next build`.

| # | Mục kiểm | Kết quả | Nhận xét / mã |
|---|---|:-:|---|
| 1 | Menu trái: nhóm Làm (Việc, Lịch, Mốc) và Học (Ghi chú, Ôn tập, Tập trung), rồi Báo cáo tuần, Chức năng; không có Đúc kết, Cần học | | |
| 2 | Hôm nay: không còn khối Chờ đúc kết, Đang áp dụng, Ôn nhanh | | |
| 3 | Làm xong một việc: không hiện hộp «Bạn rút ra gì?» | | |
| 4 | Ghi chú: ＋ Thêm thẻ tạo dòng `Hỏi :: Đáp` dưới `## Ghi nhớ`, thẻ có trong Ôn tập | | |
| 5 | Tập trung (/focus): đồng hồ chạy được | | |
| 6 | Báo cáo tuần (/reports): có số liệu, không còn thẻ Vòng Tri–Hành | | |
| 7 | Đường cũ /reflect, /reflections, /learning chuyển về trang còn tồn tại | | |
| 8 | Dữ liệu cũ (bài học, Cần học) vẫn mở được, nhãn «(cũ)»; xuất dữ liệu còn reflections | | |
| 9 | Chức năng của Không gian: không còn Cần học, nhắc đúc kết | | |

## Ý kiến thêm trong lúc dùng

(ghi tại đây)
