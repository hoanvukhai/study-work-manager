import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';
import { fold } from '../search/match';
import { readNoteSources } from '../common/note-sources';
import { stripMarkdown } from '../common/text';
import { toLocalDateKey } from '../common/timezone';
import { diagramPlainText, isDiagramMeta, libraryKind } from '../library/kind';
import { readSteps } from '../object/steps';
import { sanitizeForPrompt } from './ai-validate';

export interface AiSourceRef {
  ref: number;
  id: string;
  type: 'TASK' | 'NOTE' | 'EVENT' | 'DECK';
  title: string;
  spaceId?: string | null;
  spaceName?: string | null;
  kind?: 'note' | 'link' | 'diagram';
}

export interface BuiltAiContext {
  scope: 'global' | 'space';
  scopeLabel: string;
  summaryLabel: string;
  contextText: string;
  sources: AiSourceRef[];
  activeSpaceId?: string;
  activeSpaceName?: string;
  activeTaskId?: string;
  decks: { id: string; title: string }[];
}

const ORBIT_SYSTEM_GUIDE = `Tóm tắt tính năng hệ thống Orbit:
- Cấu trúc 2 tầng: Tầng ngoài (Trang chủ, Không gian, Tất cả việc, Lịch, Báo cáo tuần, Lưu trữ, Thùng rác) và Trong Không gian (mỗi Không gian là một môn học hoặc dự án riêng có màu & tính năng bật/tắt).
- Công việc: xem dạng Danh sách, Bảng Kanban (kéo thả cột), Bảng tính; hỗ trợ Các bước (checklist), ưu tiên, hạn, việc lặp.
- Ghi chú: gồm 2 nhóm hiển thị chính là Ghi chú văn bản (có bảng, callout, toggle và dòng Nguồn gắn URL YouTube/Google Docs/tài liệu…) và Sơ đồ (gồm Sơ đồ tư duy & Bảng vẽ tự do). Từ nhánh Sơ đồ tư duy có thể bấm «Tạo việc» để sinh việc nối sẵn.
- Thời gian: Lịch (ngày/tuần/tháng) và Tập trung (đồng hồ Pomodoro 15/25/45/60 phút, biểu đồ 7 ngày).
- Bản đồ: trực quan hoá liên kết giữa Việc, Ghi chú, Sơ đồ, Sự kiện, Bộ thẻ; có 2 chế độ Mạng chấm và Bảng thẻ (Canvas).
- Học tập (bật/tắt theo Không gian): Bộ thẻ ôn tập dùng thuật toán lặp lại ngắt quãng SM-2.
- Chia sẻ chỉ xem theo Không gian, xuất/nhập dữ liệu, Hoàn tác (Ctrl+Z), tìm nhanh trong Không gian (Ctrl+K), mở Trợ lý AI (Ctrl+J).`;

const fmtDate = (d: Date | null | undefined) => (d ? toLocalDateKey(d) : null);

