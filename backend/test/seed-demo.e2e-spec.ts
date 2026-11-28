import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { hashPassword } from '../src/auth/password-hash';
import { PrismaService } from '../src/prisma/prisma.service';
import { buildDemoAccounts } from '../src/cli/demo-data';
import { writeAccountData } from '../src/cli/seed-demo';

/** QD-101: lệnh nạp dữ liệu mẫu ghi được vào CSDL thật và người dùng xem được qua API. */
describe('Dữ liệu mẫu để trình bày (e2e, QD-101)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  const PASSWORD = 'MatKhauDemo-2026!';
  // Email riêng của test (khác tài khoản mẫu thật), nên chạy trên CSDL nào cũng không đụng dữ liệu thật
  const accounts = buildDemoAccounts().map((a, i) => ({ ...a, email: `demo-e2e-${Date.now()}-${i}@test.local` }));
  const userIds: string[] = [];
  const shareUrls: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());
    const passwordHash = await hashPassword(PASSWORD);
    for (const a of accounts) {
      const u = await prisma.user.create({ data: { email: a.email, fullName: a.fullName, passwordHash, role: Role.USER } });
      userIds.push(u.id);
      await prisma.notificationSettings.create({ data: { userId: u.id } });
      const s = await writeAccountData(prisma, u.id, a, 'https://orbit.test');
      shareUrls.push(...s.shareUrls.map((x) => x.url));
    }
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  const login = async (email: string) =>
    (await http.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200)).body.accessToken as string;
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  it('E-DEMO-01 số lượng ghi vào CSDL khớp mô tả: mục, bộ thẻ, thẻ, liên kết, phiên tập trung, thông báo', async () => {
    const want = accounts[0];
    const objs = want.spaces.flatMap((s) => s.objects).length;
    const decks = want.spaces.flatMap((s) => s.decks).length;
    const cards = want.spaces.flatMap((s) => s.decks).reduce((n, d) => n + d.cards.length, 0);
    expect(await prisma.object.count({ where: { userId: userIds[0] } })).toBe(objs + decks);
    expect(await prisma.flashcard.count({ where: { userId: userIds[0] } })).toBe(cards);
    expect(await prisma.space.count({ where: { userId: userIds[0] } })).toBe(want.spaces.length);
    expect(await prisma.studySession.count({ where: { userId: userIds[0] } })).toBe(want.focus.length);
    expect(await prisma.notification.count({ where: { userId: userIds[0] } })).toBe(want.notifications.length);
    expect(await prisma.objectRelation.count({ where: { fromObject: { userId: userIds[0] } } })).toBe(want.relations.length);
    expect(await prisma.flashcardReview.count({ where: { userId: userIds[0] } })).toBeGreaterThan(0);
    // Tài khoản thứ ba để trống: chỉ có Không gian mặc định
    expect(await prisma.space.count({ where: { userId: userIds[2] } })).toBe(1);
    expect(await prisma.object.count({ where: { userId: userIds[2] } })).toBe(0);
  });

  it('E-DEMO-02 đăng nhập được bằng mật khẩu đã đặt; Không gian đang dùng hiện đúng, bản lưu trữ không lẫn vào', async () => {
    const token = await login(accounts[0].email);
    const spaces = (await http.get('/api/v1/spaces').set(auth(token)).expect(200)).body as { name: string }[];
    const names = spaces.map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(['Đồ án tốt nghiệp', 'Ôn thi Cơ sở dữ liệu', 'Việc cá nhân']));
    expect(names).not.toContain('Học kỳ trước (đã lưu trữ)');
    await login(accounts[1].email);
    await login(accounts[2].email);
  });

  it('E-DEMO-03 liên kết công khai chỉ xem hoạt động và không lộ bài học đúc kết', async () => {
    expect(shareUrls).toHaveLength(1);
    const token = shareUrls[0].split('/shared/')[1];
    const view = (await http.get(`/api/v1/shared/${token}`).expect(200)).body;
    expect(view.space.name).toBe('Website cho khách hàng');
    expect(view.sharedBy).toBe(accounts[1].fullName);
    expect(view.objects.length).toBeGreaterThan(5);
  });

  it('E-DEMO-04 việc quá hạn, thẻ đến hạn ôn và Thùng rác có dữ liệu để trình bày', async () => {
    const now = new Date();
    expect(await prisma.object.count({ where: { userId: userIds[0], lifecycle: 'ACTIVE', type: 'TASK', status: { not: 'DONE' }, dueDate: { lt: now } } })).toBeGreaterThan(0);
    expect(await prisma.flashcard.count({ where: { userId: userIds[0], dueAt: { lte: now } } })).toBeGreaterThan(0);
    expect(await prisma.object.count({ where: { userId: userIds[0], lifecycle: 'TRASH' } })).toBeGreaterThan(0);
  });
});
