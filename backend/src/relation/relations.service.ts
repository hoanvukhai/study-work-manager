import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../access/access.service';
import { CreateRelationDto } from './dto/create-relation.dto';
import { ObjectKind, ObjectLifecycle, ObjectType, RelationType } from '@prisma/client';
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

    // «Đang chờ» (DEPENDS_ON): chỉ giữa các việc, cấm tạo vòng (QD-09)
    if (dto.relationType === RelationType.DEPENDS_ON) {
      if (fromObject.type !== ObjectType.TASK || toObject.type !== ObjectType.TASK) {
        throw new BadRequestException('Quan hệ "Đang chờ" chỉ áp dụng giữa các công việc');
      }

      const edges = await this.prisma.objectRelation.findMany({
        where: { relationType: RelationType.DEPENDS_ON, fromObject: { userId } },
        select: { fromObjectId: true, toObjectId: true },
      });
      const graph = edges.map((e) => ({ from: e.fromObjectId, to: e.toObjectId }));

      if (wouldCreateCycle(graph, dto.fromObjectId, dto.toObjectId)) {
        throw new BadRequestException('Liên kết này tạo vòng phụ thuộc (A cần B xong trước, mà B lại cần A)');
      }
    }

    // «Cha–con» chỉ còn để gắn việc vào Mốc cùng Không gian; việc con đã thay bằng «Các bước» trong mô tả (QD-46)
    if (dto.relationType === RelationType.PARENT_OF) {
      const isMilestone = (o: { type: ObjectType; kind: ObjectKind | null }) => o.type === ObjectType.TASK && o.kind === ObjectKind.MILESTONE;
      if (!isMilestone(fromObject) || toObject.type !== ObjectType.TASK || isMilestone(toObject)) {
        throw new BadRequestException('Chỉ gắn được một việc vào Mốc. Muốn chia việc nhỏ hơn thì thêm «Các bước» trong mô tả');
      }
      const places = await this.prisma.spaceObject.findMany({
        where: { objectId: { in: [fromObject.id, toObject.id] } },
        select: { objectId: true, spaceId: true },
      });
      const spaceOf = (id: string) => places.find((p) => p.objectId === id)?.spaceId;
      if (spaceOf(fromObject.id) !== spaceOf(toObject.id)) {
        throw new BadRequestException('Mốc và việc phải cùng một Không gian');
      }
      const already = await this.prisma.objectRelation.findFirst({
        where: { toObjectId: dto.toObjectId, relationType: RelationType.PARENT_OF },
        select: { id: true },
      });
      if (already) throw new BadRequestException('Việc này đã thuộc một mốc khác');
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
                userId,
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
