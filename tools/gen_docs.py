"""Sinh docs 06 (CSDL), 07 (API), 10 (Kiểm thử) trực tiếp từ mã nguồn để tài liệu luôn khớp code.

Cách chạy (từ gốc repo):
    cd backend
    npx jest --json --outputFile=../tools/.test-results/unit.json
    npx jest --config test/jest-e2e.json --runInBand --json --outputFile=../tools/.test-results/e2e.json
    cd .. && python tools/gen_docs.py
"""
import glob, json, os, re, sys

# Gốc repo = thư mục cha của tools/; kết quả test (JSON của Jest) nằm ở tools/.test-results/
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SP = os.path.join(ROOT, 'tools', '.test-results')
os.chdir(ROOT)

def read(p): return open(p, encoding='utf-8').read().replace('\r\n', '\n')
def write(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)

# =====================================================================
# DOC 06 — thiết kế CSDL (từ schema.prisma)
# =====================================================================
schema = read('backend/prisma/schema.prisma')

enums = {}
for m in re.finditer(r'^enum (\w+) \{\n(.*?)\n\}', schema, re.S | re.M):
    enums[m.group(1)] = [l.strip() for l in m.group(2).split('\n') if l.strip() and not l.strip().startswith('//')]

models = {}
order = []
for m in re.finditer(r'((?:^//[^\n]*\n)*)^model (\w+) \{\n(.*?)\n\}', schema, re.S | re.M):
    comment = ' '.join(l[2:].strip() for l in m.group(1).split('\n') if l.startswith('//') and 'Prisma Schema' not in l)
    name, body = m.group(2), m.group(3)
    models[name] = {'comment': comment, 'body': body, 'table': name.lower(), 'fields': [], 'rels': [], 'indexes': [], 'uniques': []}
    order.append(name)

for name, md in models.items():
    mm = re.search(r'@@map\("(\w+)"\)', md['body'])
    if mm: md['table'] = mm.group(1)

col_of = {}
for name, md in models.items():
    for line in md['body'].split('\n'):
        raw = line.strip()
        if not raw or raw.startswith('//'):
            continue
        if raw.startswith('@@'):
            if raw.startswith('@@index'):
                md['indexes'].append(re.search(r'\[(.*?)\]', raw).group(1))
            elif raw.startswith('@@unique'):
                md['uniques'].append(re.search(r'\[(.*?)\]', raw).group(1))
            elif raw.startswith('@@id'):
                md['uniques'].append('PK: ' + re.search(r'\[(.*?)\]', raw).group(1))
            continue
        fm = re.match(r'(\w+)\s+([\w]+)(\[\])?(\?)?\s*(.*)$', raw)
        if not fm:
            continue
        fname, ftype, arr, opt, rest = fm.groups()
        rest = re.sub(r'\s*//.*$', '', rest)
        if ftype in models:
            if arr:
                continue
            rel = re.search(r'@relation\((?:"[^"]*",\s*)?fields:\s*\[(\w+)\],\s*references:\s*\[(\w+)\](?:,\s*onDelete:\s*(\w+))?', rest)
            if rel:
                md['rels'].append({'field': fname, 'fk': rel.group(1), 'target': ftype, 'on_delete': rel.group(3) or 'NoAction', 'nullable': bool(opt)})
            continue
        mp = re.search(r'@map\("(\w+)"\)', rest)
        col = mp.group(1) if mp else fname
        db = re.search(r'@db\.(\w+(?:\(\d+\))?)', rest)
        df = re.search(r'@default\((.*?)\)(?=\s|$)', rest)
        md['fields'].append({
            'prisma': fname, 'col': col, 'type': ftype, 'nullable': bool(opt), 'db': db.group(1) if db else None,
            'default': df.group(1) if df else None, 'pk': '@id' in rest, 'unique': '@unique' in rest,
        })
        col_of[(name, fname)] = col

