import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { UpdatePlacementDto } from './dto/placement.dto';
import { findTemplate, SPACE_TEMPLATES } from './templates';
import { AttachmentsService } from '../attachments/attachments.service';
import { ensureDefaultSpace } from './default-space';

export const LAST_SPACE_MESSAGE = 'Bạn cần giữ ít nhất một Không gian';

/** Đếm kèm theo Không gian: số mục và số liên kết công khai còn hiệu lực (để biết Riêng tư hay Công khai). */
const COUNTS = { spaceObjects: true, shareLinks: { where: { revokedAt: null } } } as const;

/** Thêm cờ isPublic (đang công khai bằng liên kết) và trả _count về dạng cũ { spaceObjects }. */
function withPublic<T extends { _count: { spaceObjects: number; shareLinks: number } }>(space: T) {
  const { shareLinks, spaceObjects } = space._count;
  return { ...space, _count: { spaceObjects }, isPublic: shareLinks > 0 };
}

/** Công cụ bật/tắt theo từng Không gian (QD-03). Khoá lạ bị bỏ, giá trị không phải boolean bị bỏ. */
export const SPACE_TOOL_KEYS = [
  'enableKanban',
  'enableCalendar',
  'enableProgress',
  // spec/10 §5
  'enableNotes',
  'enableMilestones',
  'enableReview',
  // plan/14: Tập trung là tính năng của Không gian
  'enableFocus',
] as const;

export function sanitizeSettings(input: unknown, current: unknown = {}): Record<string, boolean> {
  const base = current && typeof current === 'object' ? (current as Record<string, unknown>) : {};
  const next = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const out: Record<string, boolean> = {};
  for (const key of SPACE_TOOL_KEYS) {
    const v = key in next ? next[key] : base[key];
    if (typeof v === 'boolean') out[key] = v;
  }
  return out;
}

