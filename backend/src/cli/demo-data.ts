/**
 * Dữ liệu mẫu để trình bày (báo cáo, bảo vệ): 3 tài khoản với câu chuyện khác nhau (QD-101).
 * Hàm thuần: nhận thời điểm hiện tại, trả mô tả dữ liệu với mọi mốc giờ tính tương đối (hôm nay, ngày mai, tuần trước...)
 * nên lúc nào chạy lệnh cũng có dữ liệu «tuần này». Phần ghi vào CSDL nằm ở seed-demo.ts.
 */
import { ObjectType, Priority, ReviewGrade, TaskStatus } from '@prisma/client';

/** Mọi tài khoản mẫu dùng tên miền này; lệnh chỉ đụng tới email có đuôi này (và không bao giờ đụng quản trị viên). */
export const DEMO_DOMAIN = 'demo.orbit.id.vn';

const HOUR = 3600000;
const DAY = 24 * HOUR;
const VN_OFFSET = 7 * HOUR;

export interface DemoStep {
  text: string;
  done: boolean;
}

export interface DemoObject {
  key: string;
  type: ObjectType;
  title: string;
  body?: string;
  steps?: DemoStep[];
  status?: TaskStatus;
  priority?: Priority;
  due?: Date;
  start?: Date;
  end?: Date;
  completedAt?: Date;
  estimatedMinutes?: number;
  url?: string;
  metadata?: Record<string, unknown>;
  recurrence?: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; interval: number };
  /** Tên cột Kanban tự đặt (mặc định: cột đầu của nhóm trạng thái). */
  column?: string;
  pinned?: boolean;
  /** Có giá trị = đang nằm trong Thùng rác, bị xoá lúc này. */
  trashedAt?: Date;
}

export interface DemoReview {
  at: Date;
  grade: ReviewGrade;
  intervalAfter: number;
  easeAfter: number;
}

export interface DemoCard {
  front: string;
  back: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: Date;
  lastReviewedAt: Date | null;
  reviews: DemoReview[];
}

export interface DemoDeck {
  key: string;
  title: string;
  /** Ghi chú nguồn của bộ thẻ (liên kết deck → ghi chú). */
  noteKey?: string;
  cards: DemoCard[];
}

export interface DemoSpace {
  key: string;
  name: string;
  icon: string;
  color: string;
  goal?: string;
  due?: Date;
  settings: Record<string, boolean>;
  extraColumns?: { name: string; group: TaskStatus }[];
  archivedAt?: Date;
  /** Đặt chế độ công khai (liên kết chỉ xem). */
  shared?: boolean;
  objects: DemoObject[];
  decks: DemoDeck[];
}

export interface DemoFocus {
  spaceKey: string;
  objectKey?: string;
  at: Date;
  minutes: number;
}

export interface DemoNotification {
  type: string;
  title: string;
  message: string;
  objectKey?: string;
  at: Date;
  read: boolean;
}

export interface DemoAccount {
  email: string;
  fullName: string;
  spaces: DemoSpace[];
  relations: { from: string; to: string; label?: string }[];
  focus: DemoFocus[];
  notifications: DemoNotification[];
}

/** Giờ 0 (nửa đêm) hôm nay theo giờ Việt Nam. */
export function vnMidnight(now: number): number {
  return Math.floor((now + VN_OFFSET) / DAY) * DAY - VN_OFFSET;
}

