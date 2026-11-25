'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import styles from './Profile.module.css';

/** Khu vực tự xoá vĩnh viễn tài khoản ở tab Bảo mật (QD-33, CD-3). */
export default function DeleteAccountCard() {
  const { logout } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [ack, setAck] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setBusy(true);
    try {
      await apiRequest('/account', {
        method: 'DELETE',
        body: JSON.stringify({ password }),
      });
      if (typeof window !== 'undefined') {
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith('orbit.')) localStorage.removeItem(key);
        }
      }
      logout('/login?deleted=1');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Không xoá được tài khoản';
      setError(msg);
      toast.error(msg);
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.card} style={{ borderColor: 'var(--danger)' }}>
      <div className={styles.cardHeader}>
        <Trash2 size={18} style={{ color: 'var(--danger)' }} />
        <h2 className={styles.cardTitle} style={{ color: 'var(--danger)' }}>
          Xoá tài khoản
        </h2>
      </div>

      <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 10px', lineHeight: 1.5 }}>
        Mọi Không gian, việc, ghi chú, sự kiện, bộ thẻ và lịch sử học tập sẽ bị xoá vĩnh viễn và không thể khôi phục.
      </p>
      <div style={{ marginBottom: 14 }}>
        <Link href="/settings?tab=data" style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--primary-blue)' }}>
          Tải dữ liệu trước →
        </Link>
      </div>

      <div className={styles.formGrid}>
        {error && <div className={styles.errorText}>● {error}</div>}

        <div className={styles.formGroup}>
          <label className={styles.label}>Mật khẩu hiện tại</label>
          <input
            type="password"
            className={styles.input}
            aria-label="Mật khẩu xác nhận xoá tài khoản"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu để xác nhận..."
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--text-primary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
          <span>Tôi hiểu sẽ mất toàn bộ dữ liệu</span>
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="button" variant="danger" disabled={!password || !ack || busy} onClick={() => setConfirmOpen(true)}>
            <Trash2 size={16} /> Xoá tài khoản
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Xoá vĩnh viễn tài khoản?"
        description="Toàn bộ Không gian và dữ liệu cá nhân sẽ bị xoá ngay lập tức và không thể lấy lại."
        confirmLabel="Xoá vĩnh viễn"
        cancelLabel="Huỷ"
        variant="danger"
        loading={busy}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
