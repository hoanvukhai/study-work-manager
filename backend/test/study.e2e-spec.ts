import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Khu Học tập (e2e) — bộ thẻ, thẻ, SM-2, giới hạn thẻ mới, phiên học (QD-66)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  let token: string;
  let tokenOther: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  async function register(email: string) {
    return (
      await http
        .post('/api/v1/auth/register')
        .send({ email, password: 'Password123!', fullName: 'Người Học' })
        .expect(201)
    ).body.accessToken as string;
  }

  async function createNote(body: string, t = token, title = 'Ghi chú học') {
    return (await http.post('/api/v1/objects').set(auth(t)).send({ type: 'NOTE', title, body }).expect(201)).body;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());
    token = await register('study1@test.local');
    tokenOther = await register('study2@test.local');
  });

  afterAll(async () => {
    await app.close();
  });

  /** Bộ thẻ (QD-66) kèm thẻ; noteId: ghi chú nguồn của mọi thẻ. */
  async function deckWith(cards: [string, string][], opts: { t?: string; title?: string; spaceId?: string; noteId?: string } = {}) {
    const t = opts.t ?? token;
    const deck = (await http.post('/api/v1/objects').set(auth(t)).send({ type: 'DECK', title: opts.title ?? 'Bộ thẻ', ...(opts.spaceId && { spaceId: opts.spaceId }) }).expect(201)).body;
    if (cards.length > 0) {
      await http
        .post(`/api/v1/study/decks/${deck.id}/cards`)
        .set(auth(t))
        .send({ cards: cards.map(([front, back]) => ({ front, back, ...(opts.noteId && { noteId: opts.noteId }) })) })
        .expect(201);
    }
    return deck as { id: string; title: string };
  }
  const getDeck = async (id: string, t = token) => (await http.get(`/api/v1/study/decks/${id}`).set(auth(t)).expect(200)).body;

  it('E-ST-30 bộ thẻ: thêm một, thêm nhiều (giữ thứ tự), sửa, đảo mặt, xoá rồi khôi phục; kiểm tra hai mặt', async () => {
    const deck = await deckWith([['JWT là gì?', 'Token ký số']], { title: 'Bảo mật' });
    const add = await http
      .post(`/api/v1/study/decks/${deck.id}/cards`)
      .set(auth(token))
      .send({ cards: [{ front: '  Bcrypt để làm gì?  ', back: 'Băm mật khẩu' }, { front: 'Salt là gì?', back: 'Chuỗi ngẫu nhiên' }] })
      .expect(201);
    expect(add.body.created).toBe(2);
    let d = await getDeck(deck.id);
    expect(d.cards.map((c: { front: string }) => c.front)).toEqual(['JWT là gì?', 'Bcrypt để làm gì?', 'Salt là gì?']);
    expect(d).toMatchObject({ title: 'Bảo mật', total: 3, newCount: 3, due: 0, learned: 0 });

    const salt = d.cards[2];
    await http.patch(`/api/v1/study/cards/${salt.id}`).set(auth(token)).send({ back: 'Chuỗi ngẫu nhiên thêm vào mật khẩu' }).expect(200);
    const swapped = (await http.patch(`/api/v1/study/cards/${salt.id}`).set(auth(token)).send({ front: 'Chuỗi ngẫu nhiên thêm vào mật khẩu', back: 'Salt là gì?' }).expect(200)).body;
    expect(swapped).toMatchObject({ front: 'Chuỗi ngẫu nhiên thêm vào mật khẩu', back: 'Salt là gì?' });

    await http.delete(`/api/v1/study/cards/${salt.id}`).set(auth(token)).expect(200);
    expect((await getDeck(deck.id)).total).toBe(2);
    await http.post(`/api/v1/study/cards/${salt.id}/restore`).set(auth(token)).expect(200);
    d = await getDeck(deck.id);
    expect(d.total).toBe(3);

    // Hai mặt bắt buộc, có giới hạn độ dài; mỗi lần thêm tối đa 500 thẻ
    await http.post(`/api/v1/study/decks/${deck.id}/cards`).set(auth(token)).send({ cards: [{ front: '   ', back: 'x' }] }).expect(400);
    await http.post(`/api/v1/study/decks/${deck.id}/cards`).set(auth(token)).send({ cards: [{ front: 'a'.repeat(501), back: 'x' }] }).expect(400);
    await http.post(`/api/v1/study/decks/${deck.id}/cards`).set(auth(token)).send({ cards: [] }).expect(400);
    await http
      .post(`/api/v1/study/decks/${deck.id}/cards`)
      .set(auth(token))
      .send({ cards: Array.from({ length: 501 }, (_, i) => ({ front: `Q${i}`, back: 'A' })) })
      .expect(400);
    await http.patch(`/api/v1/study/cards/${salt.id}`).set(auth(token)).send({ front: '' }).expect(400);

    // Danh sách bộ kèm số thẻ
    const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Danh sách bộ' }).expect(201)).body.id;
    const a = await deckWith([['A1', '1'], ['A2', '2']], { title: 'Bộ A', spaceId: space });
    await deckWith([], { title: 'Bộ rỗng', spaceId: space });
    const list = (await http.get(`/api/v1/study/decks?spaceId=${space}`).set(auth(token)).expect(200)).body;
    expect(list.map((x: { title: string }) => x.title).sort()).toEqual(['Bộ A', 'Bộ rỗng']);
    expect(list.find((x: { id: string }) => x.id === a.id)).toMatchObject({ total: 2, newCount: 2, due: 0, learned: 0 });
  });

  it('E-ST-31 ghi chú nguồn: thẻ ghi ghi chú tạo ra nó; xoá hẳn ghi chú thì thẻ vẫn còn; ghi chú của người khác thì không nhận', async () => {
    const note = await createNote('Bài giảng chương 2', token, 'Chương 2');
    const deck = await deckWith([['Định nghĩa?', 'Là…']], { noteId: note.id });
    let d = await getDeck(deck.id);
    expect(d.cards[0]).toMatchObject({ noteId: note.id, noteTitle: 'Chương 2' });
    await http.patch(`/api/v1/objects/${note.id}/lifecycle`).set(auth(token)).send({ action: 'TRASH' }).expect(200);
    d = await getDeck(deck.id);
    expect(d.cards[0].noteId).toBeNull(); // ghi chú nguồn trong Thùng rác: không mở được
    await http.delete(`/api/v1/objects/${note.id}`).set(auth(token)).expect(200);
    d = await getDeck(deck.id);
    expect(d.total).toBe(1);
    expect(d.cards[0].noteId).toBeNull();

    const foreign = await createNote('của B', tokenOther, 'Ghi chú của B');
    await http.post(`/api/v1/study/decks/${deck.id}/cards`).set(auth(token)).send({ cards: [{ front: 'x', back: 'y', noteId: foreign.id }] }).expect(404);
  });

  it('ôn thẻ: chấm Nhớ thì thẻ hết hạn ôn; chấm Quên thì hiện lại sau 10 phút', async () => {
    const deck = await deckWith([['Hỏi A', 'Đáp A'], ['Hỏi B', 'Đáp B']]);
    const due = (await http.get(`/api/v1/study/due?limit=100&deckId=${deck.id}`).set(auth(token)).expect(200)).body;
    const a = due.cards.find((c: { front: string }) => c.front === 'Hỏi A');
    const b = due.cards.find((c: { front: string }) => c.front === 'Hỏi B');
    expect(a).toMatchObject({ isNew: true, deckId: deck.id, deckTitle: 'Bộ thẻ' });
    expect(a.previewMinutes.AGAIN).toBe(10);
    expect(a.previewMinutes.GOOD).toBe(24 * 60);

    const good = (await http.post(`/api/v1/study/cards/${a.id}/review`).set(auth(token)).send({ grade: 'GOOD' }).expect(200)).body;
    expect(good.intervalDays).toBe(1);
    const again = (await http.post(`/api/v1/study/cards/${b.id}/review`).set(auth(token)).send({ grade: 'AGAIN' }).expect(200)).body;
    const minutes = (new Date(again.dueAt).getTime() - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(8);
    expect(minutes).toBeLessThan(11);

    const dueAfter = (await http.get(`/api/v1/study/due?limit=100&deckId=${deck.id}`).set(auth(token)).expect(200)).body;
    expect(dueAfter.cards).toHaveLength(0);

    await http.post(`/api/v1/study/cards/${a.id}/review`).set(auth(token)).send({ grade: 'SAI' }).expect(400);
  });

  it('E-ST-32 giới hạn thẻ mới mỗi ngày: 25 thẻ mới thì hôm nay ôn 20; học 5 thẻ mới thì còn 15', async () => {
    const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Từ vựng', settings: { enableReview: true } }).expect(201)).body.id;
    await deckWith(
      Array.from({ length: 25 }, (_, i) => [`Từ ${i}`, `Nghĩa ${i}`] as [string, string]),
      { title: 'N3', spaceId: space },
    );
    const due = (await http.get(`/api/v1/study/due?limit=100&spaceId=${space}`).set(auth(token)).expect(200)).body;
    expect(due).toMatchObject({ dueCount: 20, newToday: 20, newLimit: 20, totalCards: 25 });
    expect(due.cards[0].front).toBe('Từ 0'); // thẻ mới theo thứ tự thêm
    for (const c of due.cards.slice(0, 5)) {
      await http.post(`/api/v1/study/cards/${c.id}/review`).set(auth(token)).send({ grade: 'GOOD' }).expect(200);
    }
    const after = (await http.get(`/api/v1/study/due?limit=100&spaceId=${space}`).set(auth(token)).expect(200)).body;
    expect(after.dueCount).toBe(15);
    expect((await http.get(`/api/v1/study/stats?spaceId=${space}`).set(auth(token)).expect(200)).body.dueNow).toBe(15);
    expect(((await http.get('/api/v1/study/due-by-space').set(auth(token)).expect(200)).body as { spaceId: string; dueNow: number }[]).find((x) => x.spaceId === space)?.dueNow).toBe(15);
  });

  it('ôn theo ngữ cảnh: thẻ có ghi chú nguồn (hoặc bộ nối với ghi chú) liên quan việc sắp đến hạn được xếp lên đầu', async () => {
    const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Ngữ cảnh' }).expect(201)).body.id;
    const plainNote = await createNote('Ngoài lề', token, 'Note thường');
    const jwt = await createNote('JWT', token, 'Ghi chú JWT');
    await deckWith([['Ngoài lề', 'Không liên quan']], { spaceId: space, noteId: plainNote.id, title: 'Thường' });
    const viaDeck = await deckWith([['Refresh token?', 'Token dùng để lấy token mới']], { spaceId: space, title: 'Nối bộ' });
    await deckWith([['JWT hết hạn mặc định?', '7 ngày']], { spaceId: space, noteId: jwt.id, title: 'JWT' });
    await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: viaDeck.id, toObjectId: jwt.id, relationType: 'RELATES_TO' }).expect(201);

    const dueDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const task = (await http.post('/api/v1/objects').set(auth(token)).send({ type: 'TASK', title: 'Viết module Auth', dueDate }).expect(201)).body;
    await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: task.id, toObjectId: jwt.id, relationType: 'RELATES_TO' }).expect(201);

    // Thẻ đã học (đến hạn) mới xếp theo ngữ cảnh: ôn một lần rồi đưa hạn về hiện tại
    const fresh = (await http.get(`/api/v1/study/due?limit=100&spaceId=${space}`).set(auth(token)).expect(200)).body.cards as { id: string }[];
    for (const c of fresh) await http.post(`/api/v1/study/cards/${c.id}/review`).set(auth(token)).send({ grade: 'GOOD' }).expect(200);
    await prisma.flashcard.updateMany({ where: { id: { in: fresh.map((c) => c.id) } }, data: { dueAt: new Date(Date.now() - 60000) } });

    const due = (await http.get(`/api/v1/study/due?limit=100&spaceId=${space}`).set(auth(token)).expect(200)).body;
    const idx = (front: string) => due.cards.findIndex((c: { front: string }) => c.front === front);
    expect(idx('JWT hết hạn mặc định?')).toBeLessThan(idx('Ngoài lề'));
    expect(idx('Refresh token?')).toBeLessThan(idx('Ngoài lề'));
    expect(due.cards[idx('JWT hết hạn mặc định?')].contextReason).toBe('Liên quan tới việc "Viết module Auth" sắp đến hạn');
    expect(due.cards[idx('Ngoài lề')].contextReason).toBeNull();
  });

  it('bộ thẻ trong Thùng rác: thẻ không xuất hiện khi ôn, không thêm thẻ được; sao chép bộ thì có cả thẻ (lịch ôn mới)', async () => {
    const trashed = await deckWith([['Rác', 'Bỏ']], { title: 'Bộ bỏ' });
    await http.patch(`/api/v1/objects/${trashed.id}/lifecycle`).set(auth(token)).send({ action: 'TRASH' }).expect(200);
    const td = (await http.get(`/api/v1/study/decks/${trashed.id}`).set(auth(token)).expect(200)).body;
    expect(td.lifecycle).toBe('TRASH');
    const due = (await http.get('/api/v1/study/due?limit=100').set(auth(token)).expect(200)).body;
    expect(due.cards.some((c: { front: string }) => c.front === 'Rác')).toBe(false);
    await http.post(`/api/v1/study/decks/${trashed.id}/cards`).set(auth(token)).send({ cards: [{ front: 'x', back: 'y' }] }).expect(400);

    const src = await deckWith([['Một', '1'], ['Hai', '2']], { title: 'Gốc' });
    const card = (await getDeck(src.id)).cards[0];
    await http.post(`/api/v1/study/cards/${card.id}/review`).set(auth(token)).send({ grade: 'EASY' }).expect(200);
    const copy = (await http.post(`/api/v1/objects/${src.id}/copy`).set(auth(token)).send({}).expect(201)).body;
    const c = await getDeck(copy.id);
    expect(c.cards.map((x: { front: string }) => x.front)).toEqual(['Một', 'Hai']);
    expect(c.newCount).toBe(2);
  });

  it('người khác không xem bộ, không thêm, sửa, xoá, ôn thẻ của mình (404) và không thấy thẻ trong danh sách ôn', async () => {
    const deck = await deckWith([['Bí mật', 'Đáp án bí mật']]);
    const card = (await getDeck(deck.id)).cards[0];

    await http.get(`/api/v1/study/decks/${deck.id}`).set(auth(tokenOther)).expect(404);
    await http.post(`/api/v1/study/decks/${deck.id}/cards`).set(auth(tokenOther)).send({ cards: [{ front: 'x', back: 'y' }] }).expect(404);
    await http.patch(`/api/v1/study/cards/${card.id}`).set(auth(tokenOther)).send({ front: 'x' }).expect(404);
    await http.delete(`/api/v1/study/cards/${card.id}`).set(auth(tokenOther)).expect(404);
    await http.post(`/api/v1/study/cards/${card.id}/review`).set(auth(tokenOther)).send({ grade: 'GOOD' }).expect(404);
    const due = (await http.get('/api/v1/study/due').set(auth(tokenOther)).expect(200)).body;
    expect(due.cards).toEqual([]);
    expect(due.totalCards).toBe(0);
    await http.get('/api/v1/study/due').expect(401);
  });

  it('phiên học tập trung: ghi số phút, kiểm tra giới hạn, không gắn vào mục của người khác', async () => {
    const note = await createNote('x');
    await http.post('/api/v1/study/sessions').set(auth(token)).send({ minutes: 25, objectId: note.id }).expect(201);
    await http.post('/api/v1/study/sessions').set(auth(token)).send({ minutes: 0 }).expect(400);
    await http.post('/api/v1/study/sessions').set(auth(token)).send({ minutes: 999 }).expect(400);
    await http.post('/api/v1/study/sessions').set(auth(tokenOther)).send({ minutes: 25, objectId: note.id }).expect(404);
  });

  it('thống kê: số lượt ôn hôm nay, phút học, chuỗi ngày và 7 ngày gần nhất', async () => {
    const stats = (await http.get('/api/v1/study/stats').set(auth(token)).expect(200)).body;
    expect(stats.reviewedToday).toBeGreaterThanOrEqual(3);
    expect(stats.minutesToday).toBe(25);
    expect(stats.minutesWeek).toBe(25);
    expect(stats.streakDays).toBe(1);
    expect(stats.last7Days).toHaveLength(7);
    expect(stats.last7Days[6].minutes).toBe(25);

    const other = (await http.get('/api/v1/study/stats').set(auth(tokenOther)).expect(200)).body;
    expect(other).toMatchObject({ reviewedToday: 0, minutesToday: 0, streakDays: 0, totalCards: 0 });
  });

  it('CSDL chặn phiên học sai dù đi đường tắt (CHECK constraint)', async () => {
    const user = await prisma.user.findFirst({ where: { email: 'study1@test.local' } });
    await expect(
      prisma.$executeRawUnsafe(
        `INSERT INTO study_sessions (id, user_id, minutes) VALUES (gen_random_uuid(), '${user!.id}', 9999)`,
      ),
    ).rejects.toThrow();
  });

  it('E-FS-01..03 (TG-4): phiên tập trung ghi Không gian, chặn spaceId người khác, GET /study/sessions theo ngày và Không gian', async () => {
    const tA = await register('study-fs1@test.local');
    const tB = await register('study-fs2@test.local');
    const s1 = (await http.post('/api/v1/spaces').set(auth(tA)).send({ name: 'KG 1' }).expect(201)).body;
    const s2 = (await http.post('/api/v1/spaces').set(auth(tA)).send({ name: 'KG 2' }).expect(201)).body;
    const sB = (await http.post('/api/v1/spaces').set(auth(tB)).send({ name: 'KG B' }).expect(201)).body;
    const task = (await http.post('/api/v1/objects').set(auth(tA)).send({ type: 'TASK', title: 'Đọc tài liệu', spaceId: s1.id }).expect(201)).body;

    // E-FS-01: phiên không gắn mục nhưng có spaceId vẫn được tính vào stats của s1, không vào s2
    await http.post('/api/v1/study/sessions').set(auth(tA)).send({ minutes: 25, spaceId: s1.id }).expect(201);
    const stats1 = (await http.get(`/api/v1/study/stats?spaceId=${s1.id}`).set(auth(tA)).expect(200)).body;
    const stats2 = (await http.get(`/api/v1/study/stats?spaceId=${s2.id}`).set(auth(tA)).expect(200)).body;
    expect(stats1.minutesToday).toBe(25);
    expect(stats1.minutesWeek).toBe(25);
    expect(stats2.minutesToday).toBe(0);

    // E-FS-02: spaceId của người khác → 404
    await http.post('/api/v1/study/sessions').set(auth(tA)).send({ minutes: 20, spaceId: sB.id }).expect(404);

    // E-FS-03: GET /study/sessions chỉ trả phiên hôm nay của mình, đúng Không gian
    await http.post('/api/v1/study/sessions').set(auth(tA)).send({ minutes: 15, objectId: task.id, spaceId: s1.id }).expect(201);
    await http.post('/api/v1/study/sessions').set(auth(tA)).send({ minutes: 10, spaceId: s2.id }).expect(201);
    await http.post('/api/v1/study/sessions').set(auth(tB)).send({ minutes: 30, spaceId: sB.id }).expect(201);

    // Chèn một phiên hôm qua cho s1 để chắc lọc mặc định theo hôm nay
    const userA = await prisma.user.findFirst({ where: { email: 'study-fs1@test.local' } });
    await prisma.studySession.create({
      data: { userId: userA!.id, spaceId: s1.id, minutes: 40, createdAt: new Date(Date.now() - 25 * 3600 * 1000) },
    });

    const list1 = (await http.get(`/api/v1/study/sessions?spaceId=${s1.id}`).set(auth(tA)).expect(200)).body;
    expect(list1).toHaveLength(2);
    expect(list1.map((x: { minutes: number }) => x.minutes)).toEqual([15, 25]);
    expect(list1[0].object).toEqual({ id: task.id, type: 'TASK', title: 'Đọc tài liệu' });
    expect(list1[1].object).toBeNull();

    const listAllA = (await http.get('/api/v1/study/sessions').set(auth(tA)).expect(200)).body;
    expect(listAllA).toHaveLength(3);
  });

  it('HC-3: chuyển bộ thẻ sang Không gian khác thì thẻ đi theo; sao sang Không gian khác giữ đủ thẻ', async () => {
    const t = await register('study-hc3@test.local');
    const sA = (await http.post('/api/v1/spaces').set(auth(t)).send({ name: 'KG A' }).expect(201)).body;
    const sB = (await http.post('/api/v1/spaces').set(auth(t)).send({ name: 'KG B' }).expect(201)).body;
    const deck = await deckWith(
      [
        ['Câu 1', 'Đáp 1'],
        ['Câu 2', 'Đáp 2'],
      ],
      { t, title: 'Bộ cần chuyển', spaceId: sA.id },
    );

    await http.post(`/api/v1/objects/${deck.id}/spaces/${sB.id}`).set(auth(t)).expect(201);
    const inA = (await http.get(`/api/v1/study/decks?spaceId=${sA.id}`).set(auth(t)).expect(200)).body;
    const inB = (await http.get(`/api/v1/study/decks?spaceId=${sB.id}`).set(auth(t)).expect(200)).body;
    expect(inA.some((d: { id: string }) => d.id === deck.id)).toBe(false);
    expect(inB.find((d: { id: string }) => d.id === deck.id)?.total).toBe(2);

    const copied = (await http.post(`/api/v1/objects/${deck.id}/copy`).set(auth(t)).send({ spaceId: sA.id }).expect(201)).body;
    const copiedDetail = (await http.get(`/api/v1/study/decks/${copied.id}`).set(auth(t)).expect(200)).body;
    expect(copiedDetail.spaceId).toBe(sA.id);
    expect(copiedDetail.total).toBe(2);
    expect(copiedDetail.newCount).toBe(2);
  });
});
