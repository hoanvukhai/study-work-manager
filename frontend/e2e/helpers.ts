import { APIRequestContext, Page, expect } from '@playwright/test';

export const API = process.env.E2E_API_URL ?? 'http://localhost:3001/api/v1';
const PASSWORD = 'Password123!';
let n = 0;

export interface TestUser {
  token: string;
  user: { id: string; [key: string]: unknown };
  email: string;
}

/** Mỗi test tự đăng ký người dùng mới qua API (dữ liệu độc lập). */
export async function newUser(request: APIRequestContext): Promise<TestUser> {
  n += 1;
  const email = `pw${n}-${Date.now()}@test.local`;
  const res = await request.post(`${API}/auth/register`, { data: { email, password: PASSWORD, fullName: 'Người Thử' } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  return { token: body.accessToken, user: body.user, email };
}

/** Đăng nhập giả bằng cách đặt token vào localStorage trước khi trang tải. */
export async function signIn(page: Page, u: TestUser) {
  await page.addInitScript(
    ([t, usr]) => {
      localStorage.setItem('accessToken', t as string);
      localStorage.setItem('user', JSON.stringify(usr));
    },
    [u.token, u.user],
  );
}

export function client(request: APIRequestContext, u: TestUser) {
  const headers = { Authorization: `Bearer ${u.token}` };
  return {
    post: async (url: string, data: object = {}) => {
      const r = await request.post(`${API}${url}`, { headers, data });
      expect(r.ok(), `${url} → ${r.status()} ${await r.text()}`).toBeTruthy();
      return r.json();
    },
    get: async (url: string) => {
      const r = await request.get(`${API}${url}`, { headers });
      expect(r.ok(), `${url} → ${r.status()}`).toBeTruthy();
      return r.json();
    },
  };
}
