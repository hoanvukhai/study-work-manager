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

test('P4 trang Không gian chia thẻ: Tổng quan · Việc · Ghi chú', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const space = await api.post('/spaces', { name: 'Học Docker' });
  await api.post('/objects', { type: 'TASK', title: 'Việc cần làm', spaceId: space.id });
  await api.post('/objects', { type: 'NOTE', title: 'Ghi chú cần học', spaceId: space.id });
  await signIn(page, u);
  await page.goto(`/spaces/${space.id}`);
  await expect(page.getByRole('region', { name: 'Việc tiếp theo' })).toContainText('Việc cần làm');
  await expect(page.getByRole('region', { name: 'Ghi chú chính' })).toContainText('Ghi chú cần học');
  await page.getByRole('tab', { name: 'Việc' }).click();
  await expect(page).toHaveURL(/tab=tasks/);
  await expect(page.getByText('Việc cần làm').first()).toBeVisible();
  await expect(page.getByText('Ghi chú cần học')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Ghi chú' }).click();
  await expect(page.getByText('Ghi chú cần học').first()).toBeVisible();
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
  await expect(page).toHaveURL(new RegExp(`/spaces/${space.id}`));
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

test('P10 thanh bên chỉ còn 5 mục chính + Không gian + Cài đặt', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/');
  const nav = page.locator('aside');
  for (const name of ['Hôm nay', 'Việc', 'Ghi chú', 'Ôn tập', 'Đúc kết', 'Cài đặt']) {
    await expect(nav.getByRole('link', { name })).toBeVisible();
  }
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

test('P14 trang Việc đổi cách xem bằng tab: Danh sách / Bảng / Lịch; Ghi chú: Thẻ / Bản đồ; Đúc kết: Tuần này / Nhật ký', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Việc A', dueDate: new Date(Date.now() + 86400000).toISOString() });
  await signIn(page, u);
  await page.goto('/tasks');
  await expect(page.getByText('Việc A').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Bảng' }).click();
  await expect(page).toHaveURL(/view=board/);
  await expect(page.getByText('Cần làm').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Lịch' }).click();
  await expect(page).toHaveURL(/view=cal/);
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
