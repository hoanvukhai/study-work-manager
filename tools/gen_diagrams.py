"""Sinh sơ đồ cho tài liệu và báo cáo bằng Graphviz, để hình luôn khớp mã nguồn.

Cách chạy (từ gốc repo; cần Graphviz, tức lệnh `dot`: https://graphviz.org/download/):
    python tools/gen_diagrams.py

Mỗi hình ra một file .svg (chèn vào Word vẫn nét) và một file .png trong diagrams/exports/;
mã .dot nằm ở diagrams/generated/ để xem hoặc sửa tay.
    06_ERD_Tong_Quan           ERD mức logic: mọi bảng và quan hệ, sinh từ backend/prisma/schema.prisma
    06_ERD_1_Tai_Khoan ... _4  ERD chi tiết theo nhóm: cột, kiểu, khoá chính, khoá ngoại, cột duy nhất
    00_Vong_Tri_Hanh           Vòng Tri–Hành: các bước và liên kết hệ thống ghi lại (theo spec/03)
    04_Kien_Truc_Trien_Khai    Kiến trúc triển khai (theo docker-compose.prod.yml)
    03_UseCase_Tong_Quan       Use Case tổng quan (theo docs/03), kèm diagrams/03_UseCase_Tong_Quan.drawio để sửa;
                               vẽ bằng pycairo (pip install pycairo), thiếu thì bỏ qua hình này
    05_Domain_Model_Hien_Tai   Domain Model (theo docs/05 và schema)
    03_Activity_07_Ap_Dung, 03_Activity_08_Duc_Ket   Sơ đồ hoạt động Áp dụng và Đúc kết (theo spec/03 L2, L1)
Đổi schema thì chạy lại: các ERD tự cập nhật. Các hình còn lại vẽ theo mô tả viết trong file này.
"""
import html
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
try:  # in tiếng Việt không lỗi khi chạy trên Windows và chuyển hướng đầu ra
    sys.stdout.reconfigure(encoding='utf-8')
except (AttributeError, ValueError):
    pass
OUT, SRC = 'diagrams/exports', 'diagrams/generated'
FONT = 'Arial'  # Windows có sẵn; Linux tự thay bằng Liberation Sans. Cả hai đủ dấu tiếng Việt.

# Nhóm bảng (màu tiêu đề) và chú thích tiếng Việt. Bảng mới chưa xếp nhóm sẽ vào "Khác" và được báo.
GROUPS = [
    ('1_Tai_Khoan', 'Tài khoản, thông báo, quản trị', '#5f6368',
     ['users', 'password_resets', 'notification_settings', 'push_subscriptions', 'ai_usage', 'admin_audit_logs']),
    ('2_Khong_Gian', 'Không gian và làm nhóm', '#1a73e8',
     ['spaces', 'space_objects', 'space_members', 'space_invites', 'space_share_links', 'activities']),
    ('3_Muc', 'Mục và liên kết', '#188038',
     ['objects', 'object_relations', 'attachments', 'comments', 'notifications']),
    ('4_Vong_Tri_Hanh', 'Vòng Tri–Hành và ôn tập', '#b05a00',
     ['reflections', 'flashcards', 'flashcard_reviews', 'study_sessions']),
]
CAPTION = {
    'users': 'Người dùng', 'password_resets': 'Mã đặt lại mật khẩu', 'notification_settings': 'Cài đặt thông báo',
    'push_subscriptions': 'Đăng ký thông báo đẩy', 'ai_usage': 'Lượt dùng trợ lý AI', 'admin_audit_logs': 'Nhật ký thao tác quản trị',
    'spaces': 'Không gian', 'space_objects': 'Mục nằm trong Không gian', 'space_members': 'Thành viên Không gian',
    'space_invites': 'Lời mời cùng làm', 'space_share_links': 'Liên kết chỉ xem', 'activities': 'Hoạt động trong Không gian',
    'objects': 'Mục: Việc, Ghi chú, Sự kiện, Tài liệu', 'object_relations': 'Liên kết giữa hai mục',
    'attachments': 'Tệp đính kèm', 'comments': 'Bình luận', 'notifications': 'Thông báo',
    'reflections': 'Bài học đúc kết', 'flashcards': 'Thẻ ôn', 'flashcard_reviews': 'Lượt ôn (SM-2)',
    'study_sessions': 'Phiên tập trung',
}


def esc(s):
    return html.escape(str(s), quote=True)


def strip_comment(line):
    """Bỏ chú thích // nằm ngoài dấu nháy."""
    q = False
    for i, ch in enumerate(line):
        if ch == '"':
            q = not q
        elif not q and line.startswith('//', i):
            return line[:i].rstrip()
    return line.rstrip()


# ---------------------------------------------------------------------
# Đọc schema.prisma
# ---------------------------------------------------------------------
SCHEMA = open('backend/prisma/schema.prisma', encoding='utf-8').read().replace('\r\n', '\n')
BODIES = {m.group(1): m.group(2) for m in re.finditer(r'^model (\w+) \{\n(.*?)\n\}', SCHEMA, re.S | re.M)}
DBTYPE = {'Uuid': 'uuid', 'VarChar': 'varchar', 'Char': 'char', 'Timestamptz': 'timestamptz', 'Date': 'date',
          'Text': 'text', 'SmallInt': 'smallint', 'Integer': 'integer', 'DoublePrecision': 'double precision'}
PTYPE = {'String': 'text', 'Int': 'integer', 'Float': 'double precision', 'Boolean': 'boolean',
         'DateTime': 'timestamp(3)', 'Json': 'jsonb', 'BigInt': 'bigint', 'Decimal': 'decimal'}
FIELD = re.compile(r'(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)$')
LIST = re.compile(r'\[([^\]]*)\]')


