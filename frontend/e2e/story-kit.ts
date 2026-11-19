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

/** Ô chọn Không gian ở đầu Sidebar: chữ trong ô là Không gian đang xem (hoặc «Tất cả»). */
export const scopePicker = (page: Page) => nav(page).getByRole('button', { name: 'Chọn Không gian', exact: true });

/** Bỏ chọn Không gian, về xem Tất cả. */
export async function viewAll(page: Page) {
  await scopePicker(page).click();
  await page.getByRole('option', { name: 'Tất cả' }).click();
}

export async function createSpace(page: Page, name: string, template?: string | RegExp) {
  await nav(page).getByRole('button', { name: 'Chọn Không gian', exact: true }).click();
  await page.getByRole('button', { name: 'Tạo Không gian', exact: true }).click();
  if (template) await page.locator('form', { hasText: 'Bắt đầu từ' }).getByRole('button', { name: template }).click();
  await page.getByPlaceholder('VD: Đồ án tốt nghiệp, Việc Freelance...').fill(name);
  await page.getByRole('button', { name: 'Tạo Không gian', exact: true }).last().click();
  await expect(scopePicker(page)).toContainText(name);
}

export async function quickAdd(page: Page, type: 'Việc' | 'Ghi chú' | 'Sự kiện', text: string) {
  await page.keyboard.press('c');
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: new RegExp(type) }).click();
  await dlg.getByLabel('Nội dung cần thêm').fill(text);
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
}
