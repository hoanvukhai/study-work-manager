// Bộ dụng cụ dùng chung cho các câu chuyện người dùng (stories*.spec.ts).
import { test, expect, type Page } from '@playwright/test';

// Có --headed (npm run stories:watch) thì chạy chậm để mắt người theo kịp; SLOWMO=ms để tự đặt
const SLOW = Number(process.env.SLOWMO ?? (process.argv.includes('--headed') ? 600 : 0));
export const slowMo = SLOW;

let counter = 0;
export const resetCounter = () => {
  counter = 0;
};

/** Một bước của câu chuyện: in lời kể, thực hiện, chụp ảnh. */
export async function step(page: Page, story: string, text: string, fn: () => Promise<void>) {
  counter += 1;
  const n = String(counter).padStart(2, '0');
  await test.step(`${n}. ${text}`, async () => {
    console.log(`  ${n}. ${text}`);
    try {
      await fn();
    } catch (e) {
      await page.screenshot({ path: `e2e-stories/${story}/${n}-LOI.png` }).catch(() => undefined); // ảnh lúc bị lỗi
      throw e;
    }
    await page.screenshot({ path: `e2e-stories/${story}/${n}.png` });
  });
}

/** Đăng ký bằng chính biểu mẫu đăng ký (không dùng đường tắt). */
export async function register(page: Page, name: string, email: string) {
  await page.goto('/register');
  await page.getByPlaceholder('ví dụ: Nguyễn Văn An').fill(name);
  await page.getByPlaceholder('ví dụ: user@example.com').fill(email);
  await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill('Password123!');
  await page.getByPlaceholder('Nhập lại mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator('aside').first()).toBeVisible();
}

/** Mở việc trong danh sách bằng cách bấm tên việc (không nhầm với thông báo nổi cùng tên). */
export async function openTask(page: Page, title: string) {
  await page.locator('ul li button', { hasText: title }).first().click();
}

export const nav = (page: Page) => page.locator('aside').first();

/** Ô ▾ chọn Không gian ở đầu menu trong; chữ trong ô là tên Không gian đang đứng. Chỉ có khi đang ở trong một Không gian. */
export const scopePicker = (page: Page) => nav(page).getByRole('button', { name: 'Chọn Không gian', exact: true });

/** Ra ngoài: bấm «Trang chủ» ở đầu menu trong (hoặc đã ở ngoài thì thôi). */
export async function viewAll(page: Page) {
  const back = nav(page).getByRole('link', { name: 'Trang chủ', exact: true });
  await back.click();
  await expect(scopePicker(page)).toHaveCount(0);
}

/** Tạo Không gian: ngoài thì bấm ＋ ở trang Không gian, trong thì dùng ô ▾; xong luôn đang đứng trong Không gian mới. */
export async function createSpace(page: Page, name: string, template?: string | RegExp) {
  if (await scopePicker(page).count()) {
    await scopePicker(page).click();
    await page.getByRole('button', { name: 'Tạo Không gian', exact: true }).click();
  } else {
    await page.goto('/spaces');
    await page.getByRole('button', { name: /＋ Tạo Không gian/ }).first().click();
  }
  if (template) await page.locator('form', { hasText: 'Bắt đầu từ' }).getByRole('button', { name: template }).click();
  await page.getByPlaceholder('VD: Đồ án tốt nghiệp, Việc Freelance...').fill(name);
  await page.getByRole('button', { name: 'Tạo Không gian', exact: true }).last().click();
  await expect(scopePicker(page)).toContainText(name);
}

/** Thêm nhanh bằng phím C; space (tuỳ chọn) là tên Không gian muốn chọn trong hộp thêm. */
export async function quickAdd(page: Page, type: 'Việc' | 'Ghi chú' | 'Sự kiện', text: string, space?: string) {
  await page.keyboard.press('c');
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: new RegExp(type) }).click();
  await dlg.getByLabel('Nội dung cần thêm').fill(text);
  if (space) {
    const sel = dlg.locator('label', { has: page.getByText('Không gian', { exact: true }) }).locator('select');
    const value = await sel.locator('option', { hasText: space }).first().getAttribute('value');
    await sel.selectOption(value ?? '');
  }
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
}