class Table:
    def __init__(self, model, body):
        self.model = model
        mm = re.search(r'@@map\("(\w+)"\)', body)
        self.name = mm.group(1) if mm else model
        self.cols = []            # (cột, kiểu, có thể null)
        self.col_of = {}          # field -> cột
        self.pk, self.uniq1, self.uniq_sets = [], set(), []
        self.raw_fks = []         # (các field khoá ngoại, model cha, các field được tham chiếu, tuỳ chọn, onDelete)
        lines = [strip_comment(l.strip()) for l in body.split('\n')]
        lines = [l for l in lines if l]
        for raw in lines:          # lượt 1: cột thường
            if raw.startswith('@@'):
                continue
            f = FIELD.match(raw)
            if not f or f.group(2) in BODIES:
                continue
            fname, ftype, arr, opt, rest = f.groups()
            m = re.search(r'@map\("(\w+)"\)', rest)
            col = m.group(1) if m else fname
            d = re.search(r'@db\.(\w+)(?:\(([^)]*)\))?', rest)
            if d:
                typ = DBTYPE.get(d.group(1), d.group(1).lower()) + (f'({d.group(2)})' if d.group(2) else '')
            else:
                typ = PTYPE.get(ftype, ftype)      # enum giữ tên enum
            if arr:
                typ += '[]'
            self.cols.append((col, typ, bool(opt)))
            self.col_of[fname] = col
            if re.search(r'(^|\s)@id\b', rest):
                self.pk = [col]
            if re.search(r'(^|\s)@unique\b', rest):
                self.uniq1.add(col)
        for raw in lines:          # lượt 2: khoá ghép và quan hệ
            if raw.startswith('@@id') or raw.startswith('@@unique'):
                cols = [self.col_of[x.strip()] for x in LIST.search(raw).group(1).split(',')]
                if raw.startswith('@@id'):
                    self.pk = cols
                else:
                    self.uniq_sets.append(tuple(cols))
                continue
            f = FIELD.match(raw)
            if not f or f.group(2) not in BODIES or 'fields:' not in f.group(5):
                continue
            rest = f.group(5)
            fields = [x.strip() for x in LIST.search(rest[rest.index('fields:'):]).group(1).split(',')]
            refs = [x.strip() for x in LIST.search(rest[rest.index('references:'):]).group(1).split(',')]
            od = re.search(r'onDelete:\s*(\w+)', rest)
            self.raw_fks.append((fields, f.group(2), refs, bool(f.group(4)), od.group(1) if od else ''))

    def one_to_one(self, cols):
        s = frozenset(cols)
        return any(s == frozenset(u) for u in self.uniq_sets) or s == frozenset(self.pk) or (len(cols) == 1 and cols[0] in self.uniq1)


TABLES = {m: Table(m, b) for m, b in BODIES.items()}
BYNAME = {t.name: t for t in TABLES.values()}
FKS = []   # (bảng con, cột con, bảng cha, cột cha, tuỳ chọn, 1-1, onDelete)
for t in TABLES.values():
    for fields, parent, refs, optional, od in t.raw_fks:
        p = TABLES[parent]
        cols = [t.col_of[x] for x in fields]
        FKS.append((t.name, cols, p.name, [p.col_of[x] for x in refs], optional, t.one_to_one(cols), od))

GROUP_OF, COLOR = {}, {}
for key, title, color, names in GROUPS:
    for n in names:
        GROUP_OF[n], COLOR[n] = key, color
missing = sorted(set(BYNAME) - set(GROUP_OF))
if missing:
    print('Cảnh báo: bảng chưa xếp nhóm trong GROUPS:', ', '.join(missing))
    GROUPS.append(('9_Khac', 'Khác', '#80868b', missing))
    for n in missing:
        GROUP_OF[n], COLOR[n] = '9_Khac', '#80868b'
gone = sorted(set(GROUP_OF) - set(BYNAME))
if gone:
    print('Cảnh báo: GROUPS có bảng không còn trong schema:', ', '.join(gone))


# ---------------------------------------------------------------------
# Vẽ
# ---------------------------------------------------------------------
def render(name, dot):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(SRC, exist_ok=True)
    src = os.path.join(SRC, name + '.dot')
    open(src, 'w', encoding='utf-8', newline='\n').write(dot)
    for fmt, extra in (('svg', []), ('png', ['-Gdpi=150'])):
        subprocess.run(['dot', '-T' + fmt, *extra, '-o', os.path.join(OUT, f'{name}.{fmt}'), src], check=True)
    print('  ', name)


def header(rankdir='LR', extra=''):
    return (f'digraph G {{\n  graph [rankdir={rankdir}, fontname="{FONT}", fontsize=11, nodesep=0.35, ranksep=0.9, '
            f'pad=0.3, bgcolor="white"{extra}];\n'
            f'  node [fontname="{FONT}", fontsize=10, shape=plain];\n'
            f'  edge [fontname="{FONT}", fontsize=9, color="#5f6368", arrowsize=0.9];\n')


def arrows(optional, one):
    # Ký hiệu chân quạ: phía bảng cha "đúng một" (||) hoặc "không hoặc một" (o|); phía bảng con "không hoặc nhiều" (o<).
    return f'dir=both, arrowtail={"teeodot" if optional else "teetee"}, arrowhead={"teeodot" if one else "crowodot"}'


def small_node(t, stub=False):
    color = '#9aa0a6' if stub else COLOR[t]
    style = ' STYLE="dashed"' if stub else ''
    cap = CAPTION.get(t, '')
    rows = [f'<TR><TD BGCOLOR="{color}"><FONT COLOR="#ffffff"><B>{esc(t)}</B></FONT></TD></TR>']
    if cap:
        rows.append(f'<TR><TD><FONT POINT-SIZE="9">{esc(cap)}</FONT></TD></TR>')
    return f'  "{t}" [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="4" COLOR="{color}"{style}>{"".join(rows)}</TABLE>>];\n'


def full_node(t):
    tb = BYNAME[t]
    color = COLOR[t]
    fkcol = {}
    for child, cols, parent, _, _, _, _ in FKS:
        if child == t:
            for c in cols:
                fkcol.setdefault(c, []).append(parent)
    rows = [f'<TR><TD BGCOLOR="{color}" COLSPAN="3"><FONT COLOR="#ffffff"><B>{esc(t)}</B></FONT></TD></TR>']
    if CAPTION.get(t):
        rows.append(f'<TR><TD COLSPAN="3" BGCOLOR="#f1f3f4"><FONT POINT-SIZE="9">{esc(CAPTION[t])}</FONT></TD></TR>')
    for col, typ, nullable in tb.cols:
        keys = (['PK'] if col in tb.pk else []) + (['FK'] if col in fkcol else []) + (['UQ'] if col in tb.uniq1 else [])
        name = f'<B>{esc(col)}</B>' if col in tb.pk else esc(col)
        typ_txt = esc(typ) + (' <FONT COLOR="#80868b">null</FONT>' if nullable else '')
        key_txt = f'<FONT POINT-SIZE="8" COLOR="#5f6368">{" ".join(keys)}</FONT>' if keys else ''
        rows.append(f'<TR><TD ALIGN="LEFT" PORT="{col}_w">{key_txt}</TD>'
                    f'<TD ALIGN="LEFT">{name}</TD><TD ALIGN="LEFT" PORT="{col}_e"><FONT COLOR="#3c4043">{typ_txt}</FONT></TD></TR>')
    extra = [', '.join(u) for u in tb.uniq_sets]
    if extra:
        rows.append(f'<TR><TD COLSPAN="3" ALIGN="LEFT"><FONT POINT-SIZE="8" COLOR="#5f6368">UNIQUE ({esc("), (".join(extra))})</FONT></TD></TR>')
    return (f'  "{t}" [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="3" COLOR="{color}">'
            f'{"".join(rows)}</TABLE>>];\n')


