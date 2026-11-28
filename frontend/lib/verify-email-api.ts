import { apiRequest } from './api';

/** Xác thực email «mềm» (QD-94). */
export const verifyEmail = (token: string) =>
  apiRequest<{ message: string; email: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });

export const resendVerification = () =>
  apiRequest<{ message: string; alreadyVerified: boolean }>('/auth/resend-verification', { method: 'POST' });
