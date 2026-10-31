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

test('P4 lăng kính Làm / Học trong Không gian', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const space = await api.post('/spaces', { name: 'Học Docker' });
  await api.post('/objects', { type: 'TASK', title: 'Việc cần làm', spaceId: space.id });
  await api.post('/objects', { type: 'NOTE', title: 'Ghi chú cần học', spaceId: space.id });
  await signIn(page, u);
  await page.goto(`/spaces/${space.id}`);
  await expect(page.getByText('Việc cần làm').first()).toBeVisible();
  await expect(page.getByText('Ghi chú cần học').first()).toBeVisible();
  await page.getByRole('button', { name: /^Làm/ }).first().click();
  await expect(page.getByText('Ghi chú cần học')).toHaveCount(0);
  await page.getByRole('button', { name: /^Học/ }).first().click();
  await expect(page.getByText('Việc cần làm')).toHaveCount(0);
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