LEGEND = ('Ký hiệu chân quạ: ‖ đúng một · o| không hoặc một (phía bảng cha, hoặc phía bảng con khi quan hệ 1–1) · '
          'o&lt; không hoặc nhiều (phía bảng con)')


def erd_overview():
    d = header('LR', ', ranksep=1.1, nodesep=0.25')
    for key, title, color, names in GROUPS:
        for n in names:
            if n in BYNAME:
                d += small_node(n)
    pairs = {}
    for child, cols, parent, pcols, optional, one, od in FKS:
        pairs.setdefault((parent, child), []).append((cols, optional, one))
    for (parent, child), items in pairs.items():
        for cols, optional, one in items:
            lab = f', label="{", ".join(cols)}"' if len(items) > 1 else ''
            col = '#bdc1c6' if parent == 'users' else '#5f6368'
            d += f'  "{parent}" -> "{child}" [{arrows(optional, one)}, color="{col}"{lab}];\n'
    n_rel = len(FKS)
    d += (f'  label=<<FONT POINT-SIZE="12"><B>ERD mức logic — {len(BYNAME)} bảng, {n_rel} khoá ngoại</B></FONT><BR/>'
          f'<FONT POINT-SIZE="9">Sinh từ backend/prisma/schema.prisma bằng tools/gen_diagrams.py. Nét nhạt: khoá ngoại tới users (chủ sở hữu).</FONT><BR/>'
          f'<FONT POINT-SIZE="9">{LEGEND}</FONT>>;\n'
          '  labelloc=t;\n}\n')
    render('06_ERD_Tong_Quan', d)


def erd_group(key, title, names):
    d = header('LR', ', ranksep=1.0, nodesep=0.3')
    inside = [n for n in names if n in BYNAME]
    for n in inside:
        d += full_node(n)
    stubs = set()
    for child, cols, parent, pcols, optional, one, od in FKS:
        if child in inside and parent not in inside:
            stubs.add(parent)
    for s in sorted(stubs):
        d += small_node(s, stub=True)
    for child, cols, parent, pcols, optional, one, od in FKS:
        if child not in inside:
            continue
        tail = f'"{parent}":"{pcols[0]}_e"' if parent in inside else f'"{parent}"'
        head = f'"{child}":"{cols[0]}_w"'
        col = '#bdc1c6' if parent == 'users' and parent not in inside else '#5f6368'
        d += f'  {tail} -> {head} [{arrows(optional, one)}, color="{col}"];\n'
    d += (f'  label=<<FONT POINT-SIZE="12"><B>ERD chi tiết — {esc(title)}</B></FONT><BR/>'
          '<FONT POINT-SIZE="9">Sinh từ backend/prisma/schema.prisma. Khung nét đứt: bảng thuộc nhóm khác. '
          'PK khoá chính · FK khoá ngoại · UQ duy nhất · null cho phép rỗng.</FONT><BR/>'
          f'<FONT POINT-SIZE="9">{LEGEND}</FONT>>;\n'
          '  labelloc=t;\n}\n')
    render('06_ERD_' + key, d)


def box(nid, title, sub, color, fill, extra=''):
    return (f'  {nid} [shape=box, style="rounded,filled", color="{color}", fillcolor="{fill}", penwidth=1.6, '
            f'margin="0.22,0.1", label=<<B>{esc(title)}</B><BR/><FONT POINT-SIZE="9">{sub}</FONT>>{extra}];\n')


def loop_diagram():
    """Vòng Tri–Hành (spec/03): Tri (biết) → Hành (làm) → đúc kết → Tri; Tri → Nhớ (thẻ ôn) → Hành."""
    d = ('digraph G {\n'
         f'  graph [rankdir=TB, fontname="{FONT}", fontsize=11, pad=0.4, nodesep=1.4, ranksep=0.75, newrank=true];\n'
         f'  node [fontname="{FONT}", fontsize=10];\n'
         f'  edge [fontname="{FONT}", fontsize=9, color="#3c4043", penwidth=1.3, arrowsize=0.9];\n')
    d += box('nho', 'NHỚ — Thẻ ôn', 'flashcards, flashcard_reviews', '#9334e6', '#f3e8fd')
    d += box('hoc', 'Cần học', 'objects (TASK, kind = LEARNING)', '#b05a00', '#fef7e0')
    d += box('tri', 'TRI — Ghi chú, Tài liệu', 'objects (NOTE, REFERENCE)', '#188038', '#e6f4ea')
    d += box('hanh', 'HÀNH — Việc, Sự kiện', 'objects (TASK, EVENT)', '#1a73e8', '#e8f0fe')
    d += box('dk', 'Bài học đúc kết', 'reflections', '#b05a00', '#fef7e0')
    d += '  { rank=same; nho; hoc; }\n  { rank=same; tri; hanh; }\n'
    # Viết cạnh theo chiều trên → dưới để giữ bố cục; dir=back đảo mũi tên khi cần đi lên.
    for a, b, lab, extra in [
        ('tri', 'hanh', '<B>Áp dụng</B> (L2): chọn một đoạn ghi chú → tạo việc<BR/>liên kết SPAWNED_FROM', ''),
        ('hanh', 'dk', '<B>Đúc kết</B> (L1): xong việc đáng đúc kết<BR/>→ hỏi «Bạn rút ra gì?»<BR/>Để sau → hàng chờ, có nhắc (L3, L6)', ''),
        ('tri', 'dk', 'Chèn bài học vào ghi chú gốc<BR/>liên kết LEARNED_FROM', ', dir=back'),
        ('nho', 'tri', 'Dòng «Hỏi :: Đáp» trong ghi chú<BR/>thành thẻ ôn', ', dir=back'),
        ('nho', 'hanh', '<B>Ôn nhanh</B> trước khi làm (L5)', ''),
        ('hoc', 'hanh', 'LEARN_FOR: việc chờ<BR/>tới khi học xong', ''),
    ]:
        d += f'  {a} -> {b} [label=<{lab}>{extra}];\n'
    d += '  nho:n -> nho:w [label=<Ôn theo lịch SM-2>];\n'
    d += ('  label=<<FONT POINT-SIZE="12"><B>Vòng Tri–Hành</B></FONT><BR/>'
          '<FONT POINT-SIZE="9">Mỗi bước để lại một liên kết có nghĩa giữa các mục, nên hệ thống biết bài học nào '
          'rút ra từ việc nào (spec/03, L1–L8).</FONT>>;\n  labelloc=t;\n}\n')
    render('00_Vong_Tri_Hanh', d)