def sql_type(f):
    t, db = f['type'], f['db']
    if t in enums: return f'ENUM `{t}`'
    if t == 'String':
        if db == 'Uuid': return 'UUID'
        if db and db.startswith('VarChar'): return db.replace('VarChar', 'VARCHAR')
        return 'TEXT'
    if t == 'Int': return 'INTEGER'
    if t == 'Float': return 'DOUBLE PRECISION'
    if t == 'Boolean': return 'BOOLEAN'
    if t == 'DateTime': return 'TIMESTAMPTZ'
    if t == 'Json': return 'JSONB'
    return t

def default_text(f):
    d = f['default']
    if d is None: return '—'
    if d == 'uuid()': return 'gen_random_uuid()'
    if d == 'now()': return 'NOW()'
    return f'`{d.strip(chr(34))}`'

doc06 = ['''# 06_Database_Design.md — Thiết kế cơ sở dữ liệu

> Tài liệu trước: [04_System_Architecture.md](04_System_Architecture.md) và [05_Domain_Model.md](05_Domain_Model.md)
> Tài liệu sau: [07_API_Design.md](07_API_Design.md)
>
> **Tài liệu này được SINH TỰ ĘỘNG từ `backend/prisma/schema.prisma` và `backend/prisma/migrations/`** (không sửa tay; chạy lại bộ sinh khi schema đổi) nên luôn khớp với mã nguồn.

---

## 1. Tổng quan

- Hệ quản trị: **PostgreSQL 16**, truy cập qua **Prisma ORM 5**; lược đồ thay đổi bằng **migration** có đánh số (`prisma/migrations/`), không dùng `db push`.
- **%d bảng**, **%d kiểu liệt kê (enum)**. Quy ước: tên bảng/cột `snake_case`, khoá chính UUID, thời gian `TIMESTAMPTZ`.
- Nguyên tắc cốt lõi: **Object** là bảng dùng chung cho 4 loại nội dung (Task, Note, Event, Reference) — xem Decision Log trong doc 04. **Space** không sở hữu Object; quan hệ nhiều–nhiều qua `space_objects`.
- Dữ liệu của mỗi người dùng luôn gắn với `user_id`; mọi truy vấn ở backend đều lọc theo người dùng hiện tại (kiểm thử bằng test cách ly dữ liệu, xem doc 10).

## 2. Sơ đồ ERD

```mermaid
erDiagram
''' % (len(models), len(enums))]

for name in order:
    md = models[name]
    for r in md['rels']:
        tgt = models[r['target']]['table']
        fk_is_key = any(f['prisma'] == r['fk'] and (f['pk'] or f['unique']) for f in md['fields'])
        card = '||--o|' if fk_is_key else ('|o--o{' if r['nullable'] else '||--o{')
        doc06.append(f'    {tgt} {card} {md["table"]} : "{r["field"]}"')
doc06.append('```')
doc06.append('')
doc06.append('> Hình ERD cho báo cáo sinh tự động từ `schema.prisma` bằng `python tools/gen_diagrams.py` (cần Graphviz): [tổng quan](../diagrams/exports/06_ERD_Tong_Quan.svg) và bốn hình chi tiết theo nhóm (`diagrams/exports/06_ERD_1_Tai_Khoan` … `06_ERD_4_Vong_Tri_Hanh`, mỗi hình có `.svg` và `.png`). Bản vẽ tay `diagrams/06_ERD (1).drawio` là bản cũ (8 bảng, còn Tag), chỉ giữ làm lịch sử.')
doc06.append('')
doc06.append('---')
doc06.append('')
doc06.append('## 3. Từ điển dữ liệu')
doc06.append('')

