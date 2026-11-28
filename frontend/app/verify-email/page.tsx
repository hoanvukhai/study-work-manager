'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import OrbitMark from '@/components/brand/OrbitMark';
import { useAuth } from '@/lib/auth-context';
import { resendVerification, verifyEmail } from '@/lib/verify-email-api';
import styles from '../Auth.module.css';

type State = { kind: 'checking' } | { kind: 'done'; email: string } | { kind: 'failed'; message: string };

/** Mở liên kết trong thư xác thực (QD-94): không cần đang đăng nhập; đang đăng nhập thì cập nhật luôn trạng thái. */
function VerifyBox() {
  const token = useSearchParams().get('token') ?? '';
  const { user, loading, refreshUser } = useAuth();
  const [state, setState] = useState<State>(token ? { kind: 'checking' } : { kind: 'failed', message: 'Liên kết không hợp lệ.' });
  const [resent, setResent] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true; // liên kết dùng một lần: không gọi hai lần khi React chạy hiệu ứng hai lần
    // Bỏ token khỏi thanh địa chỉ và lịch sử trình duyệt
    window.history.replaceState(null, '', '/verify-email');
    verifyEmail(token)
      .then((r) => setState({ kind: 'done', email: r.email }))
      .catch((e) => setState({ kind: 'failed', message: e instanceof Error ? e.message : 'Liên kết xác thực không hợp lệ hoặc đã hết hạn' }));
  }, [token]);

  useEffect(() => {
    if (state.kind === 'done' && user && user.emailVerified === false) void refreshUser();
  }, [state.kind, user, refreshUser]);

  const resend = async () => {
    try {
      const r = await resendVerification();
      if (r.alreadyVerified) {
        await refreshUser();
        setResent('Email của bạn đã được xác thực.');
      } else setResent(r.message);
    } catch (e) {
      setResent(e instanceof Error ? e.message : 'Không gửi được thư, hãy thử lại sau');
    }
  };

  if (state.kind === 'checking') {
    return <div className={styles.infoBox}>Đang xác thực email…</div>;
  }

  if (state.kind === 'done') {
    return (
      <div className={styles.form}>
        <div className={styles.infoBox} style={{ marginBottom: 0 }}>
          Đã xác thực <strong>{state.email}</strong>. Từ giờ bạn nhận được thư nhắc việc và tổng kết tuần (nếu bật trong Cài đặt → Thông báo).
        </div>
        <Link href={user ? '/' : '/login'}>
          <Button variant="primary" className={styles.submitBtn}>
            {user ? 'Vào ứng dụng' : 'Đến trang đăng nhập'}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.form}>
      <div className={styles.errorBox} style={{ marginBottom: 0 }}>
        {state.message} Liên kết chỉ dùng được một lần và hết hạn sau 24 giờ.
      </div>
      {resent && <div className={styles.infoBox} style={{ marginBottom: 0 }}>{resent}</div>}
      {!loading && user ? (
        <Button variant="primary" className={styles.submitBtn} onClick={() => void resend()}>
          Gửi lại thư xác thực
        </Button>
      ) : (
        <Link href="/login" className={styles.footerLink} style={{ textAlign: 'center' }}>
          Đăng nhập để gửi lại thư xác thực
        </Link>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className={styles.pageWrapper}>
      <div className={styles.authCard}>
        <div className={styles.brandHeader}>
          <div className={styles.brandIcon}>
            <OrbitMark size={28} />
          </div>
          <h1 className={styles.brandTitle}>Xác thực email</h1>
        </div>
        <Suspense fallback={null}>
          <VerifyBox />
        </Suspense>
      </div>
    </div>
  );
}
