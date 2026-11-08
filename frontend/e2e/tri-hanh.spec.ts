import { test, expect } from '@playwright/test';
import { client, newUser, signIn } from './helpers';

test('P1 đăng ký bằng giao diện rồi vào Tổng quan', async ({ page }) => {
  const email = `pw-reg-${Date.now()}@test.local`;
  await page.goto('/register');
  await page.getByPlaceholder('ví dụ: Nguyễn Văn An').fill('Người Đăng Ký');
  await page.getByPlaceholder('ví dụ: user@example.com').fill(email);
  await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill('Password123!');
  await page.getByPlaceholder('Nhập lại mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/register/);
  await expect(page.getByText('Tri Hành').first()).toBeVisible();
});

test('P2 hàng chờ → Đúc kết nhanh → bài học nằm trong ghi chú mới', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Cấu hình Docker', status: 'DONE', reflectPref: 'ALWAYS' });
  await signIn(page, u);
  await page.goto('/');
  const card = page.getByRole('region', { name: 'Chờ đúc kết' });
  await expect(card).toContainText('Cấu hình Docker');
  await card.getByRole('button', { name: 'Đúc kết' }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Đúc kết nhanh');
  await dialog.locator('textarea').first().fill('Nhớ đặt volume cho dữ liệu Postgres');
  await dialog.getByRole('button', { name: /Lưu bài học/ }).click();
  await expect(dialog).toBeHidden();

  const notes = await api.get('/objects?type=NOTE&limit=20');
  const list = Array.isArray(notes) ? notes : (notes.items ?? notes.data);
  const withLesson = list.find((o: { description?: string }) => o.description?.includes('## Bài học thực hành'));
  expect(withLesson?.description).toContain('Nhớ đặt volume cho dữ liệu Postgres');
});

test('P3 ghi chú đã sinh việc hiện khối Áp dụng 0/1', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', description: 'Image là khuôn.\nContainer là bản chạy.' });
  await api.post('/loop/spawn', { sourceId: note.id, excerpt: 'Container là bản chạy.', type: 'TASK', title: 'Chạy thử container' });
  await signIn(page, u);
  await page.goto(`/?open=${note.id}`);
  await expect(page.getByText('Chạy thử container').first()).toBeVisible();
  await expect(page.getByText(/0\s*\/\s*1/).first()).toBeVisible();
});

test('P4 Tổng quan Không gian; Việc và Ghi chú theo phạm vi ?space=', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const space = await api.post('/spaces', { name: 'Học Docker' });
  await api.post('/objects', { type: 'TASK', title: 'Việc cần làm', spaceId: space.id });
  await api.post('/objects', { type: 'NOTE', title: 'Ghi chú cần học', spaceId: space.id });
  await signIn(page, u);
  await page.goto(`/?space=${space.id}`);
  await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toContainText('Học Docker');
  await expect(page.getByRole('region', { name: 'Việc tiếp theo' })).toContainText('Việc cần làm');
  await expect(page.getByRole('region', { name: 'Ghi chú chính' })).toContainText('Ghi chú cần học');
  await page.goto(`/tasks?space=${space.id}`);
  await expect(page.getByText('Việc cần làm').first()).toBeVisible();
  await expect(page.getByText('Ghi chú cần học')).toHaveCount(0);
  await page.goto(`/notes?space=${space.id}`);
  await expect(page.getByText('Ghi chú cần học').first()).toBeVisible();
  // liên kết cũ /spaces/<id> chuyển sang bố cục mới
  await page.goto(`/spaces/${space.id}`);
  await expect(page).toHaveURL(new RegExp(`space=${space.id}`));
});

test('P5 bản đồ tri thức có nút lọc vòng Tri–Hành', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Gốc kiến thức', description: 'Một đoạn để sinh việc.' });
  await api.post('/loop/spawn', { sourceId: note.id, excerpt: 'Một đoạn để sinh việc.', type: 'TASK', title: 'Việc áp dụng' });
  await signIn(page, u);
  await page.goto('/graph');
  await expect(page.getByText(/Chỉ vòng Tri–Hành/)).toBeVisible();
  await page.getByText(/Chỉ vòng Tri–Hành/).click();
  // đủ 2 nút (ghi chú gốc + việc áp dụng) vẫn còn sau khi lọc
  await expect.poll(() => page.locator('svg circle').count()).toBeGreaterThanOrEqual(2);
});