for n, name in enumerate(order, 1):
    md = models[name]
    doc06.append(f'### 3.{n}. Bảng `{md["table"]}`')
    doc06.append('')
    if md['comment']:
        doc06.append(md['comment'])
        doc06.append('')
    fk = {r['fk']: r for r in md['rels']}
    doc06.append('| Cột | Kiểu | Null | Mặc định | Ghi chú |')
    doc06.append('|---|---|:-:|---|---|')
    for f in md['fields']:
        notes = []
        if f['pk']: notes.append('Khoá chính')
        if f['unique']: notes.append('Duy nhất')
        if f['prisma'] in fk:
            r = fk[f['prisma']]
            od = {'Cascade': 'xoá theo', 'SetNull': 'đặt NULL', 'NoAction': 'không tác động', 'Restrict': 'chặn xoá'}.get(r['on_delete'], r['on_delete'])
            notes.append(f'FK → `{models[r["target"]]["table"]}.id` ({od})')
        doc06.append(f'| `{f["col"]}` | {sql_type(f)} | {"✓" if f["nullable"] else ""} | {default_text(f)} | {"; ".join(notes)} |')
    extra = []
    for u in md['uniques']:
        if u.startswith('PK: '):
            cols = [col_of[(name, c.strip())] for c in u[4:].split(',')]
            extra.append(f'Khoá chính tổng hợp: ({", ".join(cols)})')
        else:
            cols = [col_of[(name, c.strip())] for c in u.split(',')]
            extra.append(f'Duy nhất: ({", ".join(cols)})')
    for i in md['indexes']:
        # Bỏ phần "(sort: Desc)" của Prisma (vd. createdAt(sort: Desc)) khi tra tên cột
        cols = [col_of[(name, re.sub(r'\(.*\)$', '', c.strip()))] for c in re.split(r',(?![^()]*\))', i)]
        extra.append(f'Chỉ mục: ({", ".join(cols)})')
    if extra:
        doc06.append('')
        for e in extra:
            doc06.append(f'- {e}')
    doc06.append('')

doc06.append('---')
doc06.append('')
doc06.append('## 4. Kiểu liệt kê (enum)')
doc06.append('')
doc06.append('| Enum | Giá trị |')
doc06.append('|---|---|')
for e, vals in enums.items():
    doc06.append(f'| `{e}` | {", ".join(f"`{v}`" for v in vals)} |')

doc06.append('')
doc06.append('---')
doc06.append('')
doc06.append('## 5. Ràng buộc toàn vẹn ở mức CSDL (`CHECK`)')
doc06.append('')
doc06.append('Prisma không tự sinh `CHECK`, nên các ràng buộc này được viết tay trong migration. Chúng đảm bảo dữ liệu sai bị CSDL từ chối **kể cả khi đi đường tắt** (SQL trực tiếp) — có test kiểm chứng.')
doc06.append('')
doc06.append('| Bảng | Tên ràng buộc | Điều kiện |')
doc06.append('|---|---|---|')
# Đọc các migration theo thứ tự, áp cả lệnh xoá (DROP CONSTRAINT, DROP TABLE) để chỉ liệt kê ràng buộc còn hiệu lực
checks = {}  # (bảng, tên) -> điều kiện; dict giữ thứ tự thêm vào
stmt_re = re.compile(
    r'ALTER TABLE "(?P<at>\w+)" ADD CONSTRAINT "(?P<an>\w+)"\s+CHECK \((?P<cond>.*?)\);[ \t]*(?:\n|$)'
    r'|ALTER TABLE "(?P<dt>\w+)" DROP CONSTRAINT (?:IF EXISTS )?"(?P<dn>\w+)"'
    r'|DROP TABLE (?:IF EXISTS )?"(?P<tt>\w+)"',
    re.S,
)
for path in sorted(glob.glob('backend/prisma/migrations/*/migration.sql')):
    for m in stmt_re.finditer(read(path)):
        if m.group('at'):
            key = (m.group('at'), m.group('an'))
            checks.pop(key, None)  # thêm lại cùng tên thì đưa xuống cuối
            checks[key] = re.sub(r'\s+', ' ', m.group('cond')).strip()
        elif m.group('dt'):
            checks.pop((m.group('dt'), m.group('dn')), None)
        else:
            for key in [k for k in checks if k[0] == m.group('tt')]:
                del checks[key]
for (table, name), cond in checks.items():
    doc06.append(f'| `{table}` | `{name}` | `{cond}` |')

doc06.append('')
doc06.append('## 6. Lịch sử migration')
doc06.append('')
doc06.append('| # | Migration |')
doc06.append('|--:|---|')
for i, d in enumerate(sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob('backend/prisma/migrations/*/migration.sql')), 1):
    doc06.append(f'| {i} | `{d}` |')
