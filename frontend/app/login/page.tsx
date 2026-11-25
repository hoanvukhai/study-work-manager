'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import styles from '../Auth.module.css';
import OrbitMark from '@/components/brand/OrbitMark';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';

export default function LoginPage() {
  const router = useRouter();
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Nếu đã đăng nhập thì tự động chuyển vào Dashboard
  useEffect(() => {
    if (user) {
      router.replace('/');
    }
  }, [user, router]);

  // Bị đưa về đây do phiên hết hạn (lib/api.ts) hoặc vừa tự xoá tài khoản (CD-3)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('expired')) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    } else if (sp.get('deleted')) {
      setNotice('Tài khoản đã được xoá.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Email hoặc mật khẩu không chính xác');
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
          <h1 className={styles.brandTitle}>{APP_NAME}</h1>
          <p className={styles.brandSubtitle}>{APP_TAGLINE}</p>
        </div>

        {notice && (
          <div className={styles.errorBox} style={{ background: 'var(--primary-blue-subtle)', color: 'var(--primary-blue)', borderColor: 'var(--primary-blue)' }}>
            {notice}
          </div>
        )}
        {error && <div className={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="ví dụ: demo@example.com"
          />

          <Input
            label="Mật khẩu"
            type="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu..."
          />

          <div style={{ textAlign: 'right', marginTop: -4 }}>
            <Link href="/forgot-password" className={styles.footerLink} style={{ fontSize: 13 }}>
              Quên mật khẩu?
            </Link>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            style={{ width: '100%', marginTop: '6px' }}
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </form>

        <div className={styles.footerText}>
          Chưa có tài khoản?{' '}
          <Link href="/register" className={styles.footerLink}>
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
