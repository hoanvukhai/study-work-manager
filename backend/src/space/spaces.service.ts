import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { UpdatePlacementDto } from './dto/placement.dto';
import { findTemplate, SPACE_TEMPLATES } from './templates';
import { AccessService } from '../collab/access.service';

/** Công cụ bật/tắt theo từng Không gian (QD-03). Khoá lạ bị bỏ, giá trị không phải boolean bị bỏ. */
export const SPACE_TOOL_KEYS = [
  'enableKanban',
  'enableCalendar',
  'enableProgress',
  'enableReflect',
  // spec/10 §5
  'enableNotes',
  'enableMilestones',
  'enableCourses',
  'enableLearning',
  'enableTimetable',
  'enableReview',
  'enableGrades',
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
  constructor(private readonly prisma: PrismaService, private readonly access: AccessService) {}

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
      taskCount: t.items.filter((i) => i.type === 'TASK').length,
      noteCount: t.items.filter((i) => i.type === 'NOTE').length,
    }));
  }

  /** Tạo Không gian từ mẫu: Không gian + các mục + liên kết phụ thuộc, tất cả trong một transaction. */
  async createFromTemplate(
    userId: string,
    templateId: string,
    overrides: { name?: string; icon?: string; color?: string; description?: string } = {},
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
          settings: sanitizeSettings(tpl.settings ?? {}),
        },
      });

      // Mẫu học tập tạo sẵn một môn cùng tên Không gian; các mục của mẫu thuộc môn đó
      const course = tpl.course
        ? await tx.course.create({ data: { spaceId: space.id, createdById: userId, name: overrides.name?.trim() || tpl.name } })
        : null;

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
            ...(course && { courseId: course.id }),
          },
        });
        idByKey.set(item.key, obj.id);
        await tx.spaceObject.create({ data: { spaceId: space.id, objectId: obj.id, position } });
      }

      // Việc sinh từ ghi chú trong mẫu → liên kết SPAWNED_FROM kèm đoạn trích
      const spawnLinks = tpl.items.filter((i) => i.spawnedFrom && idByKey.has(i.spawnedFrom));
      if (spawnLinks.length > 0) {
        await tx.objectRelation.createMany({
          data: spawnLinks.map((i) => ({
            fromObjectId: idByKey.get(i.key)!,
            toObjectId: idByKey.get(i.spawnedFrom!)!,
            relationType: 'SPAWNED_FROM' as const,
            label: i.excerpt ?? null,
          })),
        });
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
    // C1: gồm cả Không gian chung mà mình là thành viên (kèm vai trò và tên chủ)
    const rows = await this.prisma.space.findMany({
      where: {
        OR: [{ userId }, { members: { some: { userId } } }],
        archivedAt: includeArchived ? undefined : null,
      },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { spaceObjects: true } },
        user: { select: { fullName: true } },
        members: { where: { userId }, select: { role: true } },
      },
    });
    return rows.map(({ members, user, ...s }) => ({
      ...s,
      role: s.userId === userId ? 'OWNER' : (members[0]?.role ?? 'VIEWER'),
      ownerName: user.fullName,
    }));
  }

  async findOne(userId: string, id: string) {
    const space = await this.prisma.space.findFirst({
      where: { id, userId },
      include: {
        _count: { select: { spaceObjects: true } },
      },
    });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian yêu cầu');
    return space;
  }

  /** Chi tiết Không gian kèm tiến độ: số Task đã xong / tổng số Task (bỏ việc đã huỷ, mục trong Thùng rác). */
  async getWithProgress(userId: string, id: string) {
    const role = await this.access.spaceRole(userId, id);
    if (!role) throw new NotFoundException('Không tìm thấy Không gian yêu cầu');
    const space = await this.prisma.space.findUniqueOrThrow({ where: { id }, include: { _count: { select: { spaceObjects: true } }, user: { select: { fullName: true } } } });
    const { user, ...spaceRest } = space;
    // Tiến độ tính trên mọi việc trong Không gian (kể cả của các thành viên khác)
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
    return { ...spaceRest, role, ownerName: user.fullName, progress: { done, total } };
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

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    // DR5: môn học và điểm xoá theo Không gian (mục vẫn giữ lại)
    // QD-04: Xoá Space chỉ gỡ Object ra khỏi Space (thông qua CASCADE của space_objects), Object không bị xoá
    await this.prisma.space.delete({ where: { id } });
    return { message: 'Đã xoá Không gian thành công. Các mục bên trong vẫn được lưu giữ an toàn.' };
  }
}
