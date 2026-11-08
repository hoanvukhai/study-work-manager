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
import { slowMo, resetCounter, step, register, nav, createSpace, quickAdd, openTask } from './story-kit';

test.use({ launchOptions: { slowMo }, actionTimeout: 15_000 }); // lỗi báo sớm kèm ảnh thay vì treo
test.setTimeout(180_000);

test('Câu chuyện 1 · Lan, sinh viên năm hai, dựng không gian học kỳ từ con số 0', async ({ page }) => {
  const S = 'lan';
  resetCounter();
  const email = `lan-${Date.now()}@test.local`;

  await step(page, S, 'Lan đăng ký tài khoản bằng email của mình', async () => {
    await register(page, 'Lan Nguyễn', email);
    await expect(nav(page).getByRole('button', { name: 'Chọn Không gian' })).toContainText('Tất cả');
  });

  await step(page, S, 'Lan chưa có gì nên menu chỉ có phần chung, KHÔNG có nhóm Học tập', async () => {
    await expect(nav(page).getByRole('link', { name: 'Việc', exact: true })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Môn học' })).toHaveCount(0);
    await expect(nav(page).getByRole('link', { name: 'Thời khoá biểu' })).toHaveCount(0);
  });

  await step(page, S, 'Lan tạo Không gian «Đại học» (để trống, không dùng mẫu)', async () => {
    await createSpace(page, 'Đại học');
  });

  await step(page, S, 'Vẫn chưa có chức năng học: Lan vào «Thêm chức năng» và bật Môn học, Thời khoá biểu, Điểm, Ôn tập', async () => {
    await nav(page).getByRole('link', { name: 'Thêm chức năng' }).click();
    for (const t of ['Môn học', 'Thời khoá biểu', 'Điểm', 'Ôn tập']) {
      await page.getByRole('switch', { name: t, exact: true }).click();
      await expect(page.getByRole('switch', { name: t, exact: true })).toBeChecked();
    }
    for (const t of ['Môn học', 'Thời khoá biểu', 'Điểm', 'Ôn tập']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
  });

  await step(page, S, 'Lan thêm môn «Cơ sở dữ liệu»: mã CSDL101, 3 tín chỉ, mục tiêu 8,0', async () => {
    await nav(page).getByRole('link', { name: 'Môn học', exact: true }).click();
    await page.getByRole('button', { name: '＋ Thêm môn' }).first().click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Tên môn học').fill('Cơ sở dữ liệu');
    await dlg.getByLabel('Mã môn').fill('CSDL101');
    await dlg.getByLabel('Tín chỉ').fill('3');
    await dlg.getByLabel('Điểm mục tiêu (thang 10)').fill('8,0');
    await dlg.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByText('CSDL101 · 3 tín chỉ')).toBeVisible();
  });

  await step(page, S, 'Lan thử thêm môn nhưng nhập tín chỉ 31: ứng dụng từ chối và nói rõ lý do', async () => {
    await page.getByRole('button', { name: '＋ Thêm môn' }).first().click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Tên môn học').fill('Môn thử');
    await dlg.getByLabel('Tín chỉ').fill('31');
    await dlg.getByRole('button', { name: 'Lưu' }).click();
    await expect(dlg.getByRole('alert')).toContainText('Tín chỉ từ 0 đến 30');
    await dlg.getByRole('button', { name: 'Huỷ' }).click();
  });

  await step(page, S, 'Lan thêm lịch học: thứ Hai và thứ Tư, 07:30–09:30, từ 07/01 đến 27/01/2030 → báo trước «Sẽ tạo 6 buổi»', async () => {
    await nav(page).getByRole('link', { name: 'Thời khoá biểu', exact: true }).click();
    await page.getByRole('button', { name: '＋ Thêm lịch học' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Môn học').selectOption({ label: 'Cơ sở dữ liệu' });
    await dlg.getByRole('button', { name: 'T2', exact: true }).click();
    await dlg.getByRole('button', { name: 'T4', exact: true }).click();
    await dlg.getByLabel('Từ ngày').fill('2030-01-07');
    await dlg.getByLabel('Đến ngày').fill('2030-01-27');
    await dlg.getByLabel('Phòng học').fill('A2-101');
    await expect(dlg.getByText('Sẽ tạo 6 buổi.')).toBeVisible();
    await dlg.getByRole('button', { name: 'Tạo lịch' }).click();
    await expect(page.getByText(/6 buổi \(6 chưa diễn ra\)/)).toBeVisible();
  });

  await step(page, S, 'Lan đổi giờ học sang 13:00–15:00: cả 6 buổi chưa diễn ra đổi theo', async () => {
    await page.getByRole('button', { name: 'Sửa' }).first().click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Giờ bắt đầu').fill('13:00');
    await dlg.getByLabel('Giờ kết thúc').fill('15:00');
    await dlg.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByText(/13:00–15:00/)).toBeVisible();
  });

  await step(page, S, 'Lan vào «Điểm», chọn môn và nhập thành phần Chuyên cần 10% (9 điểm), Giữa kỳ 30% (7,5 điểm)', async () => {
    await nav(page).getByRole('link', { name: 'Điểm', exact: true }).click();
    await page.getByRole('link', { name: /Cơ sở dữ liệu/ }).click();
    for (const [name, w] of [['Chuyên cần', '10'], ['Giữa kỳ', '30'], ['Cuối kỳ', '60']]) {
      await page.getByLabel('Tên thành phần mới').fill(name);
      await page.getByLabel('Trọng số mới').fill(w);
      await page.getByRole('button', { name: '＋ Thêm' }).click();
      await expect(page.getByLabel('Tên thành phần', { exact: true }).first()).toBeVisible();
    }
    const scores = page.getByLabel('Điểm', { exact: true });
    await scores.nth(0).fill('9');
    await scores.nth(0).blur();
    await scores.nth(1).fill('7,5');
    await scores.nth(1).blur();
    await expect(page.getByText('Để đạt mục tiêu 8 cần 8,1 điểm ở phần còn lại.')).toBeVisible();
  });

  await step(page, S, 'Lan thử nhập thêm một thành phần 50%: tổng vượt 100% nên bị từ chối', async () => {
    await page.getByLabel('Tên thành phần mới').fill('Thưởng');
    await page.getByLabel('Trọng số mới').fill('50');
    await page.getByRole('button', { name: '＋ Thêm' }).click();
    await expect(page.getByText(/không được quá 100/).first()).toBeVisible();
  });

  await step(page, S, 'Cuối kỳ Lan được 9 điểm: ứng dụng báo «Đã đạt mục tiêu»', async () => {
    const scores = page.getByLabel('Điểm', { exact: true });
    await scores.nth(2).fill('9');
    await scores.nth(2).blur();
    await expect(page.getByText('Đã đạt mục tiêu.')).toBeVisible();
  });

  await step(page, S, 'Lan sửa lại: cuối kỳ thật ra 6 điểm → hết «đạt mục tiêu»', async () => {
    const scores = page.getByLabel('Điểm', { exact: true });
    await scores.nth(2).fill('6');
    await scores.nth(2).blur();
    await expect(page.getByText('Không còn đủ điểm để đạt mục tiêu.')).toBeVisible();
  });

  await step(page, S, 'Lan xoá thành phần «Cuối kỳ» vì nhập nhầm', async () => {
    await page.getByRole('button', { name: 'Xoá Cuối kỳ' }).click();
    await expect(page.getByLabel('Tên thành phần', { exact: true })).toHaveCount(2);
  });

  await step(page, S, 'Lan chọn môn trong ô «Mọi môn» rồi thêm bài tập: mặc định thuộc đúng môn đang chọn', async () => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: /Đại học/ }).click();
    await page.locator('select[aria-label="Môn học"]').selectOption({ label: 'Cơ sở dữ liệu' });
    await expect(page.getByRole('heading', { name: 'Cơ sở dữ liệu' })).toBeVisible();
    await quickAdd(page, 'Việc', 'Bài tập chương 3 mai !cao');
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Bài tập chương 3').first()).toBeVisible();
    await expect(page.getByText('Cao').first()).toBeVisible();
  });

  await step(page, S, 'Lan đánh dấu bài tập đã xong, rồi mở lại vì bấm nhầm', async () => {
    await page.getByRole('button', { name: 'Đánh dấu xong' }).first().click();
    // việc xong rời danh sách đang chờ, nằm trong mục «Xong gần đây»
    await page.getByRole('button', { name: /Xong gần đây/ }).click();
    await expect(page.getByRole('button', { name: 'Mở lại việc' })).toHaveCount(1);
    await page.getByRole('button', { name: 'Mở lại việc' }).click();
    await expect(page.getByRole('button', { name: 'Đánh dấu xong' })).toHaveCount(1);
  });

  await step(page, S, 'Lan thêm ghi chú bài giảng có dòng «Câu hỏi :: Trả lời»; ghi chú tự lưu', async () => {
    await quickAdd(page, 'Ghi chú', 'Chuẩn hoá 3NF');
    await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
    await page.getByRole('tab', { name: 'Soạn' }).click();
    await page.locator('textarea').first().fill('3NF loại phụ thuộc bắc cầu.\n\n3NF yêu cầu gì? :: Thuộc tính không khoá chỉ phụ thuộc vào khoá.');
    await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  });

  await step(page, S, 'Sang «Ôn tập»: thẻ vừa viết đã nằm trong lượt ôn của môn này; Lan chấm «Nhớ»', async () => {
    await nav(page).getByRole('link', { name: 'Ôn tập', exact: true }).click();
    await expect(page.getByText('3NF yêu cầu gì?')).toBeVisible();
    await page.getByRole('button', { name: /Hiện đáp án/ }).click();
    await expect(page.getByText('Thuộc tính không khoá chỉ phụ thuộc vào khoá.')).toBeVisible();
    await page.getByRole('button', { name: /Nhớ/ }).first().click();
    await expect(page.getByText('3NF yêu cầu gì?')).toHaveCount(0);
  });

  await step(page, S, 'Lan chọn lại «Đại học» rồi bấm ✕: về «Tất cả» và thấy lại toàn bộ', async () => {
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: /Đại học/ }).click();
    await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toContainText('Đại học');
    await page.getByRole('button', { name: 'Bỏ chọn, xem Tất cả' }).click();
    await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toHaveCount(0);
    await expect(nav(page).getByRole('button', { name: 'Chọn Không gian' })).toContainText('Tất cả');
  });

  // Kiểm chéo bằng API: những gì Lan làm qua giao diện thật sự nằm trong dữ liệu
  const token = await page.evaluate(() => localStorage.getItem('accessToken'));
  const check = await page.request.get(`${API}/courses`, { headers: { Authorization: `Bearer ${token}` } });
  const courses = await check.json();
  expect(courses).toHaveLength(1);
  expect(courses[0]).toMatchObject({ name: 'Cơ sở dữ liệu', code: 'CSDL101', credits: 3 });
  expect(courses[0].grade.value).toBe(7.88); // (9×10% + 7,5×30%) / 40%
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
    await page.getByPlaceholder('Tiêu đề...').fill('Viết module Space và Course');
    await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
    await expect(page.getByText('Viết module Space và Course').first()).toBeVisible();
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
    await expect(ha.getByRole('status', { name: 'Phạm vi đang xem' })).toContainText('Đồ án nhóm');
  });

  await step(ha, S, 'Hà thấy việc của Minh trong Không gian chung, và thêm việc của riêng mình', async () => {
    await ha.locator('aside').first().getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(ha.getByText('Viết module Space và Course').first()).toBeVisible();
    await quickAdd(ha, 'Việc', 'Thiết kế giao diện đăng nhập');
    await expect(ha.getByText('Thiết kế giao diện đăng nhập').first()).toBeVisible();
  });

  await step(ha, S, 'Hà không phải chủ nên KHÔNG thấy mục «Thêm chức năng»', async () => {
    await expect(ha.locator('aside').first().getByRole('link', { name: 'Thêm chức năng' })).toHaveCount(0);
  });

  await step(page, S, 'Minh tải lại và thấy việc Hà vừa thêm (cùng một Không gian)', async () => {
    await page.reload();
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Thiết kế giao diện đăng nhập').first()).toBeVisible();
  });

  await step(page, S, 'Minh xoá việc của chính mình bằng nút thùng rác: việc biến khỏi danh sách', async () => {
    await openTask(page, 'Viết module Space và Course');
    await page.getByTitle('Chuyển vào thùng rác').click();
    await expect(page.getByText('Viết module Space và Course')).toHaveCount(0);
  });
  await ctx2.close();
});
