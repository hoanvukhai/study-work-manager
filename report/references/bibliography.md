# Tài liệu tham khảo

> Cập nhật 12/11/2026: bổ sung các nguồn lý thuyết ở [spec/01 §9](../../spec/01_Tam_Nhin_Va_Nguyen_Tac.md), chuẩn thiết kế và bảo mật; bỏ TailwindCSS (dự án dùng CSS Modules).
> Trình bày tạm theo kiểu APA. Trước khi nộp: đổi sang chuẩn trích dẫn của trường, đánh số theo thứ tự xuất hiện hoặc theo ABC tuỳ quy định, ghi ngày truy cập cho nguồn trên mạng, và chỉ giữ nguồn thực sự được trích trong báo cáo.

---

## 1. Cơ sở lý thuyết (Chương 2)

- Kolb, D. A. (1984). *Experiential learning: Experience as the source of learning and development*. Prentice-Hall. — chu trình học từ trải nghiệm, khung của vòng Tri–Hành.
- Schön, D. A. (1983). *The reflective practitioner: How professionals think in action*. Basic Books. — suy ngẫm trong lúc làm và sau khi làm.
- Rolfe, G., Freshwater, D., & Jasper, M. (2001). *Critical reflection for nursing and the helping professions: A user's guide*. Palgrave. — ba câu What? So what? Now what?
- Di Stefano, G., Gino, F., Pisano, G. P., & Staats, B. R. (2023). *Learning by thinking: How reflection can spur progress along the learning curve* (Harvard Business School NOM Unit Working Paper No. 14-093). SSRN. https://doi.org/10.2139/ssrn.2414478 — bản trước có tên *Making experience count: The role of reflection in individual learning*; đọc bản đang trích trước khi đưa số liệu.
- Gollwitzer, P. M. (1999). Implementation intentions: Strong effects of simple plans. *American Psychologist, 54*(7), 493–503. — chức năng Áp dụng.
- Ebbinghaus, H. (1913). *Memory: A contribution to experimental psychology* (H. A. Ruger & C. E. Bussenius, Trans.). Teachers College, Columbia University. (Bản gốc *Über das Gedächtnis*, 1885.) — đường cong quên.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. — hiệu ứng ôn ngắt quãng.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science, 17*(3), 249–255. — ôn bằng thẻ hỏi–đáp.
- Woźniak, P. A. (1990). *Optimization of learning* [Luận văn thạc sĩ, University of Technology in Poznań]. Chương mô tả thuật toán SM-2: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
- Ahrens, S. (2017). *How to take smart notes*. CreateSpace. — ghi chú tích luỹ, liên kết.
- Allen, D. (2001). *Getting things done: The art of stress-free productivity*. Viking. — nhìn lại cuối tuần.
- Anderson, D. J. (2010). *Kanban: Successful evolutionary change for your technology business*. Blue Hole Press. — bảng Kanban.

## 2. Thiết kế phần mềm, thuật toán, chuẩn (Chương 3–4)

