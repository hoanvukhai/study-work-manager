'use client';

import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { disableTwoFactor, enableTwoFactor, setupTwoFactor } from '@/lib/two-factor-api';
import { Button } from '@/components/ui/Button';
import QrCode from '@/components/ui/QrCode';
import { useToast } from '@/components/ui/Toast';
import styles from './Profile.module.css';
import own from './TwoFactorCard.module.css';
import { PasswordInput } from '@/components/ui/PasswordInput';

type Step = { kind: 'idle' } | { kind: 'setup'; secret: string; otpauthUri: string } | { kind: 'codes'; codes: string[] };

/** «Xác thực hai lớp» ở Cài đặt → Bảo mật (QD-97): bật bằng mã QR + một mã, nhận mã khôi phục; tắt cần mật khẩu + mã. */
export default function TwoFactorCard() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<Step>({ kind: 'idle' });
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thực hiện được');
    } finally {
      setBusy(false);
    }
  };

  const start = () =>
    run(async () => {
      const r = await setupTwoFactor();
      setCode('');
      setStep({ kind: 'setup', secret: r.secret, otpauthUri: r.otpauthUri });
    });

  const confirmEnable = () =>
    run(async () => {
      const r = await enableTwoFactor(code.trim());
      setCode('');
      setStep({ kind: 'codes', codes: r.recoveryCodes });
    });

  const finish = async () => {
    setStep({ kind: 'idle' });
    await refreshUser();
    toast.success('Đã bật xác thực hai lớp');
  };

  const turnOff = () =>
    run(async () => {
      await disableTwoFactor(code.trim(), user?.hasPassword === false ? undefined : password);
      setCode('');
      setPassword('');
      await refreshUser();
      toast.success('Đã tắt xác thực hai lớp');
    });

  const codesText = step.kind === 'codes' ? step.codes.join('\n') : '';
  const download = () => {
    const blob = new Blob([`Mã khôi phục xác thực hai lớp (${user?.email}). Mỗi mã dùng được một lần.\n\n${codesText}\n`], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ma-khoi-phuc.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const enabled = Boolean(user?.twoFactorEnabled);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <ShieldCheck size={18} style={{ color: 'var(--success, #15803d)' }} />
        <h2 className={styles.cardTitle}>Xác thực hai lớp</h2>
        {enabled && <span className={own.on}>Đang bật</span>}
      </div>

      {error && <div className={styles.errorText}>● {error}</div>}

      {enabled && step.kind === 'idle' && (
        <div className={styles.formGrid}>
          <p className={own.text}>
            Khi đăng nhập, sau mật khẩu (hoặc Google) bạn nhập thêm mã 6 số trong ứng dụng xác thực. Mất điện thoại thì dùng một mã khôi phục.
          </p>
          {user?.hasPassword !== false && (
            <div className={styles.formGroup}>
              <label className={styles.label}>Mật khẩu hiện tại</label>
              <PasswordInput className={styles.input} aria-label="Mật khẩu để tắt xác thực hai lớp" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          )}
          <div className={styles.formGroup}>
            <label className={styles.label}>Mã xác thực hoặc mã khôi phục</label>
            <input className={styles.input} inputMode="numeric" autoComplete="one-time-code" aria-label="Mã để tắt xác thực hai lớp" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <div className={own.actions}>
            <Button type="button" variant="danger" disabled={busy || code.trim().length < 6 || (user?.hasPassword !== false && !password)} onClick={() => void turnOff()}>
              Tắt xác thực hai lớp
            </Button>
          </div>
        </div>
      )}

      {!enabled && step.kind === 'idle' && (
        <div className={styles.formGrid}>
          <p className={own.text}>
            Thêm một lớp bảo vệ: ngoài mật khẩu, khi đăng nhập phải nhập mã 6 số từ ứng dụng xác thực trên điện thoại (Google Authenticator, Microsoft
            Authenticator…). Rất nên bật cho tài khoản quản trị.
          </p>
          <div className={own.actions}>
            <Button type="button" variant="primary" disabled={busy} onClick={() => void start()}>
              Bật xác thực hai lớp
            </Button>
          </div>
        </div>
      )}

      {step.kind === 'setup' && (
        <div className={styles.formGrid}>
          <ol className={own.steps}>
            <li>Mở ứng dụng xác thực trên điện thoại, chọn thêm tài khoản và quét mã QR.</li>
            <li>Không quét được thì nhập khoá dưới mã QR.</li>
            <li>Nhập mã 6 số ứng dụng đang hiện để xác nhận.</li>
          </ol>
          <div className={own.qrRow}>
            <QrCode value={step.otpauthUri} label="Mã QR để thêm tài khoản vào ứng dụng xác thực" />
            <div>
              <div className={styles.label}>Khoá</div>
              <code className={own.secret} data-testid="totp-secret">
                {step.secret.replace(/(.{4})/g, '$1 ').trim()}
              </code>
            </div>
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Mã 6 số</label>
            <input
              className={styles.input}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              aria-label="Mã 6 số để bật xác thực hai lớp"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className={own.actions}>
            <Button type="button" variant="ghost" onClick={() => setStep({ kind: 'idle' })}>
              Huỷ
            </Button>
            <Button type="button" variant="primary" disabled={busy || code.length !== 6} onClick={() => void confirmEnable()}>
              Xác nhận và bật
            </Button>
          </div>
        </div>
      )}

      {step.kind === 'codes' && (
        <div className={styles.formGrid}>
          <p className={own.text}>
            <strong>Lưu các mã khôi phục này ở nơi an toàn.</strong> Mất điện thoại thì đăng nhập bằng một mã (mỗi mã dùng một lần). Các mã chỉ hiện lần này.
          </p>
          <ul className={own.codes} aria-label="Mã khôi phục">
            {step.codes.map((c) => (
              <li key={c}>
                <code>{c}</code>
              </li>
            ))}
          </ul>
          <div className={own.actions}>
            <Button type="button" variant="ghost" onClick={() => void navigator.clipboard?.writeText(codesText).then(() => toast.success('Đã sao chép'))}>
              Sao chép
            </Button>
            <Button type="button" variant="ghost" onClick={download}>
              Tải về (.txt)
            </Button>
            <Button type="button" variant="primary" onClick={() => void finish()}>
              Tôi đã lưu, xong
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
