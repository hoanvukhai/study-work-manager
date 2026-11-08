import * as bcrypt from 'bcrypt';
import {
  PrismaClient,
  Role,
  ObjectType,
  TaskStatus,
  Priority,
  ObjectLifecycle,
  RelationType,
  ReflectionKind,
  ReflectionSource,
  ObjectKind,
} from '@prisma/client';
import { buildSessions, vnDateKey } from '../src/study/timetable';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding revamped database for study-work-manager...');

  // 1. Tạo User Demo
  const demoPasswordHash = await bcrypt.hash('Password123!', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {
      passwordHash: demoPasswordHash,
      role: Role.USER,
    },
    create: {
      email: 'demo@example.com',
      fullName: 'Vũ Khải Hoàn',
      passwordHash: demoPasswordHash,
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Hoan',
      role: Role.USER,
    },
  });
  console.log(`[Seed] Demo User: ${demoUser.email} (Mật khẩu: Password123!)`);

  // 2. Tạo User Admin
  const adminPasswordHash = await bcrypt.hash('Admin12345!', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    create: {
      email: 'admin@example.com',
      fullName: 'Quản Trị Viên Hệ Thống',
      passwordHash: adminPasswordHash,
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin',
      role: Role.ADMIN,
    },
  });
  console.log(`[Seed] Admin User: ${adminUser.email} (Mật khẩu: Admin12345!)`);

  // Dọn dữ liệu mẫu cũ của Demo User để seed chạy lại nhiều lần không bị trùng
  await prisma.notification.deleteMany({ where: { userId: demoUser.id } });
  await prisma.object.deleteMany({ where: { userId: demoUser.id } });
  await prisma.space.deleteMany({ where: { userId: demoUser.id } });

  // 3. Tạo Không gian (Spaces) cho Demo User
  const thesisSpace = await prisma.space.create({
    data: {
      userId: demoUser.id,
      name: 'Đồ án tốt nghiệp',
      icon: '🎓',
      color: '#1a73e8',
      description: 'Hệ thống Quản lý Học tập và Công việc Cá nhân',
      goal: 'Bảo vệ thành công xuất sắc đồ án tốt nghiệp',
      dueDate: new Date(Date.now() + 86400000 * 60), // Hạn 60 ngày tới
      settings: {
        enableKanban: true,
        enableCalendar: true,
        enableProgress: true,
        enableReflect: true,
      },
    },
  });

  const freelanceSpace = await prisma.space.create({
    data: {
      userId: demoUser.id,
      name: 'Việc Freelance',
      icon: '💼',
      color: '#f59e0b',
      description: 'Các dự án gia công ngoài giờ',
      goal: 'Bàn giao 2 dự án đúng tiến độ trong quý 4',
      settings: {
        enableKanban: true,
        enableCalendar: false,
      },
    },
  });
  console.log(`[Seed] Đã tạo 2 Không gian: "${thesisSpace.name}", "${freelanceSpace.name}"`);

  // 4. Tạo đầy đủ 4 loại đối tượng (Task, Note, Event, Reference)
  const now = Date.now();

  // (a) NOTE
  const noteThesis = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.NOTE,
      title: 'Ghi chú góp ý của Thầy Cường',
      description: '- Tập trung vào kiến trúc Hybrid Object\n- Chú ý liên kết chéo giữa Note và Task\n- Giao diện tối giản, trực quan và responsive',
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });

  // (b) TASK
  const taskApi = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.TASK,
      title: 'Hoàn thiện bản thiết kế 22 API endpoints',
      description: 'Đặc tả chi tiết Request/Response cho module Object, Space và Relation',
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      lifecycle: ObjectLifecycle.ACTIVE,
      dueDate: new Date(now + 86400000 * 2),
    },
  });

  const taskSeed = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.TASK,
      title: 'Khởi tạo Prisma Schema và nạp dữ liệu mẫu',
      description: 'Cấu hình Docker PostgreSQL và kiểm tra kết nối với NestJS',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.URGENT,
      lifecycle: ObjectLifecycle.ACTIVE,
      dueDate: new Date(now + 86400000 * 1),
      estimatedMinutes: 180,
    },
  });

  // Demo Trụ Kế hoạch: việc phụ thuộc + việc con
  const taskModule = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.TASK,
      title: 'Viết module Space (chờ khởi tạo Prisma xong)',
      status: TaskStatus.TODO,
      priority: Priority.HIGH,
      lifecycle: ObjectLifecycle.ACTIVE,
      dueDate: new Date(now + 86400000 * 4),
      estimatedMinutes: 240,
    },
  });
  const subDocker = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.TASK,
      title: 'Chạy Docker PostgreSQL',
      status: TaskStatus.DONE,
      priority: Priority.MEDIUM,
      lifecycle: ObjectLifecycle.ACTIVE,
      estimatedMinutes: 30,
    },
  });
  const subMigrate = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.TASK,
      title: 'Chạy migration và seed',
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      lifecycle: ObjectLifecycle.ACTIVE,
      estimatedMinutes: 45,
    },
  });

  // (c) EVENT
  const meetingEvent = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.EVENT,
      title: 'Họp báo cáo tiến độ tuần với GVHD',
      description: 'Báo cáo hoàn thành Giai đoạn 0: Dọn nền CSDL và sửa lỗi bảo mật',
      priority: Priority.HIGH,
      startAt: new Date(now + 86400000 * 3), // 3 ngày nữa
      endAt: new Date(now + 86400000 * 3 + 3600000 * 2), // Họp 2 tiếng
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });

  // (d) REFERENCE
  const refNest = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.REFERENCE,
      title: 'NestJS & Prisma Documentation',
      description: 'Tài liệu hướng dẫn tích hợp NestJS với Prisma ORM',
      url: 'https://docs.nestjs.com/recipes/prisma',
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });

  // 5. Gán đối tượng vào các Không gian (SpaceObject)
  // Demo tính năng cốt lõi: 1 Object có thể thuộc NHIỀU Space
  await prisma.spaceObject.createMany({
    data: [
      { spaceId: thesisSpace.id, objectId: noteThesis.id, position: 0, isPinned: true },
      { spaceId: thesisSpace.id, objectId: taskApi.id, position: 1, isPinned: false },
      { spaceId: thesisSpace.id, objectId: taskSeed.id, position: 2, isPinned: true },
      { spaceId: thesisSpace.id, objectId: meetingEvent.id, position: 3, isPinned: false },
      { spaceId: thesisSpace.id, objectId: refNest.id, position: 4, isPinned: false },
      // Đồng thời gán task API và refNest sang cả FreelanceSpace để demo multi-space
      { spaceId: thesisSpace.id, objectId: taskModule.id, position: 5, isPinned: false },
      { spaceId: thesisSpace.id, objectId: subDocker.id, position: 6, isPinned: false },
      { spaceId: thesisSpace.id, objectId: subMigrate.id, position: 7, isPinned: false },
      { spaceId: freelanceSpace.id, objectId: taskApi.id, position: 0, isPinned: false },
      { spaceId: freelanceSpace.id, objectId: refNest.id, position: 1, isPinned: false },
    ],
  });
  console.log('[Seed] Đã gán đối tượng vào Space (bao gồm đối tượng thuộc nhiều Space)');

  // 6. Tạo Liên kết (ObjectRelation)
  await prisma.objectRelation.createMany({
    data: [
      {
        fromObjectId: taskSeed.id,
        toObjectId: noteThesis.id,
        relationType: RelationType.REFERENCES,
      },
      // Việc "viết module Space" phải chờ "khởi tạo Prisma" xong
      { fromObjectId: taskModule.id, toObjectId: taskSeed.id, relationType: RelationType.DEPENDS_ON },
      // Việc cha – việc con
      { fromObjectId: taskSeed.id, toObjectId: subDocker.id, relationType: RelationType.PARENT_OF },
      { fromObjectId: taskSeed.id, toObjectId: subMigrate.id, relationType: RelationType.PARENT_OF },
      {
        fromObjectId: taskApi.id,
        toObjectId: refNest.id,
        relationType: RelationType.REFERENCES,
      },
    ],
  });
  console.log('[Seed] Đã tạo liên kết REFERENCES, DEPENDS_ON và PARENT_OF');

  // 6b. Demo Trụ Học tập: Note có thẻ hỏi–đáp, liên kết với việc sắp đến hạn → được ưu tiên ôn
  const noteJwt = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.NOTE,
      title: 'Ghi chú JWT & bảo mật',
      description: [
        'Ôn nhanh trước khi viết module Auth (xem thêm [[NestJS & Prisma Documentation]] và [[Ghi chú góp ý của Thầy Cường]]):',
        'JWT gồm mấy phần? :: 3 phần: header, payload, signature',
        'Bcrypt dùng để làm gì? :: Băm một chiều mật khẩu trước khi lưu',
        'Vì sao đăng nhập sai chỉ báo lỗi chung? :: Tránh lộ tài khoản nào tồn tại',
      ].join('\n'),
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });
  await prisma.spaceObject.create({ data: { spaceId: thesisSpace.id, objectId: noteJwt.id, position: 8 } });
  await prisma.objectRelation.create({
    data: { fromObjectId: taskSeed.id, toObjectId: noteJwt.id, relationType: RelationType.REFERENCES },
  });
  await prisma.flashcard.createMany({
    data: [
      { front: 'JWT gồm mấy phần?', back: '3 phần: header, payload, signature' },
      { front: 'Bcrypt dùng để làm gì?', back: 'Băm một chiều mật khẩu trước khi lưu' },
      { front: 'Vì sao đăng nhập sai chỉ báo lỗi chung?', back: 'Tránh lộ tài khoản nào tồn tại' },
    ].map((c) => ({ ...c, userId: demoUser.id, objectId: noteJwt.id })),
  });
  // Liên kết tự động sinh từ [[ ]] trong nội dung (giống KnowledgeService.syncMentions)
  await prisma.objectRelation.createMany({
    data: [
      { fromObjectId: noteJwt.id, toObjectId: refNest.id, relationType: RelationType.RELATES_TO, auto: true },
      { fromObjectId: noteJwt.id, toObjectId: noteThesis.id, relationType: RelationType.RELATES_TO, auto: true },
    ],
  });
  console.log('[Seed] Đã tạo Note JWT với 3 thẻ ôn tập');

  // 6c. Demo vòng Tri–Hành (spec/02 §9): dùng giờ tương đối nên luôn có dữ liệu "tuần này"
  const DAYMS = 86400000;
  const vnMidnightToday = Math.floor((now + 7 * 3600000) / DAYMS) * DAYMS - 7 * 3600000;
  const vnDate = (ms: number) => {
    const d = new Date(ms + 7 * 3600000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  };

  const dockerSpace = await prisma.space.create({
    data: {
      userId: demoUser.id,
      name: 'Học Docker',
      icon: '🐳',
      color: '#0ea5e9',
      description: 'Học Docker bằng cách làm: ghi chú → việc → đúc kết',
      goal: 'Chạy được cả hệ thống đồ án bằng docker compose',
      settings: { enableKanban: true, enableCalendar: false, enableProgress: true, enableReflect: true },
    },
  });
  const lessonDay = now - 2 * DAYMS;
  const lessonBody =
    'Trên Windows phải bật WSL 2 trước, nếu không Docker Desktop không khởi động.\n' +
    'Docker Desktop trên Windows cần bật gì trước? :: WSL 2.';
  const noteDocker = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.NOTE,
      title: 'Docker cơ bản',
      description: [
        'Docker đóng gói ứng dụng cùng môi trường chạy để chạy giống nhau ở mọi máy.',
        '',
        '## Lộ trình',
        '- [ ] Cài Docker Desktop',
        '- [ ] Viết Dockerfile cho backend',
        '- [ ] Chạy cả hệ thống bằng docker compose',
        '',
        '## Ghi nhớ',
        'Image khác container thế nào? :: Image là khuôn chỉ đọc; container là bản đang chạy của image.',
        '',
        '## Bài học thực hành',
        '',
        `### ${vnDate(lessonDay)} · Từ việc: Cài Docker Desktop`,
        lessonBody,
      ].join('\n'),
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });
  const dockerTask = (title: string, extra: Record<string, unknown>) =>
    prisma.object.create({
      data: { userId: demoUser.id, type: ObjectType.TASK, title, priority: Priority.MEDIUM, lifecycle: ObjectLifecycle.ACTIVE, ...extra },
    });
  const tInstall = await dockerTask('Cài Docker Desktop', { status: TaskStatus.DONE, completedAt: new Date(lessonDay), estimatedMinutes: 30 });
  const tDockerfile = await dockerTask('Viết Dockerfile cho backend', {
    status: TaskStatus.DONE,
    completedAt: new Date(now - 1 * DAYMS),
    estimatedMinutes: 120,
    priority: Priority.HIGH,
  });
  const tCompose = await dockerTask('Chạy cả hệ thống bằng docker compose', {
    status: TaskStatus.TODO,
    dueDate: new Date(now + 2 * DAYMS),
    estimatedMinutes: 90,
    priority: Priority.HIGH,
  });
  await prisma.spaceObject.createMany({
    data: [noteDocker, tInstall, tDockerfile, tCompose].map((o, position) => ({ spaceId: dockerSpace.id, objectId: o.id, position })),
  });
  await prisma.objectRelation.createMany({
    data: [
      { fromObjectId: tInstall.id, toObjectId: noteDocker.id, relationType: RelationType.SPAWNED_FROM, label: '- [ ] Cài Docker Desktop' },
      { fromObjectId: tDockerfile.id, toObjectId: noteDocker.id, relationType: RelationType.SPAWNED_FROM, label: '- [ ] Viết Dockerfile cho backend' },
      { fromObjectId: tCompose.id, toObjectId: noteDocker.id, relationType: RelationType.SPAWNED_FROM, label: '- [ ] Chạy cả hệ thống bằng docker compose' },
      { fromObjectId: tCompose.id, toObjectId: tDockerfile.id, relationType: RelationType.DEPENDS_ON },
      { fromObjectId: noteDocker.id, toObjectId: tInstall.id, relationType: RelationType.LEARNED_FROM },
    ],
  });
  await prisma.reflection.create({
    data: {
      userId: demoUser.id,
      objectId: tInstall.id,
      noteId: noteDocker.id,
      kind: ReflectionKind.APPEND_SOURCE,
      source: ReflectionSource.PROMPT,
      content: lessonBody,
      createdAt: new Date(lessonDay),
    },
  });
  await prisma.flashcard.createMany({
    data: [
      { front: 'Image khác container thế nào?', back: 'Image là khuôn chỉ đọc; container là bản đang chạy của image.' },
      { front: 'Docker Desktop trên Windows cần bật gì trước?', back: 'WSL 2.' },
    ].map((c) => ({ ...c, userId: demoUser.id, objectId: noteDocker.id })),
  });

  // Họp GVHD hôm qua → bài học ghi vào ghi chú mới → sinh việc "Vẽ lại ERD"
  const meetStart = vnMidnightToday - DAYMS + 14 * 3600000;
  const eventMeet = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.EVENT,
      title: 'Họp GVHD',
      priority: Priority.HIGH,
      startAt: new Date(meetStart),
      endAt: new Date(meetStart + 3600000),
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });
  const meetLesson = 'Thầy muốn thấy số liệu thật thay vì lời hứa: nên có khảo sát người dùng.';
  const noteAdvice = await prisma.object.create({
    data: {
      userId: demoUser.id,
      type: ObjectType.NOTE,
      title: `Góp ý của thầy (${vnDate(meetStart)})`,
      description: [
        'Thầy góp ý trong buổi họp:',
        '- Vẽ lại ERD cho đúng 13 bảng',
        '- Nhấn mạnh vòng lặp Học ⇄ Làm khi bảo vệ',
        '',
        '## Bài học thực hành',
        '',
        `### ${vnDate(meetStart)} · Từ sự kiện: Họp GVHD`,
        meetLesson,
      ].join('\n'),
      lifecycle: ObjectLifecycle.ACTIVE,
    },
  });
  const tErd = await dockerTask('Vẽ lại ERD', { status: TaskStatus.TODO, dueDate: new Date(now + 5 * DAYMS), estimatedMinutes: 90 });
  await prisma.spaceObject.createMany({
    data: [eventMeet, noteAdvice, tErd].map((o, i) => ({ spaceId: thesisSpace.id, objectId: o.id, position: 20 + i })),
  });
  await prisma.objectRelation.createMany({
    data: [
      { fromObjectId: noteAdvice.id, toObjectId: eventMeet.id, relationType: RelationType.LEARNED_FROM },
      { fromObjectId: tErd.id, toObjectId: noteAdvice.id, relationType: RelationType.SPAWNED_FROM, label: '- Vẽ lại ERD cho đúng 13 bảng' },
    ],
  });
  await prisma.reflection.create({
    data: {
      userId: demoUser.id,
      objectId: eventMeet.id,
      noteId: noteAdvice.id,
      kind: ReflectionKind.NEW_NOTE,
      source: ReflectionSource.REMINDER,
      content: meetLesson,
      createdAt: new Date(meetStart + 2 * 3600000),
    },
  });
  console.log('[Seed] Đã tạo Không gian "Học Docker" và buổi "Họp GVHD" minh hoạ vòng Tri–Hành');

  // 6d. spec/10: Không gian "Đại học" có hai môn (thời khoá biểu, thi, điểm, thẻ ôn) + mốc và mục cần học ở Đồ án
  await prisma.space.update({
    where: { id: dockerSpace.id },
    data: { settings: { enableKanban: true, enableCalendar: false, enableProgress: true, enableReflect: true, enableReview: true, enableLearning: true } },
  });
  const uni = await prisma.space.create({
    data: {
      userId: demoUser.id,
      name: 'Đại học',
      icon: '🎓',
      color: '#1a73e8',
      description: 'Các môn học trong học kỳ này',
      settings: { enableCourses: true, enableTimetable: true, enableGrades: true, enableReview: true, enableLearning: true, enableKanban: false },
    },
  });
  const mkCourse = (name: string, code: string, teacher: string, targetGrade: number) =>
    prisma.course.create({ data: { spaceId: uni.id, createdById: demoUser.id, name, code, teacher, credits: 3, semester: 'HK1 2026-2027', targetGrade } });
  const csdl = await mkCourse('Cơ sở dữ liệu', 'CSDL101', 'Cô Lan', 8);
  const trr = await mkCourse('Toán rời rạc', 'TRR201', 'Thầy Minh', 7.5);
  const grade = (courseId: string, name: string, weight: number, score: number | null, position: number) =>
    prisma.gradeItem.create({ data: { courseId, name, weight, score, position } });
  await grade(csdl.id, 'Chuyên cần', 10, 9, 0);
  await grade(csdl.id, 'Giữa kỳ', 30, 7.5, 1);
  await grade(csdl.id, 'Cuối kỳ', 60, null, 2);
  await grade(trr.id, 'Giữa kỳ', 40, 7.5, 0);
  await grade(trr.id, 'Cuối kỳ', 60, 8, 1);

  const series = async (course: { id: string; name: string }, weekday: number, start: string, end: string, location: string) => {
    const seriesId = crypto.randomUUID();
    const plan = buildSessions({
      weekdays: [weekday],
      startTime: start,
      endTime: end,
      fromDate: vnDateKey(new Date(now - 14 * DAYMS)),
      toDate: vnDateKey(new Date(now + 70 * DAYMS)),
    });
    for (const s of plan) {
      const ev = await prisma.object.create({
        data: {
          userId: demoUser.id, type: ObjectType.EVENT, kind: ObjectKind.CLASS, title: course.name, priority: Priority.MEDIUM,
          startAt: s.startAt, endAt: s.endAt, courseId: course.id, seriesId, lifecycle: ObjectLifecycle.ACTIVE,
          metadata: { sessionNo: s.no, location },
        },
      });
      await prisma.spaceObject.create({ data: { spaceId: uni.id, objectId: ev.id } });
    }
  };
  await series(csdl, 1, '07:30', '09:30', 'A2-101');
  await series(trr, 3, '13:00', '15:00', 'B1-204');

  const inUni = async (data: Record<string, unknown>, courseId: string) => {
    const o = await prisma.object.create({ data: { userId: demoUser.id, lifecycle: ObjectLifecycle.ACTIVE, courseId, ...data } as never });
    await prisma.spaceObject.create({ data: { spaceId: uni.id, objectId: o.id } });
    return o;
  };
  await inUni({ type: ObjectType.EVENT, kind: ObjectKind.EXAM, title: 'Thi giữa kỳ Toán rời rạc', priority: Priority.HIGH, startAt: new Date(now + 5 * DAYMS), endAt: new Date(now + 5 * DAYMS + 2 * 3600000) }, trr.id);
  await inUni({ type: ObjectType.EVENT, kind: ObjectKind.EXAM, title: 'Thi giữa kỳ Cơ sở dữ liệu', priority: Priority.HIGH, startAt: new Date(now + 18 * DAYMS), endAt: new Date(now + 18 * DAYMS + 2 * 3600000) }, csdl.id);
  await inUni({ type: ObjectType.TASK, title: 'Bài tập chương 3', status: TaskStatus.TODO, priority: Priority.MEDIUM, dueDate: new Date(now + 3 * DAYMS), estimatedMinutes: 90 }, csdl.id);
  await inUni({ type: ObjectType.TASK, title: 'Đọc giáo trình chương 4', status: TaskStatus.TODO, priority: Priority.LOW }, csdl.id);
  await inUni({ type: ObjectType.TASK, title: 'Làm đề cương giữa kỳ', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, dueDate: new Date(now + 2 * DAYMS) }, trr.id);
  const noteNf = await inUni({ type: ObjectType.NOTE, title: 'Chuẩn hoá 3NF', description: 'Dạng chuẩn 3 loại bỏ phụ thuộc bắc cầu.\n\nDạng chuẩn 3NF yêu cầu gì? :: Mọi thuộc tính không khoá chỉ phụ thuộc trực tiếp vào khoá.\nPhụ thuộc bắc cầu là gì? :: A→B và B→C thì A→C là phụ thuộc bắc cầu.' }, csdl.id);
  await prisma.flashcard.createMany({
    data: [
      { userId: demoUser.id, objectId: noteNf.id, front: 'Dạng chuẩn 3NF yêu cầu gì?', back: 'Mọi thuộc tính không khoá chỉ phụ thuộc trực tiếp vào khoá.' },
      { userId: demoUser.id, objectId: noteNf.id, front: 'Phụ thuộc bắc cầu là gì?', back: 'A→B và B→C thì A→C là phụ thuộc bắc cầu.' },
    ],
  });

  await prisma.space.update({ where: { id: thesisSpace.id }, data: { settings: { enableMilestones: true, enableLearning: true, enableReflect: true } } });
  const milestone = await prisma.object.create({
    data: { userId: demoUser.id, type: ObjectType.TASK, kind: ObjectKind.MILESTONE, title: 'Xong backend', status: TaskStatus.TODO, priority: Priority.HIGH, dueDate: new Date(now + 20 * DAYMS), lifecycle: ObjectLifecycle.ACTIVE },
  });
  await prisma.spaceObject.create({ data: { spaceId: thesisSpace.id, objectId: milestone.id } });
  await prisma.objectRelation.create({ data: { fromObjectId: milestone.id, toObjectId: taskSeed.id, relationType: RelationType.PARENT_OF } });
  const learnPrisma = await prisma.object.create({
    data: { userId: demoUser.id, type: ObjectType.TASK, kind: ObjectKind.LEARNING, title: 'Học quan hệ trong Prisma', status: TaskStatus.TODO, priority: Priority.MEDIUM, lifecycle: ObjectLifecycle.ACTIVE },
  });
  await prisma.spaceObject.create({ data: { spaceId: thesisSpace.id, objectId: learnPrisma.id } });
  await prisma.objectRelation.create({ data: { fromObjectId: learnPrisma.id, toObjectId: taskSeed.id, relationType: RelationType.LEARN_FOR } });
  console.log('[Seed] Đã tạo Không gian "Đại học" (2 môn, thời khoá biểu, thi, điểm), mốc và mục cần học');

  // 7. Tạo Thông báo mẫu
  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      objectId: taskSeed.id,
      type: 'DEADLINE_SOON',
      title: 'Nhắc nhở hạn chót',
      message: 'Nhiệm vụ "Khởi tạo Prisma Schema và nạp dữ liệu mẫu" sắp đến hạn trong 24 giờ tới.',
      dedupeKey: `DEADLINE_SOON:${taskSeed.id}:seed`,
    },
  });
  console.log('[Seed] Đã tạo thông báo nhắc hạn chót mẫu');

  console.log('✅ Hoàn tất nạp dữ liệu mẫu thành công!');
}

main()
  .catch((e) => {
    console.error('Lỗi khi seed dữ liệu:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