- Fielding, R. T. (2000). *Architectural styles and the design of network-based software architectures* [Luận án tiến sĩ, University of California, Irvine]. https://ics.uci.edu/~fielding/pubs/dissertation/top.htm — kiến trúc REST.
- Fowler, M. (2002). *Patterns of enterprise application architecture*. Addison-Wesley. — mẫu Single Table Inheritance (một bảng `objects` cho 4 loại).
- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to algorithms* (4th ed.). MIT Press. — tìm kiếm theo chiều sâu, phát hiện chu trình.
- Fruchterman, T. M. J., & Reingold, E. M. (1991). Graph drawing by force-directed placement. *Software: Practice and Experience, 21*(11), 1129–1164. — bố cục bản đồ tri thức.
- Desruisseaux, B. (Ed.). (2009). *Internet Calendaring and Scheduling Core Object Specification (iCalendar)* (RFC 5545). IETF. https://www.rfc-editor.org/rfc/rfc5545
- Jones, M., Bradley, J., & Sakimura, N. (2015). *JSON Web Token (JWT)* (RFC 7519). IETF. https://www.rfc-editor.org/rfc/rfc7519
- Thomson, M., Damaggio, E., & Raymor, B. (Ed.). (2016). *Generic event delivery using HTTP push* (RFC 8030). IETF. https://www.rfc-editor.org/rfc/rfc8030
- Thomson, M., & Beverloo, P. (2017). *Voluntary Application Server Identification (VAPID) for Web Push* (RFC 8292). IETF. https://www.rfc-editor.org/rfc/rfc8292
- Provos, N., & Mazières, D. (1999). A future-adaptable password scheme. In *Proceedings of the 1999 USENIX Annual Technical Conference, FREENIX Track*. USENIX Association. — thuật toán bcrypt.
- OWASP Foundation. *OWASP Cheat Sheet Series*: Authentication, Forgot Password, Password Storage. https://cheatsheetseries.owasp.org/
- Quốc hội nước CHXHCN Việt Nam. (2025). *Luật Bảo vệ dữ liệu cá nhân* (Luật số 91/2025/QH15, hiệu lực 01/01/2026). Nguồn tóm tắt đang dẫn ở docs/12: https://sbv.gov.vn/en/w/tri%E1%BB%83n-khai-thi-h%C3%A0nh-lu%E1%BA%ADt-b%E1%BA%A3o-v%E1%BB%87-d%E1%BB%AF-li%E1%BB%87u-c%C3%A1-nh%C3%A2n-1 — khi nộp nên dẫn văn bản luật gốc.

## 3. Kiểm thử và đánh giá

- Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In P. W. Jordan, B. Thomas, B. A. Weerdmeester, & I. L. McClelland (Eds.), *Usability evaluation in industry* (pp. 189–194). Taylor & Francis.
- Nielsen, J. (1994, cập nhật 2024). *10 usability heuristics for user interface design*. Nielsen Norman Group. https://www.nngroup.com/articles/ten-usability-heuristics/
- Cohn, M. (2009). *Succeeding with Agile: Software development using Scrum*. Addison-Wesley. — kim tự tháp kiểm thử (nhiều unit test, ít test giao diện).

## 4. Tài liệu kỹ thuật chính thức

- Next.js Documentation. Vercel. https://nextjs.org/docs
- NestJS Documentation. https://docs.nestjs.com
- Prisma Documentation. Prisma Data. https://www.prisma.io/docs
- PostgreSQL 16 Documentation. The PostgreSQL Global Development Group. https://www.postgresql.org/docs/16/
- TanStack Query Documentation. https://tanstack.com/query/latest
- Playwright Documentation. Microsoft. https://playwright.dev/docs/intro
- Jest Documentation. https://jestjs.io/docs/getting-started
- Docker Compose Documentation. Docker. https://docs.docker.com/compose/
- MDN Web Docs. *Push API*. Mozilla. https://developer.mozilla.org/en-US/docs/Web/API/Push_API
- Google. *Gemini API* và điều khoản sử dụng. https://ai.google.dev/ — điều khoản đang dẫn ở docs/12: https://ai.google.dev/gemini-api/terms-archive/terms_12_18_25
- Anthropic. *Claude API documentation*. https://docs.claude.com

## 5. Ứng dụng được khảo sát (Chương 2)

> Ghi ngày truy cập và phiên bản khi kiểm chứng bảng so sánh ở spec/01 §9.

- Todoist — https://todoist.com
- Notion — https://www.notion.so
- Obsidian — https://obsidian.md
- Anki — https://apps.ankiweb.net
- RemNote — https://www.remnote.com
- Capacities — https://capacities.io
- Anytype — https://anytype.io
- Sunsama — https://www.sunsama.com
- Google Calendar — https://calendar.google.com

## 6. Công cụ

- draw.io (diagrams.net). https://app.diagrams.net
- Figma. https://www.figma.com — wireframe giai đoạn đầu.
- Graphviz. https://graphviz.org — sinh ERD, sơ đồ kiến trúc, vòng Tri–Hành từ mã nguồn (`tools/gen_diagrams.py`).

## Sách và giáo trình của trường

- *(Giáo trình Phân tích thiết kế hệ thống thông tin — tác giả, năm, nhà xuất bản)*
- *(Giáo trình Cơ sở dữ liệu — tác giả, năm, nhà xuất bản)*
