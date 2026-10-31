import { defineConfig, devices } from '@playwright/test';

// Chạy khi frontend (3000), backend (3001) và CSDL đang chạy:  npx playwright test
// Mỗi test tự đăng ký người dùng nên backend cần nới giới hạn đăng ký:  THROTTLE_AUTH_LIMIT=1000 node dist/main.js
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'retain-on-failure',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