const VN_DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** Tạo bảng tra cứu thứ/ngày 14 ngày tới (múi giờ VN) để AI không bao giờ tính nhầm ngày hoặc sinh 0000-00-00. */
function buildCalendarRef(now: Date): string {
  const vnToday = new Date(now.getTime() + 7 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayDow = vnToday.getUTCDay();
  const todayIso = toLocalDateKey(now);
  const nextDays: string[] = [];
  for (let i = 1; i <= 13; i++) {
    const d = new Date(vnToday.getTime() + i * 24 * 3600 * 1000);
    const iso = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    nextDays.push(`${VN_DAYS[d.getUTCDay()]} (${iso})`);
  }
  return `Hôm nay: ${VN_DAYS[todayDow]}, ${todayIso} (giờ VN +07:00). Bảng tra cứu 13 ngày tới: ${nextDays.join('; ')}.`;
}

const VN_STOPWORDS = new Set([
  'trong', 'ghi', 'chu', 'cua', 'toi', 'minh', 'ban', 'nay', 'kia', 'cho', 'voi', 'nhu', 'the', 'nao',
  'la', 'gi', 'co', 'khong', 'hay', 've', 'mot', 'nhung', 'cac', 'duoc', 'giup', 'lam', 'sao', 'hom',
  'truoc', 'ngay', 'tuan', 'sau', 'gian', 'so', 'do', 'viec', 'on', 'tap', 'tom', 'tat', 'giai', 'thich',
  'tao', 'lap', 'dat', 'xoa', 'them', 'moi', 'nhat', 'can', 'phai', 'nen', 'va', 'hoac', 'thi', 'ma',
  'noi', 'dung', 'muc', 'dang', 'mo', 'xem', 'tim', 'kiem', 'hoi', 'dap', 'nhe', 'nha', 'di', 'ra', 'vao',
  'bo', 'loai', 'phan', 'bai', 'cac', 'tu', 'den', 'tai', 'khi', 'neu',
]);

/** Trích từ khoá & cụm 2 từ có nghĩa (đã bỏ dấu) để xếp hạng Ghi chú khớp câu hỏi tự nhiên. */
export function extractSearchTerms(question: string): { tokens: string[]; bigrams: string[] } {
  const words = fold(question)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !VN_STOPWORDS.has(w));
  const tokens = Array.from(new Set(words)).slice(0, 12);
  const bigrams: string[] = [];
  for (let i = 0; i < words.length - 1 && bigrams.length < 8; i++) {
    bigrams.push(`${words[i]} ${words[i + 1]}`);
  }
  return { tokens, bigrams };
}

/** Chấm điểm mức liên quan của một ghi chú / sơ đồ với câu hỏi tự nhiên (so khớp đúng ranh giới từ cho từ đơn). */
export function scoreNoteRelevance(title: string, plainBody: string, terms: { tokens: string[]; bigrams: string[] }): number {
  if (terms.tokens.length === 0) return 0;
  const ft = fold(title).replace(/[^a-z0-9\s]/g, ' ');
  const fb = fold(plainBody).replace(/[^a-z0-9\s]/g, ' ');
  const titleWords = new Set(ft.split(/\s+/).filter(Boolean));
  const bodyWords = new Set(fb.split(/\s+/).filter(Boolean));
  let score = 0;
  for (const bg of terms.bigrams) {
    if (ft.includes(bg)) score += 6;
    else if (fb.includes(bg)) score += 4;
  }
  for (const tok of terms.tokens) {
    const bonus = /\d/.test(tok) || tok.length >= 5 ? 1.5 : 1;
    if (titleWords.has(tok)) score += 3 * bonus;
    if (bodyWords.has(tok)) score += 1.5 * bonus;
  }
  return score;
}

/**
 * Bộ lắp ráp ngữ cảnh 3 tầng (có ngân sách ký tự & bảo vệ ranh giới dữ liệu):
 * - Toàn hệ thống (`global`): CHỈ đọc thống kê, tên/hạn việc & sự kiện, KHÔNG gửi nội dung ghi chú xuyên Không gian.
 * - Trong Không gian (`space`): ưu tiên mục đang mở (Tầng A) + ảnh chụp gọn Không gian (Tầng B) + Mini-RAG xếp hạng từ khoá & cụm từ (Tầng C).
 */
