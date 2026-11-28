'use client';

import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import styles from './GoogleSignInButton.module.css';

/** Phần tối thiểu của Google Identity Services mà app dùng. */
interface GsiCredentialResponse {
  credential?: string;
}
interface Gsi {
  accounts: {
    id: {
      initialize(cfg: {
        client_id: string;
        callback: (r: GsiCredentialResponse) => void;
        ux_mode?: 'popup' | 'redirect';
        context?: 'signin' | 'signup' | 'use';
        cancel_on_tap_outside?: boolean;
      }): void;
      renderButton(
        el: HTMLElement,
        opts: {
          type?: 'standard' | 'icon';
          theme?: 'outline' | 'filled_blue' | 'filled_black';
          size?: 'large' | 'medium' | 'small';
          text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
          shape?: 'rectangular' | 'pill' | 'circle' | 'square';
          logo_alignment?: 'left' | 'center';
          width?: number;
          locale?: string;
        },
      ): void;
    };
  };
}
declare global {
  interface Window {
    google?: Gsi;
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let gsiPromise: Promise<void> | null = null;

/** Nạp thư viện nút Google một lần cho cả trang. */
function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  gsiPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GSI_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error('Không tải được thư viện Google'));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

type Providers = { google: { clientId: string } | null };
let providersPromise: Promise<Providers> | null = null;
/** Máy chủ có bật đăng nhập Google không (GET /auth/providers). */
export function getAuthProviders(): Promise<Providers> {
  providersPromise ??= apiRequest<Providers>('/auth/providers').catch((e) => {
    providersPromise = null;
    throw e;
  });
  return providersPromise;
}

/**
 * Nút «Đăng nhập bằng Google» chính thức của Google (QD-95). Chỉ hiện khi máy chủ đặt GOOGLE_CLIENT_ID.
 * Google trả ID token cho trình duyệt; app gửi token đó cho máy chủ kiểm rồi cấp phiên đăng nhập như bình thường.
 */
export default function GoogleSignInButton({ mode = 'signin' }: { mode?: 'signin' | 'signup' }) {
  const { loginWithGoogle } = useAuth();
  const { theme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const login = useRef(loginWithGoogle);
  login.current = loginWithGoogle;
  const [clientId, setClientId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getAuthProviders()
      .then((p) => alive && setClientId(p.google?.clientId ?? null))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let alive = true;
    loadGsi()
      .then(() => {
        const el = box.current;
        if (!alive || !el || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          context: mode === 'signup' ? 'signup' : 'signin',
          callback: async (r) => {
            if (!r.credential) return;
            setError('');
            setBusy(true);
            try {
              await login.current(r.credential);
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Không đăng nhập được bằng Google');
            } finally {
              setBusy(false);
            }
          },
        });
        el.innerHTML = '';
        window.google.accounts.id.renderButton(el, {
          type: 'standard',
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: mode === 'signup' ? 'signup_with' : 'signin_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          width: Math.max(200, Math.min(400, el.offsetWidth || 320)),
          locale: 'vi',
        });
      })
      .catch(() => alive && setError('Không tải được nút Google (kiểm tra mạng). Bạn vẫn đăng nhập bằng email được.'));
    return () => {
      alive = false;
    };
  }, [clientId, mode, theme]);

  if (!clientId) return null;
  return (
    <div className={styles.wrap}>
      <div className={styles.divider}>
        <span>hoặc</span>
      </div>
      <div ref={box} className={styles.button} aria-busy={busy} data-testid="google-signin" />
      {busy && <div className={styles.hint}>Đang đăng nhập bằng Google…</div>}
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
