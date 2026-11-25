'use client';

import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import styles from './Profile.module.css';

/** Đăng xuất khỏi mọi thiết bị bằng cách tăng tokenVersion trên máy chủ (QD-32, CD-1). */
export default function SessionsCard() {
  const { logoutAll } = useAuth();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await logoutAll();
      toast.success('Đã đăng xuất khỏi mọi thiết bị');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không đăng xuất được');
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <LogOut size={18} style={{ color: 'var(--primary-blue)' }} />
        <h2 className={styles.cardTitle}>Phiên đăng nhập</h2>
      </div>
      <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.5 }}>
        Thu hồi mọi phiên đang đăng nhập trên trình duyệt và thiết bị khác nếu bạn quên đăng xuất ở máy công cộng.
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)}>
          <LogOut size={16} /> Đăng xuất khỏi mọi thiết bị
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title="Đăng xuất khỏi mọi thiết bị"
        description="Mọi máy đang đăng nhập, kể cả máy này, sẽ phải đăng nhập lại."
        confirmLabel="Đăng xuất tất cả"
        cancelLabel="Huỷ"
        variant="danger"
        loading={busy}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