doc06.append('')
doc06.append('---')
doc06.append('')
doc06.append('*Tiếp theo: [07_API_Design.md](07_API_Design.md)*  ')
doc06.append('*Quay lại mục lục: [docs/README.md](README.md)*')
doc06.append('')
write('docs/06_Database_Design.md', '\n'.join(doc06).replace('ĘỘNG', 'ĐỘNG'))
print('doc06 ok:', len(models), 'bảng', len(enums), 'enum')

# =====================================================================
# DOC 07 — API (từ controller)
# =====================================================================
GROUP_TITLE = {
    'auth': 'Xác thực & Tài khoản', 'spaces': 'Không gian (Space)', 'objects': 'Mục (Object) & Vòng đời & Gán Space',
    'relations': 'Liên kết giữa các Object', 'views': 'Góc nhìn & Tổng quan', 'dashboard': 'Góc nhìn & Tổng quan', '': 'Góc nhìn & Tổng quan',
    'planning': 'Trụ Kế hoạch', 'study': 'Trụ Học tập', 'knowledge': 'Trụ Tri thức', 'notifications': 'Thông báo',
    'ai': 'Trợ lý AI (có duyệt, mặc định tắt)', 'push': 'Thông báo đẩy (PWA)', 'import': 'Nhập dữ liệu (Markdown / Obsidian)', 'loop': 'Vòng Tri–Hành (Đúc kết · Áp dụng · Kho tri thức)', 'admin': 'Quản trị (chỉ ADMIN)', 'calendar': 'Xuất lịch (.ics)', 'reports': 'Báo cáo tuần', 'account': 'Tài khoản — xuất dữ liệu',
}

endpoints = []
for path in sorted(glob.glob('backend/src/**/*.controller.ts', recursive=True)):
    src = read(path)
    cm = re.search(r"((?:@\w+\([^)]*\)\s*\n)*)export class (\w+)", src)
    pre = src[:src.index('export class')]
    prefix_m = re.search(r"@Controller\((?:'([^']*)')?\)", pre)
    prefix = prefix_m.group(1) if prefix_m and prefix_m.group(1) else ''
    class_guard = bool(re.search(r'@UseGuards\([^)]*JwtAuthGuard', pre))  # chỉ tính decorator, không tính dòng import
    class_admin = "@Roles('ADMIN')" in pre
    body = src[src.index('export class'):]
    # tách theo từng khối decorator + hàm
    pattern = re.compile(r"((?:\s*@[A-Za-z]+\((?:[^()]|\([^()]*\))*\)\s*\n)+)\s*(?:async\s+)?(\w+)\(", re.M)
    for m in pattern.finditer(body):
        decos, fn = m.group(1), m.group(2)
        verbs = re.findall(r"@(Get|Post|Patch|Put|Delete)\(([^)]*)\)", decos)
        if not verbs or fn == 'constructor':
            continue
        verb, arg = verbs[0]
        paths = re.findall(r"'([^']*)'", arg) or ['']
        method_guard = bool(re.search(r'@UseGuards\([^)]*JwtAuthGuard', decos))
        auth = 'Admin' if class_admin else ('Đăng nhập' if class_guard or method_guard else 'Công khai')
        throttled = '@Throttle' in decos
        for p in paths:
            full = '/' + '/'.join(x for x in [prefix, p] if x)
            # Controller không có tiền tố (@Controller()) thì nhóm theo tên tệp
            by_file = {'attachments.controller.ts': 'Tệp đính kèm', 'share.controller.ts': 'Chia sẻ Không gian (chỉ xem)'}
            group = by_file.get(os.path.basename(path)) if prefix == '' and os.path.basename(path) in by_file else GROUP_TITLE.get(prefix, prefix)
            endpoints.append({'group': group, 'verb': verb.upper(), 'path': full, 'auth': auth, 'fn': fn, 'throttle': throttled, 'file': os.path.basename(path)})

groups = {}
for e in endpoints:
    groups.setdefault(e['group'], []).append(e)

