import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';

describe('Search (e2e) — tìm toàn Không gian không dấu (DC-1, QD-91)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let tokenA: string;
  let tokenB: string;
  let spaceA: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    http = request(app.getHttpServer());

    const regA = await http.post('/api/v1/auth/register').send({ email: 'sr-a@test.local', password: 'Password123!', fullName: 'A' }).expect(201);
    tokenA = regA.body.accessToken;
    const regB = await http.post('/api/v1/auth/register').send({ email: 'sr-b@test.local', password: 'Password123!', fullName: 'B' }).expect(201);
    tokenB = regB.body.accessToken;

    spaceA = (await http.post('/api/v1/spaces').set(auth(tokenA)).send({ name: 'Không gian tìm kiếm' }).expect(201)).body.id;

    await http.post('/api/v1/objects').set(auth(tokenA)).send({
      type: 'NOTE',
      title: 'Giáo trình Giải tích 2',
      body: 'Chương tích phân bội và chuỗi số.',
      spaceId: spaceA,
    }).expect(201);

    await http.post('/api/v1/objects').set(auth(tokenA)).send({
      type: 'TASK',
      title: 'Đồ án môn học',
      spaceId: spaceA,
    }).expect(201);

    await http.post('/api/v1/objects').set(auth(tokenA)).send({
      type: 'TASK',
      status: 'DONE',
      title: 'Đồ án tốt nghiệp',
      spaceId: spaceA,
    }).expect(201);

    const trashed = (
      await http.post('/api/v1/objects').set(auth(tokenA)).send({
        type: 'NOTE',
        title: 'Giáo trình đã xoá',
        spaceId: spaceA,
      }).expect(201)
    ).body.id;
    await http.patch(`/api/v1/objects/${trashed}/lifecycle`).set(auth(tokenA)).send({ action: 'TRASH' }).expect(200);

    const deckId = (await http.post('/api/v1/objects').set(auth(tokenA)).send({
      type: 'DECK',
      title: 'Từ vựng mạng',
      spaceId: spaceA,
    }).expect(201)).body.id;
    await http.post(`/api/v1/study/decks/${deckId}/cards`).set(auth(tokenA)).send({
      cards: [{ front: 'BGP là gì?', back: 'Giao thức định tuyến liên miền tự trị' }],
    }).expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('E-SR-01 tìm không dấu: «giao trinh» ra ghi chú, «DO AN» ra các việc trong nhóm TASK kèm status', async () => {
    const res1 = (await http.get(`/api/v1/search?spaceId=${spaceA}&q=giao%20trinh`).set(auth(tokenA)).expect(200)).body;
    const noteGroup = res1.groups.find((g: { type: string }) => g.type === 'NOTE');
    expect(noteGroup).toBeDefined();
    expect(noteGroup.items.map((i: { title: string }) => i.title)).toContain('Giáo trình Giải tích 2');
    expect(noteGroup.items.map((i: { title: string }) => i.title)).not.toContain('Giáo trình đã xoá');

    const res2 = (await http.get(`/api/v1/search?spaceId=${spaceA}&q=DO%20AN`).set(auth(tokenA)).expect(200)).body;
    const taskGroup = res2.groups.find((g: { type: string }) => g.type === 'TASK');
    expect(taskGroup).toBeDefined();
    const titles = taskGroup.items.map((i: { title: string }) => i.title);
    expect(titles).toEqual(expect.arrayContaining(['Đồ án môn học', 'Đồ án tốt nghiệp']));
    const thesis = taskGroup.items.find((i: { title: string }) => i.title === 'Đồ án tốt nghiệp');
    expect(thesis.status).toBe('DONE');
    expect(thesis.kind).toBeUndefined();
  });

  it('E-SR-02 tìm thẻ theo nội dung mặt sau trả trong nhóm CARD kèm deckId', async () => {
    const res = (await http.get(`/api/v1/search?spaceId=${spaceA}&q=dinh%20tuyen`).set(auth(tokenA)).expect(200)).body;
    const cardGroup = res.groups.find((g: { type: string }) => g.type === 'CARD');
    expect(cardGroup).toBeDefined();
    expect(cardGroup.items[0].title).toBe('BGP là gì?');
    expect(cardGroup.items[0].deckId).toBeTruthy();
    expect(cardGroup.items[0].snippet).toContain('định tuyến');
  });

  it('E-SR-03 Không gian của người khác → 404; từ khoá 1 ký tự hoặc thiếu spaceId → 400', async () => {
    await http.get(`/api/v1/search?spaceId=${spaceA}&q=giao`).set(auth(tokenB)).expect(404);
    await http.get(`/api/v1/search?spaceId=${spaceA}&q=a`).set(auth(tokenA)).expect(400);
    await http.get('/api/v1/search?q=giao').set(auth(tokenA)).expect(400);
  });
});
