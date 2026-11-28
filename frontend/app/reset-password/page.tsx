'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordStrengthBar } from '@/components/ui/PasswordStrengthBar';
import styles from '../Auth.module.css';
import OrbitMark from '@/components/brand/OrbitMark';

function ResetForm() {
  const params = useSearchParams();
  // Giữ token trong bộ nhớ rồi bỏ khỏi thanh địa chỉ và lịch sử trình duyệt (A-3, QD-98), như trang xác thực email
  const [token] = useState(() => params.get('token') ?? '');
  useEffect(() => {
    if (token && window.location.search.includes('token=')) window.history.replaceState(null, '', '/reset-password');
  }, [token]);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword: password }) });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đặt lại được mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className={styles.form}>
        <div className={styles.errorBox} style={{ marginBottom: 0 }}>
          Liên kết không hợp lệ. Hãy yêu cầu một liên kết mới.
        </div>
        <Link href="/forgot-password" className={styles.footerLink} style={{ textAlign: 'center' }}>
          Yêu cầu liên kết mới
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className={styles.form}>
        <div className={styles.infoBox} style={{ marginBottom: 0 }}>
          Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.
        </div>
        <Link href="/login">
          <Button variant="primary" className={styles.submitBtn}>
            Đến trang đăng nhập
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      {error && <div className={styles.errorBox}>{error}</div>}
      <form onSubmit={submit} className={styles.form}>
        <Input label="Mật khẩu mới" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Tối thiểu 8 ký tự" />
        <PasswordStrengthBar password={password} />
        <Input label="Nhập lại mật khẩu mới" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Button type="submit" variant="primary" disabled={loading || password.length < 8} className={styles.submitBtn}>
          {loading ? 'Đang lưu...' : 'Đặt lại mật khẩu'}
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className={styles.pageWrapper}>
      <div className={styles.authCard}>
        <div className={styles.brandHeader}>
          <div className={styles.brandIcon}>
            <OrbitMark size={28} />
          </div>
          <h1 className={styles.brandTitle}>Đặt lại mật khẩu</h1>
          <p className={styles.brandSubtitle}>Chọn mật khẩu mới cho tài khoản của bạn.</p>
        </div>
        <Suspense fallback={null}>
          <ResetForm />
        </Suspense>
        <div className={styles.footerText}>
          <Link href="/login" className={styles.footerLink}>
            ← Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
