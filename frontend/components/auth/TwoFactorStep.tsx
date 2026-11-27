'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth-context';
import styles from '@/app/Auth.module.css';

/** Bước hai của đăng nhập khi đã bật xác thực hai lớp (QD-97): mã 6 số hoặc mã khôi phục. */
export default function TwoFactorStep() {
  const { verifyTwoFactor, cancelTwoFactor } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyTwoFactor(code.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mã xác thực không đúng');
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className={styles.infoBox}>Tài khoản đã bật xác thực hai lớp. Mở ứng dụng xác thực trên điện thoại và nhập mã 6 số đang hiện.</div>
      {error && <div className={styles.errorBox}>{error}</div>}
      <form onSubmit={submit} className={styles.form}>
        <Input
          label="Mã xác thực"
          autoFocus
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={32}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="123456 hoặc mã khôi phục abcde-fghij"
        />
        <Button type="submit" variant="primary" disabled={loading || code.trim().length < 6} className={styles.submitBtn}>
          {loading ? 'Đang kiểm tra...' : 'Xác nhận'}
        </Button>
        <button type="button" className={styles.footerLink} style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={cancelTwoFactor}>
          ← Đăng nhập bằng tài khoản khác
        </button>
      </form>
    </>
  );
}
