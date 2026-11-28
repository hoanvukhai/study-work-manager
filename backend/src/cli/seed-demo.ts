/**
 * Nạp dữ liệu mẫu để trình bày (QD-101): 3 tài khoản @demo.orbit.id.vn với câu chuyện khác nhau.
 * `prisma db seed` không chạy ở production nên lệnh này làm riêng, chạy được trong container backend:
 *
 *   docker compose -f docker-compose.prod.yml exec backend node dist/cli/seed-demo.js
 *   docker compose -f docker-compose.prod.yml exec backend node dist/cli/seed-demo.js --xoa   # xoá hết tài khoản mẫu
 *
 * Mật khẩu (dùng chung cho 3 tài khoản) nhập ẩn hai lần, không nằm trong mã nguồn (chạy không tương tác thì đặt DEMO_PASSWORD).
 * Chạy lại nhiều lần không nhân đôi: tài khoản mẫu cũ bị xoá rồi tạo lại. Chỉ đụng tới email @demo.orbit.id.vn
 * và từ chối nếu email đó đang là quản trị viên.
 */
import { ObjectLifecycle, ObjectType, Prisma, PrismaClient, Role, TaskStatus } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { passwordProblem } from '../auth/password-policy';
import { hashPassword } from '../auth/password-hash';
import { ensureDefaultColumns } from '../column/columns';
import { ensureDefaultSpace } from '../space/default-space';
import { buildDemoAccounts, DemoAccount, DEMO_DOMAIN } from './demo-data';
import { askHidden } from './prompt';
import { parseSeedDemoArgs } from './seed-demo-args';

const json = (v: unknown) => v as Prisma.InputJsonValue;

export interface SeedSummary {
  objects: number;
  decks: number;
  cards: number;
  /** Liên kết công khai (chỉ xem) vừa tạo: token chỉ biết ở đây. */
  shareUrls: { space: string; url: string }[];
}

/** Ghi toàn bộ dữ liệu của một tài khoản mẫu (tài khoản đã được tạo, chưa có dữ liệu). */
export async function writeAccountData(prisma: PrismaClient, userId: string, account: DemoAccount, appUrl: string): Promise<SeedSummary> {
  const summary: SeedSummary = { objects: 0, decks: 0, cards: 0, shareUrls: [] };
  const ids = new Map<string, string>();
  const keyId = (key: string) => {
    const id = ids.get(key);
    if (!id) throw new Error(`Khoá dữ liệu mẫu không tồn tại: ${key}`);
    return id;
  };

  if (account.spaces.length === 0) {
    await ensureDefaultSpace(prisma, userId);
    return summary;
  }

  const spaceIds = new Map<string, string>();
  for (const sp of account.spaces) {
    const space = await prisma.space.create({
      data: {
        userId, name: sp.name, icon: sp.icon, color: sp.color, goal: sp.goal ?? null,
        dueDate: sp.due ?? null, archivedAt: sp.archivedAt ?? null, settings: json(sp.settings),
      },
    });
    spaceIds.set(sp.key, space.id);
    await ensureDefaultColumns(prisma, space.id);
    const columnIds = new Map<string, string>();
    for (const [i, c] of (sp.extraColumns ?? []).entries()) {
      const col = await prisma.taskColumn.create({ data: { spaceId: space.id, name: c.name, group: c.group, position: 1 + i } });
      columnIds.set(c.name, col.id);
    }

    let position = 0;
    for (const o of sp.objects) {
      const trashed = o.trashedAt !== undefined;
      const created = await prisma.object.create({
        data: {
          userId,
          type: o.type,
          title: o.title,
          body: o.body ?? null,
          steps: json(o.steps ?? []),
          status: o.type === ObjectType.TASK ? (o.status ?? TaskStatus.TODO) : null,
          priority: o.priority ?? null,
          lifecycle: trashed ? ObjectLifecycle.TRASH : ObjectLifecycle.ACTIVE,
          deletedAt: o.trashedAt ?? null,
          dueDate: o.due ?? null,
          startAt: o.start ?? null,
          endAt: o.end ?? null,
          completedAt: o.completedAt ?? null,
          estimatedMinutes: o.estimatedMinutes ?? null,
          url: o.url ?? null,
          metadata: json(o.metadata ?? {}),
          // Không có luật lặp thì bỏ trống (NULL của CSDL); Prisma.JsonNull sẽ ghi JSON null và vi phạm ràng buộc objects_recurrence_task_event
          recurrence: o.recurrence ? json(o.recurrence) : undefined,
          columnId: o.column ? columnIds.get(o.column) ?? null : null,
        },
      });
      ids.set(o.key, created.id);
      await prisma.spaceObject.create({ data: { spaceId: space.id, objectId: created.id, position: position++, isPinned: o.pinned === true } });
      summary.objects++;
    }

    for (const d of sp.decks) {
      const deck = await prisma.object.create({ data: { userId, type: ObjectType.DECK, title: d.title, lifecycle: ObjectLifecycle.ACTIVE } });
      ids.set(d.key, deck.id);
      await prisma.spaceObject.create({ data: { spaceId: space.id, objectId: deck.id, position: position++ } });
      summary.decks++;
      const base = Date.now();
      for (const [n, c] of d.cards.entries()) {
        const card = await prisma.flashcard.create({
          data: {
            userId, deckId: deck.id, noteId: d.noteKey ? keyId(d.noteKey) : null,
            front: c.front, back: c.back, easeFactor: c.easeFactor, intervalDays: c.intervalDays, repetitions: c.repetitions,
            dueAt: c.dueAt, lastReviewedAt: c.lastReviewedAt, createdAt: new Date(base + n),
          },
        });
        if (c.reviews.length > 0) {
          await prisma.flashcardReview.createMany({
            data: c.reviews.map((r) => ({ cardId: card.id, userId, grade: r.grade, intervalAfter: r.intervalAfter, easeAfter: r.easeAfter, reviewedAt: r.at })),
          });
        }
        summary.cards++;
      }
    }

    if (sp.shared) {
      const token = randomBytes(32).toString('base64url');
      await prisma.spaceShareLink.create({ data: { spaceId: space.id, tokenHash: createHash('sha256').update(token).digest('hex') } });
      summary.shareUrls.push({ space: sp.name, url: `${appUrl.replace(/\/$/, '')}/shared/${token}` });
    }
  }

  const seen = new Set<string>();
  const relations: Prisma.ObjectRelationCreateManyInput[] = [];
  for (const r of account.relations) {
    const from = keyId(r.from);
    const to = keyId(r.to);
    const pair = `${from}>${to}`;
    if (from === to || seen.has(pair)) continue;
    seen.add(pair);
    relations.push({ fromObjectId: from, toObjectId: to, label: r.label ?? null });
  }
  await prisma.objectRelation.createMany({ data: relations });

  await prisma.studySession.createMany({
    data: account.focus.map((f) => ({
      userId, spaceId: spaceIds.get(f.spaceKey) ?? null, objectId: f.objectKey ? keyId(f.objectKey) : null, minutes: f.minutes, createdAt: f.at,
    })),
  });

  await prisma.notification.createMany({
    data: account.notifications.map((n, i) => ({
      userId, objectId: n.objectKey ? keyId(n.objectKey) : null, type: n.type, title: n.title, message: n.message,
      dedupeKey: `demo:${i}`, isRead: n.read, readAt: n.read ? n.at : null, createdAt: n.at,
    })),
  });
  return summary;
}

