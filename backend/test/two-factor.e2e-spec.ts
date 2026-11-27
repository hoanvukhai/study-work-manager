// Nhiều lượt gọi /auth/2fa/login trong file này: nới giới hạn đăng nhập, đặt trước khi nạp AppModule
process.env.THROTTLE_AUTH_LIMIT = '40';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { MailMessage, MailService } from '../src/mail/mail.service';
import { GOOGLE_VERIFIER, GoogleIdentity, GoogleVerifier } from '../src/auth/google-verifier';
import { hotp, totpStep } from '../src/auth/totp';
import { derivedKey } from '../src/auth/secret-box';

const fakeGoogle: GoogleVerifier = {
  clientId: 'test-client.apps.googleusercontent.com',
  async verify(credential: string): Promise<GoogleIdentity> {
    return JSON.parse(credential) as GoogleIdentity;
  },
};

/** QD-97: xác thực hai lớp bằng mã TOTP. */
describe('Xác thực hai lớp (e2e, QD-97)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  const PASSWORD = 'Password123!';

  const register = async (email: string) =>
    (await http.post('/api/v1/auth/register').send({ email, password: PASSWORD, fullName: 'Người Hai Lớp' }).expect(201)).body as {
      accessToken: string;
      user: { id: string };
    };
  /** Mã của bước hiện tại + lệch (0 = bây giờ, 1 = bước kế tiếp, vẫn trong cửa sổ ±1). */
  const codeAt = (secret: string, offset = 0) => hotp(secret, totpStep() + offset);
  /** Cho phép dùng lại mã của bước hiện tại (giả như đã sang bước mới), để test không phải chờ 30 giây. */
  const forgetLastStep = (userId: string) => prisma.user.update({ where: { id: userId }, data: { totpLastStep: null } });

  const enable2fa = async (token: string) => {
    const setup = (await http.post('/api/v1/auth/2fa/setup').set(auth(token)).expect(200)).body as { secret: string; otpauthUri: string };
    const enabled = (await http.post('/api/v1/auth/2fa/enable').set(auth(token)).send({ code: codeAt(setup.secret) }).expect(200)).body as {
      recoveryCodes: string[];
    };
    return { secret: setup.secret, otpauthUri: setup.otpauthUri, recoveryCodes: enabled.recoveryCodes };
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ isConfigured: true, send: async (m: MailMessage) => void m })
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
    delete process.env.ADMIN_REQUIRE_2FA;
    await app.close();
  });

  it('E-2FA-01 cài đặt: lấy khoá và mã QR, bật bằng một mã đúng, nhận 10 mã khôi phục; CSDL không lưu khoá gốc', async () => {
    const email = `2fa1-${Date.now()}@test.local`;
    const u = await register(email);
    const setup = (await http.post('/api/v1/auth/2fa/setup').set(auth(u.accessToken)).expect(200)).body;
    expect(setup.otpauthUri).toContain('otpauth://totp/');
    expect(setup.otpauthUri).toContain(`secret=${setup.secret}`);
    const row = await prisma.user.findUnique({ where: { id: u.user.id } });
    expect(row!.totpSecretEnc).toBeTruthy();
    expect(row!.totpSecretEnc).not.toContain(setup.secret);
    expect(row!.totpEnabledAt).toBeNull();

    await http.post('/api/v1/auth/2fa/enable').set(auth(u.accessToken)).send({ code: codeAt(setup.secret, 5) }).expect(400);
    const en = await http.post('/api/v1/auth/2fa/enable').set(auth(u.accessToken)).send({ code: codeAt(setup.secret) }).expect(200);
    expect(en.body.recoveryCodes).toHaveLength(10);
    expect((await http.get('/api/v1/auth/me').set(auth(u.accessToken)).expect(200)).body.twoFactorEnabled).toBe(true);
    await http.post('/api/v1/auth/2fa/setup').set(auth(u.accessToken)).expect(400);
    const after = await prisma.user.findUnique({ where: { id: u.user.id } });
    expect(JSON.stringify(after!.totpRecoveryHashes)).not.toContain(en.body.recoveryCodes[0]);
  });

  it('E-2FA-02 đăng nhập: mật khẩu đúng chỉ nhận vé tạm; vé không dùng làm token được; mã đúng mới vào; mã và mã khôi phục không dùng lại được', async () => {
    const email = `2fa2-${Date.now()}@test.local`;
    const u = await register(email);
    const { secret, recoveryCodes } = await enable2fa(u.accessToken);

    const step1 = (await http.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200)).body;
    expect(step1.twoFactorRequired).toBe(true);
    expect(step1.accessToken).toBeUndefined();
    await http.get('/api/v1/auth/me').set(auth(step1.ticket)).expect(401);

    await http.post('/api/v1/auth/2fa/login').send({ ticket: step1.ticket, code: codeAt(secret, 5) }).expect(401);
    const code = codeAt(secret, 1);
    const ok = await http.post('/api/v1/auth/2fa/login').send({ ticket: step1.ticket, code }).expect(200);
    await http.get('/api/v1/auth/me').set(auth(ok.body.accessToken)).expect(200);
    await http.post('/api/v1/auth/2fa/login').send({ ticket: step1.ticket, code }).expect(401); // mã vừa dùng

    await http.post('/api/v1/auth/2fa/login').send({ ticket: step1.ticket, code: recoveryCodes[0].toUpperCase() }).expect(200);
    await http.post('/api/v1/auth/2fa/login').send({ ticket: step1.ticket, code: recoveryCodes[0] }).expect(401);
  });

  it('E-2FA-03 vé hết hạn, vé giả, vé cũ sau «đăng xuất mọi thiết bị» bị từ chối; sai mã 5 lần thì khoá tạm', async () => {
    const email = `2fa3-${Date.now()}@test.local`;
    const u = await register(email);
    const { secret } = await enable2fa(u.accessToken);
    const jwt = app.get(JwtService);
    const expired = jwt.sign({ sub: u.user.id, tv: 0, purpose: '2fa' }, { secret: derivedKey('2fa-ticket').toString('hex'), expiresIn: -10 });
    await http.post('/api/v1/auth/2fa/login').send({ ticket: expired, code: codeAt(secret, 1) }).expect(401);
    await http.post('/api/v1/auth/2fa/login').send({ ticket: u.accessToken, code: codeAt(secret, 1) }).expect(401); // token thường không phải vé

    const { ticket } = (await http.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200)).body;
    await http.post('/api/v1/auth/logout-all').set(auth(u.accessToken)).expect(200);
    await http.post('/api/v1/auth/2fa/login').send({ ticket, code: codeAt(secret, 1) }).expect(401);

    const fresh = (await http.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200)).body.ticket;
    for (let i = 0; i < 5; i++) await http.post('/api/v1/auth/2fa/login').send({ ticket: fresh, code: codeAt(secret, 5) }).expect(401);
    const locked = await http.post('/api/v1/auth/2fa/login').send({ ticket: fresh, code: codeAt(secret, 1) }).expect(401);
    expect(locked.body.message).toContain('tạm khoá');
  });

  it('E-2FA-04 tắt: cần mật khẩu và một mã hợp lệ; tắt xong đăng nhập không còn bước hai', async () => {
    const email = `2fa4-${Date.now()}@test.local`;
    const u = await register(email);
    const { secret } = await enable2fa(u.accessToken);
    await forgetLastStep(u.user.id);
    await http.post('/api/v1/auth/2fa/disable').set(auth(u.accessToken)).send({ code: codeAt(secret) }).expect(400);
    await http.post('/api/v1/auth/2fa/disable').set(auth(u.accessToken)).send({ code: codeAt(secret), password: 'SaiMatKhau1!' }).expect(400);
    await http.post('/api/v1/auth/2fa/disable').set(auth(u.accessToken)).send({ code: codeAt(secret, 5), password: PASSWORD }).expect(400);
    await http.post('/api/v1/auth/2fa/disable').set(auth(u.accessToken)).send({ code: codeAt(secret), password: PASSWORD }).expect(200);
    const login = await http.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
    expect(login.body.accessToken).toBeDefined();
    expect(login.body.user.twoFactorEnabled).toBe(false);
  });

  it('E-2FA-05 đăng nhập Google cũng phải nhập mã khi đã bật xác thực hai lớp', async () => {
    const email = `2fa5-${Date.now()}@gmail.test`;
    const cred = JSON.stringify({ sub: 'sub-2fa5', email, emailVerified: true, name: 'Google Hai Lớp' });
    const g = (await http.post('/api/v1/auth/google').send({ credential: cred }).expect(200)).body;
    const { secret } = await enable2fa(g.accessToken);

    const again = (await http.post('/api/v1/auth/google').send({ credential: cred }).expect(200)).body;
    expect(again.twoFactorRequired).toBe(true);
    expect(again.accessToken).toBeUndefined();
    const ok = await http.post('/api/v1/auth/2fa/login').send({ ticket: again.ticket, code: codeAt(secret, 1) }).expect(200);
    expect(ok.body.user.googleLinked).toBe(true);
  });

  it('E-2FA-06 ADMIN_REQUIRE_2FA=1: admin chưa bật xác thực hai lớp không dùng được trang Quản trị', async () => {
    const admin = await register(`2fa-admin-${Date.now()}@test.local`);
    await prisma.user.update({ where: { id: admin.user.id }, data: { role: 'ADMIN' } });
    process.env.ADMIN_REQUIRE_2FA = '1';
    try {
      const res = await http.get('/api/v1/admin/stats').set(auth(admin.accessToken)).expect(403);
      expect(res.body.message).toContain('xác thực hai lớp');
      await enable2fa(admin.accessToken);
      await http.get('/api/v1/admin/stats').set(auth(admin.accessToken)).expect(200);
    } finally {
      delete process.env.ADMIN_REQUIRE_2FA;
    }
  });
});