doc07 = ['''# 07_API_Design.md — Thiết kế API

> Tài liệu trước: [06_Database_Design.md](06_Database_Design.md)
> Tài liệu sau: [08_UI_UX_Design.md](08_UI_UX_Design.md) và [09_Implementation.md](09_Implementation.md)
>
> **Danh sách endpoint được SINH TỰ ĐỘNG từ các controller** (`backend/src/**/*.controller.ts`) nên luôn khớp mã nguồn (tổng **%d endpoint**). Mô tả chi tiết từng trường dữ liệu: Swagger tại `/api/docs` khi chạy backend.

---

## 1. Quy ước chung

- **Địa chỉ gốc:** `/api/v1`. Dữ liệu vào/ra: JSON (`Content-Type: application/json`), trừ `.ics` (text/calendar).
- **Xác thực:** `Authorization: Bearer <accessToken>` (JWT, mặc định hết hạn sau 7 ngày). Cột "Quyền": *Công khai* = không cần đăng nhập; *Đăng nhập* = cần JWT; *Admin* = cần JWT và vai trò `ADMIN`.
- **Cách ly dữ liệu:** mọi endpoint "Đăng nhập" chỉ thao tác trên dữ liệu của chính người gọi; truy cập dữ liệu người khác trả **404** (không phải 403, để không lộ sự tồn tại).
- **Kiểm tra dữ liệu vào:** `ValidationPipe` với `whitelist` + `forbidNonWhitelisted` — gửi trường không khai báo bị từ chối **400** (chống mass assignment).
- **Định dạng lỗi:**

```json
{
  "statusCode": 400,
  "message": "Tiêu đề không được để trống",
  "errors": ["Tiêu đề không được để trống"],
  "timestamp": "2026-10-25T07:30:00.000Z"
}
```

- **Mã trạng thái thường gặp:** 400 dữ liệu sai · 401 chưa/không còn đăng nhập · 403 không đủ quyền (Admin) · 404 không tìm thấy hoặc không thuộc về bạn · 409 trùng dữ liệu · 429 gọi quá nhanh.
- **Giới hạn tần suất:** mặc định 300 yêu cầu/phút/IP; đăng nhập, đăng ký, quên và đặt lại mật khẩu có giới hạn riêng (10/phút). Sai mật khẩu 5 lần thì khoá đăng nhập tạm 15 phút (một thông báo lỗi chung cho mọi lý do, không lộ tài khoản).
- **Phân trang:** `GET /objects` nhận `limit` (1–500, mặc định 500) và `offset`; tổng số khớp bộ lọc trả qua header `X-Total-Count`.
- **Thời gian:** ISO 8601 UTC; giao diện đổi sang giờ địa phương. Các phép tính "theo ngày" ở máy chủ (chuỗi ngày học, báo cáo tuần, bản tin sáng) dùng giờ Việt Nam (UTC+7).

---

## 2. Danh sách endpoint

''' % len(endpoints)]

for gname in dict.fromkeys(e['group'] for e in endpoints):
    items = groups[gname]
    doc07.append(f'### {gname}')
    doc07.append('')
    doc07.append('| Phương thức | Đường dẫn | Quyền | Hàm xử lý | Ghi chú |')
    doc07.append('|---|---|---|---|---|')
    for e in items:
        note = 'giới hạn riêng' if e['throttle'] else ''
        doc07.append(f'| `{e["verb"]}` | `/api/v1{e["path"]}` | {e["auth"]} | `{e["fn"]}` | {note} |')
    doc07.append('')