async function readPassword(): Promise<string | null> {
  if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
  const first = await askHidden('Mật khẩu cho 3 tài khoản mẫu: ');
  const again = await askHidden('Nhập lại mật khẩu: ');
  if (first !== again) {
    console.error('Hai lần nhập không khớp.');
    return null;
  }
  return first;
}

async function main() {
  const args = parseSeedDemoArgs(process.argv.slice(2));
  if (typeof args === 'string') {
    console.error(args);
    process.exitCode = 2;
    return;
  }
  const accounts = buildDemoAccounts();
  const emails = accounts.map((a) => a.email);
  const prisma = new PrismaClient();
  try {
    const admins = await prisma.user.findMany({ where: { email: { in: emails }, role: Role.ADMIN }, select: { email: true } });
    if (admins.length > 0) {
      console.error(`Từ chối: ${admins.map((a) => a.email).join(', ')} đang là quản trị viên, không phải tài khoản mẫu.`);
      process.exitCode = 1;
      return;
    }

    if (args.remove) {
      const { count } = await prisma.user.deleteMany({ where: { email: { in: emails }, role: Role.USER } });
      console.log(`Đã xoá ${count} tài khoản mẫu @${DEMO_DOMAIN} cùng dữ liệu của chúng.`);
      return;
    }

    const password = await readPassword();
    if (password === null) {
      process.exitCode = 1;
      return;
    }
    for (const a of accounts) {
      const problem = passwordProblem(password, a.email);
      if (problem) {
        console.error(problem);
        process.exitCode = 1;
        return;
      }
    }
    const passwordHash = await hashPassword(password);
    const appUrl = process.env.APP_URL ?? 'http://localhost:3000';

    // Tài khoản mẫu cũ (nếu có) bị xoá cùng dữ liệu (cascade) rồi tạo lại: chạy lại nhiều lần không nhân đôi
    await prisma.user.deleteMany({ where: { email: { in: emails }, role: Role.USER } });
    for (const a of accounts) {
      // Để chưa xác thực email: hệ thống không gửi thư nhắc hay tổng kết tới các địa chỉ giả này
      const user = await prisma.user.create({ data: { email: a.email, fullName: a.fullName, passwordHash, role: Role.USER } });
      await prisma.notificationSettings.create({ data: { userId: user.id } });
      const s = await writeAccountData(prisma, user.id, a, appUrl);
      console.log(`✔ ${a.email} (${a.fullName}): ${s.objects} mục, ${s.decks} bộ thẻ, ${s.cards} thẻ`);
      for (const link of s.shareUrls) console.log(`   Liên kết công khai «${link.space}»: ${link.url}`);
    }
    console.log('Xong. Đăng nhập bằng email trên và mật khẩu bạn vừa nhập. Xoá hết sau buổi trình bày: seed-demo --xoa');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error('Không nạp được dữ liệu mẫu:', e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
