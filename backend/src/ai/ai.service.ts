import { BadGatewayException, GatewayTimeoutException, HttpException, HttpStatus, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';
import { toLocalDateKey } from '../common/timezone';
import { AI_PROVIDER, AiProvider, AiTimeoutError } from './ai.provider';
import { clampText, parseCardsJson, parseStepsJson } from './ai-validate';

/** Dòng bước trong mô tả việc (`- [ ] …`), như `lib/steps.ts` ở giao diện. */
const STEP_LINE = /^\s*(?:[-*+]|\d+[.)])\s+\[( |x|X)\]\s+(\S.*)$/;

const SYSTEM = 'Bạn là trợ lý học tập viết tiếng Việt, ngắn gọn, chính xác. Chỉ dùng thông tin được cung cấp, không bịa. Không thêm lời chào.';

/**
 * B1: AI chỉ SOẠN NHÁP khi người dùng bấm; không tự lưu gì. Mặc định tắt. Giới hạn lượt mỗi ngày.
 * Nội dung gửi đi bị cắt độ dài; số liệu báo cáo tuần không kèm nội dung bài học.
 */
@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider | null,
  ) {}

  private get limit() {
    return Number(process.env.AI_DAILY_LIMIT ?? 30);
  }

  private async used(userId: string): Promise<number> {
    const row = await this.prisma.aiUsage.findUnique({ where: { userId_dayKey: { userId, dayKey: toLocalDateKey(new Date()) } } });
    return row?.count ?? 0;
  }

  async status(userId: string) {
    const enabled = this.provider !== null;
    return { enabled, provider: this.provider?.name ?? null, remainingToday: enabled ? Math.max(0, this.limit - (await this.used(userId))) : 0 };
  }

  /** Kiểm tra bật/giới hạn rồi tính một lượt, sau đó gọi AI. */
  private async call(userId: string, user: string, opts: { maxTokens: number; json?: boolean }): Promise<string> {
    if (!this.provider) throw new ServiceUnavailableException('Chưa cấu hình AI');
    if ((await this.used(userId)) >= this.limit) throw new HttpException(`Hết lượt AI hôm nay (${this.limit} lượt)`, HttpStatus.TOO_MANY_REQUESTS);
    const dayKey = toLocalDateKey(new Date());
    await this.prisma.aiUsage.upsert({
      where: { userId_dayKey: { userId, dayKey } },
      create: { userId, dayKey, count: 1 },
      update: { count: { increment: 1 } },
    });
    try {
      return await this.provider.complete(SYSTEM, user, opts);
    } catch (e) {
      if (e instanceof AiTimeoutError) throw new GatewayTimeoutException('AI phản hồi quá lâu');
      throw new BadGatewayException('Không gọi được dịch vụ AI, hãy thử lại');
    }
  }

  async cards(userId: string, noteId: string) {
    const n = await this.prisma.object.findFirst({ where: { id: noteId, userId, type: ObjectType.NOTE, lifecycle: { not: ObjectLifecycle.TRASH } }, select: { title: true, description: true } });
    if (!n) throw new NotFoundException('Không tìm thấy ghi chú');
    const prompt = `Ghi chú "${n.title}":\n${clampText(n.description, 8000)}\n\nHãy đề xuất tối đa 10 thẻ ôn tập (câu hỏi ngắn, đáp án ngắn) về những ý quan trọng. Trả về DUY NHẤT một mảng JSON dạng [{"front":"câu hỏi","back":"đáp án"}], không kèm chữ nào khác. Không dùng ký tự "::" trong nội dung.`;
    const cards = parseCardsJson(await this.call(userId, prompt, { maxTokens: 1500, json: true }));
    if (!cards) throw new BadGatewayException('AI trả lời không hợp lệ, hãy thử lại');
    return { cards };
  }

  /**
   * ✨ Gợi ý các bước (Y-33, 24/11): gửi tên, phần chữ của mô tả và các bước đã có; nhận 3–6 bước mới.
   * Chỉ trả bản nháp: người dùng chọn rồi mới thêm vào «Các bước».
   */
  async steps(userId: string, objectId: string) {
    const t = await this.prisma.object.findFirst({
      where: { id: objectId, userId, type: ObjectType.TASK, lifecycle: { not: ObjectLifecycle.TRASH } },
      select: { title: true, description: true },
    });
    if (!t) throw new NotFoundException('Không tìm thấy việc');
    const lines = (t.description ?? '').split(/\r?\n/);
    const existing = lines.map((l) => STEP_LINE.exec(l)?.[2]?.trim()).filter((x): x is string => !!x);
    const prose = clampText(lines.filter((l) => !STEP_LINE.test(l)).join('\n').trim(), 3000);
    const prompt = [
      `Việc cần làm: "${clampText(t.title, 255)}"`,
      prose && `Mô tả:\n${prose}`,
      existing.length > 0 && `Các bước đã có:\n${existing.map((s) => `- ${s}`).join('\n')}`,
      `Hãy chia việc này thành 3 đến 6 bước nhỏ, cụ thể, làm được ngay; mỗi bước bắt đầu bằng động từ, không quá 12 từ${existing.length > 0 ? ', không lặp lại các bước đã có' : ''}. Trả về DUY NHẤT một mảng JSON các chuỗi, ví dụ ["Đọc lại đề bài","Lập dàn ý ba phần"], không kèm chữ nào khác.`,
    ]
      .filter(Boolean)
      .join('\n\n');
    const steps = parseStepsJson(await this.call(userId, prompt, { maxTokens: 600, json: true }), existing);
    if (!steps) throw new BadGatewayException('AI trả lời không hợp lệ, hãy thử lại');
    return { steps };
  }

  async weeklySummary(userId: string, offset = 0) {
    const r = await this.reports.getWeekly(userId, offset);
    // Chỉ gửi SỐ LIỆU, không gửi nội dung hay tiêu đề
    const facts = {
      tuan: `${r.weekStart} – ${r.weekEnd}`,
      viecXong: r.tasks.completed,
      dungHan: r.tasks.onTimeRate,
      luotOn: r.study.reviews,
      phutTapTrung: r.study.minutes,
    };
    const prompt = `Số liệu tuần của người dùng (JSON): ${JSON.stringify(facts)}\n\nViết một đoạn tổng kết tuần tối đa 120 từ, giọng động viên nhưng trung thực, nêu 1 điều làm tốt và 1 gợi ý cho tuần sau. Chỉ trả về đoạn văn.`;
    return { paragraph: clampText((await this.call(userId, prompt, { maxTokens: 400 })).trim(), 1200) };
  }
}