doc07.append('''---

## 3. Quy tắc nghiệp vụ chính của API

**Object (Task / Note / Event / Reference)**
- `title` bắt buộc (≤ 255 ký tự). **Event** bắt buộc có `startAt`, và `endAt` (nếu có) phải sau `startAt`. **Reference** bắt buộc có `url` hợp lệ.
- `status` chỉ có ở Task (mặc định `TODO`); `priority` chỉ có ở Task và Event; `estimatedMinutes` (1–10080) chỉ có ở Task. Các ràng buộc này cũng được CSDL kiểm tra bằng `CHECK`.
- Không có luật "hạn chót/sự kiện không được ở quá khứ" và không ép thứ tự trạng thái — người dùng cần ghi lại việc đã xảy ra hoặc đã trễ.
- `PATCH /objects/:id` **không** đổi được `type` hay `lifecycle`; đổi loại dùng `convert-type`, đổi vòng đời dùng `lifecycle` (một nguồn sự thật duy nhất).

**Vòng đời:** `ACTIVE ⇄ ARCHIVED`, `→ TRASH` (soft delete) `→` xoá vĩnh viễn (chỉ được khi đang ở Thùng rác). Khôi phục từ Thùng rác về đúng trạng thái trước đó (Lưu trữ hoặc Hoạt động). Vào Thùng rác/Lưu trữ thì dọn các nhắc hạn chưa đọc.

**Space:** xoá Space chỉ gỡ Object ra (Object không mất; không còn Space nào thì về Hộp nhận). `settings` chỉ nhận cờ `enableKanban`, `enableCalendar`, `enableProgress` kiểu boolean. `GET /spaces/:id` kèm `progress {done, total}`.

**Liên kết (Relation):** 4 loại `RELATES_TO`, `REFERENCES`, `DEPENDS_ON`, `PARENT_OF`. `DEPENDS_ON`/`PARENT_OF` chỉ giữa các Task, **cấm tạo vòng** (kiểm tra bằng duyệt đồ thị), một việc chỉ có một việc cha. Không liên kết với mục trong Thùng rác. Liên kết có cờ `auto = true` được sinh tự động từ `[[Tiêu đề]]` trong nội dung và tự xoá khi không còn được nhắc.

**Lặp lại:** `recurrence {freq: DAILY|WEEKLY|MONTHLY, interval 1–52, until?}` chỉ cho Task (cần `dueDate`) và Event (cần `startAt`). Task lặp được đánh dấu xong → sinh lần kế tiếp (bỏ qua các lần đã lỡ); Event lặp → bộ quét sinh lần kế tiếp khi sự kiện đã bắt đầu.

**Phản hồi bổ sung khi `PATCH /objects/:id`:** `nextOccurrenceId` (đã sinh lần lặp kế tiếp) và `planningWarnings` (dời hạn làm trễ các việc đang chờ việc này).

**Học tập:** thẻ sinh từ dòng `Câu hỏi :: Trả lời` trong Note; ôn theo thuật toán SM-2 (4 mức chấm `AGAIN/HARD/GOOD/EASY`); thẻ của Note liên kết với việc sắp đến hạn (3 ngày) được xếp lên đầu.

**Thông báo:** quét mỗi 5 phút; chống trùng bằng `(user_id, dedupe_key)` duy nhất; giờ yên lặng; loại thông báo: `DEADLINE_SOON`, `OVERDUE`, `EVENT_SOON`, `DAILY_DIGEST` (07:00), `STUDY_DUE`, `UNBLOCKED`, `SYSTEM`.

**Admin:** chỉ thông tin tài khoản và số liệu tổng hợp — **không bao giờ** trả tiêu đề/nội dung/URL/tên Không gian của người dùng. Không tự khoá mình, không khoá Admin khác. Mọi hành động ghi vào nhật ký `admin_audit_logs`.

**Lịch `.ics`:** địa chỉ công khai bảo vệ bằng token bí mật 64 ký tự (tạo lại được để huỷ địa chỉ cũ); chỉ chứa tiêu đề.

**Xuất dữ liệu:** `GET /account/export` trả toàn bộ dữ liệu của chính người dùng, không chứa mật khẩu/token.

---

*Tài liệu tiếp theo trong chuỗi: [08_UI_UX_Design.md](08_UI_UX_Design.md)*
*Quay lại mục lục: [docs/README.md](README.md)*
''')
write('docs/07_API_Design.md', '\n'.join(doc07))
print('doc07 ok:', len(endpoints), 'endpoint')

# =====================================================================
# DOC 10 — Kiểm thử (từ kết quả chạy thật)
# =====================================================================
def load(name):
    d = json.load(open(os.path.join(SP, name), encoding='utf-8'))
    out = []
    for tr in d['testResults']:
        fn = os.path.basename(tr['name'])
        tests = tr['assertionResults']
        out.append((fn, tests))
    return d, sorted(out)