test('P6 Báo cáo tuần có thẻ Vòng Tri–Hành', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Việc xong', status: 'DONE', reflectPref: 'ALWAYS' });
  await signIn(page, u);
  await page.goto('/reports');
  await expect(page.getByRole('region', { name: 'Vòng Tri–Hành tuần này' })).toBeVisible();
});

test('P7 lời mời hiện ở Tổng quan → chấp nhận → vào Không gian chung, thấy mục của chủ', async ({ page, request }) => {
  const owner = await newUser(request);
  const guest = await newUser(request);
  const a = client(request, owner);
  const space = await a.post('/spaces', { name: 'Đồ án nhóm' });
  await a.post('/objects', { type: 'TASK', title: 'Viết chương 3', spaceId: space.id });
  await a.post(`/spaces/${space.id}/invites`, { email: guest.email, role: 'EDITOR' });

  await signIn(page, guest);
  await page.goto('/');
  const card = page.getByRole('region', { name: 'Lời mời tham gia' });
  await expect(card).toContainText('Đồ án nhóm');
  await card.getByRole('button', { name: 'Chấp nhận' }).click();
  await expect(page).toHaveURL(new RegExp(`space=${space.id}`));
  await expect(page.getByText('Viết chương 3').first()).toBeVisible();
  await expect(page.getByText(/^Chung/)).toBeVisible();
});

test('P8 bình luận trong mục của Không gian chung; chủ thấy bình luận', async ({ page, request }) => {
  const owner = await newUser(request);
  const guest = await newUser(request);
  const a = client(request, owner);
  const space = await a.post('/spaces', { name: 'Nhóm' });
  const task = await a.post('/objects', { type: 'TASK', title: 'Làm slide', spaceId: space.id });
  const inv = await a.post(`/spaces/${space.id}/invites`, { email: guest.email, role: 'EDITOR' });
  const g = client(request, guest);
  await g.post('/invites/accept', { token: inv.url.split('/invites/')[1] });

  await signIn(page, guest);
  await page.goto(`/?open=${task.id}`);
  const box = page.getByRole('region', { name: 'Bình luận' });
  await box.getByLabel('Viết bình luận').fill('Mình lo phần mở đầu');
  await box.getByRole('button', { name: 'Gửi' }).click();
  await expect(box).toContainText('Mình lo phần mở đầu');

  const comments = await a.get(`/objects/${task.id}/comments`);
  expect(comments).toHaveLength(1);
});

test('P9 người chỉ xem: không có nút Thêm mục, có biểu ngữ chỉ xem ở khung chi tiết', async ({ page, request }) => {
  const owner = await newUser(request);
  const viewer = await newUser(request);
  const a = client(request, owner);
  const space = await a.post('/spaces', { name: 'Chỉ xem' });
  const task = await a.post('/objects', { type: 'TASK', title: 'Việc của chủ', spaceId: space.id });
  const inv = await a.post(`/spaces/${space.id}/invites`, { email: viewer.email, role: 'VIEWER' });
  await client(request, viewer).post('/invites/accept', { token: inv.url.split('/invites/')[1] });

  await signIn(page, viewer);
  await page.goto(`/spaces/${space.id}`);
  await expect(page.getByText('Việc của chủ').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Thêm mục mới/ })).toHaveCount(0);
  await page.goto(`/?open=${task.id}`);
  await expect(page.getByText(/Bạn chỉ có quyền xem mục này/)).toBeVisible();
});