/** dd/mm/yyyy theo giờ Việt Nam (không phụ thuộc dữ liệu ngôn ngữ ICU của Node). */
function vnDate(d: Date): string {
  const t = new Date(d.getTime() + VN_OFFSET);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(t.getUTCDate())}/${pad(t.getUTCMonth() + 1)}/${t.getUTCFullYear()}`;
}

function makeClock(now: number) {
  const base = vnMidnight(now);
  /** Mốc giờ: `day` ngày so với hôm nay (âm = quá khứ), `hour`:`minute` giờ Việt Nam. */
  return (day: number, hour = 9, minute = 0) => new Date(base + day * DAY + hour * HOUR + minute * 60000);
}

type At = ReturnType<typeof makeClock>;
type CardKind = 'new' | 'learning' | 'known' | 'due';

function makeCard(at: At, now: number, front: string, back: string, kind: CardKind): DemoCard {
  if (kind === 'new') {
    return { front, back, repetitions: 0, intervalDays: 0, easeFactor: 2.5, dueAt: new Date(now), lastReviewedAt: null, reviews: [] };
  }
  if (kind === 'learning') {
    const last = at(0, 8, 30);
    return {
      front, back, repetitions: 1, intervalDays: 1, easeFactor: 2.35, dueAt: at(1, 8), lastReviewedAt: last,
      reviews: [{ at: last, grade: ReviewGrade.HARD, intervalAfter: 1, easeAfter: 2.35 }],
    };
  }
  if (kind === 'due') {
    const last = at(-4, 20);
    return {
      front, back, repetitions: 2, intervalDays: 3, easeFactor: 2.5, dueAt: at(-1, 8), lastReviewedAt: last,
      reviews: [
        { at: at(-5, 20), grade: ReviewGrade.GOOD, intervalAfter: 1, easeAfter: 2.5 },
        { at: last, grade: ReviewGrade.GOOD, intervalAfter: 3, easeAfter: 2.5 },
      ],
    };
  }
  const last = at(-3, 20);
  return {
    front, back, repetitions: 4, intervalDays: 12, easeFactor: 2.65, dueAt: at(9, 8), lastReviewedAt: last,
    reviews: [
      { at: at(-6, 20), grade: ReviewGrade.GOOD, intervalAfter: 1, easeAfter: 2.5 },
      { at: at(-5, 20), grade: ReviewGrade.GOOD, intervalAfter: 3, easeAfter: 2.5 },
      { at: last, grade: ReviewGrade.EASY, intervalAfter: 12, easeAfter: 2.65 },
    ],
  };
}

// ---- Sơ đồ ----

interface MindNode {
  id: string;
  text: string;
  color?: string;
  side?: 'left' | 'right';
  children: MindNode[];
}

function mindmapBody(root: MindNode): string {
  return JSON.stringify({ v: 1, layout: 'balanced', root });
}

interface BoardShape {
  id: string;
  kind: 'rect' | 'diamond' | 'ellipse' | 'sticky' | 'text' | 'arrow';
  x: number;
  y: number;
  w: number;
  h: number;
  x2?: number;
  y2?: number;
  fromId?: string;
  fromSide?: 'top' | 'right' | 'bottom' | 'left';
  toId?: string;
  toSide?: 'top' | 'right' | 'bottom' | 'left';
  curve?: 'straight' | 'curved' | 'elbow';
  fill?: 'surface' | 'tinted' | 'none';
  dashed?: boolean;
  text?: string;
  color: string;
}

type Side = 'top' | 'right' | 'bottom' | 'left';

function anchor(s: BoardShape, side: Side): [number, number] {
  if (side === 'top') return [s.x + s.w / 2, s.y];
  if (side === 'bottom') return [s.x + s.w / 2, s.y + s.h];
  if (side === 'left') return [s.x, s.y + s.h / 2];
  return [s.x + s.w, s.y + s.h / 2];
}

function board(shapes: BoardShape[]) {
  const byId = new Map(shapes.map((s) => [s.id, s]));
  const arrow = (id: string, from: string, fromSide: Side, to: string, toSide: Side, text?: string): BoardShape => {
    const [x, y] = anchor(byId.get(from)!, fromSide);
    const [x2, y2] = anchor(byId.get(to)!, toSide);
    return {
      id, kind: 'arrow', x, y, w: x2 - x, h: y2 - y, x2, y2,
      fromId: from, fromSide, toId: to, toSide, curve: 'elbow', color: '#475569', ...(text ? { text } : {}),
    };
  };
  return { byId, arrow };
}

function whiteboardBody(shapes: BoardShape[]): string {
  return JSON.stringify({ v: 1, shapes });
}

const task = (key: string, title: string, rest: Partial<DemoObject>): DemoObject => ({
  key, type: ObjectType.TASK, title, priority: Priority.MEDIUM, status: TaskStatus.TODO, ...rest,
});
const note = (key: string, title: string, body: string, rest: Partial<DemoObject> = {}): DemoObject => ({
  key, type: ObjectType.NOTE, title, body, ...rest,
});
const event = (key: string, title: string, start: Date, end: Date, rest: Partial<DemoObject> = {}): DemoObject => ({
  key, type: ObjectType.EVENT, title, start, end, priority: Priority.MEDIUM, ...rest,
});
const steps = (...items: [string, boolean][]): DemoStep[] => items.map(([text, done]) => ({ text, done }));

const P = Priority;
const S = TaskStatus;

// ---- Tài khoản 1: sinh viên làm đồ án ----

function studentAccount(at: At, now: number): DemoAccount {
  const card = (front: string, back: string, kind: CardKind) => makeCard(at, now, front, back, kind);

  const thesisMind: MindNode = {
    id: 'm0', text: 'Orbit', color: '#3b82f6',
    children: [
      { id: 'm1', text: 'Công việc', color: '#3b82f6', side: 'right', children: [
        { id: 'm11', text: 'Bảng Kanban, cột tự đặt', children: [] },
        { id: 'm12', text: 'Danh sách và Lịch', children: [] },
        { id: 'm13', text: 'Việc lặp lại, các bước nhỏ', children: [] },
      ] },
      { id: 'm2', text: 'Học tập', color: '#10b981', side: 'right', children: [
        { id: 'm21', text: 'Bộ thẻ ôn theo SM-2', children: [] },
        { id: 'm22', text: 'Tập trung Pomodoro', children: [] },
      ] },
      { id: 'm3', text: 'Ghi chú', color: '#8b5cf6', side: 'left', children: [
        { id: 'm31', text: 'Liên kết giữa các mục', children: [] },
        { id: 'm32', text: 'Sơ đồ tư duy, bảng vẽ', children: [] },
        { id: 'm33', text: 'Nhập từ Markdown, .txt, .zip', children: [] },
      ] },
      { id: 'm4', text: 'Bảo mật', color: '#ef4444', side: 'left', children: [
        { id: 'm41', text: 'JWT và khoá tài khoản', children: [] },
        { id: 'm42', text: 'Xác thực hai lớp (TOTP)', children: [] },
        { id: 'm43', text: 'Đăng nhập Google', children: [] },
      ] },
      { id: 'm5', text: 'Triển khai', color: '#f59e0b', side: 'right', children: [
        { id: 'm51', text: 'Docker Compose', children: [] },
        { id: 'm52', text: 'Caddy, HTTPS tự động', children: [] },
        { id: 'm53', text: 'Sao lưu CSDL hằng đêm', children: [] },
      ] },
    ],
  };

  const bw = board([
    { id: 'b1', kind: 'rect', x: 40, y: 150, w: 150, h: 70, text: 'Trình duyệt', color: '#3b82f6', fill: 'tinted' },
    { id: 'b2', kind: 'rect', x: 260, y: 150, w: 170, h: 70, text: 'Caddy (HTTPS)', color: '#f59e0b', fill: 'tinted' },
    { id: 'b3', kind: 'rect', x: 520, y: 60, w: 190, h: 70, text: 'Giao diện Next.js', color: '#8b5cf6', fill: 'tinted' },
    { id: 'b4', kind: 'rect', x: 520, y: 240, w: 190, h: 70, text: 'API NestJS', color: '#10b981', fill: 'tinted' },
    { id: 'b5', kind: 'ellipse', x: 800, y: 235, w: 170, h: 80, text: 'PostgreSQL', color: '#06b6d4', fill: 'tinted' },
    { id: 'b6', kind: 'sticky', x: 260, y: 300, w: 190, h: 90, text: 'Chỉ Caddy mở cổng 80 và 443', color: '#f59e0b' },
  ]);
  const boardShapes: BoardShape[] = [
    ...bw.byId.values(),
    bw.arrow('a1', 'b1', 'right', 'b2', 'left', 'HTTPS'),
    bw.arrow('a2', 'b2', 'right', 'b3', 'left'),
    bw.arrow('a3', 'b2', 'right', 'b4', 'left', '/api'),
    bw.arrow('a4', 'b4', 'right', 'b5', 'left'),
  ];

  const thesisAdviceDay = at(-1, 14);
  const thesis: DemoSpace = {
    key: 'thesis', name: 'Đồ án tốt nghiệp', icon: '🎓', color: '#1a73e8',
    goal: 'Bảo vệ thành công đồ án «Hệ thống quản lý học tập và công việc cá nhân»',
    due: at(34, 8),
    settings: { enableProgress: true, enableReview: true, enableFocus: true },
    extraColumns: [{ name: 'Chờ thầy xem', group: S.IN_PROGRESS }],
    objects: [
      task('t-erd', 'Hoàn thiện sơ đồ ERD 18 bảng', { status: S.DONE, priority: P.HIGH, completedAt: at(-6, 16), estimatedMinutes: 120 }),
      task('t-auth', 'Viết module xác thực (JWT, khoá tài khoản, 2FA)', {
        status: S.DONE, priority: P.HIGH, completedAt: at(-3, 17), estimatedMinutes: 300,
        steps: steps(['Đăng ký, đăng nhập, đổi mật khẩu', true], ['Khoá tài khoản khi nhập sai nhiều lần', true], ['Xác thực hai lớp TOTP và mã khôi phục', true]),
      }),
      task('t-ui', 'Thiết kế giao diện trang Tổng quan', { status: S.DONE, completedAt: at(-2, 15), estimatedMinutes: 180 }),
      task('t-vps', 'Triển khai lên VPS và gắn tên miền', { status: S.DONE, priority: P.HIGH, completedAt: at(0, 8, 40), estimatedMinutes: 240 }),
      task('t-ch3', 'Viết chương 3: Phân tích và thiết kế', {
        status: S.IN_PROGRESS, column: 'Chờ thầy xem', priority: P.HIGH, due: at(2, 17), estimatedMinutes: 360, pinned: true,
        steps: steps(['3.1 Yêu cầu chức năng', true], ['3.2 Biểu đồ use case', true], ['3.3 Thiết kế cơ sở dữ liệu', false], ['3.4 Kiến trúc hệ thống', false]),
      }),
      task('t-ch4', 'Viết chương 4: Cài đặt và kiểm thử', {
        status: S.IN_PROGRESS, priority: P.HIGH, due: at(6, 17), estimatedMinutes: 420,
        steps: steps(['4.1 Môi trường và công nghệ', true], ['4.2 Kết quả cài đặt', false], ['4.3 Kiểm thử và đánh giá', false]),
      }),
      task('t-compare', 'Bổ sung bảng so sánh với các ứng dụng hiện có', { priority: P.HIGH, due: at(-2, 17), estimatedMinutes: 90 }),
      task('t-e2e', 'Chạy kiểm thử Playwright toàn bộ luồng', { due: at(4, 17), estimatedMinutes: 120, priority: P.MEDIUM }),
      task('t-slide', 'Làm slide bảo vệ (15 phút)', { priority: P.HIGH, due: at(12, 17), estimatedMinutes: 240 }),
      task('t-video', 'Quay video demo 3 phút', { due: at(10, 17), estimatedMinutes: 150 }),
      task('t-print', 'Nộp báo cáo bản in cho khoa', {
        priority: P.URGENT, due: at(20, 16), estimatedMinutes: 60,
        steps: steps(['In 3 bản đóng quyển', false], ['Xin chữ ký xác nhận của thầy', false], ['Nộp tại văn phòng khoa', false]),
      }),
      task('t-mail', 'Gửi email báo cáo tiến độ cho thầy', { due: at(3, 9), estimatedMinutes: 20, recurrence: { freq: 'WEEKLY', interval: 1 } }),
      task('t-git', 'Đẩy mã nguồn lên GitHub', { due: at(1, 22), estimatedMinutes: 10, priority: P.LOW, recurrence: { freq: 'DAILY', interval: 1 } }),
      task('t-mobile', 'Làm ứng dụng di động riêng', { status: S.CANCELLED, priority: P.LOW }),
      task('t-trash', 'Thử nghiệm giao diện cũ (bỏ)', { trashedAt: at(-2, 10), priority: P.LOW }),
      event('e-meet-past', 'Họp báo cáo tiến độ với GVHD', thesisAdviceDay, new Date(thesisAdviceDay.getTime() + HOUR), { priority: P.HIGH }),
      event('e-meet', 'Họp báo cáo tiến độ với GVHD', at(2, 9), at(2, 10, 30), { priority: P.HIGH, pinned: true }),
      event('e-mock', 'Bảo vệ thử trước hội đồng khoa', at(14, 8), at(14, 11), { priority: P.URGENT }),
      note('n-advice', `Góp ý của GVHD ngày ${vnDate(thesisAdviceDay)}`, [
        'Thầy góp ý trong buổi họp:',
        '- Vẽ lại ERD cho đủ các bảng, ghi rõ khoá ngoại',
        '- Thêm bảng so sánh với Notion, Todoist, Google Calendar',
        '- Khi bảo vệ nhấn mạnh việc gom học tập và công việc về một chỗ',
        '',
        '## Điều rút ra',
        'Thầy muốn thấy số liệu thật thay vì lời hứa: nên có khảo sát người dùng.',
      ].join('\n'), { pinned: true }),
      note('n-arch', 'Kiến trúc hệ thống Orbit', [
        'Hệ thống gồm ba phần chạy bằng Docker Compose:',
        '- Giao diện Next.js 14 (chỉ nghe trong mạng nội bộ)',
        '- API NestJS 10 với Prisma và PostgreSQL 16',
        '- Caddy làm cổng HTTPS duy nhất, tự gia hạn chứng chỉ',
        '',
        '## Quyết định đáng nhớ',
        '- Mỗi mục (việc, ghi chú, sự kiện, bộ thẻ) thuộc đúng một chủ đề',
        '- Liên kết giữa các mục do người dùng tự đặt, không tự sinh',
        '- Xoá là chuyển vào Thùng rác, có Hoàn tác',
      ].join('\n'), { url: 'https://docs.nestjs.com/', metadata: { sources: ['https://www.prisma.io/docs', 'https://caddyserver.com/docs/'] } }),
      note('n-faq', 'Câu hỏi thường gặp khi bảo vệ', [
        '- Vì sao chọn một ứng dụng thay vì ghép nhiều công cụ?',
        '- Dữ liệu người dùng được bảo vệ thế nào?',
        '- Hệ thống mở rộng được không khi nhiều người dùng?',
        '- So với Notion khác ở điểm nào?',
      ].join('\n')),
      note('n-prisma', 'Tài liệu Prisma ORM', 'Đọc phần migrations và quan hệ cascade trước khi sửa lược đồ.', { url: 'https://www.prisma.io/docs' }),
      note('n-mind', 'Sơ đồ tư duy: Tính năng của Orbit', mindmapBody(thesisMind), { metadata: { kind: 'diagram', diagramType: 'mindmap' }, pinned: true }),
      note('n-board', 'Bảng vẽ: Kiến trúc triển khai', whiteboardBody(boardShapes), { metadata: { kind: 'diagram', diagramType: 'whiteboard' } }),
    ],
    decks: [
      {
        key: 'd-sec', title: 'Bảo mật ứng dụng web', noteKey: 'n-arch',
        cards: [
          card('JWT gồm mấy phần?', '3 phần: header, payload và signature.', 'known'),
          card('Vì sao băm mật khẩu bằng bcrypt?', 'Băm một chiều, có salt và chậm có chủ đích nên khó dò ngược.', 'known'),
          card('Vì sao đăng nhập sai chỉ báo lỗi chung?', 'Để không lộ tài khoản nào có tồn tại.', 'due'),
          card('TOTP tạo mã 6 số dựa trên gì?', 'Khoá bí mật dùng chung và thời gian hiện tại, đổi mỗi 30 giây.', 'due'),
          card('CORS giải quyết điều gì?', 'Cho phép trình duyệt gọi API ở nguồn khác theo danh sách nguồn được tin cậy.', 'learning'),
          card('XSS là gì và chặn thế nào?', 'Chèn mã script vào trang; chặn bằng cách thoát ký tự đầu ra và không tin dữ liệu người dùng.', 'new'),
          card('Vì sao khoá AES-GCM của 2FA suy ra từ JWT_SECRET?', 'Để không phải quản lý thêm một bí mật, và HKDF tách khoá theo mục đích.', 'new'),
          card('Mã khôi phục lưu ở dạng nào?', 'Chỉ lưu băm SHA-256, mỗi mã dùng một lần.', 'new'),
        ],
      },
      {
        key: 'd-defense', title: 'Câu hỏi bảo vệ', noteKey: 'n-faq',
        cards: [
          card('Đối tượng sử dụng của Orbit là ai?', 'Sinh viên vừa học vừa làm, cần một chỗ chung cho học tập và công việc.', 'known'),
          card('Điểm khác biệt chính so với Notion?', 'Gom học tập (thẻ ôn, tập trung) và công việc (Kanban, lịch) trên cùng mô hình một chủ đề.', 'learning'),
          card('Vì sao chỉ cho phép GET ở lớp giao diện?', 'Giảm bề mặt tấn công: giao diện chỉ phục vụ trang, mọi thao tác dữ liệu đi qua API có xác thực.', 'due'),
          card('Dữ liệu được sao lưu thế nào?', 'pg_dump hằng đêm, giữ 14 bản gần nhất.', 'new'),
          card('Chứng chỉ HTTPS lấy từ đâu?', 'Let’s Encrypt, Caddy tự xin và tự gia hạn.', 'new'),
          card('Vì sao giữ Next.js 14?', 'Đã giảm rủi ro bằng cấu hình, nâng cấp lớn nằm ngoài phạm vi đồ án.', 'new'),
        ],
      },
    ],
  };

  const examDay = 9;
  const exam: DemoSpace = {
    key: 'exam', name: 'Ôn thi Cơ sở dữ liệu', icon: '📚', color: '#8b5cf6',
    goal: 'Đạt từ 8 điểm trở lên trong kỳ thi cuối kỳ',
    due: at(examDay, 7, 30),
    settings: { enableProgress: true, enableReview: true, enableFocus: true },
    objects: [
      task('x-norm', 'Ôn chuẩn hoá 1NF đến BCNF', { status: S.DONE, completedAt: at(-4, 21), estimatedMinutes: 90 }),
      task('x-sql', 'Luyện 30 câu SQL truy vấn lồng và nhóm', {
        priority: P.HIGH, due: at(3, 21), estimatedMinutes: 150, status: S.IN_PROGRESS,
        steps: steps(['10 câu SELECT cơ bản', true], ['10 câu JOIN', true], ['10 câu truy vấn lồng', false]),
      }),
      task('x-trans', 'Ôn giao dịch và khoá', { priority: P.MEDIUM, due: at(5, 21), estimatedMinutes: 90 }),
      task('x-old', 'Làm đề thi năm ngoái', { priority: P.HIGH, due: at(7, 20), estimatedMinutes: 120 }),
      task('x-sum', 'Tóm tắt toàn bộ chương vào một trang', { due: at(8, 20), estimatedMinutes: 60 }),
      event('x-study', 'Học nhóm ôn Cơ sở dữ liệu', at(0, 19, 30), at(0, 21), { priority: P.MEDIUM }),
      event('x-exam', 'Thi cuối kỳ Cơ sở dữ liệu', at(examDay, 7, 30), at(examDay, 9, 30), { priority: P.URGENT }),
      note('x-note', 'Tóm tắt chuẩn hoá dữ liệu', [
        'Dạng chuẩn 1: mỗi ô chỉ một giá trị, không nhóm lặp.',
        'Dạng chuẩn 2: bỏ phụ thuộc hàm từng phần vào khoá.',
        'Dạng chuẩn 3: bỏ phụ thuộc bắc cầu.',
        'BCNF: mọi định thức đều là siêu khoá.',
      ].join('\n')),
    ],
    decks: [
      {
        key: 'x-deck', title: 'SQL và chuẩn hoá', noteKey: 'x-note',
        cards: [
          card('Khác nhau giữa INNER JOIN và LEFT JOIN?', 'INNER chỉ lấy dòng khớp; LEFT giữ mọi dòng bên trái, bên phải không khớp là NULL.', 'known'),
          card('WHERE khác HAVING ở đâu?', 'WHERE lọc dòng trước khi nhóm; HAVING lọc nhóm sau khi tổng hợp.', 'due'),
          card('Khoá ngoại dùng để làm gì?', 'Ràng buộc giá trị phải tồn tại ở bảng được tham chiếu, giữ toàn vẹn tham chiếu.', 'known'),
          card('Giao dịch cần tính chất nào (ACID)?', 'Nguyên tử, nhất quán, cô lập, bền vững.', 'learning'),
          card('Chỉ mục tăng tốc truy vấn ra sao và đánh đổi gì?', 'Tìm nhanh theo khoá nhưng ghi chậm hơn và tốn thêm bộ nhớ.', 'new'),
          card('Phụ thuộc bắc cầu là gì?', 'A → B và B → C làm A → C mà B không phải khoá.', 'new'),
        ],
      },
    ],
  };

  const personal: DemoSpace = {
    key: 'life', name: 'Việc cá nhân', icon: '🏠', color: '#10b981',
    goal: 'Giữ nhịp sống ổn định trong những tuần cuối',
    settings: { enableProgress: true },
    objects: [
      task('l-gym', 'Đi tập thể dục', { due: at(1, 18), estimatedMinutes: 60, priority: P.MEDIUM, recurrence: { freq: 'WEEKLY', interval: 1 } }),
      task('l-bill', 'Đóng tiền internet', { due: at(5, 10), estimatedMinutes: 10, priority: P.MEDIUM, recurrence: { freq: 'MONTHLY', interval: 1 } }),
      task('l-gift', 'Mua quà sinh nhật cho mẹ', { due: at(8, 18), estimatedMinutes: 60, priority: P.HIGH }),
      task('l-clean', 'Dọn phòng cuối tuần', { due: at(-1, 18), priority: P.LOW, status: S.DONE, completedAt: at(-1, 18, 30) }),
      note('l-note', 'Danh sách đồ cần mua', '- Giấy in A4\n- Bìa đóng quyển\n- Bút xanh, đỏ'),
    ],
    decks: [],
  };

  const archived: DemoSpace = {
    key: 'old', name: 'Học kỳ trước (đã lưu trữ)', icon: '🗂️', color: '#64748b',
    goal: 'Các môn học kỳ trước, đã xong',
    archivedAt: at(-30, 10),
    settings: {},
    objects: [
      task('o-done', 'Nộp bài tập lớn Mạng máy tính', { status: S.DONE, completedAt: at(-40, 12) }),
      note('o-note', 'Ghi chú môn Mạng máy tính', 'Mô hình TCP/IP gồm bốn tầng: ứng dụng, giao vận, mạng, liên kết.'),
    ],
    decks: [],
  };

  const focus: DemoFocus[] = [
    { spaceKey: 'thesis', objectKey: 't-ch3', at: at(-6, 9), minutes: 50 },
    { spaceKey: 'thesis', objectKey: 't-ch3', at: at(-6, 10), minutes: 25 },
    { spaceKey: 'exam', objectKey: 'x-norm', at: at(-5, 20), minutes: 45 },
    { spaceKey: 'thesis', objectKey: 't-auth', at: at(-4, 9), minutes: 50 },
    { spaceKey: 'thesis', objectKey: 't-auth', at: at(-4, 14), minutes: 50 },
    { spaceKey: 'exam', at: at(-3, 20), minutes: 25 },
    { spaceKey: 'thesis', objectKey: 't-auth', at: at(-3, 9), minutes: 50 },
    { spaceKey: 'thesis', objectKey: 't-ui', at: at(-2, 15), minutes: 30 },
    { spaceKey: 'exam', objectKey: 'x-sql', at: at(-2, 20), minutes: 50 },
    { spaceKey: 'thesis', objectKey: 't-ch3', at: at(-1, 9), minutes: 50 },
    { spaceKey: 'thesis', objectKey: 't-ch3', at: at(-1, 10), minutes: 25 },
    { spaceKey: 'exam', objectKey: 'x-sql', at: at(-1, 21), minutes: 45 },
    { spaceKey: 'thesis', objectKey: 't-vps', at: at(0, 8), minutes: 50 },
  ];

  const notifications: DemoNotification[] = [
    { type: 'DEADLINE_SOON', title: 'Sắp đến hạn', message: 'Việc «Viết chương 3: Phân tích và thiết kế» đến hạn trong 2 ngày nữa.', objectKey: 't-ch3', at: at(0, 7), read: false },
    { type: 'OVERDUE', title: 'Quá hạn', message: 'Việc «Bổ sung bảng so sánh với các ứng dụng hiện có» đã quá hạn 2 ngày.', objectKey: 't-compare', at: at(0, 7, 5), read: false },
    { type: 'EVENT_SOON', title: 'Sắp có sự kiện', message: '«Học nhóm ôn Cơ sở dữ liệu» bắt đầu lúc 19:30 hôm nay.', objectKey: 'x-study', at: at(0, 8), read: false },
    { type: 'STUDY_DUE', title: 'Có thẻ cần ôn', message: 'Hôm nay có thẻ đến hạn ôn ở các bộ thẻ của bạn.', at: at(0, 8, 30), read: false },
    { type: 'DAILY_DIGEST', title: 'Bản tin buổi sáng', message: 'Hôm nay: 2 việc đến hạn gần, 1 sự kiện, thẻ cần ôn.', at: at(-1, 7), read: true },
    { type: 'SYSTEM', title: 'Chào mừng đến với Orbit', message: 'Gom học tập và công việc về một chỗ. Bắt đầu từ trang Tổng quan.', at: at(-7, 9), read: true },
  ];

  return {
    email: `sinhvien@${DEMO_DOMAIN}`,
    fullName: 'Nguyễn Minh Anh',
    spaces: [thesis, exam, personal, archived],
    relations: [
      { from: 't-ch3', to: 'n-advice', label: 'Sửa theo góp ý' },
      { from: 't-compare', to: 'n-advice' },
      // Ghi chú là trung tâm (QD-102): việc, sự kiện, bộ thẻ chỉ nối với ghi chú; hai việc liên quan thì cùng nối vào một ghi chú
      { from: 't-erd', to: 'n-advice' },
      { from: 't-vps', to: 'n-arch' },
      { from: 'n-arch', to: 'n-board', label: 'Sơ đồ minh hoạ' },
      { from: 'n-arch', to: 'n-prisma' },
      { from: 'n-mind', to: 'n-arch' },
      { from: 't-slide', to: 'n-faq' },
      { from: 'd-sec', to: 'n-arch' },
      { from: 'd-defense', to: 'n-faq' },
      { from: 'x-sql', to: 'x-note' },
      { from: 'x-deck', to: 'x-note' },
      { from: 'x-study', to: 'x-note' },
    ],
    focus,
    notifications,
  };
}

// ---- Tài khoản 2: làm freelance và học tiếng Nhật ----

function freelancerAccount(at: At, now: number): DemoAccount {
  const card = (front: string, back: string, kind: CardKind) => makeCard(at, now, front, back, kind);

  const plan: MindNode = {
    id: 'j0', text: 'Kế hoạch học N4', color: '#ef4444',
    children: [
      { id: 'j1', text: 'Từ vựng', color: '#ef4444', side: 'right', children: [{ id: 'j11', text: '10 từ mới mỗi ngày', children: [] }, { id: 'j12', text: 'Ôn thẻ theo lịch', children: [] }] },
      { id: 'j2', text: 'Ngữ pháp', color: '#3b82f6', side: 'right', children: [{ id: 'j21', text: 'Thể て và thể ない', children: [] }, { id: 'j22', text: 'Mẫu câu nhờ vả', children: [] }] },
      { id: 'j3', text: 'Nghe', color: '#10b981', side: 'left', children: [{ id: 'j31', text: 'Nghe 15 phút mỗi sáng', children: [] }] },
      { id: 'j4', text: 'Kỳ thi', color: '#f59e0b', side: 'left', children: [{ id: 'j41', text: 'Đăng ký trước hạn', children: [] }, { id: 'j42', text: 'Làm đề mẫu', children: [] }] },
    ],
  };

  const web: DemoSpace = {
    key: 'web', name: 'Website cho khách hàng', icon: '💼', color: '#f59e0b',
    goal: 'Bàn giao website giới thiệu cửa hàng đúng hạn',
    due: at(16, 17),
    settings: { enableProgress: true },
    shared: true,
    extraColumns: [{ name: 'Chờ khách duyệt', group: S.IN_PROGRESS }],
    objects: [
      task('w-brief', 'Chốt yêu cầu với khách', { status: S.DONE, priority: P.HIGH, completedAt: at(-9, 16), estimatedMinutes: 60 }),
      task('w-wire', 'Vẽ wireframe 5 trang', { status: S.DONE, completedAt: at(-6, 17), estimatedMinutes: 180 }),
      task('w-home', 'Thiết kế trang chủ', { status: S.IN_PROGRESS, column: 'Chờ khách duyệt', priority: P.HIGH, due: at(1, 17), estimatedMinutes: 240, steps: steps(['Banner và thông điệp chính', true], ['Danh sách sản phẩm nổi bật', true], ['Phần liên hệ và bản đồ', false]) }),
      task('w-product', 'Thiết kế trang sản phẩm', { status: S.IN_PROGRESS, priority: P.MEDIUM, due: at(4, 17), estimatedMinutes: 240 }),
      task('w-seo', 'Tối ưu SEO cơ bản', { due: at(9, 17), estimatedMinutes: 120 }),
      task('w-test', 'Kiểm tra trên điện thoại', { due: at(11, 17), estimatedMinutes: 90, priority: P.MEDIUM }),
      task('w-invoice', 'Gửi báo giá giai đoạn 2', { due: at(-1, 17), priority: P.HIGH, estimatedMinutes: 30 }),
      task('w-handover', 'Bàn giao và hướng dẫn khách tự cập nhật', { due: at(16, 15), priority: P.URGENT, estimatedMinutes: 120 }),
      event('we-client', 'Họp duyệt thiết kế với khách', at(1, 10), at(1, 11), { priority: P.HIGH }),
      event('we-demo', 'Demo bản hoàn chỉnh cho khách', at(15, 14), at(15, 15, 30), { priority: P.HIGH }),
      note('wn-brief', 'Brief của khách hàng', [
        'Cửa hàng bán đồ gốm thủ công, khách hàng chủ yếu 25–40 tuổi.',
        '- Giọng văn gần gũi, ấm áp',
        '- Tông màu nâu đất và kem',
        '- Cần nút đặt hàng qua Zalo',
        '',
        '## Chưa chốt',
        '- Có bán online trực tiếp hay chỉ giới thiệu',
      ].join('\n'), { pinned: true }),
      note('wn-check', 'Checklist bàn giao', '- [ ] Tên miền và hosting\n- [ ] Tài khoản quản trị\n- [ ] Hướng dẫn cập nhật sản phẩm\n- [ ] Sao lưu mã nguồn'),
    ],
    decks: [],
  };

  const jp: DemoSpace = {
    key: 'jp', name: 'Học tiếng Nhật N4', icon: '🗾', color: '#ef4444',
    goal: 'Đủ trình độ thi N4 vào tháng 12',
    due: at(28, 8),
    settings: { enableProgress: true, enableReview: true, enableFocus: true },
    objects: [
      task('j-daily', 'Ôn 20 thẻ từ vựng', { due: at(0, 21), estimatedMinutes: 20, priority: P.MEDIUM, recurrence: { freq: 'DAILY', interval: 1 } }),
      task('j-grammar', 'Học ngữ pháp bài 13', { status: S.IN_PROGRESS, due: at(2, 21), estimatedMinutes: 60, steps: steps(['Đọc phần giải thích', true], ['Làm bài tập', false]) }),
      task('j-listen', 'Nghe 15 phút mỗi sáng', { status: S.DONE, completedAt: at(0, 7, 30), estimatedMinutes: 15 }),
      task('j-reg', 'Đăng ký kỳ thi N4', { priority: P.HIGH, due: at(6, 17), estimatedMinutes: 30 }),
      note('j-plan', 'Sơ đồ tư duy: Kế hoạch học N4', mindmapBody(plan), { metadata: { kind: 'diagram', diagramType: 'mindmap' } }),
      note('j-note', 'Ghi chú ngữ pháp bài 12', 'Thể て dùng để nối hành động và để nhờ vả: 〜てください.\nThể ない dùng để phủ định và cấm đoán: 〜ないでください.'),
    ],
    decks: [
      {
        key: 'j-deck', title: 'Từ vựng bài 12', noteKey: 'j-note',
        cards: [
          card('勉強 (べんきょう)', 'Việc học, học tập.', 'known'),
          card('宿題 (しゅくだい)', 'Bài tập về nhà.', 'known'),
          card('電車 (でんしゃ)', 'Tàu điện.', 'due'),
          card('図書館 (としょかん)', 'Thư viện.', 'due'),
          card('旅行 (りょこう)', 'Du lịch.', 'learning'),
          card('忙しい (いそがしい)', 'Bận rộn.', 'learning'),
          card('約束 (やくそく)', 'Lời hứa, cuộc hẹn.', 'new'),
          card('危ない (あぶない)', 'Nguy hiểm.', 'new'),
        ],
      },
    ],
  };

  const focus: DemoFocus[] = [
    { spaceKey: 'jp', at: at(-5, 7), minutes: 25 },
    { spaceKey: 'web', objectKey: 'w-wire', at: at(-5, 10), minutes: 50 },
    { spaceKey: 'web', objectKey: 'w-wire', at: at(-4, 10), minutes: 50 },
    { spaceKey: 'jp', at: at(-3, 7), minutes: 25 },
    { spaceKey: 'web', objectKey: 'w-home', at: at(-2, 9), minutes: 50 },
    { spaceKey: 'web', objectKey: 'w-home', at: at(-1, 9), minutes: 50 },
    { spaceKey: 'jp', objectKey: 'j-grammar', at: at(-1, 20), minutes: 25 },
    { spaceKey: 'web', objectKey: 'w-home', at: at(0, 9), minutes: 25 },
  ];

  return {
    email: `thanhvien@${DEMO_DOMAIN}`,
    fullName: 'Lê Thu Hà',
    spaces: [web, jp],
    relations: [
      { from: 'w-home', to: 'wn-brief' },
      { from: 'w-handover', to: 'wn-check' },
      { from: 'we-client', to: 'wn-brief' },
      { from: 'j-grammar', to: 'j-note' },
      { from: 'j-deck', to: 'j-note' },
      { from: 'j-plan', to: 'j-reg', label: 'Kế hoạch thi' },
    ],
    focus,
    notifications: [
      { type: 'DEADLINE_SOON', title: 'Sắp đến hạn', message: 'Việc «Thiết kế trang chủ» đến hạn trong ngày mai.', objectKey: 'w-home', at: at(0, 7), read: false },
      { type: 'OVERDUE', title: 'Quá hạn', message: 'Việc «Gửi báo giá giai đoạn 2» đã quá hạn 1 ngày.', objectKey: 'w-invoice', at: at(0, 7, 5), read: false },
      { type: 'EVENT_SOON', title: 'Sắp có sự kiện', message: '«Họp duyệt thiết kế với khách» bắt đầu lúc 10:00 ngày mai.', objectKey: 'we-client', at: at(0, 8), read: true },
      { type: 'SYSTEM', title: 'Chào mừng đến với Orbit', message: 'Gom học tập và công việc về một chỗ.', at: at(-8, 9), read: true },
    ],
  };
}

// ---- Tài khoản 3: để trống ----

function emptyAccount(): DemoAccount {
  return { email: `khach@${DEMO_DOMAIN}`, fullName: 'Khách dùng thử', spaces: [], relations: [], focus: [], notifications: [] };
}

/** Ba tài khoản mẫu; tài khoản thứ ba để trống cho buổi trình bày tự tạo dữ liệu. */
export function buildDemoAccounts(now: number = Date.now()): DemoAccount[] {
  const at = makeClock(now);
  return [studentAccount(at, now), freelancerAccount(at, now), emptyAccount()];
}
