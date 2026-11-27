import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { MailMessage, MailService } from '../src/mail/mail.service';
import { GOOGLE_VERIFIER, GoogleIdentity, GoogleVerifier } from '../src/auth/google-verifier';

/** Bộ kiểm giả: «credential» là JSON của GoogleIdentity (thư viện thật được thay khi test, QD-95). */
const fakeGoogle: GoogleVerifier = {
  clientId: 'test-client.apps.googleusercontent.com',
  async verify(credential: string): Promise<GoogleIdentity> {
    if (!credential.startsWith('{')) throw new Error('chữ ký sai');
    return JSON.parse(credential) as GoogleIdentity;
  },
};
const cred = (id: Partial<GoogleIdentity> & { sub: string; email: string }) => JSON.stringify({ emailVerified: true, name: 'Người Google', ...id });

describe('Đăng nhập bằng Google (e2e, QD-95)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  const outbox: MailMessage[] = [];
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  const google = (credential: string) => http.post('/api/v1/auth/google').send({ credential });
  const register = async (email: string) =>
    (await http.post('/api/v1/auth/register').send({ email, password: 'Password123!', fullName: 'Người Mật Khẩu' }).expect(201)).body as {
      accessToken: string;
      user: { id: string };
    };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ isConfigured: true, send: async (m: MailMessage) => void outbox.push(m) })
      .overrideProvider(GOOGLE_VERIFIER)
      .useValue(fakeGoogle)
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

  it('E-GG-01 /auth/providers trả Client ID để giao diện hiện nút Google', async () => {
    const res = await http.get('/api/v1/auth/providers').expect(200);
    expect(res.body).toEqual({ google: { clientId: fakeGoogle.clientId } });
  });

  it('E-GG-02 email mới: tạo tài khoản không mật khẩu, email đã xác thực, có Không gian mặc định; đăng nhập lại bằng Google', async () => {
    const email = `gg2-${Date.now()}@gmail.test`;
    const first = await google(cred({ sub: 'sub-gg2', email, picture: 'javascript:alert(1)' })).expect(200);
    expect(first.body.created).toBe(true);
    expect(first.body.user).toMatchObject({ email, emailVerified: true, hasPassword: false, googleLinked: true, avatarUrl: null });
    const spaces = await http.get('/api/v1/spaces').set(auth(first.body.accessToken)).expect(200);
    expect(spaces.body.length).toBeGreaterThanOrEqual(1);

    const again = await google(cred({ sub: 'sub-gg2', email })).expect(200);
    expect(again.body.created).toBe(false);
    expect(again.body.user.id).toBe(first.body.user.id);
    await http.post('/api/v1/auth/login').send({ email, password: 'Password123!' }).expect(401); // chưa có mật khẩu
  });

  it('E-GG-03 email trùng tài khoản đã xác thực: nối Google, giữ mật khẩu và phiên cũ', async () => {
    const email = `gg3-${Date.now()}@gmail.test`;
    const reg = await register(email);
    await prisma.user.update({ where: { id: reg.user.id }, data: { emailVerifiedAt: new Date() } });
    const res = await google(cred({ sub: 'sub-gg3', email })).expect(200);
    expect(res.body.user).toMatchObject({ id: reg.user.id, hasPassword: true, googleLinked: true });
    await http.get('/api/v1/auth/me').set(auth(reg.accessToken)).expect(200);
    await http.post('/api/v1/auth/login').send({ email, password: 'Password123!' }).expect(200);
  });

  it('E-GG-04 chống chiếm trước: tài khoản chưa xác thực do người khác tạo bằng email này bị huỷ mật khẩu và đăng xuất', async () => {
    const email = `gg4-${Date.now()}@gmail.test`;
    const attacker = await register(email); // ai đó đăng ký trước bằng email của nạn nhân, không xác thực được
    const before = outbox.length;
    const res = await google(cred({ sub: 'sub-gg4', email })).expect(200);
    expect(res.body.user).toMatchObject({ id: attacker.user.id, hasPassword: false, emailVerified: true, googleLinked: true });
    await http.get('/api/v1/auth/me').set(auth(attacker.accessToken)).expect(401);
    await http.post('/api/v1/auth/login').send({ email, password: 'Password123!' }).expect(401);
    expect(outbox.slice(before).some((m) => m.to === email && m.subject.includes('nối với Google'))).toBe(true);
  });

  it('E-GG-05 từ chối: chữ ký sai, email Google chưa xác thực, email đã nối Google khác, tài khoản bị khoá', async () => {
    await google('khong-phai-token').expect(401);
    await google(cred({ sub: 'sub-gg5a', email: `gg5a-${Date.now()}@gmail.test`, emailVerified: false })).expect(401);

    const email = `gg5b-${Date.now()}@gmail.test`;
    await google(cred({ sub: 'sub-gg5b', email })).expect(200);
    await google(cred({ sub: 'sub-khac', email })).expect(409);

    const lockedEmail = `gg5c-${Date.now()}@gmail.test`;
    const u = await google(cred({ sub: 'sub-gg5c', email: lockedEmail })).expect(200);
    await prisma.user.update({ where: { id: u.body.user.id }, data: { lockedAt: new Date() } });
    await google(cred({ sub: 'sub-gg5c', email: lockedEmail })).expect(401);
  });

  it('E-GG-06 chỉ có Google: đổi mật khẩu bị từ chối; đặt mật khẩu qua «Quên mật khẩu» thì đăng nhập bằng mật khẩu được', async () => {
    const email = `gg6-${Date.now()}@gmail.test`;
    const g = await google(cred({ sub: 'sub-gg6', email })).expect(200);
    const res = await http
      .post('/api/v1/auth/change-password')
      .set(auth(g.body.accessToken))
      .send({ oldPassword: 'gi-cung-duoc', newPassword: 'MatKhauMoi456!' })
      .expect(400);
    expect(res.body.message).toContain('Quên mật khẩu');

    await http.post('/api/v1/auth/forgot-password').send({ email }).expect(200);
    const mail = [...outbox].reverse().find((m) => m.to === email && m.text.includes('/reset-password?token='))!;
    const token = /token=([0-9a-f]{64})/.exec(mail.text)![1];
    await http.post('/api/v1/auth/reset-password').send({ token, newPassword: 'MatKhauMoi456!' }).expect(200);
    const login = await http.post('/api/v1/auth/login').send({ email, password: 'MatKhauMoi456!' }).expect(200);
    expect(login.body.user).toMatchObject({ hasPassword: true, googleLinked: true });
  });

  it('E-GG-07 xoá tài khoản chỉ có Google: gõ đúng email và phải vừa đăng nhập trong 10 phút', async () => {
    const email = `gg7-${Date.now()}@gmail.test`;
    const g = await google(cred({ sub: 'sub-gg7', email })).expect(200);
    const token = g.body.accessToken as string;
    await http.delete('/api/v1/account').set(auth(token)).send({}).expect(400);
    await http.delete('/api/v1/account').set(auth(token)).send({ confirmEmail: 'sai@gmail.test' }).expect(400);

    const stale = app.get(JwtService).sign({ sub: g.body.user.id, email, tv: 0, iat: Math.floor(Date.now() / 1000) - 20 * 60 });
    await http.delete('/api/v1/account').set(auth(stale)).send({ confirmEmail: email }).expect(403);

    await http.delete('/api/v1/account').set(auth(token)).send({ confirmEmail: email.toUpperCase() }).expect(200);
    expect(await prisma.user.findUnique({ where: { id: g.body.user.id } })).toBeNull();
  });
});
