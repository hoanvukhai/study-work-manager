import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { MailMessage, MailService } from '../src/mail/mail.service';

/** QD-94: xác thực email «mềm» (QD-31). */
describe('Xác thực email (e2e, QD-94)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  const outbox: MailMessage[] = [];
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  const register = async (email: string) =>
    (await http.post('/api/v1/auth/register').send({ email, password: 'Password123!', fullName: 'Người Mới' }).expect(201)).body as {
      accessToken: string;
      user: { id: string; emailVerified: boolean };
    };
  const verifyMails = (email: string) => outbox.filter((m) => m.to === email && m.text.includes('/verify-email?token='));
  const tokenOf = (m: MailMessage) => /verify-email\?token=([0-9a-f]{64})/.exec(m.text)![1];
  const lastVerifyToken = (email: string) => tokenOf(verifyMails(email).slice(-1)[0]);
  const me = async (t: string) => (await http.get('/api/v1/auth/me').set(auth(t)).expect(200)).body;
  const ageVerifications = async (userId: string, ms: number) =>
    prisma.emailVerification.updateMany({ where: { userId }, data: { createdAt: new Date(Date.now() - ms) } });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ isConfigured: true, send: async (m: MailMessage) => void outbox.push(m) })
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  it('E-EV-01 đăng ký: dùng app ngay, chưa xác thực, nhận thư có liên kết; mở liên kết thì đã xác thực', async () => {
    const email = `ev1-${Date.now()}@test.local`;
    const reg = await register(email);
    expect(reg.user.emailVerified).toBe(false);
    expect((await me(reg.accessToken)).emailVerified).toBe(false);
    await http.get('/api/v1/objects').set(auth(reg.accessToken)).expect(200); // «mềm»: vẫn dùng được app
    expect(verifyMails(email)).toHaveLength(1);

    const res = await http.post('/api/v1/auth/verify-email').send({ token: lastVerifyToken(email) }).expect(200);
    expect(res.body.email).toBe(email);
    expect((await me(reg.accessToken)).emailVerified).toBe(true);
    const login = await http.post('/api/v1/auth/login').send({ email, password: 'Password123!' }).expect(200);
    expect(login.body.user.emailVerified).toBe(true);
  });

  it('E-EV-02 liên kết dùng một lần, hết hạn hoặc sai định dạng bị từ chối; CSDL chỉ lưu băm', async () => {
    const email = `ev2-${Date.now()}@test.local`;
    const reg = await register(email);
    const token = lastVerifyToken(email);
    const rows = await prisma.emailVerification.findMany({ where: { userId: reg.user.id } });
    expect(JSON.stringify(rows)).not.toContain(token);

    await prisma.emailVerification.updateMany({ where: { userId: reg.user.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await http.post('/api/v1/auth/verify-email').send({ token }).expect(400);
    expect((await me(reg.accessToken)).emailVerified).toBe(false);

    await http.post('/api/v1/auth/verify-email').send({ token: 'abc' }).expect(400);
    await http.post('/api/v1/auth/verify-email').send({ token: '0'.repeat(64) }).expect(400);
  });

  it('E-EV-03 gửi lại: cần đăng nhập, cách nhau 60 giây, liên kết mới thay liên kết cũ, đã xác thực thì không gửi', async () => {
    const email = `ev3-${Date.now()}@test.local`;
    const reg = await register(email);
    const first = lastVerifyToken(email);
    await http.post('/api/v1/auth/resend-verification').expect(401);
    await http.post('/api/v1/auth/resend-verification').set(auth(reg.accessToken)).expect(429); // vừa gửi lúc đăng ký

    await ageVerifications(reg.user.id, 2 * 60 * 1000);
    const again = await http.post('/api/v1/auth/resend-verification').set(auth(reg.accessToken)).expect(200);
    expect(again.body.alreadyVerified).toBe(false);
    expect(verifyMails(email)).toHaveLength(2);
    const second = lastVerifyToken(email);
    expect(second).not.toBe(first);
    await http.post('/api/v1/auth/verify-email').send({ token: first }).expect(400); // liên kết cũ đã bị thay
    await http.post('/api/v1/auth/verify-email').send({ token: second }).expect(200);

    const done = await http.post('/api/v1/auth/resend-verification').set(auth(reg.accessToken)).expect(200);
    expect(done.body.alreadyVerified).toBe(true);
    expect(verifyMails(email)).toHaveLength(2);
  });

  it('E-EV-04 đặt lại mật khẩu thành công thì coi như đã xác thực (QD-31)', async () => {
    const email = `ev4-${Date.now()}@test.local`;
    const reg = await register(email);
    await http.post('/api/v1/auth/forgot-password').send({ email }).expect(200);
    const resetMail = [...outbox].reverse().find((m) => m.to === email && m.text.includes('/reset-password?token='))!;
    const resetToken = /token=([0-9a-f]{64})/.exec(resetMail.text)![1];
    await http.post('/api/v1/auth/reset-password').send({ token: resetToken, newPassword: 'MatKhauMoi456!' }).expect(200);

    const login = await http.post('/api/v1/auth/login').send({ email, password: 'MatKhauMoi456!' }).expect(200);
    expect(login.body.user.emailVerified).toBe(true);
    expect((await prisma.user.findUnique({ where: { id: reg.user.id } }))!.emailVerifiedAt).not.toBeNull();
  });
});
