'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from './api';

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role?: 'USER' | 'ADMIN';
  lockedAt?: string | null;
  createdAt: string;
  /** Đã xác thực email chưa (QD-94); thiếu = phiên cũ chưa tải lại hồ sơ. */
  emailVerified?: boolean;
  /** false = tài khoản chỉ đăng nhập bằng Google, chưa đặt mật khẩu (QD-95). */
  hasPassword?: boolean;
  /** Đã nối với tài khoản Google (QD-95). */
  googleLinked?: boolean;
  /** Đã bật xác thực hai lớp (QD-97). */
  twoFactorEnabled?: boolean;
}

/** Kết quả bước một của đăng nhập: có token, hoặc phải nhập mã hai lớp (QD-97). */
interface LoginResponse {
  message: string;
  user?: User;
  accessToken?: string;
  twoFactorRequired?: boolean;
  ticket?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  /** Đăng nhập / đăng ký bằng ID token từ nút Google (QD-95). */
  loginWithGoogle: (credential: string) => Promise<void>;
  /** Đang chờ nhập mã hai lớp sau khi mật khẩu / Google đã đúng (QD-97). */
  pendingTwoFactor: boolean;
  verifyTwoFactor: (code: string) => Promise<void>;
  cancelTwoFactor: () => void;
  logout: (redirect?: string) => void;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (data: { fullName?: string; avatarUrl?: string }) => Promise<User>;
  changePassword: (data: { oldPassword: string; newPassword: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  // Kiểm tra token khi khởi động
  useEffect(() => {
    async function loadUserFromToken() {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const userData = await apiRequest<User>('/auth/me');
        setUser(userData);
      } catch (err) {
        console.warn('Phiên đăng nhập hết hạn hoặc token không hợp lệ:', err);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUserFromToken();
  }, []);

  /** Vé tạm của bước hai (giữ trong bộ nhớ, không lưu localStorage; hết hạn sau 5 phút). */
  const [twoFactorTicket, setTwoFactorTicket] = useState<string | null>(null);

  /** Có token thì vào app; phải nhập mã hai lớp thì giữ vé, trang đăng nhập hiện bước hai. */
  const finishLogin = (res: LoginResponse) => {
    if (res.twoFactorRequired && res.ticket) {
      setTwoFactorTicket(res.ticket);
      return;
    }
    if (res.accessToken && res.user) {
      setTwoFactorTicket(null);
      localStorage.setItem('accessToken', res.accessToken);
      localStorage.setItem('user', JSON.stringify(res.user));
      setUser(res.user);
      router.push('/');
    }
  };

  const login = async (email: string, password: string) => {
    const res = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    finishLogin(res);
  };

  const loginWithGoogle = async (credential: string) => {
    const res = await apiRequest<LoginResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    finishLogin(res);
  };

  const verifyTwoFactor = async (code: string) => {
    if (!twoFactorTicket) throw new Error('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại');
    const res = await apiRequest<LoginResponse>('/auth/2fa/login', {
      method: 'POST',
      body: JSON.stringify({ ticket: twoFactorTicket, code }),
    });
    finishLogin(res);
  };

  const cancelTwoFactor = () => setTwoFactorTicket(null);

  const register = async (email: string, password: string, fullName: string) => {
    const res = await apiRequest<{ message: string; user: User; accessToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, fullName }),
    });

    if (res.accessToken) {
      localStorage.setItem('accessToken', res.accessToken);
      localStorage.setItem('user', JSON.stringify(res.user));
      setUser(res.user);
      router.push('/');
    }
  };

  const logout = (redirect = '/login') => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('orbit.focus.')) localStorage.removeItem(key);
    }
    if (redirect !== '/login' && typeof window !== 'undefined') {
      window.location.replace(redirect);
      return;
    }
    setUser(null);
    router.push('/login');
  };

  const logoutAll = async (): Promise<void> => {
    await apiRequest('/auth/logout-all', { method: 'POST' });
    logout();
  };

  const refreshUser = async () => {
    try {
      const userData = await apiRequest<User>('/auth/me');
      setUser(userData);
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(userData));
      }
    } catch {
      logout();
    }
  };

  const updateProfile = async (data: { fullName?: string; avatarUrl?: string }): Promise<User> => {
    const updated = await apiRequest<User>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    setUser(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(updated));
    }
    return updated;
  };

  // Máy chủ nhận trường `oldPassword` (ChangePasswordDto); gửi sai tên trường thì API trả 400 (A13).
  const changePassword = async (data: { oldPassword: string; newPassword: string }): Promise<void> => {
    const res = await apiRequest<{ message: string; accessToken?: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.accessToken && typeof window !== 'undefined') {
      localStorage.setItem('accessToken', res.accessToken);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        pendingTwoFactor: twoFactorTicket !== null,
        verifyTwoFactor,
        cancelTwoFactor,
        logout,
        logoutAll,
        refreshUser,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