test('P10 thanh bên: ô chọn Không gian, mục chung; người chưa dùng học tập không thấy nhóm Học tập', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/');
  const nav = page.locator('aside');
  await expect(nav.getByRole('button', { name: 'Chọn Không gian' })).toBeVisible();
  for (const name of ['Hôm nay', 'Không gian', 'Việc', 'Lịch', 'Ghi chú', 'Đúc kết', 'Cài đặt']) {
    await expect(nav.getByRole('link', { name })).toBeVisible();
  }
  await expect(nav.getByRole('link', { name: 'Học hôm nay' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Thời khoá biểu' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Bảng Kanban' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Hộp nhận' })).toHaveCount(0);
});

test('P11 ＋ Thêm: gõ câu thường → tự điền hạn, ưu tiên → việc hiện trong trang Việc', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/tasks');
  await page.getByRole('button', { name: '＋ Thêm việc' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Nội dung cần thêm').fill('Nộp chương 2 thứ 6 17h !cao ~90p');
  await expect(dlg.getByText(/Tiêu đề sẽ là/)).toBeVisible();
  await expect(dlg.getByLabel('Hạn')).toHaveValue(/^\d{2}\/\d{2}\/\d{4} 17:00$/);
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByText('Nộp chương 2').first()).toBeVisible();
});

test('P12 phím C mở hộp Thêm; tạo Ghi chú thì chuyển sang trang ghi chú riêng', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/notes', { waitUntil: 'networkidle' });
  await page.keyboard.press('c');
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: /Ghi chú/ }).click();
  await dlg.getByLabel('Nội dung cần thêm').fill('Ghi chú thử');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Ghi chú thử');
});

test('P13 trang ghi chú: tự lưu nội dung; cột Vòng Tri–Hành hiện việc đã sinh', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', description: '' });
  await api.post('/loop/spawn', { sourceId: note.id, excerpt: 'Chạy container', type: 'TASK', title: 'Chạy thử container' });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  await page.getByRole('tab', { name: 'Soạn' }).click();
  await page.locator('textarea').first().fill('Image là khuôn.\n\n## Ghi nhớ\nImage là gì? :: Khuôn chỉ đọc');
  await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  const saved = await api.get(`/objects/${note.id}`);
  expect(saved.description).toContain('Image là khuôn');
  await expect(page.getByText('Chạy thử container').first()).toBeVisible();
});

test('P14 trang Việc đổi cách xem bằng tab: Danh sách / Bảng / Từ việc học; Lịch là trang riêng; Ghi chú: Thẻ / Bản đồ; Đúc kết: Tuần này / Nhật ký', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Việc A', dueDate: new Date(Date.now() + 86400000).toISOString() });
  await signIn(page, u);
  await page.goto('/tasks');
  await expect(page.getByText('Việc A').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Bảng' }).click();
  await expect(page).toHaveURL(/view=board/);
  await expect(page.getByText('Cần làm').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Từ việc học' }).click();
  await expect(page).toHaveURL(/view=spawned/);
  await page.goto('/calendar');
  await expect(page.getByRole('heading', { name: 'Lịch' }).first()).toBeVisible();
  await page.goto('/notes?view=map');
  await expect(page.getByText(/Chỉ vòng Tri–Hành/)).toBeVisible();
  await page.goto('/reflect');
  await expect(page.getByRole('region', { name: 'Vòng Tri–Hành tuần này' })).toBeVisible();
  await page.getByRole('tab', { name: 'Nhật ký bài học' }).click();
  await expect(page).toHaveURL(/view=journal/);
});

test('P15 khung chi tiết tự lưu (không còn nút Lưu thay đổi); ô ngày giờ gõ kiểu dd/mm/yyyy', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const task = await api.post('/objects', { type: 'TASK', title: 'Việc tự lưu' });
  await signIn(page, u);
  await page.goto(`/?open=${task.id}`);
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(0);
  const due = page.getByRole('textbox', { name: /dd\/mm|Hạn/ }).first();
  await due.fill('06/11/2026 17:30');
  await due.blur();
  await expect(page.getByText('● Đã lưu').first()).toBeVisible({ timeout: 8000 });
  const saved = await api.get(`/objects/${task.id}`);
  expect(new Date(saved.dueDate).toISOString()).toBe(new Date(2026, 10, 6, 17, 30).toISOString());
});