def architecture_diagram():
    """Kiến trúc triển khai theo docker-compose.prod.yml."""
    d = header('LR', ', ranksep=1.1, nodesep=0.5, compound=true')
    d = d.replace('shape=plain', 'shape=box, style="rounded,filled", fillcolor="#ffffff", color="#5f6368"')
    d += ('  subgraph cluster_user {\n    label=<<B>Thiết bị người dùng</B>>; style="rounded,dashed"; color="#9aa0a6";\n'
          '    browser [label=<<B>Trình duyệt</B><BR/><FONT POINT-SIZE="9">Giao diện web (PWA)<BR/>service worker nhận thông báo đẩy</FONT>>];\n'
          '    cal [label=<<B>Ứng dụng lịch</B><BR/><FONT POINT-SIZE="9">Google Calendar, Outlook…</FONT>>];\n  }\n')
    d += ('  subgraph cluster_server {\n    label=<<B>Máy chủ: Docker Compose</B> (docker-compose.prod.yml)>; style="rounded"; color="#1a73e8";\n'
          '    fe [label=<<B>frontend</B><BR/><FONT POINT-SIZE="9">Next.js 14 · cổng 3000</FONT>>, fillcolor="#e8f0fe"];\n'
          '    be [label=<<B>backend</B><BR/><FONT POINT-SIZE="9">NestJS 10 · cổng 3001<BR/>REST /api/v1 · Swagger /api/docs<BR/>'
          'bộ quét nền (@nestjs/schedule)</FONT>>, fillcolor="#e8f0fe"];\n'
          '    db [label=<<B>db</B><BR/><FONT POINT-SIZE="9">PostgreSQL 16<BR/>volume pgdata</FONT>>, shape=cylinder, style=filled, fillcolor="#e6f4ea"];\n'
          '    up [label=<<B>uploads</B><BR/><FONT POINT-SIZE="9">volume tệp đính kèm</FONT>>, shape=folder, style=filled, fillcolor="#e6f4ea"];\n  }\n')
    d += ('  subgraph cluster_ext {\n    label=<<B>Dịch vụ bên ngoài</B> (đều tuỳ chọn)>; style="rounded,dashed"; color="#9aa0a6";\n'
          '    smtp [label=<<B>Máy chủ SMTP</B><BR/><FONT POINT-SIZE="9">quên mật khẩu, lời mời, bản tin</FONT>>];\n'
          '    push [label=<<B>Dịch vụ đẩy của trình duyệt</B><BR/><FONT POINT-SIZE="9">Web Push, khoá VAPID</FONT>>];\n'
          '    ai [label=<<B>Gemini hoặc Anthropic API</B><BR/><FONT POINT-SIZE="9">trợ lý AI, mặc định tắt</FONT>>];\n  }\n')
    for a, b, lab, extra in [
        ('browser', 'fe', 'HTTP: trang và mã JS', ''),
        ('browser', 'be', 'REST JSON + JWT (Bearer)', ''),
        ('cal', 'be', 'GET /api/v1/calendar/feed/‹token›.ics', ''),
        ('be', 'db', 'Prisma (SQL)', ''),
        ('be', 'up', 'đọc / ghi tệp', ''),
        ('be', 'smtp', 'Nodemailer', ''),
        ('be', 'push', 'web-push', ''),
        ('push', 'browser', 'thông báo đẩy tới service worker', ', style=dashed, constraint=false, color="#9aa0a6"'),
        ('be', 'ai', 'HTTPS; người dùng duyệt kết quả', ''),
    ]:
        d += f'  {a} -> {b} [label="{lab}"{extra}];\n'
    d += ('  label=<<FONT POINT-SIZE="12"><B>Kiến trúc triển khai</B></FONT><BR/>'
          '<FONT POINT-SIZE="9">Đưa lên mạng thì đặt reverse proxy HTTPS phía trước frontend và backend (docs/11 §6).</FONT>>;\n'
          '  labelloc=t;\n}\n')
    render('04_Kien_Truc_Trien_Khai', d)


# ---------------------------------------------------------------------
# Use Case tổng quan: vẽ bằng pycairo (người que, elip, khung hệ thống); xuất thêm file .drawio cùng bố cục để sửa tay.
# Danh sách use case lấy theo docs/03 (UC-01 → UC-40), gom theo nhóm cho vừa một trang.
# ---------------------------------------------------------------------
UC_ROWS = [  # (tác nhân chính, tên, mã UC trong docs/03, tác nhân phụ nối bên phải)
    ('user', 'Quản lý hồ sơ, cài đặt', 'UC-04', []),
    ('user', 'Quản lý Không gian, bật tắt công cụ', 'UC-05, 06, 32', []),
    ('user', 'Quản lý mục: Việc, Ghi chú, Sự kiện, Tài liệu', 'UC-07, 08, 10–13', []),
    ('user', 'Đặt một mục vào nhiều Không gian', 'UC-14, 15', []),
    ('user', 'Liên kết mục, phụ thuộc, bản đồ tri thức', 'UC-16, 20, 23, 24', []),
    ('user', 'Xem Hôm nay, Kanban, Lịch', 'UC-17, 19', []),
    ('user', 'Áp dụng: tạo việc từ ghi chú', 'UC-29', []),
    ('user', 'Đúc kết sau khi xong việc', 'UC-28', []),
    ('user', 'Cần học, Mốc', 'UC-30, 31', []),
    ('user', 'Tạo thẻ và ôn tập (SM-2)', 'UC-21, 22', []),
    ('user', 'Dùng trợ lý AI', 'UC-39', ['ai']),
    ('user', 'Đính kèm tệp, nhập Markdown, xuất dữ liệu', 'UC-37, 38, 40', []),
    ('user', 'Đồng bộ lịch qua tệp .ics', 'UC-27', ['cal']),
    ('guest', 'Đăng ký, đăng nhập', 'UC-01, 02', []),
    ('guest', 'Xem Không gian qua liên kết chỉ xem', 'UC-36', []),
    ('guest', 'Quên và đặt lại mật khẩu', 'UC-03, 25', ['mail']),
    ('owner', 'Mời thành viên, mời ra, tạo liên kết chỉ xem', 'UC-33, 35, 36', ['mail']),
    ('member', 'Giao việc, bình luận, rời nhóm', 'UC-34, 35', []),
    ('admin', 'Khoá tài khoản, thống kê, thông báo hệ thống', 'UC-26', []),
    ('cron', 'Gửi nhắc hạn, bản tin, nhắc đúc kết', 'UC-18', ['mail', 'push']),
]
UC_ACTORS = {
    'user': 'Người dùng', 'guest': 'Khách', 'owner': 'Chủ Không gian', 'member': 'Thành viên',
    'admin': 'Quản trị viên', 'cron': 'Bộ quét nền', 'ai': 'Nhà cung cấp AI', 'cal': 'Ứng dụng lịch',
    'mail': 'Dịch vụ email', 'push': 'Dịch vụ đẩy',
}
UC_SPECIALIZES = ['owner', 'member', 'admin']   # là Người dùng có thêm quyền (mũi tên tổng quát hoá)


