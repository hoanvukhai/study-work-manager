/**
 * KỊCH BẢN NGƯỜI DÙNG (spec/10): mỗi câu chuyện là một người thật dùng ứng dụng từ đầu, chỉ bằng giao diện:
 * tự đăng ký, tự tạo, sửa, xoá, rồi kiểm kết quả. Không nạp sẵn dữ liệu.
 *
 *   Chạy nhanh:            npm run stories
 *   Xem trình duyệt chạy:  npm run stories:watch        (chậm, có hiện cửa sổ)
 *   Ảnh từng bước:         e2e-stories/<tên câu chuyện>/NN-….png
 *
 * Lời kể từng bước in ra màn hình khi chạy; bản đọc dễ hơn ở docs/16_Kich_Ban_Nguoi_Dung.md.
 */
import { test, expect } from '@playwright/test';
import { API } from './helpers';
import { slowMo, resetCounter, step, register, nav, scopePicker, viewAll, createSpace, quickAdd, openTask } from './story-kit';

test.use({ launchOptions: { slowMo }, actionTimeout: 15_000 }); // lỗi báo sớm kèm ảnh thay vì treo
test.setTimeout(180_000);

test('Câu chuyện 1 · Lan, tự học Docker, dựng Không gian từ con số 0 và bật dần công cụ', async ({ page }) => {
  const S = 'lan';
  resetCounter();
  const email = `lan-${Date.now()}@test.local`;

  await step(page, S, 'Lan đăng ký tài khoản bằng email của mình', async () => {
    await register(page, 'Lan Nguyễn', email);
    await expect(scopePicker(page)).toContainText('Tất cả');
  });

  await step(page, S, 'Lan chưa có gì nên menu chỉ có phần cơ bản: Việc, Lịch, Ghi chú, Đúc kết; chưa có Mốc, Cần học, Ôn tập', async () => {
    for (const t of ['Việc', 'Lịch', 'Ghi chú', 'Đúc kết']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
    for (const t of ['Mốc', 'Cần học', 'Ôn tập']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toHaveCount(0);
  });

  await step(page, S, 'Lan tạo Không gian «Học Docker» (để trống, không dùng mẫu)', async () => {
    await createSpace(page, 'Học Docker');
  });

  await step(page, S, 'Lan vào «Chức năng» và bật Mốc, Cần học, Ôn tập: menu có thêm ba mục', async () => {
    await nav(page).getByRole('link', { name: 'Chức năng', exact: true }).click();
    for (const t of ['Mốc', 'Cần học', 'Ôn tập']) {
      await page.getByRole('switch', { name: t, exact: true }).click();
      await expect(page.getByRole('switch', { name: t, exact: true })).toBeChecked();
    }
    for (const t of ['Mốc', 'Cần học', 'Ôn tập']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
  });

  await step(page, S, 'Lan thêm việc bằng câu thường «Bài tập chương 3 mai !cao»: tự điền hạn và ưu tiên', async () => {
    await quickAdd(page, 'Việc', 'Bài tập chương 3 mai !cao');
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Bài tập chương 3').first()).toBeVisible();
    await expect(page.getByText('Cao').first()).toBeVisible();
  });

  await step(page, S, 'Lan đánh dấu việc đã xong, rồi mở lại vì bấm nhầm', async () => {
    await page.getByRole('button', { name: 'Đánh dấu xong' }).first().click();
    // việc xong rời danh sách đang chờ, nằm trong mục «Xong gần đây»
    await page.getByRole('button', { name: /Xong gần đây/ }).click();
    await expect(page.getByRole('button', { name: 'Mở lại việc' })).toHaveCount(1);
    await page.getByRole('button', { name: 'Mở lại việc' }).click();
    await expect(page.getByRole('button', { name: 'Đánh dấu xong' })).toHaveCount(1);
  });

  await step(page, S, 'Lan thêm ghi chú có dòng «Câu hỏi :: Trả lời»; ghi chú tự lưu', async () => {
    await quickAdd(page, 'Ghi chú', 'Image và container');
    await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
    await page.getByRole('tab', { name: 'Soạn' }).click();
    await page.locator('textarea').first().fill('Image là khuôn, container là bản chạy.\n\nContainer khác image ở đâu? :: Container là bản đang chạy của image.');
    await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  });

  await step(page, S, 'Sang «Ôn tập»: thẻ vừa viết đã nằm trong lượt ôn; Lan chấm «Nhớ»', async () => {
    await nav(page).getByRole('link', { name: 'Ôn tập', exact: true }).click();
    await expect(page.getByText('Container khác image ở đâu?')).toBeVisible();
    await page.getByRole('button', { name: /Hiện đáp án/ }).click();
    await expect(page.getByText('Container là bản đang chạy của image.')).toBeVisible();
    await page.getByRole('button', { name: /Nhớ/ }).first().click();
    await expect(page.getByText('Container khác image ở đâu?')).toHaveCount(0);
  });

  await step(page, S, 'Lan chọn lại «Tất cả» ở ô chọn Không gian và thấy lại toàn bộ', async () => {
    await viewAll(page);
    await expect(scopePicker(page)).toContainText('Tất cả');
  });

  // Kiểm chéo bằng API: những gì Lan làm qua giao diện thật sự nằm trong dữ liệu
  const token = await page.evaluate(() => localStorage.getItem('accessToken'));
  const check = await page.request.get(`${API}/objects?type=TASK`, { headers: { Authorization: `Bearer ${token}` } });
  const tasks = await check.json();
  expect(tasks.some((t: { title: string }) => t.title.includes('Bài tập chương 3'))).toBeTruthy();
});

test('Câu chuyện 2 · Minh và Hà làm đồ án nhóm: mốc, cần học thêm, chia sẻ, cùng sửa', async ({ page, browser }) => {
  const S = 'minh-ha';
  resetCounter();
  const minhEmail = `minh-${Date.now()}@test.local`;
  const haEmail = `ha-${Date.now()}@test.local`;

  await step(page, S, 'Minh đăng ký và tạo Không gian «Đồ án nhóm» từ mẫu «Đồ án / Dự án» (có sẵn việc và ghi chú khởi đầu)', async () => {
    await register(page, 'Minh Trần', minhEmail);
    await createSpace(page, 'Đồ án nhóm', /Đồ án \/ Dự án/);
    await expect(nav(page).getByRole('link', { name: 'Mốc', exact: true })).toBeVisible();
  });

  await step(page, S, 'Minh thêm mốc «Xong backend» bằng nút ＋ Thêm mốc', async () => {
    await nav(page).getByRole('link', { name: 'Mốc', exact: true }).click();
    await page.getByRole('button', { name: '＋ Thêm mốc' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByText('Sẽ được thêm như một Mốc.')).toBeVisible();
    await dlg.getByLabel('Nội dung cần thêm').fill('Xong backend');
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(page.getByText('Xong backend').first()).toBeVisible();
    await expect(page.getByText('Chưa có việc con')).toBeVisible();
  });

  await step(page, S, 'Minh thêm việc «Viết module Space», mở nó và gắn vào mốc «Xong backend»', async () => {
    await quickAdd(page, 'Việc', 'Viết module Space');
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await openTask(page, 'Viết module Space');
    await page.getByLabel('Mốc của việc này').selectOption({ label: 'Xong backend' });
    await expect(page.getByLabel('Mốc của việc này')).not.toHaveValue('');
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
    await nav(page).getByRole('link', { name: 'Mốc', exact: true }).click();
    await expect(page.getByText('0/1 việc')).toBeVisible();
  });

  await step(page, S, 'Minh nhận ra mình thiếu kiến thức: ở việc đó bấm «Cần học thêm», chọn «chờ học xong»', async () => {
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await openTask(page, 'Viết module Space');
    await page.getByRole('button', { name: 'Cần học thêm' }).click();
    await page.getByLabel('Tên mục cần học').fill('Quan hệ trong Prisma');
    await page.getByText('Việc này chờ học xong mới làm').click();
    await page.getByRole('button', { name: 'Thêm vào Cần học' }).click();
    await expect(page.getByText(/Đã thêm mục cần học/)).toBeVisible();
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
  });

  await step(page, S, 'Việc «Viết module Space» giờ bị khoá (đang chờ việc khác); menu có thêm mục «Cần học» tự bật', async () => {
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.locator('ul li', { hasText: 'Viết module Space' }).getByText('đang chờ việc khác')).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Cần học', exact: true })).toBeVisible();
  });

  await step(page, S, 'Minh học xong: vào «Cần học» bấm «Đã học xong» → việc gốc được mở khoá', async () => {
    await nav(page).getByRole('link', { name: 'Cần học', exact: true }).click();
    await expect(page.getByText('Để làm: Viết module Space')).toBeVisible();
    await page.getByRole('button', { name: 'Đã học xong' }).click();
    // ứng dụng hỏi «Ghi lại điều vừa học?»: Minh viết một bài học, nó thành ghi chú mới
    const ask = page.getByRole('dialog');
    await expect(ask.getByText(/Bạn vừa học để làm «Viết module Space»/)).toBeVisible();
    await ask.locator('textarea').first().fill('Quan hệ 1-n khai báo bằng @relation ở cả hai phía.');
    await ask.getByRole('button', { name: /Lưu bài học/ }).click();
    await expect(ask).toBeHidden();
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.locator('ul li', { hasText: 'Viết module Space' }).getByText('đang chờ việc khác')).toHaveCount(0);
  });

  await step(page, S, 'Minh đổi tên việc ngay trong khung chi tiết (tự lưu, không có nút Lưu)', async () => {
    await openTask(page, 'Viết module Space');
    await page.getByPlaceholder('Tiêu đề...').fill('Viết module Space và Object');
    await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
    await expect(page.getByText('Viết module Space và Object').first()).toBeVisible();
  });

  await step(page, S, 'Hà đã có tài khoản; Minh mời Hà làm Biên tập viên: ⋯ → Chia sẻ & thành viên', async () => {
    const c = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
    const p = await c.newPage();
    await register(p, 'Hà Lê', haEmail);
    await c.close();
    await page.getByRole('button', { name: 'Tuỳ chọn Không gian' }).click();
    await page.getByText('Chia sẻ & thành viên').click();
    await page.getByPlaceholder('Email người bạn muốn mời').fill(haEmail);
    await page.getByRole('button', { name: 'Mời', exact: true }).click();
    await expect(page.getByText(haEmail).first()).toBeVisible();
    await page.keyboard.press('Escape');
  });

  const ctx2 = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const ha = await ctx2.newPage();

  await step(ha, S, 'Hà đăng nhập, thấy thẻ «Lời mời tham gia» và bấm Chấp nhận', async () => {
    await ha.goto('/login');
    await ha.getByPlaceholder('ví dụ: demo@example.com').fill(haEmail);
    await ha.getByPlaceholder('Nhập mật khẩu...').fill('Password123!');
    await ha.keyboard.press('Enter');
    const card = ha.getByRole('region', { name: 'Lời mời tham gia' });
    await expect(card).toContainText('Đồ án nhóm');
    await card.getByRole('button', { name: 'Chấp nhận' }).click();
    await expect(scopePicker(ha)).toContainText('Đồ án nhóm');
  });

  await step(ha, S, 'Hà thấy việc của Minh trong Không gian chung, và thêm việc của riêng mình', async () => {
    await ha.locator('aside').first().getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(ha.getByText('Viết module Space và Object').first()).toBeVisible();
    await quickAdd(ha, 'Việc', 'Thiết kế giao diện đăng nhập');
    await expect(ha.getByText('Thiết kế giao diện đăng nhập').first()).toBeVisible();
  });

  await step(ha, S, 'Hà không phải chủ nên KHÔNG thấy mục «Chức năng»', async () => {
    await expect(ha.locator('aside').first().getByRole('link', { name: 'Chức năng', exact: true })).toHaveCount(0);
  });

  await step(page, S, 'Minh tải lại và thấy việc Hà vừa thêm (cùng một Không gian)', async () => {
    await page.reload();
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Thiết kế giao diện đăng nhập').first()).toBeVisible();
  });

  await step(page, S, 'Minh xoá việc của chính mình bằng nút thùng rác: việc biến khỏi danh sách', async () => {
    await openTask(page, 'Viết module Space và Object');
    await page.getByTitle('Chuyển vào thùng rác').click();
    await expect(page.getByText('Viết module Space và Object')).toHaveCount(0);
  });
  await ctx2.close();
});