unit, unit_files = load('unit.json')
e2e, e2e_files = load('e2e.json')

AREA = {
    'objects.service.spec.ts': 'Object: ràng buộc theo loại, vòng đời, chuyển loại, dọn Thùng rác',
    'spaces.service.spec.ts': 'Space: tạo, lọc lưu trữ, xoá giữ nguyên Object',
    'planning.spec.ts': 'Phát hiện vòng phụ thuộc (đồ thị), chấm điểm "Hôm nay làm gì?", mức tải',
    'study.spec.ts': 'SM-2, tách thẻ `::`, chuỗi ngày học, múi giờ Việt Nam',
    'mentions.spec.ts': 'Tách `[[Tiêu đề]]`',
    'rules.spec.ts': 'Giờ yên lặng, phân loại sắp hạn/quá hạn, định dạng thời gian',
    'recurrence.spec.ts': 'Tính lần lặp kế tiếp (ngày/tuần/tháng, kẹp cuối tháng, until)',
    'templates.spec.ts': 'Dữ liệu mẫu Không gian hợp lệ, không có vòng phụ thuộc',
    'ics.spec.ts': 'Sinh file iCalendar (thoát ký tự, gấp dòng 75 octet)',
    'week.spec.ts': 'Tính đầu tuần (thứ Hai, giờ Việt Nam)',
    'api.e2e-spec.ts': 'Cách ly dữ liệu A/B, vòng đời, gán nhiều Space, ràng buộc loại, tài khoản',
    'planning.e2e-spec.ts': 'Phụ thuộc/việc con (cấm vòng), gợi ý hôm nay, cảnh báo dời hạn',
    'study.e2e-spec.ts': 'Thẻ ôn, SM-2 qua API, ôn theo ngữ cảnh, phiên học, thống kê',
    'knowledge.e2e-spec.ts': '`[[ ]]` tự nối/xoá liên kết, backlink, bản đồ tri thức',
    'notifications.e2e-spec.ts': 'Quét, chống trùng, cài đặt, giờ yên lặng, mở khoá, bản tin, cách ly',
    'admin.e2e-spec.ts': 'Phân quyền ADMIN, khoá tài khoản, thống kê, KHÔNG lộ nội dung cá nhân',
    'space.e2e-spec.ts': 'Tiến độ, ghim, sắp xếp, công cụ bật/tắt',
    'space-templates.e2e-spec.ts': 'Tạo Không gian từ mẫu',
    'security.e2e-spec.ts': 'Khoá tạm sau 5 lần sai, giới hạn tần suất, header helmet',
    'objects-list.e2e-spec.ts': 'limit/offset/X-Total-Count',
    'recurrence.e2e-spec.ts': 'Task/Event lặp lại, không sinh trùng, kiểm tra luật',
    'password-reset.e2e-spec.ts': 'Quên/đặt lại mật khẩu (token băm, hết hạn, một lần)',
    'calendar-feed.e2e-spec.ts': 'Lịch .ics: nội dung, token, quyền riêng tư',
    'reports.e2e-spec.ts': 'Báo cáo tuần',
    'account-export.e2e-spec.ts': 'Xuất dữ liệu cá nhân',
    'reflect-rules.spec.ts': 'Luật "đáng đúc kết" (18 ví dụ kèm lý do), trạng thái đúc kết, gợi ý nơi ghi',
    'lesson.spec.ts': 'Chèn/gỡ bài học trong ghi chú (định dạng, vị trí mục, hoàn tác)',
    'spawn-text.spec.ts': 'Tách tiêu đề/đoạn trích khi tạo việc từ ghi chú; nhận dòng `- [ ]`',
    'loop-metrics.spec.ts': 'Chỉ số vòng lặp trong báo cáo tuần',
    'excerpt.spec.ts': 'Trích đoạn thuần chữ cho Kho tri thức',
    'rank.spec.ts': 'Thứ hạng thẻ Kanban bằng số thực',
    'quick-add.spec.ts': 'Thêm nhanh bằng câu tiếng Việt (ngày, giờ, ưu tiên, Không gian, ước lượng)',
    'loop-reflect.e2e-spec.ts': 'Đúc kết: khung hỏi, ghi vào ghi chú, bỏ qua, hoàn tác, hàng chờ, các lỗi, cách ly',
    'loop-spawn.e2e-spec.ts': 'Tạo việc từ ghi chú, ma trận liên kết, tiến độ áp dụng, huy hiệu, ôn nhanh, mẫu "Học một kỹ năng mới"',
    'loop-report-notify.e2e-spec.ts': 'Báo cáo vòng lặp (ranh giới tuần giờ VN), nhắc đúc kết, Admin không lộ nội dung, xuất dữ liệu',
    'extras-b.e2e-spec.ts': 'Bậc B: xếp lịch, email, nhập Markdown, tệp đính kèm, AI có duyệt (AI giả), thông báo đẩy (web-push giả), chia sẻ chỉ xem',
    'schedule.spec.ts': 'Gợi ý xếp lịch (khoảng trống, khối 25–120 phút, trước hạn chót)',
    'markdown-import.spec.ts': 'Nhập Markdown: front-matter, tiêu đề, chống zip slip',
    'file-types.spec.ts': 'Tệp đính kèm: loại tệp, chữ ký đầu tệp, tên tệp, header tải về',
    'ai-validate.spec.ts': 'Kiểm tra kết quả AI (JSON thẻ, độ dài, "::")',
    'loop-extras.e2e-spec.ts': 'Bậc A: tạo hàng loạt, Kho tri thức, xuất Markdown, nhãn liên kết, Kanban giữ thứ tự, thêm nhanh',
}