def uc_layout():
    ys, y = [], 160
    for i in range(len(UC_ROWS)):
        if i:
            y += 92 if i >= 16 else 62
        ys.append(y)
    lay = {'W': 1100, 'H': ys[-1] + 120, 'cx': 600, 'rx': 212, 'ry': 25, 'ys': ys,
           'box': (360, 92, 480, ys[-1] + 52 - 92), 'trunk': 130}
    actors = {}
    for k in ('user', 'guest', 'owner', 'member', 'admin', 'cron'):
        rows = [i for i, r in enumerate(UC_ROWS) if r[0] == k]
        actors[k] = (230, (ys[rows[0]] + ys[rows[-1]]) / 2, 'L')
    for k in ('ai', 'cal', 'mail', 'push'):
        rows = [i for i, r in enumerate(UC_ROWS) if k in r[3]]
        actors[k] = (970, ys[rows[len(rows) // 2]], 'R')
    lay['actors'] = actors
    return lay


def _uc_draw(c, lay):
    import math
    import cairo

    def text(s, x, y, size, bold=False, color=(0.13, 0.14, 0.16), center=False):
        c.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
        c.set_font_size(size)
        if center:
            x -= c.text_extents(s).x_advance / 2
        c.set_source_rgb(*color)
        c.move_to(x, y)
        c.show_text(s)

    W, cx, rx, ry, ys, actors = lay['W'], lay['cx'], lay['rx'], lay['ry'], lay['ys'], lay['actors']
    c.set_source_rgb(1, 1, 1)
    c.paint()
    text('Biểu đồ Use Case tổng quan — hệ thống Tri Hành', W / 2, 38, 17, bold=True, center=True)
    text('Mã UC theo docs/03. Chủ Không gian, Thành viên, Quản trị viên là Người dùng có thêm quyền.',
         W / 2, 60, 11.5, color=(0.37, 0.39, 0.41), center=True)
    bx, by, bw, bh = lay['box']
    c.set_source_rgb(0.10, 0.45, 0.91)
    c.set_line_width(1.6)
    c.rectangle(bx, by, bw, bh)
    c.stroke()
    text('Hệ thống Tri Hành', bx + 12, by + 22, 14, bold=True, color=(0.10, 0.45, 0.91))

    def anchor(k):
        x, y, side = actors[k]
        return (x + 22, y - 8) if side == 'L' else (x - 22, y - 8)

    c.set_source_rgb(0.36, 0.38, 0.40)
    c.set_line_width(1.1)
    for i, (who, _, _, right) in enumerate(UC_ROWS):
        for k in [who] + right:
            ax, ay = anchor(k)
            # nối vào đỉnh trái/phải của elip để đường không cắt qua elip khác
            ex, ey = (cx - rx if actors[k][2] == 'L' else cx + rx), ys[i]
            c.move_to(ax, ay)
            c.line_to(ex, ey)
            c.stroke()
    # tổng quát hoá: Chủ Không gian, Thành viên, Quản trị viên → Người dùng (thân chung, một đầu tam giác rỗng)
    ux, uy, _ = actors['user']
    tx = lay['trunk']
    low = max(actors[k][1] for k in UC_SPECIALIZES)
    for k in UC_SPECIALIZES:
        x, y, _ = actors[k]
        c.move_to(x - 22, y - 8)
        c.line_to(tx, y - 8)
    c.move_to(tx, low - 8)
    c.line_to(tx, uy - 8)
    c.line_to(ux - 34, uy - 8)
    c.stroke()
    tip = ux - 20
    c.move_to(tip, uy - 8)
    c.line_to(tip - 14, uy - 16)
    c.line_to(tip - 14, uy)
    c.close_path()
    c.set_source_rgb(1, 1, 1)
    c.fill_preserve()
    c.set_source_rgb(0.36, 0.38, 0.40)
    c.stroke()
    # use case
    for i, (_, name, codes, _) in enumerate(UC_ROWS):
        c.new_path()
        c.save()
        c.translate(cx, ys[i])
        c.scale(rx, ry)
        c.arc(0, 0, 1, 0, 2 * math.pi)
        c.restore()
        c.set_source_rgb(0.91, 0.94, 0.99)
        c.fill_preserve()
        c.set_source_rgb(0.10, 0.45, 0.91)
        c.set_line_width(1.3)
        c.stroke()
        text(name, cx, ys[i] - 1, 13, center=True)
        text(codes, cx, ys[i] + 14, 10, color=(0.37, 0.39, 0.41), center=True)
    # tác nhân (người que)
    for k, (x, y, _) in actors.items():
        c.set_source_rgb(0.15, 0.16, 0.18)
        c.set_line_width(1.7)
        c.new_sub_path()
        c.arc(x, y - 30, 9, 0, 2 * math.pi)
        c.move_to(x, y - 21)
        c.line_to(x, y + 5)
        c.move_to(x - 17, y - 12)
        c.line_to(x + 17, y - 12)
        c.move_to(x, y + 5)
        c.line_to(x - 13, y + 26)
        c.move_to(x, y + 5)
        c.line_to(x + 13, y + 26)
        c.stroke()
        text(UC_ACTORS[k], x, y + 44, 12.5, bold=True, center=True)


def _uc_drawio(lay, path):
    cx, rx, ry, ys, actors = lay['cx'], lay['rx'], lay['ry'], lay['ys'], lay['actors']
    bx, by, bw, bh = lay['box']
    x = ['<mxfile host="tools/gen_diagrams.py"><diagram id="uc" name="Use Case tổng quan">'
         f'<mxGraphModel dx="{lay["W"]}" dy="{lay["H"]}" grid="1" gridSize="10" page="1" pageWidth="1169" pageHeight="{int(lay["H"]) + 40}">'
         '<root><mxCell id="0"/><mxCell id="1" parent="0"/>']
    x.append(f'<mxCell id="sys" value="Hệ thống Tri Hành" style="rounded=0;whiteSpace=wrap;html=1;fillColor=none;'
             f'verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontStyle=1;strokeColor=#1a73e8;fontColor=#1a73e8;" '
             f'vertex="1" parent="1"><mxGeometry x="{bx}" y="{by}" width="{bw}" height="{bh}" as="geometry"/></mxCell>')
    for i, (_, name, codes, _) in enumerate(UC_ROWS):
        val = esc(f'{esc(name)}<br><span style="font-size:10px;color:#5f6368">{esc(codes)}</span>')
        x.append(f'<mxCell id="uc{i}" value="{val}" style="ellipse;whiteSpace=wrap;html=1;fillColor=#e8f0fe;strokeColor=#1a73e8;" '
                 f'vertex="1" parent="1"><mxGeometry x="{cx - rx}" y="{ys[i] - ry}" width="{2 * rx}" height="{2 * ry}" as="geometry"/></mxCell>')
    for k, (ax, ay, _) in actors.items():
        x.append(f'<mxCell id="a_{k}" value="{esc(UC_ACTORS[k])}" style="shape=umlActor;verticalLabelPosition=bottom;'
                 f'verticalAlign=top;html=1;outlineConnect=0;fontStyle=1;" vertex="1" parent="1">'
                 f'<mxGeometry x="{ax - 15}" y="{ay - 39}" width="30" height="65" as="geometry"/></mxCell>')
    n = 0
    for i, (who, _, _, right) in enumerate(UC_ROWS):
        for k in [who] + right:
            n += 1
            x.append(f'<mxCell id="e{n}" style="endArrow=none;html=1;" edge="1" parent="1" source="a_{k}" target="uc{i}">'
                     '<mxGeometry relative="1" as="geometry"/></mxCell>')
    uy = actors['user'][1]
    for k in UC_SPECIALIZES:
        n += 1
        ay = actors[k][1]
        x.append(f'<mxCell id="e{n}" style="endArrow=block;endFill=0;endSize=12;html=1;rounded=0;exitX=0;exitY=0.4;exitDx=0;exitDy=0;'
                 f'entryX=0;entryY=0.4;entryDx=0;entryDy=0;" edge="1" parent="1" source="a_{k}" target="a_user">'
                 f'<mxGeometry relative="1" as="geometry"><Array as="points"><mxPoint x="{lay["trunk"]}" y="{ay - 8}"/>'
                 f'<mxPoint x="{lay["trunk"]}" y="{uy - 8}"/></Array></mxGeometry></mxCell>')
    x.append('</root></mxGraphModel></diagram></mxfile>\n')
    open(path, 'w', encoding='utf-8', newline='\n').write(''.join(x))


def usecase_overview():
    try:
        import cairo
    except ImportError:
        print('   (bỏ qua Use Case: cần pycairo — pip install pycairo)')
        return
    lay = uc_layout()
    W, H = lay['W'], int(lay['H'])
    os.makedirs(OUT, exist_ok=True)
    svg = cairo.SVGSurface(os.path.join(OUT, '03_UseCase_Tong_Quan.svg'), W, H)
    _uc_draw(cairo.Context(svg), lay)
    svg.finish()
    scale = 1.6
    png = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(W * scale), int(H * scale))
    ctx = cairo.Context(png)
    ctx.scale(scale, scale)
    _uc_draw(ctx, lay)
    png.write_to_png(os.path.join(OUT, '03_UseCase_Tong_Quan.png'))
    _uc_drawio(lay, 'diagrams/03_UseCase_Tong_Quan.drawio')
    print('   03_UseCase_Tong_Quan (+ diagrams/03_UseCase_Tong_Quan.drawio)')


# ---------------------------------------------------------------------
# Domain Model (sơ đồ lớp mức nghiệp vụ). Vẽ tay theo docs/05 và schema: Object là lớp trừu tượng, Việc, Ghi chú,
# Sự kiện, Tài liệu là lớp con (một bảng objects — Single Table Inheritance); bảng nối thành lớp trung gian.
# Bỏ các bảng kỹ thuật (PasswordReset, AdminAuditLog, PushSubscription, AiUsage, NotificationSettings) — xem ERD.
# ---------------------------------------------------------------------
DM_CLASSES = [  # (tên lớp, chú thích tiếng Việt, khuôn mẫu, thuộc tính, màu)
    ('User', 'Người dùng', '', ['email: String', 'fullName: String', 'role: Role', 'lockedAt: DateTime [0..1]'], '#5f6368'),
    ('Space', 'Không gian', '', ['name: String', 'icon, color: String', 'goal: String [0..1]', 'dueDate: DateTime [0..1]',
                                  'settings: Json (công cụ bật tắt)', 'archivedAt: DateTime [0..1]'], '#1a73e8'),
    ('Object', 'Mục', 'abstract', ['type: ObjectType', 'title: String', 'body: Markdown [0..1] (chỉ Ghi chú)', 'steps: Json (chỉ Việc)',
                                   'lifecycle: ObjectLifecycle', 'archivedAt, deletedAt: DateTime [0..1]'], '#188038'),
    ('Task', 'Việc', '', ['status: TaskStatus', 'priority: Priority', 'dueDate: DateTime [0..1]', 'estimatedMinutes: Int [0..1]',
                          'kind: ObjectKind [0..1] (Cần học, Mốc)', 'recurrence: Json [0..1]', 'reflectPref: ReflectPref',
                          'boardRank: Float [0..1]'], '#188038'),
    ('Note', 'Ghi chú', '', ['nội dung Markdown, liên kết [[ ]]', 'dòng «Hỏi :: Đáp» → thẻ ôn'], '#188038'),
    ('Event', 'Sự kiện', '', ['startAt: DateTime', 'endAt: DateTime [0..1]', 'recurrence: Json [0..1]', 'reflectPref: ReflectPref'], '#188038'),
    ('Reference', 'Tài liệu', '', ['url: String'], '#188038'),
    ('SpaceObject', 'Vị trí của mục trong Không gian', 'lớp trung gian', ['position: Int', 'isPinned: Boolean'], '#1a73e8'),
    ('ObjectRelation', 'Liên kết giữa hai mục', 'lớp trung gian', ['relationType: RelationType', 'auto: Boolean', 'label: String [0..1]'], '#188038'),
    ('SpaceMember', 'Thành viên', 'lớp trung gian', ['role: SpaceRole', 'joinedAt: DateTime'], '#1a73e8'),
    ('SpaceInvite', 'Lời mời cùng làm', '', ['email: String', 'role: SpaceRole', 'expiresAt: DateTime', 'acceptedAt: DateTime [0..1]'], '#1a73e8'),
    ('SpaceShareLink', 'Liên kết chỉ xem', '', ['tokenHash: String', 'revokedAt: DateTime [0..1]'], '#1a73e8'),
    ('Activity', 'Hoạt động', '', ['action: String', 'data: Json'], '#1a73e8'),
    ('Comment', 'Bình luận', '', ['content: String', 'editedAt: DateTime [0..1]'], '#188038'),
    ('Attachment', 'Tệp đính kèm', '', ['fileName: String', 'mime: String', 'sizeBytes: Int'], '#188038'),
    ('Notification', 'Thông báo', '', ['type, title, message: String', 'isRead: Boolean'], '#188038'),
    ('Reflection', 'Bài học đúc kết', '', ['kind: ReflectionKind', 'source: ReflectionSource', 'content: String [0..1]'], '#b05a00'),
    ('Flashcard', 'Thẻ ôn', '', ['front, back: String', 'easeFactor: Float', 'intervalDays: Int', 'repetitions: Int', 'dueAt: DateTime'], '#b05a00'),
    ('FlashcardReview', 'Lượt ôn', '', ['grade: ReviewGrade', 'intervalAfter: Int', 'easeAfter: Float'], '#b05a00'),
    ('StudySession', 'Phiên tập trung', '', ['minutes: Int'], '#b05a00'),
]
DM_ASSOC = [  # (A, bội số phía A, B, bội số phía B, nhãn)
    ('User', '1', 'Space', '0..*', 'sở hữu'),
    ('User', '1', 'Object', '0..*', 'tạo'),
    ('User', '0..1', 'Task', '0..*', 'được giao'),
    ('Space', '1', 'SpaceObject', '0..*', ''),
    ('Object', '1', 'SpaceObject', '0..*', ''),
    ('Object', '1', 'ObjectRelation', '0..*', 'từ'),
    ('Object', '1', 'ObjectRelation', '0..*', 'tới'),
    ('Space', '1', 'SpaceMember', '0..*', ''),
    ('User', '1', 'SpaceMember', '0..*', ''),
    ('Space', '1', 'SpaceInvite', '0..*', ''),
    ('Space', '1', 'SpaceShareLink', '0..*', ''),
    ('Space', '1', 'Activity', '0..*', ''),
    ('Object', '0..1', 'Activity', '0..*', ''),
    ('Object', '1', 'Comment', '0..*', ''),
    ('User', '1', 'Comment', '0..*', 'viết'),
    ('Object', '1', 'Attachment', '0..*', ''),
    ('Object', '0..1', 'Notification', '0..*', ''),
    ('Object', '1', 'Reflection', '0..*', 'rút ra từ'),
    ('Note', '0..1', 'Reflection', '0..*', 'ghi vào'),
    ('Note', '1', 'Flashcard', '0..*', 'sinh'),
    ('Flashcard', '1', 'FlashcardReview', '0..*', ''),
    ('Object', '0..1', 'StudySession', '0..*', ''),
]


def domain_model():
    d = header('TB', ', ranksep=0.7, nodesep=0.35, newrank=true')
    for name, cap, stereo, attrs, color in DM_CLASSES:
        title = f'<I>{name}</I>' if stereo == 'abstract' else name
        top = ''
        if stereo == 'abstract':
            top = '<FONT POINT-SIZE="8">{abstract}</FONT><BR/>'
        elif stereo:
            top = f'<FONT POINT-SIZE="8">«{esc(stereo)}»</FONT><BR/>'
        rows = (f'<TR><TD BGCOLOR="{color}"><FONT COLOR="#ffffff">{top}<B>{title}</B></FONT></TD></TR>'
                f'<TR><TD BGCOLOR="#f1f3f4"><FONT POINT-SIZE="9">{esc(cap)}</FONT></TD></TR>'
                f'<TR><TD ALIGN="LEFT" BALIGN="LEFT">{"<BR/>".join(esc(a) for a in attrs)}</TD></TR>')
        d += f'  "{name}" [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="4" COLOR="{color}">{rows}</TABLE>>];\n'
    for sub in ('Task', 'Note', 'Event', 'Reference'):
        d += f'  "{sub}" -> "Object" [arrowhead=empty, arrowsize=1.2];\n'
    d += '  { rank=same; "Task"; "Note"; "Event"; "Reference"; }\n'
    for a, ma, b, mb, lab in DM_ASSOC:
        extra = f', label="{lab}"' if lab else ''
        d += (f'  "{a}" -> "{b}" [dir=none, taillabel="{ma}", headlabel="{mb}", labeldistance=1.8, labelangle=35, '
              f'labelfontsize=9{extra}];\n')
    d += ('  label=<<FONT POINT-SIZE="12"><B>Mô hình nghiệp vụ (Domain Model)</B></FONT><BR/>'
          '<FONT POINT-SIZE="9">Object là lớp trừu tượng; Việc, Ghi chú, Sự kiện, Tài liệu là lớp con cùng nằm trong bảng objects. '
          'Lớp trung gian thay cho quan hệ nhiều–nhiều. Bỏ các bảng kỹ thuật (xem ERD).</FONT>>;\n  labelloc=t;\n}\n')
    render('05_Domain_Model_Hien_Tai', d)


# ---------------------------------------------------------------------
# Sơ đồ hoạt động (UML) cho hai bước chính của vòng Tri–Hành, theo spec/03 L1 (Đúc kết) và L2 (Áp dụng).
# ---------------------------------------------------------------------
def _activity(name, title, sub, user_nodes, sys_nodes, edges):
    d = ('digraph G {\n'
         f'  graph [rankdir=TB, newrank=true, fontname="{FONT}", fontsize=11, nodesep=0.45, ranksep=0.42, pad=0.3];\n'
         f'  node [fontname="{FONT}", fontsize=10, shape=box, style="rounded,filled", fillcolor="#e8f0fe", color="#1a73e8", margin="0.16,0.07"];\n'
         f'  edge [fontname="{FONT}", fontsize=9, color="#3c4043", arrowsize=0.8];\n'
         '  start [shape=circle, style=filled, fillcolor="#202124", color="#202124", label="", width=0.22, fixedsize=true];\n'
         '  end [shape=doublecircle, style=filled, fillcolor="#202124", color="#202124", label="", width=0.2, fixedsize=true];\n')

    def node(nid, lab):
        if lab == '?':
            return f'    {nid} [shape=diamond, label="", width=0.32, height=0.32, fixedsize=true, fillcolor="#fef7e0", color="#b05a00"];\n'
        return f'    {nid} [label="{lab}"];\n'

    # Hai làn bơi: neo ẩn ở đỉnh và đáy để hai làn cao bằng nhau, làn Người dùng nằm bên trái.
    d += '  subgraph cluster_user {\n    label=<<B>Người dùng</B>>; style="rounded"; color="#9aa0a6";\n    start;\n'
    d += ''.join(node(n, l) for n, l in user_nodes) + '    u_bot [style=invis, shape=point, width=0.01];\n  }\n'
    d += '  subgraph cluster_sys {\n    label=<<B>Hệ thống</B>>; style="rounded"; color="#1a73e8";\n    s_top [style=invis, shape=point, width=0.01];\n'
    d += ''.join(node(n, l) for n, l in sys_nodes) + '    end;\n  }\n'
    d += '  { rank=same; start; s_top; }\n  { rank=same; u_bot; end; }\n'
    d += '  start -> s_top [style=invis];\n  u_bot -> end [style=invis];\n'
    for a, b, lab in edges:
        d += f'  {a} -> {b}' + (f' [label="{lab}"]' if lab else '') + ';\n'
    d += (f'  label=<<FONT POINT-SIZE="12"><B>{esc(title)}</B></FONT><BR/><FONT POINT-SIZE="9">{esc(sub)}</FONT>>;\n'
          '  labelloc=t;\n}\n')
    render(name, d)


def activity_diagrams():
    _activity(
        '03_Activity_07_Ap_Dung', 'Sơ đồ hoạt động — Áp dụng: tạo việc từ ghi chú (UC-29)',
        'Theo spec/03 L2. Việc mới nhớ nó sinh từ ghi chú nào qua liên kết SPAWNED_FROM.',
        [('u1', 'Mở ghi chú, bôi đen một dòng\\n(hoặc đặt con trỏ vào dòng)'),
         ('u2', 'Bấm «+ Tạo việc»'),
         ('u3', 'Sửa tên, hạn, Không gian\\nrồi bấm Tạo')],
        [('s1', 'Lấy tên việc từ đoạn chọn\\n(bỏ gạch đầu dòng, ô tick, [[ ]])'),
         ('s2', 'Mở hộp tạo việc, điền sẵn tên;\\nKhông gian mặc định = của ghi chú'),
         ('s3', 'Kiểm tra: nguồn là Ghi chú/Tài liệu đang dùng,\\ntên không rỗng, Không gian thuộc người dùng'),
         ('d1', '?'),
         ('s4', 'Báo lỗi ngay trên hộp'),
         ('s5', 'Trong một transaction: tạo Việc, gán các Không gian,\\ntạo liên kết SPAWNED_FROM kèm đoạn trích'),
         ('s6', 'Ghi chú hiện «Đã áp dụng x/y»;\\nViệc hiện «Sinh từ «…»»')],
        [('start', 'u1', ''), ('u1', 'u2', ''), ('u2', 's1', ''), ('s1', 's2', ''), ('s2', 'u3', ''), ('u3', 's3', ''),
         ('s3', 'd1', ''), ('d1', 's4', '[không hợp lệ]'), ('s4', 'u3', ''), ('d1', 's5', '[hợp lệ]'), ('s5', 's6', ''),
         ('s6', 'end', '')])
    _activity(
        '03_Activity_08_Duc_Ket', 'Sơ đồ hoạt động — Đúc kết sau khi xong việc (UC-28)',
        'Theo spec/03 L1. Mục đã đúc kết hoặc bỏ qua một lần thì không bị hỏi tự động nữa.',
        [('u1', 'Đánh dấu Việc là Xong\\n(hoặc Sự kiện vừa kết thúc)'),
         ('d2', '?'),
         ('u2', 'Viết bài học, chọn nơi ghi\\n(Ctrl+Enter để lưu)')],
        [('s1', 'Nạp ngữ cảnh, chạy luật «đáng đúc kết»:\\nnguồn, liên kết, Không gian, cỡ việc, việc con, giờ tập trung'),
         ('d1', '?'),
         ('s2', 'Hiện hộp «Bạn rút ra gì?» kèm lý do và gợi ý nơi ghi:\\nghi chú gốc / ghi chú liên quan / ghi chú mới'),
         ('s3', 'Lưu lựa chọn Bỏ qua;\\nkhông hỏi lại mục này'),
         ('s4', 'Giữ «Chờ đúc kết» trong hàng chờ;\\nnhắc lại tối Chủ nhật'),
         ('s5', 'Kiểm tra: độ dài bài học, ghi chú đích\\nđang dùng, đúng ghi chú gốc'),
         ('d3', '?'),
         ('s6', 'Báo lỗi ngay trên hộp'),
         ('s7', 'Trong một transaction: chèn bài học vào mục\\n«Bài học thực hành» của ghi chú, tạo liên kết\\nLEARNED_FROM, lưu bản ghi đúc kết'),
         ('s8', 'Nối [[ ]] trong bài học; dòng «Hỏi :: Đáp»\\nthành thẻ ôn; báo «Đã ghi…» kèm Hoàn tác 10 phút')],
        [('start', 'u1', ''), ('u1', 's1', ''), ('s1', 'd1', ''), ('d1', 'end', '[không đáng]'), ('d1', 's2', '[đáng đúc kết]'),
         ('s2', 'd2', ''), ('d2', 's3', '[Bỏ qua]'), ('d2', 's4', '[Để sau]'), ('d2', 'u2', '[Ghi bài học]'),
         ('u2', 's5', ''), ('s5', 'd3', ''), ('d3', 's6', '[không hợp lệ]'), ('s6', 'u2', ''), ('d3', 's7', '[hợp lệ]'),
         ('s7', 's8', ''), ('s8', 'end', ''), ('s3', 'end', ''), ('s4', 'end', '')])


if __name__ == '__main__':
    if not shutil.which('dot'):
        sys.exit('Không tìm thấy lệnh `dot`. Cài Graphviz: https://graphviz.org/download/')
    print(f'{len(BYNAME)} bảng, {len(FKS)} khoá ngoại')
    erd_overview()
    for key, title, color, names in GROUPS:
        erd_group(key, title, names)
    loop_diagram()
    architecture_diagram()
    usecase_overview()
    domain_model()
    activity_diagrams()
