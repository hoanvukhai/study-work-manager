import { BadGatewayException, GatewayTimeoutException, HttpException, HttpStatus, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';
import { toLocalDateKey } from '../common/timezone';
import { AI_PROVIDER, AiProvider, AiTimeoutError } from './ai.provider';
import { clampText, parseCardsJson } from './ai-validate';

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
