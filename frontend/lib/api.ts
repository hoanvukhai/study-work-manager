const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  // Các bước đăng nhập tự báo lỗi 401 của mình (sai mật khẩu, sai mã hai lớp, Google từ chối), không phải phiên hết hạn
  const loginStep = ['/auth/login', '/auth/register', '/auth/google', '/auth/2fa/login'].some((p) => endpoint.startsWith(p));
  if (response.status === 401 && typeof window !== 'undefined' && !loginStep) {
    // Phiên đăng nhập hết hạn hoặc tài khoản bị khoá: xoá phiên và quay về trang đăng nhập
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    if (!window.location.pathname.startsWith('/login')) {
      window.location.href = '/login?expired=1';
    }
    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  if (!response.ok) {
    const errorMsg = data?.message || response.statusText || 'Đã có lỗi xảy ra';
    throw new Error(Array.isArray(errorMsg) ? errorMsg.join(', ') : errorMsg);
  }

  return data as T;
}
