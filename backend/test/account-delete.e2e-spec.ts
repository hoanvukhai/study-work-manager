import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Xoá tài khoản vĩnh viễn (e2e, QD-33)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;

  const register = (email: string) =>
    http.post('/api/v1/auth/register').send({ email, password: 'Password123!', fullName: 'Người Xoá' }).expect(201);
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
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

  it('E-ACC-01: sai mật khẩu bị 400 và tài khoản vẫn còn', async () => {
    const email = `acc1-${Date.now()}@test.local`;
    const reg = await register(email);
    const token = reg.body.accessToken as string;

    await http.delete('/api/v1/account').set(auth(token)).send({ password: 'SaiMatKhau1!' }).expect(400);
    await http.get('/api/v1/auth/me').set(auth(token)).expect(200);
  });

  it('E-ACC-02: đúng mật khẩu xoá sạch tài khoản, token cũ 401, đăng nhập lại 401, Không gian mất hết', async () => {
    const email = `acc2-${Date.now()}@test.local`;
    const reg = await register(email);
    const token = reg.body.accessToken as string;
    const userId = reg.body.user.id as string;
    await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Không gian tạm' }).expect(201);

    const del = await http.delete('/api/v1/account').set(auth(token)).send({ password: 'Password123!' }).expect(200);
    expect(del.body.message).toContain('Đã xoá tài khoản');

    await http.get('/api/v1/auth/me').set(auth(token)).expect(401);
    await http.post('/api/v1/auth/login').send({ email, password: 'Password123!' }).expect(401);
    expect(await prisma.space.count({ where: { userId } })).toBe(0);
    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
  });

  it('E-ACC-03: tài khoản quản trị (ADMIN) không tự xoá được (400)', async () => {
    const email = `acc3-${Date.now()}@test.local`;
    const reg = await register(email);
    const token = reg.body.accessToken as string;
    const userId = reg.body.user.id as string;
    await prisma.user.update({ where: { id: userId }, data: { role: 'ADMIN' } });

    const res = await http.delete('/api/v1/account').set(auth(token)).send({ password: 'Password123!' }).expect(400);
    expect(res.body.message).toContain('quản trị');
    expect(await prisma.user.findUnique({ where: { id: userId } })).not.toBeNull();
  });
});