@Injectable()
export class AiContextService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
  ) {}

  async build(params: {
    userId: string;
    scope: 'global' | 'space';
    spaceId?: string;
    activeObjectId?: string;
    latestQuestion: string;
  }): Promise<BuiltAiContext> {
    if (params.scope === 'space' && params.spaceId) {
      return this.buildSpaceContext(params.userId, params.spaceId, params.activeObjectId, params.latestQuestion);
    }
    return this.buildGlobalContext(params.userId);
  }

  private async buildGlobalContext(userId: string): Promise<BuiltAiContext> {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const in7Days = new Date(now.getTime() + 7 * 24 * 3600 * 1000);

    const [spaces, weekly, openTasks, upcomingEvents, dueCardsCount] = await Promise.all([
      this.prisma.space.findMany({
        where: { userId, deletedAt: null, archivedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 20,
        select: { id: true, name: true, goal: true, dueDate: true },
      }),
      this.reports.getWeekly(userId, 0),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.TASK,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          status: { in: [TaskStatus.TODO, TaskStatus.IN_PROGRESS] },
        },
        orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
        take: 120,
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          dueDate: true,
          spaceObjects: { take: 1, select: { spaceId: true, space: { select: { name: true } } } },
        },
      }),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.EVENT,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          startAt: { gte: now, lte: in7Days },
        },
        orderBy: { startAt: 'asc' },
        take: 12,
        select: {
          id: true,
          title: true,
          startAt: true,
          spaceObjects: { take: 1, select: { spaceId: true, space: { select: { name: true } } } },
        },
      }),
      this.prisma.flashcard.count({
        where: {
          userId,
          deletedAt: null,
          dueAt: { lte: now },
          deck: { userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
        },
      }),
    ]);

    // Tính sẵn thống kê thật từng Không gian bằng code (AI không phải tự đếm)
    const perSpace = new Map<string, { open: number; overdue: number; due7d: number }>();
    let totalOverdue = 0;
    let totalDue7d = 0;

    for (const t of openTasks) {
      const sid = t.spaceObjects[0]?.spaceId ?? '__none__';
      const entry = perSpace.get(sid) ?? { open: 0, overdue: 0, due7d: 0 };
      entry.open += 1;
      const dueKey = fmtDate(t.dueDate);
      if (dueKey && dueKey < todayKey) {
        entry.overdue += 1;
        totalOverdue += 1;
      } else if (dueKey && t.dueDate && t.dueDate <= in7Days) {
        entry.due7d += 1;
        totalDue7d += 1;
      }
      perSpace.set(sid, entry);
    }

    const sources: AiSourceRef[] = [];
    const addSource = (s: Omit<AiSourceRef, 'ref'>): number => {
      const existed = sources.find((x) => x.id === s.id);
      if (existed) return existed.ref;
      const ref = sources.length + 1;
      sources.push({ ref, ...s });
      return ref;
    };

    const lines: string[] = [];
    lines.push(`${buildCalendarRef(now)} Phạm vi: Toàn hệ thống (chỉ số liệu và tiêu đề/hạn, không đọc nội dung ghi chú xuyên Không gian).`);
    lines.push(
      `Thống kê tuần này (${weekly.weekStart} → ${weekly.weekEnd}): hoàn thành ${weekly.tasks.completed} việc (đúng hạn ${weekly.tasks.onTimeRate ?? 'chưa có'}%), còn ${weekly.tasks.dueNotDone} việc đến hạn tuần này chưa xong; ôn ${weekly.study.reviews} lượt thẻ (${dueCardsCount} thẻ đang đến hạn); tập trung ${weekly.study.minutes} phút trong ${weekly.study.activeDays}/7 ngày.`,
    );
    lines.push(`Tổng việc đang mở: ${openTasks.length} (quá hạn: ${totalOverdue}, đến hạn 7 ngày tới: ${totalDue7d}).`);

    if (spaces.length > 0) {
      lines.push('\nDanh sách Không gian đang hoạt động:');
      for (const s of spaces) {
        const st = perSpace.get(s.id) ?? { open: 0, overdue: 0, due7d: 0 };
        const extra = [
          st.open > 0 ? `${st.open} việc mở` : '0 việc mở',
          st.overdue > 0 ? `${st.overdue} quá hạn` : null,
          st.due7d > 0 ? `${st.due7d} hạn 7 ngày` : null,
          s.dueDate ? `hạn Không gian ${fmtDate(s.dueDate)}` : null,
          s.goal ? `mục tiêu: ${sanitizeForPrompt(s.goal, 80)}` : null,
        ]
          .filter(Boolean)
          .join(', ');
        lines.push(`- ${sanitizeForPrompt(s.name, 80)} (${extra})`);
      }
    }

    // Ưu tiên liệt kê top 15 việc gấp/quá hạn/gần hạn nhất
    const sortedTasks = [...openTasks].sort((a, b) => {
      const aDue = a.dueDate ? a.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueDate ? b.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
      return aDue - bDue;
    });
    const topTasks = sortedTasks.slice(0, 15);
    if (topTasks.length > 0) {
      lines.push('\nCác việc cần chú ý nhất (quá hạn / sắp hạn / đang mở):');
      for (const t of topTasks) {
        const sp = t.spaceObjects[0];
        const ref = addSource({
          id: t.id,
          type: 'TASK',
          title: t.title,
          spaceId: sp?.spaceId ?? null,
          spaceName: sp?.space?.name ?? null,
        });
        const dueKey = fmtDate(t.dueDate);
        const tag = dueKey ? (dueKey < todayKey ? `QUÁ HẠN ${dueKey}` : `hạn ${dueKey}`) : 'chưa đặt hạn';
        lines.push(
          `[${ref}] ${sanitizeForPrompt(t.title, 120)} | Không gian: ${sp?.space?.name ? sanitizeForPrompt(sp.space.name, 60) : 'Chưa gắn'} | ${tag} | ưu tiên ${t.priority ?? 'MEDIUM'} | ${t.status}`,
        );
      }
    }

    if (upcomingEvents.length > 0) {
      lines.push('\nSự kiện trong 7 ngày tới:');
      for (const ev of upcomingEvents) {
        const sp = ev.spaceObjects[0];
        const ref = addSource({
          id: ev.id,
          type: 'EVENT',
          title: ev.title,
          spaceId: sp?.spaceId ?? null,
          spaceName: sp?.space?.name ?? null,
        });
        lines.push(`[${ref}] ${sanitizeForPrompt(ev.title, 120)} | ${fmtDate(ev.startAt)} | Không gian: ${sp?.space?.name ?? 'Chung'}`);
      }
    }

    lines.push(`\n${ORBIT_SYSTEM_GUIDE}`);

    return {
      scope: 'global',
      scopeLabel: 'Toàn hệ thống',
      summaryLabel: `Toàn hệ thống · ${spaces.length} Không gian · ${openTasks.length} việc đang mở`,
      contextText: `<du_lieu_nguoi_dung>\n${lines.join('\n')}\n</du_lieu_nguoi_dung>`,
      sources,
      decks: [],
    };
  }

  private async buildSpaceContext(
    userId: string,
    spaceId: string,
    activeObjectId: string | undefined,
    latestQuestion: string,
  ): Promise<BuiltAiContext> {
    const space = await this.prisma.space.findFirst({
      where: { id: spaceId, userId, deletedAt: null },
      select: { id: true, name: true, goal: true, dueDate: true },
    });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian');

    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const in7Days = new Date(now.getTime() + 7 * 24 * 3600 * 1000);

    const [activeObj, tasks, events, recentNotes, decks, dueCards] = await Promise.all([
      activeObjectId
        ? this.prisma.object.findFirst({
            where: { id: activeObjectId, userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
            select: {
              id: true,
              type: true,
              title: true,
              body: true,
              url: true,
              metadata: true,
              steps: true,
              status: true,
              priority: true,
              dueDate: true,
              startAt: true,
              endAt: true,
            },
          })
        : Promise.resolve(null),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.TASK,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          spaceObjects: { some: { spaceId } },
        },
        orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
        take: 80,
        select: { id: true, title: true, status: true, priority: true, dueDate: true, steps: true },
      }),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.EVENT,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          spaceObjects: { some: { spaceId } },
          startAt: { gte: now, lte: in7Days },
        },
        orderBy: { startAt: 'asc' },
        take: 10,
        select: { id: true, title: true, startAt: true },
      }),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.NOTE,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          spaceObjects: { some: { spaceId } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 35,
        select: { id: true, title: true, body: true, url: true, metadata: true },
      }),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.DECK,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          spaceObjects: { some: { spaceId } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 15,
        select: { id: true, title: true },
      }),
      this.prisma.flashcard.count({
        where: {
          userId,
          deletedAt: null,
          dueAt: { lte: now },
          deck: { userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, spaceObjects: { some: { spaceId } } },
        },
      }),
    ]);

    const sources: AiSourceRef[] = [];
    const addSource = (s: Omit<AiSourceRef, 'ref'>): number => {
      const existed = sources.find((x) => x.id === s.id);
      if (existed) return existed.ref;
      const ref = sources.length + 1;
      sources.push({ ref, ...s });
      return ref;
    };

    const noteKind = (url: string | null | undefined, meta: unknown): 'note' | 'link' | 'diagram' => {
      const k = libraryKind(url, meta);
      return k === 'other' ? 'note' : k;
    };

    const lines: string[] = [];
    const openTasks = tasks.filter((t) => t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS);
    const doneTasksCount = tasks.filter((t) => t.status === TaskStatus.DONE).length;
    const overdueTasks = openTasks.filter((t) => t.dueDate && fmtDate(t.dueDate)! < todayKey);

    lines.push(`${buildCalendarRef(now)} Phạm vi: Không gian «${sanitizeForPrompt(space.name, 80)}».`);
    if (space.goal) lines.push(`Mục tiêu Không gian: ${sanitizeForPrompt(space.goal, 240)}`);
    if (space.dueDate) lines.push(`Hạn Không gian: ${fmtDate(space.dueDate)}`);
    lines.push(
      `Thống kê Không gian: ${openTasks.length} việc đang mở (${overdueTasks.length} quá hạn), ${doneTasksCount} việc đã xong, ${recentNotes.length} ghi chú/tài liệu gần đây, ${decks.length} bộ thẻ (${dueCards} thẻ đến hạn ôn).`,
    );

    let activeTaskId: string | undefined;
    const activeSummaryParts: string[] = [];

    // Tầng A: Mục đang mở (ưu tiên tối đa ~4.500 ký tự)
    if (activeObj) {
      const ref = addSource({
        id: activeObj.id,
        type: activeObj.type as AiSourceRef['type'],
        title: activeObj.title,
        spaceId: space.id,
        spaceName: space.name,
        ...(activeObj.type === ObjectType.NOTE ? { kind: noteKind(activeObj.url, activeObj.metadata) } : {}),
      });
      activeSummaryParts.push(`đang xem «${activeObj.title}»`);

      if (activeObj.type === ObjectType.NOTE) {
        const k = noteKind(activeObj.url, activeObj.metadata);
        const content = isDiagramMeta(activeObj.metadata) ? diagramPlainText(activeObj.body) : stripMarkdown(activeObj.body);
        const sources = k === 'diagram' ? [] : readNoteSources(activeObj.url, activeObj.metadata);
        lines.push(`\n=== MỤC ĐANG MỞ [${ref}] (${k === 'diagram' ? 'Sơ đồ' : 'Ghi chú'}): ${sanitizeForPrompt(activeObj.title, 160)} ===`);
        if (sources.length === 1) {
          lines.push(`Nguồn đính kèm: ${sanitizeForPrompt(sources[0], 300)}`);
        } else if (sources.length > 1) {
          lines.push(`Nguồn đính kèm (${sources.length} liên kết):`);
          sources.forEach((u, idx) => lines.push(`- Nguồn ${idx + 1}: ${sanitizeForPrompt(u, 300)}`));
        }
        lines.push(content ? sanitizeForPrompt(content, 4500) : '(Chưa có nội dung chữ)');
      } else if (activeObj.type === ObjectType.TASK) {
        activeTaskId = activeObj.id;
        const stList = readSteps(activeObj.steps);
        lines.push(`\n=== VIỆC ĐANG MỞ [${ref}]: ${sanitizeForPrompt(activeObj.title, 160)} ===`);
        lines.push(`Trạng thái: ${activeObj.status} | Ưu tiên: ${activeObj.priority} | Hạn: ${fmtDate(activeObj.dueDate) ?? 'chưa đặt'}`);
        if (stList.length > 0) {
          lines.push('Các bước hiện có:');
          for (const s of stList.slice(0, 30)) lines.push(`- [${s.done ? 'x' : ' '}] ${sanitizeForPrompt(s.text, 140)}`);
        }
        // Đọc thêm Ghi chú nối với Việc qua RELATES_TO (giải quyết điểm hở QD-76!)
        const linked = await this.prisma.objectRelation.findMany({
          where: {
            OR: [
              { fromObjectId: activeObj.id, toObject: { type: ObjectType.NOTE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null } },
              { toObjectId: activeObj.id, fromObject: { type: ObjectType.NOTE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null } },
            ],
          },
          take: 3,
          select: {
            fromObject: { select: { id: true, type: true, title: true, body: true, url: true, metadata: true } },
            toObject: { select: { id: true, type: true, title: true, body: true, url: true, metadata: true } },
          },
        });
        const linkedNotes = linked
          .map((l) => (l.fromObject.id === activeObj.id ? l.toObject : l.fromObject))
          .filter((o) => o.type === ObjectType.NOTE);
        if (linkedNotes.length > 0) {
          lines.push('Ghi chú đang nối với việc này:');
          for (const ln of linkedNotes) {
            const lref = addSource({
              id: ln.id,
              type: 'NOTE',
              title: ln.title,
              spaceId: space.id,
              spaceName: space.name,
              kind: noteKind(ln.url, ln.metadata),
            });
            const body = isDiagramMeta(ln.metadata) ? diagramPlainText(ln.body) : stripMarkdown(ln.body);
            const lnSources = isDiagramMeta(ln.metadata) ? [] : readNoteSources(ln.url, ln.metadata);
            const srcTag = lnSources.length > 0 ? ` [Nguồn: ${lnSources.map((u) => sanitizeForPrompt(u, 180)).join(', ')}]` : '';
            lines.push(`[${lref}] ${sanitizeForPrompt(ln.title, 120)}${srcTag}: ${sanitizeForPrompt(body, 900)}`);
          }
        }
      } else if (activeObj.type === ObjectType.EVENT) {
        lines.push(`\n=== SỰ KIỆN ĐANG MỞ [${ref}]: ${sanitizeForPrompt(activeObj.title, 160)} ===`);
        lines.push(`Thời gian: ${fmtDate(activeObj.startAt) ?? '—'} → ${fmtDate(activeObj.endAt) ?? '—'}`);
      } else if (activeObj.type === ObjectType.DECK) {
        const sampleCards = await this.prisma.flashcard.findMany({
          where: { deckId: activeObj.id, userId, deletedAt: null },
          orderBy: { updatedAt: 'desc' },
          take: 20,
          select: { front: true, back: true },
        });
        lines.push(`\n=== BỘ THẺ ĐANG MỞ [${ref}]: ${sanitizeForPrompt(activeObj.title, 160)} (${sampleCards.length} thẻ mẫu) ===`);
        for (const c of sampleCards) {
          lines.push(`- Hỏi: ${sanitizeForPrompt(c.front, 140)} → Đáp: ${sanitizeForPrompt(c.back, 220)}`);
        }
      }
    }

    // Tầng B: Ảnh chụp gọn Việc, Lịch và Mục lục Ghi chú
    const topTasks = openTasks.slice(0, 14);
    if (topTasks.length > 0) {
      lines.push('\nCông việc đang mở trong Không gian:');
      for (const t of topTasks) {
        const ref = addSource({ id: t.id, type: 'TASK', title: t.title, spaceId: space.id, spaceName: space.name });
        const stList = readSteps(t.steps);
        const stepSummary = stList.length > 0 ? ` (${stList.filter((s) => s.done).length}/${stList.length} bước)` : '';
        const dueKey = fmtDate(t.dueDate);
        const tag = dueKey ? (dueKey < todayKey ? `QUÁ HẠN ${dueKey}` : `hạn ${dueKey}`) : 'chưa hạn';
        lines.push(`[${ref}] ${sanitizeForPrompt(t.title, 120)}${stepSummary} | ${tag} | ${t.priority ?? 'MEDIUM'} | ${t.status}`);
      }
    }

    if (events.length > 0) {
      lines.push('\nSự kiện 7 ngày tới trong Không gian:');
      for (const ev of events) {
        const ref = addSource({ id: ev.id, type: 'EVENT', title: ev.title, spaceId: space.id, spaceName: space.name });
        lines.push(`[${ref}] ${sanitizeForPrompt(ev.title, 120)} | ${fmtDate(ev.startAt)}`);
      }
    }

    if (recentNotes.length > 0) {
      lines.push('\nMục lục Ghi chú / Sơ đồ gần đây:');
      for (const n of recentNotes.slice(0, 18)) {
        const k = noteKind(n.url, n.metadata);
        const srcCount = k === 'diagram' ? 0 : readNoteSources(n.url, n.metadata).length;
        const ref = addSource({ id: n.id, type: 'NOTE', title: n.title, spaceId: space.id, spaceName: space.name, kind: k === 'diagram' ? 'diagram' : 'note' });
        const badge = k === 'diagram' ? 'Sơ đồ' : 'Ghi chú';
        const srcInfo = srcCount > 1 ? ` [có ${srcCount} nguồn]` : srcCount === 1 ? ' [có nguồn]' : '';
        lines.push(`[${ref}] (${badge}) ${sanitizeForPrompt(n.title, 120)}${srcInfo}`);
      }
    }

    // Tầng C: Mini-RAG xếp hạng Ghi chú / Sơ đồ theo từ khoá & cụm từ không dấu (chịu được câu hỏi tự nhiên tiếng Việt)
    const terms = extractSearchTerms(latestQuestion);
    const candidates = recentNotes
      .filter((n) => n.id !== activeObjectId)
      .map((n) => {
        const plain = isDiagramMeta(n.metadata) ? diagramPlainText(n.body) : stripMarkdown(n.body);
        return { note: n, plain, score: scoreNoteRelevance(n.title, plain, terms) };
      });

    const topMatched = candidates
      .filter((c) => c.score > 0 && c.plain.trim().length > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (topMatched.length > 0) {
      lines.push('\nTrích đoạn Ghi chú / Sơ đồ liên quan câu hỏi:');
      for (const hit of topMatched) {
        const k = noteKind(hit.note.url, hit.note.metadata);
        const ref = addSource({ id: hit.note.id, type: 'NOTE', title: hit.note.title, spaceId: space.id, spaceName: space.name, kind: k });
        lines.push(`[${ref}] ${sanitizeForPrompt(hit.note.title, 120)}:\n${sanitizeForPrompt(hit.plain, 1200)}`);
      }
    } else if (!activeObj && candidates.length > 0) {
      // Nếu hỏi câu tổng quan chung (vd «tổng hợp các ghi chú hiện có») và không mở mục cụ thể → gửi tóm lược ngắn 3 ghi chú mới nhất
      const recentSnippets = candidates.filter((c) => c.plain.trim().length > 0).slice(0, 3);
      if (recentSnippets.length > 0) {
        lines.push('\nTóm lược ngắn vài Ghi chú / Sơ đồ mới nhất:');
        for (const item of recentSnippets) {
          const k = noteKind(item.note.url, item.note.metadata);
          const ref = addSource({ id: item.note.id, type: 'NOTE', title: item.note.title, spaceId: space.id, spaceName: space.name, kind: k });
          lines.push(`[${ref}] ${sanitizeForPrompt(item.note.title, 120)}: ${sanitizeForPrompt(item.plain, 350)}`);
        }
      }
    }

    const summaryTail = activeSummaryParts.length > 0 ? activeSummaryParts.join(' · ') : `${openTasks.length} việc mở · ${recentNotes.length} ghi chú`;

    return {
      scope: 'space',
      scopeLabel: space.name,
      summaryLabel: `Không gian «${space.name}» · ${summaryTail}`,
      contextText: `<du_lieu_nguoi_dung>\n${lines.join('\n')}\n</du_lieu_nguoi_dung>`,
      sources,
      activeSpaceId: space.id,
      activeSpaceName: space.name,
      activeTaskId,
      decks,
    };
  }
}