test('P16 khung bên phải: Thông báo và Tập trung mở ở thanh phải; chi tiết việc không làm tối trang', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const task = await api.post('/objects', { type: 'TASK', title: 'Việc mở khung' });
  await api.post('/objects', { type: 'TASK', title: 'Việc thứ hai' });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Thông báo/ }).click();
  await expect(page.getByRole('complementary', { name: 'Thông báo' })).toBeVisible();
  await page.getByRole('button', { name: 'Tập trung' }).click();
  await expect(page.getByRole('complementary', { name: 'Tập trung' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Thông báo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Tập trung' }).click();
  // chi tiết việc: không có lớp phủ, vẫn bấm được việc khác
  await page.getByText('Việc mở khung').first().click();
  await expect(page.locator('body.dock-open')).toHaveCount(1);
  await page.getByText('Việc thứ hai').first().click();
  await expect(page.getByRole('textbox', { name: 'Tiêu đề' }).or(page.locator('input[value="Việc thứ hai"]')).first()).toBeVisible();
  void task;
});

test('P17 trang Việc có khung lọc: tìm, theo Không gian, chưa xếp', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'TASK', title: 'Việc trong đồ án', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc lẻ chưa xếp' });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc lẻ chưa xếp').first()).toBeVisible();
  await page.getByLabel('Phạm vi').selectOption('unassigned');
  await expect(page.getByText('Việc lẻ chưa xếp').first()).toBeVisible();
  await expect(page.getByText('Việc trong đồ án')).toHaveCount(0);
  await page.getByLabel('Phạm vi').selectOption('all');
  await page.getByLabel('Tìm việc').fill('đồ án');
  await expect(page.getByText('Việc trong đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc lẻ chưa xếp')).toHaveCount(0);
});

test('P18 ô chọn Không gian: ở nguyên trang, danh sách đổi theo, bỏ chọn thì về Tất cả; tải lại vẫn giữ', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const a = await api.post('/spaces', { name: 'Đồ án' });
  const b = await api.post('/spaces', { name: 'Freelance' });
  await api.post('/objects', { type: 'TASK', title: 'Việc của đồ án', spaceId: a.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc của freelance', spaceId: b.id });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc của đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc của freelance').first()).toBeVisible();

  await page.getByRole('button', { name: 'Chọn Không gian' }).click();
  await page.getByRole('option', { name: /Đồ án/ }).click();
  await expect(page).toHaveURL(/\/tasks\?.*space=/);
  await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toContainText('Đồ án');
  await expect(page.getByText('Việc của đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc của freelance')).toHaveCount(0);

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toBeVisible();
  await expect(page.getByText('Việc của freelance')).toHaveCount(0);

  await page.getByRole('button', { name: 'Bỏ chọn, xem Tất cả' }).click();
  await expect(page.getByText('Việc của freelance').first()).toBeVisible();
  await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toHaveCount(0);
});

