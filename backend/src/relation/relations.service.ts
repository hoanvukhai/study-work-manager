import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../collab/access.service';
import { CreateRelationDto } from './dto/create-relation.dto';
import { ObjectLifecycle, ObjectType, RelationType } from '@prisma/client';
import { wouldCreateCycle } from '../planning/graph';

const objectSelect = {
  id: true,
  type: true,
  title: true,
  status: true,
  priority: true,
  description: true,
  dueDate: true,
  startAt: true,
  endAt: true,
  lifecycle: true,
};

@Injectable()
export class RelationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessSvc: AccessService,
  ) {}

  async create(userId: string, dto: CreateRelationDto) {
    if (dto.fromObjectId === dto.toObjectId) {
      throw new BadRequestException('Không thể liên kết một mục với chính nó');
    }

    const [fromObject, toObject] = await Promise.all([
      this.prisma.object.findFirst({ where: { id: dto.fromObjectId, userId } }),
      this.prisma.object.findFirst({ where: { id: dto.toObjectId, userId } }),
    ]);

    if (!fromObject) throw new NotFoundException('Không tìm thấy đối tượng nguồn');
    if (!toObject) throw new NotFoundException('Không tìm thấy đối tượng đích');

    // QD-09: Không cho phép liên kết với mục trong Thùng rác
    if (fromObject.lifecycle === ObjectLifecycle.TRASH || toObject.lifecycle === ObjectLifecycle.TRASH) {
      throw new BadRequestException('Không thể liên kết với đối tượng đang nằm trong Thùng rác');
    }

    // Quan hệ có ý nghĩa lập kế hoạch: chỉ giữa các Task, cấm tạo vòng (QD-09)
    if (dto.relationType === RelationType.DEPENDS_ON || dto.relationType === RelationType.PARENT_OF) {
      if (fromObject.type !== ObjectType.TASK || toObject.type !== ObjectType.TASK) {
        throw new BadRequestException('Quan hệ "Phụ thuộc" và "Việc con" chỉ áp dụng giữa các công việc (Task)');
      }

      const edges = await this.prisma.objectRelation.findMany({
        where: { relationType: dto.relationType, fromObject: { userId } },
        select: { fromObjectId: true, toObjectId: true },
      });
      const graph = edges.map((e) => ({ from: e.fromObjectId, to: e.toObjectId }));

      if (wouldCreateCycle(graph, dto.fromObjectId, dto.toObjectId)) {
        throw new BadRequestException(
          dto.relationType === RelationType.DEPENDS_ON
            ? 'Liên kết này tạo vòng phụ thuộc (A cần B xong trước, mà B lại cần A)'
            : 'Liên kết này tạo vòng cha–con',
        );
      }

      if (dto.relationType === RelationType.PARENT_OF && graph.some((e) => e.to === dto.toObjectId)) {
        throw new BadRequestException('Công việc này đã có một việc cha khác');
      }
    }

    const existing = await this.prisma.objectRelation.findUnique({
      where: {
        fromObjectId_toObjectId_relationType: {
          fromObjectId: dto.fromObjectId,
          toObjectId: dto.toObjectId,
          relationType: dto.relationType,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Mối quan hệ liên kết này đã tồn tại');
    }

    return this.prisma.objectRelation.create({
      data: {
        fromObjectId: dto.fromObjectId,
        toObjectId: dto.toObjectId,
        relationType: dto.relationType,
        label: dto.label?.trim() || null,
      },
      include: {
        fromObject: { select: objectSelect },
        toObject: { select: objectSelect },
      },
    });
  }

  async findByObjectId(userId: string, objectId: string) {
    // Thành viên Không gian chung xem được liên kết của mục (plan/11 C2, VR1); không có quyền thì 404
    const acc = await this.accessSvc.objectAccess(userId, objectId);
    if (!acc) throw new NotFoundException('Không tìm thấy đối tượng');

    // BUG-11: Ẩn các đối tượng đang nằm trong Thùng rác khỏi danh sách liên kết
    const [outgoing, incoming] = await Promise.all([
      this.prisma.objectRelation.findMany({
        where: {
          fromObjectId: objectId,
          toObject: { lifecycle: { not: ObjectLifecycle.TRASH }, deletedAt: null },
        },
        include: { toObject: { select: objectSelect } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.objectRelation.findMany({
        where: {
          toObjectId: objectId,
          fromObject: { lifecycle: { not: ObjectLifecycle.TRASH }, deletedAt: null },
        },
        include: { fromObject: { select: objectSelect } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // VR6: bỏ liên kết tới mục người xem không được thấy (ví dụ ghi chú riêng của chủ ở Không gian khác)
    const otherIds = [...new Set([...outgoing.map((r) => r.toObjectId), ...incoming.map((r) => r.fromObjectId)])];
    const visible = new Set(
      otherIds.length === 0
        ? []
        : (
            await this.prisma.object.findMany({
              where: {
                id: { in: otherIds },
                deletedAt: null,
                OR: [
                  { userId },
                  { lifecycle: ObjectLifecycle.ACTIVE, spaceObjects: { some: { space: { deletedAt: null, OR: [{ userId }, { members: { some: { userId } } }] } } } },
                ],
              },
              select: { id: true },
            })
          ).map((o) => o.id),
    );

    return {
      objectId,
      outgoing: outgoing.filter((r) => visible.has(r.toObjectId)),
      incoming: incoming.filter((r) => visible.has(r.fromObjectId)),
    };
  }

  async remove(userId: string, id: string) {
    const relation = await this.prisma.objectRelation.findFirst({
      where: {
        id,
        OR: [
          { fromObject: { userId } },
          { toObject: { userId } },
        ],
      },
    });

    if (!relation) {
      throw new NotFoundException('Không tìm thấy mối liên kết này');
    }

    await this.prisma.objectRelation.delete({ where: { id } });
    return { message: 'Đã xoá liên kết thành công' };
  }

  /** A4: sửa nhãn "vì sao nối" của một liên kết (chỉ chủ của mục nguồn). */
  async updateLabel(userId: string, id: string, label: string | null | undefined) {
    const rel = await this.prisma.objectRelation.findFirst({ where: { id, fromObject: { userId } }, select: { id: true } });
    if (!rel) throw new NotFoundException('Không tìm thấy liên kết');
    return this.prisma.objectRelation.update({
      where: { id },
      data: { label: label?.trim() || null },
      include: { fromObject: { select: objectSelect }, toObject: { select: objectSelect } },
    });
  }
}
