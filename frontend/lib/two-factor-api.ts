import { apiRequest } from './api';

/** Xác thực hai lớp (QD-97). */
export const setupTwoFactor = () => apiRequest<{ secret: string; otpauthUri: string }>('/auth/2fa/setup', { method: 'POST' });

export const enableTwoFactor = (code: string) =>
  apiRequest<{ message: string; recoveryCodes: string[] }>('/auth/2fa/enable', { method: 'POST', body: JSON.stringify({ code }) });

export const disableTwoFactor = (code: string, password?: string) =>
  apiRequest<{ message: string }>('/auth/2fa/disable', { method: 'POST', body: JSON.stringify(password ? { code, password } : { code }) });
