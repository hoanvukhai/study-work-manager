import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { NotificationSettings, ObjectLifecycle, ObjectType, Prisma, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { APP_NAME } from '../common/brand';
import { startOfLocalDay, startOfLocalWeek, toLocalDateKey } from '../common/timezone';
import { NEW_CARDS_PER_DAY } from '../study/limits';
import { classifyDue, describeDistance, eventEndedAt, formatVn, isInQuietHours } from './rules';
import { MailService } from '../mail/mail.service';
import { PushService, urlForNotification } from '../push/push.service';
import { ReportsService } from '../reports/reports.service';
import { UpdateNotificationSettingsDto } from './dto/notifications.dto';

export const NOTIFICATION_TYPES = {
  DEADLINE_SOON: 'DEADLINE_SOON',
  OVERDUE: 'OVERDUE',
  EVENT_SOON: 'EVENT_SOON',
  DAILY_DIGEST: 'DAILY_DIGEST',
  WEEKLY_SUMMARY: 'WEEKLY_SUMMARY',
  STUDY_DUE: 'STUDY_DUE',
  SYSTEM: 'SYSTEM',
} as const;

const DEFAULT_SETTINGS = {
  remindBeforeMinutes: 1440,
  quietHoursEnabled: false,
  quietStartMinute: 1380,
  quietEndMinute: 420,
  enableDeadline: true,
  enableOverdue: true,
  enableEvent: true,
  enableDigest: true,
  enableStudy: true,
  emailDigest: false,
  emailWeekly: false,
};

/** Từ ngần này thẻ đến hạn trở lên mới nhắc "đến lúc ôn" (tránh làm phiền vì 1–2 thẻ). */
const STUDY_NOTIFY_MIN_CARDS = 5;

/** Chỉ thẻ của bộ thẻ nằm trong Không gian đang bật Học tập mới được nhắc (plan/14 §3.8, QD-66). */
const IN_REVIEW_SPACE = {
  spaceObjects: { some: { space: { deletedAt: null, archivedAt: null, settings: { path: ['enableReview'], equals: true } } } },
};

/**
 * Số thẻ cần ôn để nhắc (QD-66): thẻ đã học đến hạn + thẻ mới, thẻ mới tính tối đa bằng số thẻ mới mỗi ngày (không như
 * trang Học tập trừ số thẻ mới đã học hôm nay: nhắc chỉ cần xấp xỉ).
 */
async function dueCardCount(prisma: PrismaService, userId: string, now: Date) {
  const base = { userId, deletedAt: null, deck: { lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, ...IN_REVIEW_SPACE } };
  const [seen, fresh] = await Promise.all([
    prisma.flashcard.count({ where: { ...base, dueAt: { lte: now }, OR: [{ repetitions: { gt: 0 } }, { lastReviewedAt: { not: null } }] } }),
    prisma.flashcard.count({ where: { ...base, repetitions: 0, lastReviewedAt: null } }),
  ]);
  return seen + Math.min(fresh, NEW_CARDS_PER_DAY);
}
const DAY = 24 * 3600 * 1000;
const OPEN_STATUSES = { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] };

