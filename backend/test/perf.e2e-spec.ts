import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ObjectLifecycle, ObjectType, Priority, Prisma, RelationType, TaskStatus } from '@prisma/client';
import { randomUUID } from 'crypto';
import { performance } from 'perf_hooks';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

const run = process.env.PERF === '1' ? describe : describe.skip;

interface PerfRow {
  endpoint: string;
  medianMs: number;
  p95Ms: number;
  maxMs: number;
  items: string;
}

function percentile(sorted: number[], p: number): number {
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx] * 10) / 10;
}

run('Performance (e2e) — đo độ trễ 2.000 mục, chỉ chạy khi PERF=1 (KT-3)', () => {
  jest.setTimeout(120_000);

  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  let token: string;
  let userId: string;
  let spaceId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());

    const reg = await http
      .post('/api/v1/auth/register')
      .send({ email: 'perf@test.local', password: 'Password123!', fullName: 'Perf User' })
      .expect(201);
    token = reg.body.accessToken;
    userId = reg.body.user.id;

    const sp = await http
      .post('/api/v1/spaces')
      .set({ Authorization: `Bearer ${token}` })
      .send({
        name: 'Không gian hiệu năng',
        settings: { enableReview: true, enableFocus: true, enableMilestones: true, enableProgress: true },
      })
      .expect(201);
    spaceId = sp.body.id;

    const now = Date.now();
    const DAY = 24 * 3600 * 1000;
    const objects: Prisma.ObjectCreateManyInput[] = [];
    const spaceObjects: Prisma.SpaceObjectCreateManyInput[] = [];
    const noteIds: string[] = [];
    const otherIds: string[] = [];
    const deckIds: string[] = [];

    // 1.200 việc
    const statuses: TaskStatus[] = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.DONE];
    const priorities: Priority[] = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT];
    for (let i = 0; i < 1200; i++) {
      const id = randomUUID();
      const status = statuses[i % statuses.length];
      const dueDate = new Date(now + ((i % 61) - 30) * DAY);
      objects.push({
        id,
        userId,
        type: ObjectType.TASK,
        title: `Công việc số ${i + 1} ôn tập`,
        status,
        priority: priorities[i % priorities.length],
        lifecycle: ObjectLifecycle.ACTIVE,
        dueDate,
        completedAt: status === TaskStatus.DONE ? new Date(now - (i % 7) * DAY) : null,
      });
      spaceObjects.push({ spaceId, objectId: id, position: i });
      otherIds.push(id);
    }

    // 500 ghi chú (cho updatedAt mới hơn một chút để đồ thị 400 nút gồm đủ ghi chú và hàng trăm liên kết)
    const noteUpdatedAt = new Date(now + 60_000);
    for (let i = 0; i < 500; i++) {
      const id = randomUUID();
      objects.push({
        id,
        userId,
        type: ObjectType.NOTE,
        title: `Giáo trình bài ${i + 1}`,
        body: `Nội dung chi tiết của giáo trình số ${i + 1} kèm ghi chép ôn tập và liên kết thực hành.`,
        lifecycle: ObjectLifecycle.ACTIVE,
        updatedAt: noteUpdatedAt,
      });
      spaceObjects.push({ spaceId, objectId: id, position: 1200 + i });
      noteIds.push(id);
    }

    // 200 sự kiện (gồm 10 chuỗi lặp)
    for (let i = 0; i < 200; i++) {
      const id = randomUUID();
      const startAt = new Date(now + ((i % 28) - 10) * DAY + 9 * 3600 * 1000);
      const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
      const recurrence: Prisma.InputJsonValue | undefined =
        i < 5
          ? { freq: 'WEEKLY', interval: 1 }
          : i < 10
            ? { freq: 'DAILY', interval: 2 }
            : undefined;
      objects.push({
        id,
        userId,
        type: ObjectType.EVENT,
        title: `Sự kiện lịch ${i + 1}`,
        startAt,
        endAt,
        ...(recurrence ? { recurrence } : {}),
        lifecycle: ObjectLifecycle.ACTIVE,
      });
      spaceObjects.push({ spaceId, objectId: id, position: 1700 + i });
      otherIds.push(id);
    }

    // 100 bộ thẻ
    for (let i = 0; i < 100; i++) {
      const id = randomUUID();
      objects.push({
        id,
        userId,
        type: ObjectType.DECK,
        title: `Bộ thẻ môn ${i + 1}`,
        lifecycle: ObjectLifecycle.ACTIVE,
      });
      spaceObjects.push({ spaceId, objectId: id, position: 1900 + i });
      deckIds.push(id);
      otherIds.push(id);
    }

    await prisma.object.createMany({ data: objects });
    await prisma.spaceObject.createMany({ data: spaceObjects });

    // 100 bộ × 10 thẻ = 1.000 thẻ ôn
    const flashcards: Prisma.FlashcardCreateManyInput[] = [];
    for (let d = 0; d < deckIds.length; d++) {
      for (let c = 0; c < 10; c++) {
        flashcards.push({
          userId,
          deckId: deckIds[d],
          front: `Câu hỏi ${d + 1}-${c + 1}: định nghĩa giáo trình?`,
          back: `Đáp án chi tiết cho thẻ ${d + 1}-${c + 1} phần kiến thức nền.`,
          dueAt: new Date(now - ((c % 3) - 1) * DAY),
        });
      }
    }
    await prisma.flashcard.createMany({ data: flashcards });

    // 1.000 liên kết RELATES_TO (nửa nối ghi chú ↔ ghi chú trong tốp 400, nửa nối ghi chú ↔ mục khác)
    const relations: Prisma.ObjectRelationCreateManyInput[] = [];
    for (let i = 0; i < 1000; i++) {
      const fromObjectId = noteIds[i % noteIds.length];
      const toObjectId = i < 500 ? noteIds[(i + 1 + Math.floor(i / noteIds.length)) % noteIds.length] : otherIds[i % otherIds.length];
      relations.push({
        fromObjectId,
        toObjectId,
        relationType: RelationType.RELATES_TO,
        auto: false,
      });
    }
    await prisma.objectRelation.createMany({ data: relations, skipDuplicates: true });
  });

  afterAll(async () => {
    await app.close();
  });

  it('đo thời gian phản hồi 20 lần mỗi API với ~2.000 mục, mọi API < 2.000 ms', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const d = new Date();
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();

    const targets: { label: string; url: string; summarize: (body: unknown) => string }[] = [
      { label: 'GET /objects?spaceId', url: `/api/v1/objects?spaceId=${spaceId}`, summarize: (b) => `${(b as unknown[]).length} mục` },
      {
        label: 'GET /library?spaceId',
        url: `/api/v1/library?spaceId=${spaceId}`,
        summarize: (b) => `${(b as { items: unknown[]; total: number }).total} ghi chú`,
      },
      {
        label: 'GET /views/calendar (1 tháng, expand=1)',
        url: `/api/v1/views/calendar?from=${encodeURIComponent(monthStart)}&to=${encodeURIComponent(monthEnd)}&spaceId=${spaceId}&expand=1`,
        summarize: (b) => `${(b as unknown[]).length} mục lịch`,
      },
      {
        label: 'GET /knowledge/graph?spaceId',
        url: `/api/v1/knowledge/graph?spaceId=${spaceId}`,
        summarize: (b) => {
          const g = b as { nodes: unknown[]; edges: unknown[] };
          return `${g.nodes.length} nút, ${g.edges.length} cạnh`;
        },
      },
      {
        label: 'GET /study/due?spaceId',
        url: `/api/v1/study/due?spaceId=${spaceId}`,
        summarize: (b) => `${(b as { dueCount: number }).dueCount} đến hạn`,
      },
      {
        label: 'GET /reports/weekly',
        url: '/api/v1/reports/weekly',
        summarize: (b) => `${(b as { tasks: { completed: number } }).tasks.completed} việc xong`,
      },
      {
        label: 'GET /views/summary (Trang chủ)',
        url: '/api/v1/views/summary',
        summarize: (b) => `${(b as { recentSpaces: unknown[] }).recentSpaces.length} Không gian`,
      },
      {
        label: 'GET /planning/overview (Trang chủ)',
        url: '/api/v1/planning/overview',
        summarize: (b) => `${(b as { suggestions: unknown[] }).suggestions.length} gợi ý`,
      },
      {
        label: 'GET /study/due-by-space (Trang chủ)',
        url: '/api/v1/study/due-by-space',
        summarize: (b) => `${(b as unknown[]).length} Không gian`,
      },
      {
        label: 'GET /search?spaceId&q=giao trinh',
        url: `/api/v1/search?spaceId=${spaceId}&q=${encodeURIComponent('giao trinh')}`,
        summarize: (b) => `${(b as { groups: { total: number }[] }).groups.reduce((s, g) => s + g.total, 0)} kết quả`,
      },
    ];

    const rows: PerfRow[] = [];
    for (const t of targets) {
      // 1 lần làm nóng trước khi đo 20 lần liên tiếp
      const warm = await http.get(t.url).set(auth).expect(200);
      const times: number[] = [];
      for (let i = 0; i < 20; i++) {
        const start = performance.now();
        await http.get(t.url).set(auth).expect(200);
        const elapsed = performance.now() - start;
        times.push(elapsed);
        expect(elapsed).toBeLessThan(2000);
      }
      times.sort((a, b) => a - b);
      rows.push({
        endpoint: t.label,
        medianMs: percentile(times, 50),
        p95Ms: percentile(times, 95),
        maxMs: Math.round(times[times.length - 1] * 10) / 10,
        items: t.summarize(warm.body),
      });
    }

    console.table(rows);
    expect(rows).toHaveLength(targets.length);
  });
});