test('P19 bật tắt chức năng: menu đổi ngay; tắt rồi bật lại dữ liệu còn nguyên', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Dự án X' });
  await api.post('/objects', { type: 'TASK', title: 'Mốc đầu', kind: 'MILESTONE', spaceId: s.id });
  await signIn(page, u);
  await page.goto(`/tools?space=${s.id}`, { waitUntil: 'networkidle' });
  const nav = page.locator('aside');
  await expect(nav.getByRole('link', { name: 'Mốc' })).toHaveCount(0);
  await page.getByRole('switch', { name: 'Mốc' }).click();
  await expect(page.getByRole('switch', { name: 'Mốc' })).toBeChecked();
  await expect(nav.getByRole('link', { name: 'Mốc' })).toBeVisible();
  await nav.getByRole('link', { name: 'Mốc' }).click();
  await expect(page.getByText('Mốc đầu').first()).toBeVisible();
  await page.goto(`/tools?space=${s.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Mốc' }).click();
  await expect(page.getByRole('switch', { name: 'Mốc' })).not.toBeChecked();
  await expect(nav.getByRole('link', { name: 'Mốc' })).toHaveCount(0);
  await page.getByRole('switch', { name: 'Mốc' }).click();
  await expect(page.getByRole('switch', { name: 'Mốc' })).toBeChecked();
  await nav.getByRole('link', { name: 'Mốc' }).click();
  await expect(page.getByText('Mốc đầu').first()).toBeVisible();
});

test('P20 mẫu Học tập tạo sẵn một môn; chọn môn thì Việc theo môn đó', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces/from-template', { templateId: 'course', name: 'Giải tích 1' });
  const other = await api.post('/courses', { spaceId: s.id, name: 'Đại số' });
  await api.post('/objects', { type: 'TASK', title: 'Bài của đại số', courseId: other.id });
  await signIn(page, u);
  await page.goto(`/?space=${s.id}`, { waitUntil: 'networkidle' });
  const nav = page.locator('aside');
  for (const name of ['Môn học', 'Thời khoá biểu', 'Điểm', 'Ôn tập']) await expect(nav.getByRole('link', { name })).toBeVisible();
  await page.locator('select[aria-label="Môn học"]').selectOption({ label: 'Đại số' });
  await expect(page).toHaveURL(/course=/);
  await expect(page.getByRole('heading', { name: 'Đại số' })).toBeVisible();
  await page.goto(page.url().replace(/\/\?/, '/tasks?'), { waitUntil: 'networkidle' });
  await expect(page.getByText('Bài của đại số').first()).toBeVisible();
  await expect(page.getByText('Đọc giáo trình chương 1')).toHaveCount(0);
});

test('P21 thêm lịch học trên giao diện: báo trước số buổi, hiện trên Thời khoá biểu', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Đại học', settings: { enableCourses: true, enableTimetable: true } });
  await api.post('/courses', { spaceId: s.id, name: 'Cơ sở dữ liệu' });
  await signIn(page, u);
  await page.goto(`/timetable?space=${s.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '＋ Thêm lịch học' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Môn học').selectOption({ label: 'Cơ sở dữ liệu' });
  for (const d of ['T2', 'T4']) await dlg.getByRole('button', { name: d, exact: true }).click();
  await dlg.getByLabel('Từ ngày').fill('2030-01-07');
  await dlg.getByLabel('Đến ngày').fill('2030-01-27');
  await expect(dlg.getByText('Sẽ tạo 6 buổi.')).toBeVisible();
  await dlg.getByRole('button', { name: 'Tạo lịch' }).click();
  await expect(page.getByText(/6 buổi \(6 chưa diễn ra\)/)).toBeVisible();
});

test('P22 nhập thành phần điểm: hiện "cần 8,1 điểm" để đạt mục tiêu', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Đại học', settings: { enableCourses: true, enableGrades: true } });
  const c = await api.post('/courses', { spaceId: s.id, name: 'Cơ sở dữ liệu', targetGrade: 8 });
  await api.post(`/courses/${c.id}/grades`, { name: 'Chuyên cần', weight: 10, score: 9 });
  await api.post(`/courses/${c.id}/grades`, { name: 'Giữa kỳ', weight: 30, score: 7.5 });
  await signIn(page, u);
  await page.goto(`/grades?space=${s.id}&course=${c.id}`, { waitUntil: 'networkidle' });
  await page.getByLabel('Tên thành phần mới').fill('Cuối kỳ');
  await page.getByLabel('Trọng số mới').fill('60');
  await page.getByRole('button', { name: '＋ Thêm' }).click();
  await expect(page.getByText('Để đạt mục tiêu 8 cần 8,1 điểm ở phần còn lại.')).toBeVisible();
});

test('P23 "Cần học thêm" có chờ học xong: việc bị khoá; học xong thì mở khoá', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Đồ án' });
  const work = await api.post('/objects', { type: 'TASK', title: 'Viết module Space', spaceId: s.id });
  await api.post('/loop/need-learning', { sourceId: work.id, title: 'Học quan hệ trong Prisma', wait: true });
  await signIn(page, u);
  await page.goto(`/learning?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Để làm: Viết module Space')).toBeVisible();
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('đang chờ việc khác')).toBeVisible();
  await page.goto(`/learning?space=${s.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Đã học xong' }).click();
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('đang chờ việc khác')).toHaveCount(0);
});

test('P24 thành viên không gian chung thấy mục của chủ ở Bảng', async ({ page, request }) => {
  const owner = await newUser(request);
  const guest = await newUser(request);
  const a = client(request, owner);
  const s = await a.post('/spaces', { name: 'Nhóm' });
  await a.post('/objects', { type: 'TASK', title: 'Việc của chủ', spaceId: s.id });
  const inv = await a.post(`/spaces/${s.id}/invites`, { email: guest.email, role: 'EDITOR' });
  const g = client(request, guest);
  await g.post('/invites/accept', { token: String(inv.url).split('/invites/')[1] });
  await signIn(page, guest);
  await page.goto(`/tasks?space=${s.id}&view=board`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc của chủ').first()).toBeVisible();
});
