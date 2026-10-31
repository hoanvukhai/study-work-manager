import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type ActivityAction =
  | 'OBJECT_CREATED'
  | 'STATUS_CHANGED'
  | 'ASSIGNED'
  | 'COMMENTED'
  | 'MEMBER_JOINED'
  | 'MEMBER_LEFT'
  | 'MEMBER_REMOVED'
  | 'ROLE_CHANGED';

/** Ghi nhật ký hoạt động cho các Không gian CHUNG (không ghi cho Không gian riêng: giữ riêng tư). */
@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  /** Ghi vào mọi Không gian chung đang chứa mục. Lỗi ghi nhật ký không được làm hỏng thao tác chính. */
  async logForObject(actorId: string, objectId: string, action: ActivityAction, data: Record<string, unknown> = {}): Promise<void> {
    try {
      const spaces = await this.prisma.spaceObject.findMany({ where: { objectId, space: { isShared: true } }, select: { spaceId: true } });
      if (spaces.length === 0) return;
      await this.prisma.activity.createMany({
        data: spaces.map((s) => ({ spaceId: s.spaceId, actorId, objectId, action, data: data as Prisma.InputJsonValue })),
      });
    } catch {
      /* bỏ qua */
    }
  }

  async logForSpace(actorId: string, spaceId: string, action: ActivityAction, data: Record<string, unknown> = {}): Promise<void> {
    try {
      await this.prisma.activity.create({ data: { spaceId, actorId, action, data: data as Prisma.InputJsonValue } });
    } catch {
      /* bỏ qua */
    }
  }
}