@Injectable()
export class SpacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentsService,
  ) {}

  /** Không gian mặc định của người dùng (tạo «Không gian của tôi» nếu chưa có). */
  ensureDefault(userId: string, tx?: Prisma.TransactionClient) {
    return ensureDefaultSpace(tx ?? this.prisma, userId);
  }

  async create(userId: string, dto: CreateSpaceDto) {
    return this.prisma.space.create({
      data: {
        userId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        icon: dto.icon ?? '📁',
        color: dto.color ?? '#6366f1',
        settings: sanitizeSettings(dto.settings),
        goal: dto.goal?.trim() || null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
    });
  }

  /** Danh sách mẫu để giao diện hiển thị (chỉ thông tin tóm tắt). */
  listTemplates() {
    return SPACE_TEMPLATES.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      icon: t.icon,
      color: t.color,
      settings: sanitizeSettings(t.settings ?? {}),
      taskCount: t.items.filter((i) => i.type === 'TASK').length,
      noteCount: t.items.filter((i) => i.type === 'NOTE').length,
    }));
  }

  /** Tạo Không gian từ mẫu: Không gian + các mục + liên kết phụ thuộc, tất cả trong một transaction. */
  async createFromTemplate(
    userId: string,
    templateId: string,
    overrides: { name?: string; icon?: string; color?: string; description?: string; settings?: unknown } = {},
  ) {
    const tpl = findTemplate(templateId);
    if (!tpl) throw new NotFoundException('Không tìm thấy mẫu Không gian');

    return this.prisma.$transaction(async (tx) => {
      const space = await tx.space.create({
        data: {
          userId,
          name: overrides.name?.trim() || tpl.name,
          description: overrides.description?.trim() || tpl.description,
          icon: overrides.icon || tpl.icon,
          color: overrides.color || tpl.color,
          goal: tpl.goal ?? null,
          settings: sanitizeSettings(overrides.settings ?? {}, tpl.settings ?? {}),
        },
      });

      const idByKey = new Map<string, string>();
      for (const [position, item] of tpl.items.entries()) {
        const isTask = item.type === 'TASK';
        const obj = await tx.object.create({
          data: {
            userId,
            type: item.type,
            title: item.title,
            description: item.description ?? null,
            status: isTask ? TaskStatus.TODO : null,
            priority: isTask ? (item.priority ?? 'MEDIUM') : null,
            estimatedMinutes: isTask ? (item.estimatedMinutes ?? null) : null,
          },
        });
        idByKey.set(item.key, obj.id);
        await tx.spaceObject.create({ data: { spaceId: space.id, objectId: obj.id, position } });
      }

      if (tpl.dependencies.length > 0) {
        await tx.objectRelation.createMany({
          data: tpl.dependencies.map(([a, b]) => ({
            fromObjectId: idByKey.get(a)!,
            toObjectId: idByKey.get(b)!,
            relationType: 'DEPENDS_ON' as const,
          })),
        });
      }
      return space;
    });
  }

  async findAll(userId: string, includeArchived = false) {
    const spaces = await this.prisma.space.findMany({
      where: {
        userId,
        deletedAt: null,
        archivedAt: includeArchived ? undefined : null,
      },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: COUNTS } },
    });
    return spaces.map(withPublic);
  }

  async findOne(userId: string, id: string) {
    const space = await this.prisma.space.findFirst({
      where: { id, userId, deletedAt: null },
      include: {
        _count: { select: { spaceObjects: true } },
      },
    });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian yêu cầu');
    return space;
  }

  /** Chi tiết Không gian kèm tiến độ: số Task đã xong / tổng số Task (bỏ việc đã huỷ, mục trong Thùng rác). */
  async getWithProgress(userId: string, id: string) {
    const space = await this.prisma.space.findFirst({ where: { id, userId, deletedAt: null }, include: { _count: { select: COUNTS } } });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian yêu cầu');
    const taskWhere = {
      type: ObjectType.TASK,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      status: { not: TaskStatus.CANCELLED },
      spaceObjects: { some: { spaceId: id } },
    };
    const [total, done] = await Promise.all([
      this.prisma.object.count({ where: taskWhere }),
      this.prisma.object.count({ where: { ...taskWhere, status: TaskStatus.DONE } }),
    ]);
    return { ...withPublic(space), progress: { done, total } };
  }

  /** Ghim / đặt vị trí một mục trong một Không gian. */
  async updatePlacement(userId: string, spaceId: string, objectId: string, dto: UpdatePlacementDto) {
    await this.findOne(userId, spaceId);
    const placement = await this.prisma.spaceObject.findFirst({
      where: { spaceId, objectId, object: { userId } },
    });
    if (!placement) throw new NotFoundException('Mục không nằm trong Không gian này');
    return this.prisma.spaceObject.update({
      where: { spaceId_objectId: { spaceId, objectId } },
      data: {
        ...(dto.isPinned !== undefined && { isPinned: dto.isPinned }),
        ...(dto.position !== undefined && { position: dto.position }),
      },
      select: { spaceId: true, objectId: true, isPinned: true, position: true },
    });
  }

  /** Đặt lại thứ tự: các mục trong danh sách nhận vị trí 0..n-1 theo đúng thứ tự gửi lên. */
  async reorder(userId: string, spaceId: string, objectIds: string[]) {
    await this.findOne(userId, spaceId);
    const placements = await this.prisma.spaceObject.findMany({
      where: { spaceId, objectId: { in: objectIds }, object: { userId } },
      select: { objectId: true },
    });
    if (placements.length !== objectIds.length) {
      throw new BadRequestException('Danh sách có mục không thuộc Không gian này');
    }
    await this.prisma.$transaction(
      objectIds.map((objectId, position) =>
        this.prisma.spaceObject.update({ where: { spaceId_objectId: { spaceId, objectId } }, data: { position } }),
      ),
    );
    return { updated: objectIds.length };
  }

  async update(userId: string, id: string, dto: UpdateSpaceDto) {
    const space = await this.findOne(userId, id);

    let archivedAt: Date | null | undefined = undefined;
    if (dto.isArchived !== undefined) {
      archivedAt = dto.isArchived ? new Date() : null;
      if (dto.isArchived && !space.archivedAt) await this.assertNotLast(userId, id);
    }

    return this.prisma.space.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.description !== undefined && { description: dto.description?.trim() || null }),
        ...(dto.icon !== undefined && { icon: dto.icon }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.settings !== undefined && { settings: sanitizeSettings(dto.settings, space.settings) }),
        ...(dto.goal !== undefined && { goal: dto.goal?.trim() || null }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
        ...(archivedAt !== undefined && { archivedAt }),
      },
    });
  }

  /** Luôn còn ít nhất một Không gian của mình đang dùng (chưa lưu trữ, chưa vào Thùng rác). */
  private async assertNotLast(userId: string, id: string) {
    const others = await this.prisma.space.count({ where: { userId, id: { not: id }, archivedAt: null, deletedAt: null } });
    if (others === 0) throw new BadRequestException(LAST_SPACE_MESSAGE);
  }

  /**
   * Xoá mềm (plan/14 §3.11): Không gian vào Thùng rác cùng mọi mục đang dùng bên trong,
   * mỗi mục ghi `metadata.trashedWithSpace` để khôi phục đúng. Mục đã ở Thùng rác từ trước giữ nguyên.
   */
  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.assertNotLast(userId, id);
    const trashed = await this.prisma.$transaction(async (tx) => {
      const n = await tx.$executeRaw`
        UPDATE "objects"
        SET "lifecycle" = 'TRASH'::"ObjectLifecycle",
            "deleted_at" = now(),
            "metadata" = COALESCE("metadata", '{}'::jsonb) || jsonb_build_object('trashedWithSpace', ${id}::text)
        WHERE "lifecycle" <> 'TRASH'::"ObjectLifecycle"
          AND "id" IN (SELECT "object_id" FROM "space_objects" WHERE "space_id" = ${id}::uuid)`;
      await tx.space.update({ where: { id }, data: { deletedAt: new Date() } });
      return n;
    });
    return { message: 'Đã chuyển Không gian vào Thùng rác. Khôi phục được ở Thùng rác.', trashedItems: trashed };
  }

  /** Không gian đã xoá của mình, kèm số mục. */
  async listTrash(userId: string) {
    return this.prisma.space.findMany({
      where: { userId, deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      select: { id: true, name: true, icon: true, color: true, deletedAt: true, _count: { select: { spaceObjects: true } } },
    });
  }

  private async findDeleted(userId: string, id: string) {
    const space = await this.prisma.space.findFirst({ where: { id, userId, deletedAt: { not: null } } });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian trong Thùng rác');
    return space;
  }

  /** Khôi phục: mục đi theo Không gian trở lại bình thường, bỏ dấu đánh dấu; mục đã ở Thùng rác từ trước vẫn ở đó. */
  async restore(userId: string, id: string) {
    await this.findDeleted(userId, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        UPDATE "objects"
        SET "lifecycle" = 'ACTIVE'::"ObjectLifecycle",
            "deleted_at" = NULL,
            "metadata" = "metadata" - 'trashedWithSpace'
        WHERE "metadata"->>'trashedWithSpace' = ${id}
          AND "id" IN (SELECT "object_id" FROM "space_objects" WHERE "space_id" = ${id}::uuid)`;
      await tx.space.update({ where: { id }, data: { deletedAt: null } });
    });
    return this.findOne(userId, id);
  }

  /** Xoá hẳn một Không gian đang trong Thùng rác cùng mọi mục của nó; tệp đính kèm xoá khỏi đĩa sau khi CSDL đã commit. */
  async purge(userId: string, id: string) {
    await this.findDeleted(userId, id);
    return this.purgeRow(id);
  }

  private async purgeRow(id: string) {
    const rows = await this.prisma.spaceObject.findMany({ where: { spaceId: id }, select: { objectId: true } });
    const objectIds = rows.map((r) => r.objectId);
    const fileKeys = await this.attachments.keysOfObjects({ objectIds });
    await this.prisma.$transaction([
      this.prisma.object.deleteMany({ where: { id: { in: objectIds } } }),
      this.prisma.space.delete({ where: { id } }),
    ]);
    await this.attachments.removeFiles(fileKeys);
    return { message: 'Đã xoá vĩnh viễn Không gian', items: objectIds.length };
  }

  /** Thùng rác tự dọn (QD-36): xoá hẳn mọi Không gian (của mọi người) đã xoá trước mốc `cutoff`. */
  async purgeDeletedBefore(cutoff: Date) {
    const spaces = await this.prisma.space.findMany({ where: { deletedAt: { lt: cutoff } }, select: { id: true } });
    let items = 0;
    for (const s of spaces) items += (await this.purgeRow(s.id)).items;
    return { spaces: spaces.length, items };
  }

  /** Dọn sạch Thùng rác: xoá hẳn mọi Không gian đã xoá của mình. Trả về số Không gian đã xoá. */
  async purgeAllDeleted(userId: string) {
    const spaces = await this.prisma.space.findMany({ where: { userId, deletedAt: { not: null } }, select: { id: true } });
    let items = 0;
    for (const s of spaces) items += (await this.purgeRow(s.id)).items;
    return { spaces: spaces.length, items };
  }
}
