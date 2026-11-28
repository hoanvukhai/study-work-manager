import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** TL7: chức năng tự bật khi người dùng bắt đầu dùng (chỉ chủ Không gian mới đổi được cài đặt). */
export async function enableSpaceTools(prisma: PrismaService, userId: string, spaceId: string, keys: string[]) {
  const space = await prisma.space.findFirst({ where: { id: spaceId, userId }, select: { settings: true } });
  if (!space) return;
  const cur = (space.settings && typeof space.settings === 'object' ? space.settings : {}) as Record<string, unknown>;
  if (keys.every((k) => cur[k] === true)) return;
  await prisma.space.update({
    where: { id: spaceId },
    data: { settings: { ...cur, ...Object.fromEntries(keys.map((k) => [k, true])) } as Prisma.InputJsonValue },
  });
}
