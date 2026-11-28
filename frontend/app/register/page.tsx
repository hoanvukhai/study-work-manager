'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordStrengthBar } from '@/components/ui/PasswordStrengthBar';
import styles from '../Auth.module.css';
import GoogleSignInButton from '@/components/auth/GoogleSignInButton';
import OrbitMark from '@/components/brand/OrbitMark';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';

export default function RegisterPage() {
  const router = useRouter();
  const { user, register, pendingTwoFactor } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      router.replace('/');
    }
  }, [user, router]);

  // Đăng ký bằng Google mà tài khoản đã có và đã bật xác thực hai lớp: sang trang đăng nhập để nhập mã (QD-97)
  useEffect(() => {
    if (pendingTwoFactor) router.replace('/login');
  }, [pendingTwoFactor, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp');
      return;
    }

    if (password.length < 8) {
      setError('Mật khẩu phải có tối thiểu 8 ký tự');
      return;
    }

    setLoading(true);

    try {
      await register(email, password, fullName);
    } catch (err: any) {
      setError(err.message || 'Đăng ký tài khoản thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.authCard}>
        {/* Brand Header */}
        <div className={styles.brandHeader}>
          <div className={styles.brandIcon}><OrbitMark size={28} /></div>
          <h1 className={styles.brandTitle}>Tạo tài khoản {APP_NAME}</h1>
          <p className={styles.brandSubtitle}>{APP_TAGLINE}</p>
        </div>

        {error && <div className={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <Input
            label="Họ và tên"
            type="text"
            required
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            placeholder="ví dụ: Nguyễn Văn An"
          />

          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="ví dụ: user@example.com"
          />

          <Input
            label="Mật khẩu"
            type="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Tối thiểu 8 ký tự..."
          />
          <PasswordStrengthBar password={password} email={email} />

          <Input
            label="Xác nhận mật khẩu"
            type="password"
            required
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu..."
          />

          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            className={styles.submitBtn}
          >
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
          </Button>
        </form>

        <GoogleSignInButton mode="signup" />

        <div className={styles.footerText}>
          Đã có tài khoản?{' '}
          <Link href="/login" className={styles.footerLink}>
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