def counts(files):
    p = sum(1 for _, ts in files for t in ts if t['status'] == 'passed')
    f = sum(1 for _, ts in files for t in ts if t['status'] == 'failed')
    return p, f, sum(len(ts) for _, ts in files)

up, uf, ut = counts(unit_files)
ep, ef, et = counts(e2e_files)

doc10 = [f'''# 10_Testing.md — Kiểm thử

> Tài liệu trước: [09_Implementation.md](09_Implementation.md)
> Tài liệu sau: [11_Deployment.md](11_Deployment.md)
>
> Số liệu và danh sách bên dưới được sinh từ **kết quả chạy thật** của bộ test (không viết tay).

---

## 1. Chiến lược kiểm thử

| Mức | Công cụ | Mục tiêu | Số test | Kết quả |
|---|---|---|--:|---|
| **Unit** | Jest + ts-jest | Hàm thuần và logic nghiệp vụ không cần CSDL: thuật toán (đồ thị, chấm điểm, SM-2, lặp lại), tách cú pháp, múi giờ, sinh `.ics` | {ut} | {up} đạt, {uf} lỗi |
| **API tích hợp (e2e)** | Jest + Supertest + **PostgreSQL thật** | Gọi API thật qua HTTP trên CSDL test riêng `study_work_test` (áp toàn bộ migration): quyền, cách ly dữ liệu, ràng buộc, luồng nghiệp vụ | {et} | {ep} đạt, {ef} lỗi |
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
''']

def section(files, title):
    out = []
    for fn, ts in files:
        p = sum(1 for t in ts if t['status'] == 'passed')
        out.append(f'**`{fn}`** — {AREA.get(fn, "")} ({p}/{len(ts)} đạt)')
        out.append('')
        for t in ts:
            mark = '✅' if t['status'] == 'passed' else '❌'
            out.append(f'- {mark} {t["title"]}')
        out.append('')
    return out

doc10 += section(unit_files, 'unit')
doc10.append('### 4.2. Test API tích hợp (e2e)')
doc10.append('')
doc10 += section(e2e_files, 'e2e')
doc10.append('---')
doc10.append('')
doc10.append('*Tài liệu tiếp theo: [11_Deployment.md](11_Deployment.md)*  ')
doc10.append('*Quay lại mục lục: [docs/README.md](README.md)*')
doc10.append('')
write('docs/10_Testing.md', '\n'.join(doc10))
print('doc10 ok:', ut, 'unit', et, 'e2e')
