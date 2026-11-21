import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as webpush from 'web-push';
import { PrismaService } from '../prisma/prisma.service';
import { isAllowedPushEndpoint } from './push-endpoint';

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

const MAX_FAILS = 5;

/** Đường dẫn mở khi bấm thông báo đẩy, suy ra từ `data` của thông báo. */
export function urlForNotification(n: { objectId?: string | null; data?: unknown }): string {
  const d = (n.data ?? {}) as { action?: string; objectId?: string; href?: string };
  if (d.action === 'open' && typeof d.href === 'string' && d.href.startsWith('/')) return d.href;
  if (n.objectId) return `/?open=${n.objectId}`;
  return '/';
}

/** B2: gửi Web Push tới các thiết bị đã đăng ký. Chưa có khoá VAPID thì không làm gì. */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private readonly configured: boolean;

  constructor(private readonly prisma: PrismaService) {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    this.configured = !!pub && !!priv;
    if (this.configured) webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:admin@localhost', pub as string, priv as string);
  }

  get isConfigured() {
    return this.configured;
  }

  publicKey() {
    return { publicKey: this.configured ? (process.env.VAPID_PUBLIC_KEY as string) : null };
  }

  async subscribe(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }, userAgent?: string) {
    if (!isAllowedPushEndpoint(sub.endpoint)) throw new BadRequestException('Địa chỉ đăng ký không thuộc dịch vụ thông báo đẩy được hỗ trợ');
    // Cùng một trình duyệt đăng nhập tài khoản khác thì gán lại cho người dùng hiện tại
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: sub.endpoint },
      create: { userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent: userAgent?.slice(0, 200) },
      update: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth, failCount: 0 },
    });
    return { subscribed: true };
  }

  async unsubscribe(userId: string, endpoint: string) {
    const { count } = await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
    return { removed: count };
  }

  async count(userId: string) {
    return { count: await this.prisma.pushSubscription.count({ where: { userId } }) };
  }

  /** Gửi tới mọi thiết bị của người dùng; lỗi từng thiết bị không ảnh hưởng thiết bị khác. */
  async send(userId: string, payload: PushPayload): Promise<number> {
    if (!this.configured) return 0;
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });
    let ok = 0;
    for (const s of subs) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload));
        await this.prisma.pushSubscription.update({ where: { id: s.id }, data: { failCount: 0, lastSuccessAt: new Date() } });
        ok += 1;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410 || s.failCount + 1 >= MAX_FAILS) {
          await this.prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
        } else {
          await this.prisma.pushSubscription.update({ where: { id: s.id }, data: { failCount: { increment: 1 } } }).catch(() => undefined);
        }
        this.logger.warn(`Đẩy thông báo thất bại (${status ?? 'lỗi mạng'})`);
      }
    }
    return ok;
  }
}
