'use client';

import React, { useEffect, useState } from 'react';
import { MailCheck, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { resendVerification } from '@/lib/verify-email-api';
import styles from './VerifyEmailNotice.module.css';

const HIDE_KEY = 'orbit.verifyNotice.hidden';

/**
 * Nhắc xác thực email «mềm» (QD-94): chưa xác thực vẫn dùng app, chỉ không nhận thư nhắc và tổng kết.
 * - `card`: thẻ ở Trang chủ, có «Để sau» (ẩn tới hết phiên trình duyệt).
 * - `inline`: một dòng trạng thái (Cài đặt), luôn hiện khi chưa xác thực.
 */
export default function VerifyEmailNotice({ variant = 'card' }: { variant?: 'card' | 'inline' }) {
  const { user, refreshUser } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (variant !== 'card') return;
    try {
      setHidden(sessionStorage.getItem(HIDE_KEY) === '1');
    } catch {
      /* trình duyệt chặn bộ nhớ phiên: vẫn hiện */
    }
  }, [variant]);

  if (!user || user.emailVerified !== false) return null;
  if (variant === 'card' && hidden) return null;

  const resend = async () => {
    setSending(true);
    setResult(null);
    try {
      const r = await resendVerification();
      if (r.alreadyVerified) {
        await refreshUser();
        return;
      }
      setResult({ ok: true, text: r.message });
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : 'Không gửi được thư, hãy thử lại sau' });
    } finally {
      setSending(false);
    }
  };

  const hide = () => {
    setHidden(true);
    try {
      sessionStorage.setItem(HIDE_KEY, '1');
    } catch {
      /* bỏ qua */
    }
  };

  if (variant === 'inline') {
    return (
      <div className={styles.inline}>
        <span className={styles.badge}>Chưa xác thực</span>
        <button type="button" className={styles.linkBtn} onClick={() => void resend()} disabled={sending}>
          {sending ? 'Đang gửi…' : 'Gửi lại thư xác thực'}
        </button>
        {result && (
          <span className={result.ok ? styles.okText : styles.errText} role="status">
            {result.text}
          </span>
        )}
      </div>
    );
  }

  return (
    <section className={styles.card} aria-label="Xác thực email">
      <MailCheck size={20} className={styles.icon} aria-hidden="true" />
      <div className={styles.body}>
        <div className={styles.title}>Xác thực email của bạn</div>
        <div className={styles.text}>
          Hãy mở liên kết trong thư đã gửi tới <strong>{user.email}</strong> để nhận nhắc việc và tổng kết tuần qua email. Chưa xác thực bạn vẫn dùng
          mọi chức năng như thường.
        </div>
        {result && (
          <div className={result.ok ? styles.okText : styles.errText} role="status">
            {result.text}
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.primaryBtn} onClick={() => void resend()} disabled={sending}>
            {sending ? 'Đang gửi…' : 'Gửi lại thư'}
          </button>
          <button type="button" className={styles.ghostBtn} onClick={hide}>
            Để sau
          </button>
        </div>
      </div>
      <button type="button" className={styles.close} onClick={hide} aria-label="Ẩn nhắc xác thực email">
        <X size={16} />
      </button>
    </section>
  );
}