export interface NewNotification {
  userId: string;
  objectId?: string | null;
  type: string;
  title: string;
  message: string;
  dedupeKey: string;
  data?: Prisma.InputJsonValue;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly push: PushService,
    private readonly reports: ReportsService,
  ) {}

  // ---------- API người dùng ----------

  async list(userId: string, unreadOnly = false, limit = 50) {
    const [items, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId, ...(unreadOnly && { isRead: false }) },
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: {
          id: true,
          type: true,
          title: true,
          message: true,
          objectId: true,
          data: true,
          isRead: true,
          createdAt: true,
          // Tên Không gian của mục (nếu thông báo gắn với một mục)
          object: { select: { spaceObjects: { take: 1, select: { space: { select: { id: true, name: true, icon: true } } } } } },
        },
      }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);
    return {
      items: items.map(({ object, ...n }) => ({ ...n, space: object?.spaceObjects[0]?.space ?? null })),
      unreadCount,
    };
  }

  async unreadCount(userId: string) {
    return { unreadCount: await this.prisma.notification.count({ where: { userId, isRead: false } }) };
  }

  async markRead(userId: string, id: string) {
    const { count } = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
    if (count === 0) throw new NotFoundException('Không tìm thấy thông báo');
    return { message: 'Đã đánh dấu đã đọc' };
  }

  async markAllRead(userId: string) {
    const { count } = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: count };
  }

  async remove(userId: string, id: string) {
    const { count } = await this.prisma.notification.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Không tìm thấy thông báo');
    return { message: 'Đã xoá thông báo' };
  }

  async getSettings(userId: string): Promise<NotificationSettings> {
    return this.prisma.notificationSettings.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  async updateSettings(userId: string, dto: UpdateNotificationSettingsDto) {
    await this.getSettings(userId);
    return this.prisma.notificationSettings.update({ where: { userId }, data: { ...dto } });
  }

  // ---------- Tạo thông báo (có chống trùng) ----------

  /** Trả true nếu tạo mới, false nếu đã có thông báo cùng dedupeKey. */
  async createOnce(n: NewNotification): Promise<boolean> {
    try {
      await this.prisma.notification.create({
        data: {
          userId: n.userId,
          objectId: n.objectId ?? null,
          type: n.type,
          title: n.title,
          message: n.message,
          dedupeKey: n.dedupeKey,
          data: n.data ?? {},
        },
      });
      // B2: đẩy tới thiết bị đã đăng ký (lỗi đẩy không được làm hỏng việc tạo thông báo)
      this.push
        .send(n.userId, { title: n.title, body: n.message, url: urlForNotification({ objectId: n.objectId, data: n.data }), tag: n.dedupeKey })
        .catch(() => undefined);
      return true;
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') return false;
      throw e;
    }
  }

  /** Phát một thông báo hệ thống tới mọi người dùng không bị khoá (dùng cho Admin). */
  async broadcast(title: string, message: string, batchId: string): Promise<number> {
    const users = await this.prisma.user.findMany({ where: { lockedAt: null }, select: { id: true } });
    if (users.length === 0) return 0;
    const { count } = await this.prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        type: NOTIFICATION_TYPES.SYSTEM,
        title,
        message,
        dedupeKey: `SYSTEM:${batchId}`,
      })),
      skipDuplicates: true,
    });
    return count;
  }

  // ---------- Quét định kỳ ----------

  @Cron('*/5 * * * *')
  async scheduledScan() {
    try {
      const created = await this.scanAndCreate(new Date());
      if (created > 0) this.logger.log(`Đã tạo ${created} thông báo`);
    } catch (e) {
      this.logger.error('Quét thông báo thất bại', e instanceof Error ? e.stack : String(e));
    }
  }

  /** 00:00 UTC = 07:00 giờ Việt Nam. */
  @Cron('0 0 * * *', { timeZone: 'UTC' })
  async scheduledDigest() {
    const now = new Date();
    try {
      const created = await this.sendDailyDigest(now);
      if (created > 0) this.logger.log(`Đã gửi ${created} bản tin buổi sáng`);
    } catch (e) {
      this.logger.error('Gửi bản tin thất bại', e instanceof Error ? e.stack : String(e));
    }
    try {
      const weekly = await this.sendWeeklySummaries(now);
      if (weekly > 0) this.logger.log(`Đã gửi ${weekly} tổng kết tuần`);
    } catch (e) {
      this.logger.error('Gửi tổng kết tuần thất bại', e instanceof Error ? e.stack : String(e));
    }
  }

  /**
   * Quét việc sắp đến hạn / quá hạn / sự kiện sắp diễn ra / thẻ cần ôn và tạo thông báo mới.
   * Nhận `now` để kiểm thử được. Trả về số thông báo đã tạo.
   */
  async scanAndCreate(now: Date): Promise<number> {
    const users = await this.prisma.user.findMany({
      where: { lockedAt: null },
      select: { id: true, notificationSettings: true },
    });

    let created = 0;
    for (const u of users) {
      const s = { ...DEFAULT_SETTINGS, ...(u.notificationSettings ?? {}) };
      if (isInQuietHours(now, s.quietHoursEnabled, s.quietStartMinute, s.quietEndMinute)) continue;
      created += await this.scanUser(u.id, s, now);
    }
    return created;
  }

  private async scanUser(userId: string, s: typeof DEFAULT_SETTINGS, now: Date): Promise<number> {
    let created = 0;
    const dayKey = toLocalDateKey(now);
    const active = { userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null };

    if (s.enableDeadline || s.enableOverdue) {
      const tasks = await this.prisma.object.findMany({
        where: {
          ...active,
          type: ObjectType.TASK,
          status: OPEN_STATUSES,
          dueDate: {
            not: null,
            lte: new Date(now.getTime() + s.remindBeforeMinutes * 60000),
            gte: new Date(now.getTime() - 8 * DAY),
          },
        },
        select: { id: true, title: true, dueDate: true },
      });

      for (const t of tasks) {
        const due = t.dueDate as Date;
        const cls = classifyDue(due, now, s.remindBeforeMinutes);
        if (cls === 'SOON' && s.enableDeadline) {
          created += Number(
            await this.createOnce({
              userId,
              objectId: t.id,
              type: NOTIFICATION_TYPES.DEADLINE_SOON,
              title: 'Sắp đến hạn',
              message: `"${t.title}" đến hạn lúc ${formatVn(due)} (${describeDistance(due, now)}).`,
              dedupeKey: `DEADLINE_SOON:${t.id}:${due.toISOString()}`,
            }),
          );
        } else if (cls === 'OVERDUE' && s.enableOverdue) {
          created += Number(
            await this.createOnce({
              userId,
              objectId: t.id,
              type: NOTIFICATION_TYPES.OVERDUE,
              title: 'Đã quá hạn',
              message: `"${t.title}" ${describeDistance(due, now)} (hạn ${formatVn(due)}).`,
              dedupeKey: `OVERDUE:${t.id}:${dayKey}`,
            }),
          );
        }
      }
    }

    if (s.enableEvent) {
      const events = await this.prisma.object.findMany({
        where: {
          ...active,
          type: ObjectType.EVENT,
          startAt: { gt: now, lte: new Date(now.getTime() + s.remindBeforeMinutes * 60000) },
        },
        select: { id: true, title: true, startAt: true },
      });
      for (const e of events) {
        const start = e.startAt as Date;
        created += Number(
          await this.createOnce({
            userId,
            objectId: e.id,
            type: NOTIFICATION_TYPES.EVENT_SOON,
            title: 'Sự kiện sắp diễn ra',
            message: `"${e.title}" bắt đầu lúc ${formatVn(start)} (${describeDistance(start, now)}).`,
            dedupeKey: `EVENT_SOON:${e.id}:${start.toISOString()}`,
          }),
        );
      }
    }

    if (s.enableStudy) {
      const dueCards = await dueCardCount(this.prisma, userId, now);
      if (dueCards >= STUDY_NOTIFY_MIN_CARDS) {
        created += Number(
          await this.createOnce({
            userId,
            type: NOTIFICATION_TYPES.STUDY_DUE,
            title: 'Đến lúc ôn tập',
            message: `Có ${dueCards} thẻ cần ôn hôm nay.`,
            dedupeKey: `STUDY_DUE:${dayKey}`,
            data: { dueCards },
          }),
        );
      }
    }

    return created;
  }

  /** Bản tin buổi sáng: tổng hợp việc đến hạn hôm nay, sự kiện, việc quá hạn, thẻ cần ôn. */
  async sendDailyDigest(now: Date): Promise<number> {
    const dayStart = startOfLocalDay(now);
    const dayEnd = new Date(dayStart.getTime() + DAY);
    const dayKey = toLocalDateKey(now);

    const users = await this.prisma.user.findMany({
      where: { lockedAt: null },
      select: { id: true, email: true, emailVerifiedAt: true, notificationSettings: true },
    });

    let created = 0;
    for (const u of users) {
      const s = { ...DEFAULT_SETTINGS, ...(u.notificationSettings ?? {}) };
      if (!s.enableDigest) continue;

      const active = { userId: u.id, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null };
      const [dueToday, overdue, events, cards] = await Promise.all([
        this.prisma.object.count({
          where: { ...active, type: ObjectType.TASK, status: OPEN_STATUSES, dueDate: { gte: dayStart, lt: dayEnd } },
        }),
        this.prisma.object.count({
          where: { ...active, type: ObjectType.TASK, status: OPEN_STATUSES, dueDate: { lt: dayStart } },
        }),
        this.prisma.object.count({
          where: { ...active, type: ObjectType.EVENT, startAt: { gte: dayStart, lt: dayEnd } },
        }),
        dueCardCount(this.prisma, u.id, now),
      ]);

      if (dueToday + overdue + events + cards === 0) continue;

      const parts = [
        dueToday ? `${dueToday} việc đến hạn` : null,
        events ? `${events} sự kiện` : null,
        overdue ? `${overdue} việc quá hạn` : null,
        cards ? `${cards} thẻ cần ôn` : null,
      ].filter(Boolean);

      const isNew = await this.createOnce({
        userId: u.id,
        type: NOTIFICATION_TYPES.DAILY_DIGEST,
        title: 'Bản tin buổi sáng',
        message: `Hôm nay: ${parts.join(', ')}.`,
        dedupeKey: `DAILY_DIGEST:${dayKey}`,
        data: { dueToday, overdue, events, cards },
      });
      created += Number(isNew);
      // B5: email (chỉ khi người dùng bật; chưa cấu hình SMTP thì MailService chỉ ghi log). Chỉ gửi khi vừa tạo mới → không gửi trùng.
      // Chỉ gửi tới email đã xác thực (QD-94): không để ai dùng app gửi thư đều đặn tới hộp thư người khác
      if (isNew && s.emailDigest && u.emailVerifiedAt) await this.sendEmail(u.email, 'Bản tin buổi sáng', `Hôm nay: ${parts.join(', ')}.`);
    }
    return created;
  }

  /** Tổng kết tuần (TN-1, QD-90): gửi sáng thứ Hai (giờ VN) cho người bật emailWeekly, chống trùng bằng dedupeKey. */
  async sendWeeklySummaries(now: Date): Promise<number> {
    if (startOfLocalDay(now).getTime() !== startOfLocalWeek(now).getTime()) return 0;

    const users = await this.prisma.user.findMany({
      where: { lockedAt: null, notificationSettings: { emailWeekly: true } },
      select: { id: true, email: true, emailVerifiedAt: true },
    });

    const dm = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;
    let created = 0;
    for (const u of users) {
      const r = await this.reports.getWeekly(u.id, 1, now);
      const onTime = r.tasks.onTimeRate !== null ? ` (đúng hạn ${r.tasks.onTimeRate} %)` : '';
      const message = `Tuần ${dm(r.weekStart)} – ${dm(r.weekEnd)}: xong ${r.tasks.completed} việc${onTime}, ${r.study.reviews} lượt ôn thẻ, ${r.study.minutes} phút tập trung.`;

      const isNew = await this.createOnce({
        userId: u.id,
        type: NOTIFICATION_TYPES.WEEKLY_SUMMARY,
        title: 'Tổng kết tuần',
        message,
        dedupeKey: `WEEKLY_SUMMARY:${r.weekStart}`,
        data: { action: 'open', href: '/reports' },
      });
      if (isNew) {
        created += 1;
        // Thông báo trong app vẫn tạo; thư chỉ gửi tới email đã xác thực (QD-94)
        if (u.emailVerifiedAt) await this.sendEmail(u.email, 'Tổng kết tuần', message, '/reports');
      }
    }
    return created;
  }

  // ---------- Móc từ các thao tác khác ----------

  /** Xoá các nhắc hạn chưa đọc của một mục (khi mục xong/huỷ/vào Thùng rác). */
  async clearPendingReminders(userId: string, objectId: string) {
    await this.prisma.notification.deleteMany({
      where: {
        userId,
        objectId,
        isRead: false,
        type: { in: [NOTIFICATION_TYPES.DEADLINE_SOON, NOTIFICATION_TYPES.OVERDUE] },
      },
    });
  }

  /** Task vừa xong/huỷ: dọn nhắc hạn. (Thông báo «việc được mở khoá» đã bỏ cùng «Đang chờ», QD-48.) */
  async onTaskFinished(userId: string, taskId: string) {
    await this.clearPendingReminders(userId, taskId);
  }

  /** Gửi email thông báo; lỗi gửi không được làm hỏng cả đợt quét. */
  private async sendEmail(to: string, title: string, message: string, path = '') {
    const base = (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    try {
      await this.mail.send({
        to,
        subject: `${APP_NAME} — ${title}`,
        text: `${message}\n\nMở ứng dụng: ${base}${path}\n\nMuốn tắt email này: ${base}/settings?tab=notifications`,
      });
    } catch (e) {
      this.logger.error(`Gửi email tới ${to} thất bại`, e instanceof Error ? e.stack : String(e));
    }
  }
}
